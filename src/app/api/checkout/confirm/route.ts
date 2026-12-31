import { NextResponse } from "next/server";
import {
  backendJson,
  callBackend,
  requireProxyAuth,
} from "@/lib/backend-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ConfirmBody = {
  sessionId?: string;
  orderId?: string;
  method?: string;
};

/**
 * Confirms or looks up a payment through Express (single settlement authority).
 * - Stripe (`cs_...` session): verified directly with Stripe by Express.
 * - COD / plain order lookup: reads current server-side status from MongoDB
 *   without ever trusting client claims of payment.
 */
export async function POST(request: Request) {
  const authResult = await requireProxyAuth(request);
  if (!authResult.ok) return authResult.response;

  let body: ConfirmBody;
  try {
    body = (await request.json()) as ConfirmBody;
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const method = typeof body.method === "string" ? body.method.trim().toLowerCase() : "";

  if (method === "bkash" && orderId) {
    const result = await callBackend(
      `/api/customer/orders/${encodeURIComponent(orderId)}/payment/complete`,
      {
        method: "POST",
        headers: authResult.headers,
        body: {
          ...(sessionId ? { sessionId } : {}),
          provider: "bkash",
        },
        timeoutMs: 75_000,
      },
    );
    return backendJson(result, "We could not confirm this bKash payment right now.");
  }

  if (sessionId.startsWith("cs_")) {
    if (orderId) {
      const result = await callBackend(
        `/api/customer/orders/${encodeURIComponent(orderId)}/payment/complete`,
        {
          method: "POST",
          headers: authResult.headers,
          body: { sessionId, provider: "stripe" },
          timeoutMs: 75_000,
        },
      );
      return backendJson(result, "We could not confirm this payment right now.");
    }

    // Fallback when only the Stripe session id is available (Express verifies
    // the session directly with Stripe before touching any order).
    const result = await callBackend("/api/payments/success?format=json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: { session_id: sessionId, format: "json" },
      timeoutMs: 75_000,
    });
    return backendJson(result, "We could not confirm this payment right now.");
  }

  if (!orderId) {
    return NextResponse.json(
      {
        message:
          "The order reference is missing from the return URL. Check My Orders for your order status.",
      },
      { status: 400 },
    );
  }

  const result = await callBackend(
    `/api/customer/orders/${encodeURIComponent(orderId)}/payment`,
    { method: "GET", headers: authResult.headers, timeoutMs: 45_000 },
  );
  return backendJson(result, "We could not load this order's payment status.");
}
