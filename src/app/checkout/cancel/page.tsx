"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CircleAlert,
  CreditCard,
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

export default function CheckoutCancelPage() {
  return (
    <Suspense
      fallback={
        <CheckoutLoadingCard
          label="Cancelling your payment…"
          hint="Releasing your reserved stock and updating the order."
        />
      }
    >
      <CancelContent />
    </Suspense>
  );
}

function CancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order")?.trim() ?? "";

  if (!orderId) {
    return (
      <CheckoutResultCard
        tone="warning"
        icon={CircleAlert}
        eyebrow="Payment cancelled"
        title="Missing order reference"
        description="We could not tell which order this payment belongs to. Check My Orders to see its latest status."
        actions={
          <>
            <Link href="/cart" className={primaryButtonClass}>
              Back to cart
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to My Orders
            </Link>
          </>
        }
      />
    );
  }

  return <CancelResult orderId={orderId} />;
}

function CancelResult({ orderId }: { orderId: string }) {
  const result = usePaymentAction("cancel", orderId);

  if (result.status === "loading") {
    return (
      <CheckoutLoadingCard
        label="Cancelling your payment…"
        hint="Releasing your reserved stock and updating the order."
      />
    );
  }

  if (result.status === "error") {
    const alreadyPaid = result.error.toLowerCase().includes("already paid");

    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Could not cancel this payment"
        title={
          alreadyPaid
            ? "This order has already been paid"
            : "We could not cancel this payment"
        }
        description={
          alreadyPaid
            ? "This order was already paid, so it could not be cancelled. Open the confirmation to review it."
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
      tone="warning"
      icon={CreditCard}
      eyebrow="Payment cancelled"
      title="Payment was cancelled"
      description="No payment was taken. This order has been cancelled and any reserved stock was returned to the store."
      actions={
        <>
          <Link href="/checkout" className={primaryButtonClass}>
            Return to checkout
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/cart" className={secondaryButtonClass}>
            View cart
          </Link>
          <Link href="/shop" className={secondaryButtonClass}>
            Continue shopping
          </Link>
        </>
      }
      footer="Your cart is still saved, so you can pick up right where you left off."
    >
      <CheckoutOrderSummary order={order} />
    </CheckoutResultCard>
  );
}
