"use client";

import { useId, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Mail,
  Save,
  ShieldCheck,
  Store,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { Avatar, Spinner, formatDate } from "@/components/dashboard/shared";
import { PasswordChangeCard } from "@/components/dashboard/password-change-card";
import { getErrorMessage } from "@/lib/api-client";
import { uploadImageToImgbb } from "@/lib/image";
import type { DashboardProfile } from "@/lib/order-types";
import { cn } from "@/lib/utils";

export type ProfileSaveInput = {
  name: string;
  email: string;
  image: string | null;
};

type ProfileEditorProps = {
  profile: DashboardProfile;
  roleLabel: string;
  title: string;
  description: string;
  storeName?: string;
  onSubmit: (
    input: ProfileSaveInput,
  ) => Promise<{ user: DashboardProfile; message?: string }>;
  onSaved?: (user: DashboardProfile) => void;
};

type FieldErrors = {
  name?: string;
  email?: string;
};

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

/**
 * Shared profile view + edit form used by Store Managers and Customers.
 * The parent should pass `key={profile.updatedAt}` so the form remounts with
 * the newest saved values after a successful update.
 */
export function ProfileEditor({
  profile,
  roleLabel,
  title,
  description,
  storeName,
  onSubmit,
  onSaved,
}: ProfileEditorProps) {
  const { toast } = useToast();
  const fileInputId = useId();

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [image, setImage] = useState(profile.image ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const savedImage = profile.image ?? "";
  const dirty =
    name.trim() !== profile.name ||
    email.trim().toLowerCase() !== profile.email.toLowerCase() ||
    image !== savedImage;

  const resetForm = () => {
    setName(profile.name);
    setEmail(profile.email);
    setImage(savedImage);
    setErrors({});
    setFormError(null);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImageToImgbb(file, {
        maxSize: 400,
        quality: 0.82,
        name: name.trim() || file.name,
      });
      setImage(url);
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not upload that photo",
        description: getErrorMessage(
          error,
          "Please choose a different image file.",
        ),
      });
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const next: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      next.name = "Name must be at least 2 characters long.";
    } else if (trimmedName.length > 80) {
      next.name = "Name must be 80 characters or fewer.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = "Please enter a valid email address.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const result = await onSubmit({
        name: name.trim(),
        email: email.trim(),
        image: image || null,
      });
      setErrors({});
      setName(result.user.name);
      setEmail(result.user.email);
      setImage(result.user.image ?? "");
      toast({
        variant: "success",
        title: "Profile updated",
        description: result.message || "Your changes have been saved.",
      });
      onSaved?.(result.user);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not save your profile. Please try again.",
      );
      setFormError(message);
      toast({
        variant: "error",
        title: "Could not save profile",
        description: message,
      });
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || uploading;

  return (
    <div className="grid gap-5 lg:grid-cols-[0.85fr_1.35fr] lg:items-start">
      {/* Identity card */}
      <aside className="animate-fade-up relative overflow-hidden rounded-3xl border border-emerald-900/40 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 p-6 text-white shadow-xl shadow-emerald-950/20">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-lime-400/20 blur-3xl"
        />
        <div
          aria-hidden
          className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-25"
        />

        <div className="relative flex flex-col items-center text-center">
          <Avatar
            name={name || profile.name}
            image={image || null}
            className="size-24 rounded-[1.75rem] text-2xl ring-4 ring-white/15"
          />
          <h2 className="mt-4 text-xl font-extrabold tracking-tight">
            {name.trim() || profile.name}
          </h2>
          <p className="mt-1 break-all text-xs text-white/65">{email}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime/20 px-3 py-1.5 text-[11px] font-bold text-brand-lime">
              <UserRound className="size-3.5" />
              {roleLabel}
            </span>
            {profile.emailVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white/85">
                <BadgeCheck className="size-3.5 text-lime-300" />
                Verified
              </span>
            )}
          </div>
        </div>

        <div className="relative mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs">
          <p className="flex items-center gap-2.5 text-white/75">
            <Mail className="size-3.5 shrink-0 text-lime-300" />
            <span className="min-w-0 truncate">{profile.email}</span>
          </p>
          {storeName && (
            <p className="flex items-center gap-2.5 text-white/75">
              <Store className="size-3.5 shrink-0 text-lime-300" />
              <span className="min-w-0 truncate">{storeName}</span>
            </p>
          )}
          <p className="flex items-center gap-2.5 text-white/75">
            <CalendarDays className="size-3.5 shrink-0 text-lime-300" />
            Member since {formatDate(profile.createdAt)}
          </p>
          <p className="flex items-center gap-2.5 text-white/75">
            <ShieldCheck className="size-3.5 shrink-0 text-lime-300" />
            Account status: {profile.active ? "Active" : "Inactive"}
          </p>
        </div>
      </aside>

      {/* Edit form + password security */}
      <div className="space-y-5">
      <div
        className="animate-fade-up rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-7"
        style={{ animationDelay: "60ms" }}
      >
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            <UserRound className="size-3.5" />
            Personal information
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
            {title}
          </h2>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200/70 bg-rose-50/70 px-4 py-3 text-xs font-semibold leading-relaxed text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-bold text-foreground/80"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Your full name"
                aria-invalid={Boolean(errors.name)}
                className={cn(
                  inputClass,
                  errors.name && "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
                )}
              />
              {errors.name && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-bold text-foreground/80"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className={cn(
                  inputClass,
                  errors.email && "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
                )}
              />
              {errors.email && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          {storeName && (
            <div>
              <label
                htmlFor="profile-store"
                className="mb-1.5 block text-xs font-bold text-foreground/80"
              >
                Assigned store
              </label>
              <div className="relative">
                <Store className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="profile-store"
                  type="text"
                  value={storeName}
                  readOnly
                  className={cn(inputClass, "cursor-default bg-secondary/50 pl-10 text-muted-foreground")}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Store assignments are managed by the GreenBasket admin team.
              </p>
            </div>
          )}

          <div>
            <span className="mb-1.5 block text-xs font-bold text-foreground/80">
              Profile photo
            </span>
            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-border bg-background/60 p-4 sm:flex-row sm:items-center">
              <Avatar
                name={name || profile.name}
                image={image || null}
                className="size-16 rounded-2xl text-lg"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-brand-deep">
                  {image ? "Photo ready" : "Add a profile photo"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  JPG or PNG. We resize and upload it automatically so it loads quickly.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label
                    htmlFor={fileInputId}
                    className={cn(
                      "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary",
                      (uploading || saving) && "pointer-events-none opacity-60",
                    )}
                  >
                    {uploading ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    {uploading ? "Uploading…" : image ? "Replace photo" : "Upload photo"}
                  </label>
                  <input
                    id={fileInputId}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={busy}
                    className="sr-only"
                  />
                  {image && (
                    <button
                      type="button"
                      onClick={() => setImage("")}
                      disabled={busy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/10 disabled:opacity-60"
                    >
                      <X className="size-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">
              {dirty
                ? "You have unsaved changes."
                : "Your profile is up to date."}
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={resetForm}
                disabled={!dirty || busy}
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={!dirty || busy}
                aria-busy={saving}
                className={cn(
                  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/10 transition-all hover:bg-primary disabled:pointer-events-none disabled:opacity-50",
                  saving && "btn-loading",
                )}
              >
                {saving ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <Save className="size-3.5" />
                )}
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
      <PasswordChangeCard />
      </div>
    </div>
  );
}
