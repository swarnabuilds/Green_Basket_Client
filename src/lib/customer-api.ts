import { apiRequest } from "@/lib/api-client";
import type {
  DashboardProfile,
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

export type { Order, OrderStatus, PaymentStatus };
