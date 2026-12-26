"use client";

import Link from "next/link";
import {
  ArrowRight,
  CircleAlert,
  Compass,
  House,
  LayoutDashboard,
  Leaf,
  RefreshCw,
  ShoppingBasket,
} from "lucide-react";
import { motion } from "motion/react";
import { Skeleton, StatsSkeleton } from "@/components/dashboard/shared";
import { Floating } from "@/components/motion-ui";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Shared ambient backdrop for loading / error / 404 screens                  */
/* -------------------------------------------------------------------------- */

function AmbientScene() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="bg-grid-soft absolute inset-0 opacity-60" />
      <div className="absolute -left-24 top-0 size-80 rounded-full bg-lime-300/30 blur-3xl dark:bg-lime-500/10" />
      <div className="absolute -right-24 top-24 size-96 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-500/10" />
      <div className="absolute bottom-0 left-1/3 size-72 rounded-full bg-teal-300/20 blur-3xl dark:bg-teal-500/10" />
      <Floating
        y={12}
        rotate={6}
        duration={6}
        className="absolute left-[7%] top-[18%] hidden text-4xl opacity-80 drop-shadow-sm lg:block"
      >
        🥬
      </Floating>
      <Floating
        y={10}
        rotate={-5}
        duration={7}
        delay={0.6}
        className="absolute right-[8%] top-[22%] hidden text-4xl opacity-80 drop-shadow-sm lg:block"
      >
        🥑
      </Floating>
      <Floating
        y={9}
        rotate={5}
        duration={5.4}
        delay={1.1}
        className="absolute bottom-[14%] left-[12%] hidden text-3xl opacity-75 drop-shadow-sm md:block"
      >
        🍓
      </Floating>
      <Floating
        y={11}
        rotate={-6}
        duration={6.8}
        delay={0.3}
        className="absolute bottom-[16%] right-[11%] hidden text-3xl opacity-75 drop-shadow-sm md:block"
      >
        🥕
      </Floating>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Initial / route loading screens                                            */
/* -------------------------------------------------------------------------- */

