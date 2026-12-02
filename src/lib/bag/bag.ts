"use client";

// The shopping bag in the browser. The API owns it (a guest bag is found
// through an httpOnly cookie, a customer's through their session) and
// answers every change with the whole bag recomputed, so the browser only
// ever shows what the API sent: it never adds up prices or quantities.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { browserApi } from "@/lib/api/browser";
import { problemMessage } from "@/lib/api/problem";
import type { Bag } from "@/lib/api/types";

export const bagKey = ["bag"] as const;

export const emptyBag: Bag = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  shippingCost: 0,
  total: 0,
  hasUnavailableItems: false,
};

/** A failed bag change, with a sentence the page can show as it is. */
export class BagError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BagError";
  }
}

type BagResponse = { data?: Bag; error?: unknown; response: Response };

async function unwrapBag(request: Promise<BagResponse>): Promise<Bag> {
  const { data, error, response } = await request;
  if (data) return data;
  throw new BagError(response.status, problemMessage(response.status, error));
}

export function useBag() {
  return useQuery({
    queryKey: bagKey,
    queryFn: () => unwrapBag(browserApi.GET("/api/v1/cart")),
    staleTime: 60_000,
  });
}

// Each change replaces the cached bag with the API's answer, so the header
// count, the product page and the bag page all update together.
function useBagMutation<TInput>(send: (input: TInput) => Promise<Bag>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (bag) => queryClient.setQueryData(bagKey, bag),
  });
}

export function useAddToBag() {
  return useBagMutation((input: { variantId: string; quantity?: number }) =>
    unwrapBag(
      browserApi.POST("/api/v1/cart/items", {
        body: { variantId: input.variantId, quantity: input.quantity ?? 1 },
      }),
    ),
  );
}

export function useUpdateBagItem() {
  return useBagMutation((input: { itemId: string; quantity: number }) =>
    unwrapBag(
      browserApi.PUT("/api/v1/cart/items/{itemId}", {
        params: { path: { itemId: input.itemId } },
        body: { quantity: input.quantity },
      }),
    ),
  );
}

export function useRemoveBagItem() {
  return useBagMutation((itemId: string) =>
    unwrapBag(
      browserApi.DELETE("/api/v1/cart/items/{itemId}", {
        params: { path: { itemId } },
      }),
    ),
  );
}

/** The message to show for a failed bag change. */
export function bagErrorMessage(error: unknown): string {
  return error instanceof BagError
    ? error.message
    : "We couldn't reach Véritas. Check your connection and try again.";
}

/**
 * The quantities a line's picker offers: 1 up to what's allowed, and never
 * fewer than what's already in the bag (a line over the limit, after stock
 * fell, must still show its own quantity so it can be lowered).
 */
export function quantityOptions(
  maxQuantity: number,
  current: number,
): number[] {
  const top = Math.max(maxQuantity, current, 1);
  return Array.from({ length: top }, (_, i) => i + 1);
}
