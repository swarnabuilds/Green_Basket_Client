"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "greenbasket-wishlist-v1";
const EMPTY: string[] = [];

let snapshot: string[] = EMPTY;
let initialized = false;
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

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return EMPTY;
}

export function toggleWishlist(productId: string) {
  ensureInitialized();
  const exists = snapshot.includes(productId);
  commit(exists ? snapshot.filter((id) => id !== productId) : [...snapshot, productId]);
  return !exists;
}

export function addToWishlist(productId: string) {
  ensureInitialized();
  if (snapshot.includes(productId)) return false;
  commit([...snapshot, productId]);
  return true;
}

export function removeFromWishlist(productId: string) {
  ensureInitialized();
  if (!snapshot.includes(productId)) return;
  commit(snapshot.filter((id) => id !== productId));
}

export function clearWishlist() {
  ensureInitialized();
  commit([]);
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
