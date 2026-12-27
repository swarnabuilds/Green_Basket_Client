import { NextResponse } from "next/server";
import { handleCheckoutCallback } from "@/lib/checkout-callback-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { sessionId?: string; orderId?: string };
  try {
    body = (await request.json()) as { sessionId?: string; orderId?: string };
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return NextResponse.json(
      { message: "The Stripe session id is missing from the return URL." },
      { status: 400 },
    );
  }

  try {
    return await handleCheckoutCallback({
      outcome: "paid",
      sessionId,
      orderId: typeof body.orderId === "string" ? body.orderId : undefined,
    });
  } catch (error) {
    console.error("[checkout/confirm]", error);
    return NextResponse.json(
      { message: "We could not confirm this payment right now. Please try again." },
      { status: 502 },
    );
  }
}
