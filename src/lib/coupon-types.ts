export type CouponDiscountType = "percentage" | "fixed";

export type Coupon = {
  id: string;
  code: string;
  title?: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  expiresAt?: string | null;
  usageLimit?: number | null;
  usedCount?: number;
  active: boolean;
  createdAt?: string | null;
};

export type CouponValidationResult = {
  valid: boolean;
  coupon: Coupon;
  discountAmount: number;
  subtotal: number;
  totalAfterDiscount: number;
  message?: string;
};
