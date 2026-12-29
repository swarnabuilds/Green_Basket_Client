import { apiRequest } from "@/lib/api-client";

export type ProductReview = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userImage: string | null;
  rating: number;
  comment: string;
  createdAt: string | null;
  verifiedPurchase: boolean;
};

export type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
};

export type ProductReviewsResponse = {
  reviews: ProductReview[];
  summary: ReviewSummary;
  canReview: boolean;
  reviewReason?: string | null;
  myReview?: ProductReview | null;
};

type RawReviewsResponse = Partial<ProductReviewsResponse> & {
  reviews?: Partial<ProductReview>[];
  averageRating?: number;
  totalReviews?: number;
  rating?: number;
  count?: number;
};

function clampRating(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(5, Math.max(0, Math.round(n * 10) / 10));
}

function normalizeReview(raw: Partial<ProductReview>, index: number): ProductReview {
  const rating = Math.min(5, Math.max(1, Math.round(clampRating(raw.rating) || 5)));
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : `review-${index}`,
    productId: typeof raw.productId === "string" ? raw.productId : "",
    userId: typeof raw.userId === "string" ? raw.userId : "",
    userName:
      typeof raw.userName === "string" && raw.userName.trim()
        ? raw.userName
        : "GreenBasket customer",
    userImage: typeof raw.userImage === "string" ? raw.userImage : null,
    rating,
    comment: typeof raw.comment === "string" ? raw.comment.trim() : "",
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    verifiedPurchase: Boolean(raw.verifiedPurchase),
  };
}

function buildSummary(reviews: ProductReview[], raw?: RawReviewsResponse): ReviewSummary {
  const breakdown: ReviewSummary["breakdown"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const review of reviews) {
    const key = Math.min(5, Math.max(1, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    breakdown[key] += 1;
  }

  const totalReviews =
    typeof raw?.summary?.totalReviews === "number"
      ? raw.summary.totalReviews
      : typeof raw?.totalReviews === "number"
        ? raw.totalReviews
        : typeof raw?.count === "number"
          ? raw.count
          : reviews.length;

  const averageRating =
    typeof raw?.summary?.averageRating === "number"
      ? clampRating(raw.summary.averageRating)
      : typeof raw?.averageRating === "number"
        ? clampRating(raw.averageRating)
        : typeof raw?.rating === "number"
          ? clampRating(raw.rating)
          : reviews.length > 0
            ? clampRating(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length)
            : 0;

  return { averageRating, totalReviews, breakdown: raw?.summary?.breakdown ?? breakdown };
}

export async function getProductReviews(
  productId: string,
  signal?: AbortSignal,
): Promise<ProductReviewsResponse> {
  const raw = await apiRequest<RawReviewsResponse>(
    `/api/products/${encodeURIComponent(productId)}/reviews`,
    { signal },
  );

  const reviews = Array.isArray(raw.reviews)
    ? raw.reviews.map((review, index) => normalizeReview(review, index))
    : [];

  const summary = buildSummary(reviews, raw);
  const canReview = typeof raw.canReview === "boolean" ? raw.canReview : false;

  return {
    reviews,
    summary,
    canReview,
    reviewReason:
      typeof raw.reviewReason === "string" ? raw.reviewReason : null,
    myReview: raw.myReview ? normalizeReview(raw.myReview, -1) : null,
  };
}

export async function createProductReview(input: {
  productId: string;
  rating: number;
  comment: string;
}) {
  return apiRequest<{ review?: Partial<ProductReview>; message?: string }>(
    `/api/products/${encodeURIComponent(input.productId)}/reviews`,
    {
      method: "POST",
      json: {
        rating: input.rating,
        comment: input.comment,
      },
    },
  );
}

export async function updateProductReview(input: {
  productId: string;
  reviewId: string;
  rating: number;
  comment: string;
}) {
  return apiRequest<{
    review?: Partial<ProductReview>;
    summary?: Partial<ReviewSummary>;
    message?: string;
  }>(
    `/api/products/${encodeURIComponent(input.productId)}/reviews/${encodeURIComponent(input.reviewId)}`,
    {
      method: "PATCH",
      json: {
        rating: input.rating,
        comment: input.comment,
      },
    },
  );
}

export async function deleteProductReview(input: {
  productId: string;
  reviewId: string;
}) {
  return apiRequest<{
    reviewId?: string;
    summary?: Partial<ReviewSummary>;
    message?: string;
  }>(
    `/api/products/${encodeURIComponent(input.productId)}/reviews/${encodeURIComponent(input.reviewId)}`,
    { method: "DELETE" },
  );
}
