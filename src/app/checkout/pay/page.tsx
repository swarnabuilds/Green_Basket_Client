"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  CircleAlert,
  CircleX,
  CreditCard,
  Info,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import {
  CheckoutBackdrop,
  CheckoutLoadingCard,
  CheckoutOrderSummary,
  CheckoutResultCard,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/checkout/checkout-result";
import {
  ErrorState,
  ProductThumb,
  Spinner,
  formatPrice,
} from "@/components/dashboard/shared";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import {
  cancelOrderPayment,
  completeOrderPayment,
  failOrderPayment,
  getCustomerOrder,
} from "@/lib/customer-api";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type DemoAction = "pay" | "fail" | "cancel";

export default function CheckoutPayPage() {
  return (
    <Suspense fallback={<CheckoutLoadingCard label="Loading secure payment…" />}>
      <PayContent />
    </Suspense>
  );
}

function PayContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order")?.trim() ?? "";

  if (!orderId) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Payment link incomplete"
        title="Missing order reference"
        description="This payment link does not include an order. Open your cart to start checkout again, or check My Orders from your dashboard."
        actions={
          <>
            <Link href="/cart" className={primaryButtonClass}>
              Back to cart
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to dashboard
            </Link>
          </>
        }
      />
    );
  }

  return <DemoPayment orderId={orderId} />;
}

