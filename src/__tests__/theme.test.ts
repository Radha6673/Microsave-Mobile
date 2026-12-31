import {
  THEME,
  formatINR,
  formatShortDate,
  normalizeIndianPhone,
} from "@/lib/theme";

describe("theme and formatting helpers", () => {
  test("exposes exact brand theme hex colors", () => {
    expect(THEME.navy).toBe("#0B3C5D");
    expect(THEME.teal).toBe("#1B7F79");
    expect(THEME.gold).toBe("#E3A008");
    expect(THEME.surface).toBe("#EEF4F8");
  });

  test("formatINR formats Indian rupees cleanly", () => {
    expect(formatINR(810)).toContain("810");
    expect(formatINR(810)).toContain("₹");
    expect(formatINR(1250.5, true)).toContain("1,250.50");
  });

  test("normalizeIndianPhone normalizes 10-digit, 91-prefixed, and +91 numbers", () => {
    expect(normalizeIndianPhone("9876543210")).toBe("+919876543210");
    expect(normalizeIndianPhone("919876543210")).toBe("+919876543210");
    expect(normalizeIndianPhone("+919876543210")).toBe("+919876543210");
  });

  test("formatShortDate handles null and invalid inputs safely", () => {
    expect(formatShortDate(null)).toBe("—");
    expect(formatShortDate("invalid-date")).toBe("—");
    expect(formatShortDate("2026-12-19T00:00:00.000Z")).toContain("2026");
  });
});
