import type { Metadata } from "next";

import { CheckoutView } from "@/components/checkout/checkout-view";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
        Checkout
      </p>
      <h1 className="mt-4 font-display text-[44px] leading-none md:text-[64px]">
        Delivery &amp; payment
      </h1>
      <CheckoutView />
    </div>
  );
}
