"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

/** Alias for /success payment callback. */
export default function SuccessPage() {
  return (
    <CheckoutCallbackPage
      outcome="success"
      loadingLabel="Confirming your payment…"
    />
  );
}
