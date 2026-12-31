"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  House,
  Leaf,
  LogOut,
  Menu,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Avatar, type DashboardTab } from "@/components/dashboard/shared";
import { authClient } from "@/lib/auth-client";
import { clearAuthTokenCache } from "@/lib/auth-token";
import { resetCart } from "@/lib/cart-store";
import { clearCheckoutCoupon, clearDeliveryInfo } from "@/lib/checkout-delivery";
import { resetWishlist } from "@/lib/wishlist-store";
import { cn } from "@/lib/utils";

/**
 * Single dashboard skeleton for Customer, Store Manager, and Admin.
 * Every role renders this exact shell; only role-specific tabs, welcome copy,
 * statistics, and content differ.
 */
export function DashboardShell<T extends string>({
  brand = "GreenBasket",
  roleLabel,
  userName,
  userEmail,
  userImage,
  tabs,
  active,
  onChange,
  title,
  welcome,
  children,
}: {
  brand?: string;
  roleLabel: string;
  userName: string;
  userEmail?: string | null;
  userImage?: string | null;
  tabs: DashboardTab<T>[];
  active: T;
  onChange: (id: T) => void;
  title: string;
  welcome?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const activeTab = tabs.find((item) => item.id === active) ?? tabs[0];
  const panelLabel = `${roleLabel.toUpperCase()} PANEL`;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearAuthTokenCache();
      resetCart();
      resetWishlist();
      clearDeliveryInfo();
      clearCheckoutCoupon();
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  };

  const profileMenu = (
    <div className="relative">
      <button
        type="button"
        onClick={() => setProfileOpen((open) => !open)}
        aria-expanded={profileOpen}
        aria-label="Profile menu"
        className="flex h-10 items-center gap-2 rounded-full border border-[#1F2937]/10 bg-white p-1 pr-3 text-left shadow-sm transition-colors hover:bg-[#F0FDF4]"
      >
        <Avatar
          name={userName || "User"}
          image={userImage}
          className="size-8 rounded-xl ring-1 ring-emerald-100"
        />
        <span className="hidden max-w-28 truncate text-xs font-bold text-[#0F3D2E] sm:block">
          {userName || "User"}
        </span>
        <ChevronDown className="size-3.5 text-[#64748B]" />
      </button>
      {profileOpen ? (
        <div className="absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-2xl border border-border/70 bg-popover p-2 shadow-xl shadow-emerald-950/10">
          <div className="rounded-xl bg-secondary/60 p-3">
            <p className="truncate text-sm font-bold text-foreground">
              {userName || "User"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {userEmail || roleLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              onChange("profile" as T);
            }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            <UserRound className="size-4 text-[#15803D]" />
            My Profile
          </button>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
          >
            <LogOut className="size-4" />
            {signingOut ? "Signing out…" : "Log out"}
          </button>
        </div>
      ) : null}
    </div>
  );

  const renderNavItem = (tab: DashboardTab<T>, onSelect: () => void) => {
    const Icon = tab.icon;
    const isActive = active === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        onClick={onSelect}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3.5 text-left text-sm transition-all duration-200",
          isActive
            ? "bg-[#14532D]/70 font-bold text-white shadow-[inset_0_0_24px_rgba(163,230,53,0.16),0_8px_24px_-14px_rgba(0,0,0,0.7)] ring-1 ring-lime-300/20"
            : "font-medium text-emerald-50/75 hover:bg-white/[0.08] hover:text-white",
        )}
      >
        {isActive ? (
          <span
            aria-hidden
            className="absolute inset-y-[10%] left-0 w-1 rounded-r-full bg-gradient-to-b from-lime-300 via-[#4ADE80] to-[#15803D] shadow-[0_0_16px_rgba(163,230,53,0.8)]"
          />
        ) : null}
        <span
          className={cn(
            "grid size-9 place-items-center rounded-xl transition-all duration-200",
            isActive
              ? "bg-lime-300/20 text-lime-300 shadow-[0_0_18px_rgba(163,230,53,0.24)]"
              : "bg-white/[0.07] text-lime-200/75 group-hover:bg-white/[0.12] group-hover:text-lime-200",
          )}
        >
          {Icon ? <Icon className="size-4" /> : <span className="size-4" />}
        </span>
        <span className="min-w-0 flex-1 truncate">{tab.label}</span>
        {tab.badge !== undefined && tab.badge > 0 ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
              isActive
                ? "bg-lime-300/20 text-lime-200"
                : "bg-white/10 text-white",
            )}
          >
            {tab.badge > 99 ? "99+" : tab.badge}
          </span>
        ) : null}
      </button>
    );
  };

  const sidebarBrand = (
    <div className="flex items-center gap-3 px-2 py-2">
      <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-[#15803D] to-lime-500 text-white shadow-lg shadow-emerald-950/30 ring-1 ring-white/20">
        <Leaf className="size-5" strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-lg font-extrabold tracking-tight text-white">
          {brand}
        </p>
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.2em] text-lime-200/80">
          {panelLabel}
        </p>
      </div>
    </div>
  );

  const sidebarFooter = (
    <div className="relative mt-auto overflow-hidden rounded-[1.5rem] border border-lime-300/15 bg-white/[0.06] p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-lime-300/15 blur-2xl"
      />
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-lime-300/15 text-lime-300 ring-1 ring-lime-300/20">
          <Leaf className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white">Fresh marketplace</p>
          <p className="mt-0.5 text-[10px] text-emerald-100/60">
            Live orders &amp; delivery
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6FAF4]">
      <div className="flex min-h-screen">
        {/* Full-height forest-green sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col bg-[linear-gradient(180deg,#063D2C_0%,#064E3B_48%,#042B20_100%)] px-4 py-6 text-white shadow-[10px_0_40px_-28px_rgba(6,78,59,0.9)] lg:flex">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-12 -top-12 size-40 rounded-full bg-lime-300/10 blur-3xl" />
            <div className="absolute -bottom-16 -left-10 size-44 rounded-full bg-emerald-300/10 blur-3xl" />
          </div>
          <div className="relative">{sidebarBrand}</div>
          <div className="relative mt-8 px-4 text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-100/45">
            Main menu
          </div>
          <nav className="relative mt-3 flex flex-col gap-1.5" aria-label={`${roleLabel} dashboard navigation`}>
            {tabs.map((tab) => renderNavItem(tab, () => onChange(tab.id)))}
          </nav>
          <div className="relative">{sidebarFooter}</div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Unified hero zone: dashboard header + welcome banner in one surface */}
          <div className="mx-auto w-full max-w-[1600px] px-4 pt-4 sm:px-6 lg:px-8">
            <section className="relative overflow-hidden rounded-[2rem] border border-[#15803D]/[0.10] bg-[linear-gradient(120deg,#F3FBF4_0%,#FFFFFF_58%,#FFFDF4_100%)] p-3.5 shadow-[0_18px_45px_-32px_rgba(6,78,59,0.35)] sm:p-4">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[#F59E0B]/[0.08] blur-3xl" />
              <div className="relative flex flex-wrap items-center justify-between gap-3 px-1 pb-3.5 sm:px-2">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="grid size-9 place-items-center rounded-xl border border-[#15803D]/15 bg-[#F0FDF4] text-[#064E3B] lg:hidden"
                    aria-label="Open dashboard menu"
                  >
                    <Menu className="size-4.5" />
                  </button>
                  <nav
                    aria-label="Breadcrumb"
                    className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-medium text-[#64748B]"
                  >
                    <Link href="/" className="transition-colors hover:text-[#15803D]">
                      Home
                    </Link>
                    <span className="text-[#D1D5DB]">/</span>
                    <span>Dashboard</span>
                    <span className="text-[#D1D5DB]">/</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 font-bold text-[#064E3B] ring-1 ring-[#15803D]/12">
                      {activeTab?.icon ? (
                        <activeTab.icon className="size-3.5 text-[#15803D]" />
                      ) : null}
                      {title}
                    </span>
                  </nav>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1F2937]/10 bg-white px-3 text-[11px] font-bold text-[#064E3B] transition-colors hover:bg-[#F0FDF4]"
                  >
                    <House className="size-3.5 text-[#15803D]" />
                    Back to Home
                  </Link>
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative grid size-9 place-items-center rounded-full border border-[#1F2937]/10 bg-white text-[#64748B] transition-colors hover:bg-[#F0FDF4] hover:text-[#15803D]"
                  >
                    <Bell className="size-4" />
                    <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#F59E0B]" />
                  </button>
                  <div className="hidden h-9 items-center gap-1.5 rounded-full bg-white/85 px-3 text-[11px] font-semibold text-[#64748B] md:inline-flex">
                    <span className="size-1.5 rounded-full bg-[#15803D]" />
                    {today}
                  </div>
                  {profileMenu}
                </div>
              </div>
              {welcome ? <div className="relative">{welcome}</div> : null}
            </section>
          </div>

          {/* Dashboard content */}
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-emerald-950/45 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col bg-[linear-gradient(180deg,#063D2C_0%,#064E3B_48%,#042B20_100%)] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-2 py-2">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                  <Sparkles className="size-5 text-lime-300" />
                </div>
                <div>
                  <p className="text-base font-extrabold">{brand}</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-200/80">
                    {panelLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="grid size-10 place-items-center rounded-xl bg-white/10 text-white"
                aria-label="Close dashboard menu"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-7 px-4 text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-100/45">
              Main menu
            </div>
            <nav
              className="mt-3 flex flex-1 flex-col gap-1.5"
              aria-label={`${roleLabel} dashboard navigation`}
            >
              {tabs.map((tab) =>
                renderNavItem(tab, () => {
                  onChange(tab.id);
                  setMobileOpen(false);
                }),
              )}
            </nav>
            {sidebarFooter}
          </div>
        </div>
      ) : null}
    </div>
  );
}
