"use client";

import { useId, useState } from "react";
import {
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Store,
  Tag,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import {
  ProductThumb,
  Spinner,
  formatPrice,
} from "@/components/dashboard/shared";
import { getErrorMessage } from "@/lib/api-client";
import { fileToCompressedDataUrl } from "@/lib/image";
import type { ProductInput } from "@/lib/manager-api";
import type { ApiProduct } from "@/lib/product-api";
import { categories } from "@/lib/products";
import { cn } from "@/lib/utils";

type FieldErrors = {
  name?: string;
  category?: string;
  description?: string;
  price?: string;
  discountedPrice?: string;
  unit?: string;
  stock?: string;
};

type ProductFormProps = {
  mode: "create" | "edit";
  storeName: string;
  initial?: ApiProduct | null;
  onSubmit: (values: ProductInput) => Promise<void>;
  onCancel?: () => void;
};

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

const errorInputClass =
  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10";

const categoryOptions = Array.from(
  new Set([...categories.map((category) => category.name), "Other"]),
);

/**
 * Shared Add / Edit product form.
 * Handles validation and client-side image compression, then hands clean
 * values to the parent through `onSubmit`.
 */
export function ProductForm({
  mode,
  storeName,
  initial,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const { toast } = useToast();
  const fileInputId = useId();

  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(
    initial?.category ?? "Fruits & Veggies",
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [discountedPrice, setDiscountedPrice] = useState(
    initial?.discountedPrice !== null && initial?.discountedPrice !== undefined
      ? String(initial.discountedPrice)
      : "",
  );
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [stock, setStock] = useState(
    initial ? String(initial.stock) : "",
  );
  const [image, setImage] = useState(initial?.image ?? "");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const options = categoryOptions.includes(category)
    ? categoryOptions
    : [category, ...categoryOptions];
  const selectedCategory = categories.find((item) => item.name === category);
  const previewEmoji = selectedCategory?.emoji ?? "🛒";
  const previewTint =
    selectedCategory?.tint ?? "from-emerald-100 via-lime-50 to-teal-100";

  const priceValue = Number(price);
  const discountValue = Number(discountedPrice);
  const hasValidPrice = price.trim() !== "" && Number.isFinite(priceValue) && priceValue > 0;
  const hasValidDiscount =
    discountedPrice.trim() !== "" &&
    Number.isFinite(discountValue) &&
    discountValue > 0 &&
    hasValidPrice &&
    discountValue < priceValue;
  const effectivePreview = hasValidDiscount
    ? discountValue
    : hasValidPrice
      ? priceValue
      : null;
  const savingsPercent =
    hasValidDiscount && hasValidPrice
      ? Math.round((1 - discountValue / priceValue) * 100)
      : 0;

  const clearError = (key: keyof FieldErrors) => {
    setErrors((previous) =>
      previous[key] ? { ...previous, [key]: undefined } : previous,
    );
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file, {
        maxSize: 800,
        quality: 0.8,
      });
      setImage(dataUrl);
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not use that image",
        description: getErrorMessage(
          error,
          "Please choose a smaller JPG or PNG image.",
        ),
      });
    } finally {
      setUploading(false);
    }
  };

  const validate = ():
    | { values: ProductInput; errors: null }
    | { values: null; errors: FieldErrors } => {
    const next: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedUnit = unit.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      next.name = "Product name must be between 2 and 80 characters.";
    }
    if (!options.includes(category)) {
      next.category = "Please choose a valid grocery category.";
    }
    if (trimmedDescription.length < 10 || trimmedDescription.length > 600) {
      next.description = "Description must be between 10 and 600 characters.";
    }
    if (
      price.trim() === "" ||
      !Number.isFinite(priceValue) ||
      priceValue <= 0 ||
      priceValue > 100000
    ) {
      next.price = "Enter a price greater than 0.";
    }

    let nextDiscounted: number | null = null;
    if (discountedPrice.trim() !== "") {
      if (!Number.isFinite(discountValue) || discountValue <= 0) {
        next.discountedPrice =
          "Enter a discounted price greater than 0, or leave it blank.";
      } else if (
        Number.isFinite(priceValue) &&
        priceValue > 0 &&
        discountValue >= priceValue
      ) {
        next.discountedPrice =
          "Discounted price must be lower than the regular price.";
      } else {
        nextDiscounted = Math.round(discountValue * 100) / 100;
      }
    }

    if (trimmedUnit.length < 1 || trimmedUnit.length > 30) {
      next.unit = "Unit must be 1 to 30 characters (for example: 500 g).";
    }

    const stockValue = Number(stock);
    if (
      stock.trim() === "" ||
      !Number.isInteger(stockValue) ||
      stockValue < 0 ||
      stockValue > 100000
    ) {
      next.stock = "Stock quantity must be a whole number of 0 or more.";
    }

    if (Object.keys(next).length > 0) {
      return { values: null, errors: next };
    }

    return {
      errors: null,
      values: {
        name: trimmedName,
        category,
        description: trimmedDescription,
        price: Math.round(priceValue * 100) / 100,
        discountedPrice: nextDiscounted,
        unit: trimmedUnit,
        stock: stockValue,
        image: image || null,
      },
    };
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validate();
    setErrors(result.errors ?? {});
    setFormError(null);
    if (!result.values) return;

    setSubmitting(true);
    try {
      await onSubmit(result.values);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not save this product. Please try again.",
      );
      setFormError(message);
      toast({
        variant: "error",
        title: "Could not save product",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || uploading;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {formError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200/70 bg-rose-50/70 px-4 py-3 text-xs font-semibold leading-relaxed text-rose-700"
        >
          {formError}
        </div>
      )}

      {/* Image upload */}
      <div>
        <span className="mb-1.5 block text-xs font-bold text-foreground/80">
          Product image
        </span>
        <div className="grid gap-4 sm:grid-cols-[1.15fr_1fr] sm:items-center">
          <div className="relative overflow-hidden rounded-2xl border border-border/70">
            <ProductThumb
              image={image || null}
              emoji={previewEmoji}
              tint={previewTint}
              alt={name.trim() || "Product preview"}
              className="aspect-[4/3] w-full"
              emojiClassName="text-6xl drop-shadow-sm"
            />
            <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep shadow-sm backdrop-blur">
              {image ? "Photo ready" : "Preview"}
            </span>
            {image && (
              <button
                type="button"
                onClick={() => setImage("")}
                disabled={busy}
                aria-label="Remove product image"
                className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-rose-600 shadow-sm backdrop-blur transition-colors hover:bg-white disabled:opacity-60"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor={fileInputId}
              className={cn(
                "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary",
                busy && "pointer-events-none opacity-60",
              )}
            >
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4 text-primary" />
              )}
              {uploading
                ? "Processing image…"
                : image
                  ? "Replace image"
                  : "Upload product image"}
            </label>
            <input
              id={fileInputId}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={busy}
              className="sr-only"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              JPG or PNG up to 8 MB. Images are resized automatically so the
              storefront loads fast. If you skip this, the category emoji is
              shown instead.
            </p>
          </div>
        </div>
      </div>

      {/* Store + name */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="product-store"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Store name
          </label>
          <div className="relative">
            <Store className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="product-store"
              type="text"
              value={storeName}
              readOnly
              className={cn(
                inputClass,
                "cursor-default bg-secondary/50 pl-10 text-muted-foreground",
              )}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="product-name"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Product name
          </label>
          <input
            id="product-name"
            type="text"
            value={name}
            maxLength={80}
            onChange={(event) => {
              setName(event.target.value);
              clearError("name");
            }}
            placeholder="e.g. Organic Baby Spinach"
            aria-invalid={Boolean(errors.name)}
            className={cn(inputClass, errors.name && errorInputClass)}
          />
          {errors.name && (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.name}
            </p>
          )}
        </div>
      </div>

      {/* Category */}
      <div>
        <label
          htmlFor="product-category"
          className="mb-1.5 block text-xs font-bold text-foreground/80"
        >
          Grocery category
        </label>
        <select
          id="product-category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            clearError("category");
          }}
          aria-invalid={Boolean(errors.category)}
          className={cn(
            inputClass,
            "cursor-pointer appearance-none",
            errors.category && errorInputClass,
          )}
        >
          {options.map((option) => {
            const match = categories.find((item) => item.name === option);
            return (
              <option key={option} value={option}>
                {match ? `${match.emoji} ${option}` : option}
              </option>
            );
          })}
        </select>
        {errors.category && (
          <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
            {errors.category}
          </p>
        )}
      </div>

      {/* Description */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="product-description"
            className="text-xs font-bold text-foreground/80"
          >
            Description
          </label>
          <span className="text-[10px] font-semibold text-muted-foreground">
            {description.trim().length}/600
          </span>
        </div>
        <textarea
          id="product-description"
          rows={4}
          value={description}
          maxLength={600}
          onChange={(event) => {
            setDescription(event.target.value);
            clearError("description");
          }}
          placeholder="Tell shoppers what makes this product special — freshness, origin, taste or best uses."
          aria-invalid={Boolean(errors.description)}
          className={cn(
            "w-full resize-y rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10",
            errors.description && errorInputClass,
          )}
        />
        {errors.description && (
          <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
            {errors.description}
          </p>
        )}
      </div>

      {/* Price + discount */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="product-price"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Price (USD)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
              $
            </span>
            <input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                clearError("price");
                clearError("discountedPrice");
              }}
              placeholder="0.00"
              aria-invalid={Boolean(errors.price)}
              className={cn(inputClass, "pl-7", errors.price && errorInputClass)}
            />
          </div>
          {errors.price && (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.price}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="product-discount"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Discounted price{" "}
            <span className="font-medium text-muted-foreground">
              (optional)
            </span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
              $
            </span>
            <input
              id="product-discount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={discountedPrice}
              onChange={(event) => {
                setDiscountedPrice(event.target.value);
                clearError("discountedPrice");
              }}
              placeholder="Leave blank if not on sale"
              aria-invalid={Boolean(errors.discountedPrice)}
              className={cn(
                inputClass,
                "pl-7",
                errors.discountedPrice && errorInputClass,
              )}
            />
          </div>
          {errors.discountedPrice ? (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.discountedPrice}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Must be lower than the regular price.
            </p>
          )}
        </div>
      </div>

      {effectivePreview !== null && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs font-semibold text-brand-deep">
          <Tag className="size-4 text-primary" />
          Shoppers will pay{" "}
          <span className="font-extrabold">{formatPrice(effectivePreview)}</span>
          {hasValidDiscount && (
            <>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                <Sparkles className="size-3" />
                Save {savingsPercent}%
              </span>
              <span className="text-muted-foreground line-through">
                {formatPrice(priceValue)}
              </span>
            </>
          )}
        </div>
      )}

      {/* Unit + stock */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="product-unit"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Unit
          </label>
          <input
            id="product-unit"
            type="text"
            value={unit}
            maxLength={30}
            onChange={(event) => {
              setUnit(event.target.value);
              clearError("unit");
            }}
            placeholder="e.g. 500 g, 1 kg, 6 pcs"
            aria-invalid={Boolean(errors.unit)}
            className={cn(inputClass, errors.unit && errorInputClass)}
          />
          {errors.unit && (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.unit}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="product-stock"
            className="mb-1.5 block text-xs font-bold text-foreground/80"
          >
            Stock quantity
          </label>
          <input
            id="product-stock"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={stock}
            onChange={(event) => {
              setStock(event.target.value);
              clearError("stock");
            }}
            placeholder="e.g. 24"
            aria-invalid={Boolean(errors.stock)}
            className={cn(inputClass, errors.stock && errorInputClass)}
          />
          {errors.stock ? (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
              {errors.stock}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              5 or fewer triggers a low-stock alert.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2.5 border-t border-border/70 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/10 transition-all hover:bg-primary disabled:pointer-events-none disabled:opacity-60"
        >
          {submitting ? (
            <Spinner className="size-3.5" />
          ) : mode === "create" ? (
            <Plus className="size-4" />
          ) : (
            <Save className="size-3.5" />
          )}
          {submitting
            ? mode === "create"
              ? "Adding product…"
              : "Saving changes…"
            : mode === "create"
              ? "Add Product"
              : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
