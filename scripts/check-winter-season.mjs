import assert from "node:assert/strict";
import { isWinterSeason } from "../lib/winter-season.ts";

const cases = [
  ["2026-11-30T21:59:59Z", false],
  ["2026-11-30T22:00:00Z", true], // December 1, midnight in Sofia
  ["2026-12-25T10:00:00Z", true],
  ["2026-12-31T22:00:00Z", true],
  ["2027-02-28T21:59:59Z", true],
  ["2027-02-28T22:00:00Z", false], // March 1, midnight in Sofia
  ["2027-07-01T10:00:00Z", false],
  ["2027-11-30T21:59:59Z", false],
  ["2027-11-30T22:00:00Z", true], // Reappears next winter
  ["2028-02-28T22:00:00Z", true], // Leap day
  ["2028-02-29T21:59:59Z", true],
  ["2028-02-29T22:00:00Z", false],
];

for (const [instant, expected] of cases) {
  assert.equal(isWinterSeason(new Date(instant)), expected, instant);
}

for (let month = 0; month < 12; month++) {
  assert.equal(
    isWinterSeason(new Date(Date.UTC(2030, month, 15))),
    month === 11 || month === 0 || month === 1,
    `Month ${month + 1}`,
  );
}
console.log("Winter season checks passed: Sofia boundaries, annual recurrence, leap years, all months.");
