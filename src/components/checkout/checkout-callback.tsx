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
      "Your payment is confirmed by our server. Your order is confirmed and your cart has been cleared.",
    loadingLabel: "Confirming your payment…",
    loadingHint: "Verifying your order and saving your transaction details.",
    missingTitle: "Missing payment reference",
    missingDescription:
      "The order or payment reference was missing from the return URL. Check My Orders for your latest order status.",
  },
  fail: {
    action: "fail",
    tone: "error",
    icon: CircleX,
    eyebrow: "Payment failed",
    title: "We couldn't complete your payment",
    description:
      "Your unpaid order was marked failed and cancelled, and any reserved stock was restored. You can try again from checkout.",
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
  method,
}: {
  outcome: CallbackOutcome;
  sessionId?: string;
  orderId?: string;
  method?: string;
}) {
  const settings = config[outcome];
  const cleanSessionId = sessionId?.trim() || undefined;
  const cleanOrderId = orderId?.trim() || "";
  const { status, order, payment, error, retry } = usePaymentAction(
    settings.action,
    cleanOrderId,
    cleanSessionId,
    method ? { method } : undefined,
  );

  if (status === "loading") {
    return (
      <CheckoutLoadingCard
        label={settings.loadingLabel}
        hint={settings.loadingHint}
      />
    );
  }

  if (status === "missing") {
    return (
      <CheckoutResultCard
        tone={settings.tone}
        icon={CircleAlert}
        eyebrow="Reference needed"
        title={settings.missingTitle}
        description={settings.missingDescription}
        actions={
          <>
            <Link href="/dashboard" className={primaryButtonClass}>
              My orders
              <ArrowRight className="size-3.5" />
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        }
      />
    );
  }

  if (status === "error" || !order) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Confirmation unavailable"
        title="Could not update your payment"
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

  const isPaid =
    order.paymentStatus === "paid" || payment?.paymentStatus === "Paid";
  const isCod =
    method === "cod" ||
    payment?.provider === "cod" ||
    order.paymentProvider === "cod" ||
    order.paymentMethod === "cash_on_delivery";
  const isCancelled =
    order.status === "cancelled" || order.paymentStatus === "failed";
  const codPlaced = outcome === "success" && isCod && !isCancelled && !isPaid;
  // If the server verified the order is actually paid (for example bKash/Stripe
  // confirmed after the customer landed on a cancel/fail URL), celebrate that.
  const isSuccess = isPaid || codPlaced;
  const notSuccessTone =
    outcome === "success" || isPaid ? "warning" : settings.tone;

  const cardTone = isSuccess
    ? "success"
    : notSuccessTone === "warning"
      ? "warning"
      : settings.tone;
  const cardIcon = isSuccess
    ? CheckCircle2
    : outcome === "success"
      ? Clock
      : settings.icon;
  const cardEyebrow = isSuccess
    ? codPlaced
      ? "Order placed"
      : "Payment successful"
    : outcome === "success"
      ? "Payment pending"
      : settings.eyebrow;
  const cardTitle = isSuccess
    ? codPlaced
      ? "Order placed — Cash on Delivery"
      : config.success.title
    : outcome === "success"
      ? "Your order is awaiting payment"
      : settings.title;
  const cardDescription = isSuccess
    ? codPlaced
      ? "Thank you! Your order has been placed. Please keep the exact cash ready and pay when your delivery arrives."
      : isCod
        ? "Your Cash on Delivery order is confirmed."
        : "Your payment has been verified and stored securely. Your order is confirmed and your cart has been cleared."
    : outcome === "success"
      ? "We could not confirm a completed payment yet. Please check My Orders or try again — you have not been marked paid."
      : settings.description;

  const paymentStatusLabel = isPaid
    ? "Paid"
    : payment?.paymentStatus || "Unpaid";

  return (
    <CheckoutResultCard
      tone={cardTone}
      icon={cardIcon}
      eyebrow={cardEyebrow}
      title={cardTitle}
      description={cardDescription}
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
            <Link href="/checkout" className={primaryButtonClass}>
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

        {codPlaced && (
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/80 p-4 text-xs font-semibold text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100">
            Order number <span className="font-extrabold">{order.orderNumber}</span> is
            placed with Cash on Delivery. Your payment status stays{" "}
            <strong>Unpaid</strong> until delivery and is marked <strong>Paid</strong>{" "}
            once delivered.
          </div>
        )}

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
            {isPaid ? (
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Payment status
              </p>
              <p className="mt-0.5 font-extrabold text-brand-deep">
                {paymentStatusLabel}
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
                {formatDateTime(
                  payment?.paidAt ||
                    (isPaid ? payment?.time : null) ||
                    order.paidAt ||
                    payment?.time ||
                    order.createdAt,
                )}
              </p>
            </div>
          </div>
        </div>

        <CheckoutOrderSummary order={order} showItems />
      </div>
    </CheckoutResultCard>
  );
}
