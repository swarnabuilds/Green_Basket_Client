"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useToast } from "@/components/toast-provider";
import { authClient } from "@/lib/auth-client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.55-5.17 3.55-8.89z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.12A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54V6.61H1.26a12 12 0 0 0 0 10.78l4.01-3.12z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.12C6.22 6.88 8.87 4.77 12 4.77z"
      />
    </svg>
  );
}

function getIntendedPath(fallback = "/dashboard") {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return fallback;
}

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { error: authError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (authError) {
        toast({
          variant: "error",
          title: "Login failed",
          description:
            authError.message ||
            "Invalid email or password. Please check your details and try again.",
        });
        return;
      }

      // All roles share /dashboard, which renders a role-specific view:
      // customer (Normal User), seller (Store Manager) or admin.
      const destination = getIntendedPath("/dashboard");

      toast({
        variant: "success",
        title: "Welcome back!",
        description: "You are signed in successfully.",
      });

      router.push(destination);
      router.refresh();
    } catch {
      toast({
        variant: "error",
        title: "Login failed",
        description: "Something went wrong while signing in. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResetLoading(true);

    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email: resetEmail.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        toast({
          variant: "error",
          title: "Could not send reset link",
          description: resetError.message || "Please try again in a moment.",
        });
        return;
      }

      toast({
        variant: "success",
        title: "Check your inbox",
        description:
          "If an account exists for that email, a password reset link is on its way.",
      });
      setMode("login");
    } catch {
      toast({
        variant: "error",
        title: "Could not send reset link",
        description: "Something went wrong. Please try again.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      const { error: authError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: getIntendedPath("/dashboard"),
      });
      if (authError) {
        toast({
          variant: "error",
          title: "Google sign-in failed",
          description: authError.message || "Google sign-in is unavailable right now.",
        });
        setGoogleLoading(false);
      }
    } catch {
      toast({
        variant: "error",
        title: "Google sign-in failed",
        description: "Google sign-in is unavailable right now.",
      });
      setGoogleLoading(false);
    }
  };

  if (mode === "forgot") {
    return (
      <AuthShell
        title="Forgot Password?"
        subtitle="Enter the email linked to your GreenBasket account and we will send you a secure reset link."
        footer={
          <p>
            Remembered your password?{" "}
            <button
              type="button"
              onClick={() => setMode("login")}
              className="font-bold text-primary transition-colors hover:text-brand-deep"
            >
              Back to login
            </button>
          </p>
        }
      >
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="text-sm font-semibold text-brand-deep">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            disabled={resetLoading}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-deep text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
          >
            {resetLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Sending reset link...
              </>
            ) : (
              <>
                Send reset link
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </motion.button>

          <button
            type="button"
            onClick={() => setMode("login")}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            <ArrowLeft className="size-4" />
            Back to login
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to track orders, manage your basket and pick up right where you left off."
      footer={
        <p>
          New to GreenBasket?{" "}
          <Link
            href="/register"
            className="font-bold text-primary transition-colors hover:text-brand-deep"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-sm font-semibold text-brand-deep">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-semibold text-brand-deep">
              Password
            </label>
            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setMode("forgot");
              }}
              className="text-xs font-bold text-primary transition-colors hover:text-brand-deep"
            >
              Forgot Password?
            </button>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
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
        </div>

        <motion.button
          type="submit"
          disabled={loading || googleLoading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-deep text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Login
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </motion.button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          or continue with
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <motion.button
        type="button"
        onClick={handleGoogle}
        disabled={googleLoading || loading}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }}
        className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card text-sm font-semibold text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-70"
      >
        {googleLoading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <GoogleIcon />
        )}
        Continue with Google
      </motion.button>
    </AuthShell>
  );
}
