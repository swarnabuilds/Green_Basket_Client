"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

/** Alias for /cancel payment callback. */
export default function CancelPage() {
  return (
    <CheckoutCallbackPage
      outcome="cancel"
      loadingLabel="Cancelling your payment…"
    />
  );
}
