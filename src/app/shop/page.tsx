"use client";

/* eslint-disable @next/next/no-img-element -- Marketplace photography is
   streamed directly from the image CDN to keep the hero crisp and fast. */

import { useEffect, useMemo, useRef, useState } from "react";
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
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  WifiOff,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/shared";
import { Floating } from "@/components/motion-ui";
import { ProductCard } from "@/components/product-card";
import { ProductGridSkeleton } from "@/components/system-states";
import { getErrorMessage } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";
import {
  searchProducts,
  type ProductSearchFacets,
  type ProductSearchResponse,
} from "@/lib/product-api";
import { categories, products, type Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const SAMPLE_PRODUCTS = products;
const EMPTY_PRODUCTS: Product[] = [];

/** Builds a sized, auto-formatted Unsplash URL for a given photo id. */
function unsplashPhoto(id: string, width: number) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

const categoryLookup = new Map(
  categories.map((category) => [category.name, category]),
);

const DEFAULT_CATEGORY_META = {
  emoji: "🛒",
  tint: "from-emerald-100 via-lime-50 to-teal-100",
  description: "Fresh finds from our local stores.",
  tagline: "Local picks",
  image: unsplashPhoto("1542838132-92c53300491e", 700),
};

const ALL_CATEGORY_IMAGE = unsplashPhoto("1488459716781-31db52582fe9", 700);

function getCategoryMeta(name: string) {
  const known = categoryLookup.get(name);
  if (known) return known;
  return { name, ...DEFAULT_CATEGORY_META };
}

const sortLabels: Record<string, string> = {
  featured: "Featured picks",
  newest: "Newest arrivals",
  "price-low": "Price: low to high",
  "price-high": "Price: high to low",
  rating: "Top rated",
  discount: "Biggest discount",
  "name-asc": "Name: A to Z",
};

const DEFAULT_PAGE_SIZE = 6;
const PAGE_SIZE_OPTIONS = [6, 12, 24];

type PageToken = number | "ellipsis";

type ShopResult = {
  products: Product[];
  pagination: ProductSearchResponse["pagination"];
  facets: ProductSearchFacets;
};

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

function parsePriceInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function buildSampleFacets(): ProductSearchFacets {
  const categoryCounts = new Map<string, number>();
  const storeCounts = new Map<string, number>();
  let deals = 0;
  let min = Infinity;
  let max = -Infinity;

  for (const product of SAMPLE_PRODUCTS) {
    categoryCounts.set(
      product.category,
      (categoryCounts.get(product.category) ?? 0) + 1,
    );

    const storeKey = product.storeName ?? product.storeId ?? "GreenBasket";
    storeCounts.set(storeKey, (storeCounts.get(storeKey) ?? 0) + 1);

    if (discountRate(product) > 0) deals += 1;
    const price = effectivePrice(product);
    min = Math.min(min, price);
    max = Math.max(max, price);
  }

  return {
    categories: Array.from(categoryCounts, ([name, count]) => ({
      name,
      count,
    })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    stores: Array.from(storeCounts, ([name, count]) => ({
      name,
      count,
    })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priceRange: {
      min: Number.isFinite(min) ? min : 0,
      max: Number.isFinite(max) ? max : 0,
    },
    summary: {
      totalProducts: SAMPLE_PRODUCTS.length,
      totalStores: storeCounts.size,
      deals,
    },
  };
}

type SampleFilterParams = {
  search: string;
  category: string;
  storeId?: string;
  sort: string;
  minPrice?: number;
  maxPrice?: number;
  minRating: number;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  page: number;
  pageSize: number;
};

function buildSampleResult(
  params: SampleFilterParams,
  facets: ProductSearchFacets,
) {
  const tokens = params.search
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);

  const filtered = SAMPLE_PRODUCTS.filter((product) => {
    if (
      params.category !== "All" &&
      product.category.toLowerCase() !== params.category.toLowerCase()
    ) {
      return false;
    }

    if (
      params.storeId &&
      product.storeId !== params.storeId &&
      product.storeName !== params.storeId
    ) {
      return false;
    }

    if (tokens.length > 0) {
      const haystack = [
        product.name,
        product.category,
        product.description,
        product.storeName ?? "",
        product.badge ?? "",
        product.slug ?? "",
        product.unit,
      ]
        .join(" ")
        .toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }

    const price = effectivePrice(product);
    if (params.minPrice !== undefined && price < params.minPrice) return false;
    if (params.maxPrice !== undefined && price > params.maxPrice) return false;
    if (params.minRating > 0 && product.rating < params.minRating) {
      return false;
    }
    if (
      params.inStockOnly &&
      product.stock !== undefined &&
      product.stock <= 0
    ) {
      return false;
    }
    if (params.onSaleOnly && discountRate(product) <= 0) return false;

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (params.sort === "price-low") {
      return effectivePrice(a) - effectivePrice(b) || b.rating - a.rating;
    }
    if (params.sort === "price-high") {
      return effectivePrice(b) - effectivePrice(a) || a.rating - b.rating;
    }
    if (params.sort === "rating") {
      return b.rating - a.rating || b.reviews - a.reviews;
    }
    if (params.sort === "discount") {
      return discountRate(b) - discountRate(a) || b.rating - a.rating;
    }
    if (params.sort === "name-asc") {
      return a.name.localeCompare(b.name);
    }
    return 0;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const currentPage = Math.min(Math.max(1, params.page), totalPages);
  const pageStart = (currentPage - 1) * params.pageSize;
  const pageProducts = sorted.slice(pageStart, pageStart + params.pageSize);

  return {
    products: pageProducts,
    pagination: {
      page: currentPage,
      limit: params.pageSize,
      total,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
    facets,
  };
}

export default function ShopPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStore, setSelectedStore] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [debouncedMinPrice, setDebouncedMinPrice] = useState("");
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState("");
  const [sort, setSort] = useState("featured");
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [page, setPage] = useState(() => {
    if (typeof window === "undefined") return 1;
    const requested = Number(
      new URLSearchParams(window.location.search).get("page"),
    );
    return Number.isInteger(requested) && requested > 0 ? requested : 1;
  });
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [liveData, setLiveData] = useState<ShopResult | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const pushPageHistoryRef = useRef(false);

  /* ------------------------------ Page URL -------------------------------- */

  useEffect(() => {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    if (pushPageHistoryRef.current) {
      window.history.pushState(null, "", nextUrl);
      pushPageHistoryRef.current = false;
    } else if (url.href !== window.location.href) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [page]);

  useEffect(() => {
    const onPopState = () => {
      const requested = Number(
        new URLSearchParams(window.location.search).get("page"),
      );
      setPage(Number.isInteger(requested) && requested > 0 ? requested : 1);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const sampleFacets = useMemo(() => buildSampleFacets(), []);

  /* --------------------------- Debounced inputs --------------------------- */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery((current) => {
        const next = query.trim();
        return current === next ? current : next;
      });
      setDebouncedMinPrice((current) => {
        const next = minPriceInput.trim();
        return current === next ? current : next;
      });
      setDebouncedMaxPrice((current) => {
        const next = maxPriceInput.trim();
        return current === next ? current : next;
      });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query, minPriceInput, maxPriceInput]);

  const appliedMinPrice = parsePriceInput(debouncedMinPrice);
  const appliedMaxPrice = parsePriceInput(debouncedMaxPrice);
  const requestKey = [
    debouncedQuery,
    selectedCategory,
    selectedStore,
    appliedMinPrice ?? "",
    appliedMaxPrice ?? "",
    minRating,
    inStockOnly ? "1" : "0",
    onSaleOnly ? "1" : "0",
    sort,
    page,
    pageSize,
  ].join("|");

  /* --------------------------- Live catalogue query ----------------------- */

  useEffect(() => {
    if (!liveEnabled) return;

    const controller = new AbortController();
    let cancelled = false;

    searchProducts(
      {
        search: debouncedQuery,
        category: selectedCategory,
        storeId: selectedStore || undefined,
        minPrice: appliedMinPrice,
        maxPrice: appliedMaxPrice,
        minRating: minRating > 0 ? minRating : undefined,
        inStock: inStockOnly,
        onSale: onSaleOnly,
        sort,
        page,
        limit: pageSize,
      },
      controller.signal,
    )
      .then((response) => {
        if (cancelled) return;
        if (response.pagination.page !== page) {
          // The requested page was out of range; align state with the last page.
          setPage(response.pagination.page);
          return;
        }
        setLiveData(response);
        setSettledKey(requestKey);
        setError(null);
      })
      .catch((requestError) => {
        if (cancelled) return;
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        ) {
          return;
        }
        setError(
          getErrorMessage(
            requestError,
            "We could not reach the live store catalogue.",
          ),
        );
        setLiveEnabled(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    liveEnabled,
    requestKey,
    debouncedQuery,
    selectedCategory,
    selectedStore,
    appliedMinPrice,
    appliedMaxPrice,
    minRating,
    inStockOnly,
    onSaleOnly,
    sort,
    page,
    pageSize,
  ]);

  const source: "loading" | "live" | "sample" = !liveEnabled
    ? "sample"
    : liveData
      ? "live"
      : "loading";
  const showPlaceholders = source === "loading";
  const refreshing = source === "live" && settledKey !== requestKey;
  const facets: ProductSearchFacets | null =
    source === "live" && liveData
      ? liveData.facets
      : source === "sample"
        ? sampleFacets
        : null;

  /* --------------------------- Category filters --------------------------- */

  const activeCategory =
    facets &&
    facets.categories.some((category) => category.name === selectedCategory)
      ? selectedCategory
      : "All";

  const categoryFilters = useMemo(() => {
    if (!facets) {
      return [
        {
          name: "All",
          emoji: "🧺",
          tint: "from-emerald-100 via-lime-50 to-teal-100",
          description: "The whole market in one basket",
          tagline: "Everything",
          image: ALL_CATEGORY_IMAGE,
          count: 0,
        },
      ];
    }

    const counts = new Map(
      facets.categories.map((category) => [category.name, category.count]),
    );
    const knownNames = categories
      .map((category) => category.name)
      .filter((name) => counts.has(name));
    const extraNames = facets.categories
      .map((category) => category.name)
      .filter((name) => !categoryLookup.has(name));

    return [
      {
        name: "All",
        emoji: "🧺",
        tint: "from-emerald-100 via-lime-50 to-teal-100",
        description: "The whole market in one basket",
        tagline: "Everything",
        image: ALL_CATEGORY_IMAGE,
        count: facets.summary.totalProducts,
      },
      ...[...knownNames, ...extraNames].map((name) => ({
        ...getCategoryMeta(name),
        count: counts.get(name) ?? 0,
      })),
    ];
  }, [facets]);

  /* ------------------------- Sample fallback results ---------------------- */

  const storeOptions = useMemo(() => {
    if (!facets) return [] as { value: string; label: string; count: number }[];
    return facets.stores.map((store) => ({
      value: store.storeId || store.id || store.name,
      label: store.name,
      count: store.count,
    }));
  }, [facets]);

  const selectedStoreLabel = selectedStore
    ? storeOptions.find((option) => option.value === selectedStore)?.label ||
      selectedStore
    : null;

  const sampleResult = useMemo(
    () =>
      buildSampleResult(
        {
          search: debouncedQuery,
          category: activeCategory,
          storeId: selectedStore || undefined,
          sort,
          minPrice: appliedMinPrice,
          maxPrice: appliedMaxPrice,
          minRating,
          inStockOnly,
          onSaleOnly,
          page,
          pageSize,
        },
        sampleFacets,
      ),
    [
      debouncedQuery,
      activeCategory,
      selectedStore,
      sort,
      appliedMinPrice,
      appliedMaxPrice,
      minRating,
      inStockOnly,
      onSaleOnly,
      page,
      pageSize,
      sampleFacets,
    ],
  );

  const result =
    source === "sample" ? sampleResult : source === "live" ? liveData : null;
  const visibleProducts = result?.products ?? EMPTY_PRODUCTS;
  const pagination = result?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const currentPage = pagination?.page ?? 1;
  const totalResults = pagination?.total ?? 0;
  const activePageSize = pagination?.limit ?? pageSize;
  const rangeStart =
    totalResults === 0 ? 0 : (currentPage - 1) * activePageSize + 1;
  const rangeEnd = Math.min(currentPage * activePageSize, totalResults);
  const fullCatalogCount = facets?.summary.totalProducts ?? 0;

  const normalizedQuery = query.trim().toLowerCase();
  const priceFilterLabel =
    appliedMinPrice !== undefined && appliedMaxPrice !== undefined
      ? `${formatPrice(appliedMinPrice)} – ${formatPrice(appliedMaxPrice)}`
      : appliedMinPrice !== undefined
        ? `From ${formatPrice(appliedMinPrice)}`
        : appliedMaxPrice !== undefined
          ? `Up to ${formatPrice(appliedMaxPrice)}`
          : null;
  const hasFilters =
    activeCategory !== "All" ||
    Boolean(selectedStore) ||
    normalizedQuery.length > 0 ||
    sort !== "featured" ||
    priceFilterLabel !== null ||
    minRating > 0 ||
    inStockOnly ||
    onSaleOnly;

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === page) return;
    pushPageHistoryRef.current = true;
    setPage(clamped);
    const node = resultsRef.current;
    if (node) {
      const top = node.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };

  const clearSearch = () => {
    setQuery("");
    setDebouncedQuery("");
    setPage(1);
  };

  const clearPrice = () => {
    setMinPriceInput("");
    setMaxPriceInput("");
    setDebouncedMinPrice("");
    setDebouncedMaxPrice("");
    setPage(1);
  };

  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedStore("");
    setQuery("");
    setDebouncedQuery("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setDebouncedMinPrice("");
    setDebouncedMaxPrice("");
    setSort("featured");
    setMinRating(0);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setPage(1);
  };

  const retryLive = () => {
    setLiveData(null);
    setSettledKey(null);
    setError(null);
    setLiveEnabled(true);
  };

  /* ------------------------------ Hero stats ------------------------------ */

  const stats = facets
    ? {
        products: facets.summary.totalProducts,
        stores: facets.summary.totalStores,
        deals: facets.summary.deals,
      }
    : { products: 0, stores: 0, deals: 0 };

  const pulseStats = [
    {
      label: "Fresh picks",
      value: stats.products,
      image: unsplashPhoto("1523049673857-eb18f1d7b578", 500),
    },
    {
      label: "Local stores",
      value: stats.stores,
      image: unsplashPhoto("1488459716781-31db52582fe9", 500),
    },
    {
      label: "Deals today",
      value: stats.deals,
      image: unsplashPhoto("1592924357228-91a4daadcfea", 500),
    },
  ];

  return (
    <div className="relative pb-16 sm:pb-20 lg:pb-24">
      {/* ================================ Hero ================================ */}
      <section className="relative overflow-hidden bg-[#041f16] text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {/* Full-bleed market photography for depth */}
          <img
            src={unsplashPhoto("1542838132-92c53300491e", 1800)}
            alt=""
            loading="eager"
            decoding="async"
            className="absolute inset-0 size-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#031a12]/95 via-[#031a12]/85 to-[#052a1d]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#031a12] via-[#031a12]/25 to-[#031a12]/70" />
          <div className="bg-dot-pattern absolute inset-0 opacity-30" />
          <div className="absolute -left-24 -top-28 size-96 rounded-full bg-lime-400/20 blur-3xl" />
          <div className="absolute -bottom-36 right-1/4 size-[28rem] rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute right-[-8rem] top-[-6rem] size-80 rounded-full bg-emerald-300/15 blur-3xl" />

          {/* Floating photo moments in place of emoji tiles */}
          <div className="absolute left-1/2 top-8 hidden -translate-x-1/2 xl:block">
            <Floating y={12} rotate={6} duration={5.5}>
              <div className="w-24 rotate-6 rounded-2xl border border-white/20 bg-white/10 p-1.5 pb-2.5 shadow-2xl backdrop-blur-md">
                <span className="block h-16 overflow-hidden rounded-xl">
                  <img
                    src={unsplashPhoto("1523049673857-eb18f1d7b578", 360)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </span>
                <span className="mt-1.5 block text-center text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/90">
                  Farm fresh
                </span>
              </div>
            </Floating>
          </div>
          <div className="absolute bottom-24 left-[44%] hidden lg:block">
            <Floating y={10} rotate={-8} duration={6.2} delay={0.4}>
              <div className="w-24 -rotate-12 rounded-2xl border border-white/20 bg-white/10 p-1.5 pb-2.5 shadow-2xl backdrop-blur-md">
                <span className="block h-16 overflow-hidden rounded-xl">
                  <img
                    src={unsplashPhoto("1464965911861-746a04b4bca6", 360)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </span>
                <span className="mt-1.5 block text-center text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/90">
                  Peak season
                </span>
              </div>
            </Floating>
          </div>
          <div className="absolute right-[42%] top-28 hidden 2xl:block">
            <Floating y={9} rotate={9} duration={5.8} delay={0.8}>
              <div className="w-20 rotate-12 rounded-2xl border border-white/20 bg-white/10 p-1.5 pb-2.5 shadow-2xl backdrop-blur-md">
                <span className="block h-14 overflow-hidden rounded-xl">
                  <img
                    src={unsplashPhoto("1587049352851-8d4e89133924", 360)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </span>
                <span className="mt-1.5 block text-center text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/90">
                  Local pantry
                </span>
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
                {pulseStats.map(({ image, label, value }, index) => (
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
                    className="group relative isolate flex min-h-[118px] flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-emerald-950/40 p-3 shadow-lg shadow-emerald-950/25 sm:min-h-[132px] sm:p-3.5"
                  >
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 -z-10 size-full object-cover opacity-75 transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 bg-gradient-to-t from-[#031a12] via-[#031a12]/55 to-[#031a12]/5"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_0%,rgba(190,242,100,0.28),transparent_55%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    />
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
                        className="text-2xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-[1.7rem]"
                      >
                        {showPlaceholders ? "—" : value}
                      </motion.p>
                    </AnimatePresence>
                    <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white/80">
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
                        "group flex shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors duration-200",
                        isActive
                          ? "border-brand-deep bg-brand-deep text-white shadow-lg shadow-emerald-950/20"
                          : "border-border/70 bg-background/70 text-brand-deep hover:border-primary/35 hover:bg-secondary/60 hover:shadow-sm",
                      )}
                    >
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-xl shadow-sm ring-1 ring-black/5">
                        {filter.image ? (
                          <img
                            src={filter.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        ) : (
                          <span
                            className={cn(
                              "grid size-full place-items-center bg-gradient-to-br text-lg",
                              filter.tint,
                            )}
                          >
                            {filter.emoji}
                          </span>
                        )}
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
                    onClick={clearSearch}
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

          {/* Advanced filters */}
          <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-4 lg:flex-row lg:items-end lg:justify-between">
            <div
              role="group"
              aria-label="Advanced product filters"
              className="flex flex-wrap items-end gap-2.5"
            >
              <span className="inline-flex h-10 items-center gap-1.5 pr-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <SlidersHorizontal className="size-3.5 text-primary" />
                Refine
              </span>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="shop-store"
                  className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
                >
                  Store
                </label>
                <div className="relative">
                  <select
                    id="shop-store"
                    value={selectedStore}
                    onChange={(event) => {
                      setSelectedStore(event.target.value);
                      setPage(1);
                    }}
                    className="h-10 w-44 cursor-pointer appearance-none rounded-full border border-border bg-background pl-3.5 pr-8 text-xs font-bold text-brand-deep outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  >
                    <option value="">All stores</option>
                    {storeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} ({option.count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="shop-min-price"
                  className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
                >
                  Min price
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                    $
                  </span>
                  <input
                    id="shop-min-price"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={minPriceInput}
                    onChange={(event) => {
                      setMinPriceInput(event.target.value);
                      setPage(1);
                    }}
                    placeholder="0.00"
                    className="h-10 w-24 rounded-full border border-border bg-background pl-7 pr-3 text-xs font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="shop-max-price"
                  className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
                >
                  Max price
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                    $
                  </span>
                  <input
                    id="shop-max-price"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={maxPriceInput}
                    onChange={(event) => {
                      setMaxPriceInput(event.target.value);
                      setPage(1);
                    }}
                    placeholder="0.00"
                    className="h-10 w-24 rounded-full border border-border bg-background pl-7 pr-3 text-xs font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="shop-min-rating"
                  className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
                >
                  Rating
                </label>
                <div className="relative">
                  <select
                    id="shop-min-rating"
                    value={minRating}
                    onChange={(event) => {
                      setMinRating(Number(event.target.value));
                      setPage(1);
                    }}
                    className="h-10 w-32 cursor-pointer appearance-none rounded-full border border-border bg-background pl-3.5 pr-8 text-xs font-bold text-brand-deep outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  >
                    <option value={0}>Any rating</option>
                    <option value={3}>3★ &amp; up</option>
                    <option value={4}>4★ &amp; up</option>
                    <option value={4.5}>4.5★ &amp; up</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setInStockOnly((value) => !value);
                  setPage(1);
                }}
                aria-pressed={inStockOnly}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors",
                  inStockOnly
                    ? "border-brand-deep bg-brand-deep text-white shadow-sm"
                    : "border-border bg-background text-muted-foreground hover:border-primary/35 hover:bg-secondary hover:text-foreground",
                )}
              >
                {inStockOnly && <Check className="size-3.5" />}
                In stock only
              </button>

              <button
                type="button"
                onClick={() => {
                  setOnSaleOnly((value) => !value);
                  setPage(1);
                }}
                aria-pressed={onSaleOnly}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors",
                  onSaleOnly
                    ? "border-brand-deep bg-brand-deep text-white shadow-sm"
                    : "border-border bg-background text-muted-foreground hover:border-primary/35 hover:bg-secondary hover:text-foreground",
                )}
              >
                <BadgePercent className="size-3.5" />
                Deals only
              </button>
            </div>

            {facets ? (
              <p className="text-[11px] font-medium text-muted-foreground">
                Catalogue range{" "}
                <span className="font-bold text-brand-deep">
                  {formatPrice(facets.priceRange.min)}
                </span>
                {" – "}
                <span className="font-bold text-brand-deep">
                  {formatPrice(facets.priceRange.max)}
                </span>
              </p>
            ) : (
              <span className="skeleton-shimmer h-4 w-44 rounded-full" />
            )}
          </div>
        </motion.div>

        {/* Results heading */}
        <div ref={resultsRef} className="mt-8 flex flex-wrap items-end justify-between gap-3 scroll-mt-28">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
              <Leaf className="size-3.5" />
              Fresh on the shelves
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              {activeCategory === "All" ? "All fresh picks" : activeCategory}
              {selectedStoreLabel ? ` · ${selectedStoreLabel}` : ""}
              <span className="ml-2 align-middle text-base font-bold text-muted-foreground">
                ({showPlaceholders ? "…" : totalResults})
              </span>
            </h2>
            {!showPlaceholders && totalResults > 0 && (
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                Showing{" "}
                <span className="font-semibold text-brand-deep">
                  {rangeStart}-{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-brand-deep">
                  {totalResults}
                </span>{" "}
                products
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
              <label htmlFor="shop-page-size">Show</label>
              <select
                id="shop-page-size"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Products per page"
                className="cursor-pointer rounded-full bg-transparent text-[11px] font-bold text-brand-deep outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>per page</span>
            </div>
            {normalizedQuery.length > 0 && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <Search className="size-3" />
                <span className="truncate">
                  Search: &ldquo;{query.trim()}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {priceFilterLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <span className="font-bold text-brand-deep">Price:</span>
                <span>{priceFilterLabel}</span>
                <button
                  type="button"
                  onClick={clearPrice}
                  aria-label="Clear price filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {minRating > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <Star className="size-3 fill-amber-400 text-amber-500" />
                <span>{minRating}★ &amp; up</span>
                <button
                  type="button"
                  onClick={() => {
                    setMinRating(0);
                    setPage(1);
                  }}
                  aria-label="Clear rating filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {inStockOnly && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <span>In stock</span>
                <button
                  type="button"
                  onClick={() => {
                    setInStockOnly(false);
                    setPage(1);
                  }}
                  aria-label="Clear in-stock filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {onSaleOnly && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                <BadgePercent className="size-3 text-primary" />
                <span>On sale</span>
                <button
                  type="button"
                  onClick={() => {
                    setOnSaleOnly(false);
                    setPage(1);
                  }}
                  aria-label="Clear deals filter"
                  className="grid size-4 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            )}
            {source === "live" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                {refreshing ? (
                  <RefreshCw className="size-3 animate-spin" />
                ) : (
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                  </span>
                )}
                {refreshing ? "Updating inventory…" : "Live store inventory"}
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
                are shown for now. Search, filters and pagination still work
                offline on the sample shelf.
                {error && (
                  <span className="mt-0.5 block text-[11px] text-amber-800/80">
                    {error}
                  </span>
                )}
              </span>
            </p>
            <button
              type="button"
              onClick={retryLive}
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
        ) : totalResults > 0 ? (
          <>
            <motion.div
              layout
              className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleProducts.map((product, index) => (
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
        ) : fullCatalogCount === 0 ? (
          <EmptyState
            className="mt-6"
            icon={PackageOpen}
            eyebrow="Empty shelves"
            title="The shelves are being stocked"
            description="No products are listed right now. Check back soon — fresh picks are on their way from our stores."
            action={
              <button
                type="button"
                onClick={retryLive}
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


