"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";
import type {
  CheckoutSessionInput,
  CheckoutSessionResponse,
  PaymentMethodsConfig,
  PaymentResultResponse,
} from "@/lib/checkout-types";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

let stripePromise: Promise<Stripe | null> | null = null;

/** Loads Stripe.js with NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY from .env. */
export function getStripeJs(): Promise<Stripe | null> {
  if (!publishableKey) return Promise.resolve(null);
  if (!stripePromise) stripePromise = loadStripe(publishableKey);
  return stripePromise;
}

export async function postCheckoutJson<T>(path: string, json: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(json),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { message?: string; error?: string })
    | null;

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        "The checkout request failed. Please try again.",
    );
  }

  return data as T;
}

/** Creates the order and payment on Express via the Next BFF proxy. */
export function startCheckout(input: CheckoutSessionInput) {
  return postCheckoutJson<CheckoutSessionResponse>("/api/checkout/session", input);
}

/** @deprecated Use startCheckout — kept for backwards compatibility. */
export function startStripeCheckout(input: CheckoutSessionInput) {
  return startCheckout(input);
}

export function confirmCheckoutPayment(input: {
  sessionId?: string;
  orderId?: string;
  method?: string;
}) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/confirm", input);
}

export function failCheckoutPayment(input: {
  sessionId?: string;
  orderId?: string;
}) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/fail", input);
}

export function cancelCheckoutPayment(input: {
  sessionId?: string;
  orderId?: string;
}) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/cancel", input);
}

export async function getPaymentMethods(): Promise<PaymentMethodsConfig> {
  try {
    const response = await fetch("/api/payments/methods", { cache: "no-store" });
    const data = (await response.json().catch(() => null)) as
      | Partial<PaymentMethodsConfig>
      | null;
    if (!response.ok || !data) throw new Error("Unavailable");
    return {
      cod: true,
      stripe: Boolean(data.stripe),
    };
  } catch {
    return { cod: true, stripe: false };
  }
}
