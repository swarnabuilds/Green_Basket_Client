"use client";

import { DeliveryAddressForm } from "@/components/checkout/delivery-address-form";
import { Modal, formatPrice } from "@/components/dashboard/shared";
import type { DeliveryInfo } from "@/lib/order-types";

/**
 * Shown when the cart has no saved delivery address yet. Once submitted, the
 * cart starts a hosted checkout session and redirects to Stripe's or bKash's
 * official payment page.
 */
export function CartPaymentDialog({
  open,
  onClose,
  initialDelivery,
  submitting,
  error,
  total,
  paymentMethod = "stripe",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  initialDelivery?: DeliveryInfo | null;
  submitting: boolean;
  error: string | null;
  total: number;
  paymentMethod?: "stripe" | "bkash";
  onConfirm: (delivery: DeliveryInfo) => void;
}) {
  const isBkash = paymentMethod === "bkash";

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Delivery details"
      subtitle={`Tell us where to deliver your order, then continue to ${isBkash ? "bKash's" : "Stripe's"} official payment page.`}
      maxWidth="max-w-xl"
    >
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-border bg-secondary/50 px-4 py-3 text-xs font-semibold text-muted-foreground">
        <span>
          {isBkash
            ? "Order total (charged in BDT on bKash)"
            : "Amount payable securely on Stripe"}
        </span>
        <span className="text-sm font-extrabold text-brand-deep">
          {formatPrice(total)}
        </span>
      </div>
      <DeliveryAddressForm
        initialDelivery={initialDelivery}
        submitting={submitting}
        formError={error}
        onSubmit={onConfirm}
        submitLabel={
          isBkash ? "Continue to bKash Checkout" : "Continue to Stripe Checkout"
        }
      />
    </Modal>
  );
}
