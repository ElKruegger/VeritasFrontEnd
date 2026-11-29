import { describe, expect, it } from "vitest";

import { BagError, bagErrorMessage, quantityOptions } from "./bag";

describe("quantityOptions", () => {
  it("offers 1 up to the line's limit", () => {
    expect(quantityOptions(3, 1)).toEqual([1, 2, 3]);
  });

  it("still offers the current quantity of a line over the limit", () => {
    expect(quantityOptions(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("offers at least 1 for a sold-out line", () => {
    expect(quantityOptions(0, 1)).toEqual([1]);
  });
});

describe("bagErrorMessage", () => {
  it("shows the API's sentence for a refused change", () => {
    expect(
      bagErrorMessage(new BagError(409, "Only 2 left in this size.")),
    ).toBe("Only 2 left in this size.");
  });

  it("explains a network failure", () => {
    expect(bagErrorMessage(new TypeError("fetch failed"))).toMatch(
      /couldn't reach/,
    );
  });
});
