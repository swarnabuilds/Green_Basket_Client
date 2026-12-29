"use client";

/* eslint-disable @next/next/no-img-element -- Hero artwork is served directly
   from the image CDN so the photographic backdrop and tiles stream without
   extra optimizer hops. */

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { AnimatedLink } from "@/components/animated-link";
import { Floating, TiltPanel } from "@/components/motion-ui";
import { cn } from "@/lib/utils";

const SLIDE_DURATION = 6500;

/** Builds a sized, auto-formatted Unsplash URL for a given photo id. */
function photo(id: string, width: number) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

const customers = [
  { name: "Maya", image: photo("1494790108377-be9c29b29330", 96) },
  { name: "Daniel", image: photo("1507003211169-0a1dd7228f2d", 96) },
  { name: "Sofia", image: photo("1438761681033-6461ffad8d80", 96) },
];

type Slide = {
  eyebrow: string;
  heading: string;
  highlight: string;
  description: string;
  cover: string;
  featured: { image: string; badge: string; title: string; price: string };
  highlightClass: string;
  accent: string;
  progress: string;
  glow: string;
  labelClass: string;
  basketLabel: string;
  basketPrice: string;
  items: { image: string; name: string; price: string }[];
  note: { image: string; title: string; subtitle: string };
  floatLeft: { image: string; caption: string };
  floatRight: { image: string; caption: string };
};

