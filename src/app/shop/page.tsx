"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Leaf,
  ListFilter,
  PackageOpen,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Store,
  Truck,
  WifiOff,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/shared";
import { Floating } from "@/components/motion-ui";
import { ProductCard } from "@/components/product-card";
import { ProductGridSkeleton } from "@/components/system-states";
import { getProducts } from "@/lib/product-api";
import { categories, products, type Product } from "@/lib/products";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

const SAMPLE_PRODUCTS = products;
const EMPTY_PRODUCTS: Product[] = [];

const categoryLookup = new Map(
  categories.map((category) => [category.name, category]),
);

const DEFAULT_CATEGORY_META = {
  emoji: "🛒",
  tint: "from-emerald-100 via-lime-50 to-teal-100",
  description: "Fresh finds from our local stores.",
};

function getCategoryMeta(name: string) {
  const known = categoryLookup.get(name);
  if (known) return known;
  return { name, ...DEFAULT_CATEGORY_META };
}

const sortLabels: Record<string, string> = {
  featured: "Featured picks",
  "price-low": "Price: low to high",
  "price-high": "Price: high to low",
  rating: "Top rated",
  discount: "Biggest discount",
};

const PAGE_SIZE = 12;

type PageToken = number | "ellipsis";

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) tokens.push("ellipsis");
  for (let page = left; page <= right; page += 1) tokens.push(page);
  if (right < total - 1) tokens.push("ellipsis");
  tokens.push(total);

  return tokens;
}

