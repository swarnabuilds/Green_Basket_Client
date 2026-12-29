"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Check,
  ChevronRight,
  CircleAlert,
  Clock,
  DollarSign,
  Heart,
  Leaf,
  Lock,
  Minus,
  Package,
  Percent,
  Plus,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { CartBurst, Floating, TiltPanel } from "@/components/motion-ui";
import { ProductReviewsSection } from "@/components/product-reviews";
import { Reveal } from "@/components/reveal";
import {
  ErrorState,
  ProductThumb,
  Spinner,
  formatPrice,
} from "@/components/dashboard/shared";
import { useToast } from "@/components/toast-provider";
import { authClient } from "@/lib/auth-client";
import { addToCart, useCartCount } from "@/lib/cart-store";
import type { ApiProduct } from "@/lib/product-api";
import { getProductById, getProducts } from "@/lib/product-api";
import { ApiError } from "@/lib/api-client";
import { toggleWishlist, useIsWishlisted } from "@/lib/wishlist-store";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

const LOW_STOCK_THRESHOLD = 5;

const primaryButtonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary";
const secondaryButtonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary";

/* -------------------------------------------------------------------------- */
/*  Page shell + background                                                    */
/* -------------------------------------------------------------------------- */

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const productId = typeof params?.id === "string" ? params.id : "";
  const nextPath = productId
    ? `/product/${encodeURIComponent(productId)}`
    : "/shop";

  // Guests are sent to login first; `next` brings them back to this product.
  useEffect(() => {
    if (isPending || session?.user) return;
    router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
  }, [isPending, session, router, nextPath]);

  if (isPending) return <ProductDetailLoading />;

  if (!session?.user) return <RedirectToLoginCard nextPath={nextPath} />;

  return <ProductDetailView key={productId} productId={productId} />;
}

function DetailBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden py-8 sm:py-10 lg:py-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
        <div className="absolute -left-24 top-10 size-72 rounded-full bg-lime-300/30 blur-3xl animate-blob" />
        <div className="absolute -right-24 top-40 size-80 rounded-full bg-emerald-300/25 blur-3xl animate-blob [animation-delay:2.5s]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}

function Breadcrumb({ current }: { current?: string }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-muted-foreground"
    >
      <Link href="/" className="transition-colors hover:text-primary">
        Home
      </Link>
      <ChevronRight className="size-3.5 text-border" />
      <Link href="/shop" className="transition-colors hover:text-primary">
        Shop
      </Link>
      <ChevronRight className="size-3.5 text-border" />
      <span className="max-w-[16rem] truncate text-brand-deep sm:max-w-md">
        {current ?? "Product"}
      </span>
    </nav>
  );
}

/* -------------------------------------------------------------------------- */
/*  Loading / redirect / error states                                          */
/* -------------------------------------------------------------------------- */

function ProductDetailLoading() {
  return (
    <DetailBackdrop>
      <div role="status" aria-live="polite" aria-busy="true" aria-label="Loading product details">
        <div className="skeleton-shimmer h-4 w-56 rounded-full" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <div className="rounded-[2.5rem] border border-border/70 bg-card p-4 shadow-sm">
            <div className="skeleton-shimmer aspect-[5/4] rounded-[2rem]" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="skeleton-shimmer h-14 rounded-2xl" />
              <div className="skeleton-shimmer h-14 rounded-2xl" />
              <div className="skeleton-shimmer h-14 rounded-2xl" />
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
        <span className="sr-only">Loading product details…</span>
      </div>
    </DetailBackdrop>
  );
}

