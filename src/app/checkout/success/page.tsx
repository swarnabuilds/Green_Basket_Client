"use client";

import { CheckoutCallbackPage } from "@/components/checkout/checkout-callback-page";

export default function CheckoutSuccessPage() {
  return (
    <CheckoutCallbackPage
      outcome="success"
      loadingLabel="Confirming your payment…"
    />
  );
}
