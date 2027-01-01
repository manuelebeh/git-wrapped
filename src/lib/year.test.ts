import { describe, expect, it } from "vitest";
import {
  checkYear,
  resolveYear,
  selectedYear,
  vsYear,
  yearsBetween,
  yearsFrom,
} from "./year";

const now = new Date("2026-12-05T10:00:00Z");
const createdAt = "2015-06-01T00:00:00Z";

describe("checkYear", () => {
  it("accepts years between 2008 and now", () => {
    expect(checkYear("2008", now)).toEqual({ year: 2008 });
    expect(checkYear("2026", now)).toEqual({ year: 2026 });
  });
  it("sends the future and garbage to the current year", () => {
    expect(checkYear("2027", now)).toEqual({ redirectTo: 2026 });
    expect(checkYear("abc", now)).toEqual({ redirectTo: 2026 });
    expect(checkYear("2020.5", now)).toEqual({ redirectTo: 2026 });
    expect(checkYear("-1", now)).toEqual({ redirectTo: 2026 });
    expect(checkYear("", now)).toEqual({ redirectTo: 2026 });
  });
  it("sends years before 2008 to 2008", () => {
    expect(checkYear("2007", now)).toEqual({ redirectTo: 2008 });
    expect(checkYear("0", now)).toEqual({ redirectTo: 2008 });
    expect(checkYear("0000", now)).toEqual({ redirectTo: 2008 });
    expect(checkYear("02099", now)).toEqual({ redirectTo: 2026 });
  });
  it("permanently redirects zero-padded valid years to canonical form", () => {
    expect(checkYear("02025", now)).toEqual({
      redirectTo: 2025,
      permanent: true,
    });
    expect(checkYear("002026", now)).toEqual({
      redirectTo: 2026,
      permanent: true,
    });
    expect(checkYear("02008", now)).toEqual({
      redirectTo: 2008,
      permanent: true,
    });
  });
  it("uses the UTC year at the turn of the year", () => {
    expect(checkYear("2027", new Date("2026-12-31T23:59:59Z"))).toEqual({
      redirectTo: 2026,
    });
    expect(checkYear("2027", new Date("2027-01-01T00:00:00Z"))).toEqual({
      year: 2027,
    });
  });
});

describe("resolveYear", () => {
  it("accepts the creation year up to the current year", () => {
    expect(resolveYear("2015", { createdAt, now })).toEqual({ year: 2015 });
    expect(resolveYear("2026", { createdAt, now })).toEqual({ year: 2026 });
  });
  it("redirects years before the creation to the creation year", () => {
    expect(resolveYear("2010", { createdAt, now })).toEqual({
      redirectTo: 2015,
    });
    expect(resolveYear("1999", { createdAt, now })).toEqual({
      redirectTo: 2015,
    });
  });
  it("redirects the future and garbage to the current year", () => {
    expect(resolveYear("3000", { createdAt, now })).toEqual({
      redirectTo: 2026,
    });
    expect(resolveYear("nope", { createdAt, now })).toEqual({
      redirectTo: 2026,
    });
  });
  it("never goes below 2008", () => {
    expect(
      resolveYear("2007", { createdAt: "2005-01-01T00:00:00Z", now }),
    ).toEqual({ redirectTo: 2008 });
  });
  it("permanently redirects zero-padded valid years to canonical form", () => {
    expect(resolveYear("02025", { createdAt, now })).toEqual({
      redirectTo: 2025,
      permanent: true,
    });
    expect(resolveYear("02010", { createdAt, now })).toEqual({
      redirectTo: 2015,
    });
  });
});

describe("yearsBetween", () => {
  it("builds years against an explicit current year without reading the clock", () => {
    expect(yearsBetween(2024, 2026)).toEqual([2026, 2025, 2024]);
    expect(yearsBetween(1999, 2026).at(-1)).toBe(2008);
    expect(yearsBetween(2031, 2026)).toEqual([2026]);
  });
});

describe("yearsFrom", () => {
  it("lists the years from the first one to now, newest first", () => {
    expect(yearsFrom(2024, now)).toEqual([2026, 2025, 2024]);
    expect(yearsFrom(2026, now)).toEqual([2026]);
  });
  it("stays within 2008 and the current year", () => {
    expect(yearsFrom(1999, now).at(-1)).toBe(2008);
    expect(yearsFrom(2031, now)).toEqual([2026]);
  });
});

describe("vsYear", () => {
  it("is the current year from February on", () => {
    expect(vsYear(new Date("2026-02-01T00:00:00Z"))).toBe(2026);
    expect(vsYear(new Date("2026-12-31T23:59:59Z"))).toBe(2026);
  });
  it("is the year that just ended during January", () => {
    expect(vsYear(new Date("2027-01-01T00:00:00Z"))).toBe(2026);
    expect(vsYear(new Date("2027-01-31T23:59:59Z"))).toBe(2026);
  });
});

describe("selectedYear", () => {
  it("is the default year until the visitor picks one", () => {
    expect(selectedYear([2027, 2026, 2025], null, 2026)).toBe(2026);
    expect(selectedYear([2026, 2025], null, 2026)).toBe(2026);
  });
  it("is the picked year when the list has it", () => {
    expect(selectedYear([2027, 2026, 2025], 2027, 2026)).toBe(2027);
    expect(selectedYear([2027, 2026, 2025], 2025, 2026)).toBe(2025);
  });
  it("goes back to the default when the list lacks the picked year", () => {
    expect(selectedYear([2027, 2026], 2020, 2026)).toBe(2026);
  });
  it("is the newest year for an account created after the default year", () => {
    expect(selectedYear([2027], null, 2026)).toBe(2027);
    expect(selectedYear([2027], 2025, 2026)).toBe(2027);
  });
});
