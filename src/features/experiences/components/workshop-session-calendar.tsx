"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PartnerWorkshopSessionView } from "../server/catalogue";

const dateKey = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  dateStyle: "short",
});
const dayLabel = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  dateStyle: "full",
});
const monthLabel = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const sessionTime = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

export function WorkshopSessionCalendar({
  sessions,
  selected,
  disabled,
  onSelect,
}: {
  sessions: PartnerWorkshopSessionView[];
  selected: PartnerWorkshopSessionView;
  disabled: boolean;
  onSelect: (sessionId: string) => void;
}) {
  const selectedDay = dateKey.format(new Date(selected.starts_at));
  const selectedMonth = selectedDay.slice(0, 7);
  const selectedId = selected.session_id;
  const [view, setView] = useState({ selectedId, offset: 0 });
  const offset = view.selectedId === selectedId ? view.offset : 0;
  const month = new Date(`${selectedMonth}-01T00:00:00Z`);
  month.setUTCMonth(month.getUTCMonth() + offset);
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const monthKey = month.toISOString().slice(0, 7);
  const leadingDays = (month.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const sessionsByDay = Map.groupBy(sessions, (session) =>
    dateKey.format(new Date(session.starts_at)),
  );

  function selectSession(sessionId: string) {
    setView({ selectedId: sessionId, offset: 0 });
    onSelect(sessionId);
  }

  return (
    <section aria-label="Kalender sesi workshop" className="grid min-w-0 gap-4">
      <h2 className="font-semibold text-foreground">
        Jadwal check-in workshop
      </h2>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="rounded-xl border border-border p-2 sm:p-3">
          <div className="mb-2 flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              className="ui-focus grid size-9 place-items-center rounded-md hover:bg-surface-warm"
              onClick={() => setView({ selectedId, offset: offset - 1 })}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <p className="text-sm font-semibold" aria-live="polite">
              {monthLabel.format(month)}
            </p>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              className="ui-focus grid size-9 place-items-center rounded-md hover:bg-surface-warm"
              onClick={() => setView({ selectedId, offset: offset + 1 })}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => (
              <span key={day} className="py-1 text-xs text-muted-foreground">
                {day}
              </span>
            ))}
            {Array.from({ length: leadingDays }, (_, index) => (
              <span key={`empty-${index}`} aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1;
              const key = `${monthKey}-${String(day).padStart(2, "0")}`;
              const daySessions = sessionsByDay.get(key);
              return daySessions ? (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  aria-label={`${dayLabel.format(new Date(Date.UTC(year, monthIndex, day)))}, ${daySessions.length} sesi`}
                  aria-pressed={key === selectedDay}
                  onClick={() =>
                    selectSession(
                      key === selectedDay
                        ? selected.session_id
                        : daySessions[0].session_id,
                    )
                  }
                  className="ui-focus grid min-h-9 place-items-center rounded-md bg-surface-warm font-semibold text-primary hover:underline aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-60"
                >
                  {day}
                </button>
              ) : (
                <span
                  key={key}
                  className="grid min-h-9 place-items-center text-muted-foreground"
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-border p-4">
          <p className="mb-2 text-sm font-semibold">
            {dayLabel.format(new Date(`${selectedDay}T00:00:00Z`))}
          </p>
          <div
            className="grid gap-2"
            role="group"
            aria-label="Sesi pada tanggal terpilih"
          >
            {sessionsByDay.get(selectedDay)?.map((session) => (
              <button
                key={session.session_id}
                type="button"
                disabled={disabled}
                aria-pressed={session.session_id === selected.session_id}
                onClick={() => selectSession(session.session_id)}
                className="ui-focus grid min-w-0 gap-1 rounded-lg border border-border px-3 py-2.5 text-left text-sm hover:bg-surface-warm aria-pressed:border-primary aria-pressed:bg-surface-warm disabled:opacity-60"
              >
                <span className="font-semibold">{session.workshop_title}</span>
                <span className="text-xs text-muted-foreground">
                  {sessionTime.format(new Date(session.starts_at))}–
                  {sessionTime.format(new Date(session.ends_at))} WIB ·{" "}
                  {session.checked_in_count}/{session.confirmed_count} hadir
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
