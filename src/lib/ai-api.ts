import { API_BASE_URL } from "@/lib/api-client";
import { clearAuthTokenCache, getAuthToken } from "@/lib/auth-token";
import type { ApiProduct } from "@/lib/product-api";

export type AiHistoryTurn = {
  role: "user" | "assistant" | "model";
  content: string;
};

export type AiAssistantReply = {
  reply: string;
  products: ApiProduct[];
};

export class AiAssistantError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    code = "AI_REQUEST_FAILED",
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "AiAssistantError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const CLIENT_TIMEOUT_MS = 60_000;
const DEFAULT_TINT = "from-emerald-100 via-lime-50 to-teal-100";

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function optionalIsoDate(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return null;
}

/**
 * Defensive mapping so a partial or malformed product never crashes chat cards.
 */
function normalizeProduct(value: unknown): ApiProduct | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !raw.id) return null;
  if (typeof raw.name !== "string" || !raw.name) return null;

  const price = finiteNumber(raw.price, 0);
  const effectivePrice = finiteNumber(raw.effectivePrice, price);
  const discountedPrice =
    raw.discountedPrice === null || raw.discountedPrice === undefined
      ? null
      : finiteNumber(raw.discountedPrice, price);

  return {
    id: raw.id,
    slug: typeof raw.slug === "string" && raw.slug ? raw.slug : raw.id,
    name: raw.name,
    category: typeof raw.category === "string" ? raw.category : "Other",
    description: typeof raw.description === "string" ? raw.description : "",
    price,
    discountedPrice,
    effectivePrice,
    unit: typeof raw.unit === "string" && raw.unit ? raw.unit : "1 item",
    stock: Math.max(0, Math.floor(finiteNumber(raw.stock, 0))),
    image: typeof raw.image === "string" && raw.image ? raw.image : null,
    emoji: typeof raw.emoji === "string" && raw.emoji ? raw.emoji : "🛒",
    tint: typeof raw.tint === "string" && raw.tint ? raw.tint : DEFAULT_TINT,
    badge:
      typeof raw.badge === "string" && raw.badge ? raw.badge : undefined,
    rating: finiteNumber(raw.rating, 0),
    reviews: Math.max(0, Math.floor(finiteNumber(raw.reviews, 0))),
    storeId: typeof raw.storeId === "string" ? raw.storeId : null,
    storeName:
      typeof raw.storeName === "string" && raw.storeName
        ? raw.storeName
        : "GreenBasket",
    active: raw.active !== false,
    createdAt: optionalIsoDate(raw.createdAt),
    updatedAt: optionalIsoDate(raw.updatedAt),
  };
}

function parseRetryAfterHeader(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(3600, Math.ceil(seconds));
  }
  const dateMs = Date.parse(header);
  if (!Number.isNaN(dateMs)) {
    const remaining = Math.ceil((dateMs - Date.now()) / 1000);
    if (remaining > 0) return Math.min(3600, remaining);
  }
  return undefined;
}

function fallbackErrorMessage(status: number): string {
  switch (status) {
    case 429:
      return "The AI assistant is getting lots of requests right now. Please try again shortly.";
    case 503:
      return "The AI assistant is temporarily unavailable. Please try again in a moment.";
    case 504:
      return "The AI assistant timed out before finishing. Please try again.";
    case 502:
      return "The AI service had trouble responding. Please try again.";
    case 400:
      return "That message couldn't be sent. Please shorten it or rephrase it and try again.";
    default:
      return "The AI assistant couldn't respond right now. Please try again.";
  }
}

/**
 * Calls the backend-grounded Gemini grocery assistant. All Gemini secrets stay
 * on the backend; this only talks to our own `/api/ai/assistant` endpoint.
 */
export async function askGroceryAssistant({
  message,
  history = [],
  signal,
}: {
  message: string;
  history?: AiHistoryTurn[];
  signal?: AbortSignal;
}): Promise<AiAssistantReply> {
  const controller = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onCallerAbort, { once: true });
  }

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CLIENT_TIMEOUT_MS);

  try {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/api/ai/assistant`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, history }),
      signal: controller.signal,
    });
    if (response.status === 401) clearAuthTokenCache();

    let payload: Record<string, unknown> | null = null;
    try {
      const json: unknown = await response.json();
      if (json && typeof json === "object" && !Array.isArray(json)) {
        payload = json as Record<string, unknown>;
      }
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const retryHeader = parseRetryAfterHeader(
        response.headers.get("Retry-After"),
      );
      const retryFromBody =
        typeof payload?.retryAfterSeconds === "number" &&
        Number.isFinite(payload.retryAfterSeconds) &&
        payload.retryAfterSeconds > 0
          ? Math.ceil(payload.retryAfterSeconds)
          : undefined;
      const retryAfterSeconds = retryFromBody ?? retryHeader;

      const messageFromServer =
        typeof payload?.message === "string" && payload.message.trim()
          ? payload.message
          : fallbackErrorMessage(response.status);
      const code =
        typeof payload?.code === "string" && payload.code
          ? payload.code
          : response.status === 429
            ? "AI_RATE_LIMITED"
            : "AI_REQUEST_FAILED";

      throw new AiAssistantError(
        messageFromServer,
        response.status,
        code,
        retryAfterSeconds,
      );
    }

    const reply =
      typeof payload?.reply === "string" ? payload.reply.trim() : "";
    if (!reply) {
      throw new AiAssistantError(
        "The assistant sent back an empty reply. Please try asking again.",
        502,
        "AI_EMPTY_RESPONSE",
      );
    }

    const rawProducts = Array.isArray(payload?.products)
      ? (payload?.products as unknown[])
      : [];
    const products = rawProducts
      .map(normalizeProduct)
      .filter((product): product is ApiProduct => product !== null);

    return { reply, products };
  } catch (error) {
    // Intentional caller cancellation (clear chat / unmount) stays an AbortError.
    if (signal?.aborted && !timedOut) {
      throw error instanceof DOMException && error.name === "AbortError"
        ? error
        : new DOMException("The request was aborted.", "AbortError");
    }

    if (timedOut) {
      throw new AiAssistantError(
        "The AI assistant took too long to respond. Please try again.",
        504,
        "AI_TIMEOUT",
      );
    }

    if (error instanceof AiAssistantError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new AiAssistantError(
      "Could not reach the GreenBasket server. Check your internet connection and make sure the backend is running.",
      0,
      "NETWORK_ERROR",
    );
  } finally {
    clearTimeout(timeoutHandle);
    if (signal) signal.removeEventListener("abort", onCallerAbort);
  }
}
