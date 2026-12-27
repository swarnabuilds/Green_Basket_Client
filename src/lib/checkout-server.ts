import { ObjectId, type Db, type Document, type Filter } from "mongodb";
import Stripe from "stripe";
import { API_BASE_URL } from "@/lib/api-client";
import { connectMongo } from "@/lib/mongodb";
import type {
  DeliveryInfo,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from "@/lib/order-types";
import type { PaymentRecord } from "@/lib/checkout-types";

export const FREE_DELIVERY_THRESHOLD = 40;
export const DELIVERY_FEE = 3.99;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured in .env.");
  }
  return new Stripe(key);
}

export function getAppOrigin(request?: Request): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL;
  if (configured) return configured.replace(/\/+$/, "");

  if (request) {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") || "http";
    if (host) return `${proto}://${host}`;
  }

  return "http://localhost:3000";
}

function toObjectId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

export function serializeOrderDoc(doc: Document | null): Order | null {
  if (!doc) return null;
  const items: OrderItem[] = Array.isArray(doc.items)
    ? doc.items.map((item: Document) => ({
        productId: String(item.productId || item.productSlug || ""),
        slug: String(item.slug || item.productSlug || ""),
        name: String(item.name || "Product"),
        image: item.image || null,
        emoji: item.emoji || "🛒",
        quantity: Number(item.quantity || 0),
        price: Number(item.price || 0),
        lineTotal: Number(item.lineTotal ?? Number(item.price || 0) * Number(item.quantity || 0)),
      }))
    : [];

  const delivery: DeliveryInfo | null = doc.delivery
    ? {
        name: String(doc.delivery.name || ""),
        contactNumber: String(doc.delivery.contactNumber || ""),
        address: String(doc.delivery.address || ""),
      }
    : null;

  return {
    id: String(doc._id),
    orderNumber: String(doc.orderNumber || ""),
    customerId: doc.customerId ? String(doc.customerId) : null,
    customerName: String(doc.customerName || "Guest customer"),
    customerEmail: String(doc.customerEmail || ""),
    storeId: doc.storeId ? String(doc.storeId) : null,
    storeName: String(doc.storeName || "GreenBasket"),
    items,
    itemsCount: Number(doc.itemsCount || items.reduce((sum, item) => sum + item.quantity, 0)),
    subtotal: Number(doc.subtotal || 0),
    deliveryFee: Number(doc.deliveryFee || 0),
    total: Number(doc.total || 0),
    status: (doc.status || "pending") as OrderStatus,
    paymentStatus: (doc.paymentStatus || "pending") as PaymentStatus,
    paymentMethod: String(doc.paymentMethod || "card"),
    paymentProvider: String(doc.paymentProvider || "stripe"),
    transactionId: doc.transactionId ? String(doc.transactionId) : null,
    delivery,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    paidAt: doc.paidAt ? new Date(doc.paidAt).toISOString() : null,
    deliveredAt: doc.deliveredAt ? new Date(doc.deliveredAt).toISOString() : null,
  };
}

export async function findOrderById(db: Db, id: string): Promise<Document | null> {
  const trimmed = id.trim();
  if (!trimmed) return null;
  const candidates: (string | ObjectId)[] = [trimmed];
  const oid = toObjectId(trimmed);
  if (oid) candidates.push(oid);
  return db
    .collection("orders")
    .findOne({ _id: { $in: candidates } } as Filter<Document>);
}

export async function findOrderBySessionId(
  db: Db,
  sessionId: string,
): Promise<Document | null> {
  if (!sessionId.trim()) return null;
  return db.collection("orders").findOne({ stripeSessionId: sessionId.trim() });
}

/** Stripe payment intent ID is the canonical transaction ID; fall back to the session ID. */
export function stripeTransactionId(
  session: Stripe.Checkout.Session,
): string {
  const paymentIntent = session.payment_intent;
  const paymentIntentId =
    typeof paymentIntent === "string" ? paymentIntent : paymentIntent?.id;
  return paymentIntentId || session.id;
}

