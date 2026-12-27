"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  CircleX,
  Clock,
  CreditCard,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  CheckoutLoadingCard,
  CheckoutOrderSummary,
  CheckoutResultCard,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/checkout/checkout-result";
import { CheckoutSteps } from "@/components/checkout/checkout-summary";
import { formatDateTime } from "@/components/dashboard/shared";
import { usePaymentAction, type PaymentAction } from "@/lib/use-payment-action";
import { cn } from "@/lib/utils";

export type CallbackOutcome = "success" | "fail" | "cancel";

const config: Record<
  CallbackOutcome,
  {
    action: PaymentAction;
    tone: "success" | "error" | "warning";
    icon: typeof CheckCircle2;
    eyebrow: string;
    title: string;
    description: string;
    loadingLabel: string;
    loadingHint: string;
    missingTitle: string;
    missingDescription: string;
  }
> = {
  success: {
    action: "complete",
    tone: "success",
    icon: CheckCircle2,
    eyebrow: "Payment successful",
    title: "Order placed & paid",
    description:
      "Stripe has confirmed your payment. Your order is confirmed and your cart has been cleared.",
    loadingLabel: "Confirming your payment…",
    loadingHint: "Verifying your Stripe session and saving your transaction details.",
    missingTitle: "Missing payment reference",
    missingDescription:
      "The Stripe session id was missing from the return URL. Check My Orders for your latest order status.",
  },
  fail: {
    action: "fail",
    tone: "error",
    icon: CircleX,
    eyebrow: "Payment failed",
    title: "We couldn't complete your payment",
    description:
      "Your order was marked unpaid, cancelled and any reserved stock was restored. You can try again from checkout.",
    loadingLabel: "Recording the failed payment…",
    loadingHint: "Updating your order and payment status in MongoDB.",
    missingTitle: "Missing order reference",
    missingDescription:
      "We could not tell which order this failed payment belongs to. Check My Orders for details.",
  },
  cancel: {
    action: "cancel",
    tone: "warning",
    icon: CircleAlert,
    eyebrow: "Payment cancelled",
    title: "Payment was cancelled",
    description:
      "No charge was made. Your order is marked unpaid and reserved stock has been restored.",
    loadingLabel: "Cancelling your payment…",
    loadingHint: "Updating your order and releasing reserved stock.",
    missingTitle: "Missing order reference",
    missingDescription:
      "We could not tell which order this cancelled payment belongs to. Check My Orders for details.",
  },
};

export function CheckoutCallback({
  outcome,
  sessionId,
  orderId,
}: {
  outcome: CallbackOutcome;
  sessionId?: string;
  orderId?: string;
}) {
  const settings = config[outcome];
  const cleanSessionId = sessionId?.trim() || undefined;
  const cleanOrderId = orderId?.trim() || "";
  const { status, order, payment, error, retry } = usePaymentAction(
    settings.action,
    cleanOrderId,
    cleanSessionId,
  );

  if (status === "loading") {
    return (
      <CheckoutLoadingCard
        label={settings.loadingLabel}
        hint={settings.loadingHint}
      />
    );
  }

  if (status === "error" || !order) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Confirmation unavailable"
        title={error ? "Could not update your payment" : settings.missingTitle}
        description={error || settings.missingDescription}
        actions={
          <>
            <button type="button" onClick={retry} className={primaryButtonClass}>
              <RefreshCw className="size-3.5" />
              Try again
            </button>
            <Link href="/dashboard" className={secondaryButtonClass}>
              My orders
            </Link>
          </>
        }
      />
    );
  }

  const isSuccess = outcome === "success" && order.paymentStatus === "paid";

  return (
    <CheckoutResultCard
      tone={isSuccess ? "success" : settings.tone}
      icon={settings.icon}
      eyebrow={settings.eyebrow}
      title={settings.title}
      description={settings.description}
      footer={
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-primary" />
          Transaction and payment status are stored securely in MongoDB.
        </span>
      }
      actions={
        isSuccess ? (
          <>
            <Link href="/dashboard" className={primaryButtonClass}>
              View my orders
              <ArrowRight className="size-3.5" />
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        ) : (
          <>
            <Link href="/checkout/payment" className={primaryButtonClass}>
              <RotateCcw className="size-3.5" />
              Try payment again
            </Link>
            <Link href="/cart" className={secondaryButtonClass}>
              Back to cart
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              My orders
            </Link>
          </>
        )
      }
    >
      <div className="space-y-4 text-left">
        <div className="flex justify-center">
          <CheckoutSteps current={3} />
        </div>

        <div
          className={cn(
            "grid gap-3 rounded-2xl border p-4 text-xs sm:grid-cols-3",
            isSuccess
              ? "border-emerald-200/70 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10"
              : "border-amber-200/70 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-500/10",
          )}
        >
          <div className="flex items-start gap-2">
            <CreditCard className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Transaction ID
              </p>
              <p className="mt-0.5 break-all font-mono font-bold text-brand-deep">
                {payment?.transactionId ?? order.transactionId ?? "—"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            {isSuccess ? (
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Payment status
              </p>
              <p className="mt-0.5 font-extrabold text-brand-deep">
                {isSuccess
                  ? "Paid"
                  : payment?.paymentStatus ?? (order.paymentStatus === "paid" ? "Paid" : "Unpaid")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Time
              </p>
              <p className="mt-0.5 font-bold text-brand-deep">
                {formatDateTime(payment?.time ?? order.paidAt ?? order.createdAt)}
              </p>
            </div>
          </div>
        </div>

        <CheckoutOrderSummary order={order} showItems />
      </div>
    </CheckoutResultCard>
  );
}
