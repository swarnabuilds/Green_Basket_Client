"use client";

import {
  ArrowRight,
  BadgePercent,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShoppingBasket,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { ProductThumb, formatPrice } from "@/components/dashboard/shared";
import { removeFromCart, usePendingCartIds } from "@/lib/cart-store";
import type { CartEntry } from "@/lib/use-cart-products";
import type { CouponValidationResult } from "@/lib/coupon-types";
import { cn } from "@/lib/utils";

export const FREE_DELIVERY_THRESHOLD = 40;
export const DELIVERY_FEE = 3.99;

export type CheckoutTotals = {
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  remainingForFreeDelivery: number;
  itemCount: number;
};

export function calculateTotals(
  entries: CartEntry[],
  appliedCoupon: CouponValidationResult | null,
): CheckoutTotals {
  const subtotal = entries.reduce((sum, { product, quantity }) => {
    return sum + (product.effectivePrice ?? product.price) * quantity;
  }, 0);
  const activeCoupon =
    appliedCoupon && appliedCoupon.subtotal === subtotal ? appliedCoupon : null;
  const discountAmount = Math.min(
    subtotal,
    Math.max(0, activeCoupon?.discountAmount ?? 0),
  );
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  return {
    subtotal,
    discountAmount,
    deliveryFee,
    total: Math.max(0, subtotal - discountAmount + deliveryFee),
    remainingForFreeDelivery: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
    itemCount: entries.reduce((sum, entry) => sum + entry.quantity, 0),
  };
}

export function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Delivery Address", "Checkout & Payment", "Confirmation"];
  return (
    <ol className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
      {steps.map((label, index) => {
        const step = index + 1;
        const active = step === current;
        const done = step < current;
        return (
          <li key={label} className="flex items-center gap-2">
            {index > 0 && <span className="text-border">/</span>}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5",
                active
                  ? "bg-brand-deep text-white"
                  : done
                    ? "bg-emerald-500/15 text-emerald-700"
                    : "border border-border bg-card text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-4 place-items-center rounded-full text-[10px] font-extrabold",
                  active
                    ? "bg-white/20"
                    : done
                      ? "bg-emerald-500 text-white"
                      : "bg-secondary",
                )}
              >
                {done ? <Check className="size-2.5" /> : step}
              </span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function CheckoutSummaryCard({
  entries,
  totals,
  couponCode,
  onCouponCodeChange,
  appliedCoupon,
  onApplyCoupon,
  onClearCoupon,
  couponLoading,
  couponError,
  showRemove = true,
}: {
  entries: CartEntry[];
  totals: CheckoutTotals;
  couponCode: string;
  onCouponCodeChange: (value: string) => void;
  appliedCoupon: CouponValidationResult | null;
  onApplyCoupon: () => void;
  onClearCoupon: () => void;
  couponLoading: boolean;
  couponError: string | null;
  showRemove?: boolean;
}) {
  const pendingIds = usePendingCartIds();
  const storeName = entries[0]?.product.storeName ?? "GreenBasket";

  return (
    <section className="rounded-[2rem] border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Your basket
          </span>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-brand-deep">
            Order summary
          </h2>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">
          {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
        </span>
      </div>

      <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1">
        {entries.map(({ product, quantity }) => {
          const removing = pendingIds.includes(product.id);
          return (
            <li
              key={product.id}
              aria-busy={removing}
              className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/70 p-2.5"
            >
              <ProductThumb
                image={product.image}
                emoji={product.emoji}
                tint={product.tint}
                alt={product.name}
                className="size-12 rounded-xl"
                emojiClassName="text-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-brand-deep">
                  {product.name}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Store className="size-3 text-primary" />
                  <span className="truncate">{product.storeName}</span>
                </p>
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                  {formatPrice(product.effectivePrice ?? product.price)} × {quantity}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="text-xs font-extrabold text-brand-deep">
                  {formatPrice((product.effectivePrice ?? product.price) * quantity)}
                </span>
                {showRemove && (
                  <button
                    type="button"
                    disabled={removing}
                    onClick={() => {
                      if (removing) return;
                      removeFromCart(product.id);
                    }}
                    aria-label={`Remove ${product.name}`}
                    className="text-muted-foreground transition-colors hover:text-rose-600 disabled:cursor-wait disabled:opacity-60"
                  >
                    {removing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Coupon code */}
      <div className="mt-5 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
          <Tag className="size-3.5" />
          Have a coupon?
        </div>
        {appliedCoupon ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-3.5 py-2.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <div className="flex min-w-0 items-center gap-2 text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="size-4 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">
                  {appliedCoupon.coupon.code} applied
                </p>
                <p className="truncate text-[11px] opacity-80">
                  Saved {formatPrice(totals.discountAmount)} on this order
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearCoupon}
              aria-label="Remove coupon"
              className="grid size-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(event) => onCouponCodeChange(event.target.value.toUpperCase())}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onApplyCoupon();
                }
              }}
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-xs font-bold uppercase tracking-wide outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              disabled={couponLoading}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand-deep px-4 text-xs font-bold text-white transition-colors hover:bg-primary disabled:opacity-60"
            >
              {couponLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <BadgePercent className="size-3.5" />
              )}
              Apply
            </button>
          </div>
        )}
        {couponError && (
          <p role="alert" className="mt-2 text-[11px] font-semibold text-rose-600">
            {couponError}
          </p>
        )}
        <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
          Expiration and usage limits are verified on the server.
        </p>
      </div>

      <dl className="mt-5 space-y-3 border-t border-dashed border-border pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="font-bold text-brand-deep">{formatPrice(totals.subtotal)}</dd>
        </div>
        {totals.discountAmount > 0 && (
          <div className="flex items-center justify-between gap-3 text-emerald-700 dark:text-emerald-300">
            <dt className="inline-flex items-center gap-1.5 font-semibold">
              <BadgePercent className="size-3.5" />
              Coupon ({appliedCoupon?.coupon.code})
            </dt>
            <dd className="font-extrabold">−{formatPrice(totals.discountAmount)}</dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="font-bold text-brand-deep">
            {totals.deliveryFee === 0 ? (
              <span className="text-primary">Free</span>
            ) : (
              formatPrice(totals.deliveryFee)
            )}
          </dd>
        </div>
        <div className="border-t border-dashed border-border pt-3">
          <div className="flex items-end justify-between gap-3">
            <dt className="text-sm font-extrabold text-brand-deep">Total</dt>
            <dd className="text-2xl font-extrabold tracking-tight text-brand-deep">
              {formatPrice(totals.total)}
            </dd>
          </div>
          <p className="mt-1 text-right text-[11px] text-muted-foreground">
            {totals.deliveryFee === 0
              ? "You unlocked free delivery."
              : `Add ${formatPrice(totals.remainingForFreeDelivery)} more for free delivery.`}
          </p>
        </div>
      </dl>

      <div className="mt-5 flex items-center gap-2 rounded-2xl border border-border/70 bg-background/70 px-3.5 py-3 text-[11px] font-semibold text-muted-foreground">
        <Lock className="size-3.5 shrink-0 text-primary" />
        <span>
          Cash on Delivery or Card (Stripe) · <strong className="text-brand-deep">{storeName}</strong>
        </span>
      </div>
    </section>
  );
}

export function EmptyCheckout() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2rem] border border-dashed border-border bg-card/90 px-6 py-14 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-primary/10 text-primary">
        <ShoppingBasket className="size-9" />
      </span>
      <h2 className="mt-5 text-xl font-extrabold text-brand-deep">
        Your basket is empty
      </h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Add fresh products to your basket before filling out the delivery address
        and proceeding to checkout.
      </p>
      <Link
        href="/shop"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white transition-colors hover:bg-primary"
      >
        Browse products
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function PaymentTrustBadge() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
        <Lock className="size-3 text-primary" />
        SSL encrypted
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
        <CreditCard className="size-3 text-primary" />
        COD · Stripe Checkout
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
        <Truck className="size-3 text-primary" />
        Tracked delivery
      </span>
    </div>
  );
}

export const StripeTrustBadge = PaymentTrustBadge;
