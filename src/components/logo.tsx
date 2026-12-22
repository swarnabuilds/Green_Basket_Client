import Link from "next/link";
import { Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  light?: boolean;
  compact?: boolean;
};

export function Logo({ className, light = false, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="GreenBasket home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <span className="relative grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 via-green-500 to-lime-400 text-white shadow-lg shadow-green-500/25 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <Leaf className="size-5" strokeWidth={2.4} />
        <span
          className={cn(
            "absolute -right-1 -top-1 size-2.5 rounded-full bg-brand-lime ring-2",
            light ? "ring-brand-deep" : "ring-white",
          )}
        />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "text-lg font-extrabold tracking-tight",
              light ? "text-white" : "text-brand-deep",
            )}
          >
            Green
            <span className={light ? "text-brand-lime" : "text-primary"}>
              Basket
            </span>
          </span>
          <span
            className={cn(
              "mt-1 text-[10px] font-semibold uppercase tracking-[0.18em]",
              light ? "text-white/55" : "text-muted-foreground",
            )}
          >
            Smart Grocery
          </span>
        </span>
      )}
    </Link>
  );
}
