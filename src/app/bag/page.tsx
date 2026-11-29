import type { Metadata } from "next";

import { BagView } from "@/components/bag/bag-view";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
};

export default function BagPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
        Shopping bag
      </p>
      <h1 className="mt-4 font-display text-[44px] leading-none md:text-[64px]">
        Your bag
      </h1>
      <BagView />
    </div>
  );
}
