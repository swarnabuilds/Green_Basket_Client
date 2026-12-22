"use client";

import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { CustomerDashboard } from "@/components/customer/customer-dashboard";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";
import { authClient } from "@/lib/auth-client";
import { resolveRole } from "@/lib/auth-role";

function DashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-44 animate-pulse rounded-[2.25rem] bg-muted" />
      <div className="mt-6 h-14 animate-pulse rounded-2xl bg-muted" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-40 animate-pulse rounded-3xl border border-border/70 bg-card"
          />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, isPending, error, refetch } = authClient.useSession();

  if (isPending) return <DashboardLoading />;

  if (!session?.user) {
    return (
      <div className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-soft absolute inset-0 opacity-60" />
          <div className="absolute left-1/2 top-10 size-80 -translate-x-1/2 rounded-full bg-lime-300/25 blur-3xl" />
        </div>
        <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col items-center rounded-[2.5rem] border border-border/70 bg-card/80 px-6 py-14 text-center shadow-xl shadow-emerald-950/5 backdrop-blur sm:px-10">
            <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-lime-100 via-emerald-50 to-teal-100 text-primary shadow-inner">
              <Lock className="size-8" />
            </span>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              Sign in to view your dashboard
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Your dashboard adapts to your role — order tracking for customers,
              store insights for store managers and marketplace health for
              admins.
            </p>
            {error && (
              <p className="mt-4 rounded-xl bg-destructive/10 px-3.5 py-2 text-xs text-destructive">
                We could not reach the authentication service. Make sure the
                server and database are running, then try again.
              </p>
            )}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-lg shadow-emerald-950/15 transition-all hover:bg-primary"
              >
                Sign in
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
              >
                Create account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const user = session.user;
  const role = resolveRole(user);
  const profileUser = {
    name: user.name,
    email: user.email,
    image: user.image,
  };
  const handleProfileUpdated = async () => {
    await refetch();
  };

  if (role === "admin") {
    return (
      <AdminDashboard
        user={profileUser}
        onProfileUpdated={handleProfileUpdated}
      />
    );
  }

  if (role === "seller") {
    return (
      <ManagerDashboard
        user={profileUser}
        onProfileUpdated={handleProfileUpdated}
      />
    );
  }

  return (
    <CustomerDashboard
      user={profileUser}
      onProfileUpdated={handleProfileUpdated}
    />
  );
}
