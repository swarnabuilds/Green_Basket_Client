import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Forwards raw Stripe webhook payloads to Express so signature verification and
 * idempotent order/payment settlement happen in one place. Return-URL payment
 * confirmation also works without webhooks.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature") || "";

  try {
    const upstream = await fetch(`${API_BASE_URL}/api/payments/webhook/stripe`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(signature ? { "stripe-signature": signature } : {}),
      },
      body: rawBody,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const data = await upstream.json().catch(() => ({ received: upstream.ok }));
    // Never surface 504 to Stripe; let Express's verification status otherwise
    // pass through so invalid signatures and unconfigured secrets are visible.
    const status = upstream.status === 504 ? 502 : upstream.status;
    return NextResponse.json(data, { status });
  } catch {
    return NextResponse.json(
      { received: false, message: "Could not reach the payment server." },
      { status: 502 },
    );
  }
}
