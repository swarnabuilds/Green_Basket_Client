import { NextResponse } from "next/server";
import {
  backendJson,
  callBackend,
  requireProxyAuth,
} from "@/lib/backend-proxy";
import { validateDeliveryInfo } from "@/lib/checkout-types";
import type { Order } from "@/lib/order-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckoutBody = {
  orderId?: string;
  items?: { productId?: string; quantity?: number }[];
  delivery?: unknown;
  couponCode?: string;
  paymentMethod?: string;
  provider?: string;
};

type BackendCheckoutPayload = {
  order?: Order & { stripeSessionId?: string | null };
  paymentUrl?: string | null;
  provider?: string;
  sessionId?: string | null;
  transactionId?: string | null;
};

/**
 * Single checkout entry point for the browser.
 * Express owns stock reservation, coupon application, order creation and
 * gateway session creation (Cash on Delivery, Stripe or bKash). This proxy
 * never creates orders or gateway sessions itself, preventing duplicate orders.
 */
export async function POST(request: Request) {
  const authResult = await requireProxyAuth(request);
  if (!authResult.ok) return authResult.response;

  let body: CheckoutBody;
 
  try {
    body = (await request.json()) as CheckoutBody;
  } catch {
    return NextResponse.json(
      { message: "Invalid checkout request." },
      { status: 400 },
    );
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";

  const rawMethod = String(body.paymentMethod || body.provider || "cod")
    .trim()
    .toLowerCase();
  const paymentMethod =
    rawMethod === "stripe" || rawMethod === "card"
      ? "stripe"
      : rawMethod === "bkash"
        ? "bkash"
        : "cod";

  let result;
  if (orderId) {
    if (orderId.length > 80) {
      return NextResponse.json(
        { message: "Invalid order reference." },
        { status: 400 },
      );
    }

    // Existing pending orders are paid through the ownership-checked endpoint.
    // Express reads the amount from the persisted order and never trusts
    // client-supplied prices.
    result = await callBackend(
      `/api/customer/orders/${encodeURIComponent(orderId)}/pay`,
      {
        method: "POST",
        headers: authResult.headers,
        body: { paymentMethod, provider: paymentMethod },
        timeoutMs: 45_000,
      },
    );
  } else {
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { message: "Your cart is empty. Add a product before checking out." },
        { status: 400 },
      );
    }
    if (body.items.length > 50) {
      return NextResponse.json(
        { message: "Your cart has too many different products (maximum 50)." },
        { status: 400 },
      );
    }

    const items: { productId: string; quantity: number }[] = [];
    for (const item of body.items) {
      const productId =
        typeof item?.productId === "string" ? item.productId.trim() : "";
      const quantity = Math.floor(Number(item?.quantity));
      if (
        !productId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        return NextResponse.json(
          {
            message:
              "Every cart item needs a valid product id and quantity (1–99).",
          },
          { status: 400 },
        );
      }
      items.push({ productId, quantity });
    }

    const delivery = validateDeliveryInfo(body.delivery);
    if ("error" in delivery) {
      return NextResponse.json({ message: delivery.error }, { status: 400 });
    }

    result = await callBackend("/api/customer/checkout", {
      method: "POST",
      headers: authResult.headers,
      body: {
        items,
        delivery: delivery.value,
        ...(typeof body.couponCode === "string" && body.couponCode.trim()
          ? { couponCode: body.couponCode.trim() }
          : {}),
        paymentMethod,
        provider: paymentMethod,
      },
      timeoutMs: 45_000,
    });
  }

  const payload = result.data as BackendCheckoutPayload | null;
  if (result.status < 400 && payload?.order) {
    const paymentUrl =
      typeof payload.paymentUrl === "string" ? payload.paymentUrl.trim() : "";
    const provider = payload.provider || paymentMethod;

    if (!paymentUrl) {
      return NextResponse.json(
        {
          message:
            "The payment provider did not return a checkout URL. Please try another payment method.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      url: paymentUrl,
      paymentUrl,
      sessionId:
        payload.sessionId ||
        (typeof payload.order.stripeSessionId === "string"
          ? payload.order.stripeSessionId
          : ""),
      orderId: payload.order.id,
      orderNumber: payload.order.orderNumber,
      provider,
      paymentMethod: provider,
      publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
      transactionId: payload.transactionId || payload.order.transactionId || null,
      order: payload.order,
    });
  }

  return backendJson(
    result,
    orderId
      ? "We could not start the payment for this order. Please try again."
      : "We could not create your order. Please check your basket and try again.",
  );
}
