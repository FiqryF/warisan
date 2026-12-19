"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Filter, RotateCcw, Search, Star } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { formatRupiah } from "@/features/experiences/engine";
import { PARTNER_TYPE_LABELS } from "@/features/partners/schemas";
import type {
  GlobalSearchResponseData,
  SearchCategory,
  SearchSort,
} from "../schemas";

interface SearchWorkspaceProps {
  readonly initialData: GlobalSearchResponseData;
  readonly initialFilters: {
    readonly region: string;
    readonly cultureCategory: string;
    readonly priceType: "all" | "free" | "paid";
    readonly partnerType: string;
  };
}

const CATEGORY_TABS: Array<{ value: SearchCategory; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "culture", label: "Arsip Budaya" },
  { value: "regeneration", label: "Program Regenerasi" },
  { value: "workshop", label: "Workshop" },
  { value: "partner", label: "Pelaku Budaya" },
  { value: "course", label: "Bahasa Daerah" },
];

const SORT_OPTIONS: Array<{ value: SearchSort; label: string }> = [
  { value: "relevance", label: "Paling Relevan" },
  { value: "newest", label: "Terbaru" },
  { value: "price_asc", label: "Harga Terendah" },
  { value: "price_desc", label: "Harga Tertinggi" },
  { value: "nearest", label: "Jadwal Terdekat" },
  { value: "rating_desc", label: "Rating Tertinggi" },
];

