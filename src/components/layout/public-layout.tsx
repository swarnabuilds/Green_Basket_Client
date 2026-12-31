import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { AiAssistantWidget } from "@/components/assistant/ai-assistant-widget";

/** Public website chrome — existing GreenBasket Navbar and Footer stay intact. */
export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <AiAssistantWidget />
    </>
  );
}
