import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  connectMongo,
  findOrderById,
  findOrderForSession,
  getStripe,
  settlePaidOrder,
  settleUnpaidOrder,
} from "@/lib/checkout-server";

export const runtime = "nodejs";

/**
 * Stripe webhook: keeps MongoDB order + payment status in sync even when the
 * customer closes the browser before returning to /success, /fail or /cancel.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    // Optional locally; callback pages still verify sessions directly.
    return NextResponse.json({ received: true, verified: false });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ message: "Missing stripe-signature." }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error("[stripe/webhook] signature verification failed", error);
    return NextResponse.json({ message: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const db = await connectMongo();

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === "paid") {
        const order = await findOrderForSession(db, session);
        if (order) await settlePaidOrder(db, order, session);
      }
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      const order = await findOrderForSession(db, session);
      if (order) {
        await settleUnpaidOrder(
          db,
          order,
          event.type === "checkout.session.expired" ? "cancelled" : "failed",
          session.id,
        );
      }
    } else if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = String(intent.metadata?.orderId || "");
      const order = orderId ? await findOrderById(db, orderId) : null;
      if (order) await settleUnpaidOrder(db, order, "failed");
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[stripe/webhook]", error);
    return NextResponse.json({ message: "Webhook processing failed." }, { status: 500 });
  }
}
