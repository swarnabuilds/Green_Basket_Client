"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  ChartColumn,
  ChevronDown,
  CircleCheckBig,
  ClipboardList,
  Clock,
  Inbox,
  LayoutDashboard,
  MapPin,
  Package,
  PackageCheck,
  PackagePlus,
  PackageX,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  TrendingUp,
  TriangleAlert,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { TrendAreaChart } from "@/components/dashboard/analytics-charts";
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
import { ProductForm } from "@/components/manager/product-form";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";
import {
  createManagerProduct,
  deleteManagerProduct,
  getManagerOrders,
  getManagerOverview,
  getManagerProfile,
  getManagerStore,
  updateManagerOrderStatus,
  updateManagerProduct,
  updateManagerProfile,
  type ProductInput,
} from "@/lib/manager-api";
import type { Order, OrderStatus } from "@/lib/order-types";
import type { ApiProduct } from "@/lib/product-api";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type TabId = "overview" | "store" | "add" | "orders" | "profile";

type OrderFilter = "all" | OrderStatus;

const BASE_TABS: DashboardTab<TabId>[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "store", label: "My Store", icon: Store },
  { id: "add", label: "Add Products", icon: PackagePlus },
  { id: "orders", label: "Manage Orders", icon: ClipboardList },
  { id: "profile", label: "Profile", icon: UserRound },
];

// Order statuses a Store Manager is allowed to set.
const MANAGER_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const LOW_STOCK_THRESHOLD = 5;
const NO_ORDERS: Order[] = [];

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

function ProductStockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur">
        <PackageX className="size-3" />
        Out of stock
      </span>
    );
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur">
        <TriangleAlert className="size-3" />
        Low · {stock} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur">
      <PackageCheck className="size-3" />
      In stock · {stock}
    </span>
  );
}

