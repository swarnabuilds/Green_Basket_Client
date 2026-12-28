import { clearAuthTokenCache, getAuthToken } from "@/lib/auth-token";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
)
  .trim()
  .replace(/\/+$/, "");

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_delivery"
  | "out_for_delivery"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export type AdminStats = {
  totalCustomers: number;
  totalStoreManagers: number;
  totalStores: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
};

export type AdminTransaction = {
  id: string;
  transactionId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  createdAt: string | null;
};

export type AdminOrderSummary = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  itemsCount: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string | null;
};

export type AdminTopProduct = {
  name: string;
  category: string;
  quantity: number;
  orders: number;
  revenue: number;
};

export type AdminOverviewData = {
  stats: AdminStats;
  ordersByStatus: Record<OrderStatus, number>;
  paymentBreakdown: {
    status: PaymentStatus;
    count: number;
    amount: number;
  }[];
  revenueTrend: {
    date: string;
    label: string;
    revenue: number;
  }[];
  topProducts: AdminTopProduct[];
  recentOrders: AdminOrderSummary[];
  recentTransactions: AdminTransaction[];
};

export type AdminManager = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  active: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  store: {
    id: string;
    name: string;
    active: boolean;
  } | null;
};

export type AdminManagersData = {
  managers: AdminManager[];
  summary: {
    total: number;
    active: number;
    inactive: number;
  };
};

export type AdminTransactionsData = {
  filter: "all" | PaymentStatus;
  transactions: AdminTransaction[];
  summary: {
    total: number;
    counts: Record<PaymentStatus, number>;
    amounts: Record<PaymentStatus, number>;
    paidAmount: number;
  };
};

export type AdminProfile = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  active: boolean;
  emailVerified: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    json?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const { method = "GET", json, signal } = options;
  const token = await getAuthToken();

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      signal,
      headers: {
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(
      `Could not reach the GreenBasket server at ${API_BASE_URL}. Make sure the backend is running and try again.`,
      0,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401) clearAuthTokenCache();
    const data = payload as { message?: string; error?: string } | null;
    throw new ApiError(
      data?.message ||
        data?.error ||
        `The server responded with status ${response.status}.`,
      response.status,
    );
  }

  return payload as T;
}

export function getAdminOverview(signal?: AbortSignal) {
  return request<AdminOverviewData>("/api/admin/overview", { signal });
}

export function getAdminManagers(signal?: AbortSignal) {
  return request<AdminManagersData>("/api/admin/managers", { signal });
}

export function setManagerActive(id: string, active: boolean) {
  return request<{ manager: AdminManager; message: string }>(
    `/api/admin/managers/${encodeURIComponent(id)}`,
    { method: "PATCH", json: { active } },
  );
}

export function getAdminTransactions(
  status: "all" | PaymentStatus = "all",
  signal?: AbortSignal,
) {
  const query = status === "all" ? "" : `?status=${encodeURIComponent(status)}`;
  return request<AdminTransactionsData>(`/api/admin/transactions${query}`, {
    signal,
  });
}

export function getAdminProfile(signal?: AbortSignal) {
  return request<{ user: AdminProfile }>("/api/admin/profile", { signal });
}

export function updateAdminProfile(input: {
  name?: string;
  email?: string;
  image?: string | null;
}) {
  return request<{ user: AdminProfile; message: string }>(
    "/api/admin/profile",
    { method: "PATCH", json: input },
  );
}
