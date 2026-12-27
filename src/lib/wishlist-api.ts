import { apiRequest } from "@/lib/api-client";

type WishlistResponse = {
  productIds?: unknown;
};

function normalizeProductIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

export async function fetchWishlist(signal?: AbortSignal): Promise<string[]> {
  const data = await apiRequest<WishlistResponse>("/api/customer/wishlist", { signal });
  return normalizeProductIds(data.productIds);
}

export async function saveWishlist(productIds: string[]): Promise<string[]> {
  const data = await apiRequest<WishlistResponse>("/api/customer/wishlist", {
    method: "PUT",
    json: { productIds },
  });
  return normalizeProductIds(data.productIds);
}

export async function addWishlistProduct(productId: string): Promise<string[]> {
  const data = await apiRequest<WishlistResponse>("/api/customer/wishlist", {
    method: "POST",
    json: { productId },
  });
  return normalizeProductIds(data.productIds);
}

export async function removeWishlistProduct(productId: string): Promise<string[]> {
  const data = await apiRequest<WishlistResponse>(
    `/api/customer/wishlist/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
  );
  return normalizeProductIds(data.productIds);
}

export async function clearServerWishlist(): Promise<string[]> {
  const data = await apiRequest<WishlistResponse>("/api/customer/wishlist", {
    method: "DELETE",
  });
  return normalizeProductIds(data.productIds);
}
