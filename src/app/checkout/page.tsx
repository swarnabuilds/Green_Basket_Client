"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, ShieldCheck } from "lucide-react";
import {
  CheckoutBackdrop,
  CheckoutLoadingCard,
  secondaryButtonClass,
} from "@/components/checkout/checkout-result";
import { DeliveryAddressForm } from "@/components/checkout/delivery-address-form";
import {
  CheckoutSteps,
  CheckoutSummaryCard,
  EmptyCheckout,
  PaymentTrustBadge,
  calculateTotals,
} from "@/components/checkout/checkout-summary";
import {
  saveCheckoutCoupon,
  saveDeliveryInfo,
  useSavedDelivery,
} from "@/lib/checkout-delivery";
import type { DeliveryInfo } from "@/lib/order-types";
import { useCheckoutCoupon } from "@/lib/use-checkout-coupon";
import { useCartProducts } from "@/lib/use-cart-products";
import { useCartStatus } from "@/lib/cart-store";
import { authClient } from "@/lib/auth-client";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const cartStatus = useCartStatus();
  const { entries, loading, error: cartError, hydrated } = useCartProducts();
  const initialDelivery = useSavedDelivery();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionPending && !session?.user) {
      router.replace(`/login?next=${encodeURIComponent("/checkout")}`);
    }
  }, [sessionPending, session?.user, router]);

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

  const handleDeliverySubmit = (delivery: DeliveryInfo) => {
    setFormError(null);
    setSubmitting(true);
    saveDeliveryInfo(delivery);
    if (coupon.appliedCoupon) {
      saveCheckoutCoupon(coupon.appliedCoupon.coupon.code);
    } else {
      saveCheckoutCoupon("");
    }
    router.push("/checkout/payment");
  };

  if (
    sessionPending ||
    !session?.user ||
    !hydrated ||
    loading ||
    cartStatus === "idle" ||
    cartStatus === "loading"
  ) {
    return (
      <CheckoutLoadingCard
        label="Preparing checkout…"
        hint="Loading your basket, session and delivery details."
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
          <span className="text-brand-deep">Checkout</span>
        </nav>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              Almost there
            </span>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Delivery &amp; checkout
            </h1>
          </div>
          <CheckoutSteps current={1} />
        </div>

        {cartError ? (
          <div className="mt-8">
            <div
              role="alert"
              className="rounded-[2rem] border border-rose-200 bg-rose-50 px-6 py-8 text-center dark:border-rose-500/25 dark:bg-rose-500/10"
            >
              <p className="text-sm font-bold text-rose-700 dark:text-rose-200">
                {cartError}
              </p>
              <button
                type="button"
                onClick={() => router.refresh()}
                className={`${secondaryButtonClass} mt-4`}
              >
                Try again
              </button>
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="mt-8">
            <EmptyCheckout />
          </div>
        ) : (
          <div className="animate-fade-up mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="space-y-5">
              <DeliveryAddressForm
                initialDelivery={initialDelivery}
                submitting={submitting}
                formError={formError}
                onSubmit={handleDeliverySubmit}
              />

              <div className="flex flex-col gap-3 rounded-[2rem] border border-border/70 bg-card/80 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <ShieldCheck className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-brand-deep">
                      Cash on Delivery, Card (Stripe) or bKash
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Choose your payment method on the next step. You never pay
                      online for Cash on Delivery.
                    </p>
                  </div>
                </div>
                <PaymentTrustBadge />
              </div>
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
              />
              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <CreditCard className="size-3.5 text-primary" />
                Cash on Delivery · Stripe · bKash
              </div>
            </div>
          </div>
        )}
      </div>
    </CheckoutBackdrop>
  );
}
