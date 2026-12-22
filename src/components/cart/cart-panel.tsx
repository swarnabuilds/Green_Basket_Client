"use client";

import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Trash2,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import {
  EmptyState,
  ErrorState,
  ProductThumb,
  Skeleton,
  formatPrice,
} from "@/components/dashboard/shared";
import {
  removeFromCart,
  updateQuantity,
  useCartCount,
} from "@/lib/cart-store";
import { useCartProducts } from "@/lib/use-cart-products";

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 3.99;
const LOW_STOCK_THRESHOLD = 5;

type CartPanelProps = {
  showCheckout?: boolean;
  checkoutHref?: string;
  continueHref?: string;
};

function CartSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr] lg:items-start">
      <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="size-20 shrink-0 rounded-2xl" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-2/5 animate-pulse rounded-full bg-secondary" />
              <div className="h-3 w-3/5 animate-pulse rounded-full bg-secondary/70" />
              <div className="h-8 w-28 animate-pulse rounded-full bg-secondary" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

/**
 * The reusable shopping basket used on the /cart page and in the customer
 * dashboard. Product details are always loaded live from the backend.
 */
export function CartPanel({
  showCheckout = true,
  checkoutHref = "/checkout",
  continueHref = "/shop",
}: CartPanelProps) {
  const { toast } = useToast();
  const { entries, missing, loading, error, hydrated, refetch } =
    useCartProducts();
  const totalItems = useCartCount();

  if (!hydrated || loading) return <CartSkeleton />;

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (entries.length === 0 && missing.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBasket}
        title="Your basket is empty"
        description="Fresh picks are waiting for you. Browse the market and add something delicious to your basket."
        action={
          <Link
            href={continueHref}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
          >
            Browse fresh picks
            <ArrowRight className="size-4" />
          </Link>
        }
      />
    );
  }

  const subtotal = entries.reduce((sum, entry) => {
    const unitPrice = entry.product.effectivePrice ?? entry.product.price;
    return sum + unitPrice * entry.quantity;
  }, 0);
  const deliveryFee =
    subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : DELIVERY_FEE;
  const total = subtotal + deliveryFee;
  const stores = Array.from(
    new Set(entries.map((entry) => entry.product.storeName).filter(Boolean)),
  );
  const multiStore = stores.length > 1;
  const stockIssues = entries.some(
    (entry) =>
      entry.product.stock <= 0 || entry.quantity > entry.product.stock,
  );
  const canCheckout =
    entries.length > 0 &&
    missing.length === 0 &&
    !multiStore &&
    !stockIssues &&
    totalItems > 0;
  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal,
  );

  const handleRemove = (productId: string, name: string) => {
    removeFromCart(productId);
    toast({
      variant: "info",
      title: "Removed from basket",
      description: `${name} is no longer in your basket.`,
    });
  };

  const handleRemoveMissing = () => {
    for (const line of missing) removeFromCart(line.productId);
    toast({
      variant: "info",
      title: "Unavailable items removed",
      description: "Your basket has been updated.",
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr] lg:items-start">
      {/* Left: items */}
      <div className="space-y-4">
        {missing.length > 0 && (
          <div className="flex flex-col gap-3 rounded-3xl border border-amber-300/70 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-700">
              <TriangleAlert className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-amber-900">
                {missing.length}{" "}
                {missing.length === 1 ? "item is" : "items are"} no longer
                available
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80">
                They may have been removed by the store. Remove them to continue
                with the rest of your basket.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemoveMissing}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-600 px-4 text-xs font-bold text-white transition-colors hover:bg-amber-700"
            >
              <Trash2 className="size-3.5" />
              Remove unavailable
            </button>
          </div>
        )}

        {entries.length > 0 && (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-extrabold text-brand-deep sm:text-lg">
                  Basket items
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Prices and stock are live from the stores.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-muted-foreground">
                {totalItems} {totalItems === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-border/60">
              {entries.map(({ product, quantity }) => {
                const originalPrice = product.price;
                const unitPrice = product.effectivePrice ?? product.price;
                const discounted = unitPrice < originalPrice;
                const lineTotal = unitPrice * quantity;
                const stock = product.stock;
                const outOfStock = stock <= 0;
                const overStock = !outOfStock && quantity > stock;
                const maxQuantity = outOfStock ? 0 : Math.min(99, stock);

                return (
                  <li
                    key={product.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <ProductThumb
                      image={product.image}
                      emoji={product.emoji}
                      tint={product.tint}
                      alt={product.name}
                      className="size-20 rounded-2xl sm:size-24"
                      emojiClassName="text-4xl"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-brand-deep sm:text-base">
                            {product.name}
                          </h3>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Store className="size-3.5 text-primary" />
                              {product.storeName}
                            </span>
                            <span className="text-border">•</span>
                            <span>{product.unit}</span>
                          </p>
                        </div>
                        <p className="text-base font-extrabold tracking-tight text-brand-deep sm:text-lg">
                          {formatPrice(lineTotal)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                        <p className="flex items-baseline gap-1.5 text-sm font-bold text-brand-deep">
                          {formatPrice(unitPrice)}
                          {discounted && (
                            <span className="text-xs font-semibold text-muted-foreground line-through">
                              {formatPrice(originalPrice)}
                            </span>
                          )}
                        </p>
                        {discounted && (
                          <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                            Save {formatPrice(originalPrice - unitPrice)} each
                          </span>
                        )}
                        {!outOfStock && stock <= LOW_STOCK_THRESHOLD && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            Only {stock} left
                          </span>
                        )}
                        {outOfStock && (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Out of stock
                          </span>
                        )}
                      </div>

                      {overStock && (
                        <p className="mt-2 text-[11px] font-semibold text-rose-600">
                          Only {stock} available — reduce the quantity to
                          continue.
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-full border border-border bg-background p-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(product.id, quantity - 1)
                            }
                            disabled={quantity <= 1}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-40"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <span
                            aria-live="polite"
                            className="w-9 text-center text-sm font-extrabold text-brand-deep"
                          >
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(product.id, quantity + 1)
                            }
                            disabled={outOfStock || quantity >= maxQuantity}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-40"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(product.id, product.name)}
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/10"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Right: summary */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-brand-deep sm:text-lg">
              Order summary
            </h2>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">
              {totalItems} {totalItems === 1 ? "item" : "items"}
            </span>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-bold text-brand-deep">
                {formatPrice(subtotal)}
              </dd>
            </div>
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
                  : `Add ${formatPrice(remainingForFreeDelivery)} more for free delivery.`}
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

          {multiStore && (
            <div className="mt-4 flex gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50/80 p-3.5 text-[11px] font-semibold leading-relaxed text-amber-800">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>
                Your basket has items from {stores.length} stores (
                {stores.join(", ")}). Please check out one store at a time.
              </span>
            </div>
          )}

          {stockIssues && (
            <div className="mt-4 flex gap-2.5 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3.5 text-[11px] font-semibold leading-relaxed text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                Some items are unavailable or exceed available stock. Update
                your basket to continue.
              </span>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            {showCheckout &&
              (canCheckout ? (
                <Link
                  href={checkoutHref}
                  className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep px-5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary"
                >
                  Proceed to Checkout
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-brand-deep/40 px-5 text-sm font-extrabold text-white"
                >
                  Proceed to Checkout
                  <ArrowRight className="size-4" />
                </button>
              ))}
            <Link
              href={continueHref}
              className="inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
            >
              Continue shopping
            </Link>
          </div>

          <div className="mt-5 space-y-2 border-t border-border/70 pt-4 text-[11px] font-medium text-muted-foreground">
            <p className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              Secure checkout with encrypted payment
            </p>
            <p className="flex items-center gap-2">
              <Truck className="size-4 text-primary" />
              Stock is reserved while you pay
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