function effectivePrice(product: Product) {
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

function discountRate(product: Product) {
  const payable = effectivePrice(product);
  if (product.price <= 0 || payable >= product.price) return 0;
  return 1 - payable / product.price;
}

export default function ShopPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const loadProducts = useCallback(
    (signal: AbortSignal) => getProducts(signal),
    [],
  );
  const { data, error, refetch } = useAsyncData(
    loadProducts,
    "We could not reach the live store catalogue.",
  );

  const source: "loading" | "live" | "sample" = error
    ? "sample"
    : data
      ? "live"
      : "loading";
  const catalog =
    source === "sample" ? SAMPLE_PRODUCTS : (data ?? EMPTY_PRODUCTS);
  const showPlaceholders = source === "loading";

  /* --------------------------- Category filters --------------------------- */

  const categoryFilters = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of catalog) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }

    const knownNames = categories
      .map((category) => category.name)
      .filter((name) => counts.has(name));
    const extraNames = Array.from(counts.keys()).filter(
      (name) => !categoryLookup.has(name),
    );

    return [
      {
        name: "All",
        emoji: "🧺",
        tint: "from-emerald-100 via-lime-50 to-teal-100",
        description: "The whole market in one basket",
        count: catalog.length,
      },
      ...[...knownNames, ...extraNames].map((name) => ({
        ...getCategoryMeta(name),
        count: counts.get(name) ?? 0,
      })),
    ];
  }, [catalog]);

  const activeCategory = categoryFilters.some(
    (filter) => filter.name === selectedCategory,
  )
    ? selectedCategory
    : "All";

  /* ------------------------------- Filtering ------------------------------ */

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = catalog.filter((product) => {
    const matchesCategory =
      activeCategory === "All" || product.category === activeCategory;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.description.toLowerCase().includes(normalizedQuery) ||
      (product.storeName ?? "").toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "price-low") return effectivePrice(a) - effectivePrice(b);
    if (sort === "price-high") return effectivePrice(b) - effectivePrice(a);
    if (sort === "rating") return b.rating - a.rating;
    if (sort === "discount") return discountRate(b) - discountRate(a);
    return 0;
  });

  const hasFilters =
    activeCategory !== "All" ||
    normalizedQuery.length > 0 ||
    sort !== "featured";

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paginated = sorted.slice(pageStart, pageStart + PAGE_SIZE);
  const rangeStart = sorted.length === 0 ? 0 : pageStart + 1;
  const rangeEnd = Math.min(pageStart + PAGE_SIZE, sorted.length);

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setPage(clamped);
    const node = resultsRef.current;
    if (node) {
      const top = node.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };

  const resetFilters = () => {
    setSelectedCategory("All");
    setQuery("");
    setSort("featured");
    setPage(1);
  };

  /* ------------------------------ Hero stats ------------------------------ */

  const stats = useMemo(() => {
    const stores = new Set<string>();
    let deals = 0;
    for (const product of catalog) {
      const storeKey =
        product.storeId ?? product.storeName ?? "GreenBasket";
      stores.add(storeKey);
      if (discountRate(product) > 0) deals += 1;
    }
    return { products: catalog.length, stores: stores.size, deals };
  }, [catalog]);

  const pulseStats = [
    {
      icon: ShoppingBasket,
      label: "Fresh picks",
      value: stats.products,
      tone: "bg-lime-300/15 text-lime-200",
    },
    {
      icon: Store,
      label: "Local stores",
      value: stats.stores,
      tone: "bg-amber-300/15 text-amber-200",
    },
    {
      icon: BadgePercent,
      label: "Deals today",
      value: stats.deals,
      tone: "bg-rose-300/15 text-rose-200",
    },
  ];

  return (
    <div className="relative pb-16 sm:pb-20 lg:pb-24">
      {/* ================================ Hero ================================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#05251b] via-[#0b3a29] to-[#10543a] text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="bg-dot-pattern absolute inset-0 opacity-50" />
          <div className="absolute -left-24 -top-28 size-96 rounded-full bg-lime-400/20 blur-3xl" />
          <div className="absolute -bottom-36 right-1/4 size-[28rem] rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute right-[-8rem] top-[-6rem] size-80 rounded-full bg-emerald-300/15 blur-3xl" />
          <div className="absolute left-1/2 top-8 hidden -translate-x-1/2 xl:block">
            <Floating y={12} rotate={6} duration={5.5}>
              <div className="rotate-6 rounded-2xl border border-white/10 bg-white/10 p-3 text-3xl shadow-2xl backdrop-blur-md">
                🥬
              </div>
            </Floating>
          </div>
          <div className="absolute bottom-24 left-[44%] hidden lg:block">
            <Floating y={10} rotate={-8} duration={6.2} delay={0.4}>
              <div className="-rotate-12 rounded-2xl border border-white/10 bg-white/10 p-3 text-3xl shadow-2xl backdrop-blur-md">
                🍓
              </div>
            </Floating>
          </div>
          <div className="absolute right-[42%] top-28 hidden 2xl:block">
            <Floating y={9} rotate={9} duration={5.8} delay={0.8}>
              <div className="rotate-12 rounded-2xl border border-white/10 bg-white/10 p-2.5 text-2xl shadow-2xl backdrop-blur-md">
                🥑
              </div>
            </Floating>
          </div>
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-8 sm:px-6 sm:pb-36 sm:pt-10 lg:px-8 lg:pb-40 lg:pt-12">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-semibold text-white/60"
          >
            <Link href="/" className="transition-colors hover:text-lime-200">
              Home
            </Link>
            <span className="text-white/25">/</span>
            <span className="text-white">Shop</span>
          </nav>

          <div className="mt-7 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 26, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime-200 backdrop-blur">
                <Sparkles className="size-3.5" />
                The GreenBasket Market
              </span>

              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.65rem]">
                Fresh groceries,
                <br />
                <span className="text-lime-200">stocked live today.</span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                Every product on this page comes straight from local store
                shelves — real stock, real prices and real discounts. Filter by
                aisle, search for a craving and open full details in one tap.
              </p>

              <div className="mt-7 flex flex-wrap gap-2 text-[11px] font-semibold text-white/80">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur">
                  <ShieldCheck className="size-3.5 text-lime-300" />
                  Verified local stores
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur">
                  <Truck className="size-3.5 text-lime-300" />
                  60-minute delivery
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur">
                  <Leaf className="size-3.5 text-lime-300" />
                  Picked fresh daily
                </span>
              </div>
            </motion.div>

            {/* Market pulse board */}
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.7,
                delay: 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/10 p-5 shadow-2xl shadow-emerald-950/25 backdrop-blur-xl sm:p-6"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-lime-300/20 blur-3xl"
              />
              <div
                aria-hidden
                className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
              />

              <div className="relative flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-lime-200">
                  <span className="relative flex size-2">
                    {source === "live" && (
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-300 opacity-70" />
                    )}
                    <span
                      className={cn(
                        "relative inline-flex size-2 rounded-full",
                        source === "live"
                          ? "bg-lime-300"
                          : source === "loading"
                            ? "animate-pulse bg-amber-300"
                            : "bg-amber-300",
                      )}
                    />
                  </span>
                  Market pulse
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/80 backdrop-blur">
                  {source === "live"
                    ? "Live inventory"
                    : source === "loading"
                      ? "Syncing…"
                      : "Sample preview"}
                </span>
              </div>

              <div className="relative mt-5 grid grid-cols-3 gap-2.5">
                {pulseStats.map(({ icon: Icon, label, value, tone }, index) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 18, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 22,
                      delay: 0.22 + index * 0.08,
                    }}
                    className="rounded-2xl border border-white/10 bg-emerald-950/25 p-3 backdrop-blur-sm sm:p-3.5"
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-xl",
                        tone,
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.p
                        key={showPlaceholders ? "loading" : value}
                        initial={{ opacity: 0, y: 8, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 22,
                        }}
                        className="mt-3 text-2xl font-extrabold leading-none tracking-tight tabular-nums sm:text-[1.7rem]"
                      >
                        {showPlaceholders ? "—" : value}
                      </motion.p>
                    </AnimatePresence>
                    <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white/55">
                      {label}
                    </p>
                  </motion.div>
                ))}
              </div>

              <p className="relative mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-white/70">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-lime-300" />
                {source === "live"
                  ? `Live stock, prices and discounts straight from ${stats.stores} local ${
                      stats.stores === 1 ? "store" : "stores"
                    }.`
                  : source === "loading"
                    ? "Syncing the latest shelves from our local stores…"
                    : "Showing a sample shelf while the live catalogue is unavailable."}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============================ Filter + results ======================== */}
      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Floating filter deck */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 -mt-20 rounded-[2rem] border border-border/70 bg-card/95 p-4 shadow-xl shadow-emerald-950/10 backdrop-blur-xl sm:p-5 lg:-mt-24"
        >
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                <ListFilter className="size-3.5 text-primary" />
                Browse by aisle
              </div>

              <div
                role="group"
                aria-label="Filter products by category"
                className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1.5"
              >
                {categoryFilters.map((filter) => {
                  const isActive = activeCategory === filter.name;
                  return (
                    <motion.button
                      key={filter.name}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(filter.name);
                        setPage(1);
                      }}
                      aria-pressed={isActive}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 420, damping: 24 }}
                      className={cn(
                        "flex shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors duration-200",
                        isActive
                          ? "border-brand-deep bg-brand-deep text-white shadow-lg shadow-emerald-950/20"
                          : "border-border/70 bg-background/70 text-brand-deep hover:border-primary/35 hover:bg-secondary/60 hover:shadow-sm",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-lg shadow-sm",
                          filter.tint,
                        )}
                      >
                        {filter.emoji}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-40 truncate text-xs font-extrabold sm:max-w-none">
                          {filter.name}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block text-[10px] font-semibold",
                            isActive
                              ? "text-white/65"
                              : "text-muted-foreground",
                          )}
                        >
                          {showPlaceholders
                            ? "Syncing…"
                            : `${filter.count} ${
                                filter.count === 1 ? "product" : "products"
                              }`}
                        </span>
                      </span>
                      {isActive && (
                        <motion.span
                          initial={{ scale: 0, rotate: -70 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 16,
                          }}
                          className="ml-1 grid size-5 shrink-0 place-items-center rounded-full bg-white/15"
                        >
                          <Check className="size-3" />
                        </motion.span>
                      )}
                    </motion.button>
                  );
                })}

                {showPlaceholders &&
                  [0, 1, 2].map((item) => (
                    <span
                      key={item}
                      className="h-[58px] w-36 shrink-0 animate-pulse rounded-2xl bg-muted"
                    />
                  ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center xl:flex-col xl:items-stretch 2xl:flex-row 2xl:items-center">
              <div className="relative min-w-0 sm:w-64">
                <label htmlFor="shop-search" className="sr-only">
                  Search products
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="shop-search"
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search products or stores..."
                  className="h-11 w-full rounded-full border border-border bg-background pl-10 pr-9 text-xs font-medium outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <div className="relative flex-1 sm:flex-none">
                  <label htmlFor="shop-sort" className="sr-only">
                    Sort products
                  </label>
                  <select
                    id="shop-sort"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value);
                      setPage(1);
                    }}
                    className="h-11 w-full cursor-pointer appearance-none rounded-full border border-border bg-background pl-4 pr-9 text-xs font-bold text-brand-deep outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 sm:w-52"
                  >
                    {Object.entries(sortLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Results heading */}
        <div ref={resultsRef} className="mt-8 flex flex-wrap items-end justify-between gap-3 scroll-mt-28">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
              <Leaf className="size-3.5" />
              Fresh on the shelves
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              {activeCategory === "All" ? "All fresh picks" : activeCategory}
              <span className="ml-2 align-middle text-base font-bold text-muted-foreground">
                ({showPlaceholders ? "…" : sorted.length})
              </span>
            </h2>
            {!showPlaceholders && sorted.length > 0 && (
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                Showing{" "}
                <span className="font-semibold text-brand-deep">
                  {rangeStart}-{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-brand-deep">
                  {sorted.length}
                </span>{" "}
                products
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {normalizedQuery.length > 0 && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <Search className="size-3" />
                <span className="truncate">
                  Search: &ldquo;{query.trim()}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
                  aria-label="Clear search filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {source === "live" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                </span>
                Live store inventory
              </span>
            )}
            {source === "loading" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-700">
                <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                Loading live inventory…
              </span>
            )}
            {source === "sample" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-700">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Sample catalogue
              </span>
            )}
          </div>
        </div>

        {source === "sample" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            <p className="flex items-start gap-2">
              <WifiOff className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>
                We could not reach the live store catalogue, so sample products
                are shown for now.
              </span>
            </p>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-amber-900 px-4 text-[11px] font-bold text-white transition-colors hover:bg-amber-800"
            >
              <RefreshCw className="size-3.5" />
              Try live again
            </button>
          </div>
        )}

        {/* Products / states */}
        {showPlaceholders ? (
          <ProductGridSkeleton />
        ) : sorted.length > 0 ? (
          <>
            <motion.div
              layout
              className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {paginated.map((product, index) => (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 26, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.9,
                      transition: { duration: 0.18, ease: "easeIn" },
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 280,
                      damping: 27,
                      delay: Math.min(index, 8) * 0.04,
                    }}
                    className="h-full"
                  >
                    <ProductCard product={product} className="h-full" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            {totalPages > 1 && (
              <nav
                aria-label="Product pagination"
                className="mt-10 flex flex-col items-center gap-4"
              >
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-border/70 bg-card/90 p-1.5 shadow-lg shadow-emerald-950/5 backdrop-blur">
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Go to previous page"
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-all duration-200",
                      currentPage === 1
                        ? "cursor-not-allowed text-muted-foreground/40"
                        : "text-brand-deep hover:bg-secondary hover:text-primary",
                    )}
                  >
                    <ChevronLeft className="size-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {buildPageTokens(currentPage, totalPages).map((token, index) =>
                      token === "ellipsis" ? (
                        <span
                          key={`ellipsis-${index}`}
                          aria-hidden
                          className="grid h-10 w-8 place-items-center text-sm font-bold text-muted-foreground/60"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => goToPage(token)}
                          aria-label={`Go to page ${token}`}
                          aria-current={token === currentPage ? "page" : undefined}
                          className={cn(
                            "relative grid h-10 min-w-10 place-items-center rounded-full px-2 text-xs font-bold transition-all duration-200",
                            token === currentPage
                              ? "text-white"
                              : "text-muted-foreground hover:bg-secondary hover:text-brand-deep",
                          )}
                        >
                          {token === currentPage && (
                            <motion.span
                              layoutId="shop-pagination-active"
                              className="absolute inset-0 rounded-full bg-brand-deep shadow-md shadow-emerald-950/20"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 30,
                              }}
                            />
                          )}
                          <span className="relative">{token}</span>
                        </button>
                      ),
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Go to next page"
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-all duration-200",
                      currentPage === totalPages
                        ? "cursor-not-allowed text-muted-foreground/40"
                        : "text-brand-deep hover:bg-secondary hover:text-primary",
                    )}
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                <p className="text-[11px] font-medium text-muted-foreground">
                  Page{" "}
                  <span className="font-semibold text-brand-deep">{currentPage}</span>{" "}
                  of{" "}
                  <span className="font-semibold text-brand-deep">{totalPages}</span>
                </p>
              </nav>
            )}
          </>
        ) : catalog.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={PackageOpen}
            eyebrow="Empty shelves"
            title="The shelves are being stocked"
            description="No products are listed right now. Check back soon — fresh picks are on their way from our stores."
            action={
              <button
                type="button"
                onClick={refetch}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
              >
                <RefreshCw className="size-3.5" />
                Refresh inventory
              </button>
            }
          />
        ) : (
          <EmptyState
            className="mt-6"
            icon={SearchX}
            eyebrow="No matches"
            title="No matches in this aisle yet"
            description="Try a different keyword or browse all categories to discover something fresh."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
              >
                <ShoppingBasket className="size-4" />
                Browse everything
                <ArrowRight className="size-3.5" />
              </button>
            }
          />
        )}
      </section>
    </div>
  );
}


