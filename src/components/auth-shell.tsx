"use client";

import { motion } from "motion/react";
import { Check, Leaf, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Logo } from "@/components/logo";
import { Floating } from "@/components/motion-ui";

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
        <div className="absolute -left-24 top-16 size-80 rounded-full bg-lime-300/25 blur-3xl animate-blob" />
        <div className="absolute -right-20 bottom-0 size-96 rounded-full bg-emerald-300/25 blur-3xl animate-blob [animation-delay:2s]" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-16">
        <motion.aside
          initial={{ opacity: 0, x: -26, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[2.5rem] bg-brand-deep p-10 text-white shadow-2xl shadow-emerald-950/20 lg:flex"
        >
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
                  <Floating
                    key={item.label}
                    className="rounded-2xl"
                    y={8}
                    rotate={index % 2 === 0 ? 2.5 : -2.5}
                    duration={5.4 + index * 0.6}
                    delay={index * 0.45}
                  >
                    <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 text-center backdrop-blur-sm">
                      <span className="text-3xl">{item.emoji}</span>
                      <p className="mt-2 text-[11px] font-semibold text-white/80">
                        {item.label}
                      </p>
                    </div>
                  </Floating>
                ))}
              </div>
            </div>
          </div>

          <ul className="relative mt-12 grid gap-3 text-sm text-white/80">
            {[
              { icon: Truck, text: "60-minute delivery from local farms" },
              { icon: Leaf, text: "100% organic and sustainably sourced" },
              { icon: ShieldCheck, text: "Freshness guaranteed, every order" },
            ].map((item, index) => (
              <motion.li
                key={item.text}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.3 + index * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex items-center gap-3"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-lime/15 text-brand-lime">
                  <item.icon className="size-4" />
                </span>
                {item.text}
                <Check className="ml-auto size-4 text-brand-lime/70" />
              </motion.li>
            ))}
          </ul>
        </motion.aside>

        <div className="flex items-center justify-center py-2 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.65,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full max-w-md rounded-[2rem] border border-border/70 bg-card/95 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur sm:p-8"
          >
            <h1 className="text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
            <div className="mt-7">{children}</div>
            <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
              {footer}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
