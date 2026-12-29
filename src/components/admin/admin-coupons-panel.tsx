"use client";

import { useCallback, useState } from "react";
import { motion } from "motion/react";
import {
  BadgePercent,
  CalendarClock,
  Check,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { EmptyState, ErrorState } from "@/components/dashboard/shared";
import { getErrorMessage } from "@/lib/api-client";
import {
  createAdminCoupon,
  getAdminCoupons,
  updateAdminCoupon,
  type CreateCouponInput,
} from "@/lib/coupon-api";
import type { Coupon } from "@/lib/coupon-types";
import { formatPrice } from "@/lib/format";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type FormState = {
  code: string;
  title: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  minOrderAmount: string;
  maxDiscountAmount: string;
  expiresAt: string;
  usageLimit: string;
};

const EMPTY_FORM: FormState = {
  code: "",
  title: "",
  discountType: "percentage",
  discountValue: "",
  minOrderAmount: "",
  maxDiscountAmount: "",
  expiresAt: "",
  usageLimit: "",
};

function parseOptionalNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function formatExpiry(value?: string | null) {
  if (!value) return "No expiry";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No expiry";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isExpired(value?: string | null) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

function discountLabel(coupon: Coupon) {
  return coupon.discountType === "percentage"
    ? `${coupon.discountValue}% off`
    : `${formatPrice(coupon.discountValue)} off`;
}

export function AdminCouponsPanel() {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingIds, setTogglingIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback((signal: AbortSignal) => getAdminCoupons(signal), []);
  const { data, error, loading, refetch, setData } = useAsyncData(
    load,
    "We could not load discount coupons.",
  );

  const coupons = data?.coupons ?? [];

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError(null);
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const code = form.code.trim().toUpperCase().replace(/\s+/g, "-");
    const discountValue = Number(form.discountValue);
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      setFormError("Use 3–32 letters, numbers, hyphens or underscores for the code.");
      return;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setFormError("Enter a discount value greater than zero.");
      return;
    }
    if (form.discountType === "percentage" && discountValue > 100) {
      setFormError("Percentage discounts cannot exceed 100%.");
      return;
    }

    const minOrderAmount = parseOptionalNumber(form.minOrderAmount);
    const maxDiscountAmount = parseOptionalNumber(form.maxDiscountAmount);
    const usageLimit = parseOptionalNumber(form.usageLimit);
    if (form.minOrderAmount.trim() && minOrderAmount === null) {
      setFormError("Minimum order amount must be a valid number.");
      return;
    }
    if (form.maxDiscountAmount.trim() && maxDiscountAmount === null) {
      setFormError("Maximum discount amount must be a valid number.");
      return;
    }
    if (form.usageLimit.trim() && (usageLimit === null || !Number.isInteger(usageLimit) || usageLimit <= 0)) {
      setFormError("Usage limit must be a positive whole number.");
      return;
    }

    const payload: CreateCouponInput = {
      code,
      title: form.title.trim() || undefined,
      discountType: form.discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount: form.discountType === "percentage" ? maxDiscountAmount : null,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      usageLimit,
      active: true,
    };

    setSaving(true);
    try {
      const result = await createAdminCoupon(payload);
      setForm(EMPTY_FORM);
      // Add the server-confirmed coupon immediately without clearing the list
      // or waiting for a full refetch.
      setData((previous) => ({
        coupons: [
          result.coupon,
          ...(previous?.coupons ?? []).filter(
            (coupon) => coupon.id !== result.coupon.id,
          ),
        ],
      }));
      toast({
        variant: "success",
        title: "Coupon created",
        description: `${code} is ready for customers at checkout.`,
      });
    } catch (err) {
      const message = getErrorMessage(err, "We could not create this coupon.");
      setFormError(message);
      toast({ variant: "error", title: "Coupon not created", description: message });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon: Coupon) => {
    if (togglingIds.includes(coupon.id)) return;
    const previousActive = coupon.active;
    const nextActive = !previousActive;

    setTogglingIds((current) => [...current, coupon.id]);
    // Update only this coupon optimistically; roll it back on failure.
    setData((previous) =>
      previous
        ? {
            coupons: previous.coupons.map((item) =>
              item.id === coupon.id ? { ...item, active: nextActive } : item,
            ),
          }
        : previous,
    );

    try {
      const result = await updateAdminCoupon(coupon.id, { active: nextActive });
      if (result.coupon) {
        setData((previous) =>
          previous
            ? {
                coupons: previous.coupons.map((item) =>
                  item.id === coupon.id ? result.coupon : item,
                ),
              }
            : previous,
        );
      }
      toast({
        variant: "success",
        title: previousActive ? "Coupon deactivated" : "Coupon activated",
        description: `${coupon.code} has been updated.`,
      });
    } catch (err) {
      setData((previous) =>
        previous
          ? {
              coupons: previous.coupons.map((item) =>
                item.id === coupon.id
                  ? { ...item, active: previousActive }
                  : item,
              ),
            }
          : previous,
      );
      toast({
        variant: "error",
        title: "Update failed",
        description: getErrorMessage(err, "We could not update this coupon."),
      });
    } finally {
      setTogglingIds((current) => current.filter((id) => id !== coupon.id));
    }
  };

  const handleCopy = async (coupon: Coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopiedId(coupon.id);
      window.setTimeout(() => setCopiedId((current) => (current === coupon.id ? null : current)), 1800);
    } catch {
      toast({ variant: "error", title: "Copy failed", description: "Clipboard access is unavailable." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-[#06281d] via-[#0b3a29] to-[#134e35] p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-lime-300/20 blur-3xl" />
        <div aria-hidden className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime-200 backdrop-blur">
              <Ticket className="size-3.5" />
              Promotions
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Discount coupons
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">
              Create codes with percentage or fixed discounts, expiry dates and usage limits.
              Customers apply them at checkout, where the server validates and calculates the discount.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <Sparkles className="size-5 text-lime-300" />
            <div>
              <p className="text-2xl font-extrabold leading-none">{coupons.length}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/60">
                Total coupons
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        {/* Create coupon form */}
        <form
          onSubmit={handleCreate}
          className="rounded-[2rem] border border-border/70 bg-card p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Plus className="size-5" />
            </span>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-brand-deep">
                Create a coupon
              </h3>
              <p className="text-xs text-muted-foreground">
                Codes are case-insensitive and validated on the server.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="coupon-code" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Coupon code *
              </label>
              <input
                id="coupon-code"
                value={form.code}
                onChange={(e) => setField("code", e.target.value.toUpperCase())}
                maxLength={32}
                placeholder="FRESH20"
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-bold uppercase tracking-wide outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div>
              <label htmlFor="coupon-title" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Label (optional)
              </label>
              <input
                id="coupon-title"
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                maxLength={80}
                placeholder="Weekend fresh deal"
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div>
              <label htmlFor="coupon-type" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Discount type *
              </label>
              <select
                id="coupon-type"
                value={form.discountType}
                onChange={(e) =>
                  setField("discountType", e.target.value as "percentage" | "fixed")
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-semibold outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed amount ($)</option>
              </select>
            </div>
            <div>
              <label htmlFor="coupon-value" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Discount value *
              </label>
              <input
                id="coupon-value"
                type="number"
                min="0.01"
                step={form.discountType === "percentage" ? "1" : "0.01"}
                value={form.discountValue}
                onChange={(e) => setField("discountValue", e.target.value)}
                placeholder={form.discountType === "percentage" ? "20" : "5.00"}
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-bold outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div>
              <label htmlFor="coupon-min" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Min order ($)
              </label>
              <input
                id="coupon-min"
                type="number"
                min="0"
                step="0.01"
                value={form.minOrderAmount}
                onChange={(e) => setField("minOrderAmount", e.target.value)}
                placeholder="Optional"
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            {form.discountType === "percentage" ? (
              <div>
                <label htmlFor="coupon-max" className="mb-1.5 block text-xs font-bold text-foreground/80">
                  Max discount ($)
                </label>
                <input
                  id="coupon-max"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.maxDiscountAmount}
                  onChange={(e) => setField("maxDiscountAmount", e.target.value)}
                  placeholder="Optional cap"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="coupon-usage" className="mb-1.5 block text-xs font-bold text-foreground/80">
                  Usage limit
                </label>
                <input
                  id="coupon-usage"
                  type="number"
                  min="1"
                  step="1"
                  value={form.usageLimit}
                  onChange={(e) => setField("usageLimit", e.target.value)}
                  placeholder="Unlimited"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            )}

            <div>
              <label htmlFor="coupon-expiry" className="mb-1.5 block text-xs font-bold text-foreground/80">
                Expires at
              </label>
              <input
                id="coupon-expiry"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setField("expiresAt", e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            {form.discountType === "percentage" && (
              <div>
                <label htmlFor="coupon-usage-pct" className="mb-1.5 block text-xs font-bold text-foreground/80">
                  Usage limit
                </label>
                <input
                  id="coupon-usage-pct"
                  type="number"
                  min="1"
                  step="1"
                  value={form.usageLimit}
                  onChange={(e) => setField("usageLimit", e.target.value)}
                  placeholder="Unlimited"
                  className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            )}
          </div>

          {formError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-deep text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <BadgePercent className="size-4" />}
            {saving ? "Creating coupon…" : "Create coupon"}
          </button>
        </form>

        {/* Coupon list */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold tracking-tight text-brand-deep">
              All coupons
            </h3>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {loading && !data ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-3xl border border-border/70 bg-card p-5">
                    <div className="skeleton-shimmer h-4 w-32 rounded-full" />
                    <div className="skeleton-shimmer mt-3 h-3 w-3/4 rounded-full" />
                    <div className="skeleton-shimmer mt-2 h-3 w-1/2 rounded-full" />
                  </div>
                ))}
              </div>
            ) : error && !data ? (
              <ErrorState title="Could not load coupons" message={error} onRetry={refetch} />
            ) : coupons.length === 0 ? (
              <EmptyState
                icon={Ticket}
                eyebrow="No coupons"
                title="No discount codes yet"
                description="Create your first coupon to offer savings at checkout."
              />
            ) : (
              coupons.map((coupon, index) => {
                const expired = isExpired(coupon.expiresAt);
                const exhausted =
                  coupon.usageLimit !== null &&
                  coupon.usageLimit !== undefined &&
                  (coupon.usedCount ?? 0) >= coupon.usageLimit;
                const usable = coupon.active && !expired && !exhausted;
                return (
                  <motion.article
                    key={coupon.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 6) * 0.04 }}
                    className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-5 shadow-sm"
                  >
                    <div
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0 left-0 w-1.5",
                        usable
                          ? "bg-gradient-to-b from-emerald-500 to-lime-400"
                          : "bg-gradient-to-b from-slate-300 to-slate-400",
                      )}
                    />
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-extrabold tracking-wider text-brand-deep">
                            {coupon.code}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              usable
                                ? "bg-emerald-500/10 text-emerald-700"
                                : "bg-slate-500/10 text-slate-600",
                            )}
                          >
                            <span className={cn("size-1.5 rounded-full", usable ? "bg-emerald-500" : "bg-slate-400")} />
                            {expired ? "Expired" : exhausted ? "Limit reached" : coupon.active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        {coupon.title && (
                          <p className="mt-1 text-xs font-semibold text-muted-foreground">
                            {coupon.title}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-muted-foreground">
                          <span className="inline-flex items-center gap-1 text-primary">
                            <BadgePercent className="size-3.5" />
                            {discountLabel(coupon)}
                          </span>
                          {coupon.minOrderAmount ? (
                            <span>Min {formatPrice(coupon.minOrderAmount)}</span>
                          ) : null}
                          {coupon.maxDiscountAmount ? (
                            <span>Cap {formatPrice(coupon.maxDiscountAmount)}</span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="size-3.5" />
                            {formatExpiry(coupon.expiresAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5" />
                            {coupon.usedCount ?? 0}
                            {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""} uses
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(coupon)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
                        >
                          {copiedId === coupon.id ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                          {copiedId === coupon.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          disabled={togglingIds.includes(coupon.id)}
                          onClick={() => handleToggleActive(coupon)}
                          aria-busy={togglingIds.includes(coupon.id)}
                          className={cn(
                            "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors disabled:cursor-wait disabled:opacity-60",
                            coupon.active
                              ? "border border-border bg-background text-muted-foreground hover:bg-secondary"
                              : "bg-brand-deep text-white hover:bg-primary",
                          )}
                        >
                          {togglingIds.includes(coupon.id) ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="size-3.5" />
                          )}
                          {coupon.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
