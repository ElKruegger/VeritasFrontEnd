import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderDetail } from "@/components/orders/orders-view";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function OrderPage({
  params,
}: PageProps<"/account/orders/[id]">) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <Link
        href="/account/orders"
        className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase hover:text-ink"
      >
        Your orders
      </Link>
      <Suspense fallback={<div aria-busy className="mt-4 h-12 w-80 bg-mist" />}>
        {params.then(({ id }) => {
          if (!UUID.test(id)) notFound();
          return <OrderDetail orderId={id} />;
        })}
      </Suspense>
    </div>
  );
}
