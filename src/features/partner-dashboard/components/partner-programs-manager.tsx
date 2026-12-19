"use client";

import { useState, type SubmitEvent } from "react";
import { Calendar, CheckCircle2, Layers, Plus, Send } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";
import { formatRupiah } from "@/features/experiences/engine";

interface CultureOption {
  readonly id: string;
  readonly name: string;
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
  readonly sessions: readonly {
    readonly id: string;
    readonly starts_at: string;
    readonly ends_at: string;
    readonly capacity: number;
    readonly occupied_seats: number;
    readonly price: number;
    readonly location_name: string | null;
  }[];
}

export function PartnerProgramsManager({
  mode,
  initialItems,
  cultures,
}: Readonly<{
  mode: "regeneration" | "experience";
  initialItems: readonly ManagedProgramItem[];
  cultures: readonly CultureOption[];
}>) {
  const isWorkshop = mode === "experience";
  const [items, setItems] = useState<ManagedProgramItem[]>([...initialItems]);
  const [showCreate, setShowCreate] = useState(false);
  const [activeSubFormId, setActiveSubFormId] = useState<string | null>(null);

  // Create program form
  const [title, setTitle] = useState("");
  const [cultureId, setCultureId] = useState(cultures[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [region, setRegion] = useState("");
  const [capacity, setCapacity] = useState("20");
  const [price, setPrice] = useState("0");
  const [durationWeeks, setDurationWeeks] = useState("6");

  // Sub-form: milestone or session
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msOrder, setMsOrder] = useState("1");

  const [sessStart, setSessStart] = useState("");
  const [sessEnd, setSessEnd] = useState("");
  const [sessCap, setSessCap] = useState("15");
  const [sessPrice, setSessPrice] = useState("0");
  const [sessLocation, setSessLocation] = useState("");
  const [sessProvince, setSessProvince] = useState("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
          ? "Draf Workshop berhasil dibuat (tipe experience). Tambahkan sesi jadwal lalu ajukan moderasi."
          : "Draf Program Regenerasi berhasil dibuat. Tambahkan milestone lalu ajukan moderasi.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan kegiatan.");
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
          ? "Kegiatan diajukan ke antrean moderasi Admin WARISAN."
          : "Kegiatan berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status kegiatan.");
    } finally {
      setBusy(false);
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
      setSessLocation("");
      setSessProvince("");
      setNotice("Sesi workshop baru berhasil ditambahkan.");
    } catch {
      setErrorMsg("Gangguan jaringan saat menambah sesi workshop.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-surface-sage p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-primary">
            {isWorkshop
              ? "Kelola Daftar Workshop & Sesi Jadwal"
              : "Kelola Daftar Program Regenerasi & Milestone"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isWorkshop
              ? "Buat draf workshop (experience), atur jadwal sesi & kapasitas anti-overselling, lalu ajukan moderasi."
              : "Buat draf Program Regenerasi berkelanjutan, susun milestone kurikulum, lalu ajukan moderasi."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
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

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorMsg}
        </p>
      )}
      {notice && (
        <output className="flex items-center gap-2 rounded-lg border border-primary/30 bg-background p-3 text-sm text-primary">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{notice}</span>
        </output>
      )}

      {showCreate && (
        <Card className="grid gap-4 bg-background p-5">
          <form
            onSubmit={(e) => void handleCreateProgram(e)}
            className="grid gap-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <label
                  htmlFor={`prog-title-${mode}`}
                  className="text-sm font-semibold"
                >
                  {isWorkshop ? "Nama Workshop" : "Nama Program Regenerasi"}
                </label>
                <input
                  id={`prog-title-${mode}`}
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor={`prog-culture-${mode}`}
                  className="text-sm font-semibold"
                >
                  Budaya Terkait
                </label>
                <select
                  id={`prog-culture-${mode}`}
                  value={cultureId}
                  onChange={(e) => setCultureId(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {cultures.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1">
                <label
                  htmlFor={`prog-region-${mode}`}
                  className="text-sm font-semibold"
                >
                  Wilayah
                </label>
                <input
                  id={`prog-region-${mode}`}
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor={`prog-cap-${mode}`}
                  className="text-sm font-semibold"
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              {isWorkshop ? (
                <div className="grid gap-1">
                  <label htmlFor="prog-price" className="text-sm font-semibold">
                    Harga Dasar (Rp, 0 = Gratis)
                  </label>
                  <input
                    id="prog-price"
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
              ) : (
                <div className="grid gap-1">
                  <label htmlFor="prog-weeks" className="text-sm font-semibold">
                    Durasi (Minggu)
                  </label>
                  <input
                    id="prog-weeks"
                    type="number"
                    min={1}
                    max={52}
                    required
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(e.target.value)}
                    className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="grid gap-1">
              <label
                htmlFor={`prog-summary-${mode}`}
                className="text-sm font-semibold"
              >
                Deskripsi Kegiatan (min. 20 karakter)
              </label>
              <textarea
                id={`prog-summary-${mode}`}
                required
                minLength={20}
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={busy}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Simpan Draf Kegiatan"}
              </button>
            </div>
          </form>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          title={
            isWorkshop
              ? "Belum ada Workshop milik Anda"
              : "Belum ada Program Regenerasi milik Anda"
          }
        >
          <p>Gunakan tombol Buat Draf di atas untuk memulai kegiatan baru.</p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((prog) => (
            <li key={prog.id}>
              <Card className="grid gap-3 bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {prog.status_label}
                      </Badge>
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {prog.culture_name} · Kapasitas {prog.capacity ?? "—"}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-primary">
                      {prog.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSubFormId(
                          activeSubFormId === prog.id ? null : prog.id,
                        )
                      }
                      className="ui-focus inline-flex min-h-10 items-center gap-1 rounded-full border border-primary px-3 text-xs font-semibold text-primary"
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
                          void handleProgramAction(prog.id, "submit_review")
                        }
                        className="ui-focus inline-flex min-h-10 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground"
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
                          void handleProgramAction(prog.id, "archive")
                        }
                        className="ui-focus inline-flex min-h-10 items-center rounded-full border border-border px-3 text-xs font-semibold text-foreground"
                      >
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>

                {!isWorkshop && prog.milestones.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Milestone ({prog.milestones.length}):{" "}
                    {prog.milestones
                      .map((m) => `#${m.sort_order} ${m.title}`)
                      .join(" · ")}
                  </p>
                )}

                {isWorkshop && prog.sessions.length > 0 && (
                  <ul className="grid gap-1.5 text-xs text-muted-foreground">
                    {prog.sessions.map((s) => (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                      >
                        <span>
                          {s.starts_at.slice(0, 16).replace("T", " ")} ·{" "}
                          {s.location_name ?? "Lokasi sesi"}
                        </span>
                        <span className="stitch-mono text-primary">
                          {formatRupiah(s.price)} · {s.occupied_seats}/
                          {s.capacity} kursi
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {activeSubFormId === prog.id && !isWorkshop && (
                  <form
                    onSubmit={(e) => void handleAddMilestone(e, prog.id)}
                    className="grid gap-2 rounded-xl border border-border bg-surface-sage p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        aria-label="Judul milestone"
                        placeholder="Judul milestone"
                        required
                        minLength={3}
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs sm:col-span-2"
                      />
                      <input
                        aria-label="Urutan milestone"
                        type="number"
                        min={1}
                        required
                        value={msOrder}
                        onChange={(e) => setMsOrder(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                      />
                    </div>
                    <input
                      aria-label="Deskripsi milestone"
                      placeholder="Target pembelajaran & bukti praktik (min. 10 karakter)"
                      required
                      minLength={10}
                      value={msDesc}
                      onChange={(e) => setMsDesc(e.target.value)}
                      className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                    />
                    <div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                      >
                        Simpan Milestone
                      </button>
                    </div>
                  </form>
                )}

                {activeSubFormId === prog.id && isWorkshop && (
                  <form
                    onSubmit={(e) => void handleAddSession(e, prog.id)}
                    className="grid gap-2 rounded-xl border border-border bg-surface-sage p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="grid gap-1 text-xs">
                        <span>Mulai Sesi</span>
                        <input
                          type="datetime-local"
                          required
                          value={sessStart}
                          onChange={(e) => setSessStart(e.target.value)}
                          className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                        />
                      </label>
                      <label className="grid gap-1 text-xs">
                        <span>Selesai Sesi</span>
                        <input
                          type="datetime-local"
                          required
                          value={sessEnd}
                          onChange={(e) => setSessEnd(e.target.value)}
                          className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                        />
                      </label>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input
                        aria-label="Kapasitas sesi"
                        type="number"
                        min={1}
                        required
                        placeholder="Kapasitas"
                        value={sessCap}
                        onChange={(e) => setSessCap(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                      />
                      <input
                        aria-label="Harga sesi"
                        type="number"
                        min={0}
                        required
                        placeholder="Harga Rp"
                        value={sessPrice}
                        onChange={(e) => setSessPrice(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                      />
                      <input
                        aria-label="Nama lokasi sesi"
                        required
                        placeholder="Nama lokasi"
                        value={sessLocation}
                        onChange={(e) => setSessLocation(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                      />
                      <input
                        aria-label="Provinsi sesi"
                        required
                        placeholder="Provinsi"
                        value={sessProvince}
                        onChange={(e) => setSessProvince(e.target.value)}
                        className="ui-focus min-h-10 rounded-lg border border-input bg-background px-3 text-xs"
                      />
                    </div>
                    <div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                      >
                        Simpan Sesi Workshop
                      </button>
                    </div>
                  </form>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
