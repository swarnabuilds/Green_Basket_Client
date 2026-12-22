import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Leaf,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import { AnimatedLink } from "@/components/animated-link";
import { HeroSlider } from "@/components/hero-slider";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { categories, products } from "@/lib/products";

const features = [
  {
    icon: Clock,
    title: "60-minute delivery",
    description:
      "Lightning-fast routes from our neighborhood hubs straight to your kitchen.",
  },
  {
    icon: Leaf,
    title: "Sustainably sourced",
    description:
      "Every item is traceable to farms and makers that care for the planet.",
  },
  {
    icon: ShieldCheck,
    title: "Freshness guarantee",
    description:
      "Not delighted with a pick? We will refund or replace it, no questions asked.",
  },
  {
    icon: Sprout,
    title: "Local first",
    description:
      "Over 500 family-run farms and independent food makers in our network.",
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

export default function Home() {
  const featured = products.slice(0, 8);

  return (
    <div>
      {/* Hero slider */}
      <HeroSlider />

      {/* Categories */}
      <section
        id="categories"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      >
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

      {/* Featured products */}
      <section
        id="featured"
        className="relative border-y border-border/70 bg-gradient-to-b from-secondary/50 via-background to-background py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Picked this morning
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
                Today&apos;s freshest picks
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Hand-selected from our local market. Add a few favorites to your
                basket and we will take care of the rest.
              </p>
            </div>
            <Link
              href="/shop"
              className="group inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-bold text-brand-deep transition-all hover:border-primary/30 hover:bg-secondary"
            >
              View all products
              <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product, index) => (
              <Reveal key={product.id} delay={(index % 4) * 0.06} className="h-full">
                <ProductCard product={product} className="h-full" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why GreenBasket */}
      <section
        id="why-us"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      >
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Why GreenBasket
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
            Good for you. Great for growers.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            We built GreenBasket to make eating well effortless — and to make
            sure the people who grow our food get a fair, honest deal.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 0.06} className="h-full">
              <div className="h-full rounded-3xl border border-border/70 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-emerald-950/10">
                <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-brand-deep">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </Reveal>
          ))}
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
