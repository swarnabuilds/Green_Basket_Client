"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  Sparkles,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ScrollProgress } from "@/components/motion-ui";
import { ThemeToggle } from "@/components/theme-provider";
import { useToast } from "@/components/toast-provider";
import { getErrorMessage } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { clearAuthTokenCache } from "@/lib/auth-token";
import { getInitials } from "@/lib/format";
import { resolveRole, roleLabels } from "@/lib/auth-role";
import { resetCart, useCartCount, useCartSync } from "@/lib/cart-store";
import { clearCheckoutCoupon, clearDeliveryInfo } from "@/lib/checkout-delivery";
import {
  resetWishlist,
  useWishlistCount,
  useWishlistSync,
} from "@/lib/wishlist-store";
import { cn } from "@/lib/utils";

type NavLink = {
  href: string;
  label: string;
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const { toast } = useToast();
  const cartCount = useCartCount();
  const wishlistCount = useWishlistCount();
  const reduceMotion = useReducedMotion();

  const handleWishlistSyncError = useCallback(
    (error: unknown) => {
      console.error("[wishlist] Sync failed:", error);
      toast({
        variant: "error",
        title: "Wishlist not synced",
        description: getErrorMessage(
          error,
          "We could not save your wishlist right now. Please try again.",
        ),
      });
    },
    [toast],
  );

  const handleCartSyncError = useCallback(
    (error: unknown) => {
      console.error("[cart] Sync failed:", error);
      toast({
        variant: "error",
        title: "Cart not synced",
        description: getErrorMessage(
          error,
          "We could not save your cart right now. Please try again.",
        ),
      });
    },
    [toast],
  );

  useCartSync(user?.id, handleCartSyncError);
  useWishlistSync(user?.id, handleWishlistSyncError);

  // Clear per-account checkout drafts when the signed-in account changes.
  const previousUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (isPending) return;
    const nextUserId = user?.id ?? null;
    if (previousUserIdRef.current === undefined) {
      previousUserIdRef.current = nextUserId;
      return;
    }
    if (previousUserIdRef.current === nextUserId) return;
    previousUserIdRef.current = nextUserId;
    clearDeliveryInfo();
    clearCheckoutCoupon();
  }, [isPending, user?.id]);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const role = resolveRole(user);

  const links: NavLink[] = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
    { href: "/wishlist", label: "Wishlist" },
    ...(user ? [{ href: "/dashboard", label: "Dashboard" }] : []),
  ];

  useEffect(() => {
    if (!profileOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearAuthTokenCache();
      resetCart();
      resetWishlist();
      clearDeliveryInfo();
      clearCheckoutCoupon();
      setProfileOpen(false);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  if (pathname?.startsWith("/dashboard")) return null;

  return (
    <header className="sticky top-0 z-50">
      <ScrollProgress />
      <div className="hidden bg-brand-deep text-white sm:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-[11px] font-medium sm:px-6 lg:px-8">
          <p className="flex items-center gap-1.5">
            <motion.span
              className="inline-flex"
              animate={
                reduceMotion
                  ? undefined
                  : { rotate: [0, 14, -8, 0], scale: [1, 1.18, 1] }
              }
              transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Sparkles className="size-3.5 text-brand-lime" />
            </motion.span>
            Free delivery on orders over $40
          </p>
          <p className="hidden items-center gap-1.5 text-white/75 md:flex">
            <Truck className="size-3.5 text-brand-lime" />
            Fresh from 500+ local farms, delivered in 60 minutes
          </p>
        </div>
      </div>

      <div className="border-b border-border/60 bg-background/85 shadow-[0_1px_0_0_rgba(20,83,45,0.02)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/72">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8"
        >
          <Logo />

          <div className="hidden items-center gap-1 rounded-full border border-border/70 bg-card/80 p-1 shadow-sm shadow-emerald-950/5 ring-1 ring-white/40 lg:flex">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200",
                    active
                      ? "text-white"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 rounded-full bg-brand-deep shadow-sm"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/wishlist"
              aria-label={`Wishlist with ${wishlistCount} ${wishlistCount === 1 ? "saved item" : "saved items"}`}
              className="relative grid size-10 place-items-center rounded-full border border-border/70 bg-card/80 text-foreground transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500 sm:size-11"
            >
              <motion.span
                className="grid place-items-center"
                whileHover={reduceMotion ? undefined : { scale: 1.08 }}
                whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
              >
                <Heart className={cn("size-[18px]", wishlistCount > 0 && "fill-rose-500 text-rose-500")} />
              </motion.span>
              <motion.span
                key={wishlistCount}
                initial={reduceMotion ? false : { scale: 0.35, y: -4 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 14 }}
                className={cn(
                  "pointer-events-none absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold leading-5 shadow-sm",
                  wishlistCount > 0
                    ? "bg-rose-500 text-white"
                    : "bg-muted text-muted-foreground ring-1 ring-border",
                )}
              >
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </motion.span>
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping cart with ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
              className="relative grid size-10 place-items-center rounded-full border border-border/70 bg-card/80 text-foreground transition-colors hover:border-primary/40 hover:bg-secondary hover:text-primary sm:size-11"
            >
              <motion.span
                className="grid place-items-center"
                whileHover={reduceMotion ? undefined : { rotate: -8, scale: 1.08 }}
                whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
              >
                <ShoppingBag className="size-[18px]" />
              </motion.span>
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={`cart-ping-${cartCount}`}
                    aria-hidden
                    initial={{ scale: 0.7, opacity: 0.55 }}
                    animate={{ scale: 2.1, opacity: 0 }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-primary/35"
                  />
                )}
              </AnimatePresence>
              <motion.span
                key={cartCount}
                initial={
                  reduceMotion
                    ? false
                    : { scale: 0.35, rotate: -25, y: -4 }
                }
                animate={{ scale: 1, rotate: 0, y: 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 14 }}
                className={cn(
                  "pointer-events-none absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold leading-5 shadow-sm",
                  cartCount > 0
                    ? "bg-primary text-white"
                    : "bg-muted text-muted-foreground ring-1 ring-border",
                )}
              >
                {cartCount > 99 ? "99+" : cartCount}
              </motion.span>
            </Link>

            {isPending ? (
              <div className="hidden h-10 w-32 animate-pulse rounded-full bg-muted lg:block" />
            ) : user ? (
              <div className="relative hidden lg:block" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="flex items-center gap-2 rounded-full border border-border/70 bg-card/80 py-1 pl-1 pr-2.5 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-primary/40 hover:bg-secondary"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 text-xs font-extrabold text-white">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden max-w-24 truncate xl:block">
                    {user.name?.split(" ")[0] ?? "Account"}
                  </span>
                  <motion.span
                    className="inline-flex"
                    animate={{ rotate: profileOpen ? 180 : 0 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                  >
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{
                        duration: 0.18,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute right-0 mt-2 w-68 origin-top-right rounded-2xl border border-border/70 bg-popover p-2 shadow-2xl shadow-emerald-950/10"
                    >
                    <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 text-sm font-extrabold text-white">
                        {getInitials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between px-3 py-1">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Signed in as
                      </span>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                        {roleLabels[role]}
                      </span>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                      >
                        <LayoutDashboard className="size-4 text-primary" />
                        Dashboard
                      </Link>
                      <Link
                        href="/cart"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                      >
                        <ShoppingBag className="size-4 text-primary" />
                        My basket
                        <span className="ml-auto rounded-full bg-secondary px-2 text-xs font-bold text-muted-foreground">
                          {cartCount}
                        </span>
                      </Link>
                    </div>
                    <div className="my-1.5 h-px bg-border" />
                    <button
                      type="button"
                      role="menuitem"
                      disabled={signingOut}
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                    >
                      <LogOut className="size-4" />
                      {signingOut ? "Signing out..." : "Log out"}
                    </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-brand-deep px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/15 transition-all hover:bg-primary hover:shadow-primary/25"
                >
                  Register
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="grid size-10 place-items-center rounded-full border border-border/70 bg-card/80 text-foreground transition-colors hover:bg-secondary lg:hidden"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-border/60 bg-background/95 backdrop-blur-xl lg:hidden"
            >
              <div className="px-4 pb-5 pt-3 sm:px-6">
              <div className="flex flex-col gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                    isActive(link.href)
                      ? "bg-brand-deep text-white"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  {link.label}
                  <ArrowRight className="size-4 opacity-60" />
                </Link>
              ))}
            </div>

            <div className="mt-4 border-t border-border/60 pt-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-2xl bg-secondary/70 p-3">
                    <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 text-sm font-extrabold text-white">
                      {getInitials(user.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary">
                      {roleLabels[role]}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                  >
                    <LogOut className="size-4" />
                    {signingOut ? "Signing out..." : "Log out"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold transition-colors hover:bg-secondary"
                  >
                    <UserRound className="size-4" />
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-deep px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/15 transition-colors hover:bg-primary"
                  >
                    Register
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              )}
            </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
