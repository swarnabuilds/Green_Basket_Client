"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/toast-provider";
import { Spinner } from "@/components/dashboard/shared";
import { authClient } from "@/lib/auth-client";
import { getErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3.5 pr-10 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60";

type PasswordErrors = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

/**
 * Shared password-change card (Admin, Store Manager and Customer profiles).
 * Passwords must be at least 6 characters with an uppercase and a lowercase
 * letter; Better Auth also enforces this server-side.
 */
export function PasswordChangeCard() {
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [saving, setSaving] = useState(false);

  const checks = {
    length: newPassword.length >= 6,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
  };

  const validate = () => {
    const next: PasswordErrors = {};
    if (!currentPassword) {
      next.currentPassword = "Enter your current password.";
    }
    if (!checks.length) {
      next.newPassword = "New password must be at least 6 characters long.";
    } else if (!checks.uppercase) {
      next.newPassword = "New password needs at least one uppercase letter.";
    } else if (!checks.lowercase) {
      next.newPassword = "New password needs at least one lowercase letter.";
    } else if (newPassword === currentPassword) {
      next.newPassword = "New password must be different from your current password.";
    }
    if (confirmPassword !== newPassword || !confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const { error: authError } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (authError) {
        throw new Error(
          authError.message ||
            "Could not update your password. Check your current password and try again.",
        );
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setErrors({});
      toast({
        variant: "success",
        title: "Password updated",
        description: "Your new password is active for your next sign-in.",
      });
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not update your password right now.",
      );
      toast({
        variant: "error",
        title: "Could not change password",
        description: message,
      });
    } finally {
      setSaving(false);
    }
  };

  const inputType = showPasswords ? "text" : "password";

  return (
    <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            <ShieldCheck className="size-3.5" />
            Security
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
            Change password
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Use at least 6 characters with uppercase and lowercase letters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPasswords((value) => !value)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary"
        >
          {showPasswords ? (
            <EyeOff className="size-3.5" />
          ) : (
            <Eye className="size-3.5" />
          )}
          {showPasswords ? "Hide" : "Show"}
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-xs font-bold text-foreground/80"
            >
              Current password
            </label>
            <input
              id="current-password"
              type={inputType}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                if (errors.currentPassword) {
                  setErrors((prev) => ({ ...prev, currentPassword: undefined }));
                }
              }}
              placeholder="Your current password"
              aria-invalid={Boolean(errors.currentPassword)}
              className={cn(
                inputClass,
                errors.currentPassword &&
                  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
              )}
            />
            {errors.currentPassword && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                {errors.currentPassword}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-xs font-bold text-foreground/80"
            >
              New password
            </label>
            <input
              id="new-password"
              type={inputType}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (errors.newPassword) {
                  setErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              placeholder="New password"
              aria-invalid={Boolean(errors.newPassword)}
              className={cn(
                inputClass,
                errors.newPassword &&
                  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
              )}
            />
            {errors.newPassword && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                {errors.newPassword}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
          <div>
            <label
              htmlFor="confirm-new-password"
              className="mb-1.5 block text-xs font-bold text-foreground/80"
            >
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              type={inputType}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              placeholder="Repeat new password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className={cn(
                inputClass,
                errors.confirmPassword &&
                  "border-rose-400 focus:border-rose-400 focus:ring-rose-500/10",
              )}
            />
            {errors.confirmPassword && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-muted-foreground sm:pb-2">
            {[
              { ok: checks.length, label: "6+ characters" },
              { ok: checks.uppercase, label: "Uppercase" },
              { ok: checks.lowercase, label: "Lowercase" },
            ].map((item) => (
              <li
                key={item.label}
                className={cn(item.ok && "text-emerald-600")}
              >
                {item.ok ? "✓" : "○"} {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-end border-t border-border/70 pt-4">
          <button
            type="submit"
            disabled={saving}
            aria-busy={saving}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/10 transition-all hover:bg-primary disabled:pointer-events-none disabled:opacity-60",
              saving && "btn-loading",
            )}
          >
            {saving ? (
              <Spinner className="size-3.5" />
            ) : (
              <KeyRound className="size-3.5" />
            )}
            {saving ? "Updating password…" : "Update password"}
          </button>
        </div>
      </form>
    </section>
  );
}
