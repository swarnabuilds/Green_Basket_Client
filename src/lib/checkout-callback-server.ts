import { NextResponse } from "next/server";
import Stripe from "stripe";
import {
  connectMongo,
  findOrderById,
  findOrderForSession,
  getStripe,
  settlePaidOrder,
  settleUnpaidOrder,
} from "@/lib/checkout-server";

export type CheckoutOutcome = "paid" | "failed" | "cancelled";

export async function handleCheckoutCallback(input: {
  sessionId?: string;
  orderId?: string;
  outcome: CheckoutOutcome;
  session?: Stripe.Checkout.Session;
}) {
  const db = await connectMongo();
  let session = input.session;
  let sessionId = input.sessionId?.trim() || "";

  if (!session && sessionId) {
    try {
      session = await getStripe().checkout.sessions.retrieve(sessionId);
    } catch (error) {
      return NextResponse.json(
        {
          message:
            error instanceof Error
              ? error.message
              : "We could not verify this Stripe payment session.",
        },
        { status: 400 },
      );
    }
  }

  if (session) {
    sessionId = session.id;
    const sessionOrderId = String(session.metadata?.orderId || "");
    if (
      input.orderId &&
      sessionOrderId &&
      sessionOrderId !== input.orderId
    ) {
      return NextResponse.json(
        { message: "This payment does not match the order." },
        { status: 400 },
      );
    }
  }

  let orderDoc = session
    ? await findOrderForSession(db, session, input.orderId)
    : null;
  if (!orderDoc && input.orderId) {
    orderDoc = await findOrderById(db, input.orderId);
  }

  if (!orderDoc) {
    return NextResponse.json(
      { message: "We could not find the order for this payment." },
      { status: 404 },
    );
  }

  // A Stripe session can only settle as paid when Stripe confirms payment.
  const actuallyPaid = session
    ? session.payment_status === "paid"
    : input.outcome === "paid";

  if (input.outcome === "paid" && !actuallyPaid) {
    return NextResponse.json(
      {
        message:
          "Stripe has not confirmed this payment yet. Please wait a moment and refresh this page.",
      },
      { status: 409 },
    );
  }

  if (actuallyPaid) {
    if (!session) {
      return NextResponse.json(
        { message: "The Stripe session id is required to confirm this payment." },
        { status: 400 },
      );
    }
    return NextResponse.json(await settlePaidOrder(db, orderDoc, session));
  }

  return NextResponse.json(
    await settleUnpaidOrder(
      db,
      orderDoc,
      input.outcome === "failed" ? "failed" : "cancelled",
      sessionId || undefined,
    ),
  );
}
