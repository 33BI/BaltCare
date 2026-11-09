import { describe, expect, it } from "vitest";
import {
  defaultPreferences,
  hasInAppChannel,
  isAccountType,
  isPatientType,
  wantsEmail,
} from "@/features/notifications/types";
import { publicName } from "@/features/reviews/review-repository";
import {
  hasActiveFilters,
  parseSearchCriteria,
  toQueryString,
} from "@/features/search/search-criteria";

describe("publicName", () => {
  it("abbreviates the last name", () => {
    expect(publicName("Anna Ozola")).toBe("Anna O.");
    expect(publicName("  Anna   Maria   ozola ")).toBe("Anna O.");
  });

  it("keeps a single name and handles empty input", () => {
    expect(publicName("Anna")).toBe("Anna");
    expect(publicName("   ")).toBe("");
  });
});

describe("notification types", () => {
  it("classifies types", () => {
    expect(isPatientType("booking_confirmed")).toBe(true);
    expect(isPatientType("clinic_booking_received")).toBe(false);
    expect(isAccountType("password_reset")).toBe(true);
    expect(isAccountType("appointment_reminder")).toBe(false);
  });

  it("shows in-app items only for patient types", () => {
    expect(hasInAppChannel("appointment_reminder")).toBe(true);
    expect(hasInAppChannel("clinic_booking_received")).toBe(false);
    expect(hasInAppChannel("password_reset")).toBe(false);
  });

  it("applies preferences to patient email but always sends account and clinic email", () => {
    const off = { emailBookingUpdates: false, emailReminders: false };
    expect(wantsEmail("booking_confirmed", defaultPreferences)).toBe(true);
    expect(wantsEmail("booking_confirmed", off)).toBe(false);
    expect(wantsEmail("appointment_reminder", off)).toBe(false);
    expect(wantsEmail("appointment_reminder", { ...off, emailReminders: true })).toBe(true);
    expect(wantsEmail("clinic_booking_received", off)).toBe(true);
    expect(wantsEmail("password_reset", off)).toBe(true);
  });
});

describe("search criteria for insurer, date and availability sort", () => {
  it("accepts a valid insurer slug, date and sort", () => {
    const criteria = parseSearchCriteria({
      insurer: "demo-insurer-north",
      date: "2030-02-28",
      sort: "availability",
    });
    expect(criteria.insurer).toBe("demo-insurer-north");
    expect(criteria.date).toBe("2030-02-28");
    expect(criteria.sort).toBe("availability");
    expect(hasActiveFilters(criteria)).toBe(true);
  });

  it("drops invalid values instead of failing", () => {
    const criteria = parseSearchCriteria({
      insurer: "Not A Slug!",
      date: "2030-02-31",
      sort: "bogus",
    });
    expect(criteria.insurer).toBeUndefined();
    expect(criteria.date).toBeUndefined();
    expect(criteria.sort).toBe("relevance");
  });

  it("round-trips through the query string", () => {
    const query = toQueryString(
      parseSearchCriteria({
        insurer: "demo-insurer-north",
        date: "2030-02-28",
        sort: "availability",
      }),
    );
    expect(query).toContain("insurer=demo-insurer-north");
    expect(query).toContain("date=2030-02-28");
    expect(query).toContain("sort=availability");
  });
});
