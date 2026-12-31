"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RouteTransition } from "@/components/motion-ui";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { PublicLayout } from "@/components/layout/public-layout";

/**
 * Picks the correct page chrome by route:
 * - /dashboard/** → dedicated DashboardLayout (no public navbar/footer)
 * - everything else → PublicLayout (existing GreenBasket navbar/footer)
 */
export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboard =
    pathname === "/dashboard" || Boolean(pathname?.startsWith("/dashboard/"));

  if (isDashboard) {
    return (
      <DashboardLayout>
        <RouteTransition>{children}</RouteTransition>
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <RouteTransition>{children}</RouteTransition>
    </PublicLayout>
  );
}
