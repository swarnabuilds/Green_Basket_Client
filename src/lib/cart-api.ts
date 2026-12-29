import { apiRequest } from "@/lib/api-client";

export type RemoteCartItem = {
  productId: string;
  quantity: number;
};

type CartResponse = {
  items?: unknown;
};

function normalizeCartItems(value: unknown): RemoteCartItem[] {
  if (!Array.isArray(value)) return [];

  const merged = new Map<string, number>();
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as { productId?: unknown; quantity?: unknown };
    const productId =
      typeof item.productId === "string" ? item.productId.trim() : "";
    const quantity = Number(item.quantity);
    if (!productId || !Number.isInteger(quantity) || quantity <= 0) continue;
    merged.set(
      productId,
      Math.min(99, (merged.get(productId) ?? 0) + quantity),
    );
  }

  return Array.from(merged, ([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

/** Loads the signed-in user's cart from MongoDB Atlas. */
export async function fetchCart(
  signal?: AbortSignal,
): Promise<RemoteCartItem[]> {
  const data = await apiRequest<CartResponse>("/api/customer/cart", { signal });
  return normalizeCartItems(data.items);
}

export async function addCartItem(
  productId: string,
  quantity = 1,
): Promise<RemoteCartItem[]> {
  const data = await apiRequest<CartResponse>("/api/customer/cart", {
    method: "POST",
    json: { productId, quantity },
  });
  return normalizeCartItems(data.items);
}

export async function updateCartItem(
  productId: string,
  quantity: number,
): Promise<RemoteCartItem[]> {
  const data = await apiRequest<CartResponse>(
    `/api/customer/cart/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      json: { quantity },
    },
  );
  return normalizeCartItems(data.items);
}

export async function removeCartItem(
  productId: string,
): Promise<RemoteCartItem[]> {
  const data = await apiRequest<CartResponse>(
    `/api/customer/cart/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
  );
  return normalizeCartItems(data.items);
}

export async function clearServerCart(): Promise<RemoteCartItem[]> {
  const data = await apiRequest<CartResponse>("/api/customer/cart", {
    method: "DELETE",
  });
  return normalizeCartItems(data.items);
}
