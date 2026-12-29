"use client";

import { authClient } from "@/lib/auth-client";

const CACHE_TTL_MS = 45_000;

let cachedToken: string | null = null;
let cachedAt = 0;
let inflight: Promise<string | null> | null = null;
let generation = 0;

/**
 * Clears the cached Bearer token (called on sign-out or when the signed-in
 * account changes) so a request for User B can never reuse User A's session.
 */
export function clearAuthTokenCache() {
  generation += 1;
  cachedToken = null;
  cachedAt = 0;
  inflight = null;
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

  const requestGeneration = generation;
  const request = (async () => {
    try {
      const { data } = await authClient.getSession();
      const token = data?.session?.token;
      const nextToken =
        typeof token === "string" && token.length > 0 ? token : null;
      // Ignore a response that resolved after the cache was cleared.
      if (requestGeneration !== generation) return null;
      cachedToken = nextToken;
      cachedAt = Date.now();
      return cachedToken;
    } catch {
      return null;
    } finally {
      if (requestGeneration === generation) inflight = null;
    }
  })();

  inflight = request;
  return request;
}
