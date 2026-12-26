"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CircleAlert,
  CircleX,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  CheckoutLoadingCard,
  CheckoutOrderSummary,
  CheckoutResultCard,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/checkout/checkout-result";
import { usePaymentAction } from "@/lib/use-payment-action";

export default function CheckoutFailPage() {
  return (
    <Suspense
      fallback={
        <CheckoutLoadingCard
          label="Updating your order…"
          hint="Recording the failed payment and releasing your reserved stock."
        />
      }
    >
      <FailContent />
    </Suspense>
  );
}

function FailContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order")?.trim() ?? "";

  if (!orderId) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Payment failed"
        title="Missing order reference"
        description="We could not tell which order this payment belongs to. Check My Orders to see its latest status."
        actions={
          <>
            <Link href="/dashboard" className={primaryButtonClass}>
              Go to My Orders
            </Link>
            <Link href="/cart" className={secondaryButtonClass}>
              Back to cart
            </Link>
          </>
        }
      />
    );
  }

  return <FailResult orderId={orderId} />;
}

function FailResult({ orderId }: { orderId: string }) {
  const result = usePaymentAction("fail", orderId);

  if (result.status === "loading") {
    return (
      <CheckoutLoadingCard
        label="Updating your order…"
        hint="Recording the failed payment and releasing your reserved stock."
      />
    );
  }

  if (result.status === "error") {
    const alreadyPaid = result.error.toLowerCase().includes("already paid");

    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Could not update this order"
        title={
          alreadyPaid
            ? "This order has already been paid"
            : "We could not record the failed payment"
        }
        description={
          alreadyPaid
            ? "Good news — this order is already paid, so it was not cancelled. Open the confirmation to review it."
            : result.error
        }
        actions={
          alreadyPaid ? (
            <>
              <Link
                href={`/checkout/success?order=${encodeURIComponent(orderId)}`}
                className={primaryButtonClass}
              >
                View confirmation
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/dashboard" className={secondaryButtonClass}>
                Go to My Orders
              </Link>
            </>
          ) : (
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
          )
        }
      />
    );
  }

  const order = result.order;

  return (
    <CheckoutResultCard
      tone="error"
      icon={CircleX}
      eyebrow="Payment failed"
      title="Your payment could not be completed"
      description="This order has been cancelled and the reserved stock was returned to the store. No money has been taken."
      actions={
        <>
          <Link href="/checkout" className={primaryButtonClass}>
            <RotateCcw className="size-4" />
            Try checkout again
          </Link>
          <Link href="/cart" className={secondaryButtonClass}>
            Review cart
          </Link>
          <Link href="/shop" className={secondaryButtonClass}>
            Continue shopping
          </Link>
        </>
      }
      footer="Your basket is still saved on this device, so you can review it and check out again whenever you are ready."
    >
      <CheckoutOrderSummary order={order} />
    </CheckoutResultCard>
  );
}