const slides: Slide[] = [
  {
    eyebrow: "Fresh from local farms",
    heading: "Fresh groceries,",
    highlight: "delivered with a little magic.",
    description:
      "Hand-picked produce, pantry staples and everyday essentials from 500+ local farms — at your door in under 60 minutes.",
    cover: photo("1542838132-92c53300491e", 1800),
    featured: {
      image: photo("1540420773420-3366772f4999", 900),
      badge: "Today's pick",
      title: "Garden harvest bowl",
      price: "$8.90",
    },
    highlightClass: "from-lime-200 via-lime-300 to-emerald-300",
    accent: "from-emerald-500 via-green-500 to-lime-500",
    progress: "from-lime-300 to-emerald-400",
    glow: "bg-lime-400/25",
    labelClass: "text-emerald-700",
    basketLabel: "Today's fresh basket",
    basketPrice: "$24.80",
    items: [
      {
        image: photo("1523049673857-eb18f1d7b578", 320),
        name: "Avocados",
        price: "$4.80",
      },
      {
        image: photo("1459411621453-7b03977f4bfc", 320),
        name: "Broccoli",
        price: "$3.20",
      },
      {
        image: photo("1464965911861-746a04b4bca6", 320),
        name: "Strawberries",
        price: "$5.50",
      },
      {
        image: photo("1550583724-b2692b85b150", 320),
        name: "Whole milk",
        price: "$2.40",
      },
    ],
    note: {
      image: photo("1543168256-418811576931", 160),
      title: "Arriving in 12 min",
      subtitle: "Courier is 1.2 km away",
    },
    floatLeft: {
      image: photo("1590502593747-42a996133562", 240),
      caption: "Zesty picks",
    },
    floatRight: {
      image: photo("1523049673857-eb18f1d7b578", 240),
      caption: "Creamy & ripe",
    },
  },
  {
    eyebrow: "Seasonal & organic",
    heading: "Local flavors,",
    highlight: "picked at peak goodness.",
    description:
      "Discover organic fruits, crisp vegetables and artisan bakery finds harvested every morning from farms around the corner.",
    cover: photo("1488459716781-31db52582fe9", 1800),
    featured: {
      image: photo("1543168256-418811576931", 900),
      badge: "Best seller",
      title: "Morning market box",
      price: "$31.40",
    },
    highlightClass: "from-amber-200 via-orange-200 to-rose-200",
    accent: "from-amber-500 via-orange-500 to-rose-400",
    progress: "from-amber-300 to-orange-400",
    glow: "bg-orange-400/25",
    labelClass: "text-amber-700",
    basketLabel: "Market morning picks",
    basketPrice: "$31.40",
    items: [
      {
        image: photo("1592924357228-91a4daadcfea", 320),
        name: "Heirloom tomatoes",
        price: "$3.90",
      },
      {
        image: photo("1555507036-ab1f4038808a", 320),
        name: "Croissants",
        price: "$4.20",
      },
      {
        image: photo("1587049352851-8d4e89133924", 320),
        name: "Wildflower honey",
        price: "$8.90",
      },
      {
        image: photo("1509440159596-0249088772ff", 320),
        name: "Sourdough",
        price: "$5.20",
      },
    ],
    note: {
      image: photo("1587049352851-8d4e89133924", 160),
      title: "100% Organic",
      subtitle: "Certified local growers",
    },
    floatLeft: {
      image: photo("1592924357228-91a4daadcfea", 240),
      caption: "Vine-ripened",
    },
    floatRight: {
      image: photo("1587049352851-8d4e89133924", 240),
      caption: "Raw honey",
    },
  },
  {
    eyebrow: "Smart grocery delivery",
    heading: "Your weekly shop,",
    highlight: "sorted in seconds.",
    description:
      "Smart baskets, real-time order tracking and carbon-neutral delivery in 60 minutes — groceries finally on your schedule.",
    cover: photo("1610832958506-aa56368176cf", 1800),
    featured: {
      image: photo("1467003909585-2f8a72700288", 900),
      badge: "Chef's pick",
      title: "Salmon dinner kit",
      price: "$12.50",
    },
    highlightClass: "from-cyan-200 via-teal-200 to-emerald-200",
    accent: "from-teal-600 via-emerald-600 to-sky-500",
    progress: "from-teal-300 to-sky-400",
    glow: "bg-teal-400/25",
    labelClass: "text-teal-700",
    basketLabel: "Weekly essentials",
    basketPrice: "$42.10",
    items: [
      {
        image: photo("1506976785307-8732e854ad03", 320),
        name: "Free-range eggs",
        price: "$4.60",
      },
      {
        image: photo("1517701550927-30cf4ba1dba5", 320),
        name: "Cold brew",
        price: "$6.80",
      },
      {
        image: photo("1467003909585-2f8a72700288", 320),
        name: "Atlantic salmon",
        price: "$12.50",
      },
      {
        image: photo("1603048297172-c92544798d5a", 320),
        name: "Grass-fed beef",
        price: "$11.90",
      },
    ],
    note: {
      image: photo("1517701550927-30cf4ba1dba5", 160),
      title: "4.9 / 5 rating",
      subtitle: "Loved by 12k+ families",
    },
    floatLeft: {
      image: photo("1506976785307-8732e854ad03", 240),
      caption: "Free-range",
    },
    floatRight: {
      image: photo("1543168256-418811576931", 240),
      caption: "Pantry ready",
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
      <div className="relative overflow-hidden rounded-[2.5rem] border border-white/15 bg-[#052318] shadow-[0_45px_120px_-40px_rgba(4,40,26,0.7)] sm:rounded-[2.75rem]">
        {/* Full-bleed market photography with a slow pan on the active slide */}
        {slides.map((item, index) => (
          <motion.div
            key={item.cover}
            aria-hidden
            initial={false}
            animate={{
              opacity: index === active ? 1 : 0,
              scale: reduceMotion ? 1 : index === active ? 1.07 : 1,
            }}
            transition={{
              opacity: { duration: 0.8, ease: "easeOut" },
              scale: { duration: SLIDE_DURATION / 1000 + 1.5, ease: "linear" },
            }}
            className="absolute inset-0"
          >
            <img
              src={item.cover}
              alt=""
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
              className="size-full object-cover"
            />
          </motion.div>
        ))}

        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-[#031a12]/95 via-[#031a12]/86 to-[#031a12]/60 lg:via-[#031a12]/78 lg:to-[#031a12]/35"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[#031a12]/90 via-transparent to-[#031a12]/40"
        />
        <div
          aria-hidden
          className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-25"
        />

        <motion.div
          key={`glow-${active}`}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9 }}
          className={cn(
            "pointer-events-none absolute -right-20 -top-24 size-[26rem] rounded-full blur-3xl",
            slide.glow,
          )}
        />

        <div className="relative z-10 grid items-center gap-10 p-5 sm:p-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 lg:p-10 xl:p-12">
          {/* Copy */}
          <div className="relative">
            <AnimatePresence mode="popLayout" custom={direction}>
              <motion.div
                key={`copy-${active}`}
                custom={direction}
                variants={copyVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <motion.div
                  variants={copyItem}
                  className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/10 py-1.5 pl-2 pr-4 backdrop-blur-md"
                >
                  <span className="flex -space-x-2">
                    {slide.items.slice(0, 3).map((item) => (
                      <span
                        key={item.name}
                        className="relative size-6 overflow-hidden rounded-full border-2 border-white/80 shadow-sm"
                      >
                        <img
                          src={item.image}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      </span>
                    ))}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/90 sm:text-[11px]">
                    {slide.eyebrow}
                  </span>
                </motion.div>

                <motion.h1
                  variants={copyItem}
                  className="mt-6 text-[2.1rem] font-extrabold leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-[3.5rem] xl:text-[4.05rem]"
                >
                  {slide.heading}
                  <br />
                  <span
                    className={cn(
                      "bg-gradient-to-r bg-clip-text font-serif italic text-transparent",
                      slide.highlightClass,
                    )}
                  >
                    {slide.highlight}
                  </span>
                </motion.h1>

                <motion.p
                  variants={copyItem}
                  className="mt-5 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base lg:text-[1.05rem]"
                >
                  {slide.description}
                </motion.p>

                <motion.div
                  variants={copyItem}
                  className="mt-8 flex flex-wrap items-center gap-3"
                >
                  <AnimatedLink
                    href="/shop"
                    className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-white px-5 text-sm font-extrabold text-[#0b2f21] shadow-[0_20px_45px_-18px_rgba(255,255,255,0.55)] transition-colors hover:bg-brand-lime"
                  >
                    Shop Now
                    <span className="grid size-6 place-items-center rounded-full bg-[#0b2f21] text-xs text-white transition-transform duration-300 group-hover:translate-x-0.5">
                      →
                    </span>
                  </AnimatedLink>

                  <span className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pl-1.5 pr-4 text-xs font-semibold text-white/90 backdrop-blur-md">
                    <span className="relative size-8 overflow-hidden rounded-full ring-2 ring-white/20">
                      <img
                        src={slide.note.image}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    </span>
                    Free delivery over $40
                  </span>
                </motion.div>

                <motion.div
                  variants={copyItem}
                  className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2.5">
                      {customers.map((person) => (
                        <span
                          key={person.name}
                          className="relative size-9 overflow-hidden rounded-full border-2 border-white/70 shadow-lg shadow-black/25"
                        >
                          <img
                            src={person.image}
                            alt={person.name}
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        </span>
                      ))}
                    </div>
                    <div className="text-xs leading-tight">
                      <p className="font-extrabold text-white">4.9/5 rating</p>
                      <p className="mt-0.5 text-white/60">
                        Loved by 12k+ families
                      </p>
                    </div>
                  </div>
                  <div className="hidden h-8 w-px bg-white/15 sm:block" />
                  <div className="flex items-center gap-4 text-xs font-semibold text-white/70">
                    <span>500+ local farms</span>
                    <span className="size-1 rounded-full bg-brand-lime/70" />
                    <span>60-min delivery</span>
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Image-led bento visual */}
          <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
            <motion.div
              aria-hidden
              animate={
                reduceMotion
                  ? undefined
                  : { opacity: [0.65, 1, 0.65], scale: [1, 1.06, 1] }
              }
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className={cn(
                "pointer-events-none absolute -inset-8 rounded-[3rem] blur-3xl",
                slide.glow,
              )}
            />

            <Floating
              className="pointer-events-none absolute -left-7 top-16 z-20 hidden sm:block"
              y={9}
              rotate={-6}
              duration={4.8}
            >
              <div className="w-24 rounded-2xl border border-white/70 bg-white p-1.5 pb-3 shadow-2xl shadow-black/40">
                <span className="relative block h-20 overflow-hidden rounded-xl">
                  <img
                    src={slide.floatLeft.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </span>
                <span className="mt-1.5 block text-center text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#123524]">
                  {slide.floatLeft.caption}
                </span>
              </div>
            </Floating>

            <Floating
              className="pointer-events-none absolute -right-6 bottom-24 z-20 hidden sm:block"
              y={-8}
              rotate={6}
              duration={5.6}
              delay={0.4}
            >
              <div className="w-24 rounded-2xl border border-white/70 bg-white p-1.5 pb-3 shadow-2xl shadow-black/40">
                <span className="relative block h-20 overflow-hidden rounded-xl">
                  <img
                    src={slide.floatRight.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </span>
                <span className="mt-1.5 block text-center text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#123524]">
                  {slide.floatRight.caption}
                </span>
              </div>
            </Floating>

            <TiltPanel maxTilt={6} lift={false} className="w-full rounded-[2.5rem]">
              <AnimatePresence mode="popLayout" custom={direction}>
                <motion.div
                  key={`visual-${active}`}
                  custom={direction}
                  variants={visualVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="relative w-full"
                >
                  <div className="relative rounded-[2.5rem] border border-white/25 bg-white/15 p-3 shadow-[0_35px_90px_-28px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:p-4">
                    <div className="relative overflow-hidden rounded-[2rem] bg-[#fff9ee] p-4 text-[#123524] shadow-xl shadow-black/20 sm:p-5">
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full bg-gradient-to-br from-amber-200/70 via-orange-100/40 to-transparent blur-2xl"
                      />

                      <motion.div
                        variants={fadeItem}
                        className="relative flex items-start justify-between gap-3"
                      >
                        <div>
                          <p
                            className={cn(
                              "text-[9px] font-extrabold uppercase tracking-[0.2em] sm:text-[10px]",
                              slide.labelClass,
                            )}
                          >
                            {slide.basketLabel}
                          </p>
                          <p className="mt-1 text-lg font-extrabold tracking-tight text-[#123524] sm:text-xl">
                            Fresh &amp; delicious
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full bg-gradient-to-r px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md",
                            slide.accent,
                          )}
                        >
                          {slide.basketPrice}
                        </span>
                      </motion.div>

                      <div className="relative mt-4 grid gap-2.5 sm:grid-cols-[0.95fr_1.15fr]">
                        {/* Feature photo */}
                        <motion.div
                          variants={fadeItem}
                          className="group relative h-40 overflow-hidden rounded-[1.5rem] sm:h-auto sm:min-h-[290px]"
                        >
                          <img
                            src={slide.featured.image}
                            alt={slide.featured.title}
                            loading="lazy"
                            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <span className="absolute left-3 top-3 rounded-full bg-white/20 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                            {slide.featured.badge}
                          </span>
                          <div className="absolute inset-x-3 bottom-3 text-white">
                            <p className="text-sm font-extrabold leading-snug">
                              {slide.featured.title}
                            </p>
                            <p className="mt-1 text-xs font-extrabold text-lime-200">
                              {slide.featured.price}
                            </p>
                          </div>
                        </motion.div>

                        {/* Four photo product tiles */}
                        <div className="grid grid-cols-2 gap-2.5">
                          {slide.items.map((item) => (
                            <motion.div
                              key={item.name}
                              variants={popItem}
                              className="group overflow-hidden rounded-[1.35rem] border border-[#eadfcb] bg-white/85 p-1.5 shadow-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-amber-950/10"
                            >
                              <span className="relative block h-14 overflow-hidden rounded-[0.95rem] sm:h-[76px]">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  loading="lazy"
                                  className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                              </span>
                              <div className="px-1 pb-1 pt-1.5">
                                <p
                                  className="truncate text-[10px] font-extrabold text-[#123524] sm:text-[11px]"
                                  title={item.name}
                                >
                                  {item.name}
                                </p>
                                <p
                                  className={cn(
                                    "mt-0.5 text-[10px] font-extrabold",
                                    slide.labelClass,
                                  )}
                                >
                                  {item.price}
                                </p>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      <motion.div
                        variants={fadeItem}
                        className="relative mt-3 flex items-center justify-between gap-3 rounded-[1.35rem] bg-[#0b2f21] px-3 py-2.5 text-white shadow-lg shadow-emerald-950/15"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="relative size-10 shrink-0 overflow-hidden rounded-xl ring-2 ring-white/15">
                            <img
                              src={slide.note.image}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-bold">
                              {slide.note.title}
                            </p>
                            <p className="truncate text-[10px] text-white/60">
                              {slide.note.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-brand-lime px-2.5 py-1 text-[10px] font-extrabold text-[#123524]">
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
        <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="flex items-center gap-2.5">
            {slides.map((item, index) => (
              <motion.button
                key={item.eyebrow}
                type="button"
                layout
                onClick={() => goTo(index)}
                aria-label={`Go to slide ${index + 1}: ${item.eyebrow}`}
                aria-current={index === active ? "true" : undefined}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                className={cn(
                  "group relative h-12 w-16 overflow-hidden rounded-xl border-2 transition-all duration-300 sm:w-20",
                  index === active
                    ? "border-brand-lime shadow-[0_0_0_3px_rgba(190,242,100,0.18)]"
                    : "border-white/15 opacity-60 hover:opacity-100",
                )}
              >
                <img
                  src={item.cover}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <span
                  className={cn(
                    "absolute inset-0 bg-gradient-to-t to-transparent",
                    index === active
                      ? "from-black/60 via-black/5"
                      : "from-black/70 via-black/30",
                  )}
                />
                <span className="absolute bottom-1 left-1.5 text-[9px] font-extrabold tracking-wider text-white">
                  0{index + 1}
                </span>
              </motion.button>
            ))}
            <span className="ml-1 text-xs font-bold tabular-nums text-white/60 sm:ml-2">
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
              className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/10 text-lg font-bold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0b2f21]"
            >
              ←
            </motion.button>
            <motion.button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.05 }}
              whileTap={reduceMotion ? undefined : { scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="grid size-11 place-items-center rounded-full bg-white text-lg font-bold text-[#0b2f21] shadow-lg shadow-black/25 transition-colors hover:bg-brand-lime"
            >
              →
            </motion.button>
          </div>
        </div>

        {/* Auto-play progress */}
        {!paused && (
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/10"
          >
            <motion.div
              key={`progress-${active}`}
              className={cn(
                "h-full origin-left bg-gradient-to-r",
                slide.progress,
              )}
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
