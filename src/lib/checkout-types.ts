import type { DeliveryInfo, Order } from "@/lib/order-types";

export type CheckoutPaymentMethod = "cod" | "stripe" | "bkash";

export type PaymentMethodsConfig = {
  cod: boolean;
  stripe: boolean;
  bkash: boolean;
  bkashCurrency?: string;
  bkashUsdToBdtRate?: number;
};

export type CheckoutCartItem = {
  productId: string;
  quantity: number;
  name?: string;
  price?: number;
};

export type CheckoutSessionInput = {
  items: CheckoutCartItem[];
  delivery: DeliveryInfo;
  couponCode?: string;
  paymentMethod?: CheckoutPaymentMethod | string;
  provider?: CheckoutPaymentMethod | string;
};

export type CheckoutSessionResponse = {
  /** URL to navigate to (Stripe/SSL hosted page, or /checkout/success for COD). */
  url: string;
  paymentUrl?: string;
  sessionId: string;
  orderId: string;
  orderNumber: string;
  provider: string;
  paymentMethod?: string;
  publishableKey?: string;
  transactionId?: string | null;
  order: Order;
};

export type PaymentRecord = {
  transactionId: string;
  /** Paid / Unpaid, matching the required payment status labels. */
  paymentStatus: "Paid" | "Unpaid";
  /** Machine-readable status stored alongside the label. */
  status: "paid" | "failed" | "pending" | "refunded";
  time: string;
  paidAt?: string | null;
  paymentTimestamp?: string | null;
  amount: number;
  currency: string;
  provider: string;
  stripeSessionId: string | null;
  orderId: string;
  orderNumber: string;
};

export type PaymentResultResponse = {
  order: Order;
  payment: PaymentRecord;
  message: string;
  outcome?: string;
  transactionId?: string;
  paymentStatus?: string;
  paymentStatusLabel?: string;
  paymentTimestamp?: string;
  paidAt?: string | null;
};

/** Validates the required delivery address form fields (matches Express). */
export function validateDeliveryInfo(
  value: unknown,
): { value: DeliveryInfo } | { error: string } {
  if (!value || typeof value !== "object") {
    return { error: "Please complete the delivery address form." };
  }

  const raw = value as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const contactNumber =
    typeof raw.contactNumber === "string" ? raw.contactNumber.trim() : "";
  const address = typeof raw.address === "string" ? raw.address.trim() : "";

  if (name.length < 2 || name.length > 80) {
    return { error: "Customer name must be between 2 and 80 characters." };
  }
  if (contactNumber.length < 6 || contactNumber.length > 20) {
    return { error: "Enter a valid contact number (6–20 characters)." };
  }
  if (!/^[0-9+\-\s()]+$/.test(contactNumber)) {
    return {
      error: "Contact number may only contain digits, spaces and + - ( ).",
    };
  }
  if (address.length < 10 || address.length > 300) {
    return {
      error: "Delivery address must be between 10 and 300 characters.",
    };
  }

  return { value: { name, contactNumber, address } };
}
