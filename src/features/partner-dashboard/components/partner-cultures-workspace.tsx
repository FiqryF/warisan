"use client";

import { useState, type SubmitEvent } from "react";
import { CheckCircle2, MapPin, Plus, Send } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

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
        "Draf konten budaya berhasil dibuat (status: Draf). Draf tidak tampil publik sebelum diajukan dan disetujui Admin.",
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
          ? "Konten diajukan ke antrean moderasi Admin WARISAN."
          : "Konten berhasil diarsipkan.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui status konten.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="culture-search" className="sr-only">
            Cari konten budaya
          </label>
          <input
            id="culture-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau kategori..."
            className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <label htmlFor="culture-status-filter" className="sr-only">
            Filter status konten
          </label>
          <select
            id="culture-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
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
          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          <Plus size={16} aria-hidden="true" />
          <span>{showForm ? "Tutup Formulir" : "Buat Draf Budaya"}</span>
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
        <output className="flex items-center gap-2 rounded-lg border border-primary/30 bg-surface-sage p-3 text-sm text-primary">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{notice}</span>
        </output>
      )}

      {showForm && (
        <Card className="grid gap-4 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Buat Draf Konten Budaya Baru
          </h2>
          <p className="text-xs text-muted-foreground">
            Setiap draf baru disimpan sebagai <strong>Draf</strong> privat
            (tidak tampil di Arsip Budaya, Peta publik, Global Search, maupun
            AI) hingga diajukan dan disetujui Admin. Status prioritas regenerasi
            tetap <strong>Belum dinilai (DD-014)</strong>.
          </p>
          <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-name"
                  className="text-sm font-semibold"
                >
                  Nama Budaya
                </label>
                <input
                  id="new-culture-name"
                  required
                  minLength={3}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-cat"
                  className="text-sm font-semibold"
                >
                  Kategori Budaya
                </label>
                <select
                  id="new-culture-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-1">
              <label
                htmlFor="new-culture-desc"
                className="text-sm font-semibold"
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
                className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-history"
                  className="text-sm font-semibold"
                >
                  Sejarah Singkat (Opsional)
                </label>
                <textarea
                  id="new-culture-history"
                  rows={2}
                  value={history}
                  onChange={(e) => setHistory(e.target.value)}
                  className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-phil"
                  className="text-sm font-semibold"
                >
                  Filosofi &amp; Makna (Opsional)
                </label>
                <textarea
                  id="new-culture-phil"
                  rows={2}
                  value={philosophy}
                  onChange={(e) => setPhilosophy(e.target.value)}
                  className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-loc"
                  className="text-sm font-semibold"
                >
                  Nama Lokasi Geografis
                </label>
                <input
                  id="new-culture-loc"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-prov"
                  className="text-sm font-semibold"
                >
                  Provinsi
                </label>
                <input
                  id="new-culture-prov"
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-city"
                  className="text-sm font-semibold"
                >
                  Kota / Kabupaten
                </label>
                <input
                  id="new-culture-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-lat"
                  className="text-sm font-semibold"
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-lng"
                  className="text-sm font-semibold"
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-src-title"
                  className="text-sm font-semibold"
                >
                  Judul Referensi Sumber
                </label>
                <input
                  id="new-culture-src-title"
                  required
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-src-pub"
                  className="text-sm font-semibold"
                >
                  Penerbit / Lembaga
                </label>
                <input
                  id="new-culture-src-pub"
                  required
                  value={sourcePublisher}
                  onChange={(e) => setSourcePublisher(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid gap-1">
                <label
                  htmlFor="new-culture-src-url"
                  className="text-sm font-semibold"
                >
                  URL Sumber Rujukan
                </label>
                <input
                  id="new-culture-src-url"
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={busy}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Simpan sebagai Draf"}
              </button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="Belum ada konten budaya milik Anda">
          <p>
            Klik <strong>Buat Draf Budaya</strong> untuk menyusun catatan
            warisan budaya beserta lokasi dan sumber rujukan yang dapat
            ditelusuri.
          </p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((item) => (
            <li key={item.id}>
              <Card className="grid gap-3 bg-background p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-surface-sage text-primary">
                        {item.status_label}
                      </Badge>
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {item.category_name} · {item.regeneration_priority}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-primary">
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
                          void handleAction(item.id, "submit_review")
                        }
                        className="ui-focus inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                      >
                        <Send size={13} aria-hidden="true" />
                        Ajukan Moderasi
                      </button>
                    )}
                    {item.status !== "archived" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleAction(item.id, "archive")}
                        className="ui-focus inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-semibold text-foreground hover:border-primary disabled:opacity-50"
                      >
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-foreground">{item.description}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  {item.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} aria-hidden="true" />
                      {item.location.location_name}, {item.location.province} (
                      {item.location.latitude}, {item.location.longitude})
                    </span>
                  )}
                  {item.source && (
                    <span>
                      Sumber: <strong>{item.source.title}</strong>
                      {item.source.publisher
                        ? ` — ${item.source.publisher}`
                        : ""}
                    </span>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
