"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Tag,
  Trash2,
  TriangleAlert,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import {
  CheckoutBackdrop,
  CheckoutLoadingCard,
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
import { authClient } from "@/lib/auth-client";
import { removeFromCart } from "@/lib/cart-store";
import { validateCoupon } from "@/lib/coupon-api";
import type { CouponValidationResult } from "@/lib/coupon-types";
import { createCheckoutOrder } from "@/lib/customer-api";
import type { DeliveryInfo } from "@/lib/order-types";
import type { CartEntry } from "@/lib/use-cart-products";
import { useCartProducts } from "@/lib/use-cart-products";
import { cn } from "@/lib/utils";

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 3.99;

type DeliveryErrors = Partial<Record<keyof DeliveryInfo, string>>;

const inputClass =
  "h-12 w-full rounded-2xl border border-border bg-background pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

const errorInputClass =
  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10";

/* -------------------------------------------------------------------------- */
/*  Checkout page                                                             */
/* -------------------------------------------------------------------------- */

export default function CheckoutPage() {
  const { toast } = useToast();
  const { data: session, isPending } = authClient.useSession();
  const { entries, missing, loading, error, hydrated, refetch } =
    useCartProducts();

  if (isPending) {
    return <CheckoutLoadingCard label="Preparing your checkout…" />;
  }

  if (!session?.user) {
    return (
      <CheckoutResultCard
        tone="info"
        icon={Lock}
        eyebrow="Sign in required"
        title="Sign in to complete your order"
        description="Your basket is saved on this device. Sign in or create an account to add delivery details and pay securely."
        actions={
          <>
            <Link href="/login?next=/checkout" className={primaryButtonClass}>
              Sign in to checkout
              <ArrowRight className="size-4" />
            </Link>
            <Link href="/cart" className={secondaryButtonClass}>
              Back to cart
            </Link>
          </>
        }
      />
    );
  }

  if (!hydrated || loading) {
    return <CheckoutLoadingCard label="Loading your basket…" />;
  }

  if (error) {
    return (
      <CheckoutBackdrop>
        <div className="mx-auto max-w-xl">
          <ErrorState
            eyebrow="Checkout paused"
            title="Could not load your basket"
            message={error}
            hint="Your basket is safe. Retry loading it, or navigate home and come back in a moment."
            onRetry={refetch}
            showNavigation
          />
        </div>
      </CheckoutBackdrop>
    );
  }

  if (entries.length === 0 && missing.length === 0) {
    return (
      <CheckoutResultCard
        tone="info"
        icon={ShoppingBasket}
        eyebrow="Checkout"
        title="Your basket is empty"
        description="Add a few fresh picks before heading to checkout."
        actions={
          <>
            <Link href="/shop" className={primaryButtonClass}>
              Browse the shop
              <ArrowRight className="size-4" />
            </Link>
            <Link href="/dashboard" className={secondaryButtonClass}>
              Go to dashboard
            </Link>
          </>
        }
      />
    );
  }

  if (missing.length > 0) {
    const removeUnavailable = () => {
      for (const line of missing) removeFromCart(line.productId);
      toast({
        variant: "info",
        title: "Unavailable items removed",
        description:
          "You can continue to checkout with the rest of your basket.",
      });
    };

    return (
      <CheckoutResultCard
        tone="warning"
        icon={TriangleAlert}
        eyebrow="Basket needs attention"
        title="Some items are no longer available"
        description={`${missing.length} ${
          missing.length === 1 ? "product" : "products"
        } in your basket ${
          missing.length === 1 ? "is" : "are"
        } no longer sold by the store. Remove ${
          missing.length === 1 ? "it" : "them"
        } to continue to checkout.`}
        actions={
          <>
            <button
              type="button"
              onClick={removeUnavailable}
              className={primaryButtonClass}
            >
              <Trash2 className="size-4" />
              Remove unavailable items
            </button>
            <Link href="/cart" className={secondaryButtonClass}>
              Back to cart
            </Link>
          </>
        }
      />
    );
  }

  const stores = Array.from(
    new Set(
      entries
        .map((entry) => entry.product.storeName)
        .filter((name): name is string => Boolean(name)),
    ),
  );

  if (stores.length > 1) {
    return (
      <CheckoutResultCard
        tone="warning"
        icon={Store}
        eyebrow="One store per order"
        title="Your basket has items from multiple stores"
        description={`We found items from ${stores.length} stores (${stores.join(
          ", ",
        )}). Please check out one store at a time — remove the items from the other stores in your basket to continue.`}
        actions={
          <>
            <Link href="/cart" className={primaryButtonClass}>
              Review basket
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        }
      />
    );
  }

  const stockIssues = entries.filter(
    (entry) =>
      entry.product.stock <= 0 || entry.quantity > entry.product.stock,
  );

  if (stockIssues.length > 0) {
    const names = stockIssues.map((entry) => entry.product.name).join(", ");
    return (
      <CheckoutResultCard
        tone="warning"
        icon={TriangleAlert}
        eyebrow="Stock changed"
        title="Some quantities need adjusting"
        description={`These items are sold out or exceed the available stock: ${names}. Update your basket to continue.`}
        actions={
          <>
            <Link href="/cart" className={primaryButtonClass}>
              Review basket
            </Link>
            <Link href="/shop" className={secondaryButtonClass}>
              Continue shopping
            </Link>
          </>
        }
      />
    );
  }

  const customer = session.user;

  return (
    <CheckoutForm
      key={customer.id}
      user={{
        name: customer.name,
        email: customer.email,
      }}
      entries={entries}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Delivery form + order summary                                             */
/* -------------------------------------------------------------------------- */

function CheckoutForm({
  user,
  entries,
}: {
  user: { name?: string | null; email?: string | null };
  entries: CartEntry[];
}) {
  const { toast } = useToast();

  const [name, setName] = useState(user.name ?? "");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponResult, setCouponResult] = useState<CouponValidationResult | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const subtotal = entries.reduce((sum, { product, quantity }) => {
    const unitPrice = product.effectivePrice ?? product.price;
    return sum + unitPrice * quantity;
  }, 0);
  // Discounts are calculated and validated server-side; never trust client math on submit.
  const appliedCoupon =
    couponResult && couponResult.subtotal === subtotal ? couponResult : null;
  const discountAmount = Math.min(
    subtotal,
    Math.max(0, appliedCoupon?.discountAmount ?? 0),
  );
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);
  const itemCount = entries.reduce((sum, entry) => sum + entry.quantity, 0);
  const storeName = entries[0]?.product.storeName ?? "GreenBasket";
  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal,
  );

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    setCouponError(null);
    if (!code) {
      setCouponError("Enter a coupon code to apply.");
      return;
    }
    setCouponLoading(true);
    try {
      const result = await validateCoupon({
        code,
        subtotal,
        storeId: entries[0]?.product.storeId ?? null,
      });
      if (!result.valid) {
        setCouponResult(null);
        setCouponError(result.message || "This coupon is not valid.");
        return;
      }
      setCouponResult(result);
      setCouponCode(code);
      toast({
        variant: "success",
        title: "Coupon applied",
        description: `${result.coupon.code} saved ${formatPrice(result.discountAmount)}.`,
      });
    } catch (error) {
      setCouponResult(null);
      setCouponError(getErrorMessage(error, "We could not validate this coupon."));
    } finally {
      setCouponLoading(false);
    }
  };

  const clearCoupon = () => {
    setCouponCode("");
    setCouponResult(null);
    setCouponError(null);
  };

  const clearError = (key: keyof DeliveryInfo) => {
    setErrors((previous) =>
      previous[key] ? { ...previous, [key]: undefined } : previous,
    );
  };

  // Mirrors the validation rules on the backend so shoppers get instant feedback.
  const validate = (): DeliveryInfo | null => {
    const next: DeliveryErrors = {};
    const trimmedName = name.trim();
    const trimmedContact = contactNumber.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      next.name = "Please enter the customer name (2 to 80 characters).";
    }
    if (!/^[0-9+\-\s()]{6,20}$/.test(trimmedContact)) {
      next.contactNumber =
        "Enter a valid contact number (6 to 20 digits). Digits, spaces, +, -, ( ) are allowed.";
    }
    if (trimmedAddress.length < 10 || trimmedAddress.length > 300) {
      next.address =
        "Please enter a delivery address (10 to 300 characters).";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return null;

    return {
      name: trimmedName,
      contactNumber: trimmedContact,
      address: trimmedAddress,
    };
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const delivery = validate();
    if (!delivery) return;

    setSubmitting(true);
    try {
      const response = await createCheckoutOrder({
        items: entries.map((entry) => ({
          productId: entry.product.id,
          quantity: entry.quantity,
        })),
        delivery,
        ...(appliedCoupon ? { couponCode: appliedCoupon.coupon.code } : {}),
      });
      // Hand off to Stripe Checkout or the built-in demo payment page.
      window.location.assign(response.paymentUrl);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not start your checkout. Please try again.",
      );
      setFormError(message);
      toast({
        variant: "error",
        title: "Checkout failed",
        description: message,
      });
      setSubmitting(false);
    }
  };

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

        <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-lg shadow-emerald-950/15">
              <CreditCard className="size-6" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                Secure checkout
              </span>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
                Delivery &amp; payment
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Tell us where to deliver your order from {storeName}. You will
                pay on the next secure step.
              </p>
            </div>
          </div>
          <Link
            href="/cart"
            className="inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-5 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
          >
            Edit basket
          </Link>
        </header>

        {/* Progress steps */}
        <ol className="mt-7 flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <li className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3.5 py-2 text-emerald-700">
            <span className="grid size-5 place-items-center rounded-full bg-emerald-500 text-[10px] text-white">
              1
            </span>
            Basket
          </li>
          <li aria-hidden className="h-px w-6 bg-border" />
          <li className="inline-flex items-center gap-2 rounded-full bg-brand-deep px-3.5 py-2 text-white shadow-md shadow-emerald-950/15">
            <span className="grid size-5 place-items-center rounded-full bg-white/20 text-[10px]">
              2
            </span>
            Delivery &amp; payment
          </li>
          <li aria-hidden className="h-px w-6 bg-border" />
          <li className="inline-flex items-center gap-2 rounded-full bg-secondary/70 px-3.5 py-2 text-muted-foreground">
            <span className="grid size-5 place-items-center rounded-full bg-card text-[10px]">
              3
            </span>
            Confirmation
          </li>
        </ol>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          {/* Delivery form */}
          <section className="animate-fade-up rounded-[2rem] border border-border/70 bg-card p-5 shadow-sm sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <MapPin className="size-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-brand-deep sm:text-xl">
                  Delivery details
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  We only use these details to deliver this order. Fields are
                  checked before payment starts.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200/70 bg-rose-50/70 px-4 py-3 text-xs font-semibold leading-relaxed text-rose-700"
                >
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="mb-1.5 block text-xs font-bold text-foreground/80"
                  >
                    Customer name
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="checkout-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      maxLength={80}
                      onChange={(event) => {
                        setName(event.target.value);
                        clearError("name");
                      }}
                      placeholder="Full name for delivery"
                      aria-invalid={Boolean(errors.name)}
                      className={cn(
                        inputClass,
                        errors.name && errorInputClass,
                      )}
                    />
                  </div>
                  {errors.name ? (
                    <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                      {errors.name}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Pre-filled from your account — edit if needed.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1.5 block text-xs font-bold text-foreground/80"
                  >
                    Contact number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="checkout-phone"
                      type="tel"
                      autoComplete="tel"
                      value={contactNumber}
                      maxLength={20}
                      onChange={(event) => {
                        setContactNumber(event.target.value);
                        clearError("contactNumber");
                      }}
                      placeholder="e.g. +1 555 123 4567"
                      aria-invalid={Boolean(errors.contactNumber)}
                      className={cn(
                        inputClass,
                        errors.contactNumber && errorInputClass,
                      )}
                    />
                  </div>
                  {errors.contactNumber ? (
                    <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                      {errors.contactNumber}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      The delivery rider may call this number.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="checkout-address"
                    className="text-xs font-bold text-foreground/80"
                  >
                    Delivery address
                  </label>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {address.trim().length}/300
                  </span>
                </div>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
                  <textarea
                    id="checkout-address"
                    rows={3}
                    autoComplete="street-address"
                    value={address}
                    maxLength={300}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      clearError("address");
                    }}
                    placeholder="House / apartment, street, area, city, ZIP code"
                    aria-invalid={Boolean(errors.address)}
                    className={cn(
                      "w-full resize-y rounded-2xl border border-border bg-background py-3 pl-11 pr-4 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10",
                      errors.address && errorInputClass,
                    )}
                  />
                </div>
                {errors.address && (
                  <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                    {errors.address}
                  </p>
                )}
              </div>

              {/* Payment info */}
              <div className="flex gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-sm">
                  <CreditCard className="size-[18px]" />
                </span>
                <div className="text-xs leading-relaxed text-foreground/75">
                  <p className="font-bold text-brand-deep">
                    Pay {formatPrice(total)} on the next step
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    After you place the order you will be redirected to a
                    secure payment page. Your items are reserved while payment
                    is pending, and your order is confirmed as soon as payment
                    succeeds.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/cart"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                >
                  Back to cart
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  className={cn(
                    "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-7 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:pointer-events-none disabled:opacity-60",
                    submitting && "btn-loading",
                  )}
                >
                  {submitting ? (
                    <>
                      <Spinner className="size-4" />
                      Starting secure payment…
                    </>
                  ) : (
                    <>
                      <Lock className="size-4" />
                      Continue to payment
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Encrypted &amp; secure
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="size-3.5 text-primary" />
                  Stock reserved while you pay
                </span>
              </div>
            </form>
          </section>

          {/* Order summary */}
          <aside
            className="animate-fade-up rounded-[2rem] border border-border/70 bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-24"
            style={{ animationDelay: "60ms" }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-brand-deep sm:text-lg">
                  Order summary
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                  <Store className="size-3.5" />
                  {storeName}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {entries.map(({ product, quantity }) => {
                const unitPrice = product.effectivePrice ?? product.price;
                return (
                  <li key={product.id} className="flex items-center gap-3">
                    <ProductThumb
                      image={product.image}
                      emoji={product.emoji}
                      tint={product.tint}
                      alt={product.name}
                      className="size-12 rounded-2xl"
                      emojiClassName="text-2xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-brand-deep">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatPrice(unitPrice)} × {quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-extrabold text-brand-deep">
                      {formatPrice(unitPrice * quantity)}
                    </p>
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
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-emerald-800">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold">
                        {appliedCoupon.coupon.code} applied
                      </p>
                      <p className="truncate text-[11px] text-emerald-700">
                        Saved {formatPrice(discountAmount)} on this order
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearCoupon}
                    aria-label="Remove coupon"
                    className="grid size-7 shrink-0 place-items-center rounded-full text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(event) => {
                      setCouponCode(event.target.value.toUpperCase());
                      setCouponError(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void handleApplyCoupon();
                      }
                    }}
                    placeholder="Enter coupon code"
                    aria-label="Coupon code"
                    className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-xs font-bold uppercase tracking-wide outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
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
                Expiration and usage limits are verified by the GreenBasket server.
              </p>
            </div>

            <dl className="mt-5 space-y-3 border-t border-dashed border-border pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-bold text-brand-deep">
                  {formatPrice(subtotal)}
                </dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between gap-3 text-emerald-700">
                  <dt className="inline-flex items-center gap-1.5 font-semibold">
                    <BadgePercent className="size-3.5" />
                    Coupon ({appliedCoupon?.coupon.code})
                  </dt>
                  <dd className="font-extrabold">−{formatPrice(discountAmount)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="font-bold text-brand-deep">
                  {deliveryFee === 0 ? (
                    <span className="text-primary">Free</span>
                  ) : (
                    formatPrice(deliveryFee)
                  )}
                </dd>
              </div>
              <div className="border-t border-dashed border-border pt-3">
                <div className="flex items-end justify-between gap-3">
                  <dt className="text-sm font-extrabold text-brand-deep">
                    Total
                  </dt>
                  <dd className="text-2xl font-extrabold tracking-tight text-brand-deep">
                    {formatPrice(total)}
                  </dd>
                </div>
                <p className="mt-1 text-right text-[11px] text-muted-foreground">
                  {deliveryFee === 0
                    ? "You unlocked free delivery."
                    : `Add ${formatPrice(
                        remainingForFreeDelivery,
                      )} more for free delivery.`}
                </p>
              </div>
            </dl>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100),
                  )}%`,
                }}
              />
            </div>

            <Link
              href="/cart"
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
            >
              Review or edit basket
            </Link>

            <div className="mt-5 space-y-2 border-t border-border/70 pt-4 text-[11px] font-medium text-muted-foreground">
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                Prices and stock are verified again when you place the order.
              </p>
              <p className="flex items-center gap-2">
                <Truck className="size-4 text-primary" />
                Free delivery on orders of {formatPrice(40)} or more.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </CheckoutBackdrop>
  );
}
