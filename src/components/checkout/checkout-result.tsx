"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Store, type LucideIcon } from "lucide-react";
import {
  PaymentBadge,
  ProductThumb,
  Spinner,
  StatusBadge,
  formatDateTime,
  formatPrice,
} from "@/components/dashboard/shared";
import type { Order } from "@/lib/order-types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Button styles shared by checkout result pages                             */
/* -------------------------------------------------------------------------- */

export const primaryButtonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:pointer-events-none disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary disabled:pointer-events-none disabled:opacity-60";

/* -------------------------------------------------------------------------- */
/*  Page backdrop                                                             */
/* -------------------------------------------------------------------------- */

export function CheckoutBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden py-10 sm:py-14 lg:py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-60" />
        <div className="absolute -left-24 top-6 size-72 rounded-full bg-lime-300/30 blur-3xl" />
        <div className="absolute -right-20 top-32 size-80 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Loading state                                                             */
/* -------------------------------------------------------------------------- */

export function CheckoutLoadingCard({
  label,
  hint,
}: {
  label: string;
  hint?: string;
}) {
  return (
    <CheckoutBackdrop>
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2.5rem] border border-border/70 bg-card/90 px-6 py-16 text-center shadow-xl shadow-emerald-950/5 backdrop-blur">
        <span className="grid size-20 place-items-center rounded-3xl bg-primary/10 text-primary">
          <Spinner className="size-8" />
        </span>
        <h1 className="mt-5 text-xl font-extrabold tracking-tight text-brand-deep sm:text-2xl">
          {label}
        </h1>
        {hint && (
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    </CheckoutBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/*  Result card (success / failure / cancelled / blocked states)              */
/* -------------------------------------------------------------------------- */

export type ResultTone = "success" | "error" | "warning" | "info";

const toneStyles: Record<
  ResultTone,
  { iconWrap: string; eyebrow: string; glow: string }
> = {
  success: {
    iconWrap:
      "bg-emerald-500/15 text-emerald-600 ring-1 ring-inset ring-emerald-500/20",
    eyebrow: "bg-emerald-500/10 text-emerald-700",
    glow: "bg-emerald-300/30",
  },
  error: {
    iconWrap: "bg-rose-500/15 text-rose-600 ring-1 ring-inset ring-rose-500/20",
    eyebrow: "bg-rose-500/10 text-rose-700",
    glow: "bg-rose-300/30",
  },
  warning: {
    iconWrap:
      "bg-amber-500/15 text-amber-600 ring-1 ring-inset ring-amber-500/20",
    eyebrow: "bg-amber-500/10 text-amber-700",
    glow: "bg-amber-300/30",
  },
  info: {
    iconWrap: "bg-sky-500/15 text-sky-600 ring-1 ring-inset ring-sky-500/20",
    eyebrow: "bg-sky-500/10 text-sky-700",
    glow: "bg-sky-300/30",
  },
};

export function CheckoutResultCard({
  tone,
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
  actions,
  footer,
}: {
  tone: ResultTone;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  const styles = toneStyles[tone];

  return (
    <CheckoutBackdrop>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-2xl"
      >
        <div className="relative overflow-hidden rounded-[2.5rem] border border-border/70 bg-card/90 p-6 text-center shadow-xl shadow-emerald-950/5 backdrop-blur sm:p-10">
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full blur-3xl",
              styles.glow,
            )}
          />
          <div className="relative">
            <span
              className={cn(
                "mx-auto grid size-20 place-items-center rounded-3xl",
                styles.iconWrap,
              )}
            >
              <Icon className="size-9" />
            </span>
            <span
              className={cn(
                "mt-5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em]",
                styles.eyebrow,
              )}
            >
              {eyebrow}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
            {children && <div className="mt-6">{children}</div>}
            {actions && (
              <div className="mt-7 flex flex-col-reverse justify-center gap-2.5 sm:flex-row sm:flex-wrap">
                {actions}
              </div>
            )}
            {footer && (
              <p className="mt-5 border-t border-border/70 pt-4 text-[11px] leading-relaxed text-muted-foreground">
                {footer}
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </CheckoutBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/*  Order summary used by payment + result pages                              */
/* -------------------------------------------------------------------------- */

export function CheckoutOrderSummary({
  order,
  showItems = true,
}: {
  order: Order;
  showItems?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-border/70 bg-background/60 p-4 text-left sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Order
          </p>
          <p className="mt-0.5 text-base font-extrabold text-brand-deep">
            {order.orderNumber}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Store className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">{order.storeName}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={order.status} />
          <PaymentBadge status={order.paymentStatus} />
        </div>
      </div>

      {showItems && order.items.length > 0 && (
        <ul className="mt-4 space-y-2.5 border-t border-dashed border-border pt-4">
          {order.items.map((item, index) => (
            <li
              key={`${item.productId}-${index}`}
              className="flex items-center gap-3 text-xs"
            >
              <ProductThumb
                image={item.image}
                emoji={item.emoji}
                alt={item.name}
                className="size-10 rounded-xl"
                emojiClassName="text-lg"
              />
              <span className="min-w-0 flex-1 truncate font-semibold text-foreground/80">
                {item.name}{" "}
                <span className="font-medium text-muted-foreground">
                  × {item.quantity}
                </span>
              </span>
              <span className="shrink-0 font-bold text-brand-deep">
                {formatPrice(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-4 grid gap-x-6 gap-y-2.5 border-t border-dashed border-border pt-4 text-xs sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 sm:col-span-2">
          <dt className="font-semibold text-muted-foreground">Total amount</dt>
          <dd className="text-lg font-extrabold tracking-tight text-brand-deep">
            {formatPrice(order.total)}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 sm:justify-start">
          <dt className="text-muted-foreground">Transaction ID</dt>
          <dd className="break-all font-mono text-[11px] font-semibold text-foreground/80">
            {order.transactionId ?? "—"}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 sm:justify-end">
          <dt className="text-muted-foreground">Placed</dt>
          <dd className="font-semibold text-foreground/80">
            {formatDateTime(order.createdAt)}
          </dd>
        </div>
        {order.paidAt && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 sm:col-span-2">
            <dt className="text-muted-foreground">Paid at</dt>
            <dd className="font-semibold text-foreground/80">
              {formatDateTime(order.paidAt)}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