export type CouponCalculation = {
  code: string;
  discountAmount: number;
  source: "backend" | "mongo";
};

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * Validates a coupon and computes the discount on the server.
 * Prefers the GreenBasket backend endpoints; falls back to the shared MongoDB
 * `coupons` collection when the backend coupon API is not deployed yet.
 */
export async function calculateCouponDiscount(
  db: Db,
  code: string,
  subtotal: number,
  cookieHeader?: string | null,
): Promise<CouponCalculation | { error: string }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { error: "Enter a coupon code." };

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/customer/coupons/validate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cookieHeader ? { cookie: cookieHeader } : {}),
        },
        body: JSON.stringify({ code: normalized, subtotal }),
        cache: "no-store",
      },
    );

    if (response.ok) {
      const data = (await response.json()) as {
        valid?: boolean;
        discountAmount?: number;
        message?: string;
        coupon?: { code?: string };
      };
      if (data.valid !== false && typeof data.discountAmount === "number") {
        return {
          code: data.coupon?.code || normalized,
          discountAmount: round2(Math.min(subtotal, Math.max(0, data.discountAmount))),
          source: "backend",
        };
      }
      return { error: data.message || "This coupon is not valid." };
    }

    // 404 means the backend has no coupon routes; check MongoDB instead.
    if (response.status !== 404) {
      const data = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;
      return { error: data?.message || data?.error || "This coupon is not valid." };
    }
  } catch {
    // Backend is unreachable; fall back to the local coupons collection.
  }

  const coupon = await db
    .collection("coupons")
    .findOne({ code: normalized, active: true });
  if (!coupon) return { error: `Coupon "${normalized}" was not found.` };

  if (coupon.expiresAt) {
    const expires = new Date(coupon.expiresAt);
    if (!Number.isNaN(expires.getTime()) && expires.getTime() < Date.now()) {
      return { error: `Coupon "${normalized}" has expired.` };
    }
  }

  const usageLimit = Number(coupon.usageLimit);
  const usedCount = Number(coupon.usedCount || 0);
  if (Number.isFinite(usageLimit) && usageLimit > 0 && usedCount >= usageLimit) {
    return { error: `Coupon "${normalized}" has reached its usage limit.` };
  }

  const minOrderAmount = Number(coupon.minOrderAmount || 0);
  if (Number.isFinite(minOrderAmount) && minOrderAmount > 0 && subtotal < minOrderAmount) {
    return {
      error: `Coupon "${normalized}" requires a minimum order of $${minOrderAmount.toFixed(2)}.`,
    };
  }

  let discount = 0;
  const value = Number(coupon.discountValue || 0);
  if (!Number.isFinite(value) || value <= 0) {
    return { error: `Coupon "${normalized}" is not configured correctly.` };
  }

  if (coupon.discountType === "percentage") {
    discount = (subtotal * Math.min(value, 100)) / 100;
    const maxDiscount = Number(coupon.maxDiscountAmount || 0);
    if (Number.isFinite(maxDiscount) && maxDiscount > 0) {
      discount = Math.min(discount, maxDiscount);
    }
  } else {
    discount = value;
  }

  discount = round2(Math.min(subtotal, Math.max(0, discount)));
  return { code: normalized, discountAmount: discount, source: "mongo" };
}