export function SearchWorkspace({
  initialData,
  initialFilters,
}: SearchWorkspaceProps) {
  const router = useRouter();
  const [data, setData] = useState<GlobalSearchResponseData>(initialData);
  const [q, setQ] = useState(initialData.query);
  const [category, setCategory] = useState<SearchCategory>(
    initialData.category,
  );
  const [region, setRegion] = useState(initialFilters.region);
  const [cultureCategory, setCultureCategory] = useState(
    initialFilters.cultureCategory,
  );
  const [priceType, setPriceType] = useState<"all" | "free" | "paid">(
    initialFilters.priceType,
  );
  const [partnerType, setPartnerType] = useState(initialFilters.partnerType);
  const [sort, setSort] = useState<SearchSort>(initialData.sort);
  const [page, setPage] = useState(initialData.page);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (category !== "all") sp.set("category", category);
      if (region) sp.set("region", region);
      if (cultureCategory) sp.set("culture_category", cultureCategory);
      if (priceType !== "all") sp.set("price_type", priceType);
      if (partnerType) sp.set("partner_type", partnerType);
      if (sort !== "relevance") sp.set("sort", sort);
      if (page > 1) sp.set("page", String(page));

      const queryString = sp.toString();
      router.replace(queryString ? `/pencarian?${queryString}` : "/pencarian", {
        scroll: false,
      });

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/v1/search?${queryString}`, {
          signal: ctrl.signal,
        });
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          data?: GlobalSearchResponseData;
          error?: { message?: string };
        } | null;
        if (!res.ok || !json?.success || !json.data) {
          setErrorMsg(
            json?.error?.message ?? "Pencarian belum dapat dimuat saat ini.",
          );
          return;
        }
        setData(json.data);
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setErrorMsg("Gangguan jaringan saat memuat hasil pencarian.");
        }
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    q,
    category,
    region,
    cultureCategory,
    priceType,
    partnerType,
    sort,
    page,
    router,
  ]);

  function handleReset() {
    setQ("");
    setCategory("all");
    setRegion("");
    setCultureCategory("");
    setPriceType("all");
    setPartnerType("");
    setSort("relevance");
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.page_size));

  const filterControls = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="grid gap-1 text-xs font-semibold text-foreground">
        <span>Wilayah / Provinsi</span>
        <select
          value={region}
          onChange={(e) => {
            setRegion(e.target.value);
            setPage(1);
          }}
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-normal"
        >
          <option value="">Semua Wilayah</option>
          {data.filters.regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1 text-xs font-semibold text-foreground">
        <span>Kategori Budaya</span>
        <select
          value={cultureCategory}
          onChange={(e) => {
            setCultureCategory(e.target.value);
            setPage(1);
          }}
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-normal"
        >
          <option value="">Semua Kategori</option>
          {data.filters.culture_categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1 text-xs font-semibold text-foreground">
        <span>Biaya Workshop</span>
        <select
          value={priceType}
          onChange={(e) => {
            setPriceType(e.target.value as "all" | "free" | "paid");
            setPage(1);
          }}
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-normal"
        >
          <option value="all">Semua Biaya</option>
          <option value="free">Gratis</option>
          <option value="paid">Berbayar</option>
        </select>
      </label>

      <label className="grid gap-1 text-xs font-semibold text-foreground">
        <span>Urutkan</span>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as SearchSort);
            setPage(1);
          }}
          className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-normal"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <div className="grid min-w-0 gap-5">
      <Card className="grid gap-4 bg-surface-sage p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              maxLength={120}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              aria-label="Kata kunci pencarian global WARISAN"
              placeholder="Cari budaya, workshop, program regenerasi, pelaku budaya, atau bahasa daerah..."
              className="ui-focus min-h-11 w-full rounded-full border border-border bg-background pr-4 pl-10 text-sm text-foreground"
            />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="ui-focus inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Filter</span>
          </button>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Kategori hasil pencarian"
          className="flex flex-wrap gap-2"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = category === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setCategory(tab.value);
                  setPage(1);
                }}
                className={
                  isSelected
                    ? "ui-focus min-h-10 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
                    : "ui-focus min-h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-primary"
                }
              >
                {tab.label} ({data.counts[tab.value] ?? 0})
              </button>
            );
          })}
        </div>

        {/* Desktop inline filters */}
        <div className="hidden md:block">{filterControls}</div>

        {/* Mobile collapsible filter drawer */}
        <details className="rounded-xl border border-border bg-background p-3 md:hidden">
          <summary className="ui-focus flex cursor-pointer items-center gap-2 text-xs font-semibold text-primary">
            <Filter size={14} aria-hidden="true" />
            <span>Filter &amp; Pengurutan</span>
          </summary>
          <div className="pt-3">{filterControls}</div>
        </details>

        {category === "partner" && data.filters.partner_types.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">
              Jenis Pelaku Budaya:
            </span>
            <button
              type="button"
              onClick={() => {
                setPartnerType("");
                setPage(1);
              }}
              className={
                !partnerType
                  ? "ui-focus rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground"
                  : "ui-focus rounded-full border border-border bg-background px-3 py-1 font-semibold text-foreground"
              }
            >
              Semua
            </button>
            {data.filters.partner_types.map((pt) => (
              <button
                key={pt}
                type="button"
                onClick={() => {
                  setPartnerType(pt);
                  setPage(1);
                }}
                className={
                  partnerType === pt
                    ? "ui-focus rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground"
                    : "ui-focus rounded-full border border-border bg-background px-3 py-1 font-semibold text-foreground"
                }
              >
                {PARTNER_TYPE_LABELS[pt] ?? pt}
              </button>
            ))}
          </div>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <output>
          {loading
            ? "Memuat hasil pencarian..."
            : `Menampilkan ${data.items.length} dari ${data.total} hasil publik`}
        </output>
        <span>
          Halaman {data.page} dari {totalPages}
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {data.items.length === 0 ? (
        <Card className="grid justify-items-center gap-2 bg-background p-8 text-center">
          <p className="font-display text-base font-extrabold text-primary">
            Tidak ada hasil yang cocok
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            Coba kata kunci lebih umum atau atur ulang filter wilayah dan
            kategori.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((item) => (
            <Card
              key={`${item.kind}-${item.id}`}
              className="flex flex-col justify-between gap-3 bg-background p-5"
            >
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>{item.badge}</Badge>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {item.region && <span>{item.region}</span>}
                    {item.price !== null && item.kind === "workshop" && (
                      <span className="font-semibold text-primary">
                        {formatRupiah(item.price)}
                      </span>
                    )}
                    {item.rating !== null && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                        <Star
                          size={12}
                          aria-hidden="true"
                          className="text-amber-500"
                        />
                        {item.rating}
                      </span>
                    )}
                  </div>
                </div>
                <h2 className="font-display text-base font-extrabold text-primary">
                  {item.title}
                </h2>
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {item.summary}
                </p>
              </div>
              <div>
                <Link
                  href={item.href}
                  className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline"
                >
                  <span>Buka Halaman</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Navigasi halaman pencarian"
          className="flex items-center justify-center gap-3 pt-2"
        >
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="ui-focus min-h-11 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <span className="text-xs font-semibold text-muted-foreground">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="ui-focus min-h-11 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
