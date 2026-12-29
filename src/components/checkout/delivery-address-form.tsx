"use client";

import { useState } from "react";
import { ArrowRight, Loader2, MapPin, Phone, TriangleAlert, UserRound } from "lucide-react";
import { validateDeliveryInfo } from "@/lib/checkout-types";
import type { DeliveryInfo } from "@/lib/order-types";
import { cn } from "@/lib/utils";

type FieldErrors = Partial<Record<keyof DeliveryInfo, string>>;

const inputClass =
  "h-12 w-full rounded-2xl border border-border bg-background pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10";
const errorInputClass = "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10";

export function DeliveryAddressForm({
  initialDelivery,
  submitting,
  formError,
  onSubmit,
  submitLabel = "Continue to Checkout",
}: {
  initialDelivery?: DeliveryInfo | null;
  submitting: boolean;
  formError: string | null;
  onSubmit: (delivery: DeliveryInfo) => void;
  submitLabel?: string;
}) {
  const [name, setName] = useState(initialDelivery?.name ?? "");
  const [contactNumber, setContactNumber] = useState(
    initialDelivery?.contactNumber ?? "",
  );
  const [address, setAddress] = useState(initialDelivery?.address ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});

  const clearError = (field: keyof DeliveryInfo) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedContact = contactNumber.trim();
    const trimmedAddress = address.trim();
    const next: FieldErrors = {};

    if (trimmedName.length < 2) next.name = "Enter the customer's full name.";
    else if (trimmedName.length > 80) next.name = "Name must be 80 characters or fewer.";

    if (trimmedContact.length < 6 || trimmedContact.length > 20)
      next.contactNumber = "Enter a valid contact number (6–20 characters).";
    else if (!/^[0-9+\-\s()]+$/.test(trimmedContact))
      next.contactNumber = "Use digits, spaces and + - ( ) only.";

    if (trimmedAddress.length < 10)
      next.address = "Enter the full delivery address (at least 10 characters).";
    else if (trimmedAddress.length > 300)
      next.address = "Address must be 300 characters or fewer.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const validated = validateDeliveryInfo({
      name: trimmedName,
      contactNumber: trimmedContact,
      address: trimmedAddress,
    });
    if ("value" in validated) onSubmit(validated.value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[2rem] border border-border/70 bg-card p-5 shadow-xl shadow-emerald-950/5 sm:p-7"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
          <MapPin className="size-5" />
        </span>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
            Step 1 of 2
          </span>
          <h1 className="text-xl font-extrabold tracking-tight text-brand-deep sm:text-2xl">
            Delivery Address Form
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Complete your delivery details to proceed to checkout.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="delivery-name"
            className="mb-1.5 flex items-center justify-between text-xs font-bold text-foreground/85"
          >
            <span>Customer Name *</span>
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
            <input
              id="delivery-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError("name");
              }}
              placeholder="e.g. Ayesha Rahman"
              aria-invalid={Boolean(errors.name)}
              className={cn(inputClass, errors.name && errorInputClass)}
            />
          </div>
          {errors.name && (
            <p role="alert" className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="delivery-contact"
            className="mb-1.5 flex items-center justify-between text-xs font-bold text-foreground/85"
          >
            <span>Contact Number *</span>
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
            <input
              id="delivery-contact"
              name="contactNumber"
              type="tel"
              autoComplete="tel"
              required
              maxLength={20}
              value={contactNumber}
              onChange={(event) => {
                setContactNumber(event.target.value);
                clearError("contactNumber");
              }}
              placeholder="e.g. +1 555 123 4567"
              aria-invalid={Boolean(errors.contactNumber)}
              className={cn(inputClass, errors.contactNumber && errorInputClass)}
            />
          </div>
          {errors.contactNumber && (
            <p role="alert" className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.contactNumber}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="delivery-address"
              className="text-xs font-bold text-foreground/85"
            >
              Delivery Address *
            </label>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {address.trim().length}/300
            </span>
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
            <textarea
              id="delivery-address"
              name="address"
              rows={3}
              autoComplete="street-address"
              required
              maxLength={300}
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                clearError("address");
              }}
              placeholder="House / apartment, street, area, city, ZIP code"
              aria-invalid={Boolean(errors.address)}
              className={cn(
                "w-full resize-y rounded-2xl border border-border bg-background py-3 pl-11 pr-4 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10",
                errors.address && errorInputClass,
              )}
            />
          </div>
          {errors.address && (
            <p role="alert" className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.address}
            </p>
          )}
        </div>
      </div>

      {formError && (
        <p
          role="alert"
          className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <TriangleAlert className="size-4 shrink-0" />
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ArrowRight className="size-4" />
        )}
        {submitting ? "Saving delivery details…" : submitLabel}
      </button>

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Your details are used only to deliver your order and are passed securely to your selected payment provider.
      </p>
    </form>
  );
}
