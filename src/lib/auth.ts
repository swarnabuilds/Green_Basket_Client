import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient, ObjectId, type Collection, type Document } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGO_URI as string);
const db = client.db(process.env.MONGO_DB_NAME || "GreenBasket");

const baseURL = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "http://localhost:3000"
).trim();

function normalizeOrigin(value?: string | null) {
  const trimmed = (value || "").trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

const trustedOrigins = Array.from(
  new Set(
    [
      baseURL,
      process.env.NEXT_PUBLIC_APP_URL,
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_BRANCH_URL,
      "http://localhost:3000",
      "http://localhost:3001",
      ...(process.env.TRUSTED_ORIGINS || "").split(","),
    ]
      .map((origin) => normalizeOrigin(origin))
      .filter((origin): origin is string => Boolean(origin)),
  ),
);

const isProduction = process.env.NODE_ENV === "production";

/**
 * Server-side password policy: at least 6 characters with at least one
 * uppercase and one lowercase letter. Enforced in addition to the inline
 * client-side checklist so direct API calls cannot bypass it.
 */
function assertStrongPassword(password: unknown) {
  if (typeof password !== "string" || password.length < 6) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at least 6 characters long.",
    });
  }
  if (password.length > 128) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be 128 characters or fewer.",
    });
  }
  if (!/[A-Z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must include at least one uppercase letter.",
    });
  }
  if (!/[a-z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must include at least one lowercase letter.",
    });
  }
}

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
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET?.trim(),
  trustedOrigins,

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      // No mail provider is configured yet — log the reset link for local development.
      console.log(
        `[GreenBasket] Password reset link for ${user.email}: ${url}`,
      );
    },
  },

  socialProviders: {
    google: {
      clientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
      clientSecret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
    },
  },

  advanced: {
    defaultCookieAttributes: isProduction
      ? { sameSite: "none", secure: true }
      : { sameSite: "lax", secure: false },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (
        ctx.path === "/sign-up/email" ||
        ctx.path === "/reset-password" ||
        ctx.path === "/change-password"
      ) {
        const body = (ctx.body || {}) as Record<string, unknown>;
        const password = body.password ?? body.newPassword;
        assertStrongPassword(password);
      }
    }),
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
