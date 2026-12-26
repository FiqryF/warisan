import { describe, expect, it } from "vitest";
import {
  buildCalendarMonthCells,
  formatJakartaFullDate,
  formatJakartaTimeRange,
  groupSessionsByJakartaDate,
  stepCalendarMonth,
  toJakartaDateParts,
} from "@/features/experiences/calendar";

describe("workshop calendar helpers (Asia/Jakarta)", () => {
  it("converts UTC timestamps across midnight into the correct WIB date", () => {
    const parts = toJakartaDateParts("2027-01-22T18:30:00.000Z");
    expect(parts).toEqual({
      year: 2027,
      month: 0,
      day: 23,
      dateKey: "2027-01-23",
      monthKey: "2027-01",
    });
    expect(formatJakartaFullDate("2027-01-22T02:00:00.000Z")).toBe(
      "Jumat, 22 Januari 2027",
    );
    expect(
      formatJakartaTimeRange(
        "2027-01-22T02:00:00.000Z",
        "2027-01-22T04:00:00.000Z",
      ),
    ).toBe("09.00 – 11.00 WIB");
    expect(formatJakartaTimeRange("2027-01-22T02:00:00.000Z")).toBe(
      "09.00 WIB",
    );
    expect(toJakartaDateParts("not-a-date")).toBeNull();
  });

  it("builds Monday-first calendar cells accurately including leap years", () => {
    // 1 January 2027 is Friday -> 4 leading blanks (Sen, Sel, Rab, Kam)
    const jan2027 = buildCalendarMonthCells(2027, 0);
    const janBlanks = jan2027.filter((cell) => cell.day === null);
    const janDays = jan2027.filter((cell) => cell.day !== null);
    expect(janBlanks).toHaveLength(4);
    expect(janDays).toHaveLength(31);
    expect(janDays[0]?.dateKey).toBe("2027-01-01");
    expect(janDays[30]?.dateKey).toBe("2027-01-31");

    // February 2028 is a leap year (29 days) starting Tuesday (1 blank)
    const feb2028 = buildCalendarMonthCells(2028, 1);
    expect(feb2028.filter((cell) => cell.day === null)).toHaveLength(1);
    expect(feb2028.filter((cell) => cell.day !== null)).toHaveLength(29);
  });

  it("steps calendar months cleanly across year boundaries", () => {
    expect(stepCalendarMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(stepCalendarMonth(2027, 0, -1)).toEqual({ year: 2026, month: 11 });
    expect(stepCalendarMonth(2027, 0, 1)).toEqual({ year: 2027, month: 1 });
  });

  it("groups multi-month and same-day sessions while preserving session numbers", () => {
    const sessions = [
      {
        id: "s1",
        starts_at: "2027-01-22T02:00:00.000Z",
        can_reserve: true,
      },
      {
        id: "s2",
        starts_at: "2027-01-22T06:00:00.000Z",
        can_reserve: false,
      },
      {
        id: "s3",
        starts_at: "2027-02-05T02:00:00.000Z",
        can_reserve: true,
      },
    ];

    const grouped = groupSessionsByJakartaDate(sessions);
    expect(
      grouped.byDate.get("2027-01-22")?.map((e) => e.sessionNumber),
    ).toEqual([1, 2]);
    expect(
      grouped.byDate.get("2027-02-05")?.map((e) => e.sessionNumber),
    ).toEqual([3]);
    expect(grouped.months).toEqual([
      {
        year: 2027,
        month: 0,
        monthKey: "2027-01",
        label: "Januari 2027",
        shortLabel: "Jan 2027",
        totalSessions: 2,
        availableSessions: 1,
        firstDateKey: "2027-01-22",
      },
      {
        year: 2027,
        month: 1,
        monthKey: "2027-02",
        label: "Februari 2027",
        shortLabel: "Feb 2027",
        totalSessions: 1,
        availableSessions: 1,
        firstDateKey: "2027-02-05",
      },
    ]);
  });
});
