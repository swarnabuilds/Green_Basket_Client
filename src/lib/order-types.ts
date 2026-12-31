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

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  ready_for_delivery: "Ready for Delivery",
  out_for_delivery: "Out for Delivery",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Unpaid",
  failed: "Failed",
  refunded: "Refunded",
};

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  emoji: string;
  quantity: number;
  price: number;
  lineTotal: number;
};

export type DeliveryInfo = {
  name: string;
  contactNumber: string;
  address: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  storeId: string | null;
  storeName: string;
  items: OrderItem[];
  itemsCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency?: string;
  paymentCurrency?: string;
  paymentAmount?: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentProvider: "demo" | "stripe" | string;
  transactionId: string | null;
  delivery: DeliveryInfo | null;
  createdAt: string | null;
  updatedAt: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
};

export type DashboardProfile = {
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
