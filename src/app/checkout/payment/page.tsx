"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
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
  PaymentTrustBadge,
  calculateTotals,
} from "@/components/checkout/checkout-summary";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { useSavedDelivery } from "@/lib/checkout-delivery";
import {
  getPaymentMethods,
  resolveCheckoutUrl,
  startCheckout,
} from "@/lib/checkout-client";
import type {
  CheckoutPaymentMethod,
  PaymentMethodsConfig,
} from "@/lib/checkout-types";
import { useCheckoutCoupon } from "@/lib/use-checkout-coupon";
import { useCartProducts } from "@/lib/use-cart-products";
import { useCartStatus, useHydrated } from "@/lib/cart-store";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export default function CheckoutPaymentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { entries, loading, error: cartError, hydrated } = useCartProducts();
  const cartStatus = useCartStatus();
  const appHydrated = useHydrated();
  const savedDelivery = useSavedDelivery();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [methods, setMethods] = useState<PaymentMethodsConfig | null>(null);
  const [selectedMethod, setSelectedMethod] =
    useState<CheckoutPaymentMethod>("cod");

  useEffect(() => {
    if (!sessionPending && !session?.user) {
      router.replace(
        `/login?next=${encodeURIComponent("/checkout/payment")}`,
      );
    }
  }, [sessionPending, session?.user, router]);

  useEffect(() => {
    if (appHydrated && !savedDelivery) {
      router.replace("/checkout");
    }
  }, [appHydrated, savedDelivery, router]);

  useEffect(() => {
    let cancelled = false;
    void getPaymentMethods().then((config) => {
      if (!cancelled) setMethods(config);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const methodOptions = useMemo(
    () =>
      [
        {
          id: "cod" as const,
          enabled: true,
          title: "Cash on Delivery",
          description: "Pay in cash when your order arrives at your door.",
          badge: "Always available",
          icon: Banknote,
        },
        {
          id: "stripe" as const,
          enabled: Boolean(methods?.stripe),
          title: "Card (Stripe)",
          description:
            "Continue to Stripe's official secure checkout page (checkout.stripe.com) to pay by credit or debit card.",
          badge:
            methods === null
              ? "Checking availability…"
              : methods.stripe
                ? "Card / 3D Secure"
                : "Unavailable",
          icon: CreditCard,
        },
        {
          id: "bkash" as const,
          enabled: Boolean(methods?.bkash),
          title: "bKash",
          description:
            "Pay with your bKash wallet on bKash's official hosted checkout page (charged in BDT).",
          badge:
            methods === null
              ? "Checking availability…"
              : methods.bkash
                ? "Mobile wallet · BDT"
                : "Unavailable",
          icon: Smartphone,
        },
      ] as const,
    [methods],
  );

  const activeMethod: CheckoutPaymentMethod = methodOptions.some(
    (option) => option.id === selectedMethod && option.enabled,
  )
    ? selectedMethod
    : "cod";

  const handlePay = async () => {
    if (!delivery || entries.length === 0 || submitting) return;
    setFormError(null);
    setSubmitting(true);

    try {
      // Express creates the real Stripe Checkout Session (hosted, PCI-compliant
      // card entry) and returns its URL. The browser never handles card data.
      const sessionResponse = await startCheckout({
        items: entries.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        delivery,
        paymentMethod: activeMethod,
        provider: activeMethod,
        ...(coupon.appliedCoupon
          ? { couponCode: coupon.appliedCoupon.coupon.code }
          : {}),
      });

      // Cart, delivery info and coupon are cleared on the confirmation screen
      // once the order is placed. Never clear delivery before placement succeeds.
      const checkoutUrl = resolveCheckoutUrl(sessionResponse, activeMethod);
      window.location.assign(checkoutUrl);
    } catch (error) {
      const message = getErrorMessage(
        error,
        activeMethod === "cod"
          ? "We could not place your order. Please try again."
          : "We could not start your online payment. Please try again.",
      );
      setFormError(message);
      toast({
        variant: "error",
        title: activeMethod === "cod" ? "Order could not be placed" : "Payment could not start",
        description: message,
      });
      setSubmitting(false);
    }
  };

  if (
    sessionPending ||
    !session?.user ||
    !appHydrated ||
    !hydrated ||
    loading ||
    cartStatus === "idle" ||
    cartStatus === "loading" ||
    !delivery
  ) {
    return (
      <CheckoutLoadingCard
        label="Preparing secure checkout…"
        hint="Verifying your delivery details and basket."
      />
    );
  }

  const bkashRate =
    methods?.bkashUsdToBdtRate && methods.bkashUsdToBdtRate > 0
      ? methods.bkashUsdToBdtRate
      : 122;
  const bkashAmountBdt = totals.total * bkashRate;

  const buttonLabel = submitting
    ? activeMethod === "cod"
      ? "Placing your order…"
      : activeMethod === "bkash"
        ? "Opening bKash Checkout…"
        : "Opening Stripe Checkout…"
    : activeMethod === "cod"
      ? `Place Order (Cash on Delivery) · $${totals.total.toFixed(2)}`
      : activeMethod === "bkash"
        ? `Pay ৳${bkashAmountBdt.toFixed(2)} with bKash`
        : `Pay $${totals.total.toFixed(2)} with Stripe`;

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

              {/* Payment method selector */}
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
                        Choose payment method
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Cash on Delivery, card via Stripe Checkout, or bKash.
                      </p>
                    </div>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Payment method"
                    className="mt-5 space-y-3"
                  >
                    {methodOptions.map((option) => {
                      const Icon = option.icon;
                      const checked = activeMethod === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          disabled={!option.enabled || submitting}
                          onClick={() => {
                            setFormError(null);
                            setSelectedMethod(option.id);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all",
                            checked
                              ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                              : "border-border/70 bg-background/70 hover:border-primary/40",
                            !option.enabled &&
                              "cursor-not-allowed opacity-50 hover:border-border/70",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-xl",
                                checked
                                  ? "bg-brand-deep text-white"
                                  : "bg-primary/10 text-primary",
                              )}
                            >
                              <Icon className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-brand-deep">
                                {option.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {option.description}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span
                              className={cn(
                                "grid size-5 place-items-center rounded-full border",
                                checked
                                  ? "border-primary bg-primary text-white"
                                  : "border-border",
                              )}
                            >
                              {checked && (
                                <span className="size-1.5 rounded-full bg-white" />
                              )}
                            </span>
                            <span className="text-[10px] font-semibold text-muted-foreground">
                              {option.badge}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-border/60 bg-background/70 px-4 py-3 text-xs">
                    <span className="font-semibold text-muted-foreground">
                      Amount {activeMethod === "cod" ? "to pay on delivery" : "to pay now"}
                    </span>
                    {activeMethod === "bkash" ? (
                      <span className="flex flex-col items-end">
                        <span className="text-base font-extrabold text-brand-deep">
                          ৳{bkashAmountBdt.toFixed(2)}
                        </span>
                        <span className="text-[10px] font-semibold text-muted-foreground">
                          BDT · order total ${totals.total.toFixed(2)} USD
                        </span>
                      </span>
                    ) : (
                      <span className="text-base font-extrabold text-brand-deep">
                        ${totals.total.toFixed(2)}
                      </span>
                    )}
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
                    {buttonLabel}
                  </button>

                  {activeMethod === "stripe" && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100">
                      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      You will be redirected to Stripe&apos;s official payment
                      page at checkout.stripe.com to enter your card details.
                      GreenBasket never sees or stores your card number.
                    </p>
                  )}

                  {activeMethod === "bkash" && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100">
                      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>
                        You will be redirected to bKash&apos;s official payment
                        page to complete your payment securely. GreenBasket never
                        sees or stores your bKash PIN. bKash charges in BDT, so{" "}
                        <strong>৳{bkashAmountBdt.toFixed(2)}</strong> will be
                        charged for your ${totals.total.toFixed(2)} USD order
                        (rate 1 USD = ৳{bkashRate.toFixed(2)}).
                      </span>
                    </p>
                  )}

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
                      Verified checkout
                    </span>
                  </div>
                </div>
              </section>

              <PaymentTrustBadge />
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
                Your cart is cleared once your order is placed successfully
                <ArrowRight className="size-3" />
              </p>
            </div>
          </div>
        )}
      </div>
    </CheckoutBackdrop>
  );
}
