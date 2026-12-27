"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

export default function CheckoutCancelPage() {
  return (
    <CheckoutCallbackPage
      outcome="cancel"
      loadingLabel="Cancelling your payment…"
    />
  );
}
