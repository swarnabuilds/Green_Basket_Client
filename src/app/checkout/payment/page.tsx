"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import {
  CheckoutBackdrop,
  CheckoutLoadingCard,
} from "@/components/checkout/checkout-result";
import {
  CheckoutSteps,
  CheckoutSummaryCard,
  EmptyCheckout,
  StripeTrustBadge,
  calculateTotals,
} from "@/components/checkout/checkout-summary";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { clearDeliveryInfo, useSavedDelivery } from "@/lib/checkout-delivery";
import { getStripeJs, startStripeCheckout } from "@/lib/checkout-client";
import { useCheckoutCoupon } from "@/lib/use-checkout-coupon";
import { useCartProducts } from "@/lib/use-cart-products";
import { useHydrated } from "@/lib/cart-store";

export default function CheckoutPaymentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { entries, loading, error: cartError, hydrated } = useCartProducts();
  const appHydrated = useHydrated();
  const savedDelivery = useSavedDelivery();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (appHydrated && !savedDelivery) {
      router.replace("/checkout");
    }
  }, [appHydrated, savedDelivery, router]);

  const delivery = savedDelivery;

  const subtotal = useMemo(
    () =>
      entries.reduce(
        (sum, { product, quantity }) =>
          sum + (product.effectivePrice ?? product.price) * quantity,
        0,
      ),
    [entries],
  );
  const coupon = useCheckoutCoupon(subtotal, entries[0]?.product.storeId ?? null);
  const totals = calculateTotals(entries, coupon.appliedCoupon);

  const handlePay = async () => {
    if (!delivery || entries.length === 0 || submitting) return;
    setFormError(null);
    setSubmitting(true);

    try {
      // Load Stripe.js using NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY from .env.
      const stripe = await getStripeJs();
      if (!stripe) {
        throw new Error(
          "Stripe is not configured. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in .env.",
        );
      }

      // Best-effort Radar session for Stripe's client-side fraud signals.
      try {
        await stripe.createRadarSession();
      } catch {
        // Radar is optional for test mode.
      }

      const session = await startStripeCheckout({
        items: entries.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        delivery,
        ...(coupon.appliedCoupon
          ? { couponCode: coupon.appliedCoupon.coupon.code }
          : {}),
      });

      clearDeliveryInfo();
      window.location.assign(session.url);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not start your Stripe payment. Please try again.",
      );
      setFormError(message);
      toast({
        variant: "error",
        title: "Payment could not start",
        description: message,
      });
      setSubmitting(false);
    }
  };

  if (!appHydrated || !hydrated || loading || !delivery) {
    return (
      <CheckoutLoadingCard
        label="Preparing secure checkout…"
        hint="Verifying your delivery details and basket."
      />
    );
  }

  return (
    <CheckoutBackdrop>
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
        >
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <span className="text-border">/</span>
          <Link href="/cart" className="transition-colors hover:text-primary">
            Cart
          </Link>
          <span className="text-border">/</span>
          <Link href="/checkout" className="transition-colors hover:text-primary">
            Delivery Address
          </Link>
          <span className="text-border">/</span>
          <span className="text-brand-deep">Checkout</span>
        </nav>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              Secure payment
            </span>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Checkout &amp; payment
            </h1>
          </div>
          <CheckoutSteps current={2} />
        </div>

        {cartError ? (
          <div
            role="alert"
            className="mt-8 rounded-[2rem] border border-rose-200 bg-rose-50 px-6 py-8 text-center dark:border-rose-500/25 dark:bg-rose-500/10"
          >
            <p className="text-sm font-bold text-rose-700 dark:text-rose-200">
              {cartError}
            </p>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="mt-4 inline-flex h-10 items-center rounded-full border border-border bg-card px-5 text-xs font-bold text-brand-deep"
            >
              Try again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="mt-8">
            <EmptyCheckout />
          </div>
        ) : (
          <div className="animate-fade-up mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="space-y-5">
              {/* Delivery details recap */}
              <section className="rounded-[2rem] border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                      <MapPin className="size-5" />
                    </span>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                        Step 1 complete
                      </span>
                      <h2 className="text-lg font-extrabold tracking-tight text-brand-deep">
                        Delivery address
                      </h2>
                    </div>
                  </div>
                  <Link
                    href="/checkout"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                  >
                    Edit
                  </Link>
                </div>

                <dl className="mt-5 space-y-3 rounded-2xl border border-border/70 bg-background/70 p-4 text-xs">
                  <div className="flex items-start gap-3">
                    <UserRound className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Customer Name
                      </dt>
                      <dd className="mt-0.5 font-bold text-brand-deep">
                        {delivery.name}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Contact Number
                      </dt>
                      <dd className="mt-0.5 font-bold text-brand-deep">
                        {delivery.contactNumber}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Delivery Address
                      </dt>
                      <dd className="mt-0.5 font-semibold leading-relaxed text-brand-deep">
                        {delivery.address}
                      </dd>
                    </div>
                  </div>
                </dl>
              </section>

              {/* Stripe payment panel */}
              <section className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-lime-300/25 blur-3xl"
                />
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl bg-brand-deep text-white shadow-lg shadow-emerald-950/15">
                      <CreditCard className="size-5" />
                    </span>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                        Step 2 of 2
                      </span>
                      <h2 className="text-lg font-extrabold tracking-tight text-brand-deep">
                        Pay securely with Stripe
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        You&apos;ll be redirected to Stripe&apos;s hosted payment page.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/70 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-xl bg-indigo-500/10 font-extrabold text-indigo-600">
                        S
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-brand-deep">
                          Stripe Checkout
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Credit / debit card · 3D Secure
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-extrabold text-brand-deep">
                      ${totals.total.toFixed(2)}
                    </span>
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
                    >
                      <TriangleAlert className="size-4 shrink-0" />
                      {formError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void handlePay()}
                    disabled={submitting}
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Lock className="size-4" />
                    )}
                    {submitting
                      ? "Opening Stripe Checkout…"
                      : `Pay $${totals.total.toFixed(2)} with Stripe`}
                  </button>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <Link
                      href="/checkout"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ArrowLeft className="size-3.5" />
                      Back to delivery details
                    </Link>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                      <ShieldCheck className="size-3.5" />
                      PCI DSS compliant
                    </span>
                  </div>
                </div>
              </section>

              <StripeTrustBadge />
            </div>

            <div className="space-y-4 lg:sticky lg:top-6">
              <CheckoutSummaryCard
                entries={entries}
                totals={totals}
                couponCode={coupon.couponCode}
                onCouponCodeChange={coupon.setCouponCode}
                appliedCoupon={coupon.appliedCoupon}
                onApplyCoupon={() => void coupon.apply()}
                onClearCoupon={coupon.clear}
                couponLoading={coupon.loading}
                couponError={coupon.error}
                showRemove={false}
              />
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                After payment succeeds, your cart is cleared automatically
                <ArrowRight className="size-3" />
              </p>
            </div>
          </div>
        )}
      </div>
    </CheckoutBackdrop>
  );
}
