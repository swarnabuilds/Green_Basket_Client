"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  House,
  LayoutDashboard,
  Loader2,
  PackageOpen,
  RefreshCw,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { getInitials } from "@/lib/format";
import {
  orderStatusLabels,
  paymentStatusLabels,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-types";
import { cn } from "@/lib/utils";

export { formatPrice } from "@/lib/format";

/* -------------------------------------------------------------------------- */
/*  Formatting helpers                                                        */
/* -------------------------------------------------------------------------- */

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/*  Status badges                                                             */
/* -------------------------------------------------------------------------- */

type BadgeMeta = {
  label: string;
  badge: string;
  dot: string;
  bar: string;
};

export const paymentMeta: Record<PaymentStatus, BadgeMeta> = {
  paid: {
    label: paymentStatusLabels.paid,
    badge: "bg-emerald-500/15 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 to-lime-400",
  },
  pending: {
    label: paymentStatusLabels.pending,
    badge: "bg-amber-500/15 text-amber-700 ring-1 ring-inset ring-amber-500/20",
    dot: "bg-amber-500",
    bar: "from-amber-400 to-yellow-400",
  },
  failed: {
    label: paymentStatusLabels.failed,
    badge: "bg-rose-500/15 text-rose-700 ring-1 ring-inset ring-rose-500/20",
    dot: "bg-rose-500",
    bar: "from-rose-500 to-orange-400",
  },
  refunded: {
    label: paymentStatusLabels.refunded,
    badge: "bg-slate-500/15 text-slate-600 ring-1 ring-inset ring-slate-500/20",
    dot: "bg-slate-400",
    bar: "from-slate-400 to-slate-300",
  },
};

export const orderMeta: Record<OrderStatus, BadgeMeta> = {
  pending: {
    label: orderStatusLabels.pending,
    badge: "bg-amber-500/15 text-amber-700",
    dot: "bg-amber-500",
    bar: "from-amber-400 to-yellow-400",
  },
  confirmed: {
    label: orderStatusLabels.confirmed,
    badge: "bg-teal-500/15 text-teal-700",
    dot: "bg-teal-500",
    bar: "from-teal-400 to-emerald-400",
  },
  processing: {
    label: orderStatusLabels.processing,
    badge: "bg-sky-500/15 text-sky-700",
    dot: "bg-sky-500",
    bar: "from-sky-400 to-cyan-400",
  },
  ready_for_delivery: {
    label: orderStatusLabels.ready_for_delivery,
    badge: "bg-violet-500/15 text-violet-700",
    dot: "bg-violet-500",
    bar: "from-violet-400 to-purple-400",
  },
  out_for_delivery: {
    label: orderStatusLabels.out_for_delivery,
    badge: "bg-indigo-500/15 text-indigo-700",
    dot: "bg-indigo-500",
    bar: "from-indigo-400 to-blue-400",
  },
  shipped: {
    label: orderStatusLabels.shipped,
    badge: "bg-purple-500/15 text-purple-700",
    dot: "bg-purple-500",
    bar: "from-purple-400 to-fuchsia-400",
  },
  delivered: {
    label: orderStatusLabels.delivered,
    badge: "bg-emerald-500/15 text-emerald-700",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 to-lime-400",
  },
  cancelled: {
    label: orderStatusLabels.cancelled,
    badge: "bg-rose-500/15 text-rose-700",
    dot: "bg-rose-500",
    bar: "from-rose-400 to-orange-400",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const meta = orderMeta[status] ?? orderMeta.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
        meta.badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function PaymentBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = paymentMeta[status] ?? paymentMeta.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
        meta.badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      aria-hidden="true"
      className={cn("size-4 shrink-0 animate-spin", className)}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton-shimmer rounded-3xl border border-border/60 bg-secondary/60",
        className,
      )}
    />
  );
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard metrics"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <span className="sr-only">Loading dashboard metrics…</span>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="skeleton-shimmer size-11 rounded-2xl" />
            <div className="skeleton-shimmer size-4 rounded-full" />
          </div>
          <div className="skeleton-shimmer mt-5 h-8 w-24 rounded-xl" />
          <div className="skeleton-shimmer mt-2.5 h-4 w-2/3 rounded-full" />
          <div className="skeleton-shimmer mt-2 h-3 w-1/2 rounded-full opacity-70" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading list"
      className={cn(
        "space-y-3 rounded-3xl border border-border/70 bg-card p-5 shadow-sm",
        className,
      )}
    >
      <span className="sr-only">Loading list…</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="skeleton-shimmer size-12 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton-shimmer h-3.5 w-2/5 rounded-full" />
            <div className="skeleton-shimmer h-3 w-3/5 rounded-full opacity-70" />
          </div>
          <div className="skeleton-shimmer h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function Avatar({
  name,
  image,
  className,
  textClassName,
}: {
  name: string;
  image?: string | null;
  className?: string;
  textClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(image) && failedSrc !== image;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-green-500 to-lime-400 font-extrabold text-white shadow-sm",
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image ?? "avatar"}
          src={image ?? undefined}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(image ?? null)}
          className="size-full object-cover"
        />
      ) : (
        <span className={textClassName}>{getInitials(name)}</span>
      )}
    </span>
  );
}

