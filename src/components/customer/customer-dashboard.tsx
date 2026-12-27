"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartColumn,
  CircleCheckBig,
  CircleX,
  Clock,
  Inbox,
  LayoutDashboard,
  Leaf,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Store,
  TrendingUp,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { CartPanel } from "@/components/cart/cart-panel";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import {
  DashboardHero,
  DashboardTabs,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Modal,
  PaymentBadge,
  ProductThumb,
  Skeleton,
  Spinner,
  StatCard,
  StatsSkeleton,
  StatusBadge,
  formatDateTime,
  formatNumber,
  orderMeta,
  type DashboardTab,
} from "@/components/dashboard/shared";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { useCartCount } from "@/lib/cart-store";
import {
  cancelCustomerOrder,
  getCustomerOrders,
  getCustomerOverview,
  getCustomerProfile,
  updateCustomerProfile,
} from "@/lib/customer-api";
import { formatPrice } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/order-types";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type TabId = "overview" | "cart" | "orders" | "profile";
type OrderFilter = "all" | "active" | "delivered" | "cancelled";

// Mirrors the backend rule: customers can cancel before delivery starts.
const CANCELLABLE_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
];

const BASE_TABS: DashboardTab<TabId>[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "cart", label: "My Cart", icon: ShoppingBasket },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "profile", label: "Profile", icon: UserRound },
];

const NO_ORDERS: Order[] = [];

function isActiveOrder(status: OrderStatus) {
  return status !== "delivered" && status !== "cancelled";
}

const filterPillClass = (active: boolean) =>
  cn(
    "shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-all",
    active
      ? "bg-brand-deep text-white shadow-md shadow-emerald-950/15"
      : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground",
  );

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});
const MONTH_DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

type SpendingDay = {
  key: string;
  label: string;
  dateLabel: string;
  amount: number;
};

type StatusSlice = {
  status: OrderStatus;
  count: number;
};

function buildSpendingTrend(orders: Order[]): SpendingDay[] {
  const today = new Date();
  const days: SpendingDay[] = [];
  const byKey = new Map<string, SpendingDay>();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - offset,
    );
    const day: SpendingDay = {
      key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
      label: WEEKDAY_FORMATTER.format(date),
      dateLabel: MONTH_DAY_FORMATTER.format(date),
      amount: 0,
    };
    days.push(day);
    byKey.set(day.key, day);
  }

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    if (!order.createdAt) continue;
    const created = new Date(order.createdAt);
    if (Number.isNaN(created.getTime())) continue;
    const key = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
    const day = byKey.get(key);
    if (day) day.amount += order.total;
  }

  return days;
}

function buildStatusBreakdown(orders: Order[]): StatusSlice[] {
  const counts = new Map<OrderStatus, number>();
  for (const order of orders) {
    counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
  }
  return (Object.keys(orderMeta) as OrderStatus[])
    .filter((status) => (counts.get(status) ?? 0) > 0)
    .map((status) => ({ status, count: counts.get(status) ?? 0 }));
}

