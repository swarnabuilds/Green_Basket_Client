"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  BadgeCheck,
  Loader2,
  Lock,
  MessageSquarePlus,
  PenLine,
  Pencil,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { EmptyState, ErrorState } from "@/components/dashboard/shared";
import { authClient } from "@/lib/auth-client";
import { resolveRole } from "@/lib/auth-role";
import { getErrorMessage } from "@/lib/api-client";
import {
  createProductReview,
  deleteProductReview,
  getProductReviews,
  updateProductReview,
  type ProductReview,
  type ProductReviewsResponse,
  type ReviewSummary,
} from "@/lib/review-api";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

function Stars({
  value,
  size = "sm",
  className,
}: {
  value: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const px = size === "md" ? "size-5" : "size-3.5";
  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value >= star - 0.2;
        return (
          <Star
            key={star}
            className={cn(
              px,
              filled
                ? "fill-amber-400 text-amber-400"
                : "fill-muted text-muted-foreground/25",
            )}
          />
        );
      })}
    </div>
  );
}

function formatReviewDate(value: string | null) {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "G"
  );
}

/** Rebuilds the rating summary locally so optimistic edits/deletes never flicker. */
function summarizeReviews(reviews: ProductReview[]): ReviewSummary {
  const breakdown: ReviewSummary["breakdown"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ratingSum = 0;
  for (const review of reviews) {
    const rating = Math.min(5, Math.max(1, Math.round(review.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    breakdown[rating] += 1;
    ratingSum += review.rating;
  }
  return {
    averageRating:
      reviews.length > 0
        ? Math.round((ratingSum / reviews.length) * 10) / 10
        : 0,
    totalReviews: reviews.length,
    breakdown,
  };
}

function replaceReview(
  data: ProductReviewsResponse,
  updated: ProductReview,
): ProductReviewsResponse {
  const reviews = data.reviews.map((review) =>
    review.id === updated.id ? updated : review,
  );
  return {
    ...data,
    reviews,
    summary: summarizeReviews(reviews),
    myReview:
      data.myReview && data.myReview.id === updated.id
        ? updated
        : data.myReview,
  };
}

function RatingPicker({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  return (
    <div>
      <div className="flex items-center gap-1.5" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onMouseEnter={() => setHover(star)}
            onFocus={() => setHover(star)}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} star${star === 1 ? "" : "s"}`}
            className="grid size-10 place-items-center rounded-xl transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Star
              className={cn(
                "size-7 transition-colors",
                active >= star
                  ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.35)]"
                  : "fill-muted text-muted-foreground/25",
              )}
            />
          </button>
        ))}
        <span className="ml-2 min-w-20 text-sm font-semibold text-muted-foreground">
          {active > 0 ? labels[active] : "Select rating"}
        </span>
      </div>
    </div>
  );
}

function ReviewCard({
  review,
  canManage,
  onSave,
  onDelete,
}: {
  review: ProductReview;
  canManage: boolean;
  onSave: (rating: number, comment: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const startEdit = () => {
    setRating(review.rating);
    setComment(review.comment);
    setError(null);
    setConfirmingDelete(false);
    setEditing(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError("Choose a rating from 1 to 5 stars.");
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 8) {
      setError("Please write a short review (at least 8 characters).");
      return;
    }
    if (trimmed.length > 800) {
      setError("Your review must be 800 characters or fewer.");
      return;
    }

    setBusy("save");
    try {
      await onSave(rating, trimmed);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err, "We could not update your review."));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    setBusy("delete");
    setError(null);
    try {
      await onDelete();
    } finally {
      setBusy(null);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12, scale: 0.97 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-border/70 bg-background/70 p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-500 text-sm font-extrabold text-white shadow-sm">
            {initials(review.userName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-brand-deep">{review.userName}</p>
              {review.verifiedPurchase && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <BadgeCheck className="size-3" />
                  Verified purchase
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <Stars value={review.rating} />
              <span className="text-[11px] font-medium text-muted-foreground">
                {formatReviewDate(review.createdAt)}
              </span>
            </div>
          </div>
        </div>
        <span className="rounded-full bg-amber-400/10 px-2.5 py-1 text-xs font-extrabold text-amber-700">
          {review.rating.toFixed(1)}
        </span>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <RatingPicker value={rating} onChange={setRating} disabled={busy !== null} />
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            disabled={busy !== null}
            rows={3}
            maxLength={800}
            aria-label="Edit your review"
            className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Minimum 8 characters.</span>
            <span>{comment.length}/800</span>
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy !== null}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary disabled:opacity-60"
            >
              {busy === "save" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PenLine className="size-4" />
              )}
              {busy === "save" ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
            >
              <X className="size-4" />
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {review.comment && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {review.comment}
            </p>
          )}

          {canManage && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-3">
              {confirmingDelete ? (
                <>
                  <span className="text-xs font-semibold text-rose-700">
                    Delete this review?
                  </span>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                  >
                    {busy === "delete" ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    {busy === "delete" ? "Deleting…" : "Confirm delete"}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setConfirmingDelete(false)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={startEdit}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary/10 disabled:opacity-60"
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-rose-600 transition-colors hover:bg-rose-500/10 disabled:opacity-60"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </button>
                </>
              )}
              {error && (
                <p role="alert" className="w-full text-[11px] font-semibold text-rose-600">
                  {error}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </motion.article>
  );
}

export function ProductReviewsSection({
  productId,
  productName,
  fallbackRating = 0,
  fallbackCount = 0,
  onReviewSubmitted,
}: {
  productId: string;
  productName: string;
  fallbackRating?: number;
  fallbackCount?: number;
  onReviewSubmitted?: () => void;
}) {
  const { toast } = useToast();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const load = useCallback(
    (signal: AbortSignal) => getProductReviews(productId, signal),
    [productId],
  );
  const { data, error, loading, refetch, refresh, setData } = useAsyncData(
    load,
    "We could not load reviews for this product.",
  );

  const summary = data?.summary ?? {
    averageRating: fallbackRating,
    totalReviews: fallbackCount,
    breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  };
  const reviews = data?.reviews ?? [];
  const canReview = data?.canReview ?? false;
  const reviewReason = data?.reviewReason ?? null;

  const role = session?.user ? resolveRole(session.user) : null;
  const isCustomer = role === "customer";
  const isAdmin = role === "admin";
  const currentUserId = session?.user?.id ?? null;
  const hasReviewed = Boolean(data?.myReview);

  const maxBreakdown = useMemo(
    () => Math.max(1, ...Object.values(summary.breakdown)),
    [summary.breakdown],
  );

  const handleReviewChanged = useCallback(() => {
    refresh();
    onReviewSubmitted?.();
  }, [refresh, onReviewSubmitted]);

  const handleUpdateReview = useCallback(
    async (review: ProductReview, nextRating: number, nextComment: string) => {
      setMutationError(null);
      const optimisticReview: ProductReview = {
        ...review,
        rating: nextRating,
        comment: nextComment,
      };

      // Update the card and rating summary immediately; roll back only this
      // review if the API request fails.
      setData((previous) =>
        previous ? replaceReview(previous, optimisticReview) : previous,
      );

      try {
        const result = await updateProductReview({
          productId: review.productId,
          reviewId: review.id,
          rating: nextRating,
          comment: nextComment,
        });
        if (result.review) {
          const saved = result.review;
          setData((previous) =>
            previous
              ? replaceReview(previous, {
                  ...optimisticReview,
                  ...(typeof saved.rating === "number"
                    ? { rating: saved.rating }
                    : {}),
                  ...(typeof saved.comment === "string"
                    ? { comment: saved.comment }
                    : {}),
                })
              : previous,
          );
        }
        toast({
          variant: "success",
          title: "Review updated",
          description: "Your changes are live on this product.",
        });
        onReviewSubmitted?.();
      } catch (err) {
        setData((previous) =>
          previous ? replaceReview(previous, review) : previous,
        );
        const message = getErrorMessage(
          err,
          "We could not update your review.",
        );
        setMutationError(message);
        toast({
          variant: "error",
          title: "Review not updated",
          description: message,
        });
        throw err;
      }
    },
    [setData, toast, onReviewSubmitted],
  );

  const handleDeleteReview = useCallback(
    async (review: ProductReview) => {
      setMutationError(null);
      const originalIndex =
        data?.reviews.findIndex((item) => item.id === review.id) ?? -1;
      const wasOwnReview = Boolean(
        currentUserId && review.userId === currentUserId,
      );
      const previousCanReview = data?.canReview ?? false;
      const previousReviewReason = data?.reviewReason ?? null;

      // Remove the review optimistically so the list responds immediately.
      setData((previous) => {
        if (!previous) return previous;
        const reviews = previous.reviews.filter(
          (item) => item.id !== review.id,
        );
        const isOwn = Boolean(
          currentUserId && review.userId === currentUserId,
        );
        return {
          ...previous,
          reviews,
          summary: summarizeReviews(reviews),
          myReview: isOwn ? null : previous.myReview,
          canReview: isOwn && isCustomer ? true : previous.canReview,
          reviewReason: isOwn ? null : previous.reviewReason,
        };
      });

      try {
        await deleteProductReview({
          productId: review.productId,
          reviewId: review.id,
        });
        toast({
          variant: "info",
          title: "Review deleted",
          description: "The review was removed from this product.",
        });
        onReviewSubmitted?.();
      } catch (err) {
        setData((previous) => {
          if (!previous) return previous;
          if (previous.reviews.some((item) => item.id === review.id)) {
            return previous;
          }
          const restored = [...previous.reviews];
          const insertAt =
            originalIndex >= 0
              ? Math.min(originalIndex, restored.length)
              : restored.length;
          restored.splice(insertAt, 0, review);
          return {
            ...previous,
            reviews: restored,
            summary: summarizeReviews(restored),
            myReview: wasOwnReview
              ? previous.myReview ?? review
              : previous.myReview,
            canReview: wasOwnReview
              ? previousCanReview
              : previous.canReview,
            reviewReason: wasOwnReview
              ? previousReviewReason
              : previous.reviewReason,
          };
        });
        const message = getErrorMessage(
          err,
          "We could not delete this review.",
        );
        setMutationError(message);
        toast({
          variant: "error",
          title: "Review not deleted",
          description: message,
        });
      }
    },
    [data, currentUserId, isCustomer, setData, toast, onReviewSubmitted],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!session?.user) {
      setSubmitError("Please sign in to write a review.");
      return;
    }
    if (!isCustomer) {
      setSubmitError("Only customer accounts can write reviews.");
      return;
    }
    if (rating < 1 || rating > 5) {
      setSubmitError("Choose a rating from 1 to 5 stars.");
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 8) {
      setSubmitError("Please write a short review (at least 8 characters).");
      return;
    }
    if (trimmed.length > 800) {
      setSubmitError("Your review must be 800 characters or fewer.");
      return;
    }

    setSubmitting(true);
    try {
      await createProductReview({ productId, rating, comment: trimmed });
      setComment("");
      setRating(0);
      toast({
        variant: "success",
        title: "Review submitted",
        description: "Thanks for sharing your experience with this product.",
      });
      handleReviewChanged();
    } catch (err) {
      const message = getErrorMessage(err, "We could not submit your review.");
      setSubmitError(message);
      toast({
        variant: "error",
        title: "Review not submitted",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-10 overflow-hidden rounded-[2.5rem] border border-border/70 bg-card/90 p-5 shadow-sm backdrop-blur sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            <Sparkles className="size-3.5" />
            Reviews &amp; ratings
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
            What shoppers say
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Real feedback from GreenBasket customers about{" "}
            <span className="font-semibold text-brand-deep">{productName}</span>.
            Signed-in customer accounts can write one review per product and
            edit or delete it anytime.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3">
          <div>
            <p className="text-3xl font-extrabold tracking-tight text-brand-deep">
              {summary.averageRating > 0 ? summary.averageRating.toFixed(1) : "—"}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Average rating
            </p>
          </div>
          <div className="h-10 w-px bg-amber-200/80" />
          <div>
            <Stars value={summary.averageRating} size="md" />
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {summary.totalReviews}{" "}
              {summary.totalReviews === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-5">
          <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-secondary/60 to-background p-5">
            <p className="text-sm font-bold text-brand-deep">Rating breakdown</p>
            <div className="mt-4 space-y-2.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count =
                  summary.breakdown[star as 1 | 2 | 3 | 4 | 5] ?? 0;
                const percent =
                  summary.totalReviews > 0
                    ? (count / summary.totalReviews) * 100
                    : 0;
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="w-8 text-xs font-bold text-muted-foreground">
                      {star}★
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(count / maxBreakdown) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
                      />
                    </div>
                    <span className="w-10 text-right text-xs font-semibold text-muted-foreground">
                      {summary.totalReviews > 0 ? `${Math.round(percent)}%` : "0%"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-border/70 bg-background/70 p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary">
                <PenLine className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-brand-deep">Write a review</p>
                <p className="text-xs text-muted-foreground">
                  Share your rating and experience.
                </p>
              </div>
            </div>

            {sessionPending ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Checking your account…
              </div>
            ) : !session?.user ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
                <p className="flex items-start gap-2">
                  <Lock className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>
                    Sign in with a customer account to write a review.{" "}
                    <Link
                      href={`/login?next=${encodeURIComponent(
                        `/product/${productId}`,
                      )}`}
                      className="font-bold text-primary hover:underline"
                    >
                      Sign in
                    </Link>
                  </span>
                </p>
              </div>
            ) : !isCustomer ? (
              <div className="mt-4 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 text-sm text-amber-900">
                <p className="flex items-start gap-2">
                  <Lock className="mt-0.5 size-4 shrink-0 text-amber-700" />
                  <span>
                    Only customer accounts can write reviews. Store manager and
                    admin accounts can edit or remove reviews from the review
                    list instead.
                  </span>
                </p>
              </div>
            ) : loading && !data ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Checking review eligibility…
              </div>
            ) : error && !data ? (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                Reviews could not be loaded right now, so review eligibility
                can&apos;t be confirmed.
              </div>
            ) : data && !canReview ? (
              <div className="mt-4 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 text-sm text-amber-900">
                <p className="flex items-start gap-2">
                  <Lock className="mt-0.5 size-4 shrink-0 text-amber-700" />
                  <span>
                    {hasReviewed
                      ? "You have already reviewed this product. Use Edit or Delete on your review card in the list."
                      : reviewReason ||
                        "Only customer accounts can write reviews."}
                  </span>
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    Your rating
                  </label>
                  <RatingPicker
                    value={rating}
                    onChange={setRating}
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label
                    htmlFor={`review-comment-${productId}`}
                    className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    Your review
                  </label>
                  <textarea
                    id={`review-comment-${productId}`}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    disabled={submitting}
                    rows={4}
                    maxLength={800}
                    placeholder="What did you like? Freshness, taste, packaging, delivery..."
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Minimum 8 characters.</span>
                    <span>{comment.length}/800</span>
                  </div>
                </div>
                {submitError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                  >
                    {submitError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/10 transition-all hover:-translate-y-0.5 hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MessageSquarePlus className="size-4" />
                  )}
                  {submitting ? "Submitting..." : "Submit review"}
                </button>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Only customer accounts can submit a review, with one review
                  per product. You can edit or delete your review at any time.
                </p>
              </form>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-brand-deep">Customer reviews</p>
            {data && (
              <button
                type="button"
                onClick={refetch}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Refresh
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {mutationError && (
              <p
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                {mutationError}
              </p>
            )}
            {loading && !data ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="rounded-3xl border border-border/70 bg-background/70 p-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="skeleton-shimmer size-11 rounded-2xl" />
                      <div className="space-y-2">
                        <div className="skeleton-shimmer h-3.5 w-28 rounded-full" />
                        <div className="skeleton-shimmer h-3 w-36 rounded-full" />
                      </div>
                    </div>
                    <div className="skeleton-shimmer mt-4 h-3 w-full rounded-full" />
                    <div className="skeleton-shimmer mt-2 h-3 w-4/5 rounded-full" />
                  </div>
                ))}
              </div>
            ) : error && !data ? (
              <ErrorState
                title="Could not load reviews"
                message={error}
                onRetry={refetch}
              />
            ) : reviews.length === 0 ? (
              <EmptyState
                icon={Star}
                eyebrow="No reviews yet"
                title="Be the first to review"
                description="Share your experience with this product. Customer ratings and feedback will appear here."
              />
            ) : (
              <AnimatePresence initial={false}>
                {reviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    canManage={
                      Boolean(currentUserId) &&
                      (isAdmin || review.userId === currentUserId)
                    }
                    onSave={(nextRating, nextComment) =>
                      handleUpdateReview(review, nextRating, nextComment)
                    }
                    onDelete={() => handleDeleteReview(review)}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
