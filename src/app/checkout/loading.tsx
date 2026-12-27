import { CheckoutLoadingCard } from "@/components/checkout/checkout-result";

export default function CheckoutLoading() {
  return (
    <CheckoutLoadingCard
      label="Preparing checkout…"
      hint="Loading your basket and delivery details."
    />
  );
}
