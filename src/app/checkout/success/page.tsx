"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  RefreshCw,
} from "lucide-react";
import {
  CheckoutLoadingCard,
  CheckoutOrderSummary,
  CheckoutResultCard,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/checkout/checkout-result";
import { usePaymentAction } from "@/lib/use-payment-action";

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <CheckoutLoadingCard
          label="Confirming your payment…"
          hint="Please keep this page open while we verify your payment."
        />
      }
    >
      <SuccessContent />
    </Suspense>
  );
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order")?.trim() ?? "";
  const sessionId = searchParams.get("session_id") ?? undefined;

  if (!orderId) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Confirmation unavailable"
        title="Missing order reference"
        description="The confirmation link did not include an order. Open My Orders from your dashboard to check your payment status."
        actions={
          <>
            <Link href="/dashboard" className={primaryButtonClass}>
              Go to My Orders
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        }
      />
    );
  }

  return <SuccessResult orderId={orderId} sessionId={sessionId} />;
}

function SuccessResult({
  orderId,
  sessionId,
}: {
  orderId: string;
  sessionId?: string;
}) {
  const result = usePaymentAction("complete", orderId, sessionId);

  if (result.status === "loading") {
    return (
      <CheckoutLoadingCard
        label="Confirming your payment…"
        hint="Please keep this page open while we verify your payment and confirm your order."
      />
    );
  }

  if (result.status === "error") {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Payment not confirmed yet"
        title="We could not confirm your payment"
        description={result.error}
        actions={
          <>
            <button
              type="button"
              onClick={result.retry}
              className={primaryButtonClass}
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to My Orders
            </Link>
          </>
        }
        footer="If money was deducted, wait a moment and try again. Your order stays reserved while payment is pending."
      />
    );
  }

  const order = result.order;

  return (
    <CheckoutResultCard
      tone="success"
      icon={CheckCircle2}
      eyebrow="Payment successful"
      title="Thank you for your order!"
      description={`Your payment for ${order.orderNumber} was confirmed and ${order.storeName} is preparing your delivery.`}
      actions={
        <>
          <Link href="/dashboard" className={primaryButtonClass}>
            View My Orders
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/shop" className={secondaryButtonClass}>
            Continue shopping
          </Link>
        </>
      }
      footer="The order, payment status and transaction ID are saved in your order history."
    >
      <CheckoutOrderSummary order={order} />
    </CheckoutResultCard>
  );
}