function OverviewRecentOrders({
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
            Order feed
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
          Manage all
          <ArrowRight className="size-3.5 text-primary" />
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={Inbox}
            title="No orders yet"
            description="New orders from customers will appear here as soon as they check out."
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
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {order.customerName}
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

function OverviewLowStock({
  products,
  onOpenInventory,
}: {
  products: ApiProduct[];
  onOpenInventory: () => void;
}) {
  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
            <TriangleAlert className="size-3.5" />
            Stock watch
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
            Low stock alerts
          </h2>
        </div>
        <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-700">
          {products.length} {products.length === 1 ? "alert" : "alerts"}
        </span>
      </div>

      {products.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={PackageCheck}
            title="All stocked up"
            description="Every product currently has more than 5 units available."
          />
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {products.map((product) => {
            const percent = Math.min(
              100,
              Math.max(8, Math.round((product.stock / LOW_STOCK_THRESHOLD) * 100)),
            );
            return (
              <li key={product.id}>
                <div className="flex items-center gap-3">
                  <ProductThumb
                    image={product.image}
                    emoji={product.emoji}
                    tint={product.tint}
                    alt={product.name}
                    className="size-10 rounded-xl"
                    emojiClassName="text-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-brand-deep">
                        {product.name}
                      </p>
                      <span className="shrink-0 text-[11px] font-bold text-amber-700">
                        {product.stock} left
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={onOpenInventory}
        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-border bg-background text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
      >
        Open inventory
        <ArrowRight className="size-3.5 text-primary" />
      </button>
    </div>
  );
}

function StoreProductCard({
  product,
  pending = false,
  onEdit,
  onDelete,
}: {
  product: ApiProduct;
  pending?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const effectivePrice = product.effectivePrice ?? product.price;
  const discounted = effectivePrice < product.price;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      aria-busy={pending}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card p-3 shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-primary/25 hover:shadow-xl hover:shadow-emerald-950/10",
        pending && "pointer-events-none opacity-70",
      )}
    >
      <div className="relative overflow-hidden rounded-2xl">
        <ProductThumb
          image={product.image}
          emoji={product.emoji}
          tint={product.tint}
          alt={product.name}
          className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]"
          emojiClassName="text-5xl drop-shadow-sm"
        />
        <div className="absolute left-3 top-3">
          <ProductStockBadge stock={product.stock} />
        </div>
        {product.badge && (
          <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep shadow-sm backdrop-blur">
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {product.category}
        </p>
        <h3 className="mt-1 text-base font-extrabold leading-snug text-brand-deep">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-3 flex flex-1 items-end justify-between gap-3 pt-1">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-brand-deep">
              {formatPrice(effectivePrice)}
              <span className="ml-1 text-[11px] font-medium text-muted-foreground">
                / {product.unit}
              </span>
            </p>
            {discounted && (
              <p className="text-[11px] font-semibold text-muted-foreground line-through">
                {formatPrice(product.price)}
              </p>
            )}
          </div>
          <p className="text-[11px] font-semibold text-muted-foreground">
            Stock:{" "}
            <span className="font-extrabold text-brand-deep">
              {product.stock}
            </span>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
          <button
            type="button"
            disabled={pending}
            onClick={onEdit}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-background text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? (
              <Spinner className="size-3.5" />
            ) : (
              <Pencil className="size-3.5" />
            )}
            Edit
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onDelete}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-rose-500/10 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/15 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? (
              <Spinner className="size-3.5" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            {pending ? "Working…" : "Delete"}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function ManagerOrderCard({
  order,
  updating,
  onStatusChange,
}: {
  order: Order;
  updating: boolean;
  onStatusChange: (status: OrderStatus) => void;
}) {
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
              <UserRound className="size-3.5 text-primary" />
              {order.customerName}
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
              <p className="flex items-center gap-2 text-muted-foreground">
                <UserRound className="size-3.5 shrink-0 text-primary" />
                <span>{order.delivery.name}</span>
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">
              No delivery details stored for this order.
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
          Updated {formatDateTime(order.updatedAt)}
        </p>
        <div className="flex items-center gap-2">
          <label
            htmlFor={`order-status-${order.id}`}
            className="text-[11px] font-bold text-foreground/75"
          >
            Order status
          </label>
          <div className="relative">
            <select
              id={`order-status-${order.id}`}
              value={order.status}
              disabled={updating}
              onChange={(event) =>
                onStatusChange(event.target.value as OrderStatus)
              }
              className="h-10 cursor-pointer appearance-none rounded-full border border-border bg-background pl-4 pr-9 text-xs font-bold text-brand-deep outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-wait disabled:opacity-60"
            >
              {MANAGER_ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {orderMeta[status].label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {updating ? (
                <Spinner className="size-3.5" />
              ) : (
                <ChevronDown className="size-4" />
              )}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Manager dashboard                                                         */
/* -------------------------------------------------------------------------- */

export function ManagerDashboard({
  user,
  onProfileUpdated,
}: {
  user: { name?: string | null; email?: string | null; image?: string | null };
  onProfileUpdated?: () => void | Promise<void>;
}) {
  const { toast } = useToast();

  const [tab, setTab] = useState<TabId>("overview");
  const [storeSearch, setStoreSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<ApiProduct | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [pendingProductIds, setPendingProductIds] = useState<string[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [addFormKey, setAddFormKey] = useState(0);

  const loadOverview = useCallback(
    (signal: AbortSignal) => getManagerOverview(signal),
    [],
  );
  const loadStore = useCallback(
    (signal: AbortSignal) => getManagerStore(signal),
    [],
  );
  const loadOrders = useCallback(
    (signal: AbortSignal) => getManagerOrders(signal),
    [],
  );
  const loadProfile = useCallback(
    (signal: AbortSignal) => getManagerProfile(signal),
    [],
  );

  const overviewQuery = useAsyncData(
    loadOverview,
    "We could not load your store overview.",
  );
  const storeQuery = useAsyncData(
    loadStore,
    "We could not load your store inventory.",
  );
  const ordersQuery = useAsyncData(
    loadOrders,
    "We could not load your store orders.",
  );
  const profileQuery = useAsyncData(
    loadProfile,
    "We could not load your profile.",
  );

  const overview = overviewQuery.data;
  const storeData = storeQuery.data;
  const ordersData = ordersQuery.data;
  const profileData = profileQuery.data;

  const storeName =
    profileData?.store.name ??
    overview?.store.name ??
    storeData?.store.name ??
    "Your store";

  const refreshOverview = overviewQuery.refresh;

  const orders = ordersData?.orders ?? NO_ORDERS;

  const orderCounts = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      ready_for_delivery: 0,
      out_for_delivery: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      if (counts[order.status] !== undefined) counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesFilter =
        orderFilter === "all" || order.status === orderFilter;
      const matchesSearch =
        query.length === 0 ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        (order.transactionId ?? "").toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [orders, orderFilter, orderSearch]);

  const products = storeData?.products;
  const storeProducts = useMemo(() => products ?? [], [products]);
  const filteredStoreProducts = useMemo(() => {
    const query = storeSearch.trim().toLowerCase();
    if (!query) return storeProducts;
    return storeProducts.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query),
    );
  }, [storeProducts, storeSearch]);

  const stats = overview?.stats;
  const salesTrendTotal = overview
    ? overview.salesTrend.reduce((sum, day) => sum + day.revenue, 0)
    : 0;

  const topProductMax = overview
    ? Math.max(...overview.topProducts.map((product) => product.revenue), 1)
    : 1;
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
          label: "Total Sales",
          value: formatPrice(stats.totalSales),
          hint: "From paid orders",
          icon: Wallet,
          tint: "from-emerald-500 to-lime-400",
          featured: true,
        },
        {
          label: "Total Orders",
          value: formatNumber(stats.totalOrders),
          hint: "All orders received",
          icon: ShoppingBag,
          tint: "from-sky-500 to-cyan-400",
        },
        {
          label: "Pending Orders",
          value: formatNumber(stats.pendingOrders),
          hint: "Waiting for confirmation",
          icon: Clock,
          tint: "from-amber-500 to-orange-400",
        },
        {
          label: "Completed Orders",
          value: formatNumber(stats.completedOrders),
          hint: "Delivered to customers",
          icon: CircleCheckBig,
          tint: "from-emerald-500 to-teal-400",
        },
        {
          label: "Total Products",
          value: formatNumber(stats.totalProducts),
          hint: "Listed in your store",
          icon: Package,
          tint: "from-violet-500 to-purple-400",
        },
        {
          label: "Available Products",
          value: formatNumber(stats.availableProducts),
          hint: "In stock right now",
          icon: PackageCheck,
          tint: "from-teal-500 to-emerald-400",
        },
        {
          label: "Low Stock Products",
          value: formatNumber(stats.lowStockProducts),
          hint: "5 or fewer remaining",
          icon: TriangleAlert,
          tint: "from-orange-500 to-amber-400",
        },
        {
          label: "Out of Stock Products",
          value: formatNumber(stats.outOfStockProducts),
          hint: "Needs restocking now",
          icon: PackageX,
          tint: "from-rose-500 to-red-400",
        },
      ]
    : [];

  const pendingOrdersCount = overview?.stats.pendingOrders;
  const tabs: DashboardTab<TabId>[] = useMemo(
    () =>
      BASE_TABS.map((item) =>
        item.id === "orders"
          ? { ...item, badge: pendingOrdersCount }
          : item,
      ),
    [pendingOrdersCount],
  );

  const activeLoading =
    tab === "overview"
      ? overviewQuery.loading
      : tab === "store"
        ? storeQuery.loading
        : tab === "orders"
          ? ordersQuery.loading
          : tab === "profile"
            ? profileQuery.loading
            : false;

  const handleRefresh = () => {
    if (tab === "overview") overviewQuery.refetch();
    else if (tab === "store") storeQuery.refetch();
    else if (tab === "orders") ordersQuery.refetch();
    else if (tab === "profile") profileQuery.refetch();
    else {
      overviewQuery.refresh();
      storeQuery.refresh();
    }
  };

  /* ----------------------------- Mutations ------------------------------- */

  const markProductPending = useCallback((productId: string, pending: boolean) => {
    setPendingProductIds((current) =>
      pending
        ? current.includes(productId)
          ? current
          : [...current, productId]
        : current.filter((id) => id !== productId),
    );
  }, []);

  const handleCreateProduct = async (values: ProductInput) => {
    const result = await createManagerProduct(values);
    storeQuery.setData((previous) =>
      previous
        ? {
            ...previous,
            products: [
              result.product,
              ...previous.products.filter(
                (product) => product.id !== result.product.id,
              ),
            ],
          }
        : previous,
    );
    toast({
      variant: "success",
      title: "Product added",
      description: `${result.product.name} is now live in ${storeName}.`,
    });
    setAddFormKey((value) => value + 1);
    refreshOverview();
  };

  const handleUpdateProduct = async (values: ProductInput) => {
    if (!editingProduct) return;
    const productId = editingProduct.id;
    const previousProduct =
      storeData?.products.find((product) => product.id === productId) ??
      editingProduct;
    const optimisticProduct: ApiProduct = {
      ...previousProduct,
      ...values,
      effectivePrice:
        values.discountedPrice !== null &&
        values.discountedPrice < values.price
          ? values.discountedPrice
          : values.price,
      updatedAt: new Date().toISOString(),
    };

    // Show the edited listing immediately while the request is in flight.
    markProductPending(productId, true);
    storeQuery.setData((previous) =>
      previous
        ? {
            ...previous,
            products: previous.products.map((product) =>
              product.id === productId ? optimisticProduct : product,
            ),
          }
        : previous,
    );

    try {
      const result = await updateManagerProduct(productId, values);
      storeQuery.setData((previous) =>
        previous
          ? {
              ...previous,
              products: previous.products.map((product) =>
                product.id === productId ? result.product : product,
              ),
            }
          : previous,
      );
      toast({
        variant: "success",
        title: "Product updated",
        description: result.message,
      });
      setEditingProduct(null);
      refreshOverview();
    } catch (error) {
      // Roll back only this product, keeping the rest of the list rendered.
      storeQuery.setData((previous) =>
        previous
          ? {
              ...previous,
              products: previous.products.map((product) =>
                product.id === productId ? previousProduct : product,
              ),
            }
          : previous,
      );
      throw error;
    } finally {
      markProductPending(productId, false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct || deleting) return;
    const target = deletingProduct;
    setDeleting(true);
    markProductPending(target.id, true);
    try {
      const result = await deleteManagerProduct(target.id);
      storeQuery.setData((previous) =>
        previous
          ? {
              ...previous,
              products: previous.products.filter(
                (product) => product.id !== target.id,
              ),
            }
          : previous,
      );
      setDeletingProduct(null);
      toast({
        variant: "success",
        title: "Product deleted",
        description: result.message,
      });
      refreshOverview();
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not delete product",
        description: getErrorMessage(
          error,
          "We could not delete this product. Please try again.",
        ),
      });
    } finally {
      setDeleting(false);
      markProductPending(target.id, false);
    }
  };

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;
    setUpdatingOrderId(order.id);
    try {
      const result = await updateManagerOrderStatus(order.id, nextStatus);
      ordersQuery.setData((previous) =>
        previous
          ? {
              orders: previous.orders.map((item) =>
                item.id === order.id ? result.order : item,
              ),
            }
          : previous,
      );
      toast({
        variant: "success",
        title: "Order updated",
        description: result.message,
      });
      refreshOverview();
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not update order",
        description: getErrorMessage(
          error,
          "We could not update this order. Please try again.",
        ),
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  /* ------------------------------- Derived ------------------------------- */

  const firstName = user.name?.trim().split(/\s+/)[0] || "Manager";
  const inStockCount = storeProducts.filter((product) => product.stock > 0).length;
  const lowStockCount = storeProducts.filter(
    (product) =>
      product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD,
  ).length;
  const outOfStockCount = storeProducts.filter(
    (product) => product.stock <= 0,
  ).length;

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
      </div>

      <div className="w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10 2xl:px-14">
        <DashboardHero
          eyebrow="Store Manager dashboard"
          icon={Store}
          title={`Welcome back, ${firstName}!`}
          description={`Here's how ${storeName} is doing today — track orders, manage stock and keep customers happy.`}
          userName={user.name ?? "Store Manager"}
          userEmail={user.email ?? ""}
          userImage={user.image}
          roleLabel="Store Manager"
          storeName={storeName}
          image="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=80"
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
                View storefront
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
                    <StatsSkeleton count={8} />
                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                      <Skeleton className="h-80" />
                      <Skeleton className="h-80" />
                    </div>
                  </div>
                ) : overviewQuery.error && !overview ? (
                  <ErrorState
                    eyebrow="Overview unavailable"
                    title="Could not load store insights"
                    message={overviewQuery.error}
                    hint="Retry to refresh your store metrics, or head home while the service reconnects."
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

                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                      <OverviewRecentOrders
                        orders={overview.recentOrders}
                        onViewAll={() => setTab("orders")}
                      />
                      <OverviewLowStock
                        products={overview.lowStockProducts}
                        onOpenInventory={() => setTab("store")}
                      />
                    </div>

                    <div className="grid gap-5 lg:grid-cols-2">
                      {/* Sales trend */}
                      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                              <ChartColumn className="size-3.5" />
                              Sales pulse
                            </span>
                            <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
                              Paid sales · last 7 days
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Daily revenue from paid orders in your store.
                            </p>
                          </div>
                          <div className="rounded-2xl bg-secondary/70 px-4 py-2.5 text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                              7-day total
                            </p>
                            <p className="text-base font-extrabold text-brand-deep">
                              {formatPrice(salesTrendTotal)}
                            </p>
                          </div>
                        </div>

                        <TrendAreaChart
                          data={overview.salesTrend.map((day) => ({
                            label: day.label,
                            value: day.revenue,
                          }))}
                        />
                      </div>

                      {/* Top products */}
                      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                              <TrendingUp className="size-3.5" />
                              Bestsellers
                            </span>
                            <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
                              Top products by revenue
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Aggregated from paid, non-cancelled order items.
                            </p>
                          </div>
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
                            Top {overview.topProducts.length}
                          </span>
                        </div>

                        {overview.topProducts.length === 0 ? (
                          <div className="mt-5">
                            <EmptyState
                              compact
                              icon={Package}
                              eyebrow="Product insights"
                              title="No product sales yet."
                              description="Once a paid order lands in your store, bestsellers will be ranked here."
                            />
                          </div>
                        ) : (
                          <ul className="mt-5 space-y-4">
                            {overview.topProducts.map((product, index) => {
                              const share = Math.round(
                                (product.revenue / topProductMax) * 100,
                              );
                              return (
                                <li
                                  key={product.name}
                                  className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-lime-400 text-xs font-extrabold text-white shadow-sm">
                                      {index + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <p className="truncate text-sm font-bold text-brand-deep">
                                          {product.name}
                                        </p>
                                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                          {product.category}
                                        </span>
                                      </div>
                                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                                        <div
                                          className="bar-grow-x h-full rounded-full bg-gradient-to-r from-emerald-600 to-lime-400"
                                          style={{
                                            width: `${Math.max(share, 4)}%`,
                                          }}
                                        />
                                      </div>
                                      <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                                        {formatNumber(product.quantity)} units ·{" "}
                                        {formatNumber(product.orders)}{" "}
                                        {product.orders === 1
                                          ? "order"
                                          : "orders"}
                                      </p>
                                    </div>
                                  </div>
                                  <p className="pl-11 text-sm font-extrabold text-brand-deep sm:pl-0 sm:text-right">
                                    {formatPrice(product.revenue)}
                                  </p>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null)}

              {/* ------------------------------ My Store ------------------------------ */}
              {tab === "store" &&
                (storeQuery.loading && !storeData ? (
                  <div className="space-y-5">
                    <Skeleton className="h-32" />
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-[25rem]" />
                      ))}
                    </div>
                  </div>
                ) : storeQuery.error && !storeData ? (
                  <ErrorState
                    eyebrow="Inventory unavailable"
                    title="Could not load your store products"
                    message={storeQuery.error}
                    hint="Retry to reload your live shelves, or return home while the catalogue reconnects."
                    onRetry={storeQuery.refetch}
                    showNavigation
                  />
                ) : storeData ? (
                  <div className="space-y-5">
                    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                            <Store className="size-3.5" />
                            My store
                          </span>
                          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                            {storeData.store.name}
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Manage the products shoppers see from your store.
                            Edits and removals go live instantly.
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-foreground/75">
                              {storeProducts.length}{" "}
                              {storeProducts.length === 1
                                ? "product"
                                : "products"}
                            </span>
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-700">
                              {inStockCount} in stock
                            </span>
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-700">
                              {lowStockCount} low stock
                            </span>
                            <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-rose-700">
                              {outOfStockCount} out of stock
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="search"
                              value={storeSearch}
                              onChange={(event) =>
                                setStoreSearch(event.target.value)
                              }
                              placeholder="Search products or category"
                              aria-label="Search store products"
                              className="h-11 w-full rounded-full border border-border bg-background pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 sm:w-64"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setTab("add")}
                            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-all hover:bg-primary"
                          >
                            <Plus className="size-4" />
                            Add product
                          </button>
                        </div>
                      </div>
                    </div>

                    {filteredStoreProducts.length === 0 ? (
                      storeProducts.length === 0 ? (
                        <EmptyState
                          icon={Package}
                          eyebrow="Inventory"
                          title="No products yet"
                          description="Add your first product so shoppers can start ordering from your store."
                          action={
                            <button
                              type="button"
                              onClick={() => setTab("add")}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
                            >
                              <Plus className="size-4" />
                              Add your first product
                            </button>
                          }
                        />
                      ) : (
                        <EmptyState
                          icon={Search}
                          eyebrow="No results"
                          title="No matching products"
                          description={`No products match "${storeSearch.trim()}". Try another name or category.`}
                          action={
                            <button
                              type="button"
                              onClick={() => setStoreSearch("")}
                              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                            >
                              Clear search
                            </button>
                          }
                        />
                      )
                    ) : (
                      <motion.div
                        layout
                        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
                      >
                        <AnimatePresence mode="popLayout" initial={false}>
                          {filteredStoreProducts.map((product) => (
                            <StoreProductCard
                              key={product.id}
                              product={product}
                              pending={pendingProductIds.includes(product.id)}
                              onEdit={() => setEditingProduct(product)}
                              onDelete={() => setDeletingProduct(product)}
                            />
                          ))}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </div>
                ) : null)}

              {/* ------------------------------ Add Products ------------------------------ */}
              {tab === "add" && (
                <div className="space-y-6">
                  <section className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-teal-800 via-emerald-700 to-lime-600 p-6 text-white shadow-2xl shadow-emerald-950/20 sm:p-8">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute -right-16 -top-20 size-80 rounded-full bg-white/15 blur-3xl"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute -bottom-24 left-1/4 size-80 rounded-full bg-lime-300/20 blur-3xl"
                    />
                    <div
                      aria-hidden
                      className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
                    />

                    <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                      <div className="max-w-xl">
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] backdrop-blur">
                          <PackagePlus className="size-3.5" />
                          New listing
                        </span>
                        <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                          Add a product to {storeName}
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-white/75">
                          Photo, category, price and stock in one simple form.
                          Your product goes live in the shop the moment you hit
                          Add Product.
                        </p>
                      </div>

                      <dl className="grid grid-cols-3 gap-2.5 lg:shrink-0">
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                            Listed
                          </dt>
                          <dd className="mt-1 text-2xl font-extrabold tracking-tight">
                            {storeData
                              ? formatNumber(storeData.products.length)
                              : "—"}
                          </dd>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                            Low stock
                          </dt>
                          <dd className="mt-1 text-2xl font-extrabold tracking-tight text-amber-200">
                            {storeData ? formatNumber(lowStockCount) : "—"}
                          </dd>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                            Out of stock
                          </dt>
                          <dd className="mt-1 text-2xl font-extrabold tracking-tight text-rose-200">
                            {storeData ? formatNumber(outOfStockCount) : "—"}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </section>

                  <ProductForm
                    key={addFormKey}
                    mode="create"
                    showPreview
                    storeName={storeName}
                    onSubmit={handleCreateProduct}
                  />
                </div>
              )}

              {/* ------------------------------ Manage Orders ------------------------------ */}
              {tab === "orders" &&
                (ordersQuery.loading && !ordersData ? (
                  <div className="space-y-4">
                    <Skeleton className="h-32" />
                    <ListSkeleton rows={3} />
                    <ListSkeleton rows={3} />
                  </div>
                ) : ordersQuery.error && !ordersData ? (
                  <ErrorState
                    eyebrow="Order queue unavailable"
                    title="Could not load store orders"
                    message={ordersQuery.error}
                    hint="Retry to refresh incoming orders, or head home while the order service reconnects."
                    onRetry={ordersQuery.refetch}
                    showNavigation
                  />
                ) : ordersData ? (
                  <div className="space-y-5">
                    <div className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                            <ClipboardList className="size-3.5" />
                            Order queue
                          </span>
                          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                            Manage orders
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Review incoming orders for {storeName} and keep
                            customers updated on progress.
                          </p>
                        </div>
                        <div className="relative w-full lg:w-72">
                          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <input
                            type="search"
                            value={orderSearch}
                            onChange={(event) =>
                              setOrderSearch(event.target.value)
                            }
                            placeholder="Search order #, customer or TXN"
                            aria-label="Search orders"
                            className="h-11 w-full rounded-full border border-border bg-background pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                          />
                        </div>
                      </div>

                      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setOrderFilter("all")}
                          className={filterPillClass(orderFilter === "all")}
                        >
                          All ({orders.length})
                        </button>
                        {MANAGER_ORDER_STATUSES.map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setOrderFilter(status)}
                            className={filterPillClass(orderFilter === status)}
                          >
                            {orderMeta[status].label} ({orderCounts[status]})
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                      <EmptyState
                        icon={Inbox}
                        eyebrow={orders.length === 0 ? "Order queue" : "No results"}
                        title={
                          orders.length === 0
                            ? "No orders yet"
                            : "No orders match these filters"
                        }
                        description={
                          orders.length === 0
                            ? "When customers check out from your store, their orders will show up here so you can confirm and fulfil them."
                            : "Try a different status filter or clear your search to see more orders."
                        }
                        action={
                          orders.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setOrderFilter("all");
                                setOrderSearch("");
                              }}
                              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                            >
                              Clear filters
                            </button>
                          ) : undefined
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
                            <ManagerOrderCard
                              key={order.id}
                              order={order}
                              updating={updatingOrderId === order.id}
                              onStatusChange={(status) =>
                                handleStatusChange(order, status)
                              }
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
                ) : profileQuery.error && !profileData ? (
                  <ErrorState
                    eyebrow="Profile unavailable"
                    title="Could not load your manager profile"
                    message={profileQuery.error}
                    hint="Retry to reload your account details, or return home and try again shortly."
                    onRetry={profileQuery.refetch}
                    showNavigation
                  />
                ) : profileData ? (
                  <ProfileEditor
                    key={`${profileData.user.id}:${profileData.user.updatedAt ?? ""}`}
                    profile={profileData.user}
                    storeName={profileData.store.name}
                    roleLabel="Store Manager"
                    title="Store manager profile"
                    description="Update the personal details on your GreenBasket account. Your store name and store assignment are managed by the admin team."
                    onSubmit={(input) => updateManagerProfile(input)}
                    onSaved={(savedUser) => {
                      profileQuery.setData((previous) =>
                        previous ? { ...previous, user: savedUser } : previous,
                      );
                      void onProfileUpdated?.();
                    }}
                  />
                ) : null)}
          </div>
        </div>
      </div>

      {/* Edit product modal */}
      <Modal
        open={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        title="Edit product"
        subtitle={
          editingProduct
            ? `Update the listing for ${editingProduct.name}. Changes go live immediately.`
            : undefined
        }
        maxWidth="max-w-3xl"
      >
        {editingProduct && (
          <ProductForm
            key={editingProduct.id}
            mode="edit"
            storeName={storeData?.store.name ?? storeName}
            initial={editingProduct}
            onSubmit={handleUpdateProduct}
            onCancel={() => setEditingProduct(null)}
          />
        )}
      </Modal>

      {/* Delete product confirmation */}
      <Modal
        open={Boolean(deletingProduct)}
        onClose={() => {
          if (!deleting) setDeletingProduct(null);
        }}
        title="Delete this product?"
        subtitle={
          deletingProduct
            ? `${deletingProduct.name} will be removed from your store and the shop.`
            : undefined
        }
        maxWidth="max-w-md"
      >
        {deletingProduct && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
                <Trash2 className="size-5" />
              </span>
              <p className="text-xs leading-relaxed text-rose-800">
                This action cannot be undone. Past orders that include this
                product are not affected. If a customer has it in their basket,
                it will be marked as unavailable.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                disabled={deleting}
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
              >
                Keep product
              </button>
              <button
                type="button"
                onClick={handleDeleteProduct}
                disabled={deleting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-rose-600 px-6 text-xs font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                {deleting ? "Deleting…" : "Delete product"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
