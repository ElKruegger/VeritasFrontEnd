"use client";

import Link from "next/link";
import { useState } from "react";

import { ProductImage } from "@/components/product/product-image";
import { useRequireSession } from "@/lib/auth/require-session";
import {
  formatOrderDate,
  RequestError,
  useOrder,
  useOrders,
} from "@/lib/checkout/checkout";
import { formatPrice } from "@/lib/format";

import { OrderReceipt, orderStatusLabel } from "./order-receipt";

/** The order history: placed orders, newest first. */
export function OrdersView() {
  const session = useRequireSession("/account/orders");
  const [page, setPage] = useState(1);
  const orders = useOrders(page, Boolean(session.data));

  if (orders.isError || session.isError) {
    return (
      <p role="alert" className="mt-12 text-sm text-oxblood">
        We couldn&apos;t load your orders. Refresh the page to try again.
      </p>
    );
  }

  if (!session.data || !orders.data) {
    return (
      <div aria-busy className="mt-12 space-y-px border border-line bg-line">
        <span className="sr-only">Loading your orders…</span>
        {[0, 1].map((i) => (
          <div key={i} className="h-28 bg-paper" />
        ))}
      </div>
    );
  }

  if (orders.data.totalCount === 0) {
    return (
      <div className="mt-12 border-t border-line pt-10">
        <p className="text-[15px] text-stone">
          You haven&apos;t placed an order yet.
        </p>
        <Link
          href="/shop/new"
          className="mt-6 inline-block border border-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] uppercase"
        >
          Browse new arrivals
        </Link>
      </div>
    );
  }

  const { items, totalPages } = orders.data;

  return (
    <>
      <ul className="mt-12 divide-y divide-line border-y border-line">
        {items.map((order) => (
          <li key={order.id}>
            <Link
              href={`/account/orders/${order.id}`}
              className="flex items-center gap-5 py-6 hover:bg-mist/40 md:gap-8"
            >
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-mist">
                <ProductImage
                  src={order.imageUrl}
                  alt={order.imageAltText ?? ""}
                  brandName="Véritas"
                  sizes="64px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px]">Order {order.number}</p>
                <p className="mt-1 text-[13px] text-stone">
                  {formatOrderDate(order.createdAt)} · {order.itemCount}{" "}
                  {order.itemCount === 1 ? "piece" : "pieces"} ·{" "}
                  {orderStatusLabel[order.status]}
                </p>
              </div>
              <p className="shrink-0 text-[15px]">{formatPrice(order.total)}</p>
            </Link>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav
          aria-label="Order pages"
          className="mt-8 flex items-center justify-between text-[13px]"
        >
          <button
            type="button"
            onClick={() => setPage((p) => p - 1)}
            disabled={page <= 1}
            className="underline underline-offset-4 disabled:invisible"
          >
            Newer orders
          </button>
          <span className="text-stone">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages}
            className="underline underline-offset-4 disabled:invisible"
          >
            Older orders
          </button>
        </nav>
      )}
    </>
  );
}

/** One order of the history. */
export function OrderDetail({ orderId }: { orderId: string }) {
  const session = useRequireSession(`/account/orders/${orderId}`);
  const order = useOrder(orderId, { enabled: Boolean(session.data) });

  if (order.isError || session.isError) {
    const notFound =
      order.error instanceof RequestError && order.error.status === 404;
    return (
      <p role="alert" className="mt-12 text-sm text-oxblood">
        {notFound
          ? "We couldn't find this order in your account."
          : "We couldn't load this order. Refresh the page to try again."}
      </p>
    );
  }

  if (!order.data) {
    return (
      <div aria-busy className="mt-12 h-64 border border-line">
        <span className="sr-only">Loading the order…</span>
      </div>
    );
  }

  return (
    <>
      <h1 className="mt-4 font-display text-[40px] leading-none md:text-[56px]">
        Order {order.data.number}
      </h1>
      <div className="mt-12">
        <OrderReceipt order={order.data} />
      </div>
    </>
  );
}