export function LoadingScreen({
  label = "Loading fresh picks…",
  hint = "Stocking the shelves and warming up your market.",
}: {
  label?: string;
  hint?: string;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading GreenBasket"
      className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden px-4 py-16"
    >
      <AmbientScene />
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-md flex-col items-center text-center"
      >
        <div className="relative grid size-48 place-items-center">
          <span
            aria-hidden
            className="absolute inset-0 animate-orbit rounded-full border border-dashed border-emerald-300/70"
          >
            <span className="absolute -top-2.5 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border border-white/70 bg-card text-lg shadow-lg shadow-emerald-950/10">
              🥬
            </span>
          </span>
          <span
            aria-hidden
            className="absolute inset-5 animate-orbit-reverse rounded-full border border-emerald-200/70 dark:border-emerald-500/20"
          >
            <span className="absolute -bottom-2 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border border-white/70 bg-card text-base shadow-lg shadow-emerald-950/10">
              🍓
            </span>
          </span>
          <span
            aria-hidden
            className="absolute inset-11 animate-orbit rounded-full border border-dashed border-lime-300/80 [animation-duration:9s]"
          >
            <span className="absolute -top-2 left-1/2 grid size-8 -translate-x-1/2 place-items-center rounded-full border border-white/70 bg-card text-sm shadow-lg shadow-emerald-950/10">
              🥑
            </span>
          </span>
          <span className="relative grid size-20 place-items-center rounded-[1.75rem] bg-gradient-to-br from-emerald-500 via-green-500 to-lime-400 text-white shadow-2xl shadow-emerald-500/35">
            <Leaf className="size-9" strokeWidth={2.2} />
            <span className="absolute -right-1 -top-1 size-3.5 rounded-full bg-brand-lime ring-4 ring-background" />
          </span>
        </div>

        <p className="mt-8 text-[11px] font-extrabold uppercase tracking-[0.32em] text-primary">
          GreenBasket
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
          {label}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {hint}
        </p>

        <div
          aria-hidden
          className="relative mt-7 h-2 w-64 max-w-full overflow-hidden rounded-full border border-emerald-200/70 bg-card/80 shadow-inner backdrop-blur dark:border-emerald-500/20"
        >
          <div className="animate-loading-sheen absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-emerald-500 via-lime-400 to-emerald-500" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          Connecting to your local stores
        </div>
        <span className="sr-only">
          {label} {hint}
        </span>
      </motion.div>
    </section>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-3xl border border-border/60 bg-card p-3 shadow-sm">
      <div className="skeleton-shimmer aspect-[4/3] rounded-2xl" />
      <div className="px-1 pb-1 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="skeleton-shimmer h-5 w-28 rounded-full" />
          <div className="skeleton-shimmer h-5 w-16 rounded-full" />
        </div>
        <div className="skeleton-shimmer mt-3 h-4 w-4/5 rounded-full" />
        <div className="skeleton-shimmer mt-2 h-3 w-1/2 rounded-full opacity-70" />
        <div className="skeleton-shimmer mt-4 h-7 w-2/5 rounded-xl" />
        <div className="mt-4 flex gap-2">
          <div className="skeleton-shimmer h-10 flex-1 rounded-full" />
          <div className="skeleton-shimmer h-10 flex-1 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading products"
      className={cn(
        "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      <span className="sr-only">Loading products…</span>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ShopLoadingScreen() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading shop"
      className="relative isolate overflow-hidden py-8 sm:py-10"
    >
      <AmbientScene />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.5rem] border border-border/70 bg-card/80 p-6 shadow-sm backdrop-blur sm:p-8">
          <div className="skeleton-shimmer h-5 w-40 rounded-full" />
          <div className="skeleton-shimmer mt-4 h-10 w-72 max-w-full rounded-2xl" />
          <div className="skeleton-shimmer mt-3 h-4 w-96 max-w-full rounded-full opacity-80" />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="skeleton-shimmer h-12 flex-1 rounded-2xl" />
            <div className="skeleton-shimmer h-12 w-full rounded-2xl sm:w-48" />
          </div>
        </div>
        <div className="mt-5 flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="skeleton-shimmer h-9 w-24 shrink-0 rounded-full"
            />
          ))}
        </div>
        <div className="mt-8 flex items-end justify-between gap-4">
          <div>
            <div className="skeleton-shimmer h-3 w-24 rounded-full" />
            <div className="skeleton-shimmer mt-2.5 h-7 w-56 max-w-full rounded-xl" />
          </div>
          <div className="skeleton-shimmer hidden h-10 w-44 rounded-full sm:block" />
        </div>
        <ProductGridSkeleton className="mt-6" />
      </div>
      <span className="sr-only">
        Loading fresh products from local stores…
      </span>
    </div>
  );
}

export function ProductLoadingScreen() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading product details"
      className="relative isolate overflow-hidden py-8 sm:py-10 lg:py-12"
    >
      <AmbientScene />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-4 w-56 rounded-full" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <div className="rounded-[2.5rem] border border-border/70 bg-card p-4 shadow-sm">
            <div className="skeleton-shimmer aspect-[5/4] rounded-[2rem]" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="skeleton-shimmer h-14 rounded-2xl"
                />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="skeleton-shimmer h-6 w-40 rounded-full" />
            <div className="skeleton-shimmer h-11 w-4/5 rounded-2xl" />
            <div className="skeleton-shimmer h-4 w-full rounded-full opacity-70" />
            <div className="skeleton-shimmer h-16 w-full rounded-2xl" />
            <div className="skeleton-shimmer h-48 w-full rounded-[2rem]" />
            <div className="skeleton-shimmer h-28 w-full rounded-[2rem]" />
            <div className="skeleton-shimmer h-24 w-full rounded-[2rem]" />
          </div>
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        Loading product details…
      </span>
    </div>
  );
}

