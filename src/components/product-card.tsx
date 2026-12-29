"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  BadgePercent,
  Check,
  Eye,
  Heart,
  Package,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { CartBurst, TiltPanel } from "@/components/motion-ui";
import { addToCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/products";
import { toggleWishlist, useIsWishlisted } from "@/lib/wishlist-store";
import { cn } from "@/lib/utils";

const LOW_STOCK_LIMIT = 5;

export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const reduce = useReducedMotion();
  const productNextPath = `/product/${encodeURIComponent(product.id)}`;
  const [added, setAdded] = useState(false);
  const [burst, setBurst] = useState(0);
  const saved = useIsWishlisted(product.id);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const showImage = Boolean(product.image) && failedSrc !== product.image;

  /* ------------------------------ Pricing ------------------------------- */
  const originalPrice = product.price;
  const payablePrice =
    product.effectivePrice !== undefined
      ? product.effectivePrice
      : product.discountedPrice !== null &&
          product.discountedPrice !== undefined &&
          product.discountedPrice > 0 &&
          product.discountedPrice < product.price
        ? product.discountedPrice
        : product.price;
  const discounted = payablePrice < originalPrice;
  const discountPercent =
    discounted && originalPrice > 0
      ? Math.round((1 - payablePrice / originalPrice) * 100)
      : 0;
  const savings = Math.max(0, originalPrice - payablePrice);

  /* ---------------------------- Availability ---------------------------- */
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

  const handleAdd = () => {
    if (outOfStock) return;
    if (!addToCart(product.id)) {
      toast({
        variant: "info",
        title: "Sign in to add items",
        description: "Sign in to keep your cart saved to your account.",
      });
      router.push(`/login?next=${encodeURIComponent(productNextPath)}`);
      return;
    }
    setAdded(true);
    setBurst((value) => value + 1);
    toast({
      variant: "success",
      title: "Added to cart",
      description: `${product.name} is now in your basket.`,
    });

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 1500);
  };

  const handleToggleWishlist = () => {
    const nextSaved = toggleWishlist(product.id);
    if (nextSaved === null) {
      toast({
        variant: "info",
        title: "Sign in to save items",
        description: "Sign in to keep a wishlist saved to your account.",
      });
      router.push(`/login?next=${encodeURIComponent(productNextPath)}`);
      return;
    }
    toast({
      variant: nextSaved ? "success" : "info",
      title: nextSaved ? "Saved to wishlist" : "Removed from wishlist",
      description: nextSaved
        ? `${product.name} was added to your wishlist.`
        : `${product.name} was removed from your wishlist.`,
    });
  };

  return (
    <TiltPanel className="h-full rounded-3xl" maxTilt={5}>
      <article
        className={cn(
          "group relative flex h-full flex-col rounded-3xl border border-border/70 bg-card p-3 shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-primary/30 hover:shadow-xl hover:shadow-emerald-950/10",
          className,
        )}
      >
        {/* --------------------------- Image stage --------------------------- */}
        <div
          className={cn(
            "relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br",
            product.tint,
          )}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -left-8 -top-8 size-28 rounded-full bg-white/40 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-10 -right-8 size-32 rounded-full bg-white/30 blur-2xl"
          />

          <Link
            href={`/product/${product.id}`}
            aria-label={`View details for ${product.name}`}
            className="absolute inset-0 z-0 flex items-center justify-center outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/40"
          >
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={product.image ?? "product-image"}
                src={product.image ?? undefined}
                alt={product.name}
                onError={() => setFailedSrc(product.image ?? null)}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:rotate-1 group-hover:scale-105",
                  outOfStock && "opacity-60 grayscale",
                )}
              />
            ) : (
              <motion.span
                className={cn(
                  "text-6xl drop-shadow-sm transition-transform duration-500 ease-out group-hover:-rotate-3 group-hover:scale-110 sm:text-7xl",
                  outOfStock && "opacity-60 grayscale",
                )}
                animate={reduce ? undefined : { y: [0, -6, 0] }}
                transition={{
                  duration: 4.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {product.emoji}
              </motion.span>
            )}
          </Link>

          {/* Glossy sheen sweep on hover */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-[5] -translate-x-[130%] skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-[900ms] ease-out group-hover:translate-x-[130%] motion-reduce:transition-none"
          />

          {/* Discount / product badge */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-3.75rem)] flex-wrap gap-1.5">
            {discounted ? (
              <motion.span
                initial={reduce ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg shadow-rose-500/25"
              >
                <BadgePercent className="size-3.5" />
                {discountPercent}% off
              </motion.span>
            ) : product.badge ? (
              <span className="rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-brand-deep shadow-sm backdrop-blur">
                {product.badge}
              </span>
            ) : null}
            {outOfStock && (
              <span className="rounded-full bg-rose-600/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur">
                Sold out
              </span>
            )}
          </div>

          {/* Favorite */}
          <motion.button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            aria-pressed={saved}
            whileHover={reduce ? undefined : { scale: 1.08 }}
            whileTap={reduce ? undefined : { scale: 0.82 }}
            className={cn(
              "absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur transition-colors duration-200",
              saved
                ? "text-rose-500"
                : "text-muted-foreground hover:text-rose-500",
            )}
          >
            <motion.span
              key={saved ? "saved" : "unsaved"}
              initial={reduce ? false : { scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 13 }}
              className="grid place-items-center"
            >
              <Heart className={cn("size-4", saved && "fill-current")} />
            </motion.span>
            <AnimatePresence>
              {saved && (
                <motion.span
                  key="heart-ring"
                  aria-hidden
                  initial={{ scale: 0.5, opacity: 0.75 }}
                  animate={{ scale: 2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400"
                />
              )}
            </AnimatePresence>
          </motion.button>

          {/* Store ribbon */}
          {product.storeName && (
            <span
              title={product.storeName}
              className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex max-w-[62%] items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep shadow-sm backdrop-blur"
            >
              <Store className="size-3 shrink-0 text-primary" />
              <span className="truncate">{product.storeName}</span>
            </span>
          )}

          {/* Rating */}
          <span className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-brand-deep/85 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur">
            <Star className="size-3 fill-amber-400 text-amber-400" />
            {product.rating > 0 ? product.rating.toFixed(1) : "New"}
          </span>
        </div>

        {/* ------------------------------ Body ------------------------------- */}
        <div className="flex flex-1 flex-col px-1 pb-1 pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-secondary/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-brand-deep">
              <span className="text-xs leading-none">{product.emoji}</span>
              <span className="truncate">{product.category}</span>
            </span>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold",
                availability.chip,
              )}
            >
              <span className={cn("size-1.5 rounded-full", availability.dot)} />
              {availability.label}
            </span>
          </div>

          <h3 className="mt-2.5 line-clamp-2 min-h-11 text-[15px] font-extrabold leading-snug tracking-tight text-brand-deep">
            <Link
              href={`/product/${product.id}`}
              className="outline-none transition-colors hover:text-primary focus-visible:text-primary focus-visible:underline"
            >
              {product.name}
            </Link>
          </h3>

          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Package className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="line-clamp-2" title={product.unit}>
              Unit:{" "}
              <span className="font-bold text-foreground/80">
                {product.unit}
              </span>
            </span>
          </p>

          {/* Price + discount */}
          <div className="mt-3.5 flex flex-wrap items-end justify-between gap-x-2 gap-y-1 border-t border-dashed border-border/70 pt-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {discounted ? "Discounted price" : "Regular price"}
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="text-xl font-extrabold tracking-tight text-brand-deep">
                  {formatPrice(payablePrice)}
                </span>
                {discounted && (
                  <span className="text-xs font-semibold text-muted-foreground line-through">
                    {formatPrice(originalPrice)}
                  </span>
                )}
              </div>
            </div>

            {discounted ? (
              <span className="mb-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-1 text-[10px] font-extrabold text-rose-600">
                <BadgePercent className="size-3" />
                Save {formatPrice(savings)}
              </span>
            ) : (
              <span className="mb-0.5 inline-flex shrink-0 items-center rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-muted-foreground">
                No discount
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="mt-auto grid grid-cols-2 gap-2 pt-3.5">
            <Link
              href={`/product/${product.id}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-bold text-brand-deep transition-all hover:border-primary/40 hover:bg-secondary hover:shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <Eye className="size-3.5 shrink-0 text-primary" />
              View Details
            </Link>

            <div className="relative">
              <motion.button
                type="button"
                onClick={handleAdd}
                disabled={outOfStock}
                whileHover={
                  reduce || outOfStock ? undefined : { y: -1.5 }
                }
                whileTap={
                  reduce || outOfStock ? undefined : { scale: 0.95 }
                }
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className={cn(
                  "btn-add-cart inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
                  outOfStock
                    ? "cursor-not-allowed bg-muted text-muted-foreground"
                    : added
                      ? "is-added text-white"
                      : "text-white",
                )}
              >
                {outOfStock ? (
                  "Sold Out"
                ) : (
                  <AnimatePresence mode="popLayout" initial={false}>
                    {added ? (
                      <motion.span
                        key="added"
                        initial={{ y: 14, opacity: 0, scale: 0.8 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: -14, opacity: 0, scale: 0.8 }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 26,
                        }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span className="added-check grid size-4 place-items-center rounded-full bg-white/25">
                          <Check className="size-3" />
                        </span>
                        Added
                      </motion.span>
                    ) : (
                      <motion.span
                        key="add"
                        initial={{ y: 14, opacity: 0, scale: 0.8 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: -14, opacity: 0, scale: 0.8 }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 26,
                        }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <ShoppingBag className="size-4" />
                        Add to Cart
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </motion.button>
              <CartBurst burstKey={burst} />
            </div>
          </div>
        </div>
      </article>
    </TiltPanel>
  );
}
