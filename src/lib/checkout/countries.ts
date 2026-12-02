// The countries Véritas ships to: the same list as the API's
// CheckoutRules.ShippingCountries (ISO 3166-1 alpha-2 code → name). The API
// rejects any other code, so the two must change together.
export const shippingCountries = {
  AT: "Austria",
  AU: "Australia",
  BE: "Belgium",
  BR: "Brazil",
  CA: "Canada",
  CH: "Switzerland",
  DE: "Germany",
  DK: "Denmark",
  ES: "Spain",
  FR: "France",
  GB: "United Kingdom",
  IE: "Ireland",
  IT: "Italy",
  JP: "Japan",
  NL: "Netherlands",
  NO: "Norway",
  PT: "Portugal",
  SE: "Sweden",
  US: "United States",
} as const;

export type CountryCode = keyof typeof shippingCountries;

/** The countries sorted by name, for a select. */
export const countryOptions = (
  Object.entries(shippingCountries) as [CountryCode, string][]
).sort(([, a], [, b]) => a.localeCompare(b, "en"));

/** "US" → "United States"; an unknown code is shown as it is. */
export function countryName(code: string): string {
  return shippingCountries[code as CountryCode] ?? code;
}
