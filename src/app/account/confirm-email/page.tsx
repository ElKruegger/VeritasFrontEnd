import type { Metadata } from "next";
import { Suspense } from "react";

import { ConfirmEmailView } from "@/components/account/confirm-email-view";

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false },
};

export default function ConfirmEmailPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <p className="text-[11px] tracking-[var(--tracking-label)] text-stone uppercase">
        Your account
      </p>
      <div className="mt-4">
        {/* useSearchParams: the token is only known in the browser. */}
        <Suspense
          fallback={
            <p aria-busy className="text-[15px] text-stone">
              Confirming your email…
            </p>
          }
        >
          <ConfirmEmailView />
        </Suspense>
      </div>
    </div>
  );
}
