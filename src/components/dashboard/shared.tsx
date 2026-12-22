"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  CircleAlert,
  Loader2,
  RefreshCw,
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
  return <Loader2 className={cn("size-4 animate-spin", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-3xl border border-border/70 bg-card",
        className,
      )}
    />
  );
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} className="h-40" />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-3xl border border-border/70 bg-card p-5">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="size-12 shrink-0 animate-pulse rounded-2xl bg-secondary" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/5 animate-pulse rounded-full bg-secondary" />
            <div className="h-3 w-3/5 animate-pulse rounded-full bg-secondary/70" />
          </div>
          <div className="h-6 w-16 animate-pulse rounded-full bg-secondary" />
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
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: index * 0.045,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -4 }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border p-5 shadow-sm transition-shadow hover:shadow-xl",
        featured
          ? "border-emerald-900/40 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 text-white shadow-emerald-950/15 hover:shadow-emerald-950/25"
          : "border-border/70 bg-card hover:border-primary/25 hover:shadow-emerald-950/10",
      )}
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
    </motion.div>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = "Something went wrong",
}: {
  message: string;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-rose-200/70 bg-rose-50/60 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
        <CircleAlert className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-extrabold text-brand-deep">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-extrabold text-brand-deep">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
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
  layoutId,
}: {
  tabs: DashboardTab<T>[];
  active: T;
  onChange: (id: T) => void;
  layoutId: string;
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
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-brand-deep shadow-md shadow-emerald-950/15"
              />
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
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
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
