"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";

import { OrderReceipt } from "@/components/orders/order-receipt";
import { useRequireSession } from "@/lib/auth/require-session";
import { bagKey } from "@/lib/bag/bag";
import {
  PAYMENT_CONFIRMATION_TIMEOUT_MS,
  RequestError,
  useOrder,
} from "@/lib/checkout/checkout";

// Where Stripe sends the customer after paying. The order is read from the
// API, never trusted from the URL: Stripe confirms the payment to the API
// (webhook) a moment after the redirect, so the page waits for "paid".
//
// The session can end while the customer is on Stripe's page; then this
// sends them to sign in and back here, instead of failing to load the order.
export function CheckoutSuccess({ orderId }: { orderId: string }) {
  const session = useRequireSession(`/checkout/success?order=${orderId}`);
  const order = useOrder(orderId, {
    poll: true,
    enabled: Boolean(session.data),
  });
  const queryClient = useQueryClient();
  const [waitedTooLong, setWaitedTooLong] = useState(false);
  const status = order.data?.status;

  useEffect(() => {
    if (status !== "pendingPayment") return;
    const timer = setTimeout(
      () => setWaitedTooLong(true),
      PAYMENT_CONFIRMATION_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [status]);

  // The API took the paid pieces out of the bag: show the header count right.
  useEffect(() => {
    if (status === "paid")
      void queryClient.invalidateQueries({ queryKey: bagKey });
  }, [status, queryClient]);

  if (order.isError || session.isError) {
    const notFound =
      order.error instanceof RequestError && order.error.status === 404;
    return (
      <Notice title={notFound ? "Order not found" : "Something went wrong"}>
        {notFound
          ? "We couldn't find this order in your account."
          : "We couldn't load your order. Refresh the page to try again."}{" "}
        <Link href="/account/orders" className="underline underline-offset-4">
          See your orders
        </Link>
      </Notice>
    );
  }

  if (!order.data) {
    return (
      <div aria-busy className="space-y-4">
        <span className="sr-only">Loading your order…</span>
        <div className="h-12 w-80 max-w-full bg-mist" />
      </div>
    );
  }

  if (order.data.status === "cancelled") {
    return (
      <Notice title="This order was not completed">
        The payment page closed before the order was paid, so nothing was
        charged. Your pieces are still in{" "}
        <Link href="/bag" className="underline underline-offset-4">
          your bag
        </Link>
        .
      </Notice>
    );
  }

  if (order.data.status === "pendingPayment") {
    return (
      <Notice title="Confirming your payment…" live>
        {waitedTooLong
          ? "This is taking longer than usual. If you completed the payment, your order will appear in your orders shortly; you won't be charged twice."
          : "Stripe is confirming your payment. This usually takes a few seconds."}
      </Notice>
    );
  }

  return (
    <>
      <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
        Order confirmed
      </p>
      <h1 className="mt-4 font-display text-[40px] leading-none md:text-[56px]">
        Thank you.
      </h1>
      <p
        role="status"
        className="mt-5 max-w-xl text-[15px] leading-relaxed text-stone"
      >
        Your order {order.data.number} is placed. We&apos;ll let you know when
        it ships.
      </p>
      <div className="mt-12">
        <OrderReceipt order={order.data} />
      </div>
      <div className="mt-12 flex flex-wrap gap-6 text-[13px]">
        <Link
          href="/account/orders"
          className="border border-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] uppercase"
        >
          Your orders
        </Link>
        <Link
          href="/shop/new"
          className="self-center underline underline-offset-4"
        >
          Continue shopping
        </Link>
      </div>
    </>
  );
}

function Notice({
  title,
  live = false,
  children,
}: {
  title: string;
  live?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div role={live ? "status" : undefined}>
      <h1 className="font-display text-[36px] leading-none md:text-[48px]">
        {title}
      </h1>
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-stone">
        {children}
      </p>
    </div>
  );
}
