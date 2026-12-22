"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  CircleAlert,
  Flame,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Zap,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { formatPrice } from "@/lib/format";
import { getProducts, type ApiProduct } from "@/lib/product-api";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

const EMPTY_PRODUCTS: ApiProduct[] = [];
const LOW_STOCK_LIMIT = 5;

type DiscountInfo = {
  active: boolean;
  originalPrice: number;
  offerPrice: number;
  percent: number;
  savings: number;
};

function effectivePrice(product: ApiProduct) {
  if (product.effectivePrice !== undefined) return product.effectivePrice;
  if (
    product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price
  ) {
    return product.discountedPrice;
  }
  return product.price;
}

function getDiscountInfo(product: ApiProduct): DiscountInfo {
  const originalPrice = product.price;
  const offerPrice = effectivePrice(product);
  const active = offerPrice < originalPrice && originalPrice > 0;
  const savings = active
    ? Math.round((originalPrice - offerPrice) * 100) / 100
    : 0;
  return {
    active,
    originalPrice,
    offerPrice,
    percent: active
      ? Math.round((1 - offerPrice / originalPrice) * 100)
      : 0,
    savings,
  };
}

/* -------------------------------------------------------------------------- */
/*  Data loader for both home-page product sections                           */
/* -------------------------------------------------------------------------- */

