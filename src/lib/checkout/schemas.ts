// The address form, mirroring the API's SaveAddressDtoValidator
// (AddressValidators.cs) like the auth schemas mirror theirs: most mistakes
// are caught before a request is sent, and the API still checks everything.
import { z } from "zod";

import { shippingCountries, type CountryCode } from "./countries";

const required = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: `Enter ${label}.` })
    .max(max, { error: `Use ${max} characters or fewer.` });

// Empty optional inputs arrive as "": they mean "not given".
const optional = (max: number, rule?: z.ZodString) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use ${max} characters or fewer.` })
    .pipe(rule ? z.union([z.literal(""), rule]) : z.string())
    .transform((value) => value || null);

export const addressSchema = z.object({
  recipientName: required("the recipient's name", 120),
  line1: required("the street address", 200),
  line2: optional(200),
  city: required("the city", 100),
  state: required("the state or region", 100),
  postalCode: required("the postal code", 20),
  country: z
    .string()
    .refine((code) => code in shippingCountries, {
      error: "Choose a country we ship to.",
    })
    .transform((code) => code as CountryCode),
  phone: optional(
    30,
    z.string().regex(/^\+?[0-9 ()\-.]{6,30}$/, {
      error: "Enter a phone number with digits only.",
    }),
  ),
  // A checkbox is in FormData only when ticked.
  isDefault: z
    .string()
    .optional()
    .transform((value) => value === "on"),
});

export type AddressInput = z.infer<typeof addressSchema>;
