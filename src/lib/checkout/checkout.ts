"use client";

// Addresses and orders in the browser. Like the bag, the API owns them: the
// browser shows what the API answered and never totals anything itself.
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { browserApi } from "@/lib/api/browser";
import { problemFieldErrors, problemMessage } from "@/lib/api/problem";
import type {
  CheckoutStarted,
  Order,
  OrderPage,
  SaveAddress,
} from "@/lib/api/types";

export const addressesKey = ["addresses"] as const;
export const ordersKey = ["orders"] as const;

/** A failed request, with a sentence to show and, for a 400, per-field messages. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "RequestError";
  }
}

type ApiResult<T> = { data?: T; error?: unknown; response: Response };

/** The data of a successful call, or a RequestError carrying the API's message. */
export async function unwrap<T>(request: Promise<ApiResult<T>>): Promise<T> {
  const { data, error, response } = await request;
  if (data !== undefined) return data;
  throw new RequestError(
    response.status,
    problemMessage(response.status, error),
    response.status === 400 ? problemFieldErrors(error) : {},
  );
}

/** The message to show for a failed request. */
export function requestErrorMessage(error: unknown): string {
  return error instanceof RequestError
    ? error.message
    : "We couldn't reach Véritas. Check your connection and try again.";
}

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: addressesKey,
    queryFn: () => unwrap(browserApi.GET("/api/v1/addresses")),
    enabled,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveAddress) =>
      unwrap(browserApi.POST("/api/v1/addresses", { body })),
    // The new address may have become the default: read the book again.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addressesKey }),
  });
}

/**
 * Starts the payment: the API turns the bag into an order, holds the
 * stock and answers with Stripe's payment page, where the browser goes next.
 */
export function useStartCheckout() {
  return useMutation({
    mutationFn: (addressId: string): Promise<CheckoutStarted> =>
      unwrap(browserApi.POST("/api/v1/checkout", { body: { addressId } })),
  });
}

/** How long the confirmation page waits for Stripe's confirmation before saying so. */
export const PAYMENT_CONFIRMATION_TIMEOUT_MS = 60_000;

/**
 * One order. While it waits for payment it is read again every 2 seconds:
 * Stripe confirms the payment to the API (webhook) a moment after sending
 * the customer back, and the page follows along until then.
 */
export function useOrder(id: string, { poll = false, enabled = true } = {}) {
  return useQuery({
    queryKey: [...ordersKey, id],
    enabled,
    queryFn: () =>
      unwrap(
        browserApi.GET("/api/v1/orders/{id}", {
          params: { path: { id } },
        }),
      ),
    refetchInterval: (query) =>
      poll &&
      (query.state.data as Order | undefined)?.status === "pendingPayment"
        ? 2_000
        : false,
    // A 4xx (not signed in, not yours) answers the same the second time.
    retry: (count, error) =>
      count < 2 && !(error instanceof RequestError && error.status < 500),
  });
}

export function useOrders(pageNumber: number, enabled = true) {
  return useQuery({
    queryKey: [...ordersKey, "page", pageNumber],
    enabled,
    queryFn: (): Promise<OrderPage> =>
      unwrap(
        browserApi.GET("/api/v1/orders", {
          params: { query: { PageNumber: pageNumber, PageSize: 10 } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** "2026-11-29T16:19:28Z" → "29 November 2026". */
export function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}
