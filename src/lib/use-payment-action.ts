"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";
import { clearCart } from "@/lib/cart-store";
import {
  cancelOrderPayment,
  completeOrderPayment,
  failOrderPayment,
} from "@/lib/customer-api";
import type { Order } from "@/lib/order-types";

export type PaymentAction = "complete" | "fail" | "cancel";

type PaymentState =
  | { status: "loading"; order: null; error: null }
  | { status: "done"; order: Order; error: null }
  | { status: "error"; order: null; error: string };

function runPaymentAction(
  action: PaymentAction,
  orderId: string,
  sessionId?: string,
) {
  if (action === "complete") return completeOrderPayment(orderId, sessionId);
  if (action === "fail") return failOrderPayment(orderId);
  return cancelOrderPayment(orderId);
}

/**
 * Runs a payment confirmation/failure/cancellation request when the page
 * loads and exposes `retry()` for the "Try again" button.
 *
 * A successful payment also clears the local cart, because the order has
 * been placed and paid for.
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
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    runPaymentAction(action, orderId, sessionId)
      .then((result) => {
        if (cancelled) return;
        if (action === "complete") clearCart();
        setState({ status: "done", order: result.order, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({
          status: "error",
          order: null,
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
    setState({ status: "loading", order: null, error: null });
    setAttempt((value) => value + 1);
  }, []);

  return { ...state, retry };
}
