"use client";

import Link from "next/link";

import { useBag } from "@/lib/bag/bag";

// The header's bag entry. The prerendered shell shows "Bag" alone; the count
// appears once the browser has asked the API (it can't be known on the
// server: the bag belongs to a cookie only the browser sends).
export function BagLink({ className }: { className?: string }) {
  const { data: bag } = useBag();
  const count = bag?.itemCount;

  return (
    <Link
      href="/bag"
      className={className}
      aria-label={
        count === undefined
          ? "Bag"
          : `Bag, ${count} ${count === 1 ? "piece" : "pieces"}`
      }
    >
      Bag {count !== undefined && <span className="text-stone">({count})</span>}
    </Link>
  );
}
