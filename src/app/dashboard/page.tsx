"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Heart,
  Leaf,
  Lock,
  Package,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { authClient } from "@/lib/auth-client";
import { resolveRole, roleLabels, type UserRole } from "@/lib/auth-role";
import { getInitials } from "@/lib/format";
import { products } from "@/lib/products";

type Stat = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tint: string;
};

type OrderRow = {
  id: string;
  emoji: string;
  title: string;
  customer: string;
  meta: string;
  total: string;
  status: string;
  statusClass: string;
};

const roleThemes: Record<
  UserRole,
  {
    panel: string;
    badge: string;
    eyebrow: string;
    ctaLabel: string;
    icon: LucideIcon;
  }
> = {
  customer: {
    panel: "from-emerald-600 via-green-600 to-lime-500",
    badge: "bg-white/20 text-white",
    eyebrow: "Normal User dashboard",
    ctaLabel: "Continue shopping",
    icon: ShoppingBasket,
  },
  seller: {
    panel: "from-teal-800 via-teal-700 to-emerald-500",
    badge: "bg-brand-lime/20 text-brand-lime",
    eyebrow: "Store Manager dashboard",
    ctaLabel: "View storefront",
    icon: Store,
  },
  admin: {
    panel: "from-slate-900 via-emerald-950 to-green-800",
    badge: "bg-brand-lime/20 text-brand-lime",
    eyebrow: "Admin dashboard",
    ctaLabel: "Open marketplace",
    icon: ShieldCheck,
  },
};

const customerStats: Stat[] = [
  {
    label: "Active orders",
    value: "2",
    hint: "Arriving today",
    icon: Package,
    tint: "bg-primary/10 text-primary",
  },
  {
    label: "Saved items",
    value: "8",
    hint: "In your favorites",
    icon: Heart,
    tint: "bg-rose-500/10 text-rose-600",
  },
  {
    label: "Green points",
    value: "1,280",
    hint: "Ready to redeem",
    icon: Sparkles,
    tint: "bg-amber-500/10 text-amber-600",
  },
  {
    label: "Wallet credit",
    value: "$24.50",
    hint: "Added this month",
    icon: Wallet,
    tint: "bg-teal-500/10 text-teal-600",
  },
];

const customerOrders: OrderRow[] = [
  {
    id: "GB-1042",
    emoji: "🧺",
    title: "Weekly greens box",
    customer: "You",
    meta: "Today · 10:24 AM",
    total: "$38.40",
    status: "On the way",
    statusClass: "bg-amber-500/15 text-amber-700",
  },
  {
    id: "GB-1039",
    emoji: "🥐",
    title: "Breakfast essentials",
    customer: "You",
    meta: "Dec 19 · 8:15 AM",
    total: "$21.60",
    status: "Delivered",
    statusClass: "bg-primary/15 text-primary",
  },
  {
    id: "GB-1027",
    emoji: "🥩",
    title: "Sunday roast haul",
    customer: "You",
    meta: "Dec 14 · 4:40 PM",
    total: "$64.20",
    status: "Delivered",
    statusClass: "bg-primary/15 text-primary",
  },
];

const sellerStats: Stat[] = [
  {
    label: "Today's revenue",
    value: "$1,284",
    hint: "+12.4% vs yesterday",
    icon: TrendingUp,
    tint: "bg-primary/10 text-primary",
  },
  {
    label: "Orders to fulfil",
    value: "12",
    hint: "4 ready to pack",
    icon: Package,
    tint: "bg-amber-500/10 text-amber-600",
  },
  {
    label: "Live products",
    value: "34",
    hint: "2 low on stock",
    icon: Store,
    tint: "bg-teal-500/10 text-teal-600",
  },
  {
    label: "Store rating",
    value: "4.9",
    hint: "418 reviews",
    icon: Star,
    tint: "bg-orange-500/10 text-orange-600",
  },
];

const sellerOrders: OrderRow[] = [
  {
    id: "GB-1042",
    emoji: "🥬",
    title: "Weekly greens box",
    customer: "Amelia Rivera",
    meta: "12 items · 2 min ago",
    total: "$38.40",
    status: "Ready to pack",
    statusClass: "bg-amber-500/15 text-amber-700",
  },
  {
    id: "GB-1041",
    emoji: "🥐",
    title: "Artisan bakery bundle",
    customer: "Daniel Okafor",
    meta: "6 items · 8 min ago",
    total: "$27.80",
    status: "Packing",
    statusClass: "bg-sky-500/15 text-sky-700",
  },
  {
    id: "GB-1040",
    emoji: "🍯",
    title: "Pantry restock",
    customer: "Sofia Chen",
    meta: "9 items · 15 min ago",
    total: "$52.10",
    status: "Courier assigned",
    statusClass: "bg-primary/15 text-primary",
  },
];

