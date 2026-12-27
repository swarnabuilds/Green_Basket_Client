import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api-client";
import {
  calculateCouponDiscount,
  connectMongo,
  getAppOrigin,
  getStripe,
  startStripeCheckoutForOrder,
} from "@/lib/checkout-server";
import { validateDeliveryInfo, type CheckoutSessionInput } from "@/lib/checkout-types";
import type { Order } from "@/lib/order-types";

export const runtime = "nodejs";

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}

async function cancelBackendOrder(orderId: string, cookie: string | null) {
  try {
    await fetch(
      `${API_BASE_URL}/api/customer/orders/${encodeURIComponent(orderId)}/payment/fail`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cookie ? { cookie } : {}),
        },
        body: "{}",
        cache: "no-store",
      },
    );
  } catch {
    // Best effort: stock cleanup is also handled by the Mongo fallback.
  }
}

export async function POST(request: Request) {
  let body: CheckoutSessionInput;
  try {
    body = (await request.json()) as CheckoutSessionInput;
  } catch {
    return jsonError("Invalid checkout request.", 400);
  }

  const delivery = validateDeliveryInfo(body.delivery);
  if ("error" in delivery) return jsonError(delivery.error, 400);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return jsonError("Your cart is empty. Add a product before checking out.", 400);
  }
  if (body.items.length > 50) {
    return jsonError("Your cart has too many different products (maximum 50).", 400);
  }

  for (const item of body.items) {
    const productId = typeof item?.productId === "string" ? item.productId.trim() : "";
    const quantity = Math.floor(Number(item?.quantity));
    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return jsonError("Every cart item needs a valid product id and quantity (1–99).", 400);
    }
  }

  const cookie = request.headers.get("cookie");

  try {
    const stripe = getStripe();
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!publishableKey) {
      return jsonError(
        "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not configured in .env.",
        500,
      );
    }

    // The backend validates products, stock, store rules, delivery info and
    // creates the order + transaction records in MongoDB.
    const orderResponse = await fetch(`${API_BASE_URL}/api/customer/checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify({
        items: body.items.map((item) => ({
          productId: item.productId.trim(),
          quantity: Math.floor(Number(item.quantity)),
        })),
        delivery: delivery.value,
      }),
      cache: "no-store",
    });

    const orderPayload = (await orderResponse.json().catch(() => null)) as {
      order?: Order;
      message?: string;
      error?: string;
    } | null;

    if (!orderResponse.ok || !orderPayload?.order) {
      return jsonError(
        orderPayload?.message ||
          orderPayload?.error ||
          "We could not create your order. Please try again.",
        orderResponse.status || 502,
      );
    }

    const backendOrder = orderPayload.order;
    const db = await connectMongo();

    let discount = null;
    if (typeof body.couponCode === "string" && body.couponCode.trim()) {
      const result = await calculateCouponDiscount(
        db,
        body.couponCode,
        backendOrder.subtotal,
        cookie,
      );
      if ("error" in result) {
        await cancelBackendOrder(backendOrder.id, cookie);
        return jsonError(result.error, 400);
      }
      discount = result;
    }

    let checkout;
    try {
      checkout = await startStripeCheckoutForOrder(
        db,
        stripe,
        { _id: backendOrder.id, ...backendOrder },
        discount,
        getAppOrigin(request),
      );
    } catch (stripeError) {
      await cancelBackendOrder(backendOrder.id, cookie);
      throw stripeError;
    }

    return NextResponse.json({
      ...checkout,
      orderId: backendOrder.id,
      orderNumber: backendOrder.orderNumber,
      provider: "stripe",
      publishableKey,
    });
  } catch (error) {
    console.error("[checkout/session]", error);
    return jsonError(
      error instanceof Error
        ? error.message
        : "We could not start your Stripe checkout. Please try again.",
      502,
    );
  }
}
