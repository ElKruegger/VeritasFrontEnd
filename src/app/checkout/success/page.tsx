import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CheckoutSuccess } from "@/components/checkout/checkout-success";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Stripe comes back here with ?order=<id> (the API sets the address when it
// opens the payment page).
export default function CheckoutSuccessPage({
  searchParams,
}: PageProps<"/checkout/success">) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      {/* ?order= is request data: read inside the boundary so the frame
          stays in the prerendered shell. */}
      <Suspense fallback={<div aria-busy className="h-12 w-80 bg-mist" />}>
        {searchParams.then(({ order }) => {
          if (typeof order !== "string" || !UUID.test(order)) notFound();
          return <CheckoutSuccess orderId={order} />;
        })}
      </Suspense>
    </div>
  );
}
