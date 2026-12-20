import test from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, formatDateKey, formatMoney, formatDisplayTime, parsePreferences } from "../src/settings/preferences.ts";

test("invalid preferences fall back to regional defaults", () => {
  assert.deepEqual(parsePreferences(null), defaultPreferences);
  assert.deepEqual(parsePreferences({ theme: "invalid", displayTimeZone: "invalid" }), defaultPreferences);
});

test("formats dates and MYR without changing stored values", () => {
  const preferences = parsePreferences({ dateFormat: "MDY", currencyDisplay: "code", theme: "dark" });
  assert.equal(formatDateKey("2027-01-09", preferences), "01/09/2027");
  assert.equal(formatDateKey("2027-01-09", { ...preferences, dateFormat: "ISO" }), "2027-01-09");
  assert.match(formatMoney(12345, preferences), /MYR\s*123\.45/);
});

test("includes the display date when a clock crosses the Kuala Lumpur day", () => {
  const result = formatDisplayTime(new Date("2027-01-01T00:30:00+08:00"), { ...defaultPreferences, displayTimeZone: "UTC" });
  assert.match(result, /31\/12\/2026/);
});
