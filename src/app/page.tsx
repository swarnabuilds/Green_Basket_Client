import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  Check,
  Leaf,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import { AnimatedLink } from "@/components/animated-link";
import { HeroSlider } from "@/components/hero-slider";
import { HomeProductSections } from "@/components/home/home-products";
import { Floating } from "@/components/motion-ui";
import { Reveal } from "@/components/reveal";
import { categories } from "@/lib/products";
import { cn } from "@/lib/utils";

const features = [
  {
    number: "01",
    icon: Leaf,
    tagline: "Peak-season freshness",
    title: "Fresh and Quality Products",
    description:
      "Hand-picked from trusted local farms and makers, then quality checked before a single item reaches your basket.",
    highlight: "Quality checked at every step",
    accent: "from-emerald-500 to-lime-400",
    glow: "bg-lime-300/40",
  },
  {
    number: "02",
    icon: BadgeDollarSign,
    tagline: "Honest everyday value",
    title: "Affordable Prices",
    description:
      "Fair local prices, real discounts and weekly special offers — so eating well never strains your budget.",
    highlight: "Real discounts, no gimmicks",
    accent: "from-amber-500 to-orange-400",
    glow: "bg-amber-300/40",
  },
  {
    number: "03",
    icon: Truck,
    tagline: "Doorstep in 60 minutes",
    title: "Fast Home Delivery",
    description:
      "Packed fresh and routed fast from neighborhood stores, with live updates from the shelf to your front door.",
    highlight: "Live updates from shelf to door",
    accent: "from-sky-500 to-teal-400",
    glow: "bg-sky-300/40",
  },
  {
    number: "04",
    icon: ShieldCheck,
    tagline: "Protected checkout",
    title: "Secure Payment System",
    description:
      "Pay with Cash on Delivery or Stripe's encrypted card checkout. Your payment details never touch our servers.",
    highlight: "Stripe Checkout & COD verified server-side",
    accent: "from-violet-500 to-emerald-500",
    glow: "bg-violet-300/35",
  },
];

const steps = [
  {
    number: "01",
    icon: Sprout,
    title: "Pick your favorites",
    description:
      "Browse seasonal produce, pantry staples and everyday essentials — all in one smart basket.",
  },
  {
    number: "02",
    icon: Check,
    title: "We harvest & pack",
    description:
      "Your order is hand-picked at the market each morning and packed with care in recyclable boxes.",
  },
  {
    number: "03",
    icon: Truck,
    title: "Relax, it's at your door",
    description:
      "Track your delivery in real time and greet your fresh groceries within the hour.",
  },
];

const marqueeItems = [
  { emoji: "🥬", label: "Farm-fresh daily" },
  { emoji: "🍓", label: "Peak-season picks" },
  { emoji: "🚚", label: "60-minute delivery" },
  { emoji: "🌱", label: "500+ local farms" },
  { emoji: "🧺", label: "Zero-waste packing" },
  { emoji: "💚", label: "Fair local prices" },
];

export default function Home() {
  return (
    <div>
      {/* Hero slider */}
      <HeroSlider />

      {/* Freshness ribbon */}
      <div className="relative mt-8 overflow-hidden border-y border-primary/10 bg-brand-deep py-3 text-white sm:mt-10">
        <div className="animate-marquee flex w-max">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 items-center gap-8 pr-8"
            >
              {marqueeItems.map((item) => (
                <span
                  key={item.label}
                  className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/85"
                >
                  <span aria-hidden className="text-base">
                    {item.emoji}
                  </span>
                  {item.label}
                  <span
                    aria-hidden
                    className="ml-4 size-1.5 rounded-full bg-brand-lime/70"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <section
        id="categories"
        className="relative mx-auto max-w-7xl overflow-hidden px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      >
        <Floating
          className="pointer-events-none absolute right-6 top-12 hidden text-4xl drop-shadow-sm lg:block"
          y={14}
          rotate={8}
          duration={5.2}
        >
          🥦
        </Floating>
        <Floating
          className="pointer-events-none absolute bottom-14 left-4 hidden text-3xl drop-shadow-sm xl:block"
          y={-10}
          rotate={-7}
          duration={6.2}
          delay={0.6}
        >
          🍋
        </Floating>

        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Explore the aisles
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
            Everything fresh, sorted for you
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            From crisp greens to warm sourdough, discover curated collections
            stocked fresh every single morning.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Reveal key={category.name} delay={index * 0.06} className="h-full">
              <Link
                href="/shop"
                className="group flex h-full items-center gap-4 rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-emerald-950/10"
              >
                <span
                  className={`grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${category.tint} text-3xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}
                >
                  {category.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-brand-deep">
                    {category.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary transition-all group-hover:bg-primary group-hover:text-white">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Featured products (live) + Special offers (live discounts) */}
      <HomeProductSections />

      {/* Why Choose GreenBasket */}
      <section
        id="why-us"
        className="relative overflow-hidden py-16 sm:py-20 lg:py-24"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-soft absolute inset-0 opacity-50" />
          <div className="absolute -left-24 top-24 size-72 rounded-full bg-lime-300/25 blur-3xl" />
          <div className="absolute -right-20 bottom-10 size-80 rounded-full bg-emerald-300/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              The GreenBasket difference
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              Why Choose GreenBasket?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Four simple promises make every basket better — fresher food,
              fairer prices, doorstep delivery and secure payments you can count on.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <Reveal
                key={feature.title}
                delay={index * 0.08}
                className="h-full"
              >
                <article className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-border/70 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-xl hover:shadow-emerald-950/10 sm:p-7">
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute -right-12 -top-14 size-44 rounded-full opacity-60 blur-3xl transition-opacity duration-300 group-hover:opacity-100",
                      feature.glow,
                    )}
                  />

                  <div className="relative flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg shadow-emerald-950/10 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105",
                        feature.accent,
                      )}
                    >
                      <feature.icon className="size-6" />
                    </span>
                    <span className="font-mono text-4xl font-extrabold tracking-tight text-brand-deep/10 transition-colors group-hover:text-primary/20">
                      {feature.number}
                    </span>
                  </div>

                  <p className="relative mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                    {feature.tagline}
                  </p>
                  <h3 className="relative mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                    {feature.title}
                  </h3>
                  <p className="relative mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>

                  <div className="relative mt-auto flex items-center gap-2 border-t border-dashed border-border/70 pt-4 text-[11px] font-bold text-primary">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10">
                      <Check className="size-3" />
                    </span>
                    {feature.highlight}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="border-t border-border/70 bg-gradient-to-b from-secondary/50 to-background py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Simple by design
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
              How GreenBasket works
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              No queues, no wilted lettuce, no stress. Just fresh food exactly
              when you need it — in three easy steps.
            </p>
          </Reveal>

          <div className="relative mt-12 grid gap-5 md:grid-cols-3">
            <div
              aria-hidden
              className="absolute left-[16%] right-[16%] top-14 hidden border-t-2 border-dashed border-primary/20 md:block"
            />
            {steps.map((step, index) => (
              <Reveal key={step.number} delay={index * 0.08} className="h-full">
                <div className="relative h-full rounded-3xl border border-border/70 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/10">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                      <step.icon className="size-5" />
                    </span>
                    <span className="text-4xl font-extrabold tracking-tight text-primary/15">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-brand-deep">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-10 flex justify-center" delay={0.1}>
            <AnimatedLink
              href="/shop"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-xl shadow-emerald-950/15 transition-colors hover:bg-primary"
            >
              Start your first basket
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </AnimatedLink>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
