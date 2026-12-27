"use client";

import { useSyncExternalStore } from "react";
import type { DeliveryInfo } from "@/lib/order-types";

const DELIVERY_KEY = "greenbasket-delivery-v1";
const COUPON_KEY = "greenbasket-checkout-coupon-v1";
const CHANGE_EVENT = "greenbasket-checkout-storage";

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function readRaw(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

/** Saved after the Delivery Address Form is submitted, before Stripe checkout. */
export function saveDeliveryInfo(delivery: DeliveryInfo) {
  try {
    window.sessionStorage.setItem(DELIVERY_KEY, JSON.stringify(delivery));
  } catch {
    // Session storage can be unavailable in private browsing.
  }
  notify();
}

export function loadDeliveryInfo(): DeliveryInfo | null {
  return getDeliverySnapshot();
}

export function clearDeliveryInfo() {
  try {
    window.sessionStorage.removeItem(DELIVERY_KEY);
  } catch {
    // Ignore storage errors.
  }
  notify();
}

let deliveryCache: { raw: string; value: DeliveryInfo | null } = {
  raw: "",
  value: null,
};

export function getDeliverySnapshot(): DeliveryInfo | null {
  const raw = readRaw(DELIVERY_KEY);
  if (raw === deliveryCache.raw) return deliveryCache.value;
  let value: DeliveryInfo | null = null;
  try {
    const parsed = JSON.parse(raw) as Partial<DeliveryInfo>;
    if (
      typeof parsed.name === "string" &&
      typeof parsed.contactNumber === "string" &&
      typeof parsed.address === "string"
    ) {
      value = {
        name: parsed.name,
        contactNumber: parsed.contactNumber,
        address: parsed.address,
      };
    }
  } catch {
    value = null;
  }
  deliveryCache = { raw, value };
  return value;
}

function getServerDeliverySnapshot(): DeliveryInfo | null {
  return null;
}

export function useSavedDelivery(): DeliveryInfo | null {
  return useSyncExternalStore(
    subscribe,
    getDeliverySnapshot,
    getServerDeliverySnapshot,
  );
}

export function saveCheckoutCoupon(code: string) {
  try {
    window.sessionStorage.setItem(COUPON_KEY, code);
  } catch {
    // Ignore storage errors.
  }
  notify();
}

export function loadCheckoutCoupon(): string {
  return readRaw(COUPON_KEY);
}

export function clearCheckoutCoupon() {
  try {
    window.sessionStorage.removeItem(COUPON_KEY);
  } catch {
    // Ignore storage errors.
  }
  notify();
}

function getServerCouponSnapshot(): string {
  return "";
}

export function useSavedCoupon(): string {
  return useSyncExternalStore(
    subscribe,
    () => readRaw(COUPON_KEY),
    getServerCouponSnapshot,
  );
}
