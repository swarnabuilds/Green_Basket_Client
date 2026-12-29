"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";
import {
  refreshCart,
  useCart,
  useCartError,
  useCartStatus,
  useHydrated,
} from "@/lib/cart-store";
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
 * Turns the signed-in user's Atlas cart lines into live product details from
 * the backend. This keeps prices, stock, images and store names up to date.
 */
export function useCartProducts() {
  const lines = useCart();
  const cartStatus = useCartStatus();
  const cartError = useCartError();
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
        // Keep the already-loaded product map so a background refresh error
        // never replaces the visible cart with a full-page error or skeleton.
        setState((previous) => ({
          key: activeKey,
          products: previous.products,
          error: getErrorMessage(
            error,
            "We could not load the products in your cart.",
          ),
        }));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [hydrated, idsKey, activeKey]);

  const productError = state.key === activeKey ? state.error : null;
  const error = cartError ?? productError;
  const syncingProducts =
    Boolean(idsKey) && state.key !== activeKey && !productError;

  const cachedEntries: CartEntry[] = lines.flatMap((line) => {
    const product = state.products[line.productId];
    return product ? [{ product, quantity: line.quantity }] : [];
  });
  const loading =
    hydrated &&
    (cartStatus === "loading" ||
      (cartStatus !== "error" &&
        Boolean(idsKey) &&
        (state.key === "" || syncingProducts) &&
        cachedEntries.length === 0));
  const ready =
    hydrated &&
    cartStatus !== "loading" &&
    cartStatus !== "error" &&
    !loading;

  const entries: CartEntry[] = ready ? cachedEntries : [];

  // Don't label newly-added lines unavailable while their fresh product
  // details are still loading; keep the list stable during quantity/delete edits.
  const missing: MissingCartLine[] =
    ready && !productError && !syncingProducts
      ? lines
          .filter((line) => !state.products[line.productId])
          .map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
          }))
      : [];

  const refetch = useCallback(() => {
    setReloadKey((value) => value + 1);
    void refreshCart();
  }, []);

  return { entries, missing, loading, error, hydrated, refetch };
}
