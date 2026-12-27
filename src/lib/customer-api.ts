import { apiRequest } from "@/lib/api-client";
import type {
  DashboardProfile,
  DeliveryInfo,
  Order,
  OrderStatus,
  PaymentStatus,
} from "@/lib/order-types";

export type CustomerOverview = {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalSpent: number;
  };
  recentOrders: Order[];
};

export type CheckoutInput = {
  items: { productId: string; quantity: number }[];
  delivery: DeliveryInfo;
  couponCode?: string;
};

export type CheckoutResponse = {
  order: Order;
  paymentUrl: string;
  provider: "demo" | "stripe" | string;
};

export function getCustomerOverview(signal?: AbortSignal) {
  return apiRequest<CustomerOverview>("/api/customer/overview", { signal });
}

export function getCustomerOrders(signal?: AbortSignal) {
  return apiRequest<{ orders: Order[] }>("/api/customer/orders", { signal });
}

export function getCustomerOrder(id: string, signal?: AbortSignal) {
  return apiRequest<{ order: Order }>(
    `/api/customer/orders/${encodeURIComponent(id)}`,
    { signal },
  );
}

export function cancelCustomerOrder(id: string) {
  return apiRequest<{ order: Order; message: string }>(
    `/api/customer/orders/${encodeURIComponent(id)}/cancel`,
    { method: "PATCH" },
  );
}

export function getCustomerProfile(signal?: AbortSignal) {
  return apiRequest<{ user: DashboardProfile }>("/api/customer/profile", {
    signal,
  });
}

export function updateCustomerProfile(input: {
  name?: string;
  email?: string;
  image?: string | null;
}) {
  return apiRequest<{ user: DashboardProfile; message: string }>(
    "/api/customer/profile",
    { method: "PATCH", json: input },
  );
}

export function createCheckoutOrder(input: CheckoutInput) {
  return apiRequest<CheckoutResponse>("/api/customer/checkout", {
    method: "POST",
    json: input,
  });
}

export function completeOrderPayment(orderId: string, sessionId?: string) {
  return apiRequest<{ order: Order; message: string }>(
    `/api/customer/orders/${encodeURIComponent(orderId)}/payment/complete`,
    { method: "POST", json: sessionId ? { sessionId } : {} },
  );
}

export function failOrderPayment(orderId: string) {
  return apiRequest<{ order: Order; message: string }>(
    `/api/customer/orders/${encodeURIComponent(orderId)}/payment/fail`,
    { method: "POST", json: {} },
  );
}

export function cancelOrderPayment(orderId: string) {
  return apiRequest<{ order: Order; message: string }>(
    `/api/customer/orders/${encodeURIComponent(orderId)}/payment/cancel`,
    { method: "POST", json: {} },
  );
}

export type { Order, OrderStatus, PaymentStatus };
