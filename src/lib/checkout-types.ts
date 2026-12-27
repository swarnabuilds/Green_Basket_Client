import type { DeliveryInfo, Order } from "@/lib/order-types";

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
};

export type CheckoutSessionResponse = {
  url: string;
  sessionId: string;
  orderId: string;
  orderNumber: string;
  provider: "stripe";
  publishableKey: string;
  order: Order;
};

export type PaymentRecord = {
  transactionId: string;
  /** Paid / Unpaid, matching the required payment status labels. */
  paymentStatus: "Paid" | "Unpaid";
  /** Machine-readable status stored alongside the label. */
  status: "paid" | "failed" | "pending" | "refunded";
  time: string;
  amount: number;
  currency: string;
  provider: "stripe";
  stripeSessionId: string | null;
  orderId: string;
  orderNumber: string;
};

export type PaymentResultResponse = {
  order: Order;
  payment: PaymentRecord;
  message: string;
};

/** Validates the required delivery address form fields. */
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
  if (contactNumber.length < 7 || contactNumber.length > 25) {
    return { error: "Enter a valid contact number (7–25 characters)." };
  }
  if (!/^[+\d()\s-]+$/.test(contactNumber)) {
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