export function CartLoadingScreen() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your basket"
      className="relative isolate overflow-hidden py-8 sm:py-10"
    >
      <AmbientScene />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-4 w-44 rounded-full" />
        <div className="skeleton-shimmer mt-4 h-10 w-64 max-w-full rounded-2xl" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_1fr] lg:items-start">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-5 shadow-sm">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="skeleton-shimmer size-20 shrink-0 rounded-2xl" />
                <div className="flex-1 space-y-2.5">
                  <div className="skeleton-shimmer h-4 w-2/5 rounded-full" />
                  <div className="skeleton-shimmer h-3 w-3/5 rounded-full opacity-70" />
                  <div className="skeleton-shimmer h-8 w-28 rounded-full" />
                </div>
                <div className="skeleton-shimmer h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-80" />
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        Loading your basket…
      </span>
    </div>
  );
}

export function CheckoutLoadingScreen() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading checkout"
      className="relative isolate overflow-hidden py-8 sm:py-10"
    >
      <AmbientScene />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-4 w-40 rounded-full" />
        <div className="skeleton-shimmer mt-4 h-10 w-60 max-w-full rounded-2xl" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.85fr] lg:items-start">
          <div className="space-y-4 rounded-[2rem] border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <div className="skeleton-shimmer h-6 w-44 rounded-full" />
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-shimmer h-12 rounded-2xl" />
              ))}
            </div>
            <div className="skeleton-shimmer h-28 rounded-2xl" />
            <div className="skeleton-shimmer h-14 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-[26rem]" />
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        Loading checkout…
      </span>
    </div>
  );
}

export function DashboardLoadingScreen() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard"
      className="relative isolate overflow-hidden px-4 py-10 sm:px-6 lg:px-8"
    >
      <AmbientScene />
      <div className="relative mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-emerald-900/20 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 p-6 shadow-xl shadow-emerald-950/15 sm:p-8">
          <div className="skeleton-shimmer h-5 w-36 rounded-full opacity-40" />
          <div className="skeleton-shimmer mt-4 h-9 w-72 max-w-full rounded-2xl opacity-40" />
          <div className="skeleton-shimmer mt-3 h-4 w-96 max-w-full rounded-full opacity-30" />
          <div className="mt-6 flex gap-2.5">
            <div className="skeleton-shimmer h-10 w-28 rounded-full opacity-35" />
            <div className="skeleton-shimmer h-10 w-36 rounded-full opacity-35" />
          </div>
        </div>
        <div className="mt-6 flex gap-2 overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-2 shadow-sm backdrop-blur">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="skeleton-shimmer h-10 w-28 shrink-0 rounded-xl"
            />
          ))}
        </div>
        <div className="mt-6">
          <StatsSkeleton count={4} />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Custom 404 screen                                                         */
/* -------------------------------------------------------------------------- */

