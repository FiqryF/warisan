export type PartnerStatisticsPeriod = "all" | "30d" | "90d";

export interface PartnerActivityTrendPoint {
  readonly label: string;
  readonly applications: number;
  readonly bookings: number;
  readonly milestones: number;
  readonly validations: number;
  readonly total: number;
}

export interface BuildPartnerActivityTrendParams {
  readonly period: PartnerStatisticsPeriod;
  readonly nowMs?: number;
  readonly applicationDates: readonly (string | null | undefined)[];
  readonly bookingDates: readonly (string | null | undefined)[];
  readonly milestoneDates: readonly (string | null | undefined)[];
  readonly validationDates: readonly (string | null | undefined)[];
}

const SHORT_DAY_FMT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

const SHORT_MONTH_FMT = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "2-digit",
  timeZone: "Asia/Jakarta",
});

const WIB_YEAR_FMT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const WIB_MONTH_FMT = new Intl.DateTimeFormat("en-US", {
  month: "numeric",
  timeZone: "Asia/Jakarta",
});

export function buildPartnerActivityTrend({
  period,
  nowMs = Date.now(),
  applicationDates,
  bookingDates,
  milestoneDates,
  validationDates,
}: BuildPartnerActivityTrendParams): PartnerActivityTrendPoint[] {
  const trendBuckets: {
    label: string;
    startMs: number;
    endMs: number;
    applications: number;
    bookings: number;
    milestones: number;
    validations: number;
    total: number;
  }[] = [];

  if (period === "30d" || period === "90d") {
    const daysPerBucket = period === "30d" ? 5 : 15;
    const spanMs = daysPerBucket * 86_400_000;
    const endAnchor = nowMs + 1;
    for (let i = 5; i >= 0; i -= 1) {
      const endMs = endAnchor - i * spanMs;
      const startMs = endMs - spanMs;
      trendBuckets.push({
        label: SHORT_DAY_FMT.format(new Date(endMs - 1)),
        startMs,
        endMs,
        applications: 0,
        bookings: 0,
        milestones: 0,
        validations: 0,
        total: 0,
      });
    }
  } else {
    const nowDate = new Date(nowMs);
    const wibYear = Number(WIB_YEAR_FMT.format(nowDate));
    const wibMonth = Number(WIB_MONTH_FMT.format(nowDate));
    for (let i = 5; i >= 0; i -= 1) {
      const mStart = new Date(Date.UTC(wibYear, wibMonth - 1 - i, 1, -7, 0, 0));
      const mEnd = new Date(Date.UTC(wibYear, wibMonth - i, 1, -7, 0, 0));
      trendBuckets.push({
        label: SHORT_MONTH_FMT.format(new Date(mStart.getTime() + 86_400_000)),
        startMs: mStart.getTime(),
        endMs: mEnd.getTime(),
        applications: 0,
        bookings: 0,
        milestones: 0,
        validations: 0,
        total: 0,
      });
    }
  }

  function addDates(
    dates: readonly (string | null | undefined)[],
    field: "applications" | "bookings" | "milestones" | "validations",
  ) {
    for (const isoValue of dates) {
      if (!isoValue) continue;
      const ts = Date.parse(isoValue);
      if (Number.isNaN(ts)) continue;
      const bucket = trendBuckets.find((b) => ts >= b.startMs && ts < b.endMs);
      if (bucket) {
        bucket[field] += 1;
        bucket.total += 1;
      }
    }
  }

  addDates(applicationDates, "applications");
  addDates(bookingDates, "bookings");
  addDates(milestoneDates, "milestones");
  addDates(validationDates, "validations");

  return trendBuckets.map(
    ({ label, applications, bookings, milestones, validations, total }) => ({
      label,
      applications,
      bookings,
      milestones,
      validations,
      total,
    }),
  );
}
