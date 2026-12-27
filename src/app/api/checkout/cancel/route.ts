import { NextResponse } from "next/server";
import { handleCheckoutCallback } from "@/lib/checkout-callback-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { sessionId?: string; orderId?: string };
  try {
    body = (await request.json()) as { sessionId?: string; orderId?: string };
  } catch {
    body = {};
  }

  try {
    return await handleCheckoutCallback({
      outcome: "cancelled",
      sessionId: typeof body.sessionId === "string" ? body.sessionId : undefined,
      orderId: typeof body.orderId === "string" ? body.orderId : undefined,
    });
  } catch (error) {
    console.error("[checkout/cancel]", error);
    return NextResponse.json(
      { message: "We could not record this cancelled payment. Please try again." },
      { status: 502 },
    );
  }
}
