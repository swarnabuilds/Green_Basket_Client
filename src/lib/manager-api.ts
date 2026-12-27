import { apiRequest } from "@/lib/api-client";
import type { DashboardProfile, Order, OrderStatus } from "@/lib/order-types";
import type { ApiProduct } from "@/lib/product-api";

export type ManagerStore = {
  id: string;
  name: string;
  active: boolean;
};

export type ManagerSalesTrendPoint = {
  date: string;
  label: string;
  revenue: number;
};

export type ManagerTopProduct = {
  name: string;
  category: string;
  quantity: number;
  orders: number;
  revenue: number;
};

export type ManagerOverview = {
  store: ManagerStore;
  stats: {
    totalProducts: number;
    availableProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalSales: number;
  };
  salesTrend: ManagerSalesTrendPoint[];
  topProducts: ManagerTopProduct[];
  recentOrders: Order[];
  lowStockProducts: ApiProduct[];
};

export type ManagerProfileData = {
  user: DashboardProfile;
  store: ManagerStore;
};

export type ProductInput = {
  name: string;
  category: string;
  description: string;
  price: number;
  discountedPrice: number | null;
  unit: string;
  stock: number;
  image: string | null;
};

export function getManagerOverview(signal?: AbortSignal) {
  return apiRequest<ManagerOverview>("/api/manager/overview", { signal });
}

export function getManagerStore(signal?: AbortSignal) {
  return apiRequest<{ store: ManagerStore; products: ApiProduct[] }>(
    "/api/manager/store",
    { signal },
  );
}

export function createManagerProduct(input: ProductInput) {
  return apiRequest<{ product: ApiProduct; message: string }>(
    "/api/manager/products",
    { method: "POST", json: input },
  );
}

export function updateManagerProduct(id: string, input: Partial<ProductInput>) {
  return apiRequest<{ product: ApiProduct; message: string }>(
    `/api/manager/products/${encodeURIComponent(id)}`,
    { method: "PATCH", json: input },
  );
}

export function deleteManagerProduct(id: string) {
  return apiRequest<{ message: string }>(
    `/api/manager/products/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export function getManagerOrders(signal?: AbortSignal) {
  return apiRequest<{ orders: Order[] }>("/api/manager/orders", { signal });
}

export function updateManagerOrderStatus(orderId: string, status: OrderStatus) {
  return apiRequest<{ order: Order; message: string }>(
    `/api/manager/orders/${encodeURIComponent(orderId)}`,
    { method: "PATCH", json: { status } },
  );
}

export function getManagerProfile(signal?: AbortSignal) {
  return apiRequest<ManagerProfileData>("/api/manager/profile", { signal });
}

export function updateManagerProfile(input: {
  name?: string;
  email?: string;
  image?: string | null;
}) {
  return apiRequest<{
    user: DashboardProfile;
    store: ManagerStore;
    message: string;
  }>("/api/manager/profile", { method: "PATCH", json: input });
}
