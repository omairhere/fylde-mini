import { describe, expect, it } from "vitest";
import { nextDispatchDate } from "../src/lib/dispatch";

const XMAS = [
  "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28",
  "2026-12-31", "2027-01-01", "2027-01-02",
];

describe("nextDispatchDate (Part 2)", () => {
  it("same day when approved on a weekday morning (winter, GMT)", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"))).toBe("2027-01-11");
  });
  it("next day when approved in the afternoon", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:30:00Z"))).toBe("2027-01-12");
  });
  it("Friday afternoon goes out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-18");
  });
  it("weekend approvals go out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-16T09:00:00Z"))).toBe("2027-01-18");
  });
  it("skips closure dates", () => {
    expect(nextDispatchDate(new Date("2026-12-22T13:00:00Z"), XMAS)).toBe("2026-12-29");
  });
  // Add your own tests below (summer time, exactly 12:00, ...).
  it.each([
    ["1ms before midday goes same day", "2027-01-11T11:59:59.999Z", "2027-01-11"],
    ["exactly midday goes next day", "2027-01-11T12:00:00Z", "2027-01-12"],
    ["summer: 10:59 UTC is 11:59 in London", "2027-07-12T10:59:00Z", "2027-07-12"],
    ["summer: 11:00 UTC is 12:00 in London", "2027-07-12T11:00:00Z", "2027-07-13"],
    ["summer: 23:30 UTC is already the next London day", "2027-07-12T23:30:00Z", "2027-07-13"],
    ["Friday before the clocks go forward", "2027-03-26T12:00:00Z", "2027-03-29"],
    ["first Monday of BST", "2027-03-29T11:00:00Z", "2027-03-30"],
    ["first Monday back on GMT", "2027-11-01T11:00:00Z", "2027-11-01"],
  ])("%s", (_name, approvedAt, expected) => {
    expect(nextDispatchDate(new Date(approvedAt))).toBe(expected);
  });

  it("chains closures and a weekend across the new year", () => {
    expect(nextDispatchDate(new Date("2026-12-30T13:00:00Z"), XMAS)).toBe("2027-01-04");
  });

  it("does not dispatch on a closed day, even in the morning", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"), ["2027-01-11"])).toBe("2027-01-12");
  });
});
