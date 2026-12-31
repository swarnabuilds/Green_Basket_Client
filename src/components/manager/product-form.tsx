"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import {
  Boxes,
  Check,
  CheckCircle2,
  DollarSign,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import {
  ProductThumb,
  Spinner,
  formatPrice,
} from "@/components/dashboard/shared";
import { getErrorMessage } from "@/lib/api-client";
import { uploadImageToImgbb } from "@/lib/image";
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
  image?: string;
};

type ProductFormProps = {
  mode: "create" | "edit";
  storeName: string;
  initial?: ApiProduct | null;
  onSubmit: (values: ProductInput) => Promise<void>;
  onCancel?: () => void;
  /** Image URLs already used by other products in the catalogue. */
  existingImages?: string[];
  /** Show the live storefront preview + tips column (used on Add Products). */
  showPreview?: boolean;
};

const inputClass =
  "h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

const errorInputClass =
  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10";

const categoryOptions = Array.from(
  new Set([...categories.map((category) => category.name), "Other"]),
);

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

function FormSection({
  step,
  icon: Icon,
  title,
  hint,
  done,
  children,
}: {
  step: number;
  icon: LucideIcon;
  title: string;
  hint: string;
  done?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-card/90 p-5 shadow-sm backdrop-blur-sm transition-all focus-within:shadow-xl focus-within:shadow-emerald-950/5 sm:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <div className="flex items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-lg shadow-emerald-950/15 ring-1 ring-white/30">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold tracking-tight text-brand-deep">
              {title}
            </h3>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Step {step}
            </span>
            {done && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <CheckCircle2 className="size-3" />
                Ready
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {hint}
          </p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{children}</p>
  );
}

/* -------------------------------------------------------------------------- */
/*  Product form                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Shared Add / Edit product form.
 * Handles validation and image upload, then hands clean values to the parent
 * through `onSubmit`.
 */
export function ProductForm({
  mode,
  storeName,
  initial,
  onSubmit,
  onCancel,
  existingImages,
  showPreview = false,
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
  const [stock, setStock] = useState(initial ? String(initial.stock) : "");
  const [image, setImage] = useState(initial?.image ?? "");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const options = categoryOptions.includes(category)
    ? categoryOptions
    : [category, ...categoryOptions];
  const selectedCategory = categories.find((item) => item.name === category);
  const previewEmoji = selectedCategory?.emoji ?? "🛒";
  const previewTint =
    selectedCategory?.tint ?? "from-emerald-100 via-lime-50 to-teal-100";

  /* --------------------------- Live price preview -------------------------- */

  const priceValue = Number(price);
  const discountValue = Number(discountedPrice);
  const hasValidPrice =
    price.trim() !== "" && Number.isFinite(priceValue) && priceValue > 0;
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

  /* --------------------------- Live stock preview -------------------------- */

  const stockValue = Number(stock);
  const stockState =
    stock.trim() === "" || !Number.isInteger(stockValue) || stockValue < 0
      ? null
      : stockValue === 0
        ? { label: "Out of stock", chip: "bg-rose-500/10 text-rose-600" }
        : stockValue <= 5
          ? { label: "Low stock", chip: "bg-amber-500/10 text-amber-700" }
          : { label: "In stock", chip: "bg-emerald-500/10 text-emerald-700" };

  const takenImages = useMemo(() => {
    const ownImage = (initial?.image || "").trim();
    return new Set(
      (existingImages || [])
        .map((url) => (url || "").trim())
        .filter((url) => url && url !== ownImage),
    );
  }, [existingImages, initial?.image]);

  const isDuplicateImage = (value: string) =>
    Boolean(value.trim()) && takenImages.has(value.trim());

  /* ------------------------ Section readiness (footer) --------------------- */

  const imageReady = Boolean(image.trim()) && !isDuplicateImage(image);
  const detailsReady =
    name.trim().length >= 2 && description.trim().length >= 10;
  const pricingReady =
    hasValidPrice && (discountedPrice.trim() === "" || hasValidDiscount);
  const inventoryReady =
    unit.trim().length > 0 &&
    stock.trim() !== "" &&
    Number.isInteger(stockValue) &&
    stockValue >= 0;
  const readyCount = [
    imageReady,
    detailsReady,
    pricingReady,
    inventoryReady,
  ].filter(Boolean).length;

  const clearError = (key: keyof FieldErrors) => {
    setErrors((previous) =>
      previous[key] ? { ...previous, [key]: undefined } : previous,
    );
  };

  /* ------------------------------- Image upload ---------------------------- */

  const applyImageFile = async (file: File | undefined) => {
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImageToImgbb(file, {
        maxSize: 800,
        quality: 0.8,
        name: name.trim() || file.name,
      });
      if (takenImages.has(url.trim())) {
        const duplicateMessage =
          "This image is already used by another product. Please choose a different, unique photo.";
        setErrors((previous) => ({ ...previous, image: duplicateMessage }));
        toast({
          variant: "error",
          title: "Duplicate product image",
          description: duplicateMessage,
        });
        return;
      }
      setImage(url);
      clearError("image");
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not upload that image",
        description: getErrorMessage(
          error,
          "Please choose a smaller JPG or PNG image.",
        ),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    await applyImageFile(file);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (submitting || uploading) return;
    await applyImageFile(event.dataTransfer.files?.[0]);
  };

  /* -------------------------------- Validation ----------------------------- */

  const validate = ():
    | { values: ProductInput; errors: null }
    | { values: null; errors: FieldErrors } => {
    const next: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedUnit = unit.trim();
    const trimmedImage = image.trim();

    if (!trimmedImage) {
      next.image =
        "Please upload a product photo. Every product needs its own unique image.";
    } else if (takenImages.has(trimmedImage)) {
      next.image =
        "This image is already used by another product. Please upload a unique image.";
    }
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
        image: trimmedImage,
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
      if (/image|photo/i.test(message)) {
        setErrors((previous) => ({ ...previous, image: message }));
      }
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

  /* ------------------------------- Form body ------------------------------- */

  const formBody = (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {formError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200/70 bg-rose-50/70 px-4 py-3 text-xs font-semibold leading-relaxed text-rose-700"
        >
          {formError}
        </div>
      )}

      {/* 1. Photo */}
      <FormSection
        step={1}
        icon={ImagePlus}
        title="Product photo"
        hint={
          mode === "create"
            ? `Upload a unique photo for this product. It will be added to ${storeName} under your logged-in account.`
            : "Keep this product's photo or replace it with a unique image not used by another product."
        }
        done={imageReady}
      >
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "relative overflow-hidden rounded-2xl border-2 border-dashed p-3 transition-all",
            dragging
              ? "border-primary bg-primary/10 ring-4 ring-primary/10"
              : "border-border bg-secondary/30 hover:border-primary/40 hover:bg-primary/5",
            image && "border-solid border-primary/20 bg-secondary/20",
          )}
        >
          {image ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative w-full shrink-0 overflow-hidden rounded-2xl sm:w-52">
                <ProductThumb
                  image={image}
                  emoji={previewEmoji}
                  tint={previewTint}
                  alt={name.trim() || "Product preview"}
                  className="aspect-[4/3] w-full"
                  emojiClassName="text-5xl drop-shadow-sm"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep shadow-sm backdrop-blur">
                  Photo ready
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-brand-deep">
                  Great shot! Your photo is ready.
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Images are resized and uploaded automatically so the shop loads fast. Drop
                  a new file here or use the buttons below.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <label
                    htmlFor={fileInputId}
                    className={cn(
                      "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-4 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary",
                      busy && "pointer-events-none opacity-60",
                    )}
                  >
                    {uploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5 text-primary" />
                    )}
                    {uploading ? "Uploading image…" : "Replace image"}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setImage("");
                      setErrors((previous) => ({
                        ...previous,
                        image: undefined,
                      }));
                    }}
                    disabled={busy}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <label
              htmlFor={fileInputId}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-xl px-4 py-9 text-center",
                busy && "pointer-events-none opacity-60",
              )}
            >
              <span className="grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-lg shadow-emerald-950/15">
                {uploading ? (
                  <Loader2 className="size-7 animate-spin" />
                ) : (
                  <ImagePlus className="size-7" />
                )}
              </span>
              <span className="mt-4 text-sm font-extrabold text-brand-deep">
                {uploading ? "Uploading image…" : "Upload product image"}
              </span>
              <span className="mt-1 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
                Click to browse or drag &amp; drop a JPG or PNG up to 8 MB.
                Required: each product must have its own unique photo not used
                by another product.
              </span>
              <span className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-deep px-4 text-[11px] font-bold text-white shadow-md shadow-emerald-950/15">
                <Upload className="size-3.5" />
                Choose image
              </span>
            </label>
          )}

          <input
            id={fileInputId}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={busy}
            className="sr-only"
          />
        </div>
        {errors.image && <FieldError>{errors.image}</FieldError>}
      </FormSection>

      {/* 2. Category */}
      <FormSection
        step={2}
        icon={Tag}
        title="Grocery category"
        hint="Pick the shelf this product belongs to. It sets the emoji and colour."
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {options.map((option) => {
            const match = categories.find((item) => item.name === option);
            const active = category === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setCategory(option);
                  clearError("category");
                }}
                aria-pressed={active}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all",
                  active
                    ? "border-primary bg-primary/5 shadow-md shadow-emerald-950/10 ring-2 ring-primary/25"
                    : "border-border/70 bg-background hover:border-primary/30 hover:bg-secondary/40",
                )}
              >
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-xl",
                    match?.tint ?? "from-emerald-100 to-lime-100",
                  )}
                >
                  {match?.emoji ?? "🛒"}
                </span>
                <span className="min-w-0 text-xs font-bold leading-tight text-brand-deep">
                  {option}
                </span>
                {active && (
                  <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-primary text-white shadow-sm">
                    <Check className="size-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {errors.category && <FieldError>{errors.category}</FieldError>}
      </FormSection>

      {/* 3. Basic details */}
      <FormSection
        step={3}
        icon={Store}
        title="Product details"
        hint="The store name comes from your account. Add a clear name and a short description."
        done={detailsReady}
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-store"
                className="mb-1.5 block text-xs font-bold text-foreground/80"
              >
                Store name
              </label>
              <div className="relative">
                <Store className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="product-store"
                  type="text"
                  value={storeName}
                  readOnly
                  className={cn(
                    inputClass,
                    "cursor-default bg-secondary/50 pl-11 text-muted-foreground",
                  )}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Your logged-in account&apos;s store — linked automatically.
              </p>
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
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </div>
          </div>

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
                "w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10",
                errors.description && errorInputClass,
              )}
            />
            {errors.description && (
              <FieldError>{errors.description}</FieldError>
            )}
          </div>
        </div>
      </FormSection>

      {/* 4. Pricing */}
      <FormSection
        step={4}
        icon={DollarSign}
        title="Price &amp; discount"
        hint="Set the regular price. Add a discounted price only when the product is on sale."
        done={pricingReady}
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-price"
                className="mb-1.5 block text-xs font-bold text-foreground/80"
              >
                Price (USD)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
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
                  className={cn(
                    inputClass,
                    "pl-8",
                    errors.price && errorInputClass,
                  )}
                />
              </div>
              {errors.price && <FieldError>{errors.price}</FieldError>}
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
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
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
                    "pl-8",
                    errors.discountedPrice && errorInputClass,
                  )}
                />
              </div>
              {errors.discountedPrice ? (
                <FieldError>{errors.discountedPrice}</FieldError>
              ) : (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Must be lower than the regular price.
                </p>
              )}
            </div>
          </div>

          {effectivePreview !== null && (
            <div className="animate-fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 px-4 py-3.5 text-white shadow-lg shadow-emerald-950/15">
              <div
                aria-hidden
                className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-20"
              />
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-brand-lime backdrop-blur">
                    <Tag className="size-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                      Shoppers will pay
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold tracking-tight text-white">
                        {formatPrice(effectivePreview)}
                      </span>
                      {hasValidDiscount && (
                        <span className="text-xs font-semibold text-white/50 line-through">
                          {formatPrice(priceValue)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {hasValidDiscount && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-lime-400/20 px-3 py-1.5 text-[11px] font-extrabold text-lime-200 ring-1 ring-inset ring-lime-300/30">
                    <Sparkles className="size-3.5" />
                    Save {savingsPercent}%
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </FormSection>

      {/* 5. Inventory */}
      <FormSection
        step={5}
        icon={Boxes}
        title="Unit &amp; stock"
        hint="How is it sold, and how many do you have ready to ship?"
        done={inventoryReady}
      >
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
            {errors.unit ? (
              <FieldError>{errors.unit}</FieldError>
            ) : (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Shown next to the price, like “$2.49 / 500 g”.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="product-stock"
                className="text-xs font-bold text-foreground/80"
              >
                Stock quantity
              </label>
              {stockState && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    stockState.chip,
                  )}
                >
                  {stockState.label}
                </span>
              )}
            </div>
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
              <FieldError>{errors.stock}</FieldError>
            ) : (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                5 or fewer triggers a low-stock alert.
              </p>
            )}
          </div>
        </div>
      </FormSection>

      {/* Footer */}
      <div className="rounded-[1.75rem] border border-border/70 bg-card/80 p-4 shadow-sm backdrop-blur sm:p-5">
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {[imageReady, detailsReady, pricingReady, inventoryReady].map(
                (ready, index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-1.5 w-8 rounded-full transition-colors",
                      ready ? "bg-primary" : "bg-border",
                    )}
                  />
                ),
              )}
            </div>
            <span className="text-[11px] font-bold text-muted-foreground">
              {readyCount} of 4 details ready
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              aria-busy={submitting}
              className={cn(
                "group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 via-green-600 to-lime-500 px-7 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-950/25 disabled:pointer-events-none disabled:opacity-60",
                submitting && "btn-loading",
              )}
            >
              {submitting ? (
                <Spinner className="size-4" />
              ) : mode === "create" ? (
                <Plus className="size-4 transition-transform group-hover:rotate-90" />
              ) : (
                <Save className="size-4" />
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
        </div>
      </div>
    </form>
  );

  if (!showPreview) return formBody;

  /* ------------------------- Preview + tips column ------------------------- */

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px] xl:items-start">
      {formBody}

      <aside className="space-y-5 xl:sticky xl:top-24">
        {/* Live storefront preview */}
        <div className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card/90 p-4 shadow-xl shadow-emerald-950/5 backdrop-blur-sm">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent" />
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full bg-lime-300/20 blur-2xl" />
          <div className="relative flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              <Eye className="size-3.5" />
              Live preview
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-500/15">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              Updates live
            </span>
          </div>

          <div className="relative mt-3 overflow-hidden rounded-2xl">
            <ProductThumb
              image={image || null}
              emoji={previewEmoji}
              tint={previewTint}
              alt={name.trim() || "Product preview"}
              className="aspect-[4/3] w-full"
              emojiClassName="text-7xl drop-shadow-sm"
            />
            <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold text-brand-deep shadow-sm backdrop-blur">
              {previewEmoji} {category}
            </span>
            {hasValidDiscount && (
              <span className="absolute right-3 top-3 rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-md">
                -{savingsPercent}%
              </span>
            )}
          </div>

          <div className="mt-4 px-1">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
              <Store className="size-3" />
              <span className="truncate">{storeName}</span>
            </p>
            <h3
              className={cn(
                "mt-1.5 text-lg font-extrabold leading-tight tracking-tight text-brand-deep",
                !name.trim() && "text-muted-foreground/50",
              )}
            >
              {name.trim() || "Your product name"}
            </h3>
            <p
              className={cn(
                "mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground",
                !description.trim() && "italic text-muted-foreground/60",
              )}
            >
              {description.trim() ||
                "A short, helpful description will appear here."}
            </p>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <div className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      "text-2xl font-extrabold tracking-tight text-brand-deep",
                      effectivePreview === null && "text-muted-foreground/50",
                    )}
                  >
                    {effectivePreview !== null
                      ? formatPrice(effectivePreview)
                      : "$0.00"}
                  </span>
                  {hasValidDiscount && (
                    <span className="text-xs font-semibold text-muted-foreground line-through">
                      {formatPrice(priceValue)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                  per {unit.trim() || "unit"}
                </p>
              </div>
              {stockState && (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold",
                    stockState.chip,
                  )}
                >
                  {stockState.label}
                </span>
              )}
            </div>

            <div className="mt-4 flex h-11 select-none items-center justify-center gap-1.5 rounded-full bg-brand-deep text-xs font-bold text-white/90">
              <Plus className="size-3.5" />
              Add to basket
            </div>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              Shoppers will see this card in the shop.
            </p>
          </div>
        </div>

        {/* Tips */}
        <div className="rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/40 p-5 shadow-sm">
          <h4 className="flex items-center gap-2 text-sm font-extrabold text-brand-deep">
            <Sparkles className="size-4 text-primary" />
            Tips for a great listing
          </h4>
          <ul className="mt-3.5 space-y-3 text-[11px] leading-relaxed text-muted-foreground">
            <li className="flex gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-primary shadow-sm">
                <ImagePlus className="size-3.5" />
              </span>
              <span>
                <strong className="text-foreground/80">
                  Use a unique photo.
                </strong>{" "}
                Each product needs its own clear image — photos already used by
                another product are rejected.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-amber-600 shadow-sm">
                <Tag className="size-3.5" />
              </span>
              <span>
                <strong className="text-foreground/80">Price clearly.</strong>{" "}
                Add a discounted price to show a strikethrough and savings badge
                automatically.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-emerald-600 shadow-sm">
                <Boxes className="size-3.5" />
              </span>
              <span>
                <strong className="text-foreground/80">
                  Keep stock accurate.
                </strong>{" "}
                You will get a low-stock alert when 5 or fewer units remain.
              </span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
