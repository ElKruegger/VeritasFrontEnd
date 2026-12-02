import Link from "next/link";

import { ProductImage } from "@/components/product/product-image";
import type { Order, OrderStatus } from "@/lib/api/types";
import { formatOrderDate } from "@/lib/checkout/checkout";
import { countryName } from "@/lib/checkout/countries";
import { formatPrice } from "@/lib/format";

export const orderStatusLabel: Record<OrderStatus, string> = {
  pendingPayment: "Awaiting payment",
  paid: "Paid",
  cancelled: "Cancelled",
};

/**
 * An order as it was placed: the pieces, where it ships and what was
 * charged. Everything comes from the order itself (copied when it was
 * placed), so later catalog changes never alter it. Shared by the
 * confirmation page and the order page.
 */
export function OrderReceipt({ order }: { order: Order }) {
  const address = order.shippingAddress;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
      <section aria-label="Pieces in this order">
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-5 py-6 md:gap-8">
              <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-mist md:w-24">
                <ProductImage
                  src={item.imageUrl}
                  alt={item.imageAltText ?? item.productName}
                  brandName={item.brandName}
                  sizes="96px"
                />
              </div>
              <div className="flex min-w-0 flex-1 justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
                    {item.brandName}
                  </p>
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="mt-1 block text-[15px] hover:underline"
                  >
                    {item.productName}
                  </Link>
                  <p className="mt-1 text-[13px] text-stone">
                    {item.size} · {item.quantity} ×{" "}
                    {formatPrice(item.unitPrice)}
                  </p>
                </div>
                <p className="shrink-0 text-[15px]">
                  {formatPrice(item.lineTotal)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="space-y-px border border-line bg-line lg:self-start">
        <div className="bg-paper p-6 md:p-8">
          <h2 className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
            Order {order.number}
          </h2>
          <p className="mt-4 text-[15px]">
            {orderStatusLabel[order.status]}
            <span className="text-stone">
              {" "}
              · {formatOrderDate(order.paidAt ?? order.createdAt)}
            </span>
          </p>
          <dl className="mt-6 space-y-3 text-[15px]">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>
                {order.shippingCost === 0
                  ? "Complimentary"
                  : formatPrice(order.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-medium">
              <dt>Total</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </div>
        <div className="bg-paper p-6 md:p-8">
          <h2 className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
            Ships to
          </h2>
          <address className="mt-4 text-[15px] leading-relaxed not-italic">
            {address.recipientName}
            <br />
            {address.line1}
            {address.line2 && (
              <>
                <br />
                {address.line2}
              </>
            )}
            <br />
            {address.city}, {address.state} {address.postalCode}
            <br />
            {countryName(address.country)}
          </address>
        </div>
      </aside>
    </div>
  );
}
