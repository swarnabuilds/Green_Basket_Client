"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";
import type {
  CheckoutSessionInput,
  CheckoutSessionResponse,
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
    | (T & { message?: string })
    | null;

  if (!response.ok) {
    throw new Error(data?.message || "The checkout request failed. Please try again.");
  }

  return data as T;
}

export function startStripeCheckout(input: CheckoutSessionInput) {
  return postCheckoutJson<CheckoutSessionResponse>("/api/checkout/session", input);
}

export function confirmCheckoutPayment(sessionId: string, orderId?: string) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/confirm", {
    sessionId,
    orderId,
  });
}

export function failCheckoutPayment(sessionId?: string, orderId?: string) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/fail", {
    sessionId,
    orderId,
  });
}

export function cancelCheckoutPayment(sessionId?: string, orderId?: string) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/cancel", {
    sessionId,
    orderId,
  });
}