export function NotFoundScreen() {
  return (
    <section className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden px-4 py-16 sm:py-20">
      <AmbientScene />
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mx-auto w-full max-w-3xl text-center"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-card/80 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-primary shadow-sm backdrop-blur dark:border-emerald-500/20">
          <Compass className="size-3.5" />
          Error 404 · Missing aisle
        </span>

        <div className="relative mt-6 flex items-center justify-center">
          <Floating
            y={10}
            rotate={5}
            duration={5.6}
            className="absolute -left-2 top-4 hidden text-4xl drop-shadow-sm sm:block"
          >
            🥦
          </Floating>
          <Floating
            y={12}
            rotate={-5}
            duration={6.4}
            delay={0.4}
            className="absolute -right-2 top-0 hidden text-4xl drop-shadow-sm sm:block"
          >
            🍎
          </Floating>
          <Floating
            y={8}
            rotate={6}
            duration={5}
            delay={0.8}
            className="absolute bottom-1 right-6 hidden text-3xl drop-shadow-sm md:block"
          >
            🥕
          </Floating>
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-40 w-[min(90vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-lime-300/50 via-emerald-300/40 to-teal-300/40 blur-3xl dark:from-lime-500/15 dark:via-emerald-500/15 dark:to-teal-500/15"
          />
          <p
            aria-hidden
            className="select-none bg-gradient-to-br from-emerald-600 via-green-500 to-lime-400 bg-clip-text text-[clamp(6rem,20vw,12rem)] font-black leading-none tracking-tighter text-transparent drop-shadow-sm"
          >
            404
          </p>
        </div>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
          This aisle doesn&apos;t exist
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you&apos;re looking for may have been moved, sold out, or
          never stocked. Let&apos;s get you back to the fresh stuff.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary"
          >
            <House className="size-4" />
            Back to home
          </Link>
          <Link
            href="/shop"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-bold text-brand-deep shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-secondary"
          >
            <ShoppingBasket className="size-4 text-primary" />
            Browse the shop
            <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-transparent px-5 text-sm font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-brand-deep"
          >
            <LayoutDashboard className="size-4" />
            Dashboard
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-muted-foreground">
          <span>Popular picks:</span>
          {[
            { href: "/shop", label: "Fresh picks" },
            { href: "/#special-offers", label: "Special offers" },
            { href: "/cart", label: "Your basket" },
            { href: "/dashboard", label: "Your dashboard" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-border bg-card/70 px-3 py-1.5 transition-colors hover:border-primary/30 hover:text-brand-deep"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Friendly runtime error screen                                             */
/* -------------------------------------------------------------------------- */

export function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden px-4 py-16">
      <AmbientScene />
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mx-auto w-full max-w-xl"
      >
        <div className="relative overflow-hidden rounded-[2.5rem] border border-rose-200/70 bg-card/90 px-6 py-10 text-center shadow-2xl shadow-rose-950/[0.06] backdrop-blur sm:px-10 sm:py-12 dark:border-rose-500/20">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-rose-300/30 blur-3xl dark:bg-rose-500/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -right-16 size-56 rounded-full bg-amber-200/35 blur-3xl dark:bg-amber-500/10"
          />
          <div
            aria-hidden
            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-25"
          />

          <div className="relative">
            <span className="relative mx-auto grid size-24 place-items-center">
              <span
                aria-hidden
                className="absolute inset-0 animate-orbit rounded-[1.75rem] border border-dashed border-rose-300/70"
              >
                <span className="absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-rose-400" />
              </span>
              <span
                aria-hidden
                className="absolute -inset-2 animate-orbit-reverse rounded-full border border-rose-200/60 dark:border-rose-500/20"
              />
              <span className="relative grid size-16 animate-state-bob place-items-center rounded-[1.5rem] bg-gradient-to-br from-rose-500 via-rose-500 to-orange-400 text-white shadow-xl shadow-rose-500/25">
                <CircleAlert className="size-8" />
              </span>
            </span>

            <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-600">
              <span className="size-1.5 animate-pulse rounded-full bg-rose-500" />
              Unexpected error
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              Something slipped off the shelf
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              An unexpected error interrupted this page. Your basket is safe —
              try again, or head back home while we restock.
            </p>
            {error?.digest && (
              <p className="mx-auto mt-3 inline-flex items-center rounded-full border border-border/70 bg-background/70 px-3 py-1 font-mono text-[10px] font-semibold text-muted-foreground">
                Reference: {error.digest}
              </p>
            )}

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={reset}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary"
              >
                <RefreshCw className="size-4 transition-transform duration-500 group-hover:rotate-180" />
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-bold text-brand-deep shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-secondary"
              >
                <House className="size-4 text-primary" />
                Back to home
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-transparent px-5 text-sm font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-brand-deep"
              >
                <LayoutDashboard className="size-4" />
                Go to dashboard
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
