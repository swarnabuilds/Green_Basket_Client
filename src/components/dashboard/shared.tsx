"use client";

/* eslint-disable @next/next/no-img-element -- Dashboard hero photography is
   streamed directly from the image CDN. */

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  CircleAlert,
  House,
  LayoutDashboard,
  Leaf,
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

const STAT_CARD_THEMES = {
  blue: {
    card: "border-[#3B82F6]/25 bg-[linear-gradient(150deg,#EFF6FF_0%,#FFFFFF_78%)] hover:border-[#3B82F6]/45 hover:shadow-[#3B82F6]/15",
    line: "via-[#3B82F6]/50",
    glow: "bg-[#3B82F6]/[0.08]",
    icon: "bg-[#3B82F6] shadow-[#3B82F6]/25",
    pill: "bg-[#3B82F6]/10 text-[#1D4ED8]",
    dot: "bg-[#3B82F6]",
    arrow: "text-[#3B82F6]/60",
  },
  orange: {
    card: "border-[#F59E0B]/30 bg-[linear-gradient(150deg,#FFF7ED_0%,#FFFFFF_78%)] hover:border-[#F59E0B]/50 hover:shadow-[#F59E0B]/15",
    line: "via-[#F59E0B]/55",
    glow: "bg-[#F59E0B]/[0.09]",
    icon: "bg-[#F59E0B] shadow-[#F59E0B]/25",
    pill: "bg-[#F59E0B]/12 text-[#B45309]",
    dot: "bg-[#F59E0B]",
    arrow: "text-[#F59E0B]/70",
  },
  mint: {
    card: "border-[#14B8A6]/25 bg-[linear-gradient(150deg,#F0FDFA_0%,#FFFFFF_78%)] hover:border-[#14B8A6]/45 hover:shadow-[#14B8A6]/15",
    line: "via-[#14B8A6]/50",
    glow: "bg-[#14B8A6]/[0.08]",
    icon: "bg-[#14B8A6] shadow-[#14B8A6]/25",
    pill: "bg-[#14B8A6]/10 text-[#0F766E]",
    dot: "bg-[#14B8A6]",
    arrow: "text-[#14B8A6]/60",
  },
  rose: {
    card: "border-[#EF4444]/25 bg-[linear-gradient(150deg,#FFF1F2_0%,#FFFFFF_78%)] hover:border-[#EF4444]/45 hover:shadow-[#EF4444]/15",
    line: "via-[#EF4444]/50",
    glow: "bg-[#EF4444]/[0.08]",
    icon: "bg-[#EF4444] shadow-[#EF4444]/25",
    pill: "bg-[#EF4444]/10 text-[#B91C1C]",
    dot: "bg-[#EF4444]",
    arrow: "text-[#EF4444]/60",
  },
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint,
  featured = false,
  theme,
  index = 0,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tint?: string;
  featured?: boolean;
  theme?: keyof typeof STAT_CARD_THEMES;
  index?: number;
}) {
  const pastel = theme ? STAT_CARD_THEMES[theme] : null;

  return (
    <div
      className={cn(
        "card-shine animate-fade-up group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
        pastel
          ? pastel.card
          : featured
            ? "border-emerald-800/50 bg-gradient-to-br from-[#071f16] via-emerald-950 to-[#123d2a] text-white shadow-emerald-950/20 hover:shadow-emerald-950/35"
            : "border-border/70 bg-card/90 backdrop-blur-sm hover:border-emerald-300/50 hover:shadow-emerald-900/10",
      )}
      style={{ animationDelay: `${(index ?? 0) * 45}ms` }}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent",
          pastel
            ? pastel.line
            : featured
              ? "via-lime-300/70"
              : "via-primary/40",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full blur-3xl transition-all duration-500 group-hover:scale-110 group-hover:opacity-100",
          pastel
            ? cn(pastel.glow, "opacity-70")
            : featured
              ? "bg-lime-400/20 opacity-80"
              : "bg-emerald-400/10 opacity-0",
        )}
      />

      <div className="relative flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ring-1 ring-white/20",
            pastel ? pastel.icon : (tint ?? "from-emerald-500 to-lime-400"),
          )}
        >
          <Icon className="size-5" />
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide",
            pastel
              ? pastel.pill
              : featured
                ? "bg-white/10 text-lime-200"
                : "bg-secondary text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              pastel
                ? pastel.dot
                : featured
                  ? "bg-lime-300 animate-soft-pulse"
                  : "bg-emerald-400",
            )}
          />
          Live
        </span>
      </div>

      <p
        className={cn(
          "relative mt-4 text-[2rem] font-extrabold leading-none tracking-tight sm:text-[2.15rem]",
          pastel ? "text-[#1F2937]" : featured ? "text-white" : "text-brand-deep",
        )}
      >
        {value}
      </p>
      <p
        className={cn(
          "relative mt-2 text-sm font-bold",
          pastel ? "text-[#1F2937]" : featured ? "text-white/90" : "text-foreground/85",
        )}
      >
        {label}
      </p>
      <div className="relative mt-auto flex items-center justify-between gap-3 pt-3">
        <p
          className={cn(
            "text-[11px] font-medium leading-relaxed",
            pastel ? "text-[#64748B]" : featured ? "text-white/55" : "text-muted-foreground",
          )}
        >
          {hint}
        </p>
        <ArrowUpRight
          className={cn(
            "size-4 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
            pastel ? pastel.arrow : featured ? "text-lime-300/80" : "text-primary/60",
          )}
        />
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent",
          pastel ? pastel.line : featured ? "via-lime-300/40" : "via-primary/25",
        )}
      />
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