function CustomerInsights({
  orders,
  loading,
  error,
  onRetry,
}: {
  orders: Order[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const spendingTrend = useMemo(() => buildSpendingTrend(orders), [orders]);
  const statusBreakdown = useMemo(
    () => buildStatusBreakdown(orders),
    [orders],
  );
  const spendingTotal = spendingTrend.reduce(
    (sum, day) => sum + day.amount,
    0,
  );
  const spendingMax = Math.max(1, ...spendingTrend.map((day) => day.amount));
  const totalOrders = statusBreakdown.reduce(
    (sum, slice) => sum + slice.count,
    0,
  );

  const unavailable = Boolean(error) && orders.length === 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
      {/* Spending pulse */}
      <div className="flex h-full flex-col rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              <ChartColumn className="size-3.5" />
              Spending pulse
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
              My spend · last 7 days
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Order value from your non-cancelled baskets.
            </p>
          </div>
          <div className="rounded-2xl bg-secondary/70 px-4 py-2.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              7-day total
            </p>
            <p className="text-base font-extrabold text-brand-deep">
              {formatPrice(spendingTotal)}
            </p>
          </div>
        </div>

        {loading ? (
          <Skeleton className="mt-6 h-44 rounded-2xl" />
        ) : unavailable ? (
          <div className="mt-6 flex h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-background/60 p-5 text-center">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Spending history could not be loaded right now.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
            >
              <RefreshCw className="size-3.5" />
              Retry chart
            </button>
          </div>
        ) : (
          <div
            className="mt-7 flex h-44 items-stretch gap-2 sm:gap-3"
            role="img"
            aria-label={`Weekly spending over the last 7 days, total ${formatPrice(spendingTotal)}`}
          >
            {spendingTrend.map((day, index) => {
              const heightPercent = Math.max(
                5,
                (day.amount / spendingMax) * 100,
              );
              return (
                <div
                  key={day.key}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2"
                >
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      title={`${day.dateLabel}: ${formatPrice(day.amount)}`}
                      className="bar-grow relative w-full max-w-10 overflow-hidden rounded-t-xl bg-gradient-to-t from-emerald-700 via-emerald-500 to-lime-400 shadow-sm"
                      style={{
                        height: `${heightPercent}%`,
                        animationDelay: `${Math.round(
                          (0.08 + index * 0.05) * 1000,
                        )}ms`,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-1/3 bg-white/20" />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-bold text-brand-deep">
                      {day.label}
                    </p>
                    <p className="hidden text-[10px] font-semibold text-muted-foreground sm:block">
                      {day.amount > 0 ? formatPrice(day.amount) : "—"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order pipeline */}
      <div className="flex h-full flex-col rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              <TrendingUp className="size-3.5" />
              Order pipeline
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
              Orders by status
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              A quick look at where your baskets stand.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
            {formatNumber(totalOrders)} total
          </span>
        </div>

        {loading ? (
          <div className="mt-6 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="skeleton-shimmer h-3.5 w-2/5 rounded-full" />
                <div className="skeleton-shimmer h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : unavailable ? (
          <div className="mt-6 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-background/60 p-5 text-center">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your order breakdown could not be loaded right now.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
            >
              <RefreshCw className="size-3.5" />
              Retry chart
            </button>
          </div>
        ) : statusBreakdown.length === 0 ? (
          <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/60 p-6 text-center">
            <p className="text-sm font-bold text-brand-deep">
              No orders to chart yet
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Once you place your first order, its status breakdown will show
              up here.
            </p>
          </div>
        ) : (
          <ul className="mt-6 flex-1 space-y-4">
            {statusBreakdown.map(({ status, count }) => {
              const meta = orderMeta[status];
              const percent =
                totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;
              return (
                <li key={status}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-semibold text-foreground/80">
                      <span className={cn("size-2 rounded-full", meta.dot)} />
                      {meta.label}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      {formatNumber(count)} · {percent}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "bar-grow-x h-full rounded-full bg-gradient-to-r",
                        meta.bar,
                      )}
                      style={{
                        width: `${count > 0 ? Math.max(percent, 4) : 0}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function CustomerRecentOrders({
  orders,
  onViewAll,
}: {
  orders: Order[];
  onViewAll: () => void;
}) {
  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            <ShoppingBag className="size-3.5" />
            Latest activity
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
            Recent orders
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
        >
          View all orders
          <ArrowRight className="size-3.5 text-primary" />
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={Inbox}
            eyebrow="Order feed"
            title="No orders yet"
            description="Your first GreenBasket order will appear here with live delivery updates."
            action={
              <Link
                href="/shop"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
              >
                Start shopping
                <ArrowRight className="size-3.5" />
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {orders.map((order) => {
            const first = order.items[0];
            return (
              <li
                key={order.id}
                className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 sm:flex-row sm:items-center"
              >
                <ProductThumb
                  image={first?.image}
                  emoji={first?.emoji}
                  alt={first?.name || order.orderNumber}
                  className="size-12 rounded-2xl"
                  emojiClassName="text-2xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-brand-deep">
                      {order.orderNumber}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                      <Store className="size-3 text-primary" />
                      {order.storeName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {order.itemsCount}{" "}
                    {order.itemsCount === 1 ? "item" : "items"} ·{" "}
                    {formatDateTime(order.createdAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={order.status} />
                    <PaymentBadge status={order.paymentStatus} />
                  </div>
                </div>
                <p className="shrink-0 text-base font-extrabold text-brand-deep">
                  {formatPrice(order.total)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function CustomerOrderCard({
  order,
  onCancel,
}: {
  order: Order;
  onCancel: () => void;
}) {
  const cancellable = CANCELLABLE_STATUSES.includes(order.status);

  return (
    <article className="animate-fade-up rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-brand-deep">
              {order.orderNumber}
            </h3>
            <StatusBadge status={order.status} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground/75">
              <Store className="size-3.5 text-primary" />
              {order.storeName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              {formatDateTime(order.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBag className="size-3.5" />
              {order.itemsCount} {order.itemsCount === 1 ? "item" : "items"}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
          <p className="text-xl font-extrabold tracking-tight text-brand-deep">
            {formatPrice(order.total)}
          </p>
          {order.transactionId && (
            <p className="font-mono text-[10px] font-semibold text-muted-foreground">
              {order.transactionId}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 lg:grid-cols-[1.15fr_1fr]">
        <ul className="space-y-2">
          {order.items.map((item, index) => (
            <li
              key={`${item.productId}-${index}`}
              className="flex items-center gap-2.5 text-xs"
            >
              <ProductThumb
                image={item.image}
                emoji={item.emoji}
                alt={item.name}
                className="size-9 rounded-xl"
                emojiClassName="text-lg"
              />
              <span className="min-w-0 flex-1 truncate font-semibold text-foreground/80">
                {item.name}
              </span>
              <span className="shrink-0 font-bold text-muted-foreground">
                ×{item.quantity}
              </span>
              <span className="w-14 shrink-0 text-right font-bold text-brand-deep">
                {formatPrice(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t border-dashed border-border pt-3 text-xs lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          {order.delivery ? (
            <>
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="leading-relaxed text-foreground/80">
                  {order.delivery.address}
                </span>
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-3.5 shrink-0 text-primary" />
                <span className="font-semibold text-foreground/80">
                  {order.delivery.contactNumber}
                </span>
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">
              Delivery details are saved with this order.
            </p>
          )}
          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
            <span>Subtotal {formatPrice(order.subtotal)}</span>
            <span>
              Delivery{" "}
              {order.deliveryFee === 0 ? "Free" : formatPrice(order.deliveryFee)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] font-medium text-muted-foreground">
          <Clock className="mr-1 inline size-3.5 text-primary" />
          Last updated {formatDateTime(order.updatedAt)}
        </p>
        {cancellable ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-rose-500/10 px-5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/15"
          >
            <CircleX className="size-3.5" />
            Cancel order
          </button>
        ) : order.status === "delivered" ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <CircleCheckBig className="size-4" />
            Delivered {order.deliveredAt ? `on ${formatDateTime(order.deliveredAt)}` : ""}
          </span>
        ) : order.status === "cancelled" ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600">
            <CircleX className="size-4" />
            This order was cancelled
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-muted-foreground">
            This order is already on its way and can no longer be cancelled.
          </span>
        )}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Customer dashboard                                                        */
/* -------------------------------------------------------------------------- */

export function CustomerDashboard({
  user,
  onProfileUpdated,
}: {
  user: { name?: string | null; email?: string | null; image?: string | null };
  onProfileUpdated?: () => void | Promise<void>;
}) {
  const { toast } = useToast();
  const cartCount = useCartCount();

  const [tab, setTab] = useState<TabId>("overview");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOverview = useCallback(
    (signal: AbortSignal) => getCustomerOverview(signal),
    [],
  );
  const loadOrders = useCallback(
    (signal: AbortSignal) => getCustomerOrders(signal),
    [],
  );
  const loadProfile = useCallback(
    (signal: AbortSignal) => getCustomerProfile(signal),
    [],
  );

  const overviewQuery = useAsyncData(
    loadOverview,
    "We could not load your overview statistics.",
  );
  const ordersQuery = useAsyncData(
    loadOrders,
    "We could not load your orders.",
  );
  const profileQuery = useAsyncData(
    loadProfile,
    "We could not load your profile.",
  );

  const overview = overviewQuery.data;
  const ordersData = ordersQuery.data;
  const profileData = profileQuery.data;

  const refreshOverview = overviewQuery.refresh;
  const refreshOrders = ordersQuery.refresh;

  const orders = ordersData?.orders ?? NO_ORDERS;

  const orderCounts = useMemo(() => {
    return {
      all: orders.length,
      active: orders.filter((order) => isActiveOrder(order.status)).length,
      delivered: orders.filter((order) => order.status === "delivered").length,
      cancelled: orders.filter((order) => order.status === "cancelled").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderFilter === "all") return true;
      if (orderFilter === "active") return isActiveOrder(order.status);
      return order.status === orderFilter;
    });
  }, [orders, orderFilter]);

  const stats = overview?.stats;
  const statCards: {
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tint: string;
    featured?: boolean;
  }[] = stats
    ? [
        {
          label: "Total Orders",
          value: formatNumber(stats.totalOrders),
          hint: "Every basket you've placed",
          icon: ShoppingBag,
          tint: "from-emerald-500 to-lime-400",
          featured: true,
        },
        {
          label: "Pending Orders",
          value: formatNumber(stats.pendingOrders),
          hint: "In progress right now",
          icon: Clock,
          tint: "from-amber-500 to-orange-400",
        },
        {
          label: "Completed Orders",
          value: formatNumber(stats.completedOrders),
          hint: "Delivered to your door",
          icon: CircleCheckBig,
          tint: "from-teal-500 to-emerald-400",
        },
        {
          label: "Cancelled Orders",
          value: formatNumber(stats.cancelledOrders),
          hint: "Orders you cancelled",
          icon: CircleX,
          tint: "from-rose-500 to-red-400",
        },
      ]
    : [];

  const pendingOrdersCount = overview?.stats.pendingOrders;
  const tabs: DashboardTab<TabId>[] = useMemo(
    () =>
      BASE_TABS.map((item) => {
        if (item.id === "cart") return { ...item, badge: cartCount };
        if (item.id === "orders")
          return { ...item, badge: pendingOrdersCount };
        return item;
      }),
    [cartCount, pendingOrdersCount],
  );

  const activeLoading =
    tab === "overview"
      ? overviewQuery.loading
      : tab === "orders"
        ? ordersQuery.loading
        : tab === "profile"
          ? profileQuery.loading
          : false;

  const handleRefresh = () => {
    if (tab === "overview") {
      overviewQuery.refetch();
      ordersQuery.refresh();
    } else if (tab === "orders") ordersQuery.refetch();
    else if (tab === "profile") profileQuery.refetch();
    else {
      refreshOverview();
      refreshOrders();
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    const targetId = cancelTarget.id;
    setCancelling(true);
    try {
      const result = await cancelCustomerOrder(targetId);
      ordersQuery.setData((previous) =>
        previous
          ? {
              orders: previous.orders.map((order) =>
                order.id === targetId ? result.order : order,
              ),
            }
          : previous,
      );
      toast({
        variant: "success",
        title: "Order cancelled",
        description: result.message,
      });
      setCancelTarget(null);
      refreshOverview();
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not cancel order",
        description: getErrorMessage(
          error,
          "We could not cancel this order. Please try again.",
        ),
      });
    } finally {
      setCancelling(false);
    }
  };

  const firstName = user.name?.trim().split(/\s+/)[0] || "friend";

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
      </div>

      <div className="w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10 2xl:px-14">
        <DashboardHero
          eyebrow="Customer dashboard"
          icon={ShoppingBasket}
          title={`Welcome back, ${firstName}!`}
          description="Track your baskets, manage your cart and keep your delivery details up to date — all in one place."
          userName={user.name ?? "GreenBasket customer"}
          userEmail={user.email ?? ""}
          userImage={user.image}
          roleLabel="Customer"
          gradient="from-emerald-700 via-green-600 to-lime-500"
          actions={
            <>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={activeLoading}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-xs font-bold text-white backdrop-blur transition-colors hover:bg-white/25 disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("size-4", activeLoading && "animate-spin")}
                />
                {activeLoading ? "Refreshing…" : "Refresh"}
              </button>
              <Link
                href="/shop"
                className="group inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-brand-deep shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
              >
                Continue shopping
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </>
          }
        />

        <div className="mt-6">
          <DashboardTabs
            tabs={tabs}
            active={tab}
            onChange={setTab}
          />
        </div>

        <div className="mt-6">
          <div key={tab} className="animate-fade-up">
              {/* ------------------------------ Overview ------------------------------ */}
              {tab === "overview" &&
                (overviewQuery.loading && !overview ? (
                  <div className="space-y-5">
                    <StatsSkeleton count={4} />
                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                      <Skeleton className="h-80" />
                      <div className="space-y-5">
                        <Skeleton className="h-40" />
                        <Skeleton className="h-64" />
                      </div>
                    </div>
                  </div>
                ) : overviewQuery.error ? (
                  <ErrorState
                    eyebrow="Overview unavailable"
                    title="Could not load your account overview"
                    message={overviewQuery.error}
                    hint="Retry to refresh your orders and spending summary, or head home while the service reconnects."
                    onRetry={overviewQuery.refetch}
                    showNavigation
                  />
                ) : overview ? (
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {statCards.map((card, index) => (
                        <StatCard
                          key={card.label}
                          label={card.label}
                          value={card.value}
                          hint={card.hint}
                          icon={card.icon}
                          tint={card.tint}
                          featured={card.featured}
                          index={index}
                        />
                      ))}
                    </div>

                    <CustomerInsights
                      orders={orders}
                      loading={ordersQuery.loading && !ordersData}
                      error={ordersData ? null : ordersQuery.error}
                      onRetry={ordersQuery.refetch}
                    />

                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                      <CustomerRecentOrders
                        orders={overview.recentOrders}
                        onViewAll={() => setTab("orders")}
                      />

                      <div className="space-y-5">
                        <div className="relative overflow-hidden rounded-3xl border border-emerald-900/40 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 p-5 text-white shadow-xl shadow-emerald-950/20 sm:p-6">
                          <div
                            aria-hidden
                            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-lime-400/20 blur-3xl"
                          />
                          <div
                            aria-hidden
                            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-20"
                          />
                          <div className="relative flex items-start justify-between gap-3">
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-lime">
                                <Wallet className="size-3.5" />
                                Lifetime spend
                              </span>
                              <p className="mt-3 text-3xl font-extrabold tracking-tight">
                                {formatPrice(overview.stats.totalSpent)}
                              </p>
                              <p className="mt-1 text-xs text-white/60">
                                Total paid across your GreenBasket orders.
                              </p>
                            </div>
                            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-brand-lime">
                              <Wallet className="size-5" />
                            </span>
                          </div>
                          <div className="relative mt-5 flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-3 text-xs font-semibold text-white/80">
                            <Sparkles className="size-4 shrink-0 text-brand-lime" />
                            Free delivery on orders over $40
                          </div>
                        </div>

                        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                          <h2 className="text-lg font-extrabold text-brand-deep">
                            Quick actions
                          </h2>
                          <div className="mt-4 space-y-2.5">
                            <Link
                              href="/shop"
                              className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 transition-all hover:border-primary/30 hover:bg-secondary"
                            >
                              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                                <Leaf className="size-[18px]" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-brand-deep">
                                  Continue shopping
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Discover fresh picks from local stores
                                </p>
                              </div>
                              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => setTab("cart")}
                              className="group flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 text-left transition-all hover:border-primary/30 hover:bg-secondary"
                            >
                              <span className="grid size-10 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                                <ShoppingBasket className="size-[18px]" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-brand-deep">
                                  Open my cart
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {cartCount === 0
                                    ? "Your basket is empty"
                                    : `${cartCount} ${
                                        cartCount === 1 ? "item" : "items"
                                      } ready for checkout`}
                                </p>
                              </div>
                              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setTab("orders")}
                              className="group flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 text-left transition-all hover:border-primary/30 hover:bg-secondary"
                            >
                              <span className="grid size-10 place-items-center rounded-xl bg-teal-500/10 text-teal-600">
                                <Package className="size-[18px]" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-brand-deep">
                                  My orders
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Track deliveries and manage your orders
                                </p>
                              </div>
                              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null)}

              {/* ------------------------------ My Cart ------------------------------ */}
              {tab === "cart" && (
                <div>
                  <div className="mb-5 flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                      <ShoppingBasket className="size-3.5" />
                      Your basket
                    </span>
                    <h2 className="text-xl font-extrabold tracking-tight text-brand-deep sm:text-2xl">
                      My Cart
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Update quantities, remove items and proceed to checkout
                      whenever you are ready.
                    </p>
                  </div>
                  <CartPanel showCheckout checkoutHref="/checkout" />
                </div>
              )}

              {/* ------------------------------ My Orders ------------------------------ */}
              {tab === "orders" &&
                (ordersQuery.loading && !ordersData ? (
                  <div className="space-y-4">
                    <Skeleton className="h-28" />
                    <ListSkeleton rows={3} />
                    <ListSkeleton rows={3} />
                  </div>
                ) : ordersQuery.error ? (
                  <ErrorState
                    eyebrow="Orders unavailable"
                    title="Could not load your orders"
                    message={ordersQuery.error}
                    hint="Retry to refresh your order history, or return home while the order service reconnects."
                    onRetry={ordersQuery.refetch}
                    showNavigation
                  />
                ) : ordersData ? (
                  <div className="space-y-5">
                    <div className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                            <Package className="size-3.5" />
                            Order history
                          </span>
                          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                            My Orders
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Follow every order from checkout to your doorstep.
                          </p>
                        </div>
                        <span className="rounded-full bg-secondary px-3 py-1.5 text-[11px] font-bold text-foreground/70">
                          {orders.length}{" "}
                          {orders.length === 1 ? "order" : "orders"}
                        </span>
                      </div>

                      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setOrderFilter("all")}
                          className={filterPillClass(orderFilter === "all")}
                        >
                          All ({orderCounts.all})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderFilter("active")}
                          className={filterPillClass(orderFilter === "active")}
                        >
                          Active ({orderCounts.active})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderFilter("delivered")}
                          className={filterPillClass(
                            orderFilter === "delivered",
                          )}
                        >
                          Delivered ({orderCounts.delivered})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderFilter("cancelled")}
                          className={filterPillClass(
                            orderFilter === "cancelled",
                          )}
                        >
                          Cancelled ({orderCounts.cancelled})
                        </button>
                      </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                      <EmptyState
                        icon={Inbox}
                        eyebrow={orders.length === 0 ? "Order history" : "No results"}
                        title={
                          orders.length === 0
                            ? "No orders yet"
                            : "No orders in this view"
                        }
                        description={
                          orders.length === 0
                            ? "When you place your first order, you will be able to track its payment and delivery status right here."
                            : "Try another filter to see your other orders."
                        }
                        action={
                          orders.length === 0 ? (
                            <Link
                              href="/shop"
                              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
                            >
                              Start shopping
                              <ArrowRight className="size-3.5" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setOrderFilter("all")}
                              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                            >
                              View all orders
                            </button>
                          )
                        }
                      />
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-muted-foreground">
                          Showing{" "}
                          <span className="font-extrabold text-brand-deep">
                            {filteredOrders.length}
                          </span>{" "}
                          of{" "}
                          <span className="font-extrabold text-brand-deep">
                            {orders.length}
                          </span>{" "}
                          {orders.length === 1 ? "order" : "orders"}
                        </p>
                        <div className="space-y-4">
                          {filteredOrders.map((order) => (
                            <CustomerOrderCard
                              key={order.id}
                              order={order}
                              onCancel={() => setCancelTarget(order)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : null)}

              {/* ------------------------------ Profile ------------------------------ */}
              {tab === "profile" &&
                (profileQuery.loading && !profileData ? (
                  <div className="grid gap-5 lg:grid-cols-[0.85fr_1.35fr]">
                    <Skeleton className="h-[26rem]" />
                    <Skeleton className="h-[26rem]" />
                  </div>
                ) : profileQuery.error ? (
                  <ErrorState
                    eyebrow="Profile unavailable"
                    title="Could not load your profile"
                    message={profileQuery.error}
                    hint="Retry to reload your account details, or head home while the service reconnects."
                    onRetry={profileQuery.refetch}
                    showNavigation
                  />
                ) : profileData ? (
                  <ProfileEditor
                    key={`${profileData.user.id}:${profileData.user.updatedAt ?? ""}`}
                    profile={profileData.user}
                    roleLabel="Customer"
                    title="Personal profile"
                    description="Keep your personal details up to date for smooth deliveries and order updates. Your email is used for receipts and sign-in."
                    onSubmit={(input) => updateCustomerProfile(input)}
                    onSaved={(savedUser) => {
                      profileQuery.setData((previous) =>
                        previous ? { user: savedUser } : previous,
                      );
                      void onProfileUpdated?.();
                    }}
                  />
                ) : null)}
          </div>
        </div>
      </div>

      {/* Cancel order confirmation */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        title="Cancel this order?"
        subtitle={
          cancelTarget
            ? `${cancelTarget.orderNumber} from ${cancelTarget.storeName}`
            : undefined
        }
        maxWidth="max-w-md"
      >
        {cancelTarget && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
                <CircleX className="size-5" />
              </span>
              <div className="space-y-1.5 text-xs leading-relaxed text-rose-800">
                <p className="font-bold">
                  {formatPrice(cancelTarget.total)} ·{" "}
                  {cancelTarget.itemsCount}{" "}
                  {cancelTarget.itemsCount === 1 ? "item" : "items"}
                </p>
                <p>
                  {cancelTarget.paymentStatus === "paid"
                    ? "This order is already paid. Cancelling it will mark the order as cancelled and refund your payment."
                    : "This order is not paid yet. Cancelling it will mark it as cancelled and release the reserved stock."}
                </p>
                <p>
                  Reserved stock is returned to the store and this cannot be
                  undone.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-rose-600 px-6 text-xs font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                {cancelling ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <CircleX className="size-3.5" />
                )}
                {cancelling ? "Cancelling…" : "Cancel order"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
