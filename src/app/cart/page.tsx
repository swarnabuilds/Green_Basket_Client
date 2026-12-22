"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import {
  getCartEntries,
  removeFromCart,
  updateQuantity,
  useCart,
  useHydrated,
} from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 4.99;

export default function CartPage() {
  const lines = useCart();
  const hydrated = useHydrated();
  const entries = getCartEntries(lines);

  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  const subtotal = entries.reduce(
    (total, entry) => total + entry.product.price * entry.quantity,
    0,
  );
  const itemCount = entries.reduce((total, entry) => total + entry.quantity, 0);
  const discount = promoApplied ? subtotal * 0.2 : 0;
  const discountedSubtotal = subtotal - discount;
  const delivery =
    discountedSubtotal >= FREE_DELIVERY_THRESHOLD || discountedSubtotal === 0
      ? 0
      : DELIVERY_FEE;
  const total = discountedSubtotal + delivery;
  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - discountedSubtotal,
  );
  const freeDeliveryProgress = Math.min(
    100,
    (discountedSubtotal / FREE_DELIVERY_THRESHOLD) * 100,
  );

  const handleApplyPromo = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (promoInput.trim().toUpperCase() === "FRESH20") {
      setPromoApplied(true);
      setPromoError("");
      setPromoInput("");
    } else {
      setPromoApplied(false);
      setPromoError("That code does not look right. Try FRESH20 for 20% off.");
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-10 w-56 animate-pulse rounded-xl bg-muted" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-3xl border border-border/70 bg-card"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card" />
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-soft absolute inset-0 opacity-60" />
          <div className="absolute left-1/2 top-10 size-80 -translate-x-1/2 rounded-full bg-lime-300/25 blur-3xl" />
        </div>
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col items-center rounded-[2.5rem] border border-border/70 bg-card/80 px-6 py-14 text-center shadow-xl shadow-emerald-950/5 backdrop-blur sm:px-10">
            <span className="grid size-24 place-items-center rounded-[2rem] bg-gradient-to-br from-lime-100 via-emerald-50 to-teal-100 text-5xl shadow-inner">
              🧺
            </span>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              Your basket is feeling light
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Add some farm-fresh favorites and they will show up right here,
              ready for a 60-minute delivery.
            </p>
            <Link
              href="/shop"
              className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-xl shadow-emerald-950/15 transition-all hover:bg-primary"
            >
              <ShoppingBasket className="size-4" />
              Explore the shop
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <LeafDot /> Free delivery over $40
              </span>
              <span className="flex items-center gap-1.5">
                <LeafDot /> Freshness guaranteed
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
        >
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <span className="text-border">/</span>
          <Link href="/shop" className="transition-colors hover:text-primary">
            Shop
          </Link>
          <span className="text-border">/</span>
          <span className="text-brand-deep">Basket</span>
        </nav>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Your basket
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {itemCount} {itemCount === 1 ? "item" : "items"} ready for the
              freshest delivery in town.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
          >
            Continue shopping
            <ArrowRight className="size-4 text-primary" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
          <div className="space-y-4">
            {entries.map(({ product, quantity }) => (
              <article
                key={product.id}
                className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  href="/shop"
                  className={cn(
                    "grid size-24 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-5xl",
                    product.tint,
                  )}
                >
                  <span aria-hidden>{product.emoji}</span>
                  <span className="sr-only">{product.name}</span>
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {product.category}
                      </p>
                      <h2 className="mt-1 text-base font-bold text-brand-deep">
                        {product.name}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(product.price)} · {product.unit}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name} from basket`}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-full border border-border bg-background p-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(product.id, quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:bg-secondary"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-extrabold text-brand-deep">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(product.id, quantity + 1)
                        }
                        aria-label={`Increase quantity of ${product.name}`}
                        className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:bg-secondary"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>

                    <p className="text-lg font-extrabold tracking-tight text-brand-deep">
                      {formatPrice(product.price * quantity)}
                    </p>
                  </div>
                </div>
              </article>
            ))}

            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-secondary/40 px-4 py-3.5 text-xs text-muted-foreground sm:text-sm">
              <ShieldCheck className="size-4 shrink-0 text-primary" />
              Every item is backed by our freshness guarantee. Not happy? We
              will make it right.
            </div>
          </div>

          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-6">
              <h2 className="text-lg font-extrabold text-brand-deep">
                Order summary
              </h2>

              {remainingForFreeDelivery > 0 ? (
                <div className="mt-4 rounded-2xl bg-secondary/70 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-brand-deep">
                    <span className="flex items-center gap-1.5">
                      <Truck className="size-3.5 text-primary" />
                      Add {formatPrice(remainingForFreeDelivery)} for free delivery
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-500"
                      style={{ width: `${freeDeliveryProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-2xl bg-primary/10 px-3.5 py-3 text-xs font-bold text-primary">
                  <CheckCircle2 className="size-4" />
                  You unlocked free delivery!
                </div>
              )}

              <form onSubmit={handleApplyPromo} className="mt-4">
                <label
                  htmlFor="promo-code"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Promo code
                </label>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="promo-code"
                      type="text"
                      value={promoInput}
                      onChange={(event) => setPromoInput(event.target.value)}
                      placeholder="FRESH20"
                      className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm font-semibold uppercase outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 shrink-0 rounded-xl bg-brand-deep px-4 text-xs font-bold text-white transition-colors hover:bg-primary"
                  >
                    Apply
                  </button>
                </div>
                {promoApplied && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <CheckCircle2 className="size-3.5" />
                    FRESH20 applied — 20% off your basket!
                  </p>
                )}
                {promoError && (
                  <p className="mt-2 text-xs font-medium text-destructive">
                    {promoError}
                  </p>
                )}
              </form>

              <div className="mt-5 space-y-2.5 border-t border-border/70 pt-5 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-semibold text-foreground">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-primary">
                    <span>Discount (FRESH20)</span>
                    <span className="font-semibold">
                      -{formatPrice(discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span className="font-semibold text-foreground">
                    {delivery === 0 ? "Free" : formatPrice(delivery)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border/70 pt-4 text-base font-extrabold text-brand-deep">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCheckoutNotice(true)}
                className="group mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:bg-primary hover:shadow-primary/25"
              >
                Proceed to checkout
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              {checkoutNotice && (
                <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/10 px-3.5 py-3 text-xs leading-relaxed text-primary">
                  <Clock className="mt-0.5 size-4 shrink-0" />
                  Secure checkout is coming soon. Your basket is saved on this
                  device in the meantime.
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Secure payments
                </span>
                <span className="flex items-center gap-1.5">
                  <Truck className="size-3.5 text-primary" />
                  60-min delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" />
                  Easy returns
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function LeafDot() {
  return (
    <span className="size-1.5 rounded-full bg-primary" aria-hidden />
  );
}
