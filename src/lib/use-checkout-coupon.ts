"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { postCheckoutJson } from "@/lib/checkout-client";
import type { CouponValidationResult } from "@/lib/coupon-types";
import {
  clearCheckoutCoupon,
  saveCheckoutCoupon,
  useSavedCoupon,
} from "@/lib/checkout-delivery";
import { formatPrice } from "@/lib/format";

export function useCheckoutCoupon(subtotal: number, storeId?: string | null) {
  const { toast } = useToast();
  const savedCoupon = useSavedCoupon();
  const [couponCode, setCouponCode] = useState(savedCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastValidated = useRef("");

  // Re-validate a coupon applied on the delivery step when reaching the
  // payment step, and whenever the basket subtotal changes.
  useEffect(() => {
    if (!savedCoupon || subtotal <= 0) return;
    const key = `${savedCoupon}:${subtotal}:${storeId || ""}`;
    if (lastValidated.current === key) return;
    lastValidated.current = key;

    let cancelled = false;
    void Promise.resolve().then(async () => {
      try {
        const result = await postCheckoutJson<CouponValidationResult>(
          "/api/checkout/coupon/validate",
          { code: savedCoupon, subtotal, storeId },
        );
        if (cancelled) return;
        if (result.valid) {
          setAppliedCoupon(result);
          setCouponCode(result.coupon.code);
          setError(null);
        } else {
          setAppliedCoupon(null);
          clearCheckoutCoupon();
          setError(result.message || "Your coupon is no longer valid.");
        }
      } catch {
        // The server validates the coupon again when creating the payment.
      }
    });

    return () => {
      cancelled = true;
    };
  }, [savedCoupon, subtotal, storeId]);

  // A coupon is only active for the current basket subtotal.
  const activeCoupon =
    appliedCoupon && appliedCoupon.subtotal === subtotal ? appliedCoupon : null;

  const apply = useCallback(async () => {
    const code = couponCode.trim().toUpperCase();
    setError(null);
    if (!code) {
      setError("Enter a coupon code to apply.");
      return false;
    }
    setLoading(true);
    try {
      const result = await postCheckoutJson<CouponValidationResult>(
        "/api/checkout/coupon/validate",
        { code, subtotal, storeId },
      );
      if (!result.valid) {
        setAppliedCoupon(null);
        clearCheckoutCoupon();
        setError(result.message || "This coupon is not valid.");
        return false;
      }
      setAppliedCoupon(result);
      setCouponCode(result.coupon.code);
      saveCheckoutCoupon(result.coupon.code);
      toast({
        variant: "success",
        title: "Coupon applied",
        description: `${result.coupon.code} saved ${formatPrice(result.discountAmount)}.`,
      });
      return true;
    } catch (err) {
      setAppliedCoupon(null);
      setError(getErrorMessage(err, "We could not validate this coupon."));
      return false;
    } finally {
      setLoading(false);
    }
  }, [couponCode, subtotal, storeId, toast]);

  const clear = useCallback(() => {
    setCouponCode("");
    setAppliedCoupon(null);
    setError(null);
    clearCheckoutCoupon();
  }, []);

  return {
    couponCode,
    setCouponCode,
    appliedCoupon: activeCoupon,
    loading,
    error,
    apply,
    clear,
  };
}
