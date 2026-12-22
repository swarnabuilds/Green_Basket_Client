import { apiRequest } from "@/lib/api-client";
import type { Product } from "@/lib/products";

export type ApiProduct = Product & {
  slug: string;
  image: string | null;
  stock: number;
  discountedPrice: number | null;
  effectivePrice: number;
  storeId: string | null;
  storeName: string;
  active: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

/**
 * Loads the live product catalogue from the backend.
 */
export async function getProducts(signal?: AbortSignal) {
  const data = await apiRequest<{ products: ApiProduct[] }>("/api/products", {
    signal,
  });
  return data.products;
}

/**
 * Loads only the products in the cart. Accepts MongoDB ids or product slugs.
 */
export async function getProductsByIds(ids: string[], signal?: AbortSignal) {
  if (ids.length === 0) return [];
  const query = encodeURIComponent(ids.join(","));
  const data = await apiRequest<{ products: ApiProduct[] }>(
    `/api/products?ids=${query}`,
    { signal },
  );
  return data.products;
}
