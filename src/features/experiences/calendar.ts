export const CALENDAR_WEEKDAYS = [
  "Sen",
  "Sel",
  "Rab",
  "Kam",
  "Jum",
  "Sab",
  "Min",
] as const;

export const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const INDONESIAN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export interface CalendarMonthRef {
  readonly year: number;
  readonly month: number;
}

export interface JakartaDateParts extends CalendarMonthRef {
  readonly day: number;
  readonly dateKey: string;
  readonly monthKey: string;
}

export interface CalendarDayCell {
  readonly key: string;
  readonly day: number | null;
  readonly dateKey: string | null;
}

export interface GroupedSessionEntry<T> {
  readonly session: T;
  readonly sessionNumber: number;
}

export interface CalendarMonthSummary extends CalendarMonthRef {
  readonly monthKey: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly totalSessions: number;
  readonly availableSessions: number;
  readonly firstDateKey: string;
}

const JAKARTA_DATE_PARTS_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const JAKARTA_TIME_PARTS_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const JAKARTA_FULL_DATE_FMT = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function readNumericPart(
  parts: readonly Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): number | null {
  const raw = parts.find((part) => part.type === type)?.value;
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toJakartaDateParts(iso: string): JakartaDateParts | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = JAKARTA_DATE_PARTS_FMT.formatToParts(date);
  const year = readNumericPart(parts, "year");
  const monthOneBased = readNumericPart(parts, "month");
  const day = readNumericPart(parts, "day");
  if (year === null || monthOneBased === null || day === null) return null;
  const month = monthOneBased - 1;
  if (month < 0 || month > 11) return null;
  const monthKey = `${year}-${pad2(monthOneBased)}`;
  const dateKey = `${monthKey}-${pad2(day)}`;
  return { year, month, day, dateKey, monthKey };
}

export function formatJakartaFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return JAKARTA_FULL_DATE_FMT.format(date);
}

function formatJakartaClock(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = JAKARTA_TIME_PARTS_FMT.formatToParts(date);
  const rawHour = parts.find((part) => part.type === "hour")?.value;
  const rawMinute = parts.find((part) => part.type === "minute")?.value;
  if (!rawHour || !rawMinute) return null;
  const hour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
  return `${hour}.${rawMinute.padStart(2, "0")}`;
}

export function formatJakartaTimeRange(
  startsAtIso: string,
  endsAtIso?: string | null,
): string {
  const startClock = formatJakartaClock(startsAtIso);
  if (!startClock) return startsAtIso;
  if (!endsAtIso) return `${startClock} WIB`;
  const endClock = formatJakartaClock(endsAtIso);
  if (!endClock || endClock === startClock) return `${startClock} WIB`;
  return `${startClock} – ${endClock} WIB`;
}

export function formatMonthYearLabel(year: number, month: number): string {
  const monthName = INDONESIAN_MONTHS[month] ?? "";
  return `${monthName} ${year}`;
}

export function formatShortMonthYearLabel(year: number, month: number): string {
  const monthName = INDONESIAN_MONTHS_SHORT[month] ?? "";
  return `${monthName} ${year}`;
}

export function stepCalendarMonth(
  year: number,
  month: number,
  delta: -1 | 1,
): CalendarMonthRef {
  const totalMonths = year * 12 + month + delta;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  return { year: nextYear, month: nextMonth };
}

export function buildCalendarMonthCells(
  year: number,
  month: number,
): CalendarDayCell[] {
  const firstDayUtc = new Date(Date.UTC(year, month, 1));
  const leadingBlanks = (firstDayUtc.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthKey = `${year}-${pad2(month + 1)}`;
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push({
      key: `blank-${monthKey}-${i}`,
      day: null,
      dateKey: null,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${monthKey}-${pad2(day)}`;
    cells.push({
      key: dateKey,
      day,
      dateKey,
    });
  }

  return cells;
}

export function groupSessionsByJakartaDate<
  T extends { id: string; starts_at: string; can_reserve: boolean },
>(
  sessions: readonly T[],
): {
  byDate: Map<string, GroupedSessionEntry<T>[]>;
  months: CalendarMonthSummary[];
} {
  const byDate = new Map<string, GroupedSessionEntry<T>[]>();
  const monthAcc = new Map<
    string,
    {
      year: number;
      month: number;
      totalSessions: number;
      availableSessions: number;
      firstDateKey: string;
    }
  >();

  sessions.forEach((session, index) => {
    const parts = toJakartaDateParts(session.starts_at);
    if (!parts) return;

    const entry: GroupedSessionEntry<T> = {
      session,
      sessionNumber: index + 1,
    };
    const existingList = byDate.get(parts.dateKey);
    if (existingList) {
      existingList.push(entry);
    } else {
      byDate.set(parts.dateKey, [entry]);
    }

    const existingMonth = monthAcc.get(parts.monthKey);
    if (existingMonth) {
      existingMonth.totalSessions += 1;
      if (session.can_reserve) existingMonth.availableSessions += 1;
      if (parts.dateKey < existingMonth.firstDateKey) {
        existingMonth.firstDateKey = parts.dateKey;
      }
    } else {
      monthAcc.set(parts.monthKey, {
        year: parts.year,
        month: parts.month,
        totalSessions: 1,
        availableSessions: session.can_reserve ? 1 : 0,
        firstDateKey: parts.dateKey,
      });
    }
  });

  const months: CalendarMonthSummary[] = Array.from(monthAcc.entries())
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
    .map(([monthKey, item]) => ({
      year: item.year,
      month: item.month,
      monthKey,
      label: formatMonthYearLabel(item.year, item.month),
      shortLabel: formatShortMonthYearLabel(item.year, item.month),
      totalSessions: item.totalSessions,
      availableSessions: item.availableSessions,
      firstDateKey: item.firstDateKey,
    }));

  return { byDate, months };
}
