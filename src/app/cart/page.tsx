import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { CartPanel } from "@/components/cart/cart-panel";

export default function CartPage() {
  return (
    <div className="relative overflow-hidden pb-16 sm:pb-20 lg:pb-24">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-60" />
        <div className="absolute -left-20 top-0 size-72 rounded-full bg-lime-300/30 blur-3xl" />
        <div className="absolute -right-16 top-24 size-80 rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
        >
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <span className="text-border">/</span>
          <span className="text-brand-deep">Cart</span>
        </nav>

        <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-lime-400 text-white shadow-lg shadow-emerald-950/15">
              <ShoppingBasket className="size-6" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                Fresh picks
              </span>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-deep sm:text-4xl">
                Your basket
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Review your items, adjust quantities and head to checkout.
                Prices and stock are updated live from each store.
              </p>
            </div>
          </div>
          <Link
            href="/shop"
            className="inline-flex h-10 w-fit shrink-0 items-center rounded-full border border-border bg-card px-5 text-xs font-bold text-brand-deep transition-colors hover:border-primary/30 hover:bg-secondary"
          >
            Continue shopping
          </Link>
        </header>

        <section className="mt-8">
          <CartPanel showCheckout checkoutHref="/checkout" />
        </section>
      </div>
    </div>
  );
}
