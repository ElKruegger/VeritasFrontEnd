"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ConfirmEmailNotice } from "@/components/account/confirm-email-notice";
import { ProductImage } from "@/components/product/product-image";
import type { Address, Bag } from "@/lib/api/types";
import { useRequireSession } from "@/lib/auth/require-session";
import { sessionKey } from "@/lib/auth/session";
import { bagKey, useBag } from "@/lib/bag/bag";
import {
  RequestError,
  requestErrorMessage,
  useAddresses,
  useStartCheckout,
} from "@/lib/checkout/checkout";
import { countryName } from "@/lib/checkout/countries";
import { formatPrice } from "@/lib/format";

import { AddressForm } from "./address-form";

// The checkout page body: where to ship, what is being bought, and the
// button that hands the customer to Stripe's payment page. The card is
// typed there, never here.
export function CheckoutView() {
  const session = useRequireSession("/checkout");
  const user = session.data;
  const bag = useBag();
  const addresses = useAddresses(Boolean(user));
  const start = useStartCheckout();
  const queryClient = useQueryClient();

  const [chosenId, setChosenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Stays true while the browser leaves for Stripe, so the button can't be
  // pressed again in between.
  const [leaving, setLeaving] = useState(false);

  // Coming back from Stripe with the browser's back button can restore this
  // page from memory (back/forward cache) as it was left: "leaving".
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setLeaving(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  if (session.isError || bag.isError || addresses.isError) {
    return (
      <p role="alert" className="mt-12 text-sm text-oxblood">
        We couldn&apos;t load your checkout. Refresh the page to try again.
      </p>
    );
  }

  if (!user || bag.isPending || addresses.isPending)
    return <CheckoutSkeleton />;

  if (bag.data.items.length === 0) {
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

  const book = addresses.data;
  const selected =
    book.find((a) => a.id === chosenId) ??
    book.find((a) => a.isDefault) ??
    book[0];
  const showForm = adding || book.length === 0;
  const blocked = bag.data.hasUnavailableItems;

  function pay() {
    if (!selected) return;
    start.mutate(selected.id, {
      onSuccess: ({ paymentUrl }) => {
        setLeaving(true);
        window.location.assign(paymentUrl);
      },
      onError: (error) => {
        // Stock changed (409): show the bag as it is now.
        if (error instanceof RequestError && error.status === 409)
          void queryClient.invalidateQueries({ queryKey: bagKey });
        // Email not confirmed (403): the session was out of date; reading
        // it again shows the confirmation notice instead of the button.
        if (error instanceof RequestError && error.status === 403)
          void queryClient.invalidateQueries({ queryKey: sessionKey });
      },
    });
  }

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <section aria-labelledby="delivery-heading">
        <h2
          id="delivery-heading"
          className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase"
        >
          Delivery address
        </h2>

        {book.length > 0 && (
          <fieldset className="mt-6">
            <legend className="sr-only">Choose a delivery address</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {book.map((address) => (
                <AddressOption
                  key={address.id}
                  address={address}
                  checked={!showForm && address.id === selected?.id}
                  onChange={() => {
                    setChosenId(address.id);
                    setAdding(false);
                  }}
                />
              ))}
            </div>
          </fieldset>
        )}

        {showForm ? (
          <div className="mt-8 border-t border-line pt-8">
            {book.length > 0 && (
              <h3 className="mb-6 text-[15px]">A new address</h3>
            )}
            <AddressForm
              defaultName={`${user.firstName} ${user.lastName}`}
              canBeDefault={book.length > 0}
              onSaved={(address) => {
                setChosenId(address.id);
                setAdding(false);
              }}
              onCancel={book.length > 0 ? () => setAdding(false) : undefined}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-6 text-[13px] underline underline-offset-4"
          >
            Ship to a new address
          </button>
        )}
      </section>

      <aside
        aria-label="Order summary"
        className="lg:sticky lg:top-8 lg:self-start"
      >
        <div className="border border-line p-6 md:p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
              Your order
            </h2>
            <Link
              href="/bag"
              className="text-[13px] underline underline-offset-4"
            >
              Edit bag
            </Link>
          </div>

          <SummaryLines bag={bag.data} />

          <dl className="mt-6 space-y-3 border-t border-line pt-6 text-[15px]">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPrice(bag.data.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>
                {bag.data.shippingCost === 0
                  ? "Complimentary"
                  : formatPrice(bag.data.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-medium">
              <dt>Total</dt>
              <dd aria-live="polite">{formatPrice(bag.data.total)}</dd>
            </div>
          </dl>

          {blocked && (
            <p role="status" className="mt-6 text-sm text-oxblood">
              Some pieces can&apos;t be bought as they are.{" "}
              <Link href="/bag" className="underline underline-offset-4">
                Review your bag
              </Link>{" "}
              to continue.
            </p>
          )}

          {start.isError && user.emailConfirmed && (
            <p role="alert" className="mt-6 text-sm text-oxblood">
              {requestErrorMessage(start.error)}
            </p>
          )}

          {user.emailConfirmed ? (
            <button
              type="button"
              onClick={pay}
              disabled={
                !selected || showForm || blocked || start.isPending || leaving
              }
              className="mt-8 w-full bg-ink py-4 text-xs tracking-[var(--tracking-label)] text-paper uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {start.isPending || leaving
                ? "Opening secure payment…"
                : "Pay securely"}
            </button>
          ) : (
            <div className="mt-8">
              <ConfirmEmailNotice email={user.email} reason="checkout" />
            </div>
          )}
          <p className="mt-3 text-xs leading-relaxed text-stone">
            You&apos;ll pay on Stripe&apos;s secure page; your card never
            reaches Véritas. This is a demo store in test mode: use the card
            4242 4242 4242 4242, any future date and any CVC.
          </p>
        </div>
      </aside>
    </div>
  );
}

function AddressOption({
  address,
  checked,
  onChange,
}: {
  address: Address;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer gap-4 border border-line p-5 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      <input
        type="radio"
        name="address"
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 shrink-0 accent-ink"
      />
      <span className="text-[14px] leading-relaxed">
        <span className="block">{address.recipientName}</span>
        <span className="block text-stone">
          {address.line1}
          {address.line2 ? `, ${address.line2}` : ""}
        </span>
        <span className="block text-stone">
          {address.city}, {address.state} {address.postalCode}
        </span>
        <span className="block text-stone">{countryName(address.country)}</span>
        {address.isDefault && (
          <span className="mt-2 block text-[11px] tracking-[var(--tracking-label)] uppercase">
            Default
          </span>
        )}
      </span>
    </label>
  );
}

function SummaryLines({ bag }: { bag: Bag }) {
  return (
    <ul className="mt-6 space-y-4">
      {bag.items.map((item) => (
        <li key={item.id} className="flex gap-4">
          <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-mist">
            <ProductImage
              src={item.imageUrl}
              alt={item.imageAltText ?? item.productName}
              brandName={item.brandName}
              sizes="56px"
            />
          </div>
          <div className="flex min-w-0 flex-1 justify-between gap-3 text-[13px]">
            <div className="min-w-0">
              <p className="truncate">{item.productName}</p>
              <p className="text-stone">
                {item.size} · Qty {item.quantity}
              </p>
            </div>
            <p className="shrink-0">{formatPrice(item.lineTotal)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CheckoutSkeleton() {
  return (
    <div aria-busy className="mt-12 grid gap-12 lg:grid-cols-[1fr_400px]">
      <span className="sr-only">Loading your checkout…</span>
      <div className="space-y-4">
        <div className="h-3 w-32 bg-mist" />
        <div className="h-36 border border-line" />
      </div>
      <div className="h-80 border border-line" />
    </div>
  );
}
