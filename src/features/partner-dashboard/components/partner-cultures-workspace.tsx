"use client";

import { useState, type SubmitEvent } from "react";
import { Compass, MapPin, Plus, Search, Send } from "lucide-react";
import {
  PartnerConfirmDialog,
  PartnerEmptyPanel,
  PartnerFeedbackBanner,
  PartnerPagination,
  PartnerStatusBadge,
} from "./partner-ui";

interface CultureCategoryOption {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
}

interface PartnerCultureItem {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly category_name: string;
  readonly description: string;
  readonly status: string;
  readonly status_label: string;
  readonly regeneration_priority: string;
  readonly location: {
    readonly location_name: string;
    readonly province: string;
    readonly latitude: number;
    readonly longitude: number;
  } | null;
  readonly source: {
    readonly title: string;
    readonly publisher: string | null;
  } | null;
}

const PAGE_SIZE = 8;

export function PartnerCulturesWorkspace({
  initialItems,
  categories,
}: Readonly<{
  initialItems: readonly PartnerCultureItem[];
  categories: readonly CultureCategoryOption[];
}>) {
  const [items, setItems] = useState<PartnerCultureItem[]>([...initialItems]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [history, setHistory] = useState("");
  const [philosophy, setPhilosophy] = useState("");
  const [locationName, setLocationName] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState("-7.797068");
  const [longitude, setLongitude] = useState("110.370529");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourcePublisher, setSourcePublisher] = useState("");
  const [sourceUrl, setSourceUrl] = useState("https://");

  const [pendingAction, setPendingAction] = useState<{
    id: string;
    name: string;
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
      item.name.toLowerCase().includes(q) ||
      item.category_name.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  async function refreshList() {
    const res = await fetch("/api/v1/partner/cultures", { cache: "no-store" });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { items: PartnerCultureItem[] };
    } | null;
    if (json?.success && json.data) {
      setItems(json.data.items);
    }
  }

  async function handleCreate(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/partner/cultures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category_id: categoryId,
          description,
          history,
          philosophy,
          location_name: locationName,
          province,
          city,
          latitude: Number(latitude),
          longitude: Number(longitude),
          source_title: sourceTitle,
          source_publisher: sourcePublisher,
          source_url: sourceUrl,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Draf budaya gagal disimpan.");
        return;
      }
      await refreshList();
      setShowForm(false);
      setName("");
      setDescription("");
      setHistory("");
      setPhilosophy("");
      setLocationName("");
      setProvince("");
      setCity("");
      setSourceTitle("");
      setSourcePublisher("");
      setSourceUrl("https://");
      setNotice(
        "Draf konten budaya berhasil disimpan. Ajukan peninjauan agar dapat ditayangkan di Arsip Budaya publik.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan draf konten budaya.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(id: string, action: "submit_review" | "archive") {
    setBusy(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/partner/cultures/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Aksi gagal diproses.");
        return;
      }
      await refreshList();
      setNotice(
        action === "submit_review"
          ? "Konten budaya berhasil diajukan ke antrean moderasi Admin."
          : "Konten budaya berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status konten.");
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="partner-toolbar">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <label htmlFor="culture-search" className="sr-only">
              Cari konten budaya
            </label>
            <input
              id="culture-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau kategori..."
              className="partner-input pl-9"
            />
          </div>
          <label htmlFor="culture-status-filter" className="sr-only">
            Filter status konten
          </label>
          <select
            id="culture-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="partner-select w-auto min-w-[160px]"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draf</option>
            <option value="pending_review">Menunggu Moderasi</option>
            <option value="published">Dipublikasikan</option>
            <option value="rejected">Perlu Revisi</option>
            <option value="archived">Diarsipkan</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="ui-focus partner-btn-primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>{showForm ? "Tutup Formulir" : "Buat Draf Budaya"}</span>
        </button>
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

      {showForm && (
        <div className="partner-panel partner-panel-body">
          <header className="grid gap-1 border-b border-border pb-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Buat Draf Konten Budaya Baru
            </h2>
            <p className="text-xs text-muted-foreground">
              Draf disimpan secara privat hingga diajukan dan disetujui Admin.
            </p>
          </header>

          <form onSubmit={(e) => void handleCreate(e)} className="grid gap-5">
            <div className="partner-form-section">
              <p className="partner-form-section-title">
                1. Identitas &amp; Narasi Budaya
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-name"
                    className="partner-field-label"
                  >
                    Nama Budaya
                  </label>
                  <input
                    id="new-culture-name"
                    required
                    minLength={3}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-cat"
                    className="partner-field-label"
                  >
                    Kategori Budaya
                  </label>
                  <select
                    id="new-culture-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="partner-select"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="partner-field">
                <label
                  htmlFor="new-culture-desc"
                  className="partner-field-label"
                >
                  Deskripsi Budaya (min. 30 karakter)
                </label>
                <textarea
                  id="new-culture-desc"
                  required
                  minLength={30}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="partner-textarea"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-history"
                    className="partner-field-label"
                  >
                    Sejarah Singkat (Opsional)
                  </label>
                  <textarea
                    id="new-culture-history"
                    rows={2}
                    value={history}
                    onChange={(e) => setHistory(e.target.value)}
                    className="partner-textarea"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-phil"
                    className="partner-field-label"
                  >
                    Filosofi &amp; Makna (Opsional)
                  </label>
                  <textarea
                    id="new-culture-phil"
                    rows={2}
                    value={philosophy}
                    onChange={(e) => setPhilosophy(e.target.value)}
                    className="partner-textarea"
                  />
                </div>
              </div>
            </div>

            <div className="partner-form-section">
              <p className="partner-form-section-title">
                2. Lokasi &amp; Koordinat Geografis
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-loc"
                    className="partner-field-label"
                  >
                    Nama Lokasi
                  </label>
                  <input
                    id="new-culture-loc"
                    required
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-prov"
                    className="partner-field-label"
                  >
                    Provinsi
                  </label>
                  <input
                    id="new-culture-prov"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-city"
                    className="partner-field-label"
                  >
                    Kota / Kabupaten
                  </label>
                  <input
                    id="new-culture-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="partner-input"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-lat"
                    className="partner-field-label"
                  >
                    Lintang / Latitude (-11 s.d. 6)
                  </label>
                  <input
                    id="new-culture-lat"
                    type="number"
                    step="0.000001"
                    min={-11}
                    max={6}
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    className="partner-input partner-mono"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-lng"
                    className="partner-field-label"
                  >
                    Bujur / Longitude (95 s.d. 141)
                  </label>
                  <input
                    id="new-culture-lng"
                    type="number"
                    step="0.000001"
                    min={95}
                    max={141}
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    className="partner-input partner-mono"
                  />
                </div>
              </div>
            </div>

            <div className="partner-form-section">
              <p className="partner-form-section-title">3. Referensi Sumber</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-src-title"
                    className="partner-field-label"
                  >
                    Judul Referensi
                  </label>
                  <input
                    id="new-culture-src-title"
                    required
                    value={sourceTitle}
                    onChange={(e) => setSourceTitle(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-src-pub"
                    className="partner-field-label"
                  >
                    Penerbit / Lembaga
                  </label>
                  <input
                    id="new-culture-src-pub"
                    required
                    value={sourcePublisher}
                    onChange={(e) => setSourcePublisher(e.target.value)}
                    className="partner-input"
                  />
                </div>
                <div className="partner-field">
                  <label
                    htmlFor="new-culture-src-url"
                    className="partner-field-label"
                  >
                    URL Sumber Rujukan
                  </label>
                  <input
                    id="new-culture-src-url"
                    type="url"
                    required
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    className="partner-input"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={busy}
                className="ui-focus partner-btn-primary"
              >
                {busy ? "Menyimpan..." : "Simpan sebagai Draf"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowForm(false)}
                className="ui-focus partner-btn-secondary"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {pagedItems.length === 0 ? (
        <PartnerEmptyPanel
          icon={<Compass size={20} />}
          title="Belum ada konten budaya milik Anda"
          description="Buat draf catatan warisan budaya beserta lokasi dan sumber rujukan yang dapat ditelusuri."
          action={
            items.length === 0 && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="ui-focus partner-btn-primary partner-btn-sm"
              >
                <Plus size={14} aria-hidden="true" />
                Buat Draf Pertama
              </button>
            )
          }
        />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {pagedItems.map((item) => (
              <li
                key={item.id}
                className="partner-panel partner-panel-body gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid min-w-0 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <PartnerStatusBadge
                        status={item.status}
                        labelOverride={item.status_label}
                      />
                      <span className="partner-mono text-[11px] text-muted-foreground">
                        {item.category_name} · {item.regeneration_priority}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {item.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(item.status === "draft" ||
                      item.status === "rejected") && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPendingAction({
                            id: item.id,
                            name: item.name,
                            action: "submit_review",
                          })
                        }
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        <Send size={13} aria-hidden="true" />
                        Ajukan Moderasi
                      </button>
                    )}
                    {item.status !== "archived" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPendingAction({
                            id: item.id,
                            name: item.name,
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
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border pt-2.5 text-xs text-muted-foreground">
                  {item.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin
                        size={13}
                        className="text-primary"
                        aria-hidden="true"
                      />
                      {item.location.location_name}, {item.location.province} (
                      {item.location.latitude}, {item.location.longitude})
                    </span>
                  )}
                  {item.source && (
                    <span>
                      Sumber:{" "}
                      <strong className="text-foreground">
                        {item.source.title}
                      </strong>
                      {item.source.publisher
                        ? ` — ${item.source.publisher}`
                        : ""}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <PartnerPagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </>
      )}

      <PartnerConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === "archive"
            ? "Arsipkan konten budaya?"
            : "Ajukan konten budaya untuk moderasi?"
        }
        description={
          pendingAction?.action === "archive"
            ? `"${pendingAction.name}" akan diarsipkan dan disembunyikan dari arsip publik.`
            : `"${pendingAction?.name ?? ""}" akan dikirim ke antrean moderasi Admin WARISAN.`
        }
        confirmLabel={
          pendingAction?.action === "archive" ? "Ya, Arsipkan" : "Ya, Ajukan"
        }
        tone={pendingAction?.action === "archive" ? "danger" : "primary"}
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            void handleAction(pendingAction.id, pendingAction.action);
          }
        }}
      />
    </div>
  );
}
