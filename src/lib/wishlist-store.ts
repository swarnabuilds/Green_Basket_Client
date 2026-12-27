"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  addWishlistProduct,
  clearServerWishlist,
  fetchWishlist,
  removeWishlistProduct,
  saveWishlist,
} from "@/lib/wishlist-api";

const STORAGE_KEY = "greenbasket-wishlist-v1";
const EMPTY: string[] = [];

let snapshot: string[] = EMPTY;
let initialized = false;
let version = 0;
let activeUserId: string | null = null;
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

function readStorage(): string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function persist(next: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep in-memory state when storage is unavailable.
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

function commit(next: string[]) {
  snapshot = next;
  version += 1;
  persist(next);
  emit();
}

function subscribe(listener: () => void) {
  ensureInitialized();
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    snapshot = readStorage();
    version += 1;
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return EMPTY;
}

/**
 * Mirrors an optimistic local change to the backend when signed in.
 * On failure, rolls back the local change if nothing else changed since.
 */
function syncMutation(
  previous: string[],
  next: string[],
  run: () => Promise<string[]>,
) {
  if (!activeUserId) return;

  void run()
    .then((serverIds) => {
      if (snapshot !== next) return;
      const canonical = sanitize(serverIds);
      const same =
        canonical.length === next.length &&
        canonical.every((id) => next.includes(id));
      if (!same) commit(canonical);
    })
    .catch((error) => {
      if (snapshot === next) commit(previous);
      syncErrorHandler?.(error);
    });
}

export function toggleWishlist(productId: string) {
  ensureInitialized();
  const exists = snapshot.includes(productId);
  const previous = snapshot;
  const next = exists
    ? snapshot.filter((id) => id !== productId)
    : [...snapshot, productId];
  commit(next);
  syncMutation(previous, next, () =>
    exists ? removeWishlistProduct(productId) : addWishlistProduct(productId),
  );
  return !exists;
}

export function addToWishlist(productId: string) {
  ensureInitialized();
  if (snapshot.includes(productId)) return false;
  const previous = snapshot;
  const next = [...snapshot, productId];
  commit(next);
  syncMutation(previous, next, () => addWishlistProduct(productId));
  return true;
}

export function removeFromWishlist(productId: string) {
  ensureInitialized();
  if (!snapshot.includes(productId)) return;
  const previous = snapshot;
  const next = snapshot.filter((id) => id !== productId);
  commit(next);
  syncMutation(previous, next, () => removeWishlistProduct(productId));
}

export function clearWishlist() {
  ensureInitialized();
  const previous = snapshot;
  const next: string[] = [];
  commit(next);
  syncMutation(previous, next, () => clearServerWishlist());
}

/**
 * Keeps the local wishlist in sync with the signed-in account's MongoDB record.
 * Guests continue to use localStorage; signing in merges guest picks into the
 * account once, while switching accounts loads only the new account's list.
 */
export function useWishlistSync(
  userId?: string | null,
  onSyncError?: (error: unknown) => void,
) {
  const errorRef = useRef(onSyncError);
  const stateRef = useRef<{ previousUserId: string | null }>({
    previousUserId: null,
  });

  useEffect(() => {
    errorRef.current = onSyncError;
  }, [onSyncError]);

  useEffect(() => {
    activeUserId = userId ?? null;
    syncErrorHandler = (error) => errorRef.current?.(error);

    if (!userId) return;

    const controller = new AbortController();
    let cancelled = false;
    const startVersion = version;
    const previousUserId = stateRef.current.previousUserId;
    stateRef.current.previousUserId = userId;

    (async () => {
      const serverIds = await fetchWishlist(controller.signal);
      if (cancelled) return;

      const localIds = snapshot;
      const shouldMerge = previousUserId === null && localIds.length > 0;
      const merged = shouldMerge
        ? sanitize([...serverIds, ...localIds])
        : serverIds;

      if (version !== startVersion) {
        // A click happened while the initial fetch was in flight; those
        // mutations already synced to the backend, so preserve local state.
        if (shouldMerge) {
          const latest = sanitize([...snapshot, ...serverIds]);
          if (latest.length !== snapshot.length) commit(latest);
        }
        return;
      }

      if (shouldMerge && (merged.length !== serverIds.length || merged.some((id) => !serverIds.includes(id)))) {
        const saved = await saveWishlist(merged);
        if (cancelled) return;
        commit(saved);
      } else {
        commit(merged);
      }
    })().catch((error) => {
      if (cancelled || (error instanceof DOMException && error.name === "AbortError")) {
        return;
      }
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
