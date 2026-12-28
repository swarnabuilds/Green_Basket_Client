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

export type ProductSearchParams = {
  search?: string;
  category?: string;
  storeId?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  onSale?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
};

export type ProductSearchFacets = {
  categories: { name: string; count: number }[];
  stores: {
    id?: string | null;
    storeId?: string | null;
    name: string;
    count: number;
  }[];
  priceRange: { min: number; max: number };
  summary: {
    totalProducts: number;
    totalStores: number;
    deals: number;
  };
};

export type ProductSearchResponse = {
  products: ApiProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  facets: ProductSearchFacets;
  filters: Record<string, unknown>;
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
 * Advanced catalogue search with server-side filtering, sorting and
 * pagination. Used by the shop page.
 */
export async function searchProducts(
  params: ProductSearchParams = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams();
  const {
    search,
    category,
    storeId,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    onSale,
    sort,
    page,
    limit,
  } = params;

  if (search?.trim()) query.set("search", search.trim());
  if (category && category !== "All") query.set("category", category);
  if (storeId?.trim()) query.set("storeId", storeId.trim());
  if (typeof minPrice === "number" && Number.isFinite(minPrice)) {
    query.set("minPrice", String(minPrice));
  }
  if (typeof maxPrice === "number" && Number.isFinite(maxPrice)) {
    query.set("maxPrice", String(maxPrice));
  }
  if (typeof minRating === "number" && Number.isFinite(minRating)) {
    query.set("minRating", String(minRating));
  }
  if (inStock) query.set("inStock", "true");
  if (onSale) query.set("onSale", "true");
  if (sort && sort !== "featured") query.set("sort", sort);
  if (typeof page === "number") query.set("page", String(page));
  if (typeof limit === "number") query.set("limit", String(limit));

  const suffix = query.toString();
  return apiRequest<ProductSearchResponse>(
    `/api/products${suffix ? `?${suffix}` : ""}`,
    { signal: signal ?? params.signal },
  );
}

export type ProductDetailResponse = {
  product: ApiProduct;
  related: ApiProduct[];
  store: { id: string; name: string; active: boolean } | null;
  storeProductCount: number;
};

/**
 * Loads a single product by MongoDB id or slug along with related items and
 * store metadata from the backend.
 */
export function getProductById(id: string, signal?: AbortSignal) {
  return apiRequest<ProductDetailResponse>(
    `/api/products/${encodeURIComponent(id)}`,
    { signal },
  );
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