/** Builds a sized, auto-formatted Unsplash URL for a given photo id. */
function heroPhoto(id: string, width: number) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

const DEFAULT_DASHBOARD_HERO_IMAGE = heroPhoto(
  "1542838132-92c53300491e",
  1800,
);
const DASHBOARD_HERO_DETAIL_ONE = heroPhoto(
  "1592924357228-91a4daadcfea",
  520,
);
const DASHBOARD_HERO_DETAIL_TWO = heroPhoto(
  "1587049352851-8d4e89133924",
  420,
);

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
  image = DEFAULT_DASHBOARD_HERO_IMAGE,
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
  image?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-[2.25rem] border border-emerald-900/30 bg-[#041912] text-white shadow-[0_40px_100px_-45px_rgba(4,40,26,0.9)]">
      {/* Full-bleed photography + aurora */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <img
          src={image}
          alt=""
          loading="eager"
          decoding="async"
          className="absolute inset-0 size-full object-cover opacity-35 saturate-[0.9]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#041912] via-[#041912]/92 to-[#062419]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#03130e] via-transparent to-[#041912]/40" />
        <div className="bg-dot-pattern absolute inset-0 opacity-25" />
        <div className="bg-noise-soft absolute inset-0 mix-blend-soft-light" />
        <div className="animate-aurora absolute -left-20 -top-24 size-96 rounded-full bg-lime-400/20 blur-3xl" />
        <div className="animate-aurora-slow absolute -bottom-24 right-1/4 size-[28rem] rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute right-[-8rem] top-[-8rem] size-96 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-300/50 to-transparent" />
      </div>

      <div className="relative p-5 sm:p-7 lg:p-9">
        {/* Top command bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lime-100 backdrop-blur-md">
            <span className="grid size-5 place-items-center rounded-full bg-lime-300/15">
              <Icon className="size-3 text-lime-300" />
            </span>
            {eyebrow}
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-[10px] font-semibold text-white/70 backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-lime-400" />
            </span>
            Live workspace
            <Sparkles className="size-3 text-lime-300/80" />
          </span>
        </div>

        <div className="mt-7 grid gap-7 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-200/60">
              GreenBasket command center
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-[1.04] tracking-tight sm:text-4xl lg:text-[3rem]">
              <span className="bg-gradient-to-r from-white via-emerald-50 to-lime-200 bg-clip-text text-transparent">
                {title}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/72 sm:text-[15px]">
              {description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-white/12 bg-white/[0.07] py-1.5 pl-1.5 pr-4 text-xs font-semibold backdrop-blur-md">
                <Avatar
                  name={userName || "GreenBasket user"}
                  image={userImage}
                  className="size-8 rounded-xl text-[10px] ring-2 ring-white/20"
                />
                <span className="min-w-0">
                  <span className="block truncate text-white">{userName}</span>
                  {userEmail ? (
                    <span className="block truncate text-[10px] font-medium text-white/55">
                      {userEmail}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3.5 py-2 text-xs font-bold text-emerald-100 backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-emerald-300" />
                {roleLabel}
              </span>
              {storeName && (
                <span className="max-w-full truncate rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-2 text-xs font-bold text-lime-100 backdrop-blur-md">
                  {storeName}
                </span>
              )}
            </div>

            {actions && (
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {actions}
              </div>
            )}
          </div>

          <div className="relative mx-auto w-full max-w-[420px] lg:mx-0 lg:ml-auto">
            <div className="glass-panel relative overflow-hidden rounded-[1.75rem] p-3 shadow-2xl shadow-black/30">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-lime-400/20 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[1.25rem] border border-white/10">
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-44 w-full object-cover sm:h-52"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#041912]/85 via-[#041912]/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime-200/80">
                      Today&apos;s focus
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">
                      Fresh. Fast. Under control.
                    </p>
                  </div>
                  <span className="grid size-10 place-items-center rounded-2xl bg-white/10 text-lime-200 backdrop-blur-md ring-1 ring-white/15">
                    <Icon className="size-5" />
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05]">
                  <img
                    src={DASHBOARD_HERO_DETAIL_ONE}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05]">
                  <img
                    src={DASHBOARD_HERO_DETAIL_TWO}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-500/20 to-lime-400/10 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-lime-200/80">
                    Status
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-white">All good</p>
                  <p className="mt-0.5 text-[10px] text-white/55">Systems synced</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Compact, image-accented welcome banner for role overview pages.
 * Uses a subtle fresh-green surface so it complements rather than dominates
 * the dashboard content.
 */
export function WelcomeBanner({
  eyebrow,
  title,
  description,
  actions,
  meta,
  showRealTimeBadge = false,
  image = DEFAULT_DASHBOARD_HERO_IMAGE,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  showRealTimeBadge?: boolean;
  image?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[#15803D]/[0.12] bg-[linear-gradient(115deg,#ECFDF3_0%,#F7FDF3_52%,#FFFDF3_100%)] p-6 shadow-[0_20px_50px_-32px_rgba(6,78,59,0.4)] sm:p-7 lg:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-10 -top-16 size-56 rounded-full bg-[#F59E0B]/12 blur-3xl" />
        <div className="absolute -bottom-16 left-1/4 size-48 rounded-full bg-[#15803D]/[0.09] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#15803D]/30 to-transparent" />
      </div>
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D]/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#15803D] ring-1 ring-[#15803D]/10">
              <span className="size-1.5 rounded-full bg-[#15803D]" />
              {eyebrow}
            </span>
            {showRealTimeBadge ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#064E3B] shadow-sm ring-1 ring-[#15803D]/10">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-[#15803D]" />
                </span>
                Real-time Data
              </span>
            ) : null}
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#064E3B] sm:text-3xl lg:text-[2.1rem]">
            {title}
          </h2>
          {description ? (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#64748B]">
              {description}
            </p>
          ) : null}
          {meta ? <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div> : null}
          {actions ? (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">{actions}</div>
          ) : null}
        </div>

        <div className="relative mx-auto w-full max-w-[340px] lg:mx-0 lg:w-[290px] xl:w-[320px]">
          <div className="pointer-events-none absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-[#15803D]/15 via-[#F59E0B]/10 to-transparent blur-lg" />
          <div className="relative overflow-hidden rounded-[1.6rem] border-4 border-white/95 bg-white shadow-[0_18px_40px_-20px_rgba(6,78,59,0.45)]">
            <img
              src={image}
              alt="Fresh groceries and vegetables from GreenBasket"
              loading="eager"
              decoding="async"
              className="h-44 w-full object-cover sm:h-48 lg:h-52"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#064E3B]/45 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#064E3B] shadow-sm backdrop-blur">
                <Leaf className="size-3 text-[#15803D]" />
                Fresh daily picks
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[#15803D]/90 text-white shadow-sm">
                <Sparkles className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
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
      className="no-scrollbar relative flex gap-2 overflow-x-auto rounded-[1.35rem] border border-border/70 bg-card/85 p-2 shadow-sm shadow-emerald-950/5 backdrop-blur-xl"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
      />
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
              "group relative inline-flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-3 text-xs font-bold transition-all duration-200 sm:px-4 sm:text-sm",
              isActive
                ? "text-white"
                : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
            )}
          >
            {isActive && (
              <span className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#0b3b2a] via-brand-deep to-emerald-800 shadow-lg shadow-emerald-950/20 ring-1 ring-white/10" />
            )}
            <span
              className={cn(
                "relative grid size-8 place-items-center rounded-xl transition-colors",
                isActive
                  ? "bg-white/[0.12] text-lime-200"
                  : "bg-secondary text-muted-foreground group-hover:text-primary",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="relative">{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={cn(
                  "relative rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none",
                  isActive
                    ? "bg-lime-300/20 text-lime-100 ring-1 ring-lime-300/25"
                    : "bg-primary/10 text-primary",
                )}
              >
                {tab.badge}
              </span>
            )}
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
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative max-h-[92vh] w-full overflow-y-auto rounded-3xl border border-border/70 bg-card p-5 shadow-2xl shadow-emerald-950/25 sm:p-6",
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

