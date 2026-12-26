"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  QrCode,
  Search,
  UsersRound,
} from "lucide-react";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { partnerRoutes } from "@/config/partner-navigation";
import {
  PartnerEmptyPanel,
  PartnerPagination,
  PartnerStatCard,
  PartnerStatusBadge,
} from "./partner-ui";

export interface PartnerParticipantRegenItem {
  readonly id: string;
  readonly applicant_name: string;
  readonly program_title: string;
  readonly status: string;
  readonly motivation: string | null;
  readonly approved_milestones: number;
  readonly total_milestones: number;
}

export interface PartnerParticipantSessionItem {
  readonly session_id: string;
  readonly workshop_title: string;
  readonly starts_at: string;
  readonly location_name: string | null;
  readonly capacity: number;
  readonly confirmed_count: number;
  readonly checked_in_count: number;
}

const sessionDateFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
const PAGE_SIZE = 10;

export function PartnerParticipantsWorkspace({
  applications,
  workshopSessions,
}: Readonly<{
  applications: readonly PartnerParticipantRegenItem[];
  workshopSessions: readonly PartnerParticipantSessionItem[];
}>) {
  const [tab, setTab] = useState<"all" | "regeneration" | "workshop">("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regenPage, setRegenPage] = useState(1);
  const [sessionPage, setSessionPage] = useState(1);

  const q = search.trim().toLowerCase();

  const filteredApps = applications.filter((app) => {
    if (statusFilter !== "all" && app.status !== statusFilter) return false;
    if (!q) return true;
    return (
      app.applicant_name.toLowerCase().includes(q) ||
      app.program_title.toLowerCase().includes(q)
    );
  });

  const filteredSessions = workshopSessions.filter((s) => {
    if (!q) return true;
    return (
      s.workshop_title.toLowerCase().includes(q) ||
      (s.location_name ?? "").toLowerCase().includes(q)
    );
  });

  const activeRegenCount = applications.filter((a) =>
    ["accepted", "in_progress", "completed"].includes(a.status),
  ).length;
  const totalConfirmedSeats = workshopSessions.reduce(
    (sum, s) => sum + s.confirmed_count,
    0,
  );
  const totalCheckedIn = workshopSessions.reduce(
    (sum, s) => sum + s.checked_in_count,
    0,
  );

  const regenTotalPages = Math.max(
    1,
    Math.ceil(filteredApps.length / PAGE_SIZE),
  );
  const safeRegenPage = Math.min(regenPage, regenTotalPages);
  const pagedApps = filteredApps.slice(
    (safeRegenPage - 1) * PAGE_SIZE,
    safeRegenPage * PAGE_SIZE,
  );

  const sessionTotalPages = Math.max(
    1,
    Math.ceil(filteredSessions.length / PAGE_SIZE),
  );
  const safeSessionPage = Math.min(sessionPage, sessionTotalPages);
  const pagedSessions = filteredSessions.slice(
    (safeSessionPage - 1) * PAGE_SIZE,
    safeSessionPage * PAGE_SIZE,
  );

  const statusLabels = new Map<string, string>(
    Object.entries(APPLICATION_STATUS_LABELS),
  );

  return (
    <div className="grid gap-5">
      {/* KPI Summary */}
      <section
        aria-label="Ringkasan peserta mitra"
        className="partner-kpi-grid"
      >
        <PartnerStatCard
          label="Pendaftar Regenerasi"
          value={String(applications.length)}
          hint="Seluruh status pendaftaran"
          icon={<UsersRound size={16} />}
          tone="slate"
        />
        <PartnerStatCard
          label="Peserta Regenerasi Aktif/Selesai"
          value={String(activeRegenCount)}
          hint="Telah diterima mentor"
          icon={<CheckCircle2 size={16} />}
          tone="emerald"
        />
        <PartnerStatCard
          label="Sesi Workshop"
          value={String(workshopSessions.length)}
          hint="Jadwal aktif & terdahulu"
          icon={<CalendarDays size={16} />}
          tone="terracotta"
        />
        <PartnerStatCard
          label="Kehadiran Workshop"
          value={`${totalCheckedIn} / ${totalConfirmedSeats}`}
          hint="Sudah check-in dari reservasi sah"
          icon={<QrCode size={16} />}
          tone="amber"
        />
      </section>

      {/* Toolbar */}
      <div className="partner-toolbar">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari peserta atau kegiatan"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setRegenPage(1);
                setSessionPage(1);
              }}
              placeholder="Cari nama peserta, program, atau lokasi..."
              className="partner-input pl-9"
            />
          </div>
          {tab !== "workshop" && (
            <select
              aria-label="Filter status pendaftar regenerasi"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setRegenPage(1);
              }}
              className="partner-select w-auto min-w-[160px]"
            >
              <option value="all">Semua Status</option>
              <option value="submitted">Diajukan</option>
              <option value="under_review">Sedang Ditinjau</option>
              <option value="accepted">Diterima</option>
              <option value="in_progress">Aktif Berjalan</option>
              <option value="completed">Selesai</option>
              <option value="rejected">Belum Diterima</option>
            </select>
          )}
        </div>

        <div
          className="partner-filter-pills"
          role="group"
          aria-label="Kategori peserta"
        >
          {(
            [
              ["all", "Semua"],
              ["regeneration", "Regenerasi"],
              ["workshop", "Workshop"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              aria-pressed={tab === val}
              onClick={() => setTab(val)}
              className="ui-focus partner-pill-tab"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: Program Regenerasi Participants */}
      {(tab === "all" || tab === "regeneration") && (
        <section
          aria-labelledby="peserta-regenerasi-heading"
          className="grid gap-3"
        >
          <div className="partner-section-header">
            <h2 id="peserta-regenerasi-heading">
              Peserta Program Regenerasi ({filteredApps.length})
            </h2>
            <Link
              href={partnerRoutes.regenerasi.href}
              className="ui-focus partner-inline-link"
            >
              Seleksi &amp; Tinjauan Lengkap
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {pagedApps.length === 0 ? (
            <PartnerEmptyPanel
              icon={<UsersRound size={20} />}
              title="Belum ada pendaftar Program Regenerasi"
              description={
                applications.length === 0
                  ? "Pendaftar yang masuk pada program regenerasi Anda akan tampil di sini."
                  : "Tidak ada data yang cocok dengan filter pencarian saat ini."
              }
            />
          ) : (
            <>
              <div className="partner-table-wrap hidden md:block">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th scope="col">Peserta</th>
                      <th scope="col">Program</th>
                      <th scope="col">Progres Milestone</th>
                      <th scope="col">Status</th>
                      <th scope="col">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedApps.map((app) => {
                      const pct =
                        app.total_milestones > 0
                          ? Math.round(
                              (app.approved_milestones / app.total_milestones) *
                                100,
                            )
                          : 0;
                      return (
                        <tr key={app.id}>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <span
                                className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-sage text-xs font-bold text-primary"
                                aria-hidden="true"
                              >
                                {app.applicant_name
                                  .trim()
                                  .charAt(0)
                                  .toUpperCase() || "P"}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-foreground">
                                  {app.applicant_name}
                                </p>
                                {app.motivation && (
                                  <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                                    {app.motivation}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="text-sm text-foreground">
                            {app.program_title}
                          </td>
                          <td className="min-w-36">
                            <div className="grid gap-1">
                              <span className="partner-mono text-xs text-muted-foreground">
                                {app.approved_milestones}/{app.total_milestones}{" "}
                                ({pct}%)
                              </span>
                              <div className="partner-progress-track">
                                <span
                                  className="partner-progress-fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td>
                            <PartnerStatusBadge
                              status={app.status}
                              labelOverride={
                                statusLabels.get(app.status) ?? app.status
                              }
                            />
                          </td>
                          <td>
                            <Link
                              href={partnerRoutes.evaluasi.href}
                              className="ui-focus partner-inline-link whitespace-nowrap"
                            >
                              Tinjau
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="grid gap-2.5 md:hidden" role="list">
                {pagedApps.map((app) => {
                  const pct =
                    app.total_milestones > 0
                      ? Math.round(
                          (app.approved_milestones / app.total_milestones) *
                            100,
                        )
                      : 0;
                  return (
                    <li
                      key={app.id}
                      className="partner-panel grid gap-2.5 p-4 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">
                            {app.applicant_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {app.program_title}
                          </p>
                        </div>
                        <PartnerStatusBadge
                          status={app.status}
                          labelOverride={
                            statusLabels.get(app.status) ?? app.status
                          }
                        />
                      </div>
                      <div className="grid gap-1">
                        <span className="partner-mono text-xs text-muted-foreground">
                          Milestone: {app.approved_milestones}/
                          {app.total_milestones} ({pct}%)
                        </span>
                        <div className="partner-progress-track">
                          <span
                            className="partner-progress-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      {app.motivation && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {app.motivation}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              <PartnerPagination
                page={safeRegenPage}
                totalPages={regenTotalPages}
                totalItems={filteredApps.length}
                onPageChange={setRegenPage}
              />
            </>
          )}
        </section>
      )}

      {/* Section 2: Workshop Sessions Attendance */}
      {(tab === "all" || tab === "workshop") && (
        <section
          aria-labelledby="peserta-workshop-heading"
          className="grid gap-3"
        >
          <div className="partner-section-header">
            <div>
              <h2 id="peserta-workshop-heading">
                Kehadiran &amp; Sesi Workshop ({filteredSessions.length} Sesi)
              </h2>
              <p className="text-xs text-muted-foreground">
                Status pembayaran diperbarui otomatis setelah verifikasi dan
                bersifat baca-saja bagi mitra.
              </p>
            </div>
            <Link
              href={partnerRoutes.workshop.href}
              className="ui-focus partner-inline-link"
            >
              Buka Pemindai QR Check-in
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {pagedSessions.length === 0 ? (
            <PartnerEmptyPanel
              icon={<CalendarDays size={20} />}
              title="Belum ada sesi workshop tercatat"
              description="Tambahkan sesi pada halaman Workshop untuk mulai menerima reservasi peserta."
            />
          ) : (
            <>
              <div className="partner-table-wrap hidden md:block">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th scope="col">Workshop</th>
                      <th scope="col">Jadwal &amp; Lokasi</th>
                      <th scope="col">Terkonfirmasi</th>
                      <th scope="col">Check-in</th>
                      <th scope="col">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedSessions.map((s) => {
                      const fillPct =
                        s.capacity > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (s.confirmed_count / s.capacity) * 100,
                              ),
                            )
                          : 0;
                      return (
                        <tr key={s.session_id}>
                          <td className="font-semibold text-foreground">
                            {s.workshop_title}
                          </td>
                          <td className="text-xs text-muted-foreground">
                            <span className="block font-medium text-foreground">
                              {sessionDateFmt.format(new Date(s.starts_at))} WIB
                            </span>
                            <span>{s.location_name ?? "Lokasi sesi"}</span>
                          </td>
                          <td className="min-w-36">
                            <div className="grid gap-1">
                              <span className="partner-mono text-xs text-foreground">
                                {s.confirmed_count}/{s.capacity} kursi
                              </span>
                              <div className="partner-progress-track">
                                <span
                                  className="partner-progress-fill"
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="partner-badge partner-badge-success">
                              {s.checked_in_count} hadir
                            </span>
                          </td>
                          <td>
                            <Link
                              href={partnerRoutes.workshop.href}
                              className="ui-focus partner-inline-link whitespace-nowrap"
                            >
                              Check-in
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="grid gap-2.5 md:hidden" role="list">
                {pagedSessions.map((s) => (
                  <li
                    key={s.session_id}
                    className="partner-panel grid gap-2 p-4 text-sm"
                  >
                    <p className="font-semibold text-foreground">
                      {s.workshop_title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {sessionDateFmt.format(new Date(s.starts_at))} WIB ·{" "}
                      {s.location_name ?? "Lokasi sesi"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="partner-badge partner-badge-info">
                        Terkonfirmasi: {s.confirmed_count}/{s.capacity}
                      </span>
                      <span className="partner-badge partner-badge-success">
                        Hadir: {s.checked_in_count}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <PartnerPagination
                page={safeSessionPage}
                totalPages={sessionTotalPages}
                totalItems={filteredSessions.length}
                onPageChange={setSessionPage}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
