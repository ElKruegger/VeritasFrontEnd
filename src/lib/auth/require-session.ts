"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { withNext } from "./next-path";
import { useSession } from "./session";

/**
 * For pages that only make sense signed in (checkout, orders): once the
 * session check has answered "guest", go to the sign-in page, which comes
 * back here afterwards. Like the account page, this only decides what the
 * UI shows; the API refuses the data to anyone not signed in anyway.
 */
export function useRequireSession(returnTo: string) {
  const router = useRouter();
  const session = useSession();
  const isGuest = !session.isPending && !session.isError && !session.data;

  useEffect(() => {
    if (isGuest) router.replace(withNext("/account/login", returnTo));
  }, [isGuest, returnTo, router]);

  return session;
}
