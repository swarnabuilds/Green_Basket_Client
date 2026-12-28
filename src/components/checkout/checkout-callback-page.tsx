"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckoutLoadingCard } from "@/components/checkout/checkout-result";
import {
  CheckoutCallback,
  type CallbackOutcome,
} from "@/components/checkout/checkout-callback";

function CallbackContent({ outcome }: { outcome: CallbackOutcome }) {
  const params = useSearchParams();
  return (
    <CheckoutCallback
      outcome={outcome}
      sessionId={params.get("session_id") ?? undefined}
      orderId={params.get("order") ?? undefined}
      method={params.get("method") ?? undefined}
    />
  );
}

export function CheckoutCallbackPage({
  outcome,
  loadingLabel,
}: {
  outcome: CallbackOutcome;
  loadingLabel: string;
}) {
  return (
    <Suspense fallback={<CheckoutLoadingCard label={loadingLabel} />}>
      <CallbackContent outcome={outcome} />
    </Suspense>
  );
}
