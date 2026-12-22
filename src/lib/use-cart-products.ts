"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";
import { useCart, useHydrated } from "@/lib/cart-store";
import { getProductsByIds, type ApiProduct } from "@/lib/product-api";

export type CartEntry = {
  product: ApiProduct;
  quantity: number;
};

export type MissingCartLine = {
  productId: string;
  quantity: number;
};

type ProductState = {
  key: string;
  products: Record<string, ApiProduct>;
  error: string | null;
};

/**
 * Turns the localStorage cart lines into live product details from the backend.
 * This keeps prices, stock, images and store names up to date.
 */
export function useCartProducts() {
  const lines = useCart();
  const hydrated = useHydrated();

  const idsKey = useMemo(
    () =>
      Array.from(new Set(lines.map((line) => line.productId)))
        .sort()
        .join(","),
    [lines],
  );

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<ProductState>({
    key: "",
    products: {},
    error: null,
  });

  const activeKey = `${idsKey}::${reloadKey}`;

  useEffect(() => {
    if (!hydrated || !idsKey) return;

    const controller = new AbortController();
    let cancelled = false;

    getProductsByIds(idsKey.split(","), controller.signal)
      .then((list) => {
        if (cancelled) return;
        const map: Record<string, ApiProduct> = {};
        for (const product of list) {
          map[product.id] = product;
          if (product.slug) map[product.slug] = product;
        }
        setState({ key: activeKey, products: map, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({
          key: activeKey,
          products: {},
          error: getErrorMessage(
            error,
            "We could not load the products in your cart.",
          ),
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [hydrated, idsKey, activeKey]);

  const error = state.key === activeKey ? state.error : null;
  const loading =
    hydrated && Boolean(idsKey) && state.key !== activeKey && !error;
  const ready =
    hydrated && (!idsKey || (state.key === activeKey && !state.error));

  const entries: CartEntry[] = ready
    ? lines.flatMap((line) => {
        const product = state.products[line.productId];
        return product ? [{ product, quantity: line.quantity }] : [];
      })
    : [];

  const missing: MissingCartLine[] = ready
    ? lines
        .filter((line) => !state.products[line.productId])
        .map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
        }))
    : [];

  const refetch = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  return { entries, missing, loading, error, hydrated, refetch };
}
