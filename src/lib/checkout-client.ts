"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";
import type {
  CheckoutPaymentMethod,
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

function isLoopbackHost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

/**
 * Stripe and bKash payments must always happen on their own hosted checkout
 * pages. Refuse to navigate anywhere else so customer credentials never touch
 * this app and payment cannot be redirected to an untrusted origin.
 */
export function resolveCheckoutUrl(
  response: CheckoutSessionResponse,
  method: CheckoutPaymentMethod | string,
): string {
  const raw = (response.url || response.paymentUrl || "").trim();
  if (!raw) {
    throw new Error(
      "The payment provider did not return a checkout page URL. Please try again.",
    );
  }

  if (method === "stripe") {
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      throw new Error(
        "We could not verify Stripe's secure checkout page. Please try again.",
      );
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "checkout.stripe.com") {
      throw new Error(
        "We could not verify Stripe's secure checkout page. Please try again.",
      );
    }
    return parsed.toString();
  }

  if (method === "bkash") {
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      throw new Error(
        "We could not verify bKash's secure checkout page. Please try again.",
      );
    }
    const host = parsed.hostname.toLowerCase();
    const officialBkashHost =
      host === "bka.sh" ||
      host.endsWith(".bka.sh") ||
      host === "bkash.com" ||
      host.endsWith(".bkash.com");
    const localMockHost =
      process.env.NODE_ENV !== "production" && isLoopbackHost(host);
    const allowed =
      (parsed.protocol === "https:" && officialBkashHost) ||
      (parsed.protocol === "http:" && localMockHost);
    if (!allowed) {
      throw new Error(
        "We could not verify bKash's secure checkout page. Please try again.",
      );
    }
    return parsed.toString();
  }

  // Cash on Delivery returns a storefront confirmation URL on the Express
  // `CLIENT_ORIGIN`. Navigate on the current origin instead so cookies and
  // Better Auth session stay on the origin the browser is already using.
  try {
    const currentOrigin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const parsed = new URL(raw, currentOrigin);
    const isLocal =
      parsed.origin === currentOrigin ||
      (process.env.NODE_ENV !== "production" && isLoopbackHost(parsed.hostname));
    if (!isLocal || !parsed.pathname.startsWith("/checkout")) {
      throw new Error("Unexpected checkout destination");
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    throw new Error(
      "We could not verify the checkout confirmation page. Please try again.",
    );
  }
}

/** Creates the order and payment on Express via the Next BFF proxy. */
export function startCheckout(input: CheckoutSessionInput) {
  return postCheckoutJson<CheckoutSessionResponse>("/api/checkout/session", input);
}

/** Starts (or restarts) payment for an existing unpaid order owned by the customer. */
export function startOrderPayment(input: {
  orderId: string;
  paymentMethod: CheckoutPaymentMethod | string;
  provider?: CheckoutPaymentMethod | string;
}) {
  return postCheckoutJson<CheckoutSessionResponse>(
    "/api/checkout/session",
    input,
  );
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
  method?: string;
}) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/fail", input);
}

export function cancelCheckoutPayment(input: {
  sessionId?: string;
  orderId?: string;
  method?: string;
}) {
  return postCheckoutJson<PaymentResultResponse>("/api/checkout/cancel", input);
}

const DEFAULT_BKASH_USD_TO_BDT_RATE = 122;

export async function getPaymentMethods(): Promise<PaymentMethodsConfig> {
  try {
    const response = await fetch("/api/payments/methods", { cache: "no-store" });
    const data = (await response.json().catch(() => null)) as
      | Partial<PaymentMethodsConfig>
      | null;
    if (!response.ok || !data) throw new Error("Unavailable");
    const rate = Number(data.bkashUsdToBdtRate);
    return {
      cod: true,
      stripe: Boolean(data.stripe),
      bkash: Boolean(data.bkash),
      bkashCurrency: data.bkashCurrency || "BDT",
      bkashUsdToBdtRate:
        Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_BKASH_USD_TO_BDT_RATE,
    };
  } catch {
    return {
      cod: true,
      stripe: false,
      bkash: false,
      bkashCurrency: "BDT",
      bkashUsdToBdtRate: DEFAULT_BKASH_USD_TO_BDT_RATE,
    };
  }
}
