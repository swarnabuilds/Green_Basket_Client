import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BkashCallbackPayload = {
  outcome?: string;
  orderId?: string;
  verified?: boolean;
  pending?: boolean;
  order?: { id?: string; paymentStatus?: string };
  payment?: { paymentStatus?: string };
};

async function readFormFields(request: Request): Promise<Record<string, string>> {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();
  try {
    if (contentType.includes("application/json")) {
      const json = (await request.json()) as Record<string, unknown> | null;
      const out: Record<string, string> = {};
      if (json && typeof json === "object" && !Array.isArray(json)) {
        for (const [key, value] of Object.entries(json)) {
          if (typeof value === "string") out[key] = value;
          else if (typeof value === "number" && Number.isFinite(value)) {
            out[key] = String(value);
          }
        }
      }
      return out;
    }
    if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      const form = await request.formData();
      const out: Record<string, string> = {};
      for (const [key, value] of form.entries()) {
        if (typeof value === "string") out[key] = value;
      }
      return out;
    }
  } catch {
    // Ignore malformed bodies; query-string fields are still processed.
  }
  return {};
}

async function handleBkashReturn(request: Request) {
  const incoming = new URL(request.url);
  const formFields =
    request.method === "POST" ? await readFormFields(request) : {};
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const fromQuery = (incoming.searchParams.get(key) || "").trim();
      if (fromQuery) return fromQuery;
      const fromBody = (formFields[key] || "").trim();
      if (fromBody) return fromBody;
    }
    return "";
  };

  const paymentId = pick("paymentID", "paymentId", "payment_id");
  const status = pick("status", "outcome");
  const signature = pick("signature");

  const params = new URLSearchParams({ format: "json" });
  if (paymentId) params.set("paymentID", paymentId);
  if (status) params.set("status", status);
  if (signature) params.set("signature", signature);

  // Express may run bKash execute (up to 30s) and then query (up to 30s) before
  // answering; give it enough headroom so verification can finish.
  const result = await callBackend(
    `/api/payments/bkash/callback?${params.toString()}`,
    { timeoutMs: 75_000 },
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
  const hintLower = status.toLowerCase();
  const hintCancel = ["cancel", "cancelled", "canceled"].includes(hintLower);
  const hintFail = ["fail", "failed", "failure"].includes(hintLower);

  const isPaid =
    data?.order?.paymentStatus === "paid" || data?.payment?.paymentStatus === "Paid";

  let outcome: "success" | "cancel" | "fail";
  if (isPaid || rawOutcome === "success") {
    outcome = "success";
  } else if (rawOutcome === "cancel" || (hintCancel && !isPaid)) {
    outcome = "cancel";
  } else if (rawOutcome === "fail" || (hintFail && !isPaid)) {
    outcome = "fail";
  } else if (!ok && orderId && !hintCancel && !hintFail) {
    // Gateway/network verification hiccup on a real order: send to the
    // confirmation page so it retries server-side verification instead of
    // cancelling an order that the customer may already have paid for.
    outcome = "success";
  } else {
    outcome = "fail";
  }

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

export async function GET(request: Request) {
  return handleBkashReturn(request);
}

export async function POST(request: Request) {
  return handleBkashReturn(request);
}
