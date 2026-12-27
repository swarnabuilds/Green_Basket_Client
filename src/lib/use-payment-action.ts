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

type PaymentState =
  | { status: "loading"; order: null; payment: null; error: null }
  | { status: "done"; order: Order; payment: PaymentRecord; error: null }
  | { status: "error"; order: null; payment: null; error: string };

function runPaymentAction(
  action: PaymentAction,
  orderId: string,
  sessionId?: string,
) {
  if (action === "complete") {
    return confirmCheckoutPayment(sessionId || "", orderId || undefined);
  }
  if (action === "fail") return failCheckoutPayment(sessionId, orderId || undefined);
  return cancelCheckoutPayment(sessionId, orderId || undefined);
}

/**
 * Verifies the Stripe payment result on the server (which persists transaction
 * ID, Paid/Unpaid status and timestamp in MongoDB) and exposes `retry()`.
 *
 * The cart is cleared only after a successful, confirmed order placement.
 */
export function usePaymentAction(
  action: PaymentAction,
  orderId: string,
  sessionId?: string,
) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<PaymentState>({
    status: "loading",
    order: null,
    payment: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    runPaymentAction(action, orderId, sessionId)
      .then((result) => {
        if (cancelled) return;
        if (action === "complete") {
          clearCart();
          clearDeliveryInfo();
          clearCheckoutCoupon();
        }
        setState({
          status: "done",
          order: result.order,
          payment: result.payment,
          error: null,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({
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
  }, [action, orderId, sessionId, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", order: null, payment: null, error: null });
    setAttempt((value) => value + 1);
  }, []);

  return { ...state, retry };
}
