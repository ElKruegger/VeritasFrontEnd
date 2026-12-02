import { describe, expect, it } from "vitest";

import { validate } from "@/lib/auth/schemas";

import { countryName, countryOptions, shippingCountries } from "./countries";
import { addressSchema } from "./schemas";

function form(values: Record<string, string>) {
  const data = new FormData();
  const base = {
    recipientName: "Erick Krug",
    line1: "350 Fifth Avenue",
    line2: "",
    city: "New York",
    state: "NY",
    postalCode: "10118",
    country: "US",
    phone: "",
  };
  for (const [key, value] of Object.entries({ ...base, ...values }))
    data.set(key, value);
  return data;
}

describe("addressSchema", () => {
  it("accepts a complete address and turns empty optional fields into null", () => {
    const result = validate(addressSchema, form({}));

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      recipientName: "Erick Krug",
      line2: null,
      phone: null,
      country: "US",
      isDefault: false,
    });
  });

  it("reads the default checkbox", () => {
    const result = validate(addressSchema, form({ isDefault: "on" }));
    expect(result.data?.isDefault).toBe(true);
  });

  it("trims what was typed", () => {
    const result = validate(addressSchema, form({ city: "  New York " }));
    expect(result.data?.city).toBe("New York");
  });

  it("names every missing required field", () => {
    const result = validate(
      addressSchema,
      form({
        recipientName: " ",
        line1: "",
        city: "",
        state: "",
        postalCode: "",
      }),
    );

    expect(Object.keys(result.errors ?? {}).sort()).toEqual(
      ["city", "line1", "postalCode", "recipientName", "state"].sort(),
    );
  });

  it.each(["XX", "us", ""])(
    "rejects a country Véritas doesn't ship to (%j)",
    (country) => {
      const result = validate(addressSchema, form({ country }));
      expect(result.errors?.country).toBe("Choose a country we ship to.");
    },
  );

  it.each(["+1 (212) 736-3100", "11 98765-4321"])(
    "accepts the phone %j",
    (phone) => {
      expect(validate(addressSchema, form({ phone })).ok).toBe(true);
    },
  );

  it.each(["call me", "123"])("rejects the phone %j", (phone) => {
    expect(
      validate(addressSchema, form({ phone })).errors?.phone,
    ).toBeDefined();
  });
});

describe("countries", () => {
  it("are offered sorted by name", () => {
    const names = countryOptions.map(([, name]) => name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    expect(countryOptions).toHaveLength(Object.keys(shippingCountries).length);
  });

  it("show their name, or the code when unknown", () => {
    expect(countryName("GB")).toBe("United Kingdom");
    expect(countryName("ZZ")).toBe("ZZ");
  });
});
