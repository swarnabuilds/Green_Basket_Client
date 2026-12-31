import type { ReactNode } from "react";

/** Dedicated full-viewport chrome for /dashboard routes (no public navbar/footer). */
export function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[#F7FAF5]">{children}</div>;
}
