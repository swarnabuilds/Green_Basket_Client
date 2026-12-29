"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Heart,
  Loader2,
  LogIn,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  ProductThumb,
  formatPrice,
} from "@/components/dashboard/shared";
import { ProductGridSkeleton } from "@/components/system-states";
import { useToast } from "@/components/toast-provider";
import { authClient } from "@/lib/auth-client";
import { getProductsByIds, type ApiProduct } from "@/lib/product-api";
import { addToCart } from "@/lib/cart-store";
import {
  clearWishlist,
  refreshWishlist,
  removeFromWishlist,
  usePendingWishlistIds,
  useWishlist,
  useWishlistError,
  useWishlistStatus,
} from "@/lib/wishlist-store";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

export default function WishlistPage() {
  const ids = useWishlist();
  const pendingIds = usePendingWishlistIds();
  const wishlistStatus = useWishlistStatus();
  const wishlistError = useWishlistError();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const router = useRouter();
  const { toast } = useToast();

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (ids.length === 0) return [] as ApiProduct[];
      return getProductsByIds(ids, signal);
    },
    [ids],
  );

  const {
    data,
    error: loadError,
    loading,
    refetch,
  } = useAsyncData(load, "We could not load your wishlist products.");

  const error = wishlistError ?? loadError;
  const syncingWishlist =
    Boolean(session?.user) &&
    (wishlistStatus === "idle" || wishlistStatus === "loading");
  const loadingWishlist = sessionPending || syncingWishlist || (loading && !data);
  const loadedProducts = useMemo(() => data ?? [], [data]);
  // Filter against the live wishlist ids immediately so an optimistically
  // removed card disappears without waiting for the catalogue refetch.
  const products = useMemo(
    () =>
      loadedProducts.filter(
        (product) =>
          ids.includes(product.id) ||
          (Boolean(product.slug) && ids.includes(product.slug as string)),
      ),
    [loadedProducts, ids],
  );
  const missingIds = ids.filter(
    (id) => !loadedProducts.some((p) => p.id === id || p.slug === id),
  );

  const handleRetry = () => {
    void refreshWishlist();
    refetch();
  };

  const handleAddToCart = (product: ApiProduct) => {
    if (!addToCart(product.id)) {
      toast({
        variant: "info",
        title: "Sign in required",
        description: "Please sign in to add items to your cart.",
      });
      router.push(`/login?next=${encodeURIComponent("/wishlist")}`);
      return;
    }
    toast({
      variant: "success",
      title: "Added to cart",
      description: `${product.name} is ready in your basket.`,
    });
  };

  const handleRemove = (id: string, name: string) => {
    if (pendingIds.includes(id)) return;
    removeFromWishlist(id);
    toast({
      variant: "info",
      title: "Removed from wishlist",
      description: `${name} was removed.`,
    });
  };

  const clearingWishlist = pendingIds.length > 0;

  return (
    <div className="relative overflow-hidden pb-16 sm:pb-20">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-40" />
        <div className="absolute -left-20 top-10 size-72 rounded-full bg-rose-200/35 blur-3xl" />
        <div className="absolute right-0 top-40 size-80 rounded-full bg-lime-200/30 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-rose-600">
              <Heart className="size-3.5 fill-current" />
              Your wishlist
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Saved fresh picks
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Keep the groceries you love in one place. When you&apos;re ready,
              move them straight into your basket.
            </p>
          </div>
          {ids.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-brand-deep">
                {ids.length} saved {ids.length === 1 ? "item" : "items"}
              </span>
              <button
                type="button"
                disabled={clearingWishlist}
                onClick={() => {
                  if (clearingWishlist) return;
                  clearWishlist();
                  toast({
                    variant: "info",
                    title: "Wishlist cleared",
                    description: "All saved items were removed.",
                  });
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:cursor-wait disabled:opacity-60"
              >
                {clearingWishlist ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="mt-8">
          {loadingWishlist ? (
            <ProductGridSkeleton count={4} />
          ) : !session?.user ? (
            <EmptyState
              icon={LogIn}
              eyebrow="Sign in required"
              title="Sign in to see your wishlist"
              description="Your saved products are stored securely in your GreenBasket account. Sign in to view and manage your wishlist on any device."
              action={
                <Link
                  href="/login?next=%2Fwishlist"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
                >
                  Sign in to continue
                  <ArrowRight className="size-4" />
                </Link>
              }
            />
          ) : ids.length === 0 ? (
            <EmptyState
              icon={Heart}
              eyebrow="Wishlist"
              title="Your wishlist is empty"
              description="Save products you love by tapping the heart. They'll be waiting here when you're ready to shop."
              action={
                <Link
                  href="/shop"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
                >
                  Discover fresh picks
                  <ArrowRight className="size-4" />
                </Link>
              }
            />
          ) : error && !data ? (
            <ErrorState
              title="Could not load wishlist"
              message={error}
              onRetry={handleRetry}
              showNavigation
            />
          ) : (
            <>
              <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {products.map((product, index) => {
                    const price =
                      product.effectivePrice ??
                      product.discountedPrice ??
                      product.price;
                    const onSale = price < product.price;
                    const outOfStock = (product.stock ?? 0) <= 0;
                    const removing = pendingIds.includes(product.id);
                    return (
                      <motion.article
                        key={product.id}
                        layout
                        initial={{ opacity: 0, y: 24, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{
                          type: "spring",
                          stiffness: 280,
                          damping: 26,
                          delay: Math.min(index, 6) * 0.04,
                        }}
                        className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-border/70 bg-card/90 shadow-sm backdrop-blur transition-shadow hover:shadow-xl hover:shadow-emerald-950/5"
                      >
                        <div
                          className={cn(
                            "relative aspect-[4/3] overflow-hidden bg-gradient-to-br",
                            product.tint,
                          )}
                        >
                          <div
                            aria-hidden
                            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
                          />
                          <ProductThumb
                            image={product.image}
                            emoji={product.emoji}
                            tint={product.tint}
                            alt={product.name}
                            className="absolute inset-0 size-full bg-transparent"
                            emojiClassName="text-7xl drop-shadow-sm transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3 sm:text-8xl"
                          />
                          <button
                            type="button"
                            disabled={removing}
                            onClick={() => handleRemove(product.id, product.name)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            aria-busy={removing}
                            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-rose-500 shadow-sm backdrop-blur transition-transform hover:scale-105 disabled:cursor-wait disabled:opacity-70"
                          >
                            {removing ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Heart className="size-4 fill-current" />
                            )}
                          </button>
                          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep backdrop-blur">
                              {product.category}
                            </span>
                            {onSale && (
                              <span className="rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-extrabold text-white">
                                Sale
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                                {product.storeName || "GreenBasket"}
                              </p>
                              <h2 className="mt-1 line-clamp-2 text-lg font-extrabold tracking-tight text-brand-deep">
                                {product.name}
                              </h2>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-extrabold text-brand-deep">
                                {formatPrice(price)}
                              </p>
                              {onSale && (
                                <p className="text-xs font-semibold text-muted-foreground line-through">
                                  {formatPrice(product.price)}
                                </p>
                              )}
                            </div>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {product.description}
                          </p>

                          <div className="mt-auto flex items-center gap-2 pt-5">
                            <button
                              type="button"
                              disabled={outOfStock}
                              onClick={() => handleAddToCart(product)}
                              className={cn(
                                "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition-all",
                                outOfStock
                                  ? "cursor-not-allowed bg-muted text-muted-foreground"
                                  : "bg-brand-deep text-white shadow-lg shadow-emerald-950/10 hover:-translate-y-0.5 hover:bg-primary",
                              )}
                            >
                              <ShoppingBag className="size-4" />
                              {outOfStock ? "Out of stock" : "Add to cart"}
                            </button>
                            <Link
                              href={`/product/${encodeURIComponent(product.id)}`}
                              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                            >
                              View
                              <ArrowRight className="size-3.5" />
                            </Link>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {missingIds.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                  <p className="flex items-center gap-2">
                    <Sparkles className="size-4 text-amber-600" />
                    {missingIds.length} saved {missingIds.length === 1 ? "item is" : "items are"} not
                    available in the live catalogue right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      for (const id of missingIds) removeFromWishlist(id);
                      toast({
                        variant: "info",
                        title: "Wishlist updated",
                        description: "Unavailable saved items were removed.",
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-4 py-2 font-bold text-white hover:bg-amber-800"
                  >
                    <X className="size-3.5" />
                    Remove unavailable
                  </button>
                </div>
              )}

              {products.length === 0 && missingIds.length > 0 && (
                <EmptyState
                  className="mt-6"
                  icon={ShoppingBasket}
                  title="Saved items are unavailable"
                  description="The products you saved are no longer in the live catalogue."
                  action={
                    <Link
                      href="/shop"
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white hover:bg-primary"
                    >
                      Browse shop <ArrowRight className="size-4" />
                    </Link>
                  }
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
