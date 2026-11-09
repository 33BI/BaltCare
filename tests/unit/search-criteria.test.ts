import { describe, expect, it } from "vitest";
import {
  hasActiveFilters,
  parseSearchCriteria,
  toQueryString,
} from "@/features/search/search-criteria";
import { euroToCents, formatEuroCents } from "@/lib/money";

describe("parseSearchCriteria", () => {
  it("applies defaults for an empty query", () => {
    const criteria = parseSearchCriteria({});
    expect(criteria.sort).toBe("relevance");
    expect(criteria.page).toBe(1);
    expect(hasActiveFilters(criteria)).toBe(false);
  });

  it("parses valid values and trims the text query", () => {
    const criteria = parseSearchCriteria({
      q: "  anna ",
      country: "LV",
      city: "riga",
      type: "video",
      minPrice: "20",
      maxPrice: "100",
      verified: "1",
      sort: "price_asc",
      page: "3",
    });
    expect(criteria).toMatchObject({
      q: "anna",
      country: "LV",
      city: "riga",
      type: "video",
      minPrice: 20,
      maxPrice: 100,
      verified: "1",
      sort: "price_asc",
      page: 3,
    });
  });

  it("ignores invalid values instead of failing", () => {
    const criteria = parseSearchCriteria({
      country: "XX",
      city: "Riga; drop table",
      language: "de",
      minPrice: "-5",
      maxPrice: "abc",
      sort: "random",
      page: "0",
      verified: "yes",
    });
    expect(criteria).toEqual({ sort: "relevance", page: 1 });
  });

  it("treats empty strings as absent and uses the first repeated value", () => {
    const criteria = parseSearchCriteria({ q: "", country: ["LT", "LV"] });
    expect(criteria.q).toBeUndefined();
    expect(criteria.country).toBe("LT");
  });

  it("swaps an inverted price range", () => {
    const criteria = parseSearchCriteria({ minPrice: "90", maxPrice: "30" });
    expect(criteria.minPrice).toBe(30);
    expect(criteria.maxPrice).toBe(90);
  });

  it("rejects over-long queries", () => {
    expect(parseSearchCriteria({ q: "a".repeat(81) }).q).toBeUndefined();
  });
});

describe("toQueryString", () => {
  it("omits defaults and empty values", () => {
    expect(toQueryString({ q: "anna", sort: "relevance", page: 1 })).toBe("q=anna");
    expect(toQueryString({ country: "EE", page: 2 })).toBe("country=EE&page=2");
  });
});

describe("money", () => {
  it("converts euros to cents without floating point drift", () => {
    expect(euroToCents(19.99)).toBe(1999);
    expect(euroToCents(0.29)).toBe(29);
  });

  it("formats whole and fractional amounts for each locale", () => {
    expect(formatEuroCents(4500, "en")).toBe("€45");
    expect(formatEuroCents(4550, "en")).toBe("€45.50");
    expect(formatEuroCents(4550, "lv")).toContain("45,50");
  });
});
