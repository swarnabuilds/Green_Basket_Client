"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  addWishlistProduct,
  clearServerWishlist,
  fetchWishlist,
  removeWishlistProduct,
} from "@/lib/wishlist-api";

export type WishlistSyncStatus = "idle" | "loading" | "ready" | "error";

const EMPTY: string[] = [];
const EMPTY_PENDING: string[] = [];

let snapshot: string[] = EMPTY;
let pendingIds: string[] = EMPTY_PENDING;
let status: WishlistSyncStatus = "idle";
let errorMessage: string | null = null;
let activeUserId: string | null = null;
let version = 0;
let syncErrorHandler: ((error: unknown) => void) | null = null;
const listeners = new Set<() => void>();

function sanitize(value: unknown): string[] {
  if (!Array.isArray(value)) return EMPTY;
  const seen = new Set<string>();
  const next: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return next;
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: string[]) {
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

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return EMPTY;
}

/**
 * Applies an optimistic wishlist change and mirrors it to MongoDB Atlas.
 * On failure the previous list is restored and the error is reported.
 */
function syncMutation(
  previous: string[],
  next: string[],
  run: () => Promise<string[]>,
) {
  const previousSet = new Set(previous);
  const nextSet = new Set(next);
  const changedIds = Array.from(new Set([...previous, ...next])).filter(
    (id) => previousSet.has(id) !== nextSet.has(id),
  );
  const ownerUserId = activeUserId;

  setPending(changedIds, true);
  commit(next);
  const mutationVersion = version;

  void run()
    .then((serverIds) => {
      if (ownerUserId !== activeUserId) return;
      setPending(changedIds, false);
      if (version !== mutationVersion || pendingIds.length > 0) {
        emit();
        return;
      }
      commit(sanitize(serverIds));
    })
    .catch((error) => {
      if (ownerUserId !== activeUserId) return;
      setPending(changedIds, false);
      if (version === mutationVersion) {
        commit(previous);
      } else {
        // Restore only the items changed by this failed mutation, leaving
        // newer changes to other wishlist items untouched.
        const changed = new Set(changedIds);
        const kept = snapshot.filter((id) => !changed.has(id));
        const restored = previous.filter((id) => changed.has(id));
        commit([...kept, ...restored]);
      }
      syncErrorHandler?.(error);
    });
}

/** Clears local wishlist state (used on logout / account switch). */
export function resetWishlist() {
  activeUserId = null;
  pendingIds = EMPTY_PENDING;
  status = "idle";
  errorMessage = null;
  commit(EMPTY);
}

/**
 * Toggles an item for the signed-in user. Returns the new saved state, or
 * `null` when nobody is signed in (guests have no persisted wishlist).
 */
export function toggleWishlist(productId: string): boolean | null {
  if (!activeUserId) return null;
  // Ignore duplicate taps on the same heart while its request is in flight.
  if (pendingIds.includes(productId)) return snapshot.includes(productId);

  const exists = snapshot.includes(productId);
  const previous = snapshot;
  const next = exists
    ? snapshot.filter((id) => id !== productId)
    : [...snapshot, productId];

  syncMutation(previous, next, () =>
    exists ? removeWishlistProduct(productId) : addWishlistProduct(productId),
  );
  return !exists;
}

export function addToWishlist(productId: string): boolean {
  if (
    !activeUserId ||
    snapshot.includes(productId) ||
    pendingIds.includes(productId)
  ) {
    return false;
  }

  const previous = snapshot;
  const next = [...snapshot, productId];
  syncMutation(previous, next, () => addWishlistProduct(productId));
  return true;
}

export function removeFromWishlist(productId: string) {
  if (
    !activeUserId ||
    !snapshot.includes(productId) ||
    pendingIds.includes(productId)
  ) {
    return;
  }

  const previous = snapshot;
  const next = snapshot.filter((id) => id !== productId);
  syncMutation(previous, next, () => removeWishlistProduct(productId));
}

export function clearWishlist() {
  if (!activeUserId || pendingIds.length > 0) return;

  const previous = snapshot;
  syncMutation(previous, [], () => clearServerWishlist());
}

/** Re-fetches the signed-in user's wishlist (for "Try again" buttons). */
export async function refreshWishlist() {
  const userId = activeUserId;
  if (!userId) return;

  status = "loading";
  errorMessage = null;
  emit();
  const startVersion = version;

  try {
    const ids = sanitize(await fetchWishlist());
    if (activeUserId !== userId) return;
    status = "ready";
    errorMessage = null;
    if (version === startVersion) {
      snapshot = ids;
      version += 1;
    }
    emit();
  } catch (error) {
    if (activeUserId !== userId) return;
    status = "error";
    errorMessage =
      error instanceof Error ? error.message : "Could not load your wishlist.";
    emit();
  }
}

/**
 * Loads ONLY the signed-in user's wishlist from Atlas whenever the account
 * changes. Signing out or switching accounts clears all wishlist state and the
 * cached session token immediately.
 */
export function useWishlistSync(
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

    if (previousUserIdRef.current !== nextUserId) {
      previousUserIdRef.current = nextUserId;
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
    status = "loading";
    errorMessage = null;
    emit();

    const controller = new AbortController();
    let cancelled = false;
    const startVersion = version;

    fetchWishlist(controller.signal)
      .then((serverIds) => {
        if (cancelled || activeUserId !== nextUserId) return;
        const clean = sanitize(serverIds);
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
            : "We could not load your wishlist right now.";
        emit();
        errorRef.current?.(error);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [userId]);
}

export function useWishlist() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useWishlistCount() {
  return useWishlist().length;
}

export function useIsWishlisted(productId: string) {
  return useWishlist().includes(productId);
}

export function useWishlistStatus(): WishlistSyncStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => "idle" as const,
  );
}

export function useWishlistError(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => errorMessage,
    () => null,
  );
}

export function usePendingWishlistIds(): string[] {
  return useSyncExternalStore(
    subscribe,
    () => pendingIds,
    () => EMPTY_PENDING,
  );
}
