"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";
import { clearCart } from "@/lib/cart-store";
import { clearCheckoutCoupon, clearDeliveryInfo } from "@/lib/checkout-delivery";
import {
  cancelCheckoutPayment,
  confirmCheckoutPayment,
  failCheckoutPayment,
} from "@/lib/checkout-client";
import type { PaymentRecord } from "@/lib/checkout-types";
import type { Order } from "@/lib/order-types";

export type PaymentAction = "complete" | "fail" | "cancel";

type ResolvedState =
  | {
      key: string;
      status: "done";
      order: Order;
      payment: PaymentRecord;
      error: null;
    }
  | { key: string; status: "error"; order: null; payment: null; error: string };

type PaymentExtras = {
  method?: string;
};

function runPaymentAction(
  action: PaymentAction,
  orderId: string,
  sessionId?: string,
  extras?: PaymentExtras,
) {
  if (action === "complete") {
    return confirmCheckoutPayment({
      ...(sessionId ? { sessionId } : {}),
      ...(orderId ? { orderId } : {}),
      ...(extras?.method ? { method: extras.method } : {}),
    });
  }
  const payload = {
    ...(sessionId ? { sessionId } : {}),
    ...(orderId ? { orderId } : {}),
    ...(extras?.method ? { method: extras.method } : {}),
  };
  if (action === "fail") return failCheckoutPayment(payload);
  return cancelCheckoutPayment(payload);
}

/**
 * Verifies/loads the payment result from the server (which persists transaction
 * ID, Paid/Unpaid status and timestamp in MongoDB) and exposes `retry()`.
 *
 * The cart is cleared only after a successfully placed/completed order (COD
 * placement or verified gateway payment), never on failure or cancellation.
 */
export function usePaymentAction(
  action: PaymentAction,
  orderId: string,
  sessionId?: string,
  extras?: PaymentExtras,
) {
  const [attempt, setAttempt] = useState(0);
  const [resolved, setResolved] = useState<ResolvedState | null>(null);

  const cleanSessionId = sessionId?.trim() || "";
  const cleanOrderId = orderId?.trim() || "";
  const method = extras?.method || "";

  const hasReference = cleanOrderId.length > 0 || cleanSessionId.length > 0;
  const requestKey = `${action}:${cleanOrderId}:${cleanSessionId}:${method}:${attempt}`;

  useEffect(() => {
    if (!hasReference) return;
    let cancelled = false;

    runPaymentAction(action, cleanOrderId, cleanSessionId, { method })
      .then((result) => {
        if (cancelled) return;
        const isPaid =
          result.order.paymentStatus === "paid" ||
          result.payment?.paymentStatus === "Paid";
        const isCodPlaced =
          action === "complete" &&
          !isPaid &&
          (method === "cod" ||
            result.payment?.provider === "cod" ||
            result.order.paymentProvider === "cod" ||
            result.order.paymentMethod === "cash_on_delivery") &&
          result.order.status !== "cancelled" &&
          result.order.paymentStatus !== "failed" &&
          result.order.paymentStatus !== "refunded";

        if (isPaid || isCodPlaced) {
          clearCart();
          clearDeliveryInfo();
          clearCheckoutCoupon();
        }
        setResolved({
          key: requestKey,
          status: "done",
          order: result.order,
          payment: result.payment,
          error: null,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setResolved({
          key: requestKey,
          status: "error",
          order: null,
          payment: null,
          error: getErrorMessage(
            error,
            "We could not update this payment right now. Please try again.",
          ),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    action,
    cleanOrderId,
    cleanSessionId,
    method,
    hasReference,
    requestKey,
  ]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  if (!hasReference) {
    return {
      status: "missing" as const,
      order: null,
      payment: null,
      error: null,
      retry,
    };
  }

  if (!resolved || resolved.key !== requestKey) {
    return {
      status: "loading" as const,
      order: null,
      payment: null,
      error: null,
      retry,
    };
  }

  return { ...resolved, retry };
}
