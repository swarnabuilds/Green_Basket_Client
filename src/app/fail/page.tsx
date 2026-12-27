"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

/** Alias for /fail payment callback. */
export default function FailPage() {
  return (
    <CheckoutCallbackPage
      outcome="fail"
      loadingLabel="Recording the failed payment…"
    />
  );
}
