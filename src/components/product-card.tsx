"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Heart, Plus, Star } from "lucide-react";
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
  const timerRef = useRef<number | null>(null);

  const handleAdd = () => {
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
        <span className="text-6xl drop-shadow-sm transition-transform duration-500 ease-out group-hover:-rotate-3 group-hover:scale-110 sm:text-7xl">
          {product.emoji}
        </span>

        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-brand-deep shadow-sm backdrop-blur">
            {product.badge}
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
            "absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur transition-colors",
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
            {product.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mt-1.5 text-base font-bold tracking-tight text-brand-deep">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-4 flex items-end justify-between gap-3 pt-1">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-brand-deep">
              {formatPrice(product.price)}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              per {product.unit}
            </p>
          </div>

          <motion.button
            type="button"
            onClick={handleAdd}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors active:scale-95",
              added
                ? "bg-primary text-white"
                : "bg-brand-deep text-white hover:bg-primary hover:shadow-lg hover:shadow-primary/25",
            )}
          >
            {added ? (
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
