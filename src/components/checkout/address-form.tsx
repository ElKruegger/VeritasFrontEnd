"use client";

import { useId, useState, type FormEvent } from "react";

import {
  FormAlert,
  SubmitButton,
  TextField,
} from "@/components/auth/form-fields";
import type { Address } from "@/lib/api/types";
import { validate, type FieldErrors } from "@/lib/auth/schemas";
import {
  RequestError,
  requestErrorMessage,
  useCreateAddress,
} from "@/lib/checkout/checkout";
import { countryOptions } from "@/lib/checkout/countries";
import { addressSchema, type AddressInput } from "@/lib/checkout/schemas";

/**
 * A new delivery address. Uncontrolled inputs read once on submit (like the
 * auth forms), checked with the same rules as the API, then saved to the
 * customer's address book.
 */
export function AddressForm({
  defaultName,
  canBeDefault,
  onSaved,
  onCancel,
}: {
  defaultName: string;
  /** Offer "make default" only when there is another address to compete with. */
  canBeDefault: boolean;
  onSaved: (address: Address) => void;
  onCancel?: () => void;
}) {
  const create = useCreateAddress();
  const [errors, setErrors] = useState<FieldErrors<AddressInput>>({});
  const [alert, setAlert] = useState<string | null>(null);

  function showErrors(
    form: HTMLFormElement,
    fieldErrors: FieldErrors<AddressInput>,
  ) {
    setErrors(fieldErrors);
    const first = Object.keys(fieldErrors)[0];
    const input = first ? form.elements.namedItem(first) : null;
    if (input instanceof HTMLElement) input.focus();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setAlert(null);

    const result = validate(addressSchema, new FormData(form));
    if (!result.ok) {
      showErrors(form, result.errors);
      return;
    }
    setErrors({});

    create.mutate(result.data, {
      onSuccess: onSaved,
      onError: (error) => {
        if (
          error instanceof RequestError &&
          Object.keys(error.fieldErrors).length > 0
        )
          showErrors(form, error.fieldErrors as FieldErrors<AddressInput>);
        else setAlert(requestErrorMessage(error));
      },
    });
  }

  function onInput(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name as keyof AddressInput;
    setErrors((current) =>
      current[name] ? { ...current, [name]: undefined } : current,
    );
  }

  return (
    // method="post": see sign-in-form.tsx (nothing typed here may end up
    // in the URL if the form is sent before the page's JavaScript runs).
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      onInput={onInput}
      className="space-y-6"
      aria-label="New delivery address"
    >
      {alert && <FormAlert>{alert}</FormAlert>}
      <TextField
        label="Full name"
        name="recipientName"
        autoComplete="shipping name"
        defaultValue={defaultName}
        error={errors.recipientName}
      />
      <CountrySelect error={errors.country} />
      <TextField
        label="Street address"
        name="line1"
        autoComplete="shipping address-line1"
        error={errors.line1}
      />
      <TextField
        label="Apartment, suite (optional)"
        name="line2"
        autoComplete="shipping address-line2"
        error={errors.line2}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="City"
          name="city"
          autoComplete="shipping address-level2"
          error={errors.city}
        />
        <TextField
          label="State or region"
          name="state"
          autoComplete="shipping address-level1"
          error={errors.state}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="Postal code"
          name="postalCode"
          autoComplete="shipping postal-code"
          error={errors.postalCode}
        />
        <TextField
          label="Phone (optional)"
          name="phone"
          type="tel"
          autoComplete="shipping tel"
          hint="For the courier only."
          error={errors.phone}
        />
      </div>
      {canBeDefault && (
        <label className="flex items-center gap-3 text-[13px]">
          <input type="checkbox" name="isDefault" className="size-4" />
          Make this my default address
        </label>
      )}
      <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center">
        <div className="sm:w-64">
          <SubmitButton pending={create.isPending}>Save address</SubmitButton>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-[13px] underline underline-offset-4"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function CountrySelect({ error }: { error?: string }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] tracking-[var(--tracking-label)] text-stone uppercase"
      >
        Country
      </label>
      <select
        id={id}
        name="country"
        defaultValue="US"
        autoComplete="shipping country"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="mt-2 w-full border border-line bg-paper px-3 py-3 text-[15px] focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 aria-invalid:border-oxblood"
      >
        {countryOptions.map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="mt-2 text-xs text-oxblood">
          {error}
        </p>
      )}
    </div>
  );
}