const lowStock = [
  { emoji: "🍓", name: "Garden Strawberries", left: "4 left", progress: 10 },
  { emoji: "🍞", name: "Sourdough Loaf", left: "6 left", progress: 20 },
  { emoji: "☕", name: "Cold Brew Coffee", left: "9 left", progress: 25 },
];

const adminStats: Stat[] = [
  {
    label: "Gross volume",
    value: "$48.2k",
    hint: "+8.2% this week",
    icon: TrendingUp,
    tint: "bg-primary/10 text-primary",
  },
  {
    label: "Active customers",
    value: "3,240",
    hint: "+124 this week",
    icon: Users,
    tint: "bg-sky-500/10 text-sky-600",
  },
  {
    label: "Verified sellers",
    value: "186",
    hint: "6 awaiting review",
    icon: Store,
    tint: "bg-amber-500/10 text-amber-600",
  },
  {
    label: "Open disputes",
    value: "3",
    hint: "Down from 7",
    icon: ShieldCheck,
    tint: "bg-rose-500/10 text-rose-600",
  },
];

const platformHealth = [
  { label: "Order completion", value: 98.2 },
  { label: "On-time delivery", value: 96.4 },
  { label: "Seller verification", value: 91.7 },
  { label: "Freshness rating", value: 97.1 },
];

const adminActivity = [
  {
    emoji: "🌱",
    title: "Fern & Field Farm joined as a verified seller",
    meta: "12 minutes ago",
  },
  {
    emoji: "✅",
    title: "Refund #RF-208 resolved in favour of the customer",
    meta: "38 minutes ago",
  },
  {
    emoji: "💸",
    title: "Payout batch #PB-87 completed · $12,480",
    meta: "1 hour ago",
  },
  {
    emoji: "🍯",
    title: "New product approved: Wildflower Honey",
    meta: "2 hours ago",
  },
];

function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-950/5"
        >
          <div className="flex items-center justify-between">
            <span className={`grid size-10 place-items-center rounded-xl ${stat.tint}`}>
              <stat.icon className="size-[18px]" />
            </span>
            <ArrowUpRight className="size-4 text-muted-foreground/60" />
          </div>
          <p className="mt-4 text-2xl font-extrabold tracking-tight text-brand-deep">
            {stat.value}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground/80">
            {stat.label}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
        </div>
      ))}
    </div>
  );
}

