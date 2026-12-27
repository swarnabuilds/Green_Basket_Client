import { apiRequest } from "@/lib/api-client";
import type { Coupon, CouponValidationResult } from "@/lib/coupon-types";

export type CreateCouponInput = {
  code: string;
  title?: string;
  description?: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  expiresAt?: string | null;
  usageLimit?: number | null;
  active?: boolean;
};

export function getAdminCoupons(signal?: AbortSignal) {
  return apiRequest<{ coupons: Coupon[] }>("/api/admin/coupons", { signal });
}

export function createAdminCoupon(input: CreateCouponInput) {
  return apiRequest<{ coupon: Coupon; message?: string }>("/api/admin/coupons", {
    method: "POST",
    json: input,
  });
}

export function updateAdminCoupon(id: string, input: Partial<CreateCouponInput>) {
  return apiRequest<{ coupon: Coupon; message?: string }>(
    `/api/admin/coupons/${encodeURIComponent(id)}`,
    { method: "PATCH", json: input },
  );
}

export function validateCoupon(input: {
  code: string;
  subtotal: number;
  storeId?: string | null;
}) {
  return apiRequest<CouponValidationResult>("/api/customer/coupons/validate", {
    method: "POST",
    json: input,
  });
}
