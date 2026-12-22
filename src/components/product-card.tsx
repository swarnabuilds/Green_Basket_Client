"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, Heart, Plus, Star, Store } from "lucide-react";
import { addToCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const [added, setAdded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const showImage = Boolean(product.image) && failedSrc !== product.image;

  const originalPrice = product.price;
  const unitPrice =
    product.effectivePrice ??
    (product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price
      ? product.discountedPrice
      : product.price);
  const discounted = unitPrice < originalPrice;

  const stock = product.stock;
  const outOfStock = stock !== undefined && stock <= 0;
  const lowStock =
    stock !== undefined && stock > 0 && stock <= 5 ? stock : null;

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart(product.id);
    setAdded(true);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card p-3 shadow-sm transition-shadow duration-300 hover:border-primary/30 hover:shadow-xl hover:shadow-emerald-950/10",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br",
          product.tint,
        )}
      >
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
                "absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105",
                outOfStock && "opacity-60 grayscale",
              )}
            />
          ) : (
            <span className="text-6xl drop-shadow-sm transition-transform duration-500 ease-out group-hover:-rotate-3 group-hover:scale-110 sm:text-7xl">
              {product.emoji}
            </span>
          )}
        </Link>

        {(outOfStock || product.badge) && (
          <span
            className={cn(
              "pointer-events-none absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur",
              outOfStock
                ? "bg-rose-600/90 text-white"
                : "bg-white/85 text-brand-deep",
            )}
          >
            {outOfStock ? "Out of stock" : product.badge}
          </span>
        )}

        <motion.button
          type="button"
          onClick={() => setSaved((value) => !value)}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
          aria-label={saved ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
          aria-pressed={saved}
          className={cn(
            "absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur transition-colors",
            saved ? "text-rose-500" : "text-muted-foreground hover:text-rose-500",
          )}
        >
          <Heart className={cn("size-4", saved && "fill-current")} />
        </motion.button>
      </div>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {product.category}
          </p>
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-foreground/80">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {product.rating > 0 ? product.rating.toFixed(1) : "New"}
          </span>
        </div>

        {product.storeName && (
          <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] font-semibold text-primary">
            <Store className="size-3 shrink-0" />
            <span className="truncate">{product.storeName}</span>
          </p>
        )}

        <h3 className="mt-1.5 text-base font-bold tracking-tight text-brand-deep">
          <Link
            href={`/product/${product.id}`}
            className="outline-none transition-colors hover:text-primary focus-visible:text-primary focus-visible:underline"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-4 flex items-end justify-between gap-3 pt-1">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <p className="text-lg font-extrabold tracking-tight text-brand-deep">
                {formatPrice(unitPrice)}
              </p>
              {discounted && (
                <span className="text-xs font-semibold text-muted-foreground line-through">
                  {formatPrice(originalPrice)}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-muted-foreground">
              per {product.unit}
              {lowStock !== null && (
                <span className="font-bold text-amber-600">
                  {" "}
                  · Only {lowStock} left
                </span>
              )}
            </p>
          </div>

          <motion.button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock}
            whileHover={outOfStock ? undefined : { scale: 1.04 }}
            whileTap={outOfStock ? undefined : { scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors active:scale-95",
              outOfStock
                ? "cursor-not-allowed bg-muted text-muted-foreground"
                : added
                  ? "bg-primary text-white"
                  : "bg-brand-deep text-white hover:bg-primary hover:shadow-lg hover:shadow-primary/25",
            )}
          >
            {outOfStock ? (
              "Sold out"
            ) : added ? (
              <>
                <Check className="size-4" />
                Added
              </>
            ) : (
              <>
                <Plus className="size-4" />
                Add
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
