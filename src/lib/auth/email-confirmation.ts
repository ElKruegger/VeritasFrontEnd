"use client";

// Confirming the email address. The API emails a link at sign-up; until it
// is opened the customer can browse and fill the bag, but not pay (the API
// answers 403 to the checkout). The session's `emailConfirmed` says which.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { browserApi } from "@/lib/api/browser";
import { problemMessage } from "@/lib/api/problem";
import { RequestError, unwrap } from "@/lib/checkout/checkout";

import { sessionKey } from "./session";

/** Opens a confirmation link. A query, not a mutation: it runs once per token, even when React mounts twice. */
export function useConfirmEmail(token: string) {
  const queryClient = useQueryClient();
  const result = useQuery({
    queryKey: ["confirm-email", token],
    queryFn: () =>
      unwrap(
        browserApi.POST("/api/v1/auth/confirm-email", { body: { token } }),
      ),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });

  // A signed-in tab shows the new state at once (the session is cached for minutes).
  const confirmed = result.isSuccess;
  useEffect(() => {
    if (confirmed) void queryClient.invalidateQueries({ queryKey: sessionKey });
  }, [confirmed, queryClient]);

  return result;
}

/** Emails a new link; the previous one stops working. */
export function useResendConfirmation() {
  return useMutation({
    // 204 and no body, so not unwrap(): only the status matters.
    mutationFn: async () => {
      const { response, error } = await browserApi.POST(
        "/api/v1/auth/resend-confirmation",
      );
      if (!response.ok)
        throw new RequestError(
          response.status,
          problemMessage(response.status, error),
        );
    },
  });
}

/**
 * While the "confirm your email" notice is on screen, ask the API again
 * whenever the customer comes back to this tab: they usually confirm in
 * their mail app or another tab, and the notice should go away by itself.
 */
export function useRecheckSessionOnFocus(active: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!active) return;
    const recheck = () => {
      if (document.visibilityState === "visible")
        void queryClient.invalidateQueries({ queryKey: sessionKey });
    };
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [active, queryClient]);
}
