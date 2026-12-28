import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

const appBaseUrl = (
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.BETTER_AUTH_URL ??
  "http://localhost:3000"
)
  .trim()
  .replace(/\/+$/, "");

export const authClient = createAuthClient({
  /** The base URL of the Next.js Better Auth server */
  baseURL: appBaseUrl,
  plugins: [inferAdditionalFields<typeof auth>()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