function DemoPayment({ orderId }: { orderId: string }) {
  const { toast } = useToast();
  const router = useRouter();

  const loadOrder = useCallback(
    (signal: AbortSignal) => getCustomerOrder(orderId, signal),
    [orderId],
  );
  const { data, error, loading, refetch } = useAsyncData(
    loadOrder,
    "We could not load this order for payment.",
  );

  const [action, setAction] = useState<DemoAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const order = data?.order ?? null;

  const runAction = async (kind: DemoAction) => {
    if (!order || action) return;

    setAction(kind);
    setActionError(null);

    try {
      if (kind === "pay") {
        await completeOrderPayment(order.id);
        router.push(`/checkout/success?order=${encodeURIComponent(order.id)}`);
      } else if (kind === "fail") {
        await failOrderPayment(order.id);
        router.push(`/checkout/fail?order=${encodeURIComponent(order.id)}`);
      } else {
        await cancelOrderPayment(order.id);
        router.push(`/checkout/cancel?order=${encodeURIComponent(order.id)}`);
      }
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not process this payment action. Please try again.",
      );
      setActionError(message);
      toast({
        variant: "error",
        title: "Payment action failed",
        description: message,
      });
      setAction(null);
    }
  };

  if (loading && !order) {
    return (
      <CheckoutLoadingCard
        label="Loading secure payment…"
        hint="Fetching your order details from GreenBasket."
      />
    );
  }

  if (error && !order) {
    return (
      <CheckoutBackdrop>
        <div className="mx-auto max-w-xl">
          <ErrorState
            eyebrow="Payment paused"
            title="Could not load this order"
            message={error}
            hint="Retry loading the order, or return to your basket to start again."
            onRetry={refetch}
            showNavigation
          />
          <div className="mt-5 flex justify-center">
            <Link href="/cart" className={secondaryButtonClass}>
              Back to cart
            </Link>
          </div>
        </div>
      </CheckoutBackdrop>
    );
  }

  if (!order) {
    return (
      <CheckoutResultCard
        tone="error"
        icon={CircleAlert}
        eyebrow="Payment unavailable"
        title="We could not find this order"
        description="The order may have been removed or belongs to a different account. Please return to your cart and try again."
        actions={
          <>
            <Link href="/cart" className={primaryButtonClass}>
              Back to cart
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to dashboard
            </Link>
          </>
        }
      />
    );
  }

  /* --------------------------- Already paid ---------------------------- */
  if (order.paymentStatus === "paid") {
    return (
      <CheckoutResultCard
        tone="success"
        icon={CheckCircle2}
        eyebrow="Payment complete"
        title="This order is already paid"
        description="You are all set — there is nothing left to pay for this order. Open the confirmation to review your receipt details."
        actions={
          <>
            <Link
              href={`/checkout/success?order=${encodeURIComponent(order.id)}`}
              className={primaryButtonClass}
            >
              View confirmation
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to My Orders
            </Link>
          </>
        }
      >
        <CheckoutOrderSummary order={order} showItems={false} />
      </CheckoutResultCard>
    );
  }

  /* ---------------------------- Cancelled ----------------------------- */
  if (order.status === "cancelled") {
    return (
      <CheckoutResultCard
        tone={order.paymentStatus === "failed" ? "error" : "warning"}
        icon={CircleX}
        eyebrow="Order cancelled"
        title={
          order.paymentStatus === "failed"
            ? "Payment did not go through"
            : "This order was cancelled"
        }
        description="This order is no longer waiting for payment. Return to your cart to review your items or start a new checkout."
        actions={
          <>
            <Link href="/checkout" className={primaryButtonClass}>
              Return to checkout
            </Link>
            <Link href="/cart" className={secondaryButtonClass}>
              View cart
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        }
      >
        <CheckoutOrderSummary order={order} showItems={false} />
      </CheckoutResultCard>
    );
  }

  /* ----------------------- Awaiting payment (demo) --------------------- */
  const busy = action !== null;

  return (
    <CheckoutBackdrop>
      <div className="mx-auto max-w-5xl">
        <div className="animate-fade-up grid gap-5 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {/* Payment panel */}
          <section className="relative overflow-hidden rounded-[2.25rem] border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-lime-300/25 blur-3xl"
            />

            <div className="relative flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700">
                  <Sparkles className="size-3.5" />
                  Demo payment gateway
                </span>
                <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
                  Complete your payment
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Order{" "}
                  <span className="font-bold text-foreground/80">
                    {order.orderNumber}
                  </span>{" "}
                  from {order.storeName}
                </p>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-lg shadow-emerald-950/15">
                <CreditCard className="size-5" />
              </span>
            </div>

            {/* Amount due */}
            <div className="relative mt-6 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 p-5 text-white sm:p-6">
              <div
                aria-hidden
                className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-20"
              />
              <div className="relative">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-lime">
                  Amount due
                </p>
                <p className="mt-1.5 text-4xl font-extrabold tracking-tight sm:text-[2.6rem]">
                  {formatPrice(order.total)}
                </p>
                <dl className="mt-4 grid gap-2 text-[11px] text-white/70 sm:grid-cols-2">
                  <div>
                    <dt className="text-white/50">Order number</dt>
                    <dd className="mt-0.5 font-mono text-xs font-semibold text-white/95">
                      {order.orderNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-white/50">Transaction ID</dt>
                    <dd className="mt-0.5 break-all font-mono text-xs font-semibold text-white/95">
                      {order.transactionId ?? "—"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Demo notice */}
            <div className="relative mt-5 flex gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 p-3.5 text-[11px] font-medium leading-relaxed text-amber-900">
              <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>
                <strong className="font-bold">Demo mode:</strong> no real card
                is charged. Stripe is not configured on this server, so you can
                simulate each payment outcome below to test the full order
                flow.
              </span>
            </div>

            {actionError && (
              <div
                role="alert"
                className="relative mt-4 rounded-2xl border border-rose-200/70 bg-rose-50/70 px-4 py-3 text-xs font-semibold leading-relaxed text-rose-700"
              >
                {actionError}
              </div>
            )}

            {/* Actions */}
            <div className="relative mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => runAction("pay")}
                disabled={busy}
                aria-busy={action === "pay"}
                className={cn(
                  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:pointer-events-none disabled:opacity-60",
                  action === "pay" && "btn-loading",
                )}
              >
                {action === "pay" ? (
                  <>
                    <Spinner className="size-4" />
                    Processing payment…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-4" />
                    Pay {formatPrice(order.total)} now
                  </>
                )}
              </button>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => runAction("fail")}
                  disabled={busy}
                  aria-busy={action === "fail"}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 disabled:pointer-events-none disabled:opacity-60",
                    action === "fail" && "btn-loading",
                  )}
                >
                  {action === "fail" ? (
                    <>
                      <Spinner className="size-3.5" />
                      Simulating failure…
                    </>
                  ) : (
                    <>
                      <CircleX className="size-4" />
                      Simulate failed payment
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => runAction("cancel")}
                  disabled={busy}
                  aria-busy={action === "cancel"}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-60",
                    action === "cancel" && "btn-loading",
                  )}
                >
                  {action === "cancel" ? (
                    <>
                      <Spinner className="size-3.5" />
                      Cancelling…
                    </>
                  ) : (
                    "Cancel payment"
                  )}
                </button>
              </div>
            </div>

            <p className="relative mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
              <Lock className="size-3.5 text-primary" />
              Stock is reserved for this order while payment is pending.
            </p>
          </section>

          {/* Order summary */}
          <aside className="rounded-[2.25rem] border border-border/70 bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-brand-deep sm:text-lg">
                  Order summary
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-primary">
                  {order.storeName}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground">
                {order.itemsCount}{" "}
                {order.itemsCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {order.items.map((item, index) => (
                <li
                  key={`${item.productId}-${index}`}
                  className="flex items-center gap-3"
                >
                  <ProductThumb
                    image={item.image}
                    emoji={item.emoji}
                    alt={item.name}
                    className="size-12 rounded-2xl"
                    emojiClassName="text-2xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-brand-deep">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-brand-deep">
                    {formatPrice(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2.5 border-t border-dashed border-border pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-bold text-brand-deep">
                  {formatPrice(order.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="font-bold text-brand-deep">
                  {order.deliveryFee === 0 ? (
                    <span className="text-primary">Free</span>
                  ) : (
                    formatPrice(order.deliveryFee)
                  )}
                </dd>
              </div>
              <div className="flex items-end justify-between gap-3 border-t border-dashed border-border pt-3">
                <dt className="font-extrabold text-brand-deep">Total</dt>
                <dd className="text-2xl font-extrabold tracking-tight text-brand-deep">
                  {formatPrice(order.total)}
                </dd>
              </div>
            </dl>

            {order.delivery && (
              <div className="mt-5 space-y-2.5 border-t border-border/70 pt-4 text-[11px] leading-relaxed text-muted-foreground">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span className="text-foreground/75">
                    {order.delivery.address}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <UserRound className="size-3.5 shrink-0 text-primary" />
                  <span className="text-foreground/75">
                    {order.delivery.name}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0 text-primary" />
                  <span className="text-foreground/75">
                    {order.delivery.contactNumber}
                  </span>
                </p>
              </div>
            )}

            <Link
              href="/cart"
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
            >
              Back to cart
            </Link>
          </aside>
        </div>
      </div>
    </CheckoutBackdrop>
  );
}
