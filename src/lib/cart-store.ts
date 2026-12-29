"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { clearAuthTokenCache } from "@/lib/auth-token";
import {
  addCartItem,
  clearServerCart,
  fetchCart,
  removeCartItem,
  updateCartItem,
  type RemoteCartItem,
} from "@/lib/cart-api";

export type CartLine = {
  productId: string;
  quantity: number;
};

export type CartSyncStatus = "idle" | "loading" | "ready" | "error";

const EMPTY: CartLine[] = [];
const EMPTY_PENDING: string[] = [];

let snapshot: CartLine[] = EMPTY;
let pendingIds: string[] = EMPTY_PENDING;
let status: CartSyncStatus = "idle";
let errorMessage: string | null = null;
let activeUserId: string | null = null;
let version = 0;
let syncErrorHandler: ((error: unknown) => void) | null = null;
const listeners = new Set<() => void>();

function sanitize(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return EMPTY;

  const merged = new Map<string, number>();
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const productId = (item as { productId?: unknown }).productId;
    const quantity = (item as { quantity?: unknown }).quantity;
    if (typeof productId !== "string" || productId.trim().length === 0) {
      continue;
    }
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

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: CartLine[]) {
  snapshot = next;
  version += 1;
  emit();
}

function setPending(ids: string[], pending: boolean) {
  if (ids.length === 0) return;
  if (pending) {
    pendingIds = Array.from(new Set([...pendingIds, ...ids]));
  } else {
    const clear = new Set(ids);
    pendingIds = pendingIds.filter((id) => !clear.has(id));
  }
}

/**
 * Restores only the lines touched by a failed mutation, keeping any newer
 * changes made to other cart items intact.
 */
function restoreChangedLines(previous: CartLine[], changedIds: string[]) {
  const changed = new Set(changedIds);
  const previousById = new Map(
    previous.map((line) => [line.productId, line]),
  );
  const restored: CartLine[] = [];
  const seen = new Set<string>();

  for (const line of snapshot) {
    if (!changed.has(line.productId)) {
      restored.push(line);
    } else {
      const previousLine = previousById.get(line.productId);
      if (previousLine) restored.push(previousLine);
    }
    seen.add(line.productId);
  }

  for (const line of previous) {
    if (changed.has(line.productId) && !seen.has(line.productId)) {
      restored.push(line);
    }
  }
  return restored;
}

function setSyncState(nextStatus: CartSyncStatus, nextError: string | null) {
  status = nextStatus;
  errorMessage = nextError;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): CartLine[] {
  return snapshot;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY;
}

/**
 * Applies an optimistic cart change and mirrors it to MongoDB Atlas. If the
 * request fails, the previous basket is restored and the error is reported.
 */
function syncMutation(
  previous: CartLine[],
  next: CartLine[],
  run: () => Promise<RemoteCartItem[]>,
) {
  const previousById = new Map(
    previous.map((line) => [line.productId, line.quantity]),
  );
  const nextById = new Map(next.map((line) => [line.productId, line.quantity]));
  const changedIds = Array.from(
    new Set([...previousById.keys(), ...nextById.keys()]),
  ).filter((id) => previousById.get(id) !== nextById.get(id));

  const ownerUserId = activeUserId;
  setPending(changedIds, true);
  commit(next);
  const mutationVersion = version;

  void run()
    .then((serverItems) => {
      // Ignore stale responses when a newer change happened in the meantime.
      if (ownerUserId !== activeUserId) return;
      setPending(changedIds, false);
      if (version !== mutationVersion || pendingIds.length > 0) {
        emit();
        return;
      }
      commit(sanitize(serverItems));
    })
    .catch((error) => {
      if (ownerUserId !== activeUserId) return;
      setPending(changedIds, false);
      if (version === mutationVersion) {
        commit(previous);
      } else {
        commit(restoreChangedLines(previous, changedIds));
      }
      syncErrorHandler?.(error);
    });
}

/** Clears local cart state (used on logout before another account signs in). */
export function resetCart() {
  activeUserId = null;
  pendingIds = EMPTY_PENDING;
  errorMessage = null;
  status = "idle";
  commit(EMPTY);
}