export function HomeProductSections() {
  const loadProducts = useCallback(
    (signal: AbortSignal) => getProducts(signal),
    [],
  );
  const { data, error, loading, refetch } = useAsyncData(
    loadProducts,
    "We could not load products from the live store right now.",
  );

  const products = data ?? EMPTY_PRODUCTS;
  const featured = products.slice(0, 8);
  const showSkeleton = loading && !data;
  const errorMessage = !loading && !data ? error : null;

  const offers = useMemo(
    () =>
      products
        .filter((product) => getDiscountInfo(product).active)
        .sort(
          (a, b) =>
            getDiscountInfo(b).percent - getDiscountInfo(a).percent,
        ),
    [products],
  );

  const topDiscount = offers.reduce(
    (highest, product) =>
      Math.max(highest, getDiscountInfo(product).percent),
    0,
  );

  return (
    <>
      <FeaturedProductsSection
        products={featured}
        showSkeleton={showSkeleton}
        errorMessage={errorMessage}
        onRetry={refetch}
      />
      <SpecialOffersSection
        offers={offers}
        topDiscount={topDiscount}
        showSkeleton={showSkeleton}
        errorMessage={errorMessage}
        onRetry={refetch}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Featured products                                                         */
/* -------------------------------------------------------------------------- */

function FeaturedProductsSection({
  products,
  showSkeleton,
  errorMessage,
  onRetry,
}: {
  products: ApiProduct[];
  showSkeleton: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}) {
  return (
    <section
      id="featured"
      className="relative overflow-hidden border-y border-border/70 bg-gradient-to-b from-secondary/50 via-background to-background py-16 sm:py-20 lg:py-24"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-lime-300/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 bottom-10 size-72 rounded-full bg-emerald-300/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">
              <Sparkles className="size-3.5" />
              Featured products
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Today&apos;s freshest picks
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Live from our local store shelves — real stock, real prices and
              real discounts, ready for your basket.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!showSkeleton && !errorMessage && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                </span>
                Live store inventory
              </span>
            )}
            <Link
              href="/shop"
              className="group inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-bold text-brand-deep transition-all hover:border-primary/30 hover:bg-secondary"
            >
              View all products
              <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>

        {showSkeleton ? (
          <FeaturedProductsSkeleton />
        ) : errorMessage ? (
          <SectionError
            title="Could not load fresh picks"
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : products.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <Reveal
                key={product.id}
                delay={(index % 4) * 0.06}
                className="h-full"
              >
                <ProductCard product={product} className="h-full" />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-10 flex flex-col items-center justify-center rounded-[2.5rem] border border-dashed border-border bg-card/70 px-6 py-14 text-center">
            <span className="grid size-18 place-items-center rounded-3xl bg-gradient-to-br from-lime-100 to-emerald-100 text-4xl">
              🧺
            </span>
            <h3 className="mt-4 text-xl font-extrabold text-brand-deep">
              Fresh picks are on their way
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              No products are listed right now. Local stores are stocking the
              shelves — check back soon.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
            >
              <ShoppingBag className="size-4" />
              Visit the shop
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Special offers                                                            */
/* -------------------------------------------------------------------------- */

function SpecialOffersSection({
  offers,
  topDiscount,
  showSkeleton,
  errorMessage,
  onRetry,
}: {
  offers: ApiProduct[];
  topDiscount: number;
  showSkeleton: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}) {
  return (
    <section
      id="special-offers"
      className="relative overflow-hidden bg-gradient-to-br from-[#06281d] via-[#0b3a29] to-[#134e35] py-16 text-white sm:py-20 lg:py-24"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="bg-dot-pattern absolute inset-0 opacity-40" />
        <div className="absolute -left-24 top-0 size-96 rounded-full bg-rose-400/15 blur-3xl" />
        <div className="absolute -bottom-28 right-1/4 size-[26rem] rounded-full bg-amber-300/15 blur-3xl" />
        <div className="absolute -right-20 top-1/3 size-80 rounded-full bg-lime-300/15 blur-3xl" />
        <div className="animate-float-slow absolute right-[8%] top-10 hidden rotate-12 rounded-2xl border border-white/10 bg-white/10 p-3 text-3xl shadow-2xl backdrop-blur-md lg:block">
          🏷️
        </div>
        <div className="animate-float-slower absolute bottom-10 right-[16%] hidden -rotate-6 rounded-2xl border border-white/10 bg-white/10 p-3 text-3xl shadow-2xl backdrop-blur-md xl:block">
          🥑
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-300/25 bg-rose-400/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-rose-100 backdrop-blur">
              <BadgePercent className="size-3.5 text-rose-200" />
              Special offers
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.65rem] lg:leading-tight">
              Deals picked at{" "}
              <span className="text-lime-200">peak savings.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
              Real markdowns on fresh groceries from local stores — while stock
              lasts. Grab them before the shelf is empty.
            </p>
          </div>

          {!showSkeleton && !errorMessage && offers.length > 0 && (
            <div className="flex items-center gap-3 self-start rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-lg shadow-emerald-950/20 backdrop-blur lg:self-auto">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-400/20 text-rose-200">
                <Flame className="size-5" />
              </span>
              <div>
                <p className="text-lg font-extrabold leading-none">
                  {offers.length} active{" "}
                  {offers.length === 1 ? "offer" : "offers"}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-white/60">
                  Up to {topDiscount}% off today
                </p>
              </div>
            </div>
          )}
        </Reveal>

        {showSkeleton ? (
          <OffersSkeleton />
        ) : errorMessage ? (
          <OffersError message={errorMessage} onRetry={onRetry} />
        ) : offers.length > 0 ? (
          <div className="mt-10 space-y-5">
            {offers.map((product, index) => (
              <Reveal key={product.id} delay={index * 0.06}>
                <SpecialOfferCard product={product} />
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal className="mt-10">
            <div className="flex flex-col items-center rounded-[2rem] border border-dashed border-white/20 bg-white/5 px-6 py-14 text-center backdrop-blur">
              <span className="grid size-18 place-items-center rounded-3xl border border-white/10 bg-white/10 text-4xl">
                🏷️
              </span>
              <h3 className="mt-4 text-xl font-extrabold">
                No active offers right now
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/65">
                Fresh deals drop every morning. In the meantime, everything in
                the shop is ready for your basket.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-brand-deep transition-transform hover:-translate-y-0.5"
              >
                Browse the shop
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

function SpecialOfferCard({ product }: { product: ApiProduct }) {
  const { originalPrice, offerPrice, percent, savings } =
    getDiscountInfo(product);

  const stockKnown = product.stock !== undefined;
  const stock = Math.max(0, Math.floor(product.stock ?? 0));
  const outOfStock = stockKnown && stock <= 0;
  const lowStock = stockKnown && stock > 0 && stock <= LOW_STOCK_LIMIT;

  const availability = outOfStock
    ? {
        label: "Out of stock",
        chip: "bg-rose-500/10 text-rose-600",
        dot: "bg-rose-500",
      }
    : lowStock
      ? {
          label: `Only ${stock} left`,
          chip: "bg-amber-500/10 text-amber-700",
          dot: "bg-amber-500",
        }
      : {
          label: "In stock",
          chip: "bg-emerald-500/10 text-emerald-700",
          dot: "bg-emerald-500",
        };

  return (
    <article className="overflow-hidden rounded-[2rem] border border-white/15 bg-card p-3 text-foreground shadow-2xl shadow-emerald-950/30 sm:p-4">
      <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr] lg:items-stretch">
        <OfferImage product={product} percent={percent} />

        <div className="flex flex-col justify-between gap-5 px-1 pb-2 pt-1 sm:px-3 sm:pb-3 lg:py-4 lg:pr-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-brand-deep">
                <span className="text-xs leading-none">{product.emoji}</span>
                {product.category}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold",
                  availability.chip,
                )}
              >
                <span
                  className={cn("size-1.5 rounded-full", availability.dot)}
                />
                {availability.label}
              </span>
              {product.storeName && (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-border/70 bg-background px-2.5 py-1 text-[10px] font-bold text-muted-foreground">
                  <Store className="size-3 shrink-0 text-primary" />
                  <span className="truncate">{product.storeName}</span>
                </span>
              )}
            </div>

            <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-[1.75rem] sm:leading-tight">
              {product.name}
            </h3>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {product.description ||
                "A fresh pick from a local GreenBasket store, now at a special price."}
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-white to-amber-50 p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-500">
                  Special offer price
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
                    {formatPrice(offerPrice)}
                  </span>
                  <span className="text-base font-semibold text-muted-foreground line-through">
                    {formatPrice(originalPrice)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                  per {product.unit}
                </p>
              </div>

              <div className="rounded-2xl bg-rose-500 px-3.5 py-2 text-center text-white shadow-lg shadow-rose-500/20">
                <p className="text-lg font-extrabold leading-none">
                  {percent}% off
                </p>
                <p className="mt-1 text-[10px] font-bold text-white/80">
                  You save {formatPrice(savings)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-rose-200 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] font-semibold text-muted-foreground">
                <Tag className="size-3.5 text-rose-500" />
                Original{" "}
                <span className="font-bold text-brand-deep">
                  {formatPrice(originalPrice)}
                </span>
                <span className="text-border">·</span>
                Discounted{" "}
                <span className="font-bold text-rose-600">
                  {formatPrice(offerPrice)}
                </span>
                <span className="text-border">·</span>
                Save {formatPrice(savings)} ({percent}%)
              </p>

              <Link
                href={`/product/${product.id}`}
                className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary"
              >
                Shop Now
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function OfferImage({
  product,
  percent,
}: {
  product: ApiProduct;
  percent: number;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(product.image) && !failed;

  return (
    <div
      className={cn(
        "relative flex min-h-64 items-center justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-br sm:min-h-72 lg:min-h-full lg:rounded-[1.6rem]",
        product.tint,
      )}
    >
      <div
        aria-hidden
        className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 -top-10 size-40 rounded-full bg-white/45 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-14 -right-10 size-48 rounded-full bg-white/35 blur-3xl"
      />

      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image ?? undefined}
          alt={product.name}
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out hover:scale-105"
        />
      ) : (
        <span className="relative text-8xl drop-shadow-md transition-transform duration-500 hover:-rotate-3 hover:scale-105 sm:text-9xl">
          {product.emoji}
        </span>
      )}

      <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg shadow-rose-500/30">
        <BadgePercent className="size-3.5" />
        {percent}% OFF
      </span>

      <span className="absolute bottom-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-brand-deep shadow-sm backdrop-blur">
        <Zap className="size-3.5 text-rose-500" />
        Limited-time deal
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Loading, error and small reusable states                                  */
/* -------------------------------------------------------------------------- */

function FeaturedProductsSkeleton() {
  return (
    <div
      aria-label="Loading featured products"
      className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-3xl border border-border/60 bg-card p-3"
        >
          <div className="aspect-[4/3] rounded-2xl bg-muted" />
          <div className="px-1 pb-1 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-28 rounded-full bg-muted" />
              <div className="h-5 w-16 rounded-full bg-muted" />
            </div>
            <div className="mt-3 h-4 w-4/5 rounded-full bg-muted" />
            <div className="mt-2 h-3 w-1/2 rounded-full bg-muted" />
            <div className="mt-4 h-7 w-2/5 rounded-full bg-muted" />
            <div className="mt-4 flex gap-2">
              <div className="h-10 flex-1 rounded-full bg-muted" />
              <div className="h-10 flex-1 rounded-full bg-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function OffersSkeleton() {
  return (
    <div
      aria-label="Loading special offers"
      className="mt-10 animate-pulse overflow-hidden rounded-[2rem] border border-white/15 bg-white/90 p-3 sm:p-4"
    >
      <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr]">
        <div className="min-h-64 rounded-[1.75rem] bg-muted sm:min-h-72" />
        <div className="space-y-3 px-2 py-3">
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-muted" />
            <div className="h-6 w-20 rounded-full bg-muted" />
            <div className="h-6 w-32 rounded-full bg-muted" />
          </div>
          <div className="h-8 w-2/3 rounded-2xl bg-muted" />
          <div className="h-4 w-full rounded-full bg-muted" />
          <div className="h-4 w-4/5 rounded-full bg-muted" />
          <div className="h-28 rounded-[1.5rem] bg-muted" />
        </div>
      </div>
    </div>
  );
}

function SectionError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-10 flex flex-col items-center rounded-[2.5rem] border border-rose-200/70 bg-rose-50/60 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
        <CircleAlert className="size-6" />
      </span>
      <h3 className="mt-4 text-xl font-extrabold text-brand-deep">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
      >
        <RefreshCw className="size-3.5" />
        Try again
      </button>
    </div>
  );
}

function OffersError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-white/15 bg-white/5 px-6 py-12 text-center backdrop-blur">
      <span className="grid size-14 place-items-center rounded-2xl bg-rose-400/15 text-rose-200">
        <CircleAlert className="size-6" />
      </span>
      <h3 className="mt-4 text-xl font-extrabold">
        Special offers are taking a short break
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">
        {message}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-brand-deep transition-transform hover:-translate-y-0.5"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </button>
        <Link
          href="/shop"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-white/20 px-5 text-xs font-bold text-white transition-colors hover:bg-white/10"
        >
          Browse the shop
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
