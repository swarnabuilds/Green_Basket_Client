import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BkashCallbackPayload = {
  outcome?: string;
  orderId?: string;
  order?: { id?: string };
  pending?: boolean;
};

/**
 * Public browser return endpoint for bKash Tokenized Checkout.
 * Express validates the paymentID and status server-to-server with bKash,
 * settles the order, and tells this route where to send the customer.
 */
export async function GET(request: Request) {
  const incoming = new URL(request.url);
  const paymentId = (incoming.searchParams.get("paymentID") || "").trim();
  const status = (incoming.searchParams.get("status") || "").trim();
  const signature = (incoming.searchParams.get("signature") || "").trim();

  const params = new URLSearchParams({ format: "json" });
  if (paymentId) params.set("paymentID", paymentId);
  if (status) params.set("status", status);
  if (signature) params.set("signature", signature);

  const result = await callBackend(
    `/api/payments/bkash/callback?${params.toString()}`,
    { timeoutMs: 40_000 },
  );
  const payload = (result.data ?? null) as
    | (BkashCallbackPayload & { message?: string })
    | null;
  const ok = result.status >= 200 && result.status < 300 && payload !== null;
  const data = ok ? payload : null;
  const errorOrderId =
    !ok && typeof payload?.orderId === "string" ? payload.orderId.trim() : "";
  const orderId = (data?.orderId || data?.order?.id || errorOrderId || "").trim();
  const rawOutcome = String(data?.outcome || "").toLowerCase();
  const outcome =
    rawOutcome === "cancel"
      ? "cancel"
      : rawOutcome === "fail"
        ? "fail"
        : rawOutcome === "success"
          ? "success"
          : "fail";

  const target = new URL(
    orderId
      ? `/checkout/${outcome}`
      : "/checkout/fail",
    incoming.origin,
  );
  if (orderId) target.searchParams.set("order", orderId);
  if (paymentId) target.searchParams.set("session_id", paymentId);
  target.searchParams.set("method", "bkash");
  if (!orderId) target.searchParams.set("reason", "bkash_error");

  return NextResponse.redirect(target, 302);
}