export async function startStripeCheckoutForOrder(
  db: Db,
  stripe: Stripe,
  orderDoc: Document,
  discount: CouponCalculation | null,
  origin: string,
) {
  const orderId = String(orderDoc._id);
  const orderObjectId = toObjectId(orderId) || orderDoc._id;
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = (
    orderDoc.items || []
  ).map((item: Document) => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: String(item.name || "GreenBasket product"),
      },
      unit_amount: Math.round(Number(item.price || 0) * 100),
    },
    quantity: Math.max(1, Number(item.quantity || 1)),
  }));

  const deliveryFee = Number(orderDoc.deliveryFee || 0);
  if (deliveryFee > 0) {
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: { name: "Delivery" },
        unit_amount: Math.round(deliveryFee * 100),
      },
      quantity: 1,
    });
  }

  const discountCents = discount ? Math.round(discount.discountAmount * 100) : 0;
  const discounts: Stripe.Checkout.SessionCreateParams.Discount[] = [];
  if (discountCents > 0) {
    const stripeCoupon = await stripe.coupons.create({
      amount_off: discountCents,
      currency: "usd",
      duration: "once",
      name: `Coupon ${discount?.code}`,
    });
    discounts.push({ coupon: stripeCoupon.id });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: orderDoc.customerEmail || undefined,
    client_reference_id: orderId,
    line_items: lineItems,
    ...(discounts.length > 0 ? { discounts } : {}),
    metadata: {
      orderId,
      orderNumber: String(orderDoc.orderNumber || ""),
      ...(discount ? { couponCode: discount.code } : {}),
    },
    payment_intent_data: {
      metadata: {
        orderId,
        orderNumber: String(orderDoc.orderNumber || ""),
      },
    },
    success_url: `${origin}/checkout/success?order=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout/cancel?order=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`,
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL.");
  }

  const now = new Date();
  const transactionId = stripeTransactionId(session);
  const finalTotal = round2(
    Math.max(0, Number(orderDoc.total || 0) - (discount?.discountAmount || 0)),
  );

  const updated = await db.collection("orders").findOneAndUpdate(
    { _id: orderObjectId },
    {
      $set: {
        paymentProvider: "stripe",
        paymentMethod: "card",
        paymentStatus: "pending",
        paymentStatusLabel: "Unpaid",
        paymentUrl: session.url,
        stripeSessionId: session.id,
        transactionId,
        total: finalTotal,
        ...(discount
          ? {
              couponCode: discount.code,
              discountAmount: discount.discountAmount,
            }
          : {}),
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );

  await db.collection("transactions").updateOne(
    { orderId },
    {
      $set: {
        paymentProvider: "stripe",
        paymentMethod: "card",
        paymentStatus: "pending",
        status: "Unpaid",
        transactionId,
        stripeSessionId: session.id,
        amount: finalTotal,
        time: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  return {
    url: session.url,
    sessionId: session.id,
    order: serializeOrderDoc(updated || orderDoc),
  };
}

function buildPaymentRecord(
  orderDoc: Document,
  transactionDoc: Document | null,
): PaymentRecord {
  const now = new Date().toISOString();
  const rawStatus = String(
    transactionDoc?.status || transactionDoc?.paymentStatus || "pending",
  );
  const status: PaymentRecord["status"] =
    rawStatus === "paid" || rawStatus === "Paid"
      ? "paid"
      : rawStatus === "failed" || rawStatus === "Failed"
        ? "failed"
        : rawStatus === "refunded"
          ? "refunded"
          : "pending";

  return {
    transactionId: String(
      transactionDoc?.transactionId || orderDoc.transactionId || "—",
    ),
    paymentStatus: status === "paid" ? "Paid" : "Unpaid",
    status,
    time: String(
      transactionDoc?.time ||
        transactionDoc?.paidAt ||
        orderDoc.paidAt ||
        now,
    ),
    amount: Number(
      transactionDoc?.amount ?? orderDoc.total ?? 0,
    ),
    currency: String(transactionDoc?.currency || "USD"),
    provider: "stripe",
    stripeSessionId: orderDoc.stripeSessionId
      ? String(orderDoc.stripeSessionId)
      : null,
    orderId: String(orderDoc._id),
    orderNumber: String(orderDoc.orderNumber || ""),
  };
}

export async function getPaymentRecord(
  db: Db,
  orderDoc: Document,
): Promise<PaymentRecord> {
  const transactionDoc = await db
    .collection("transactions")
    .findOne({ orderId: String(orderDoc._id) });
  return buildPaymentRecord(orderDoc, transactionDoc);
}

export async function settlePaidOrder(
  db: Db,
  orderDoc: Document,
  session: Stripe.Checkout.Session,
) {
  const now = new Date();
  const transactionId = stripeTransactionId(session);
  const orderId = String(orderDoc._id);

  const nextStatus: OrderStatus =
    orderDoc.status === "pending" || orderDoc.status === "cancelled"
      ? "confirmed"
      : (orderDoc.status as OrderStatus);

  const updated = await db.collection("orders").findOneAndUpdate(
    { _id: orderDoc._id },
    {
      $set: {
        status: nextStatus,
        paymentStatus: "paid",
        paymentStatusLabel: "Paid",
        paidAt: now,
        transactionId,
        stripeSessionId: session.id,
        paymentProvider: "stripe",
        paymentMethod:
          session.payment_method_types?.[0] ||
          String(orderDoc.paymentMethod || "card"),
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );

  await db.collection("transactions").updateOne(
    { orderId },
    {
      $set: {
        paymentStatus: "paid",
        status: "Paid",
        transactionId,
        stripeSessionId: session.id,
        amount: Number(orderDoc.total || 0),
        currency: "USD",
        paidAt: now,
        time: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  if (orderDoc.couponCode) {
    await db.collection("coupons").updateOne(
      { code: String(orderDoc.couponCode).toUpperCase() },
      { $inc: { usedCount: 1 } },
    );
  }

  const finalOrder = updated || orderDoc;
  return {
    order: serializeOrderDoc(finalOrder)!,
    payment: await getPaymentRecord(db, finalOrder),
    message: "Payment successful. Your order is confirmed.",
  };
}

/** Restores reserved stock once, mirroring the backend's `stockRestored` guard. */
async function restoreStockOnce(db: Db, orderDoc: Document) {
  const claimed = await db.collection("orders").findOneAndUpdate(
    { _id: orderDoc._id, stockRestored: { $ne: true } },
    { $set: { stockRestored: true } },
    { returnDocument: "after" },
  );
  if (!claimed) return;

  for (const item of orderDoc.items || []) {
    const key = String(item.productId || item.slug || "");
    if (!key) continue;
    const oid = toObjectId(key);
    await db.collection("products").updateOne(
      oid ? { _id: oid } : { slug: key },
      { $inc: { stock: Number(item.quantity) || 0 } },
    );
  }
}

export async function settleUnpaidOrder(
  db: Db,
  orderDoc: Document,
  outcome: "failed" | "cancelled",
  sessionId?: string,
) {
  if (orderDoc.paymentStatus === "paid") {
    return {
      order: serializeOrderDoc(orderDoc)!,
      payment: await getPaymentRecord(db, orderDoc),
      message: "This order is already paid.",
    };
  }

  const now = new Date();
  const orderPaymentStatus: PaymentStatus =
    outcome === "failed" ? "failed" : "pending";

  const updated = await db.collection("orders").findOneAndUpdate(
    { _id: orderDoc._id },
    {
      $set: {
        status: "cancelled",
        paymentStatus: orderPaymentStatus,
        paymentStatusLabel: "Unpaid",
        ...(sessionId ? { stripeSessionId: sessionId } : {}),
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );

  await db.collection("transactions").updateOne(
    { orderId: String(orderDoc._id) },
    {
      $set: {
        paymentStatus: orderPaymentStatus,
        status: "Unpaid",
        transactionId: orderDoc.transactionId || null,
        stripeSessionId: sessionId || orderDoc.stripeSessionId || null,
        amount: Number(orderDoc.total || 0),
        currency: "USD",
        time: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  await restoreStockOnce(db, orderDoc);

  const finalOrder = updated || orderDoc;
  return {
    order: serializeOrderDoc(finalOrder)!,
    payment: await getPaymentRecord(db, finalOrder),
    message:
      outcome === "failed"
        ? "Payment failed. Your order was cancelled and stock was restored."
        : "Payment cancelled. Your order is unpaid and stock was restored.",
  };
}

/** Resolves an order from Stripe session id, client_reference_id or metadata. */
export async function findOrderForSession(
  db: Db,
  session: Stripe.Checkout.Session,
  requestedOrderId?: string,
): Promise<Document | null> {
  const metadataOrderId = String(session.metadata?.orderId || "");
  const referenceId = String(session.client_reference_id || "");
  const candidates = [metadataOrderId, referenceId, requestedOrderId || ""].filter(
    Boolean,
  );

  for (const id of candidates) {
    const found = await findOrderById(db, id);
    if (found) return found;
  }

  return findOrderBySessionId(db, session.id);
}

export { connectMongo };
