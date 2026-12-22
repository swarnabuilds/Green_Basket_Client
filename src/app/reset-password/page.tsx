"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  X,
} from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useToast } from "@/components/toast-provider";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const passwordRules = [
    { label: "At least 6 characters", valid: password.length >= 6 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "One lowercase letter", valid: /[a-z]/.test(password) },
  ];
  const passwordIsValid = passwordRules.every((rule) => rule.valid);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!passwordIsValid) {
      setError(
        "Password must be at least 6 characters and contain one uppercase and one lowercase letter.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please try again.");
      return;
    }

    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
      toast({
        variant: "error",
        title: "Invalid reset link",
        description:
          "This password reset link is missing or expired. Please request a new one.",
      });
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (resetError) {
        toast({
          variant: "error",
          title: "Password reset failed",
          description:
            resetError.message ||
            "This reset link may have expired. Please request a new one.",
        });
        return;
      }

      toast({
        variant: "success",
        title: "Password updated",
        description: "You can now sign in with your new password.",
      });
      router.push("/login");
    } catch {
      toast({
        variant: "error",
        title: "Password reset failed",
        description: "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a fresh password for your GreenBasket account."
      footer={
        <p>
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-bold text-primary transition-colors hover:text-brand-deep"
          >
            Back to login
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="reset-password" className="text-sm font-semibold text-brand-deep">
            New password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a strong password"
              className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-12 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-[18px]" />
              ) : (
                <Eye className="size-[18px]" />
              )}
            </button>
          </div>
          <ul className="grid gap-1.5 pt-1 sm:grid-cols-2">
            {passwordRules.map((rule) => (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-semibold transition-colors",
                  rule.valid ? "text-primary" : "text-muted-foreground",
                )}
              >
                {rule.valid ? (
                  <Check className="size-3.5" />
                ) : (
                  <X className="size-3.5 opacity-60" />
                )}
                {rule.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reset-confirm" className="text-sm font-semibold text-brand-deep">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="reset-confirm"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat your new password"
              className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-deep text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Updating password...
            </>
          ) : (
            <>
              Update password
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </motion.button>
      </form>
    </AuthShell>
  );
}