/**
 * Shows a product photo when one exists, otherwise falls back to the
 * category emoji on a soft gradient background.
 */
export function ProductThumb({
  image,
  emoji,
  tint,
  alt,
  className,
  emojiClassName,
}: {
  image?: string | null;
  emoji?: string | null;
  tint?: string | null;
  alt: string;
  className?: string;
  emojiClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(image) && failedSrc !== image;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-emerald-100 via-lime-50 to-teal-100",
        tint,
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image ?? "product"}
          src={image ?? undefined}
          alt={alt}
          onError={() => setFailedSrc(image ?? null)}
          className="size-full object-cover"
        />
      ) : (
        <span className={cn("text-2xl", emojiClassName)}>{emoji || "🛒"}</span>
      )}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint,
  featured = false,
  index = 0,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tint?: string;
  featured?: boolean;
  index?: number;
}) {
  return (
    <div
      className={cn(
        "animate-fade-up group relative overflow-hidden rounded-3xl border p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
        featured
          ? "border-emerald-900/40 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 text-white shadow-emerald-950/15 hover:shadow-emerald-950/25"
          : "border-border/70 bg-card hover:border-primary/25 hover:shadow-emerald-950/10",
      )}
      style={{ animationDelay: `${(index ?? 0) * 45}ms` }}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-100",
          featured ? "bg-lime-400/25 opacity-70" : "bg-primary/10 opacity-0",
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg",
            tint ?? "from-emerald-500 to-lime-400",
          )}
        >
          <Icon className="size-5" />
        </span>
        <ArrowUpRight
          className={cn(
            "size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
            featured ? "text-brand-lime/80" : "text-muted-foreground/50",
          )}
        />
      </div>
      <p
        className={cn(
          "relative mt-4 text-2xl font-extrabold tracking-tight sm:text-[1.7rem]",
          featured ? "text-white" : "text-brand-deep",
        )}
      >
        {value}
      </p>
      <p
        className={cn(
          "relative mt-1 text-sm font-bold",
          featured ? "text-white/90" : "text-foreground/80",
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "relative mt-1 text-[11px] font-medium",
          featured ? "text-white/55" : "text-muted-foreground",
        )}
      >
        {hint}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = "Something went wrong",
  eyebrow = "Request failed",
  hint,
  secondaryAction,
  showNavigation = false,
  compact = false,
  tone = "default",
  className,
}: {
  message: string;
  onRetry?: () => void;
  title?: string;
  eyebrow?: string;
  hint?: string;
  secondaryAction?: ReactNode;
  showNavigation?: boolean;
  compact?: boolean;
  tone?: "default" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";

  return (
    <div
      role="alert"
      className={cn(
        "group relative isolate flex flex-col items-center overflow-hidden rounded-[2rem] border text-center shadow-xl backdrop-blur",
        dark
          ? "border-white/15 bg-white/[0.06] shadow-emerald-950/20"
          : "border-rose-200/70 bg-gradient-to-b from-rose-50/80 via-card/90 to-card/80 shadow-rose-950/[0.04] dark:border-rose-500/25 dark:from-rose-950/25",
        compact ? "px-5 py-8" : "px-6 py-12",
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-20 left-1/2 -z-10 size-56 -translate-x-1/2 rounded-full blur-3xl",
          dark ? "bg-rose-400/15" : "bg-rose-300/30",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -bottom-24 -right-16 -z-10 size-48 rounded-full blur-3xl",
          dark ? "bg-amber-300/10" : "bg-amber-200/35",
        )}
      />
      {!dark && (
        <div
          aria-hidden
          className="bg-dot-pattern pointer-events-none absolute inset-0 -z-10 opacity-25"
        />
      )}

      <span
        className={cn(
          "relative grid shrink-0 place-items-center",
          compact ? "size-14" : "size-20",
        )}
      >
        <span
          aria-hidden
          className="absolute inset-0 animate-orbit rounded-2xl border border-dashed border-rose-300/70"
        >
          <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-rose-400" />
        </span>
        <span
          aria-hidden
          className="absolute -inset-2 animate-orbit-reverse rounded-full border border-rose-200/60"
        />
        <span
          className={cn(
            "relative grid animate-state-bob place-items-center rounded-2xl bg-gradient-to-br from-rose-500 via-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/25",
            compact ? "size-12" : "size-16",
          )}
        >
          <CircleAlert className={compact ? "size-5" : "size-7"} />
        </span>
      </span>

      <span
        className={cn(
          "mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em]",
          compact && "mt-3",
          dark
            ? "bg-rose-400/15 text-rose-200"
            : "bg-rose-500/10 text-rose-600",
        )}
      >
        <span className="size-1.5 animate-pulse rounded-full bg-rose-500" />
        {eyebrow}
      </span>
      <h3
        className={cn(
          "mt-2.5 font-extrabold tracking-tight",
          dark ? "text-white" : "text-brand-deep",
          compact ? "text-base" : "text-lg sm:text-xl",
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          "mt-2 max-w-md text-sm leading-relaxed",
          dark ? "text-white/65" : "text-muted-foreground",
        )}
      >
        {message}
      </p>
      {hint && (
        <p
          className={cn(
            "mt-2 max-w-md text-xs leading-relaxed",
            dark ? "text-white/45" : "text-muted-foreground/80",
          )}
        >
          {hint}
        </p>
      )}

      <div className="mt-6 flex flex-col items-center gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={cn(
              "group/retry inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-bold transition-all hover:-translate-y-0.5",
              dark
                ? "bg-white text-brand-deep hover:bg-lime-100"
                : "bg-brand-deep text-white shadow-lg shadow-emerald-950/15 hover:bg-primary",
            )}
          >
            <RefreshCw className="size-3.5 transition-transform duration-500 group-hover/retry:rotate-180" />
            Try again
          </button>
        )}
        {secondaryAction}
        {showNavigation && (
          <>
            <Link
              href="/"
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-5 text-xs font-bold transition-colors",
                dark
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-border bg-background text-brand-deep hover:border-primary/30 hover:bg-secondary",
              )}
            >
              <House className="size-3.5 text-primary" />
              Back to home
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-5 text-xs font-bold transition-colors",
                dark
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-border bg-background text-brand-deep hover:border-primary/30 hover:bg-secondary",
              )}
            >
              <LayoutDashboard className="size-3.5 text-primary" />
              Go to dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = PackageOpen,
  title,
  description,
  action,
  eyebrow,
  hint,
  emoji,
  compact = false,
  tone = "default",
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  eyebrow?: string;
  hint?: string;
  emoji?: string;
  compact?: boolean;
  tone?: "default" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";

  return (
    <div
      className={cn(
        "group relative isolate flex flex-col items-center overflow-hidden rounded-[2rem] border border-dashed text-center backdrop-blur",
        dark
          ? "border-white/20 bg-white/[0.06]"
          : "border-border bg-gradient-to-b from-card/95 via-card/75 to-secondary/30",
        compact ? "px-5 py-8" : "px-6 py-14",
        className,
      )}
    >
      {!dark && (
        <div
          aria-hidden
          className="bg-grid-soft pointer-events-none absolute inset-0 -z-10 opacity-40"
        />
      )}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-16 left-1/2 -z-10 size-52 -translate-x-1/2 rounded-full blur-3xl",
          dark ? "bg-lime-300/15" : "bg-emerald-300/30 dark:bg-emerald-500/10",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -bottom-20 -left-16 -z-10 size-44 rounded-full blur-3xl",
          dark ? "bg-teal-300/10" : "bg-lime-200/30 dark:bg-lime-500/5",
        )}
      />

      <span
        className={cn(
          "relative grid shrink-0 place-items-center",
          compact ? "size-20" : "size-28",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 animate-orbit rounded-full border border-dashed",
            dark ? "border-white/20" : "border-emerald-300/70",
          )}
        >
          <span
            className={cn(
              "absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full shadow-sm",
              dark ? "bg-lime-300" : "bg-lime-400",
            )}
          />
        </span>
        <span
          aria-hidden
          className={cn(
            "absolute -inset-3 animate-orbit-reverse rounded-full border",
            dark ? "border-white/10" : "border-emerald-200/60",
          )}
        >
          <span
            className={cn(
              "absolute bottom-1 left-2 size-2 rounded-full",
              dark ? "bg-emerald-300/80" : "bg-emerald-400/80",
            )}
          />
        </span>
        <span
          className={cn(
            "relative grid animate-state-bob place-items-center rounded-[1.5rem] border shadow-lg",
            compact ? "size-14" : "size-[4.5rem]",
            dark
              ? "border-white/15 bg-white/10 text-lime-200 shadow-emerald-950/30"
              : "border-white bg-gradient-to-br from-lime-100 via-emerald-50 to-teal-100 text-emerald-700 shadow-emerald-900/10",
          )}
        >
          {emoji ? (
            <span className={compact ? "text-2xl" : "text-4xl"}>{emoji}</span>
          ) : (
            <Icon className={compact ? "size-6" : "size-8"} />
          )}
        </span>
      </span>

      {eyebrow && (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em]",
            compact ? "mt-4" : "mt-6",
            dark
              ? "bg-white/10 text-lime-200"
              : "bg-emerald-500/10 text-emerald-700",
          )}
        >
          {eyebrow}
        </span>
      )}
      <h3
        className={cn(
          "font-extrabold tracking-tight",
          eyebrow ? "mt-2.5" : compact ? "mt-4" : "mt-6",
          dark ? "text-white" : "text-brand-deep",
          compact ? "text-base" : "text-xl",
        )}
      >
        {title}
      </h3>
      <p
        className={cn(
          "mt-2 max-w-sm text-sm leading-relaxed",
          dark ? "text-white/65" : "text-muted-foreground",
        )}
      >
        {description}
      </p>
      {hint && (
        <p
          className={cn(
            "mt-2 max-w-sm text-xs leading-relaxed",
            dark ? "text-white/45" : "text-muted-foreground/75",
          )}
        >
          {hint}
        </p>
      )}
      {action && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      )}
      {!dark && (
        <Sparkles
          aria-hidden
          className="pointer-events-none absolute right-5 top-5 size-4 text-emerald-400/50 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dashboard layout pieces                                                   */
/* -------------------------------------------------------------------------- */

export function DashboardHero({
  eyebrow,
  icon: Icon,
  title,
  description,
  userName,
  userEmail,
  userImage,
  roleLabel,
  storeName,
  actions,
  gradient = "from-teal-800 via-emerald-700 to-lime-600",
}: {
  eyebrow: string;
  icon: LucideIcon;
  title: string;
  description: string;
  userName: string;
  userEmail: string;
  userImage?: string | null;
  roleLabel: string;
  storeName?: string;
  actions?: ReactNode;
  gradient?: string;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br p-6 text-white shadow-2xl shadow-emerald-950/20 sm:p-8 lg:p-10",
        gradient,
      )}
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
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold backdrop-blur">
            <Icon className="size-3.5" />
            {eyebrow}
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.6rem]">
            {title}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
            {description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-3.5 text-xs font-semibold backdrop-blur">
              <Avatar
                name={userName || "GreenBasket user"}
                image={userImage}
                className="size-7 rounded-full text-[10px] ring-2 ring-white/20"
              />
              <span className="truncate">
                {userName}
                {userEmail ? (
                  <span className="hidden text-white/65 sm:inline">
                    {" "}
                    · {userEmail}
                  </span>
                ) : null}
              </span>
            </span>
            <span className="rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold backdrop-blur">
              {roleLabel}
            </span>
            {storeName && (
              <span className="max-w-full truncate rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold backdrop-blur">
                {storeName}
              </span>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}

export type DashboardTab<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export function DashboardTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: DashboardTab<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Dashboard sections"
      className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-border/70 bg-card p-1.5 shadow-sm"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:text-sm",
              isActive
                ? "text-white"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {isActive && (
              <span className="absolute inset-0 rounded-xl bg-brand-deep shadow-md shadow-emerald-950/15" />
            )}
            <span className="relative flex items-center gap-2">
              <Icon className="size-4" />
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-secondary text-foreground/70",
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal                                                                     */
/* -------------------------------------------------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          className="animate-fade-in fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <div
            className={cn(
              "animate-modal-in relative max-h-[92vh] w-full overflow-y-auto rounded-3xl border border-border/70 bg-card p-5 shadow-2xl shadow-emerald-950/25 sm:p-6",
              maxWidth,
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4 pr-10">
              <div>
                <h2 className="text-lg font-extrabold text-brand-deep">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:right-5 sm:top-5"
              >
                <X className="size-4" />
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
