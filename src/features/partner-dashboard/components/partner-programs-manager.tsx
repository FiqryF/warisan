"use client";

import { useState, type SubmitEvent } from "react";
import {
  Calendar,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Search,
  Send,
  Users,
} from "lucide-react";
import { formatRupiah } from "@/features/experiences/engine";
import {
  PartnerConfirmDialog,
  PartnerEmptyPanel,
  PartnerFeedbackBanner,
  PartnerStatusBadge,
} from "./partner-ui";

interface CultureOption {
  readonly id: string;
  readonly name: string;
}

interface ManagedSessionItem {
  readonly id: string;
  readonly starts_at: string;
  readonly ends_at: string;
  readonly capacity: number;
  readonly occupied_seats: number;
  readonly price: number;
  readonly location_name: string | null;
}

interface ManagedProgramItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly capacity: number | null;
  readonly status: string;
  readonly status_label: string;
  readonly culture_name: string;
  readonly milestones: readonly {
    readonly id: string;
    readonly title: string;
    readonly sort_order: number;
  }[];
  readonly sessions: readonly ManagedSessionItem[];
}

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const sessionDateFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function PartnerProgramsManager({
  mode,
  initialItems,
  cultures,
  defaultCreateOpen = false,
}: Readonly<{
  mode: "regeneration" | "experience";
  initialItems: readonly ManagedProgramItem[];
  cultures: readonly CultureOption[];
  defaultCreateOpen?: boolean;
}>) {
  const isWorkshop = mode === "experience";
  const [items, setItems] = useState<ManagedProgramItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(defaultCreateOpen);
  const [activeSubFormId, setActiveSubFormId] = useState<string | null>(null);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // Create program form
  const [title, setTitle] = useState("");
  const [cultureId, setCultureId] = useState(cultures[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [region, setRegion] = useState("");
  const [capacity, setCapacity] = useState("20");
  const [price, setPrice] = useState("0");
  const [durationWeeks, setDurationWeeks] = useState("6");

  // Edit program form
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editCapacity, setEditCapacity] = useState("20");

  // Sub-form: milestone
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msOrder, setMsOrder] = useState("1");

  // Sub-form: session (add & edit)
  const [sessStart, setSessStart] = useState("");
  const [sessEnd, setSessEnd] = useState("");
  const [sessCap, setSessCap] = useState("15");
  const [sessPrice, setSessPrice] = useState("0");
  const [sessLocation, setSessLocation] = useState("");
  const [sessProvince, setSessProvince] = useState("");

  const [editSessStart, setEditSessStart] = useState("");
  const [editSessEnd, setEditSessEnd] = useState("");
  const [editSessCap, setEditSessCap] = useState("15");
  const [editSessLocation, setEditSessLocation] = useState("");

  const [pendingAction, setPendingAction] = useState<{
    id: string;
    title: string;
    action: "submit_review" | "archive";
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.culture_name.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });

  async function refreshList() {
    const res = await fetch(`/api/v1/partner/programs?type=${mode}`, {
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { items: ManagedProgramItem[] };
    } | null;
    if (json?.success && json.data) {
      setItems(json.data.items);
    }
  }

  async function handleCreateProgram(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/partner/programs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          culture_id: cultureId,
          title,
          summary,
          region,
          capacity: Number(capacity),
          price: isWorkshop ? Number(price) : 0,
          duration_weeks: isWorkshop ? 1 : Number(durationWeeks),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Kegiatan gagal dibuat.");
        return;
      }
      await refreshList();
      setShowCreate(false);
      setTitle("");
      setSummary("");
      setRegion("");
      setNotice(
        isWorkshop
          ? "Draf Workshop berhasil disimpan. Tambahkan jadwal sesi lalu ajukan untuk peninjauan."
          : "Draf Program Regenerasi berhasil disimpan. Susun milestone pembelajaran lalu ajukan untuk peninjauan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan kegiatan.");
    } finally {
      setBusy(false);
    }
  }

  function startEditProgram(prog: ManagedProgramItem) {
    setEditingProgramId(prog.id);
    setActiveSubFormId(null);
    setEditTitle(prog.title);
    setEditSummary(prog.summary);
    setEditCapacity(String(prog.capacity ?? 20));
  }

  async function handleUpdateProgram(
    e: SubmitEvent<HTMLFormElement>,
    programId: string,
  ) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/partner/programs/${programId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          summary: editSummary,
          capacity: Number(editCapacity),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(
          json?.error?.message ?? "Perubahan kegiatan gagal disimpan.",
        );
        return;
      }
      await refreshList();
      setEditingProgramId(null);
      setNotice("Perubahan informasi kegiatan berhasil disimpan.");
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui kegiatan.");
    } finally {
      setBusy(false);
    }
  }

  async function handleProgramAction(
    id: string,
    action: "submit_review" | "archive",
  ) {
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/partner/programs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(
          json?.error?.message ?? "Status kegiatan gagal diperbarui.",
        );
        return;
      }
      await refreshList();
      setNotice(
        action === "submit_review"
          ? "Kegiatan berhasil diajukan untuk peninjauan Administrator."
          : "Kegiatan berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status kegiatan.");
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  async function handleAddMilestone(
    e: SubmitEvent<HTMLFormElement>,
    programId: string,
  ) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/partner/programs/${programId}/milestones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: msTitle,
            description: msDesc,
            sort_order: Number(msOrder),
          }),
        },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Milestone gagal ditambahkan.");
        return;
      }
      await refreshList();
      setActiveSubFormId(null);
      setMsTitle("");
      setMsDesc("");
      setNotice("Milestone baru berhasil ditambahkan ke kurikulum program.");
    } catch {
      setErrorMsg("Gangguan jaringan saat menambah milestone.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSession(
    e: SubmitEvent<HTMLFormElement>,
    programId: string,
  ) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/partner/programs/${programId}/sessions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            starts_at: new Date(sessStart).toISOString(),
            ends_at: new Date(sessEnd).toISOString(),
            capacity: Number(sessCap),
            price: Number(sessPrice),
            location_name: sessLocation,
            province: sessProvince,
          }),
        },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Sesi workshop gagal ditambahkan.");
        return;
      }
      await refreshList();
      setActiveSubFormId(null);
      setSessStart("");
      setSessEnd("");
      setSessLocation("");
      setSessProvince("");
      setNotice("Sesi workshop baru berhasil ditambahkan.");
    } catch {
      setErrorMsg("Gangguan jaringan saat menambah sesi workshop.");
    } finally {
      setBusy(false);
    }
  }

  function startEditSession(session: ManagedSessionItem) {
    setEditingSessionId(session.id);
    setEditSessStart(toDatetimeLocalValue(session.starts_at));
    setEditSessEnd(toDatetimeLocalValue(session.ends_at));
    setEditSessCap(String(session.capacity));
    setEditSessLocation(session.location_name ?? "");
  }

  async function handleUpdateSession(
    e: SubmitEvent<HTMLFormElement>,
    programId: string,
    sessionId: string,
  ) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/partner/programs/${programId}/sessions`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sessionId,
            starts_at: new Date(editSessStart).toISOString(),
            ends_at: new Date(editSessEnd).toISOString(),
            capacity: Number(editSessCap),
            location_name: editSessLocation,
          }),
        },
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Sesi workshop gagal diperbarui.");
        return;
      }
      await refreshList();
      setEditingSessionId(null);
      setNotice("Jadwal & kapasitas sesi workshop berhasil diperbarui.");
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui sesi workshop.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label={
        isWorkshop
          ? "Daftar dan pengelolaan workshop"
          : "Daftar dan pengelolaan program regenerasi"
      }
      className="grid gap-4"
    >
      <div className="partner-section-header">
        <div>
          <h2 className="text-base font-bold text-foreground">
            {isWorkshop
              ? `Katalog Workshop & Jadwal Sesi (${items.length})`
              : `Daftar Program Regenerasi & Kurikulum (${items.length})`}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isWorkshop
              ? "Atur jadwal sesi, harga, dan kapasitas peserta sebelum mengajukan peninjauan."
              : "Susun program pembelajaran jangka panjang dengan milestone terstruktur."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="ui-focus partner-btn-primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>
            {showCreate
              ? "Tutup Formulir"
              : isWorkshop
                ? "Buat Draf Workshop"
                : "Buat Draf Program"}
          </span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="partner-toolbar">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={`prog-search-${mode}`} className="sr-only">
            Cari kegiatan
          </label>
          <input
            id={`prog-search-${mode}`}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isWorkshop ? "Cari workshop..." : "Cari program..."}
            className="partner-input pl-9"
          />
        </div>
        <div
          className="partner-filter-pills"
          role="group"
          aria-label="Filter status"
        >
          {[
            ["all", "Semua"],
            ["draft", "Draf"],
            ["pending_review", "Moderasi"],
            ["published", "Terbit"],
            ["archived", "Arsip"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className="ui-focus partner-pill-tab"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <PartnerFeedbackBanner
          tone="error"
          message={errorMsg}
          onDismiss={() => setErrorMsg(null)}
        />
      )}
      {notice && (
        <PartnerFeedbackBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      )}

      {/* Create Form */}
      {showCreate && (
        <div className="partner-panel partner-panel-body">
          <header className="grid gap-1 border-b border-border pb-3">
            <h3 className="font-display text-lg font-semibold text-foreground">
              {isWorkshop
                ? "Buat Draf Workshop Baru"
                : "Buat Draf Program Regenerasi Baru"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Kegiatan baru disimpan sebagai draf privat hingga Anda melengkapi
              {isWorkshop ? " jadwal sesi" : " milestone kurikulum"} dan
              mengajukannya untuk peninjauan.
            </p>
          </header>

          <form
            onSubmit={(e) => void handleCreateProgram(e)}
            className="grid gap-5"
          >
            <div className="partner-form-section">
              <p className="partner-form-section-title">1. Informasi Utama</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label
                    htmlFor={`prog-title-${mode}`}
                    className="partner-field-label"
                  >
                    {isWorkshop ? "Nama Workshop" : "Nama Program Regenerasi"}
                  </label>
                  <input
                    id={`prog-title-${mode}`}
                    required
                    minLength={4}
                    placeholder={
                      isWorkshop
                        ? "Contoh: Membatik Tulis motif Megamendung"
                        : "Contoh: Regenerasi Penabuh Gamelan Muda"
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor={`prog-culture-${mode}`}
                    className="partner-field-label"
                  >
                    Budaya Terkait
                  </label>
                  <select
                    id={`prog-culture-${mode}`}
                    value={cultureId}
                    onChange={(e) => setCultureId(e.target.value)}
                    className="partner-select"
                  >
                    {cultures.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="partner-form-section">
              <p className="partner-form-section-title">
                2. Lokasi, Kapasitas &amp; {isWorkshop ? "Tarif" : "Durasi"}
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="partner-field">
                  <label
                    htmlFor={`prog-region-${mode}`}
                    className="partner-field-label"
                  >
                    Wilayah Pelaksanaan
                  </label>
                  <input
                    id={`prog-region-${mode}`}
                    required
                    placeholder="Contoh: Bandung, Jawa Barat"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor={`prog-cap-${mode}`}
                    className="partner-field-label"
                  >
                    Kapasitas Peserta
                  </label>
                  <input
                    id={`prog-cap-${mode}`}
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="partner-input"
                  />
                </div>
                {isWorkshop ? (
                  <div className="partner-field">
                    <label htmlFor="prog-price" className="partner-field-label">
                      Harga Dasar (Rp, 0 = Gratis)
                    </label>
                    <input
                      id="prog-price"
                      type="number"
                      min={0}
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="partner-input"
                    />
                  </div>
                ) : (
                  <div className="partner-field">
                    <label htmlFor="prog-weeks" className="partner-field-label">
                      Durasi Program (Minggu)
                    </label>
                    <input
                      id="prog-weeks"
                      type="number"
                      min={1}
                      max={52}
                      required
                      value={durationWeeks}
                      onChange={(e) => setDurationWeeks(e.target.value)}
                      className="partner-input"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="partner-form-section">
              <p className="partner-form-section-title">
                3. Ringkasan Kegiatan
              </p>
              <div className="partner-field">
                <label
                  htmlFor={`prog-summary-${mode}`}
                  className="partner-field-label"
                >
                  Deskripsi (minimal 20 karakter)
                </label>
                <textarea
                  id={`prog-summary-${mode}`}
                  required
                  minLength={20}
                  rows={3}
                  placeholder={
                    isWorkshop
                      ? "Jelaskan kegiatan praktik yang akan diikuti peserta dan perlengkapan yang disediakan..."
                      : "Jelaskan tujuan pelestarian, metode pendampingan, dan luaran karya peserta..."
                  }
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="partner-textarea"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={busy}
                className="ui-focus partner-btn-primary"
              >
                {busy ? "Menyimpan..." : "Simpan Draf Kegiatan"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowCreate(false)}
                className="ui-focus partner-btn-secondary"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <PartnerEmptyPanel
          icon={isWorkshop ? <Calendar size={20} /> : <Layers size={20} />}
          title={
            items.length === 0
              ? isWorkshop
                ? "Belum ada Workshop"
                : "Belum ada Program Regenerasi"
              : "Tidak ada kegiatan yang cocok dengan filter"
          }
          description={
            items.length === 0
              ? "Buat draf kegiatan pertama Anda untuk mulai mengelola jadwal, kurikulum, dan peserta."
              : "Ubah kata kunci pencarian atau pilih status lain untuk menampilkan kegiatan."
          }
          action={
            items.length === 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="ui-focus partner-btn-primary partner-btn-sm"
              >
                <Plus size={14} aria-hidden="true" />
                {isWorkshop ? "Buat Workshop Pertama" : "Buat Program Pertama"}
              </button>
            )
          }
        />
      ) : (
        <ul className="grid gap-3.5" role="list">
          {filtered.map((prog) => {
            const isEditing = editingProgramId === prog.id;
            const isAddingChild = activeSubFormId === prog.id;

            return (
              <li key={prog.id} className="partner-panel partner-panel-body">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid min-w-0 gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <PartnerStatusBadge
                        status={prog.status}
                        labelOverride={prog.status_label}
                      />
                      <span className="partner-mono text-xs text-muted-foreground">
                        {prog.culture_name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Users size={12} aria-hidden="true" />
                        Kapasitas {prog.capacity ?? "—"}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {prog.title}
                    </h3>
                    <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                      {prog.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditProgram(prog)}
                      className="ui-focus partner-btn-secondary partner-btn-sm"
                    >
                      <Pencil size={13} aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProgramId(null);
                        setActiveSubFormId(isAddingChild ? null : prog.id);
                      }}
                      className="ui-focus partner-btn-secondary partner-btn-sm"
                    >
                      {isWorkshop ? (
                        <>
                          <Calendar size={13} aria-hidden="true" />
                          Tambah Sesi
                        </>
                      ) : (
                        <>
                          <Layers size={13} aria-hidden="true" />
                          Tambah Milestone
                        </>
                      )}
                    </button>
                    {(prog.status === "draft" ||
                      prog.status === "rejected") && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPendingAction({
                            id: prog.id,
                            title: prog.title,
                            action: "submit_review",
                          })
                        }
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        <Send size={13} aria-hidden="true" />
                        Ajukan Moderasi
                      </button>
                    )}
                    {prog.status !== "archived" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPendingAction({
                            id: prog.id,
                            title: prog.title,
                            action: "archive",
                          })
                        }
                        className="ui-focus partner-btn-danger partner-btn-sm"
                      >
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Edit Program Form */}
                {isEditing && (
                  <form
                    onSubmit={(e) => void handleUpdateProgram(e, prog.id)}
                    className="grid gap-3 rounded-lg border border-border bg-surface-warm/70 p-4"
                  >
                    <p className="text-xs font-bold text-foreground">
                      Edit Informasi Kegiatan
                    </p>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                      <div className="partner-field">
                        <label
                          htmlFor={`edit-title-${prog.id}`}
                          className="partner-field-label"
                        >
                          Judul
                        </label>
                        <input
                          id={`edit-title-${prog.id}`}
                          required
                          minLength={4}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="partner-input"
                        />
                      </div>
                      <div className="partner-field">
                        <label
                          htmlFor={`edit-cap-${prog.id}`}
                          className="partner-field-label"
                        >
                          Kapasitas
                        </label>
                        <input
                          id={`edit-cap-${prog.id}`}
                          type="number"
                          min={1}
                          max={200}
                          required
                          value={editCapacity}
                          onChange={(e) => setEditCapacity(e.target.value)}
                          className="partner-input"
                        />
                      </div>
                    </div>
                    <div className="partner-field">
                      <label
                        htmlFor={`edit-summary-${prog.id}`}
                        className="partner-field-label"
                      >
                        Deskripsi
                      </label>
                      <textarea
                        id={`edit-summary-${prog.id}`}
                        rows={3}
                        required
                        minLength={20}
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        className="partner-textarea"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        Simpan Perubahan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProgramId(null)}
                        className="ui-focus partner-btn-secondary partner-btn-sm"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}

                {/* Regeneration Milestones */}
                {!isWorkshop && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 partner-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Tahap Kurikulum ({prog.milestones.length})
                    </p>
                    {prog.milestones.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Belum ada milestone. Tambahkan tahapan belajar agar
                        peserta dapat mengirim bukti praktik.
                      </p>
                    ) : (
                      <ol className="partner-milestone-track" role="list">
                        {prog.milestones.map((m) => (
                          <li key={m.id} className="partner-milestone-step">
                            <span className="partner-milestone-num">
                              {m.sort_order}
                            </span>
                            <span className="font-semibold">{m.title}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}

                {/* Workshop Sessions */}
                {isWorkshop && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 partner-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Jadwal Sesi Workshop ({prog.sessions.length})
                    </p>
                    {prog.sessions.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Belum ada sesi terjadwal. Klik{" "}
                        <strong>Tambah Sesi</strong> untuk membuka slot
                        reservasi peserta.
                      </p>
                    ) : (
                      <div className="grid gap-2">
                        {prog.sessions.map((s) => {
                          const fillPct =
                            s.capacity > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (s.occupied_seats / s.capacity) * 100,
                                  ),
                                )
                              : 0;
                          const isEditingSess = editingSessionId === s.id;
                          return (
                            <div
                              key={s.id}
                              className="grid gap-3 rounded-lg border border-border bg-surface-warm/50 p-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="grid min-w-0 gap-0.5 text-xs">
                                  <p className="font-semibold text-foreground">
                                    {sessionDateFmt.format(
                                      new Date(s.starts_at),
                                    )}{" "}
                                    WIB
                                  </p>
                                  <p className="inline-flex items-center gap-1 text-muted-foreground">
                                    <MapPin size={12} aria-hidden="true" />
                                    {s.location_name ?? "Lokasi sesi"}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  <span
                                    className={
                                      s.price === 0
                                        ? "partner-badge partner-badge-success"
                                        : "partner-mono text-xs font-bold text-primary"
                                    }
                                  >
                                    {s.price === 0
                                      ? "Gratis"
                                      : formatRupiah(s.price)}
                                  </span>
                                  <div className="grid w-28 gap-1">
                                    <div className="flex justify-between text-[10.5px] text-muted-foreground">
                                      <span>Kursi</span>
                                      <span className="partner-mono font-semibold text-foreground">
                                        {s.occupied_seats}/{s.capacity}
                                      </span>
                                    </div>
                                    <div className="partner-progress-track">
                                      <span
                                        className="partner-progress-fill"
                                        style={{ width: `${fillPct}%` }}
                                      />
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isEditingSess
                                        ? setEditingSessionId(null)
                                        : startEditSession(s)
                                    }
                                    className="ui-focus partner-btn-secondary partner-btn-sm"
                                  >
                                    <Pencil size={12} aria-hidden="true" />
                                    {isEditingSess ? "Tutup" : "Ubah"}
                                  </button>
                                </div>
                              </div>

                              {isEditingSess && (
                                <form
                                  onSubmit={(e) =>
                                    void handleUpdateSession(e, prog.id, s.id)
                                  }
                                  className="grid gap-3 border-t border-border pt-3"
                                >
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="partner-field text-xs">
                                      <span className="partner-field-label">
                                        Mulai Sesi
                                      </span>
                                      <input
                                        type="datetime-local"
                                        required
                                        value={editSessStart}
                                        onChange={(e) =>
                                          setEditSessStart(e.target.value)
                                        }
                                        className="partner-input"
                                      />
                                    </label>
                                    <label className="partner-field text-xs">
                                      <span className="partner-field-label">
                                        Selesai Sesi
                                      </span>
                                      <input
                                        type="datetime-local"
                                        required
                                        value={editSessEnd}
                                        onChange={(e) =>
                                          setEditSessEnd(e.target.value)
                                        }
                                        className="partner-input"
                                      />
                                    </label>
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="partner-field text-xs">
                                      <span className="partner-field-label">
                                        Kapasitas (min. {s.occupied_seats})
                                      </span>
                                      <input
                                        type="number"
                                        min={Math.max(1, s.occupied_seats)}
                                        required
                                        value={editSessCap}
                                        onChange={(e) =>
                                          setEditSessCap(e.target.value)
                                        }
                                        className="partner-input"
                                      />
                                    </label>
                                    <label className="partner-field text-xs">
                                      <span className="partner-field-label">
                                        Nama Lokasi
                                      </span>
                                      <input
                                        required
                                        value={editSessLocation}
                                        onChange={(e) =>
                                          setEditSessLocation(e.target.value)
                                        }
                                        className="partner-input"
                                      />
                                    </label>
                                  </div>
                                  <div>
                                    <button
                                      type="submit"
                                      disabled={busy}
                                      className="ui-focus partner-btn-primary partner-btn-sm"
                                    >
                                      Simpan Jadwal Sesi
                                    </button>
                                  </div>
                                </form>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Add Milestone Sub-form */}
                {isAddingChild && !isWorkshop && (
                  <form
                    onSubmit={(e) => void handleAddMilestone(e, prog.id)}
                    className="grid gap-3 rounded-lg border border-border bg-surface-sage/60 p-4"
                  >
                    <p className="text-xs font-bold text-primary">
                      Tambah Milestone Kurikulum
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        aria-label="Judul milestone"
                        placeholder="Judul milestone"
                        required
                        minLength={3}
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        className="partner-input sm:col-span-2"
                      />
                      <input
                        aria-label="Urutan milestone"
                        type="number"
                        min={1}
                        required
                        value={msOrder}
                        onChange={(e) => setMsOrder(e.target.value)}
                        className="partner-input"
                      />
                    </div>
                    <input
                      aria-label="Deskripsi milestone"
                      placeholder="Target pembelajaran & bukti praktik (min. 10 karakter)"
                      required
                      minLength={10}
                      value={msDesc}
                      onChange={(e) => setMsDesc(e.target.value)}
                      className="partner-input"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        Simpan Milestone
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSubFormId(null)}
                        className="ui-focus partner-btn-secondary partner-btn-sm"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}

                {/* Add Session Sub-form */}
                {isAddingChild && isWorkshop && (
                  <form
                    onSubmit={(e) => void handleAddSession(e, prog.id)}
                    className="grid gap-3 rounded-lg border border-border bg-surface-sage/60 p-4"
                  >
                    <p className="text-xs font-bold text-primary">
                      Tambah Sesi Jadwal Workshop
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="partner-field">
                        <span className="partner-field-label">Mulai Sesi</span>
                        <input
                          type="datetime-local"
                          required
                          value={sessStart}
                          onChange={(e) => setSessStart(e.target.value)}
                          className="partner-input"
                        />
                      </label>
                      <label className="partner-field">
                        <span className="partner-field-label">
                          Selesai Sesi
                        </span>
                        <input
                          type="datetime-local"
                          required
                          value={sessEnd}
                          onChange={(e) => setSessEnd(e.target.value)}
                          className="partner-input"
                        />
                      </label>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        aria-label="Kapasitas sesi"
                        type="number"
                        min={1}
                        required
                        placeholder="Kapasitas"
                        value={sessCap}
                        onChange={(e) => setSessCap(e.target.value)}
                        className="partner-input"
                      />
                      <input
                        aria-label="Harga sesi"
                        type="number"
                        min={0}
                        required
                        placeholder="Harga Rp"
                        value={sessPrice}
                        onChange={(e) => setSessPrice(e.target.value)}
                        className="partner-input"
                      />
                      <input
                        aria-label="Nama lokasi sesi"
                        required
                        placeholder="Nama lokasi"
                        value={sessLocation}
                        onChange={(e) => setSessLocation(e.target.value)}
                        className="partner-input"
                      />
                      <input
                        aria-label="Provinsi sesi"
                        required
                        placeholder="Provinsi"
                        value={sessProvince}
                        onChange={(e) => setSessProvince(e.target.value)}
                        className="partner-input"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        Simpan Sesi Workshop
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSubFormId(null)}
                        className="ui-focus partner-btn-secondary partner-btn-sm"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <PartnerConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === "archive"
            ? "Arsipkan kegiatan ini?"
            : "Ajukan kegiatan untuk peninjauan?"
        }
        description={
          pendingAction?.action === "archive"
            ? `"${pendingAction.title}" tidak akan lagi tampil pada katalog publik setelah diarsipkan.`
            : `"${pendingAction?.title ?? ""}" akan dikirim ke antrean moderasi Administrator sebelum dipublikasikan.`
        }
        confirmLabel={
          pendingAction?.action === "archive"
            ? "Ya, Arsipkan"
            : "Ya, Ajukan Moderasi"
        }
        tone={pendingAction?.action === "archive" ? "danger" : "primary"}
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            void handleProgramAction(pendingAction.id, pendingAction.action);
          }
        }}
      />
    </section>
  );
}