function OrdersCard({ orders }: { orders: OrderRow[] }) {
  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-brand-deep">
            {orders === customerOrders ? "Recent orders" : "Incoming orders"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {orders === customerOrders
              ? "Track your latest baskets from kitchen to door."
              : "The freshest orders waiting for your attention."}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
          {orders.length} orders
        </span>
      </div>

      <ul className="mt-5 space-y-3">
        {orders.map((order) => (
          <li
            key={order.id}
            className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 sm:flex-row sm:items-center"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-secondary to-accent text-xl">
              {order.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-bold text-brand-deep">
                  {order.title}
                </p>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  #{order.id}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {order.customer} · {order.meta}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
              <p className="text-sm font-extrabold text-brand-deep">
                {order.total}
              </p>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${order.statusClass}`}
              >
                {order.status}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-44 animate-pulse rounded-[2rem] bg-muted" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-3xl border border-border/70 bg-card"
          />
        ))}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card" />
        <div className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, isPending, error } = authClient.useSession();

  if (isPending) return <DashboardLoading />;

  if (!session?.user) {
    return (
      <div className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-soft absolute inset-0 opacity-60" />
          <div className="absolute left-1/2 top-10 size-80 -translate-x-1/2 rounded-full bg-lime-300/25 blur-3xl" />
        </div>
        <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col items-center rounded-[2.5rem] border border-border/70 bg-card/80 px-6 py-14 text-center shadow-xl shadow-emerald-950/5 backdrop-blur sm:px-10">
            <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-lime-100 via-emerald-50 to-teal-100 text-primary shadow-inner">
              <Lock className="size-8" />
            </span>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              Sign in to view your dashboard
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Your dashboard adapts to your role — order tracking for customers,
              store insights for sellers and marketplace health for admins.
            </p>
            {error && (
              <p className="mt-4 rounded-xl bg-destructive/10 px-3.5 py-2 text-xs text-destructive">
                We could not reach the authentication service. Make sure the
                server and database are running, then try again.
              </p>
            )}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:bg-primary"
              >
                Sign in
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
              >
                Create account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const user = session.user;
  const role = resolveRole(user);
  const theme = roleThemes[role];
  const firstName = user.name?.split(" ")[0] || "friend";
  const ThemeIcon = theme.icon;

  const stats =
    role === "seller"
      ? sellerStats
      : role === "admin"
        ? adminStats
        : customerStats;

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Hero */}
        <section
          className={`relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br ${theme.panel} p-6 text-white shadow-2xl shadow-emerald-950/20 sm:p-8 lg:p-10`}
        >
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

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold backdrop-blur ${theme.badge}`}
              >
                <ThemeIcon className="size-3.5" />
                {theme.eyebrow}
              </span>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.6rem]">
                Welcome back, {firstName}!
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                {role === "seller"
                  ? "Here is how your store is blooming today — orders, stock and revenue at a glance."
                  : role === "admin"
                    ? "A clear view of the whole GreenBasket marketplace, from sellers to payouts."
                    : "Fresh picks, live orders and your GreenBasket perks are all ready for you."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur">
                  <span className="grid size-7 place-items-center rounded-full bg-white/20 text-[10px] font-extrabold">
                    {getInitials(user.name)}
                  </span>
                  {user.email}
                </span>
                <span className="rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold backdrop-blur">
                  Role: {roleLabels[role]}
                </span>
              </div>
            </div>

            <Link
              href="/shop"
              className="group inline-flex h-12 w-fit shrink-0 items-center gap-2 rounded-full bg-white px-6 text-sm font-extrabold text-brand-deep shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
            >
              {theme.ctaLabel}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>

        {/* Stats */}
        <section className="mt-6">
          <StatsGrid stats={stats} />
        </section>

        {/* Role-specific content */}
        {role === "customer" && (
          <>
            <section className="mt-6 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
              <OrdersCard orders={customerOrders} />

              <div className="space-y-5">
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
                        <ShoppingBasket className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-brand-deep">
                          Continue shopping
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Discover this morning&apos;s fresh picks
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <Link
                      href="/cart"
                      className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 transition-all hover:border-primary/30 hover:bg-secondary"
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                        <Truck className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-brand-deep">
                          Review your basket
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Check items and unlock free delivery
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <Link
                      href="/#categories"
                      className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 transition-all hover:border-primary/30 hover:bg-secondary"
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-teal-500/10 text-teal-600">
                        <Leaf className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-brand-deep">
                          Browse categories
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Shop by aisle and season
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>

                <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/40 p-5 shadow-sm sm:p-6">
                  <span className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
                    <Sparkles className="size-3.5" />
                    Member perk
                  </span>
                  <h3 className="mt-3 text-base font-extrabold text-brand-deep">
                    20% off your next basket
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Use code{" "}
                    <span className="rounded-md bg-card px-1.5 py-0.5 font-mono text-[11px] font-bold text-brand-deep">
                      FRESH20
                    </span>{" "}
                    in your basket before the end of the week.
                  </p>
                </div>
              </div>
            </section>

            <section className="mt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-brand-deep sm:text-2xl">
                    Fresh picks for you
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Based on your recent baskets and seasonal favorites.
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="group inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary sm:text-sm"
                >
                  View all
                  <ArrowRight className="size-3.5 text-primary transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {products.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          </>
        )}

        {role === "seller" && (
          <section className="mt-6 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
            <OrdersCard orders={sellerOrders} />

            <div className="space-y-5">
              <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-brand-deep">
                      Low stock alerts
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Restock these bestsellers before the lunch rush.
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                    3 alerts
                  </span>
                </div>
                <ul className="mt-5 space-y-4">
                  {lowStock.map((item) => (
                    <li key={item.name}>
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-secondary to-accent text-xl">
                          {item.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-brand-deep">
                              {item.name}
                            </p>
                            <span className="shrink-0 text-[11px] font-bold text-amber-700">
                              {item.left}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/shop"
                  className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-border bg-background text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                >
                  Manage inventory
                  <ArrowRight className="size-3.5 text-primary" />
                </Link>
              </div>

              <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-extrabold text-brand-deep">
                  Next payout
                </h2>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep">
                  $3,420.80
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3.5 text-primary" />
                  Scheduled for Friday, Dec 26
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-2xl bg-primary/10 px-3.5 py-3 text-xs font-semibold text-primary">
                  <CheckCircle2 className="size-4" />
                  All store documents verified
                </div>
              </div>
            </div>
          </section>
        )}

        {role === "admin" && (
          <section className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-brand-deep">
                    Platform health
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Live marketplace performance over the last 7 days.
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">
                  Healthy
                </span>
              </div>
              <ul className="mt-6 space-y-5">
                {platformHealth.map((item) => (
                  <li key={item.label}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-foreground/80">
                        {item.label}
                      </span>
                      <span className="font-extrabold text-brand-deep">
                        {item.value}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400"
                        style={{ width: `${item.value}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-brand-deep">
                    Recent activity
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    What is buzzing across GreenBasket right now.
                  </p>
                </div>
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="size-[18px]" />
                </span>
              </div>
              <ul className="mt-5 space-y-3">
                {adminActivity.map((activity) => (
                  <li
                    key={activity.title}
                    className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-secondary to-accent text-lg">
                      {activity.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-brand-deep">
                        {activity.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {activity.meta}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
