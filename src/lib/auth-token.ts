"use client";

import { authClient } from "@/lib/auth-client";

const CACHE_TTL_MS = 45_000;

let cachedToken: string | null = null;
let cachedAt = 0;
let inflight: Promise<string | null> | null = null;

/** Clears the cached Bearer token (called on sign-out or 401 responses). */
export function clearAuthTokenCache() {
  cachedToken = null;
  cachedAt = 0;
}

/**
 * Returns the current Better Auth session token for `Authorization: Bearer`
 * headers when calling the Express API cross-site (where third-party cookies
 * may be blocked). Cookies are still sent via `credentials: "include"`.
 */
export async function getAuthToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  if (cachedToken && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedToken;
  }

  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const { data } = await authClient.getSession();
      const token = data?.session?.token;
      cachedToken = typeof token === "string" && token.length > 0 ? token : null;
      cachedAt = Date.now();
      return cachedToken;
    } catch {
      return null;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}
