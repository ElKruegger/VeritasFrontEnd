"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useConfirmEmail } from "@/lib/auth/email-confirmation";
import { useSession } from "@/lib/auth/session";
import { requestErrorMessage } from "@/lib/checkout/checkout";

// Opens the link from the confirmation email. The token is read once and
// then taken out of the address bar, so it doesn't stay in the browser's
// history (the link is single-purpose, but it is still a credential).
export function ConfirmEmailView() {
  const searchParams = useSearchParams();
  const [token] = useState(() => searchParams.get("token") ?? "");
  const confirm = useConfirmEmail(token);
  const session = useSession();

  useEffect(() => {
    if (token) window.history.replaceState(null, "", "/account/confirm-email");
  }, [token]);

  if (!token || confirm.isError) {
    return (
      <>
        <h1 className="font-display text-[40px] leading-none md:text-[56px]">
          This link doesn&apos;t work.
        </h1>
        <p role="alert" className="mt-6 max-w-xl text-[15px] leading-relaxed">
          {token
            ? requestErrorMessage(confirm.error)
            : "The link is incomplete. Open it from the email again, or ask for a new one from your account."}
        </p>
        <Link
          href="/account"
          className="mt-10 inline-block border border-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] uppercase"
        >
          Your account
        </Link>
      </>
    );
  }

  if (!confirm.isSuccess) {
    return (
      <p aria-busy className="text-[15px] text-stone">
        Confirming your email…
      </p>
    );
  }

  // Signed in here: straight back to shopping. Opened on another device:
  // the account is confirmed all the same, signing in is up to them.
  const signedIn = Boolean(session.data);
  return (
    <>
      <h1 className="font-display text-[40px] leading-none md:text-[56px]">
        Your email is confirmed.
      </h1>
      <p
        role="status"
        className="mt-6 max-w-xl text-[15px] leading-relaxed text-stone"
      >
        Thank you, {confirm.data.firstName}. You can now place orders, and their
        receipts will reach {confirm.data.email}.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          href={signedIn ? "/bag" : "/account/login"}
          className="inline-block bg-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] text-paper uppercase"
        >
          {signedIn ? "Go to your bag" : "Sign in"}
        </Link>
        <Link
          href="/shop/new"
          className="inline-block border border-ink px-8 py-3.5 text-xs tracking-[var(--tracking-label)] uppercase"
        >
          Continue shopping
        </Link>
      </div>
    </>
  );
}
