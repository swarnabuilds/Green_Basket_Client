import { Check, Leaf, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Logo } from "@/components/logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-60" />
        <div className="absolute -left-24 top-16 size-80 rounded-full bg-lime-300/25 blur-3xl" />
        <div className="absolute -right-20 bottom-0 size-96 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-16">
        <aside className="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[2.5rem] bg-brand-deep p-10 text-white shadow-2xl shadow-emerald-950/20 lg:flex">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-emerald-500/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-10 size-72 rounded-full bg-lime-400/20 blur-3xl"
          />
          <div
            aria-hidden
            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-40"
          />

          <div className="relative">
            <Logo light />

            <div className="mt-16">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-lime/30 bg-brand-lime/10 px-3.5 py-1.5 text-xs font-semibold text-brand-lime">
                <Sparkles className="size-3.5" />
                Smarter groceries, happier kitchens
              </span>
              <h2 className="mt-5 max-w-md text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
                Fresh food,
                <br />
                <span className="text-brand-lime">happy homes.</span>
              </h2>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/65">
                One basket for the best of your local market — produce picked
                at peak ripeness, pantry staples you can trust and delivery
                that fits your day.
              </p>

              <div className="mt-12 grid max-w-sm grid-cols-3 gap-3">
                {[
                  { emoji: "🥬", label: "Farm fresh" },
                  { emoji: "🥑", label: "Peak ripeness" },
                  { emoji: "🍓", label: "Seasonal picks" },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className="animate-float-slow rounded-2xl border border-white/10 bg-white/[0.07] p-4 text-center backdrop-blur-sm"
                    style={{ animationDelay: `${index * 0.7}s` }}
                  >
                    <span className="text-3xl">{item.emoji}</span>
                    <p className="mt-2 text-[11px] font-semibold text-white/80">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ul className="relative mt-12 grid gap-3 text-sm text-white/80">
            {[
              { icon: Truck, text: "60-minute delivery from local farms" },
              { icon: Leaf, text: "100% organic and sustainably sourced" },
              { icon: ShieldCheck, text: "Freshness guaranteed, every order" },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-lime/15 text-brand-lime">
                  <item.icon className="size-4" />
                </span>
                {item.text}
                <Check className="ml-auto size-4 text-brand-lime/70" />
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex items-center justify-center py-2 lg:py-0">
          <div className="w-full max-w-md rounded-[2rem] border border-border/70 bg-card p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
            <div className="mt-7">{children}</div>
            <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
              {footer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
