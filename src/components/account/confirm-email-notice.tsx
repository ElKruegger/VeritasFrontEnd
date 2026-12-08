"use client";

import {
  useRecheckSessionOnFocus,
  useResendConfirmation,
} from "@/lib/auth/email-confirmation";
import { requestErrorMessage } from "@/lib/checkout/checkout";

// Shown to a signed-in customer who hasn't opened the confirmation link
// yet: on the account page, and at checkout in place of the pay button.
export function ConfirmEmailNotice({
  email,
  reason,
}: {
  email: string;
  reason: "account" | "checkout";
}) {
  const resend = useResendConfirmation();
  useRecheckSessionOnFocus(true);

  return (
    <section
      aria-labelledby="confirm-email-heading"
      className="border border-ink p-6 md:p-8"
    >
      <h2
        id="confirm-email-heading"
        className="text-[11px] tracking-[var(--tracking-label)] uppercase"
      >
        Confirm your email
      </h2>
      <p className="mt-4 text-[15px] leading-relaxed">
        {reason === "checkout"
          ? "Before you pay, confirm that this address is yours. "
          : "Confirm that this address is yours to place orders. "}
        We sent a link to <span className="break-all">{email}</span>.
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-stone">
        Opened it in another tab? This page updates when you come back.
      </p>

      <div className="mt-6" aria-live="polite">
        {resend.isSuccess ? (
          <p role="status" className="text-[13px]">
            A new link is on its way. Earlier links no longer work.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => resend.mutate()}
            disabled={resend.isPending}
            className="text-[13px] underline underline-offset-4 disabled:cursor-wait disabled:opacity-60"
          >
            {resend.isPending ? "Sending…" : "Send a new link"}
          </button>
        )}
        {resend.isError && (
          <p role="alert" className="mt-3 text-sm text-oxblood">
            {requestErrorMessage(resend.error)}
          </p>
        )}
      </div>
    </section>
  );
}
