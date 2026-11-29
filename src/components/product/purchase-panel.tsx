"use client";

import Link from "next/link";
import { useId, useState } from "react";

import type { ProductVariant } from "@/lib/api/types";
import { bagErrorMessage, useAddToBag } from "@/lib/bag/bag";
import { formatPrice } from "@/lib/format";

const LOW_STOCK = 3;

type PurchasePanelProps = {
  basePrice: number;
  variants: ProductVariant[];
};

// The interactive part of the product page: choosing a size and adding it
// to the bag. Price and stock shown here come from the (cached) product
// page; the API checks both again when the piece is added, so nothing
// chosen here is trusted.
export function PurchasePanel({ basePrice, variants }: PurchasePanelProps) {
  const available = variants.filter((v) => v.isActive);
  const [selectedId, setSelectedId] = useState<string | null>(
    available.length === 1 && available[0].stockQuantity > 0
      ? available[0].id
      : null,
  );
  const legendId = useId();
  const addToBag = useAddToBag();

  const selected = available.find((v) => v.id === selectedId) ?? null;
  const soldOut = available.every((v) => v.stockQuantity <= 0);

  return (
    <div>
      <p className="text-lg">
        <PriceLabel
          basePrice={basePrice}
          variants={available}
          selected={selected}
        />
      </p>

      {available.length > 0 && (
        <fieldset className="mt-10" aria-describedby={`${legendId}-note`}>
          <legend
            id={legendId}
            className="mb-3 text-[11px] tracking-[var(--tracking-label)] text-stone uppercase"
          >
            Size
          </legend>
          <div className="flex flex-wrap gap-2">
            {available.map((variant) => {
              const out = variant.stockQuantity <= 0;
              return (
                <label
                  key={variant.id}
                  className={`border px-4 py-2.5 text-[13px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                    out
                      ? "cursor-not-allowed border-line text-stone/60 line-through"
                      : "cursor-pointer border-line hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper"
                  }`}
                >
                  <input
                    type="radio"
                    name="variant"
                    value={variant.id}
                    disabled={out}
                    checked={selectedId === variant.id}
                    onChange={() => {
                      setSelectedId(variant.id);
                      addToBag.reset();
                    }}
                    className="sr-only"
                  />
                  {variant.variantLabel}
                  {out && <span className="sr-only"> (sold out)</span>}
                </label>
              );
            })}
          </div>
          <p
            id={`${legendId}-note`}
            className="mt-3 min-h-5 text-xs text-stone"
            aria-live="polite"
          >
            {selected &&
              selected.stockQuantity <= LOW_STOCK &&
              `Only ${selected.stockQuantity} left in ${selected.variantLabel}.`}
          </p>
        </fieldset>
      )}

      <button
        type="button"
        disabled={!selected || soldOut || addToBag.isPending}
        onClick={() => selected && addToBag.mutate({ variantId: selected.id })}
        className="mt-6 w-full bg-ink py-4 text-xs tracking-[var(--tracking-label)] text-paper uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {soldOut
          ? "Sold out"
          : addToBag.isPending
            ? "Adding…"
            : selected
              ? "Add to bag"
              : "Select a size"}
      </button>

      {/* Announced to screen readers; the header count updates too. */}
      <div aria-live="polite" className="mt-3 min-h-5 text-xs">
        {addToBag.isSuccess && (
          <p>
            Added to your bag.{" "}
            <Link href="/bag" className="underline underline-offset-4">
              View bag
            </Link>
          </p>
        )}
        {addToBag.isError && (
          <p role="alert" className="text-oxblood">
            {bagErrorMessage(addToBag.error)}
          </p>
        )}
      </div>
    </div>
  );
}

function PriceLabel({
  basePrice,
  variants,
  selected,
}: {
  basePrice: number;
  variants: ProductVariant[];
  selected: ProductVariant | null;
}) {
  if (selected) return <>{formatPrice(selected.effectivePrice)}</>;

  const prices = variants.map((v) => v.effectivePrice);
  if (prices.length === 0) return <>{formatPrice(basePrice)}</>;

  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? (
    <>{formatPrice(min)}</>
  ) : (
    <>
      {formatPrice(min)} – {formatPrice(max)}
    </>
  );
}
