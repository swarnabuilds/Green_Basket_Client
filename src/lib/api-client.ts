import { clearAuthTokenCache, getAuthToken } from "@/lib/auth-token";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
)
  .trim()
  .replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type RequestOptions = {
  method?: string;
  json?: unknown;
  signal?: AbortSignal;
};

/**
 * Small fetch wrapper used by every dashboard API client.
 * Always sends the Better Auth session cookie to the backend.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", json, signal } = options;
  const token = await getAuthToken();

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      signal,
      headers: {
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      `Could not reach the GreenBasket server at ${API_BASE_URL}. Make sure the backend is running and try again.`,
      0,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401) clearAuthTokenCache();
    const data = payload as { message?: string; error?: string } | null;
    throw new ApiError(
      data?.message ||
        data?.error ||
        `The server responded with status ${response.status}.`,
      response.status,
    );
  }

  return payload as T;
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return fallback;
}
