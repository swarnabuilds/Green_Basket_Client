import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient, ObjectId, type Collection, type Document } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGO_URI as string);
const db = client.db(process.env.MONGO_DB_NAME || "GreenBasket");

type UserDoc = { _id: ObjectId | string; [key: string]: unknown };

async function findUserDocById(id: string) {
  const candidates: (string | ObjectId)[] = [id];
  if (ObjectId.isValid(id)) candidates.push(new ObjectId(id));
  const users = db.collection("user") as unknown as Collection<UserDoc>;
  return users.findOne({ _id: { $in: candidates } });
}

const roleValidator = {
  "~standard": {
    version: 1 as const,
    vendor: "greenbasket",
    validate(value: unknown) {
      if (value === undefined || value === null) return { value: undefined };
      if (value === "customer" || value === "seller") return { value };
      return {
        issues: [
          { message: "Role must be either 'customer' or 'seller'." },
        ],
      };
    },
  },
};

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    sendResetPassword: async ({ user, url }) => {
      // No mail provider is configured yet — log the reset link for local development.
      console.log(
        `[GreenBasket] Password reset link for ${user.email}: ${url}`,
      );
    },
  },

  baseURL: process.env.BETTER_AUTH_URL,

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: true,
        validator: {
          input: roleValidator,
        },
      },
      active: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Every Store Manager gets a store record in the backend database.
        after: async (user) => {
          if (user.role !== "seller") return;
          const ownerId = String((user as { id?: string }).id ?? "");
          if (!ownerId) return;

          const name = `${(user.name || "Store Manager").trim()}'s Fresh Market`;
          const now = new Date();
          const stores = db.collection("stores") as Collection<Document>;
          await stores.updateOne(
            { ownerId },
            {
              $setOnInsert: {
                ownerId,
                name,
                active: true,
                createdAt: now,
                updatedAt: now,
              },
            },
            { upsert: true },
          );
        },
      },
    },
    session: {
      create: {
        // Deactivated Store Managers (or any deactivated account) cannot sign in.
        before: async (session) => {
          const user = await findUserDocById(String(session.userId));
          if (user && user.active === false) {
            throw new APIError("FORBIDDEN", {
              message:
                "Your account has been deactivated. Please contact the GreenBasket administrator.",
            });
          }
        },
      },
    },
  },

  database: mongodbAdapter(db, {
    client,
  }),
});
