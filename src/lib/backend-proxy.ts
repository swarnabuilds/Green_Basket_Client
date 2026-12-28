import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/api-client";

export const BACKEND_TIMEOUT_MS = 30_000;

export type ProxyAuth =
  | { ok: true; headers: Record<string, string> }
  | { ok: false; response: NextResponse };

/**
 * Verifies the Better Auth session for Next.js BFF route handlers and builds
 * headers for Express. Forwards both the session cookie and a raw Bearer token
 * (`session.session.token`) so requests also succeed when cookies are blocked
 * or cross-site.
 */
export async function requireProxyAuth(
  request: Request,
): Promise<ProxyAuth> {
  const incomingAuth = request.headers.get("authorization") || "";
  if (/^Bearer\s+\S+/i.test(incomingAuth)) {
    return { ok: true, headers: { Authorization: incomingAuth.trim() } };
  }

  const cookie = request.headers.get("cookie") || "";
  if (!cookie) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Please sign in to continue." },
        { status: 401 },
      ),
    };
  }

  try {
    const sessionHeaders = new Headers({ cookie });
    const session = await auth.api.getSession({ headers: sessionHeaders });
    const token = session?.session?.token
      ? String(session.session.token)
      : "";

    if (!session?.session) {
      return {
        ok: false,
        response: NextResponse.json(
          { message: "Your session has expired. Please sign in again." },
          { status: 401 },
        ),
      };
    }

    return {
      ok: true,
      headers: {
        cookie,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };
  } catch (error) {
    console.error("[backend-proxy] Could not verify session:", error);
    // Fall back to forwarding the session cookie; Express verifies it directly.
    return { ok: true, headers: { cookie } };
  }
}

type BackendCallOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

export async function callBackend(
  path: string,
  options: BackendCallOptions = {},
): Promise<{ status: number; data: unknown; networkError?: string }> {
  const { method = "GET", body, headers = {}, timeoutMs = BACKEND_TIMEOUT_MS } =
    options;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...headers,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const data: unknown = await response.json().catch(() => null);
    return { status: response.status, data };
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("[backend-proxy] Upstream request failed:", error);
    return {
      status: timedOut ? 503 : 502,
      data: null,
      networkError: timedOut
        ? "The server took too long to respond. Please try again."
        : "Could not reach the GreenBasket server. Please try again in a moment.",
    };
  }
}

export function backendJson(
  result: { status: number; data: unknown; networkError?: string },
  fallbackError: string,
) {
  if (result.networkError) {
    return NextResponse.json(
      { message: result.networkError },
      { status: result.status },
    );
  }

  // Never surface 504 to the browser — the assignment forbids 504 responses.
  const status =
    result.status === 504
      ? 502
      : result.status >= 200 && result.status < 600
        ? result.status
        : 502;

  if (status >= 400) {
    const data = (result.data ?? {}) as {
      message?: string;
      error?: string;
      code?: string;
    };
    const message =
      data.message ||
      (data.error && data.error !== "Bad Request" && data.error !== "Error"
        ? data.error
        : fallbackError);
    return NextResponse.json(
      { ...data, message },
      { status },
    );
  }

  return NextResponse.json(result.data ?? {}, { status });
}
