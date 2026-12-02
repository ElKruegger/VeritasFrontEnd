"use client";

import Link from "next/link";

import { ProductImage } from "@/components/product/product-image";
import type { BagItem } from "@/lib/api/types";
import {
  bagErrorMessage,
  quantityOptions,
  useBag,
  useRemoveBagItem,
  useUpdateBagItem,
} from "@/lib/bag/bag";
import { formatPrice } from "@/lib/format";

// The bag page body. Everything shown (prices, totals, what's still in
// stock) is the API's latest answer; a change sends one request and the
// page re-renders from the bag it returns.
export function BagView() {
  const { data: bag, isPending, isError } = useBag();
  const update = useUpdateBagItem();
  const remove = useRemoveBagItem();

  if (isError) {
    return (
      <p role="alert" className="mt-12 text-sm text-oxblood">
        We couldn&apos;t load your bag. Refresh the page to try again.
      </p>
    );
  }

  if (isPending) return <BagSkeleton />;

  if (bag.items.length === 0) {
    return (
      <div className="mt-12 border-t border-line pt-10">
        <p className="text-[15px] text-stone">Your bag is empty.</p>
        <Link
          href="/shop/new"
          className="mt-6 inline-block border border-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] uppercase"
        >
          Browse new arrivals
        </Link>
      </div>
    );
  }

  // Which line a change in progress (or a failed one) belongs to.
  const busyId =
    (update.isPending && update.variables?.itemId) ||
    (remove.isPending && remove.variables) ||
    null;
  const failed =
    (update.isError && { id: update.variables?.itemId, error: update.error }) ||
    (remove.isError && { id: remove.variables, error: remove.error }) ||
    null;

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
      <section aria-label="Pieces in your bag">
        <ul className="divide-y divide-line border-y border-line">
          {bag.items.map((item) => (
            <BagLine
              key={item.id}
              item={item}
              busy={busyId === item.id}
              error={
                failed?.id === item.id ? bagErrorMessage(failed.error) : null
              }
              onQuantity={(quantity) => {
                remove.reset();
                update.mutate({ itemId: item.id, quantity });
              }}
              onRemove={() => {
                update.reset();
                remove.mutate(item.id);
              }}
            />
          ))}
        </ul>
      </section>

      <aside
        aria-label="Order summary"
        className="lg:sticky lg:top-8 lg:self-start"
      >
        <div className="border border-line p-6 md:p-8">
          <h2 className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
            Summary
          </h2>
          <dl className="mt-6 space-y-3 text-[15px]">
            <div className="flex justify-between">
              <dt>
                Subtotal{" "}
                <span className="text-stone">
                  ({bag.itemCount} {bag.itemCount === 1 ? "piece" : "pieces"})
                </span>
              </dt>
              <dd aria-live="polite">{formatPrice(bag.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>
                {bag.shippingCost === 0
                  ? "Complimentary"
                  : formatPrice(bag.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-medium">
              <dt>Total</dt>
              <dd aria-live="polite">{formatPrice(bag.total)}</dd>
            </div>
          </dl>

          {bag.hasUnavailableItems ? (
            <>
              <p role="status" className="mt-6 text-sm text-oxblood">
                Some pieces can&apos;t be bought as they are. Adjust them to
                continue.
              </p>
              <span
                aria-disabled
                className="mt-8 block w-full bg-ink py-4 text-center text-xs tracking-[var(--tracking-label)] text-paper uppercase opacity-60"
              >
                Checkout
              </span>
            </>
          ) : (
            <Link
              href="/checkout"
              className="mt-8 block w-full bg-ink py-4 text-center text-xs tracking-[var(--tracking-label)] text-paper uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Checkout
            </Link>
          )}
          {bag.shippingCost > 0 && (
            <p className="mt-3 text-xs text-stone">
              Complimentary shipping on orders over $500.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}

function BagLine({
  item,
  busy,
  error,
  onQuantity,
  onRemove,
}: {
  item: BagItem;
  busy: boolean;
  error: string | null;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const productHref = `/product/${item.productSlug}`;
  const selectId = `quantity-${item.id}`;

  return (
    <li className="flex gap-5 py-6 md:gap-8" aria-busy={busy}>
      <Link
        href={productHref}
        className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-mist md:w-32"
        tabIndex={-1}
        aria-hidden
      >
        <ProductImage
          src={item.imageUrl}
          alt={item.imageAltText ?? item.productName}
          brandName={item.brandName}
          sizes="128px"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
              {item.brandName}
            </p>
            <Link
              href={productHref}
              className="mt-1 block text-[15px] hover:underline"
            >
              {item.productName}
            </Link>
            <p className="mt-1 text-[13px] text-stone">
              {item.size} · {formatPrice(item.unitPrice)}
            </p>
          </div>
          <p className="shrink-0 text-[15px]">{formatPrice(item.lineTotal)}</p>
        </div>

        {!item.isAvailable && (
          <p className="mt-3 text-[13px] text-oxblood">
            {item.maxQuantity === 0
              ? "No longer available. Remove it to continue."
              : `Only ${item.maxQuantity} left. Lower the quantity to continue.`}
          </p>
        )}

        <div className="mt-auto flex items-center gap-6 pt-4 text-[13px]">
          <label htmlFor={selectId} className="sr-only">
            Quantity of {item.productName}, {item.size}
          </label>
          <select
            id={selectId}
            value={item.quantity}
            disabled={busy}
            onChange={(e) => onQuantity(Number(e.target.value))}
            className="border border-line bg-paper px-3 py-2 disabled:opacity-60"
          >
            {quantityOptions(item.maxQuantity, item.quantity).map((n) => (
              <option key={n} value={n} disabled={n > item.maxQuantity}>
                {n}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            className="underline underline-offset-4 disabled:opacity-60"
          >
            Remove
            <span className="sr-only">
              {" "}
              {item.productName}, {item.size}
            </span>
          </button>
          {busy && <span className="text-stone">Updating…</span>}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-[13px] text-oxblood">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}

function BagSkeleton() {
  return (
    <div aria-busy className="mt-12 space-y-6 border-t border-line pt-6">
      <span className="sr-only">Loading your bag…</span>
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-6">
          <div className="aspect-[4/5] w-24 bg-mist md:w-32" />
          <div className="flex-1 space-y-3">
            <div className="h-3 w-24 bg-mist" />
            <div className="h-4 w-56 max-w-full bg-mist" />
          </div>
        </div>
      ))}
    </div>
  );
}
