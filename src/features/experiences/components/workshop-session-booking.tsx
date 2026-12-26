"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  CALENDAR_WEEKDAYS,
  buildCalendarMonthCells,
  formatJakartaFullDate,
  formatJakartaTimeRange,
  formatMonthYearLabel,
  groupSessionsByJakartaDate,
  stepCalendarMonth,
  toJakartaDateParts,
  type CalendarMonthRef,
  type GroupedSessionEntry,
} from "@/features/experiences/calendar";
import { formatRupiah } from "@/features/experiences/engine";
import type { WorkshopSessionSummary } from "@/features/experiences/schemas";

interface WorkshopSessionBookingProps {
  readonly workshopTitle: string;
  readonly isFree: boolean;
  readonly sessions: WorkshopSessionSummary[];
  readonly existingBookingBySession: Record<string, string>;
}

function buildClientRetryKey(sessionId: string): string {
  const shortSession = sessionId.replaceAll("-", "").slice(0, 12);
  const stamp = Date.now().toString(36);
  const rand = globalThis.crypto.randomUUID().replaceAll("-", "").slice(0, 8);
  return `ui-${shortSession}-${stamp}-${rand}`;
}

function describeSeatAvailability(session: WorkshopSessionSummary): string {
  if (session.is_expired) return "Jadwal sudah lewat";
  if (session.is_full) return "Kuota penuh";
  return `${session.remaining_seats} dari ${session.capacity} kursi tersisa`;
}

function describeReserveButtonLabel(
  submitting: boolean,
  isFree: boolean,
): string {
  if (submitting) return "Memproses Reservasi...";
  if (isFree) return "Konfirmasi Reservasi Gratis";
  return "Lanjut ke Checkout";
}

function formatLocationLabel(session: WorkshopSessionSummary): string {
  if (session.location_name && session.location_name.trim().length > 0) {
    return session.location_name;
  }
  const region = [session.city, session.province]
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .join(", ");
  return region || "Lokasi diinformasikan setelah konfirmasi";
}

function resolveInitialMonth(
  sessions: readonly WorkshopSessionSummary[],
  initialSessionId: string,
): CalendarMonthRef {
  const target =
    sessions.find((session) => session.id === initialSessionId) ?? sessions[0];
  if (target) {
    const parts = toJakartaDateParts(target.starts_at);
    if (parts) return { year: parts.year, month: parts.month };
  }
  return { year: 2027, month: 0 };
}

function buildDayAriaLabel(
  entries: readonly GroupedSessionEntry<WorkshopSessionSummary>[],
  hasBooked: boolean,
): string {
  const first = entries[0]?.session;
  const fullDate = first ? formatJakartaFullDate(first.starts_at) : "";
  const availableCount = entries.filter(
    (entry) => entry.session.can_reserve,
  ).length;
  const parts: string[] = [fullDate];
  if (entries.length === 1) {
    if (availableCount === 1) {
      parts.push("1 sesi tersedia");
    } else if (first?.is_expired) {
      parts.push("jadwal sudah lewat");
    } else {
      parts.push("kuota penuh");
    }
  } else if (availableCount > 0) {
    parts.push(`${availableCount} dari ${entries.length} sesi tersedia`);
  } else {
    parts.push(`${entries.length} sesi penuh atau lewat`);
  }
  if (hasBooked) {
    parts.push("sudah dipesan");
  }
  return parts.join(" — ");
}

function pickPreferredEntry(
  entries: readonly GroupedSessionEntry<WorkshopSessionSummary>[],
): GroupedSessionEntry<WorkshopSessionSummary> | undefined {
  return entries.find((entry) => entry.session.can_reserve) ?? entries[0];
}

