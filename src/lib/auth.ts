import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGO_URI as string);
const db = client.db();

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
    },
  },

  database: mongodbAdapter(db, {
    client,
  }),
});
