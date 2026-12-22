"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Leaf,
  RotateCcw,
  Search,
  ShoppingBasket,
  Sparkles,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { getProducts } from "@/lib/product-api";
import { categories, products, type Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const SAMPLE_PRODUCTS = products;

const sortLabels: Record<string, string> = {
  featured: "Featured picks",
  "price-low": "Price: low to high",
  "price-high": "Price: high to low",
  rating: "Top rated",
};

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

export default function ShopPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [catalog, setCatalog] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [source, setSource] = useState<"loading" | "live" | "sample">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    getProducts(controller.signal)
      .then((list) => {
        if (cancelled) return;
        setCatalog(list);
        setSource("live");
        setLoadError(null);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSource("sample");
        setLoadError(
          "We could not reach the live store catalogue, so sample products are shown for now.",
        );
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const categoryFilters = useMemo(
    () =>
      Array.from(
        new Set([
          "All",
          ...categories.map((category) => category.name),
          ...catalog.map((product) => product.category),
        ]),
      ),
    [catalog],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = catalog.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" || product.category === selectedCategory;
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
    return 0;
  });

  const hasFilters = selectedCategory !== "All" || normalizedQuery.length > 0;

  const resetFilters = () => {
    setSelectedCategory("All");
    setQuery("");
    setSort("featured");
  };

  return (
    <div className="pb-16 sm:pb-20 lg:pb-24">
      {/* Shop hero */}
      <section className="relative overflow-hidden border-b border-border/70">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-soft absolute inset-0 opacity-70" />
          <div className="absolute -left-20 top-0 size-72 rounded-full bg-lime-300/30 blur-3xl" />
          <div className="absolute -right-10 bottom-0 size-80 rounded-full bg-emerald-300/25 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <span className="text-border">/</span>
            <span className="text-brand-deep">Shop</span>
          </nav>

          <div className="mt-5 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" />
                Fresh stock added every morning
              </span>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-brand-deep sm:text-4xl lg:text-5xl">
                Everything fresh,
                <br />
                <span className="text-gradient">all in one basket.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Browse seasonal produce, artisan bakery goods, pantry staples
                and more — all sourced from local farms and makers you can
                trust.
              </p>
            </div>

            <div className="animate-fade-up rounded-3xl border border-border/70 bg-card/80 p-4 shadow-lg shadow-emerald-950/5 backdrop-blur [animation-delay:100ms]">
              <label
                htmlFor="shop-search"
                className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground"
              >
                Search the market
              </label>
              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                <input
                  id="shop-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try avocados, sourdough, honey..."
                  className="h-12 w-full rounded-2xl border border-border bg-background pl-11 pr-10 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                <Leaf className="size-3.5 text-primary" />
                Free delivery on orders over $40
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters + products */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-3 shadow-sm sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {categoryFilters.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition-all sm:text-sm",
                  selectedCategory === category
                    ? "bg-brand-deep text-white shadow-md shadow-emerald-950/15"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:flex-none">
              <label htmlFor="shop-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-10 w-full cursor-pointer appearance-none rounded-full border border-border bg-background pl-4 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 sm:w-48 sm:text-sm"
              >
                {Object.entries(sortLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:text-sm"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-muted-foreground">
            Showing{" "}
            <span className="font-extrabold text-brand-deep">
              {sorted.length}
            </span>{" "}
            {sorted.length === 1 ? "product" : "products"}
            {selectedCategory !== "All" && (
              <>
                {" "}
                in{" "}
                <span className="font-extrabold text-primary">
                  {selectedCategory}
                </span>
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {normalizedQuery.length > 0 && (
              <p className="text-xs font-medium text-muted-foreground">
                Search: &ldquo;{query.trim()}&rdquo;
              </p>
            )}
            {source === "live" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live store inventory
              </span>
            )}
            {source === "loading" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                Loading live inventory…
              </span>
            )}
            {source === "sample" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Sample catalogue
              </span>
            )}
          </div>
        </div>

        {loadError && (
          <p className="mt-2 text-xs font-medium text-muted-foreground">
            {loadError}
          </p>
        )}

        {sorted.length > 0 ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sorted.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : catalog.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-[2.5rem] border border-dashed border-border bg-card/70 px-6 py-16 text-center">
            <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-secondary to-accent text-4xl">
              🧺
            </span>
            <h2 className="mt-5 text-xl font-extrabold text-brand-deep">
              The shelves are being stocked
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              No products are listed right now. Check back soon — fresh picks
              are on their way from our stores.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center rounded-[2.5rem] border border-dashed border-border bg-card/70 px-6 py-16 text-center">
            <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-secondary to-accent text-4xl">
              🧺
            </span>
            <h2 className="mt-5 text-xl font-extrabold text-brand-deep">
              No matches in this aisle yet
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Try a different keyword or browse all categories to discover
              something fresh.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-5 text-sm font-bold text-white transition-colors hover:bg-primary"
            >
              <ShoppingBasket className="size-4" />
              Browse everything
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
