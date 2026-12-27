"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

export default function CheckoutFailPage() {
  return (
    <CheckoutCallbackPage
      outcome="fail"
      loadingLabel="Recording the failed payment…"
    />
  );
}
