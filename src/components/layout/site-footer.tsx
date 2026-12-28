"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/layout/footer";

/**
 * Public footer — hidden on dashboard routes so the role dashboards use the
 * full viewport width without marketing chrome.
 */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return <Footer />;
}
