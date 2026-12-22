"use client";

import { useSyncExternalStore } from "react";
import { getProduct, products, type Product } from "@/lib/products";

export type CartLine = {
  productId: string;
  quantity: number;
};

export type CartEntry = {
  product: Product;
  quantity: number;
};

const STORAGE_KEY = "greenbasket-cart-v1";
const EMPTY: CartLine[] = [];

let snapshot: CartLine[] = EMPTY;
let initialized = false;
const listeners = new Set<() => void>();

function sanitize(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return EMPTY;

  const validIds = new Set(products.map((product) => product.id));
  const merged = new Map<string, number>();

  for (const item of value) {
    if (!item || typeof item !== "object") continue;

    const productId = (item as { productId?: unknown }).productId;
    const quantity = (item as { quantity?: unknown }).quantity;

    if (typeof productId !== "string" || !validIds.has(productId)) continue;
    if (typeof quantity !== "number" || !Number.isFinite(quantity)) continue;

    const safeQuantity = Math.min(99, Math.floor(quantity));
    if (safeQuantity <= 0) continue;

    merged.set(
      productId,
      Math.min(99, (merged.get(productId) ?? 0) + safeQuantity),
    );
  }

  return Array.from(merged, ([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

function readStorage(): CartLine[] {
  if (typeof window === "undefined") return EMPTY;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function persist(next: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private mode, quota); keep in-memory state.
  }
}

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  snapshot = readStorage();
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: CartLine[]) {
  snapshot = next;
  persist(next);
  emit();
}

function subscribe(listener: () => void) {
  ensureInitialized();
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    snapshot = readStorage();
    emit();
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): CartLine[] {
  return snapshot;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY;
}

export function addToCart(productId: string, quantity = 1) {
  ensureInitialized();

  const existing = snapshot.find((line) => line.productId === productId);
  const next = existing
    ? snapshot.map((line) =>
        line.productId === productId
          ? { ...line, quantity: Math.min(99, line.quantity + quantity) }
          : line,
      )
    : [
        ...snapshot,
        { productId, quantity: Math.min(99, Math.max(1, Math.floor(quantity))) },
      ];

  commit(next);
}

export function updateQuantity(productId: string, quantity: number) {
  ensureInitialized();

  const next =
    quantity <= 0
      ? snapshot.filter((line) => line.productId !== productId)
      : snapshot.map((line) =>
          line.productId === productId
            ? { ...line, quantity: Math.min(99, Math.floor(quantity)) }
            : line,
        );

  commit(next);
}

export function removeFromCart(productId: string) {
  ensureInitialized();
  commit(snapshot.filter((line) => line.productId !== productId));
}

export function clearCart() {
  ensureInitialized();
  commit([]);
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function subscribeHydration() {
  return () => {};
}

export function useHydrated() {
  return useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
}

export function useCartCount() {
  return useCart().reduce((total, line) => total + line.quantity, 0);
}

export function getCartEntries(lines: CartLine[]): CartEntry[] {
  return lines.flatMap((line) => {
    const product = getProduct(line.productId);
    return product ? [{ product, quantity: line.quantity }] : [];
  });
}
