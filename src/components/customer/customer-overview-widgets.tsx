"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CreditCard,
  Package,
  ShoppingBasket,
  Sparkles,
  Truck,
} from "lucide-react";
import { TrendAreaChart } from "@/components/dashboard/analytics-charts";
import {
  EmptyState,
  ProductThumb,
  Skeleton,
  formatDate,
  formatPrice,
  orderMeta,
} from "@/components/dashboard/shared";
import { addToCart } from "@/lib/cart-store";
import { useCartProducts } from "@/lib/use-cart-products";
import { useToast } from "@/components/toast-provider";
import { formatPrice as price } from "@/lib/format";
import { searchProducts, type ApiProduct } from "@/lib/product-api";
import type { Order, OrderStatus } from "@/lib/order-types";
import { cn } from "@/lib/utils";

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 3.99;

const STATUS_ORDER: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 1,
  processing: 2,
  ready_for_delivery: 3,
  out_for_delivery: 4,
  shipped: 4,
  delivered: 5,
  cancelled: -1,
};

/* -------------------------------------------------------------------------- */
/*  Spending overview (weekly / monthly, computed from real orders)            */
/* -------------------------------------------------------------------------- */

export function SpendingOverview({
  orders,
  loading,
  onRetry,
}: {
  orders: Order[];
  loading: boolean;
  onRetry: () => void;
}) {
  const [range, setRange] = useState<"weekly" | "monthly">("weekly");

  const points = useMemo(() => {
    const valid = orders.filter((order) => order.status !== "cancelled");
    const now = new Date();
    const days = range === "weekly" ? 7 : 30;
    const buckets =
      range === "weekly"
        ? Array.from({ length: 7 }, (_, index) => {
            const date = new Date(now);
            date.setDate(now.getDate() - (6 - index));
            return {
              key: date.toISOString().slice(0, 10),
              label: date.toLocaleDateString("en-US", { weekday: "short" }),
              amount: 0,
            };
          })
        : Array.from({ length: 5 }, (_, index) => {
            const start = new Date(now);
            start.setDate(now.getDate() - (27 - index * 7));
            return {
              key: `w${index}`,
              label: `Week ${index + 1}`,
              amount: 0,
            };
          });

    for (const order of valid) {
      if (!order.createdAt) continue;
      const date = new Date(order.createdAt);
      const diffDays = (now.getTime() - date.getTime()) / 86_400_000;
      if (diffDays < 0 || diffDays > days) continue;
      if (range === "weekly") {
        const key = date.toISOString().slice(0, 10);
        const bucket = buckets.find((entry) => entry.key === key);
        if (bucket) bucket.amount += order.total;
      } else {
        const index = Math.min(4, Math.max(0, Math.floor((29 - diffDays) / 7)));
        buckets[index].amount += order.total;
      }
    }
    return buckets;
  }, [orders, range]);

  const total = points.reduce((sum, point) => sum + point.amount, 0);

  return (
    <section className="rounded-3xl border border-[#1F2937]/[0.07] bg-white p-5 shadow-[0_12px_36px_-28px_rgba(6,78,59,0.35)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#15803D]">
            <Sparkles className="size-3.5" />
            Spending Overview
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-[#064E3B]">
            Your grocery spend
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Based on your real GreenBasket orders.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-[#F7FAF5] p-1 ring-1 ring-[#1F2937]/[0.06]">
          {(["weekly", "monthly"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[11px] font-bold capitalize transition-colors",
                range === value
                  ? "bg-[#15803D] text-white shadow-sm"
                  : "text-[#64748B] hover:text-[#064E3B]",
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-[#F0FDF4] px-4 py-2.5 ring-1 ring-[#15803D]/10">
        <span className="text-[10px] font-bold uppercase tracking-wide text-[#15803D]">
          {range === "weekly" ? "7-day" : "30-day"} total
        </span>
        <span className="text-lg font-extrabold text-[#064E3B]">
          {formatPrice(total)}
        </span>
      </div>

      {loading ? (
        <Skeleton className="mt-6 h-52 rounded-2xl" />
      ) : (
        <TrendAreaChart
          data={points.map((point) => ({
            label: point.label,
            value: Math.round(point.amount * 100) / 100,
          }))}
        />
      )}
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 text-[11px] font-semibold text-[#64748B] underline-offset-2 hover:text-[#15803D] hover:underline"
      >
        Refresh spending data
      </button>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Order tracking timeline                                                   */
/* -------------------------------------------------------------------------- */

const TRACKING_STEPS = [
  { label: "Order Placed", icon: ShoppingBasket },
  { label: "Processing", icon: Package },
  { label: "Ready for Delivery", icon: Check },
  { label: "Out for Delivery", icon: Truck },
  { label: "Delivered", icon: Check },
] as const;

export function OrderTrackingTimeline({ orders }: { orders: Order[] }) {
  const activeOrder = useMemo(() => {
    const inProgress = orders.find((order) => order.status !== "delivered" && order.status !== "cancelled");
    return inProgress ?? orders[0] ?? null;
  }, [orders]);

  const currentStep = activeOrder ? STATUS_ORDER[activeOrder.status] : -1;

  return (
    <section className="rounded-3xl border border-[#1F2937]/[0.07] bg-white p-5 shadow-[0_12px_36px_-28px_rgba(6,78,59,0.35)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#15803D]">
            <Truck className="size-3.5" />
            Order Tracking
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-[#064E3B]">
            Delivery progress
          </h2>
        </div>
        {activeOrder ? (
          <span className="shrink-0 rounded-full bg-[#F7FAF5] px-2.5 py-1 text-[10px] font-bold text-[#64748B]">
            {activeOrder.orderNumber}
          </span>
        ) : null}
      </div>

      {!activeOrder ? (
        <EmptyState
          icon={Package}
          eyebrow="No active deliveries"
          title="Nothing to track yet"
          description="Place an order to see live delivery progress here."
          className="mt-4"
        />
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className={orderMeta[activeOrder.status].badge + " rounded-full px-2.5 py-1 text-[10px] font-bold"}>
              {orderMeta[activeOrder.status].label}
            </span>
            <span>Placed {formatDate(activeOrder.createdAt)}</span>
          </div>

          <ol className="mt-5 space-y-0">
            {TRACKING_STEPS.map((step, index) => {
              const Icon = step.icon;
              const reached = currentStep >= index + 1 || currentStep === 5;
              const isCurrent = currentStep === index + 1;
              const isLast = index === TRACKING_STEPS.length - 1;
              return (
                <li key={step.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full border transition-colors",
                        reached
                          ? "border-[#15803D] bg-[#15803D] text-white"
                          : "border-[#1F2937]/15 bg-[#F7FAF5] text-[#94A3B8]",
                        isCurrent && "ring-4 ring-[#15803D]/15",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    {!isLast ? (
                      <span
                        className={cn(
                          "my-1 w-px flex-1",
                          reached ? "bg-[#15803D]/40" : "bg-[#1F2937]/10",
                        )}
                      />
                    ) : null}
                  </div>
                  <div className={cn("min-w-0 pb-4", isLast && "pb-0")}>
                    <p className={cn("text-xs font-bold", reached ? "text-[#064E3B]" : "text-[#64748B]")}>
                      {step.label}
                    </p>
                    {isCurrent ? (
                      <p className="text-[10px] font-semibold text-[#15803D]">In progress</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Cart summary card                                                          */
/* -------------------------------------------------------------------------- */

export function OverviewCartSummary({
  onViewCart,
}: {
  onViewCart: () => void;
}) {
  const { entries, loading } = useCartProducts();
  const totalItems = entries.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = entries.reduce((sum, entry) => {
    const unitPrice = entry.product.effectivePrice ?? entry.product.price;
    return sum + unitPrice * entry.quantity;
  }, 0);
  const deliveryCharge =
    subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : DELIVERY_FEE;
  const total = subtotal + deliveryCharge;

  return (
    <section className="rounded-3xl border border-[#1F2937]/[0.07] bg-white p-5 shadow-[0_12px_36px_-28px_rgba(6,78,59,0.35)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#15803D]">
            <ShoppingBasket className="size-3.5" />
            Cart Summary
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-[#064E3B]">
            Your basket
          </h2>
        </div>
        <span className="rounded-full bg-[#F0FDF4] px-2.5 py-1 text-[10px] font-extrabold text-[#15803D]">
          {totalItems} {totalItems === 1 ? "item" : "items"}
        </span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-3/4 rounded-full" />
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Total cart items</span>
            <span className="font-bold text-[#1F2937]">{totalItems}</span>
          </div>
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Subtotal</span>
            <span className="font-bold text-[#1F2937]">{formatPrice(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Delivery charge</span>
            <span className="font-bold text-[#1F2937]">
              {subtotal === 0 ? "—" : deliveryCharge === 0 ? "Free" : formatPrice(deliveryCharge)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-[#1F2937]/10 pt-3 text-sm font-extrabold text-[#064E3B]">
            <span>Total amount</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={onViewCart}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#15803D]/25 bg-white px-4 text-xs font-bold text-[#064E3B] transition-colors hover:bg-[#F0FDF4]"
        >
          View Cart
        </button>
        <Link
          href="/checkout"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#15803D] px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#166534]"
        >
          <CreditCard className="size-3.5" />
          Proceed to Checkout
        </Link>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Recommended products (live catalogue)                                     */
/* -------------------------------------------------------------------------- */

export function RecommendedProducts() {
  const { toast } = useToast();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    searchProducts({ inStock: true, limit: 4, sort: "featured", signal: controller.signal })
      .then((data) => setProducts(data.products.slice(0, 4)))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const handleAdd = (product: ApiProduct) => {
    const added = addToCart(product.id, 1);
    toast(
      added
        ? { variant: "success", title: "Added to cart", description: product.name }
        : { variant: "error", title: "Could not add item", description: "Please try again." },
    );
  };

  return (
    <section className="rounded-3xl border border-[#1F2937]/[0.07] bg-white p-5 shadow-[0_12px_36px_-28px_rgba(6,78,59,0.35)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#15803D]">
            <Sparkles className="size-3.5" />
            Recommended Products
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-[#064E3B]">
            Fresh picks for you
          </h2>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
        >
          Shop all
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="mt-4 text-xs text-[#64748B]">
          No recommended products are available right now.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="group rounded-2xl border border-[#1F2937]/[0.07] bg-[#F7FAF5] p-2.5 transition-all hover:border-[#15803D]/25 hover:shadow-sm"
            >
              <ProductThumb
                image={product.image}
                alt={product.name}
                className="h-24 w-full rounded-xl"
              />
              <p className="mt-2 truncate text-xs font-bold text-[#1F2937]">
                {product.name}
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#15803D]">
                  {price(product.effectivePrice)}
                </span>
                <button
                  type="button"
                  onClick={() => handleAdd(product)}
                  className="grid size-7 place-items-center rounded-full bg-[#15803D] text-white transition-transform hover:scale-105"
                  aria-label={`Add ${product.name} to cart`}
                >
                  <span className="text-sm font-bold leading-none">+</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
