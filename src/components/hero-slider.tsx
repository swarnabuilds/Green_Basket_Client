"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Star,
  Truck,
} from "lucide-react";
import { AnimatedLink } from "@/components/animated-link";
import { Floating, TiltPanel } from "@/components/motion-ui";
import { cn } from "@/lib/utils";

const SLIDE_DURATION = 6500;

type Slide = {
  eyebrow: string;
  heading: string;
  highlight: string;
  description: string;
  shell: string;
  orb: string;
  accent: string;
  chip: string;
  basketLabel: string;
  basketPrice: string;
  items: { emoji: string; name: string; price: string; tile: string }[];
  note: { icon: "truck" | "leaf" | "star"; title: string; subtitle: string };
};

const slides: Slide[] = [
  {
    eyebrow: "Fresh from local farms",
    heading: "Fresh groceries,",
    highlight: "delivered with a little magic.",
    description:
      "Hand-picked produce, pantry staples and everyday essentials from 500+ local farms — at your door in under 60 minutes.",
    shell: "from-emerald-100 via-lime-100 to-teal-50",
    orb: "bg-lime-300/50",
    accent: "from-emerald-600 via-green-600 to-lime-500",
    chip: "border-primary/20 bg-primary/10 text-primary",
    basketLabel: "Today's fresh basket",
    basketPrice: "$24.80",
    items: [
      { emoji: "🥑", name: "Avocados", price: "$4.80", tile: "from-lime-50 to-emerald-50" },
      { emoji: "🥦", name: "Broccoli", price: "$3.20", tile: "from-green-50 to-lime-50" },
      { emoji: "🍓", name: "Strawberries", price: "$5.50", tile: "from-rose-50 to-pink-50" },
      { emoji: "🥛", name: "Whole milk", price: "$2.40", tile: "from-sky-50 to-blue-50" },
    ],
    note: {
      icon: "truck",
      title: "Arriving in 12 min",
      subtitle: "Courier is 1.2 km away",
    },
  },
  {
    eyebrow: "Seasonal & organic",
    heading: "Local flavors,",
    highlight: "picked at peak goodness.",
    description:
      "Discover organic fruits, crisp vegetables and artisan bakery finds harvested every morning from farms around the corner.",
    shell: "from-amber-100 via-orange-50 to-lime-100",
    orb: "bg-amber-300/50",
    accent: "from-amber-500 via-orange-500 to-rose-400",
    chip: "border-amber-500/25 bg-amber-500/10 text-amber-700",
    basketLabel: "Market morning picks",
    basketPrice: "$31.40",
    items: [
      { emoji: "🍅", name: "Heirloom tomatoes", price: "$3.90", tile: "from-red-50 to-orange-50" },
      { emoji: "🥐", name: "Croissants", price: "$4.20", tile: "from-amber-50 to-yellow-50" },
      { emoji: "🍯", name: "Wildflower honey", price: "$8.90", tile: "from-yellow-50 to-amber-50" },
      { emoji: "🍞", name: "Sourdough", price: "$5.20", tile: "from-orange-50 to-amber-50" },
    ],
    note: {
      icon: "leaf",
      title: "100% Organic",
      subtitle: "Certified local growers",
    },
  },
  {
    eyebrow: "Smart grocery delivery",
    heading: "Your weekly shop,",
    highlight: "sorted in seconds.",
    description:
      "Smart baskets, real-time order tracking and carbon-neutral delivery in 60 minutes — groceries finally on your schedule.",
    shell: "from-sky-100 via-teal-50 to-emerald-100",
    orb: "bg-teal-300/50",
    accent: "from-teal-600 via-emerald-600 to-sky-500",
    chip: "border-teal-600/20 bg-teal-600/10 text-teal-700",
    basketLabel: "Weekly essentials",
    basketPrice: "$42.10",
    items: [
      { emoji: "🥚", name: "Free-range eggs", price: "$4.60", tile: "from-amber-50 to-yellow-50" },
      { emoji: "☕", name: "Cold brew", price: "$6.80", tile: "from-stone-50 to-rose-50" },
      { emoji: "🐟", name: "Atlantic salmon", price: "$12.50", tile: "from-cyan-50 to-sky-50" },
      { emoji: "🥩", name: "Grass-fed beef", price: "$11.90", tile: "from-rose-50 to-red-50" },
    ],
    note: {
      icon: "star",
      title: "4.9 / 5 rating",
      subtitle: "Loved by 12k+ families",
    },
  },
];

const copyVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 46,
    filter: "blur(10px)",
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
      when: "beforeChildren",
      staggerChildren: 0.075,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -30,
    filter: "blur(8px)",
    transition: { duration: 0.24, ease: [0.4, 0, 1, 1] },
  }),
};

const copyItem: Variants = {
  enter: { opacity: 0, y: 22, filter: "blur(6px)" },
  center: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
  },
};

const visualVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 54,
    scale: 0.94,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 170,
      damping: 21,
      staggerChildren: 0.055,
      delayChildren: 0.08,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -42,
    scale: 0.96,
    transition: { duration: 0.24, ease: "easeIn" },
  }),
};

const popItem: Variants = {
  enter: { opacity: 0, y: 16, scale: 0.88 },
  center: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 320, damping: 20 },
  },
};

const fadeItem: Variants = {
  enter: { opacity: 0, y: 10 },
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

export function HeroSlider() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (paused || reduceMotion) return;

    const timer = window.setTimeout(() => {
      setDirection(1);
      setActive((current) => (current + 1) % slides.length);
    }, SLIDE_DURATION);

    return () => window.clearTimeout(timer);
  }, [active, paused, reduceMotion]);

  const slide = slides[active];
  const goTo = (index: number) => {
    if (index === active) return;
    setDirection(index > active ? 1 : -1);
    setActive(index);
  };
  const goPrev = () => {
    setDirection(-1);
    setActive((current) => (current - 1 + slides.length) % slides.length);
  };
  const goNext = () => {
    setDirection(1);
    setActive((current) => (current + 1) % slides.length);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="GreenBasket highlights"
      className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pt-14"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-[2.5rem] border border-white/70 bg-gradient-to-br p-5 shadow-2xl shadow-emerald-950/10 transition-colors duration-700 sm:p-8 lg:p-12",
          slide.shell,
        )}
      >
        <motion.div
          aria-hidden
          animate={
            reduceMotion
              ? undefined
              : { scale: [1, 1.12, 1], opacity: [0.75, 1, 0.75] }
          }
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "pointer-events-none absolute -left-24 -top-24 size-80 rounded-full blur-3xl transition-colors duration-700",
            slide.orb,
          )}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 right-1/4 size-80 rounded-full bg-white/40 blur-3xl"
        />
        <div
          aria-hidden
          className="bg-grid-soft pointer-events-none absolute inset-0 opacity-40"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`copy-${active}`}
              custom={direction}
              variants={copyVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <motion.span
                variants={copyItem}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold backdrop-blur",
                  slide.chip,
                )}
              >
                <Leaf className="size-3.5" />
                {slide.eyebrow}
              </motion.span>

              <motion.h1
                variants={copyItem}
                className="mt-6 text-3xl font-extrabold leading-[1.07] tracking-tight text-brand-deep sm:text-5xl lg:text-[3.4rem] xl:text-6xl"
              >
                {slide.heading}
                <br />
                <span className="text-gradient">{slide.highlight}</span>
              </motion.h1>

              <motion.p
                variants={copyItem}
                className="mt-5 max-w-xl text-sm leading-relaxed text-foreground/70 sm:text-base lg:text-lg"
              >
                {slide.description}
              </motion.p>

              <motion.div
                variants={copyItem}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <AnimatedLink
                  href="/shop"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 text-sm font-bold text-white shadow-xl shadow-emerald-950/20 transition-colors hover:bg-primary hover:shadow-primary/30"
                >
                  Shop Now
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </AnimatedLink>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/50 px-4 py-2.5 text-xs font-semibold text-brand-deep backdrop-blur">
                  <Truck className="size-4 text-primary" />
                  Free delivery over $40
                </span>
              </motion.div>

              <motion.div
                variants={copyItem}
                className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"
              >
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <motion.span
                        key={index}
                        initial={{ opacity: 0, scale: 0.4, rotate: -30 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 16,
                          delay: 0.35 + index * 0.06,
                        }}
                      >
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      </motion.span>
                    ))}
                  </div>
                  <span className="text-xs font-bold text-brand-deep">
                    4.9 · 12k+ happy families
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold text-brand-deep/70">
                  <span>500+ local farms</span>
                  <span className="size-1 rounded-full bg-brand-deep/30" />
                  <span>60-min delivery</span>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Slide visual */}
          <div className="relative mx-auto w-full max-w-md">
            <Floating
              className="pointer-events-none absolute -left-5 top-8 z-20 hidden sm:block"
              y={10}
              rotate={-9}
              duration={4.8}
            >
              <span className="grid size-12 place-items-center rounded-2xl border border-white/80 bg-white/85 text-2xl shadow-xl shadow-emerald-950/10 backdrop-blur">
                🥑
              </span>
            </Floating>
            <Floating
              className="pointer-events-none absolute -right-4 bottom-16 z-20 hidden sm:block"
              y={-8}
              rotate={8}
              duration={5.6}
              delay={0.4}
            >
              <span className="grid size-11 place-items-center rounded-2xl border border-white/80 bg-white/85 text-xl shadow-xl shadow-emerald-950/10 backdrop-blur">
                🍋
              </span>
            </Floating>

            <TiltPanel maxTilt={7} lift={false} className="w-full rounded-[2.25rem]">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={`visual-${active}`}
                  custom={direction}
                  variants={visualVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="relative w-full"
                >
                  <div className="relative rounded-[2.25rem] border border-white/80 bg-white/75 p-3.5 shadow-[0_28px_70px_-24px_rgba(6,78,59,0.4)] backdrop-blur-xl sm:p-4">
                    <div
                      className={cn(
                        "relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br p-5 text-white sm:p-6",
                        slide.accent,
                      )}
                    >
                      <div
                        aria-hidden
                        className="absolute -right-10 -top-10 size-36 rounded-full bg-white/15 blur-2xl"
                      />
                      <motion.div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_45%,transparent_65%)]"
                        animate={{ x: ["-130%", "130%"] }}
                        transition={{
                          duration: 4.8,
                          repeat: Infinity,
                          ease: "easeInOut",
                          repeatDelay: 1.4,
                        }}
                      />
                      <motion.div
                        variants={fadeItem}
                        className="relative flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                            {slide.basketLabel}
                          </p>
                          <p className="mt-1 text-base font-extrabold sm:text-lg">
                            Fresh &amp; delicious
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
                          {slide.basketPrice}
                        </span>
                      </motion.div>

                      <div className="relative mt-5 grid grid-cols-2 gap-2.5">
                        {slide.items.map((item) => (
                          <motion.div
                            key={item.name}
                            variants={popItem}
                            className={cn(
                              "flex items-center gap-2.5 rounded-2xl bg-gradient-to-br p-2.5 shadow-lg shadow-emerald-950/10",
                              item.tile,
                            )}
                          >
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/80 text-xl shadow-sm sm:size-11 sm:text-2xl">
                              {item.emoji}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold text-brand-deep">
                                {item.name}
                              </p>
                              <p className="text-[10px] font-bold text-primary">
                                {item.price}
                              </p>
                            </div>
                          </motion.div>
                        ))}
                      </div>

                      <motion.div
                        variants={fadeItem}
                        className="relative mt-4 flex items-center justify-between rounded-2xl bg-brand-deep/90 px-3.5 py-2.5 text-white backdrop-blur"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-8 place-items-center rounded-full bg-brand-lime/20 text-brand-lime">
                            {slide.note.icon === "truck" ? (
                              <Truck className="size-4" />
                            ) : slide.note.icon === "leaf" ? (
                              <Leaf className="size-4" />
                            ) : (
                              <Star className="size-4" />
                            )}
                          </span>
                          <div>
                            <p className="text-[11px] font-bold">{slide.note.title}</p>
                            <p className="text-[10px] text-white/60">
                              {slide.note.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-brand-lime px-2.5 py-1 text-[10px] font-extrabold text-brand-deep">
                          Fresh
                        </span>
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </TiltPanel>
          </div>
        </div>

        {/* Controls */}
        <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-brand-deep/10 pt-5">
          <div className="flex items-center gap-2">
            {slides.map((item, index) => (
              <motion.button
                key={item.eyebrow}
                type="button"
                layout
                onClick={() => goTo(index)}
                aria-label={`Go to slide ${index + 1}: ${item.eyebrow}`}
                aria-current={index === active ? "true" : undefined}
                whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                className={cn(
                  "relative h-2 rounded-full transition-colors duration-300",
                  index === active
                    ? "w-8"
                    : "w-2 bg-brand-deep/25 hover:bg-brand-deep/50",
                )}
              >
                {index === active && (
                  <motion.span
                    layoutId="hero-active-dot"
                    className="absolute inset-0 rounded-full bg-brand-deep"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.button>
            ))}
            <span className="ml-2 text-xs font-bold tabular-nums text-brand-deep/60">
              0{active + 1} / 0{slides.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="grid size-10 place-items-center rounded-full border border-brand-deep/15 bg-white/60 text-brand-deep backdrop-blur transition-colors hover:bg-white hover:shadow-md"
            >
              <ChevronLeft className="size-[18px]" />
            </motion.button>
            <motion.button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="grid size-10 place-items-center rounded-full bg-brand-deep text-white shadow-lg shadow-emerald-950/20 transition-colors hover:bg-primary"
            >
              <ChevronRight className="size-[18px]" />
            </motion.button>
          </div>
        </div>

        {/* Auto-play progress */}
        {!paused && (
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-1 bg-brand-deep/10"
          >
            <motion.div
              key={`progress-${active}`}
              className="h-full origin-left bg-gradient-to-r from-emerald-500 to-lime-400"
              initial={{ scaleX: reduceMotion ? 1 : 0 }}
              animate={{ scaleX: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: SLIDE_DURATION / 1000, ease: "linear" }
              }
            />
          </div>
        )}
      </div>
    </section>
  );
}