function RedirectToLoginCard({ nextPath }: { nextPath: string }) {
  return (
    <DetailBackdrop>
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2.5rem] border border-border/70 bg-card/90 px-6 py-16 text-center shadow-xl shadow-emerald-950/5 backdrop-blur">
        <span className="relative grid size-20 place-items-center rounded-3xl bg-primary/10 text-primary">
          <Lock className="size-9" />
          <span className="absolute -bottom-1.5 -right-1.5 grid size-8 place-items-center rounded-full bg-brand-deep text-white shadow-md">
            <Spinner className="size-4" />
          </span>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-brand-deep">
          Sign in to view this product
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Full product details are available to signed-in shoppers. Taking you
          to the login page — you will come right back here after signing in.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(nextPath)}`}
          className={cn(primaryButtonClass, "mt-6")}
        >
          Go to login now
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </DetailBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/*  Data loading                                                               */
/* -------------------------------------------------------------------------- */

type ProductDetailData = {
  product: ApiProduct;
  related: ApiProduct[];
  storeProductCount: number;
};

function ProductDetailView({ productId }: { productId: string }) {
  const load = useCallback(
    async (signal: AbortSignal): Promise<ProductDetailData> => {
      const notFoundMessage =
        "We could not find this product. It may have been removed from the shop.";

      try {
        const detail = await getProductById(productId, signal);
        return {
          product: detail.product,
          related: detail.related.filter(
            (item) => item.id !== detail.product.id,
          ),
          storeProductCount: detail.storeProductCount,
        };
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          throw new Error(notFoundMessage);
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          throw error;
        }
      }

      // Fallback: resolve from the full catalogue if the detail endpoint hiccups.
      const all = await getProducts(signal);
      const product = all.find(
        (item) => item.id === productId || item.slug === productId,
      );
      if (!product) {
        throw new Error(notFoundMessage);
      }

      const fromStore = all.filter(
        (item) =>
          item.id !== product.id &&
          Boolean(product.storeId) &&
          item.storeId === product.storeId,
      );

      return {
        product,
        related: fromStore.slice(0, 4),
        storeProductCount: fromStore.length + 1,
      };
    },
    [productId],
  );

  const { data, error, loading, refetch, refresh } = useAsyncData(
    load,
    "We could not load this product right now.",
  );

  if (loading && !data) return <ProductDetailLoading />;

  if (!data) {
    return (
      <DetailBackdrop>
        <div className="mx-auto max-w-xl">
          <Breadcrumb current={error ? "Product unavailable" : "Product"} />
          <div className="mt-5">
            <ErrorState
              eyebrow={
                error?.includes("could not find")
                  ? "Product unavailable"
                  : "Live inventory offline"
              }
              title={
                error?.includes("could not find")
                  ? "Product not found"
                  : "Could not load this product"
              }
              message={
                error ??
                "This product is unavailable right now. Please try again."
              }
              hint="The product may have sold out or the live catalogue did not respond. Retry or keep browsing fresh picks."
              onRetry={refetch}
              showNavigation
            />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link href="/shop" className={primaryButtonClass}>
              Browse the shop
            </Link>
            <Link href="/cart" className={secondaryButtonClass}>
              View My Cart
            </Link>
          </div>
        </div>
      </DetailBackdrop>
    );
  }

  return (
    <ProductDetailContent
      product={data.product}
      related={data.related}
      storeProductCount={data.storeProductCount}
      onRefresh={refresh}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Main product view                                                          */
/* -------------------------------------------------------------------------- */

function ProductDetailContent({
  product,
  related,
  storeProductCount,
  onRefresh,
}: {
  product: ApiProduct;
  related: ApiProduct[];
  storeProductCount: number;
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const cartCount = useCartCount();
  const reduce = useReducedMotion();
  const saved = useIsWishlisted(product.id);

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [burst, setBurst] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  /* ---------------------------- Derived values ---------------------------- */

  const stock = Math.max(0, Math.floor(product.stock ?? 0));
  const outOfStock = stock <= 0;
  const lowStock = stock > 0 && stock <= LOW_STOCK_THRESHOLD;
  const maxQuantity = Math.max(1, Math.min(stock, 99));
  const safeQuantity = Math.min(quantity, maxQuantity);

  const regularPrice = product.price;
  const discountedPrice =
    product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice > 0 &&
    product.discountedPrice < regularPrice
      ? product.discountedPrice
      : null;
  const payablePrice =
    product.effectivePrice ??
    (discountedPrice !== null ? discountedPrice : regularPrice);
  const onSale = payablePrice < regularPrice;
  const savingsPercent = onSale
    ? Math.round((1 - payablePrice / regularPrice) * 100)
    : 0;
  const savingsAmount = Math.max(
    0,
    Math.round((regularPrice - payablePrice) * 100) / 100,
  );
  const stockPercent = outOfStock
    ? 0
    : Math.min(100, Math.max(10, Math.round((stock / 25) * 100)));

  const stockInfo = outOfStock
    ? {
        label: "Out of Stock",
        detail:
          "This product is sold out right now. Check back soon or explore more fresh picks from the shop.",
        text: "text-rose-700",
        chip: "bg-rose-500/10 text-rose-600",
        panel: "border-rose-200/70 bg-rose-50/60",
        bar: "bg-gradient-to-r from-rose-400 to-red-400",
      }
    : lowStock
      ? {
          label: "Low Stock",
          detail: `Hurry — only ${stock} ${
            stock === 1 ? "unit" : "units"
          } left with ${product.storeName}.`,
          text: "text-amber-700",
          chip: "bg-amber-500/10 text-amber-600",
          panel: "border-amber-200/70 bg-amber-50/60",
          bar: "bg-gradient-to-r from-amber-400 to-orange-400",
        }
      : {
          label: "In Stock",
          detail: `${stock} units available and ready for delivery from ${product.storeName}.`,
          text: "text-emerald-700",
          chip: "bg-emerald-500/10 text-emerald-600",
          panel: "border-emerald-200/70 bg-emerald-50/60",
          bar: "bg-gradient-to-r from-emerald-500 to-lime-400",
        };

  const infoRows: { icon: LucideIcon; label: string; value: ReactNode }[] = [
    {
      icon: Tag,
      label: "Category",
      value: `${product.emoji} ${product.category}`,
    },
    {
      icon: Package,
      label: "Unit",
      value: product.unit,
    },
    {
      icon: DollarSign,
      label: "Regular price",
      value: formatPrice(regularPrice),
    },
    {
      icon: Percent,
      label: "Discounted price",
      value:
        discountedPrice !== null ? (
          <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
            {formatPrice(discountedPrice)}
            <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
              {savingsPercent}% off
            </span>
          </span>
        ) : (
          <span className="font-semibold text-muted-foreground">
            Not on sale
          </span>
        ),
    },
    {
      icon: Boxes,
      label: "Stock availability",
      value: outOfStock
        ? "Out of stock"
        : lowStock
          ? `Low stock · ${stock} left`
          : `In stock · ${stock} available`,
    },
    {
      icon: Star,
      label: "Rating",
      value:
        product.rating > 0
          ? `${product.rating.toFixed(1)} (${product.reviews} ${
              product.reviews === 1 ? "review" : "reviews"
            })`
          : "New arrival",
    },
    {
      icon: Store,
      label: "Store name",
      value: product.storeName,
    },
    {
      icon: Truck,
      label: "Delivery",
      value: "Within 60 minutes",
    },
  ];

  /* ------------------------------- Handlers -------------------------------- */

  const handleDecrease = () => {
    setQuantity(Math.max(1, safeQuantity - 1));
  };

  const handleIncrease = () => {
    setQuantity(Math.min(maxQuantity, safeQuantity + 1));
  };

  const handleAddToCart = () => {
    if (outOfStock) return;

    if (!addToCart(product.id, safeQuantity)) {
      toast({
        variant: "info",
        title: "Sign in to add items",
        description: "Sign in to keep your cart saved to your account.",
      });
      router.push(
        `/login?next=${encodeURIComponent(`/product/${product.id}`)}`,
      );
      return;
    }

    setAdded(true);
    setBurst((value) => value + 1);
    toast({
      variant: "success",
      title: "Added to cart",
      description: `${safeQuantity} × ${product.name} added to My Cart.`,
    });

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 1800);
  };

  const handleToggleWishlist = () => {
    const next = toggleWishlist(product.id);
    if (next === null) {
      toast({
        variant: "info",
        title: "Sign in to save items",
        description: "Sign in to keep a wishlist saved to your account.",
      });
      router.push(
        `/login?next=${encodeURIComponent(`/product/${product.id}`)}`,
      );
      return;
    }

    toast({
      variant: next ? "success" : "info",
      title: next ? "Saved to wishlist" : "Removed from wishlist",
      description: next
        ? `${product.name} was saved to your wishlist.`
        : `${product.name} was removed from your wishlist.`,
    });
  };

  const lineTotal = payablePrice * safeQuantity;

  return (
    <DetailBackdrop>
      <Breadcrumb current={product.name} />

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-start">
        {/* --------------------------- Visual stage --------------------------- */}
        <motion.section
          initial={{ opacity: 0, y: 26, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[2.5rem] border border-border/70 bg-card p-3 shadow-xl shadow-emerald-950/5 sm:p-4 lg:sticky lg:top-24"
        >
          <TiltPanel maxTilt={6} lift={false} className="rounded-[2rem]">
          <div
            className={cn(
              "relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-[2rem] bg-gradient-to-br",
              product.tint,
            )}
          >
            <div
              aria-hidden
              className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-40"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -left-10 -top-10 size-44 rounded-full bg-white/40 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-14 -right-10 size-56 rounded-full bg-white/30 blur-3xl"
            />

            <Floating
              className="pointer-events-none absolute inset-0"
              y={7}
              rotate={0}
              duration={5.2}
            >
              <ProductThumb
                image={product.image}
                emoji={product.emoji}
                tint={product.tint}
                alt={product.name}
                className="absolute inset-0 size-full bg-transparent"
                emojiClassName="text-[8rem] drop-shadow-md sm:text-[11rem] lg:text-[12rem]"
              />
            </Floating>

            {/* Category pill */}
            <span className="absolute left-4 top-4 inline-flex max-w-[65%] items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-bold text-brand-deep shadow-sm backdrop-blur">
              <span className="text-sm">{product.emoji}</span>
              <span className="truncate">{product.category}</span>
            </span>

            {/* Discount or fresh pill */}
            {onSale ? (
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg shadow-rose-500/25">
                <Sparkles className="size-3.5" />
                Save {savingsPercent}%
              </span>
            ) : (
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg shadow-emerald-950/15">
                <Leaf className="size-3.5" />
                Fresh pick
              </span>
            )}

            {/* Store + low stock ribbon */}
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-2">
              <span className="inline-flex min-w-0 max-w-[70%] items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-bold text-brand-deep shadow-sm backdrop-blur">
                <Store className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">{product.storeName}</span>
              </span>
              {lowStock && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-md shadow-amber-500/25">
                  <Clock className="size-3.5" />
                  Only {stock} left
                </span>
              )}
              {outOfStock && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-md">
                  <CircleAlert className="size-3.5" />
                  Sold out
                </span>
              )}
            </div>
          </div>

          {/* Trust strip */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { icon: Leaf, label: "Fresh picks" },
              { icon: Truck, label: "60-min delivery" },
              { icon: ShieldCheck, label: "Quality checked" },
            ].map(({ icon: Icon, label }, index) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 22,
                  delay: 0.24 + index * 0.07,
                }}
                whileHover={reduce ? undefined : { y: -2 }}
                className="flex flex-col items-center gap-1 rounded-2xl border border-border/60 bg-background/60 px-2 py-3 text-center"
              >
                <Icon className="size-4 text-primary" />
                <span className="text-[10px] font-bold text-muted-foreground">
                  {label}
                </span>
              </motion.div>
            ))}
          </div>
          </TiltPanel>
        </motion.section>

        {/* ---------------------------- Buy panel ----------------------------- */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.65,
            delay: 0.08,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="space-y-5"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1.5 text-[11px] font-bold text-brand-deep shadow-sm">
                <span className="text-sm">{product.emoji}</span>
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-700">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                {product.rating > 0
                  ? `${product.rating.toFixed(1)}${
                      product.reviews > 0 ? ` · ${product.reviews} reviews` : ""
                    }`
                  : "New arrival"}
              </span>
              {product.badge && (
                <span className="rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary">
                  {product.badge}
                </span>
              )}
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                className={cn(
                  "ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                  saved
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-border bg-card text-muted-foreground hover:border-rose-200 hover:text-rose-500",
                )}
              >
                <Heart className={cn("size-3.5", saved && "fill-current")} />
                {saved ? "Saved" : "Save"}
              </button>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl lg:text-[2.7rem] lg:leading-[1.08]">
              {product.name}
            </h1>

            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1.5 text-muted-foreground">
                <Store className="size-3.5 text-primary" />
                Sold by{" "}
                <span className="font-bold text-brand-deep">
                  {product.storeName}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-emerald-700">
                <BadgeCheck className="size-3.5" />
                Verified local store
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {product.description}
            </p>
          </div>

          {/* Price ticket */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.55,
              delay: 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/40 p-5 shadow-sm sm:p-6"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-lime-300/30 blur-3xl"
            />
            <div className="relative flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  <Tag className="size-3.5" />
                  Price
                </span>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="text-4xl font-extrabold tracking-tight text-brand-deep sm:text-[2.6rem]">
                    {formatPrice(payablePrice)}
                  </span>
                  {onSale && (
                    <span className="text-lg font-semibold text-muted-foreground line-through">
                      {formatPrice(regularPrice)}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  per {product.unit}
                </p>
              </div>

              {onSale && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0, rotate: -4 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 16,
                    delay: 0.36,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-lg shadow-rose-500/25"
                >
                  <Sparkles className="size-3.5" />
                  Save {formatPrice(savingsAmount)} · {savingsPercent}% off
                </motion.span>
              )}
            </div>

            <dl className="relative mt-5 grid grid-cols-3 gap-3 border-t border-dashed border-primary/20 pt-4">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Regular
                </dt>
                <dd className="mt-1 text-sm font-extrabold text-brand-deep">
                  {formatPrice(regularPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Discounted
                </dt>
                <dd
                  className={cn(
                    "mt-1 text-sm font-extrabold",
                    discountedPrice !== null
                      ? "text-rose-600"
                      : "text-muted-foreground",
                  )}
                >
                  {discountedPrice !== null
                    ? formatPrice(discountedPrice)
                    : "Not on sale"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Unit
                </dt>
                <dd className="mt-1 truncate text-sm font-extrabold text-brand-deep">
                  {product.unit}
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Stock availability */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn(
              "rounded-[2rem] border p-5 sm:p-6",
              stockInfo.panel,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl",
                    stockInfo.chip,
                  )}
                >
                  <Boxes className="size-5" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    Stock availability
                  </p>
                  <p className={cn("mt-0.5 text-base font-extrabold", stockInfo.text)}>
                    {stockInfo.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {stockInfo.detail}
                  </p>
                </div>
              </div>
              {lowStock && (
                <span className="shrink-0 rounded-full bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm">
                  Only {stock} left
                </span>
              )}
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                <span>Availability level</span>
                <span>
                  {outOfStock ? "Sold out" : `${stock} in stock`}
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-card/80 ring-1 ring-inset ring-border/60">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stockPercent}%` }}
                  transition={{
                    duration: 0.9,
                    delay: 0.4,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={cn("h-full rounded-full", stockInfo.bar)}
                />
              </div>
            </div>
          </motion.div>

          {/* Add to cart */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.55,
              delay: 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-card via-card to-secondary/60 p-4 shadow-lg shadow-emerald-950/5 sm:p-5"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-lime-300/25 blur-3xl"
            />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-13 items-center justify-between gap-1 rounded-full border border-border bg-background p-1.5 sm:w-40">
                <motion.button
                  type="button"
                  onClick={handleDecrease}
                  disabled={outOfStock || safeQuantity <= 1}
                  aria-label="Decrease quantity"
                  whileHover={reduce ? undefined : { scale: 1.08 }}
                  whileTap={reduce ? undefined : { scale: 0.86 }}
                  transition={{ type: "spring", stiffness: 520, damping: 20 }}
                  className="grid size-10 place-items-center rounded-full bg-secondary text-brand-deep transition-colors hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </motion.button>
                <span
                  aria-live="polite"
                  aria-label={`Quantity ${safeQuantity}`}
                  className="flex min-w-8 justify-center overflow-hidden"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={outOfStock ? 0 : safeQuantity}
                      initial={{ y: 16, opacity: 0, scale: 0.7 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: -16, opacity: 0, scale: 0.7 }}
                      transition={{
                        type: "spring",
                        stiffness: 480,
                        damping: 24,
                      }}
                      className="inline-block text-base font-extrabold tabular-nums text-brand-deep"
                    >
                      {outOfStock ? 0 : safeQuantity}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <motion.button
                  type="button"
                  onClick={handleIncrease}
                  disabled={outOfStock || safeQuantity >= maxQuantity}
                  aria-label="Increase quantity"
                  whileHover={reduce ? undefined : { scale: 1.08 }}
                  whileTap={reduce ? undefined : { scale: 0.86 }}
                  transition={{ type: "spring", stiffness: 520, damping: 20 }}
                  className="grid size-10 place-items-center rounded-full bg-secondary text-brand-deep transition-colors hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </motion.button>
              </div>

              <div className="relative flex-1">
                <motion.button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  whileHover={
                    reduce || outOfStock ? undefined : { y: -2, scale: 1.01 }
                  }
                  whileTap={reduce || outOfStock ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className={cn(
                    "btn-add-cart inline-flex h-13 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                    outOfStock
                      ? "cursor-not-allowed bg-muted text-muted-foreground shadow-none"
                      : added
                        ? "is-added shadow-lg shadow-emerald-950/20"
                        : "shadow-lg shadow-emerald-950/20",
                  )}
                >
                  {outOfStock ? (
                    <>
                      <CircleAlert className="size-4" />
                      Out of Stock
                    </>
                  ) : (
                    <AnimatePresence mode="popLayout" initial={false}>
                      {added ? (
                        <motion.span
                          key="added"
                          initial={{ y: 16, opacity: 0, scale: 0.8 }}
                          animate={{ y: 0, opacity: 1, scale: 1 }}
                          exit={{ y: -16, opacity: 0, scale: 0.8 }}
                          transition={{
                            type: "spring",
                            stiffness: 460,
                            damping: 24,
                          }}
                          className="inline-flex items-center gap-2"
                        >
                          <span className="added-check grid size-5 place-items-center rounded-full bg-white/25">
                            <Check className="size-3.5" />
                          </span>
                          Added to Cart
                        </motion.span>
                      ) : (
                        <motion.span
                          key="add"
                          initial={{ y: 16, opacity: 0, scale: 0.8 }}
                          animate={{ y: 0, opacity: 1, scale: 1 }}
                          exit={{ y: -16, opacity: 0, scale: 0.8 }}
                          transition={{
                            type: "spring",
                            stiffness: 460,
                            damping: 24,
                          }}
                          className="inline-flex items-center gap-2"
                        >
                          <ShoppingBag className="size-4" />
                          <span>Add to Cart</span>
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={lineTotal}
                              initial={{ y: 8, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -8, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold tabular-nums"
                            >
                              {formatPrice(lineTotal)}
                            </motion.span>
                          </AnimatePresence>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  )}
                </motion.button>
                <CartBurst burstKey={burst} />
              </div>

              <Link
                href="/cart"
                aria-label={`Open My Cart with ${cartCount} ${
                  cartCount === 1 ? "item" : "items"
                }`}
                className="relative inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
              >
                <ShoppingBasket className="size-4 text-primary" />
                My Cart
                <motion.span
                  key={cartCount}
                  initial={
                    reduce ? false : { scale: 0.4, rotate: -22, y: -3 }
                  }
                  animate={{ scale: 1, rotate: 0, y: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 14 }}
                  className={cn(
                    "absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold leading-5 shadow-sm",
                    cartCount > 0
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground ring-1 ring-border",
                  )}
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </motion.span>
              </Link>
            </div>

            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted-foreground sm:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-3.5 text-primary" />
                Secure checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="size-3.5 text-primary" />
                Free delivery over $40
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" />
                Freshness guaranteed
              </span>
            </p>
          </motion.div>
        </motion.div>
      </div>

      {/* --------------------- Product info + store card --------------------- */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[2rem] border border-border/70 bg-card p-5 shadow-sm sm:p-7"
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            <Package className="size-3.5" />
            Product information
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep sm:text-2xl">
            Everything about {product.name}
          </h2>

          <dl className="mt-5 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
            {infoRows.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="flex items-start justify-between gap-3 border-b border-dashed border-border/70 pb-3 text-xs"
              >
                <dt className="flex shrink-0 items-center gap-2 font-semibold text-muted-foreground">
                  <Icon className="size-3.5 text-primary" />
                  {label}
                </dt>
                <dd className="min-w-0 text-right font-bold text-brand-deep">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-2xl bg-secondary/50 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Description
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/80">
              {product.description}
            </p>
          </div>
        </motion.section>

        {/* Store information */}
        <motion.section
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: 0.65,
            delay: 0.08,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-800 via-emerald-700 to-lime-600 p-6 text-white shadow-xl shadow-emerald-950/15 sm:p-7"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-16 size-56 rounded-full bg-white/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-lime-300/20 blur-3xl"
          />
          <div
            aria-hidden
            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] backdrop-blur">
              <Store className="size-3.5" />
              Store information
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">
              {product.storeName}
            </h2>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/75">
              A verified GreenBasket local store. Every order is packed fresh
              and handed straight to our delivery riders.
            </p>

            <dl className="mt-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <dt className="flex items-center gap-2 text-white/70">
                  <BadgeCheck className="size-4" />
                  Store status
                </dt>
                <dd className="font-bold">Verified &amp; active</dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <dt className="flex items-center gap-2 text-white/70">
                  <Clock className="size-4" />
                  Delivery estimate
                </dt>
                <dd className="font-bold">Within 60 minutes</dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <dt className="flex items-center gap-2 text-white/70">
                  <ShieldCheck className="size-4" />
                  Freshness promise
                </dt>
                <dd className="font-bold">Guaranteed or it&apos;s free</dd>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <dt className="flex items-center gap-2 text-white/70">
                  <Package className="size-4" />
                  Products in store
                </dt>
                <dd className="font-bold">
                  {storeProductCount}{" "}
                  {storeProductCount === 1 ? "product" : "products"}
                </dd>
              </div>
            </dl>

            <Link
              href="/shop"
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-brand-deep shadow-lg shadow-emerald-950/15 transition-transform hover:-translate-y-0.5"
            >
              Browse the shop
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </motion.section>
      </div>

      <ProductReviewsSection
        productId={product.id}
        productName={product.name}
        fallbackRating={product.rating}
        fallbackCount={product.reviews}
        onReviewSubmitted={onRefresh}
      />

      {/* ------------------------- More from this store ----------------------- */}
      {related.length > 0 && (
        <section className="mt-10 sm:mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                <Sparkles className="size-3.5" />
                You might also like
              </span>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
                More from {product.storeName}
              </h2>
            </div>
            <Link href="/shop" className={secondaryButtonClass}>
              View all products
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {related.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.07} className="h-full">
                <ProductCard product={item} className="h-full" />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </DetailBackdrop>
  );
}