/** Adds an item to the signed-in user's cart. Returns false for guests. */
export function addToCart(productId: string, quantity = 1): boolean {
  if (!activeUserId) return false;
  // Ignore duplicate clicks while this exact item is already saving.
  if (pendingIds.includes(productId)) return true;

  const safeQuantity = Math.max(1, Math.min(99, Math.floor(quantity) || 1));
  const existing = snapshot.find((line) => line.productId === productId);
  const next = existing
    ? snapshot.map((line) =>
        line.productId === productId
          ? {
              ...line,
              quantity: Math.min(99, line.quantity + safeQuantity),
            }
          : line,
      )
    : [...snapshot, { productId, quantity: safeQuantity }];

  syncMutation(snapshot, next, () => addCartItem(productId, safeQuantity));
  return true;
}

export function updateQuantity(productId: string, quantity: number) {
  if (!activeUserId || pendingIds.includes(productId)) return;

  const safeQuantity = Math.min(99, Math.floor(quantity));
  if (!Number.isFinite(safeQuantity)) return;

  const previous = snapshot;
  const next =
    safeQuantity <= 0
      ? snapshot.filter((line) => line.productId !== productId)
      : snapshot.map((line) =>
          line.productId === productId
            ? { ...line, quantity: safeQuantity }
            : line,
        );

  syncMutation(previous, next, () =>
    safeQuantity <= 0
      ? removeCartItem(productId)
      : updateCartItem(productId, safeQuantity),
  );
}

export function removeFromCart(productId: string) {
  if (!activeUserId || pendingIds.includes(productId)) return;

  const previous = snapshot;
  const next = snapshot.filter((line) => line.productId !== productId);
  syncMutation(previous, next, () => removeCartItem(productId));
}

/** Empties the cart both locally and in Atlas (used after payment succeeds). */
export function clearCart() {
  if (!activeUserId) {
    commit(EMPTY);
    return;
  }
  syncMutation(snapshot, EMPTY, () => clearServerCart());
}

/** Re-fetches the signed-in user's cart (for "Try again" buttons). */
export async function refreshCart() {
  const userId = activeUserId;
  if (!userId) return;

  setSyncState("loading", null);
  const startVersion = version;
  try {
    const items = sanitize(await fetchCart());
    if (activeUserId !== userId) return;
    status = "ready";
    errorMessage = null;
    if (version === startVersion) {
      snapshot = items;
      version += 1;
    }
    emit();
  } catch (error) {
    if (activeUserId !== userId) return;
    status = "error";
    errorMessage =
      error instanceof Error ? error.message : "Could not load your cart.";
    emit();
  }
}

/**
 * Loads the signed-in user's cart from Atlas whenever the account changes.
 * Logging out or switching accounts immediately clears all cart state and the
 * cached Bearer token so one user never sees another user's basket.
 */
export function useCartSync(
  userId?: string | null,
  onSyncError?: (error: unknown) => void,
) {
  const errorRef = useRef(onSyncError);
  const previousUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    errorRef.current = onSyncError;
  }, [onSyncError]);

  useEffect(() => {
    const nextUserId = userId ?? null;
    syncErrorHandler = (error) => errorRef.current?.(error);

    // Reset whenever the signed-in account changes (including logout).
    if (previousUserIdRef.current !== nextUserId) {
      previousUserIdRef.current = nextUserId;
      clearAuthTokenCache();
      activeUserId = nextUserId;
      pendingIds = EMPTY_PENDING;
      errorMessage = null;
      commit(EMPTY);
    }

    if (!nextUserId) {
      status = "idle";
      emit();
      return;
    }

    activeUserId = nextUserId;
    setSyncState("loading", null);

    const controller = new AbortController();
    let cancelled = false;
    const startVersion = version;

    fetchCart(controller.signal)
      .then((serverItems) => {
        if (cancelled || activeUserId !== nextUserId) return;
        const clean = sanitize(serverItems);
        // A mutation happened while the fetch was in flight; keep that state.
        if (version === startVersion) {
          snapshot = clean;
          version += 1;
        }
        status = "ready";
        errorMessage = null;
        emit();
      })
      .catch((error) => {
        if (cancelled || activeUserId !== nextUserId) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        status = "error";
        errorMessage =
          error instanceof Error
            ? error.message
            : "We could not load your basket right now.";
        emit();
        errorRef.current?.(error);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [userId]);
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useCartCount() {
  return useCart().reduce((total, line) => total + line.quantity, 0);
}

export function useCartStatus(): CartSyncStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => "idle" as const,
  );
}

export function useCartError(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => errorMessage,
    () => null,
  );
}

export function usePendingCartIds(): string[] {
  return useSyncExternalStore(
    subscribe,
    () => pendingIds,
    () => EMPTY_PENDING,
  );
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
