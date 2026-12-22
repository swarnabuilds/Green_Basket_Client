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
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useToast } from "@/components/toast-provider";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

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

type FormErrors = {
  name?: string;
  email?: string;
  photoUrl?: string;
  password?: string;
};

const roleOptions = [
  {
    value: "customer" as const,
    label: "Normal User",
    description: "Shop fresh groceries and track orders",
    icon: UserRound,
  },
  {
    value: "seller" as const,
    label: "Store Manager",
    description: "Manage a store and sell on GreenBasket",
    icon: Store,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "seller">("customer");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const passwordRules = [
    { label: "At least 6 characters", valid: password.length >= 6 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "One lowercase letter", valid: /[a-z]/.test(password) },
  ];
  const passwordIsValid = passwordRules.every((rule) => rule.valid);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FormErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (photoUrl.trim()) {
      try {
        const url = new URL(photoUrl.trim());
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        nextErrors.photoUrl =
          "Please enter a valid photo URL starting with http:// or https://.";
      }
    }

    if (!passwordIsValid) {
      nextErrors.password =
        "Password must be at least 6 characters and contain one uppercase and one lowercase letter.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast({
        variant: "error",
        title: "Please fix the form",
        description: "Some fields need your attention before you can register.",
      });
      return;
    }

    setLoading(true);

    try {
      const { error: authError } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: photoUrl.trim() || undefined,
        role,
      });

      if (authError) {
        toast({
          variant: "error",
          title: "Registration failed",
          description:
            authError.message ||
            "Unable to create your account. Please try again.",
        });
        return;
      }

      // Sign-up creates a session automatically, so clear it before sending
      // the user to the login page.
      await authClient.signOut().catch(() => undefined);

      toast({
        variant: "success",
        title: "Account created!",
        description: "Please sign in with your new credentials.",
      });

      router.push("/login");
      router.refresh();
    } catch {
      toast({
        variant: "error",
        title: "Registration failed",
        description: "Something went wrong while creating your account.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      const { error: authError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
      if (authError) {
        toast({
          variant: "error",
          title: "Google sign-up failed",
          description: authError.message || "Google sign-up is unavailable right now.",
        });
        setGoogleLoading(false);
      }
    } catch {
      toast({
        variant: "error",
        title: "Google sign-up failed",
        description: "Google sign-up is unavailable right now.",
      });
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join GreenBasket for fresh local groceries, smart order tracking and member-only treats."
      footer={
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-primary transition-colors hover:text-brand-deep"
          >
            Login
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="register-name" className="text-sm font-semibold text-brand-deep">
            Name
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Jamie Green"
              aria-invalid={Boolean(errors.name)}
              className={cn(
                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                errors.name
                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                  : "border-border focus:border-primary focus:ring-primary/10",
              )}
            />
          </div>
          {errors.name && (
            <p className="text-xs font-medium text-destructive">{errors.name}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="text-sm font-semibold text-brand-deep">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              className={cn(
                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                errors.email
                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                  : "border-border focus:border-primary focus:ring-primary/10",
              )}
            />
          </div>
          {errors.email && (
            <p className="text-xs font-medium text-destructive">{errors.email}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-photo" className="text-sm font-semibold text-brand-deep">
            Photo URL <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <div className="relative">
            <ImageIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="register-photo"
              type="url"
              autoComplete="photo"
              value={photoUrl}
              onChange={(event) => {
                setPhotoUrl(event.target.value);
                if (errors.photoUrl) setErrors((prev) => ({ ...prev, photoUrl: undefined }));
              }}
              placeholder="https://example.com/avatar.jpg"
              aria-invalid={Boolean(errors.photoUrl)}
              className={cn(
                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                errors.photoUrl
                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                  : "border-border focus:border-primary focus:ring-primary/10",
              )}
            />
          </div>
          {errors.photoUrl && (
            <p className="text-xs font-medium text-destructive">{errors.photoUrl}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="text-sm font-semibold text-brand-deep">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="Create a strong password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby="password-rules"
              className={cn(
                "h-12 w-full rounded-xl border bg-background pl-11 pr-12 text-sm outline-none transition focus:ring-4",
                errors.password
                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                  : "border-border focus:border-primary focus:ring-primary/10",
              )}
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

          <ul id="password-rules" className="grid gap-1.5 pt-1 sm:grid-cols-2">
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
          {errors.password && (
            <p className="text-xs font-medium text-destructive">{errors.password}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <span id="role-label" className="text-sm font-semibold text-brand-deep">
            Role Selection
          </span>
          <div
            role="radiogroup"
            aria-labelledby="role-label"
            className="grid gap-2.5 sm:grid-cols-2"
          >
            {roleOptions.map((option) => {
              const selected = role === option.value;
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setRole(option.value)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 380, damping: 24 }}
                  className={cn(
                    "flex items-start gap-2.5 rounded-2xl border p-3.5 text-left transition-colors",
                    selected
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-border bg-background hover:border-primary/30 hover:bg-secondary/60",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl",
                      selected
                        ? "bg-primary text-white"
                        : "bg-secondary text-muted-foreground",
                    )}
                  >
                    <option.icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-brand-deep">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                </motion.button>
              );
            })}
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
              Creating your account...
            </>
          ) : (
            <>
              Register
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </motion.button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          or sign up with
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
