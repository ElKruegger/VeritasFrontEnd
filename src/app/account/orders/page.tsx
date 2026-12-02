import type { Metadata } from "next";
import Link from "next/link";

import { OrdersView } from "@/components/orders/orders-view";

export const metadata: Metadata = {
  title: "Your orders",
  robots: { index: false },
};

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <Link
        href="/account"
        className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase hover:text-ink"
      >
        Your account
      </Link>
      <h1 className="mt-4 font-display text-[44px] leading-none md:text-[64px]">
        Orders
      </h1>
      <OrdersView />
    </div>
  );
}
