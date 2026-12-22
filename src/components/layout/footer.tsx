"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Logo } from "@/components/logo";

const footerColumns = [
  {
    title: "Marketplace",
    links: [
      { label: "Shop all groceries", href: "/shop" },
      { label: "Fresh categories", href: "/#categories" },
      { label: "Featured picks", href: "/#featured" },
      { label: "Your basket", href: "/cart" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Why GreenBasket", href: "/#why-us" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Fresh picks", href: "/#featured" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "How ordering works", href: "/#how-it-works" },
      { label: "Delivery info", href: "/#how-it-works" },
      { label: "Track your order", href: "/dashboard" },
      { label: "Contact us", href: "mailto:hello@greenbasket.example" },
    ],
  },
];

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid size-10 place-items-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all hover:-translate-y-0.5 hover:border-brand-lime/50 hover:bg-brand-lime hover:text-brand-deep"
    >
      {children}
    </a>
  );
}

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer id="footer" className="relative overflow-hidden bg-brand-deep text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-10 size-96 rounded-full bg-emerald-500/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-0 size-[26rem] rounded-full bg-lime-400/15 blur-3xl"
      />
      <div
        aria-hidden
        className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-40"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-lime/30 bg-brand-lime/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-lime">
              <Send className="size-3.5" />
              The Fresh Sheet
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Fresh drops, seasonal recipes &amp; member-only treats.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              Join 12,000+ home cooks who get our weekly market edit. No spam,
              just the good stuff.
            </p>
          </div>

          <div className="w-full max-w-md">
            {subscribed ? (
              <div className="flex items-center gap-3 rounded-2xl border border-brand-lime/30 bg-brand-lime/10 px-5 py-4 text-sm font-medium text-white">
                <CheckCircle2 className="size-5 shrink-0 text-brand-lime" />
                You&apos;re on the list! Look out for a welcome treat in your inbox.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="footer-email" className="sr-only">
                  Email address
                </label>
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/45" />
                  <input
                    id="footer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="h-12 w-full rounded-full border border-white/15 bg-white/10 pl-11 pr-4 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-brand-lime/60 focus:bg-white/15 focus:ring-4 focus:ring-brand-lime/10"
                  />
                </div>
                <button
                  type="submit"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime px-6 text-sm font-extrabold text-brand-deep transition-all hover:bg-white hover:shadow-lg hover:shadow-lime-400/20"
                >
                  Subscribe
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/65">
              GreenBasket is your smart grocery marketplace — connecting local
              farms, trusted makers and busy kitchens with fresher food,
              delivered faster.
            </p>

            <div className="mt-6 space-y-2.5 text-sm text-white/70">
              <a
                href="mailto:hello@greenbasket.example"
                className="flex items-center gap-2.5 transition-colors hover:text-brand-lime"
              >
                <Mail className="size-4 text-brand-lime" />
                hello@greenbasket.example
              </a>
              <a
                href="tel:+18005550199"
                className="flex items-center gap-2.5 transition-colors hover:text-brand-lime"
              >
                <Phone className="size-4 text-brand-lime" />
                +1 (800) 555-0199
              </a>
              <p className="flex items-center gap-2.5">
                <MapPin className="size-4 text-brand-lime" />
                128 Harvest Lane, Greenfield, CA 94107
              </p>
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              <SocialLink href="https://instagram.com" label="GreenBasket on Instagram">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
                </svg>
              </SocialLink>
              <SocialLink href="https://facebook.com" label="GreenBasket on Facebook">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.3c-.6-.1-1.5-.2-2.4-.2-2.6 0-4.3 1.5-4.3 4.4v2H7.8v3.6h2.5V22h3.7v-9.9h2.7l.4-3.6H14z" />
                </svg>
              </SocialLink>
              <SocialLink href="https://x.com" label="GreenBasket on X">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M18.9 2.5h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.2-5.6 6.2H3.3l7.3-8.3L3 2.5h6.4l4.4 5.7 5.1-5.7zm-1.1 16h1.7L7.9 4.1H6.1L17.8 18.5z" />
                </svg>
              </SocialLink>
              <SocialLink href="https://youtube.com" label="GreenBasket on YouTube">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z" />
                </svg>
              </SocialLink>
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-brand-lime">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1.5 text-sm text-white/65 transition-colors hover:text-white"
                      >
                        <span className="h-px w-0 bg-brand-lime transition-all duration-200 group-hover:w-3" />
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-xs text-white/60">
          <span className="flex items-center gap-2">
            <Leaf className="size-4 text-brand-lime" />
            100% organic &amp; sustainably sourced
          </span>
          <span className="flex items-center gap-2">
            <Truck className="size-4 text-brand-lime" />
            Carbon-neutral 60-minute delivery
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-brand-lime" />
            Freshness guaranteed or it&apos;s free
          </span>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-7 text-xs text-white/50 md:flex-row">
          <p>© {new Date().getFullYear()} GreenBasket. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/#footer" className="transition-colors hover:text-white">
              Privacy policy
            </Link>
            <Link href="/#footer" className="transition-colors hover:text-white">
              Terms of service
            </Link>
            <Link href="/#footer" className="transition-colors hover:text-white">
              Cookies
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="mr-1 flex items-center gap-1.5 text-white/40">
              <CreditCard className="size-4" />
              Secure checkout
            </span>
            {["VISA", "MC", "AMEX"].map((brand) => (
              <span
                key={brand}
                className="rounded-md border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-bold tracking-wide text-white/75"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