export function WorkshopSessionBooking({
  workshopTitle,
  isFree,
  sessions,
  existingBookingBySession,
}: WorkshopSessionBookingProps) {
  const router = useRouter();
  const initialSessionId =
    sessions.find((s) => s.can_reserve)?.id ?? sessions[0]?.id ?? "";

  const [selectedSessionId, setSelectedSessionId] = useState(initialSessionId);
  const [visibleMonth, setVisibleMonth] = useState<CalendarMonthRef>(() =>
    resolveInitialMonth(sessions, initialSessionId),
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const grouped = useMemo(
    () => groupSessionsByJakartaDate(sessions),
    [sessions],
  );

  const monthCells = useMemo(
    () => buildCalendarMonthCells(visibleMonth.year, visibleMonth.month),
    [visibleMonth.year, visibleMonth.month],
  );

  const selectedEntry = useMemo(() => {
    const idx = sessions.findIndex((s) => s.id === selectedSessionId);
    if (idx < 0) return null;
    return { session: sessions[idx], sessionNumber: idx + 1 };
  }, [sessions, selectedSessionId]);

  const selectedSession = selectedEntry?.session ?? null;
  const selectedDateParts = selectedSession
    ? toJakartaDateParts(selectedSession.starts_at)
    : null;
  const selectedDateKey = selectedDateParts?.dateKey ?? null;
  const selectedDateEntries = selectedDateKey
    ? (grouped.byDate.get(selectedDateKey) ?? [])
    : [];

  const existingBookingId = selectedSession
    ? existingBookingBySession[selectedSession.id]
    : undefined;

  const hasAnyBookedSession = useMemo(
    () =>
      sessions.some((session) => Boolean(existingBookingBySession[session.id])),
    [sessions, existingBookingBySession],
  );

  const activeMonthKey = `${visibleMonth.year}-${String(visibleMonth.month + 1).padStart(2, "0")}`;
  const isViewingSelectedMonth =
    selectedDateParts !== null && selectedDateParts.monthKey === activeMonthKey;

  const seatPercent =
    selectedSession && selectedSession.capacity > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (selectedSession.remaining_seats / selectedSession.capacity) *
                100,
            ),
          ),
        )
      : 0;
  const isLowSeats =
    selectedSession !== null &&
    (!selectedSession.can_reserve || selectedSession.remaining_seats <= 3);

  function handleJumpToMonth(monthRef: {
    year: number;
    month: number;
    monthKey: string;
  }) {
    setVisibleMonth({ year: monthRef.year, month: monthRef.month });
    if (selectedDateParts?.monthKey === monthRef.monthKey) return;

    const monthSessions = sessions
      .map((session, index) => ({
        session,
        sessionNumber: index + 1,
        parts: toJakartaDateParts(session.starts_at),
      }))
      .filter((item) => item.parts?.monthKey === monthRef.monthKey);

    const preferred =
      monthSessions.find((item) => item.session.can_reserve) ??
      monthSessions[0];
    if (preferred) {
      setSelectedSessionId(preferred.session.id);
      setErrorMsg(null);
    }
  }

  function handleSelectDate(
    entries: readonly GroupedSessionEntry<WorkshopSessionSummary>[],
  ) {
    const preferred = pickPreferredEntry(entries);
    if (!preferred) return;
    setSelectedSessionId(preferred.session.id);
    setErrorMsg(null);
  }

  async function handleReserve() {
    if (!selectedSession || !selectedSession.can_reserve || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: selectedSession.id,
          quantity: 1,
          idempotency_key: buildClientRetryKey(selectedSession.id),
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: { booking?: { id: string } };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.booking?.id) {
        setErrorMsg(
          json?.error?.message ??
            "Reservasi tidak dapat diproses saat ini. Silakan coba lagi.",
        );
        return;
      }

      router.push(`/workshop/reservasi/${json.data.booking.id}`);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat membuat reservasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="grid gap-4 bg-surface-sage p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-primary">
          Pilih Jadwal Sesi
        </h2>
        <Badge className="bg-primary text-primary-foreground">
          1 Peserta / Reservasi
        </Badge>
      </div>

      {!isFree && (
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
          <Clock
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Selesaikan pembayaran dalam 15 menit setelah reservasi untuk
            mempertahankan tempat Anda.
          </span>
        </p>
      )}

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <CalendarDays
            className="size-6 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm text-muted-foreground">
            Belum ada jadwal sesi aktif untuk workshop ini.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
          {/* Left column: Interactive Monthly Calendar */}
          <section
            aria-label={`Kalender jadwal ${workshopTitle}`}
            className="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-3 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="font-display text-lg font-semibold text-primary sm:text-xl"
                aria-live="polite"
              >
                {formatMonthYearLabel(visibleMonth.year, visibleMonth.month)}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={() =>
                    setVisibleMonth((prev) =>
                      stepCalendarMonth(prev.year, prev.month, -1),
                    )
                  }
                  className="ui-focus inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-primary transition-colors hover:border-primary hover:bg-secondary"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Bulan berikutnya"
                  onClick={() =>
                    setVisibleMonth((prev) =>
                      stepCalendarMonth(prev.year, prev.month, 1),
                    )
                  }
                  className="ui-focus inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-primary transition-colors hover:border-primary hover:bg-secondary"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {grouped.months.length > 1 && (
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Lompat ke bulan dengan jadwal"
              >
                {grouped.months.map((monthItem) => {
                  const isActiveMonth = monthItem.monthKey === activeMonthKey;
                  return (
                    <button
                      key={monthItem.monthKey}
                      type="button"
                      aria-pressed={isActiveMonth}
                      onClick={() => handleJumpToMonth(monthItem)}
                      className={`ui-focus inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                        isActiveMonth
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary/70 text-primary hover:border-primary"
                      }`}
                    >
                      <span>{monthItem.shortLabel}</span>
                      <span
                        className={`stitch-mono text-[11px] tabular-nums ${
                          isActiveMonth
                            ? "text-[#FAF8F3]/85"
                            : "text-muted-foreground"
                        }`}
                      >
                        · {monthItem.totalSessions} sesi
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              className="grid grid-cols-7 gap-1 text-center sm:gap-1.5"
              aria-hidden="true"
            >
              {CALENDAR_WEEKDAYS.map((dayName) => (
                <span
                  key={dayName}
                  className="stitch-mono py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {dayName}
                </span>
              ))}
            </div>

            <div
              role="group"
              aria-label={`Kalender jadwal sesi ${workshopTitle}`}
              className="grid grid-cols-7 gap-1 sm:gap-1.5"
            >
              {monthCells.map((cell) => {
                if (!cell.dateKey || cell.day === null) {
                  return (
                    <div
                      key={cell.key}
                      aria-hidden="true"
                      className="min-h-10 sm:min-h-11"
                    />
                  );
                }

                const dayEntries = grouped.byDate.get(cell.dateKey);
                if (!dayEntries || dayEntries.length === 0) {
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled
                      className="flex min-h-10 w-full flex-col items-center justify-center rounded-lg text-xs font-normal text-[#756F65]/65 tabular-nums sm:min-h-11 sm:text-sm"
                    >
                      {cell.day}
                    </button>
                  );
                }

                const isSelectedDate = cell.dateKey === selectedDateKey;
                const hasAvailable = dayEntries.some(
                  (entry) => entry.session.can_reserve,
                );
                const hasBooked = dayEntries.some((entry) =>
                  Boolean(existingBookingBySession[entry.session.id]),
                );
                const dotCount = Math.min(2, dayEntries.length);

                let buttonTone =
                  "border-[#9EC0AC] bg-[#EDF4EF] text-[#1A3A2E] hover:border-primary hover:bg-[#DFECE4]";
                let dotTone = "bg-[#1A3A2E]";

                if (isSelectedDate) {
                  buttonTone =
                    "border-primary bg-primary text-[#FAF8F3] ring-2 ring-primary/20";
                  dotTone = hasBooked ? "bg-[#E6A96B]" : "bg-[#F4E1D6]";
                } else if (!hasAvailable) {
                  buttonTone =
                    "border-[#D9CFC2] bg-[#F4EFEA] text-[#575148] hover:border-[#8C3A1E]";
                  dotTone = "bg-[#B85032]";
                }

                return (
                  <button
                    key={cell.key}
                    type="button"
                    aria-pressed={isSelectedDate}
                    aria-label={buildDayAriaLabel(dayEntries, hasBooked)}
                    onClick={() => handleSelectDate(dayEntries)}
                    className={`ui-focus relative flex min-h-10 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors sm:min-h-11 sm:text-sm ${buttonTone}`}
                  >
                    {hasBooked && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-1 right-1 size-1.5 rounded-full ${
                          isSelectedDate ? "bg-[#E6A96B]" : "bg-[#B85032]"
                        }`}
                      />
                    )}
                    <span className="leading-none">{cell.day}</span>
                    <span
                      aria-hidden="true"
                      className="flex items-center gap-0.5"
                    >
                      {Array.from({ length: dotCount }).map((_, dotIndex) => (
                        <span
                          key={`${cell.key}-dot-${dotIndex}`}
                          className={`size-1 rounded-full ${dotTone}`}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-[#9EC0AC] bg-[#EDF4EF]"
                />
                Tersedia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-sm bg-primary"
                />
                Dipilih
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full bg-[#B85032]"
                />
                Penuh / Lewat
              </span>
              {hasAnyBookedSession && (
                <span className="inline-flex items-center gap-1.5 sm:ml-auto">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[#B85032]"
                  />
                  Sudah Dipesan
                </span>
              )}
            </div>
          </section>

          {/* Right column: Selected Session Detail & Action */}
          <div className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
            {selectedSession && selectedEntry ? (
              <div className="grid gap-4">
                <div className="grid gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Jadwal Terpilih
                    </span>
                    <Badge className="bg-secondary text-primary">
                      Sesi {selectedEntry.sessionNumber}
                    </Badge>
                    {existingBookingId && (
                      <Badge className="bg-primary text-primary-foreground">
                        Sudah Dipesan
                      </Badge>
                    )}
                  </div>
                  <p className="font-display text-lg font-bold text-primary sm:text-xl">
                    {formatJakartaFullDate(selectedSession.starts_at)}
                  </p>
                  {!isViewingSelectedMonth && selectedDateParts && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleMonth({
                          year: selectedDateParts.year,
                          month: selectedDateParts.month,
                        })
                      }
                      className="ui-focus w-fit cursor-pointer text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
                    >
                      Lihat tanggal ini di kalender
                    </button>
                  )}
                </div>

                {selectedDateEntries.length > 1 && (
                  <div className="grid gap-2">
                    <span className="stitch-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Pilih Jam Sesi ({selectedDateEntries.length} tersedia)
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Pilih jam sesi"
                      className="grid gap-2 sm:grid-cols-2"
                    >
                      {selectedDateEntries.map((entry) => {
                        const isActiveSlot =
                          entry.session.id === selectedSession.id;
                        const slotBooked = Boolean(
                          existingBookingBySession[entry.session.id],
                        );
                        return (
                          <button
                            key={entry.session.id}
                            type="button"
                            role="radio"
                            aria-checked={isActiveSlot}
                            onClick={() => {
                              setSelectedSessionId(entry.session.id);
                              setErrorMsg(null);
                            }}
                            className={`ui-focus grid cursor-pointer gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                              isActiveSlot
                                ? "border-primary bg-primary text-[#FAF8F3]"
                                : "border-border bg-background text-foreground hover:border-primary"
                            }`}
                          >
                            <span className="text-xs font-semibold tabular-nums">
                              {formatJakartaTimeRange(
                                entry.session.starts_at,
                                entry.session.ends_at,
                              )}
                            </span>
                            <span
                              className={`text-[11px] ${
                                isActiveSlot
                                  ? "text-[#FAF8F3]/85"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {slotBooked
                                ? "Sudah Dipesan"
                                : `${entry.session.remaining_seats} kursi tersisa`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <dl className="grid gap-3 rounded-lg border border-border bg-background/70 p-3.5 text-sm">
                  <div className="grid gap-1">
                    <dt className="stitch-mono flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <Clock
                        className="size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>Waktu</span>
                    </dt>
                    <dd className="pl-5 font-medium text-foreground tabular-nums">
                      {formatJakartaTimeRange(
                        selectedSession.starts_at,
                        selectedSession.ends_at,
                      )}
                    </dd>
                  </div>

                  <div className="grid gap-1">
                    <dt className="stitch-mono flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <MapPin
                        className="size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>Lokasi</span>
                    </dt>
                    <dd className="pl-5 text-foreground">
                      {formatLocationLabel(selectedSession)}
                    </dd>
                  </div>

                  <div className="grid gap-1.5">
                    <dt className="stitch-mono flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <Users
                        className="size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>Kuota Kursi</span>
                    </dt>
                    <dd className="grid gap-1.5 pl-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-foreground tabular-nums">
                        <span>{describeSeatAvailability(selectedSession)}</span>
                        <span className="stitch-mono text-[11px] text-muted-foreground">
                          {formatRupiah(selectedSession.price)}
                        </span>
                      </div>
                      <div
                        className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full rounded-full transition-all ${
                            isLowSeats ? "bg-[#B85032]" : "bg-primary"
                          }`}
                          style={{ width: `${seatPercent}%` }}
                        />
                      </div>
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pilih tanggal yang tersedia pada kalender untuk melihat detail
                sesi.
              </p>
            )}

            <div className="grid gap-3 border-t border-border pt-4">
              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {errorMsg}
                </p>
              )}

              <div className="flex items-baseline justify-between gap-2">
                <span className="stitch-mono text-xs text-muted-foreground">
                  Total untuk 1 peserta
                </span>
                <span className="font-display text-2xl font-extrabold text-primary tabular-nums">
                  {formatRupiah(selectedSession?.price ?? 0)}
                </span>
              </div>

              {existingBookingId ? (
                <Link
                  href={`/workshop/reservasi/${existingBookingId}`}
                  className="ui-focus inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  Buka Reservasi Aktif Saya
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={!selectedSession?.can_reserve || submitting}
                  onClick={handleReserve}
                  className="ui-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {describeReserveButtonLabel(submitting, isFree)}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
