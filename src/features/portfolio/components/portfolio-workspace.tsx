"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatSkillLevelLabel,
  PORTFOLIO_DISCLAIMERS,
} from "@/features/portfolio/engine";
import type {
  PersonalPortfolioView,
  PortfolioVisibility,
  PortfolioWorkItemView,
  VerifiedSkillView,
} from "@/features/portfolio/schemas";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import type { ApplicationStatus } from "@/features/regeneration/schemas";
import { PortfolioWorkForm } from "./portfolio-work-form";

interface PortfolioWorkspaceProps {
  readonly initialPortfolio: PersonalPortfolioView;
}

type ActiveTab = "skills" | "works" | "learning" | "workshops" | "privacy";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function getSubmitLabel(mode: "create" | "edit", saving: boolean): string {
  if (saving) return "Menyimpan...";
  return mode === "edit" ? "Perbarui Pengaturan" : "Simpan Pengaturan";
}

function VerifiedSkillsSection({
  skills,
  selectedSkillId,
  onSelectSkill,
}: Readonly<{
  skills: readonly VerifiedSkillView[];
  selectedSkillId: string | null;
  onSelectSkill: (id: string | null) => void;
}>) {
  const selected = skills.find((s) => s.id === selectedSkillId) ?? null;

  return (
    <section aria-labelledby="tab-skills-heading" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="tab-skills-heading"
          className="font-display text-xl font-bold text-primary"
        >
          Keterampilan Tervalidasi (
          {skills.filter((s) => s.status === "valid").length})
        </h2>
        <Badge className="bg-primary text-primary-foreground">
          Sumber: Evaluasi Mentor Program Regenerasi
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {PORTFOLIO_DISCLAIMERS.verified_skill}
      </p>

      {skills.length === 0 ? (
        <Card className="grid gap-3 bg-surface-sage p-6">
          <h3 className="font-display text-base font-bold text-primary">
            Belum Ada Keterampilan Tervalidasi
          </h3>
          <p className="text-sm text-muted-foreground">
            Keterampilan tervalidasi hanya diterbitkan setelah Anda menuntaskan
            milestone Program Regenerasi dan memperoleh evaluasi{" "}
            <strong>Kompeten</strong> dari mentor berwenang.
          </p>
          <div>
            <Link
              href="/regenerasi"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Jelajahi Program Regenerasi
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {skills.map((skill) => {
            const isValid = skill.status === "valid";
            const isExpanded = selected?.id === skill.id;
            return (
              <Card key={skill.id} className="grid gap-3 bg-surface-sage p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    className={
                      isValid
                        ? "bg-primary text-primary-foreground"
                        : "bg-destructive text-white"
                    }
                  >
                    {isValid ? "Keterampilan Tervalidasi" : "Validasi Dicabut"}
                  </Badge>
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {formatSkillLevelLabel(skill.level)}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-primary">
                  {skill.skill_name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {skill.verification_statement}
                </p>
                <dl className="grid gap-1 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Budaya</dt>
                    <dd className="font-semibold">{skill.culture_name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Program</dt>
                    <dd className="font-semibold">{skill.program_title}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Mentor Validator</dt>
                    <dd className="font-semibold">{skill.mentor_name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Tanggal Validasi</dt>
                    <dd className="font-semibold">
                      {formatShortDate(skill.validated_at)}
                    </dd>
                  </div>
                </dl>
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectSkill(isExpanded ? null : skill.id)}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    {isExpanded
                      ? "Sembunyikan Detail"
                      : "Lihat Detail Validasi"}
                  </button>
                </div>
                {isExpanded && (
                  <div className="rounded-xl border border-border bg-background/80 p-3 text-xs text-muted-foreground">
                    <p className="font-semibold text-foreground">
                      Ringkasan Kompetensi
                    </p>
                    <p className="mt-1">
                      {skill.skill_description ??
                        "Keterampilan praktik budaya yang dinilai kompeten melalui seluruh milestone Program Regenerasi."}
                    </p>
                    <p className="mt-2">
                      Hasil Evaluasi:{" "}
                      <strong>Kompeten (Disetujui Mentor)</strong> · Catatan
                      internal mentor tetap terlindungi privasinya.
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function PortfolioWorkspace({
  initialPortfolio,
}: PortfolioWorkspaceProps) {
  const [portfolio, setPortfolio] = useState(initialPortfolio);
  const [activeTab, setActiveTab] = useState<ActiveTab>("skills");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioWorkItemView | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [visibilityInput, setVisibilityInput] = useState<PortfolioVisibility>(
    initialPortfolio.owner.portfolio_visibility,
  );
  const [bioInput, setBioInput] = useState(initialPortfolio.owner.bio ?? "");
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [banner, setBanner] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const isEmptyPortfolio =
    portfolio.stats.verified_skills_count === 0 &&
    portfolio.stats.cultural_works_count === 0 &&
    portfolio.stats.completed_lessons_count === 0 &&
    portfolio.stats.attended_workshops_count === 0 &&
    portfolio.regeneration_history.length === 0;

  async function refreshPortfolio() {
    const res = await fetch("/api/v1/portfolio/me", { cache: "no-store" });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { portfolio?: PersonalPortfolioView };
    } | null;
    if (res.ok && json?.success && json.data?.portfolio) {
      setPortfolio(json.data.portfolio);
    }
  }

  async function handleDeleteWork(itemId: string) {
    setDeletingId(itemId);
    setBanner(null);
    try {
      const res = await fetch(`/api/v1/portfolio/items/${itemId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setBanner({
          kind: "error",
          text: "Karya budaya gagal dihapus. Silakan coba lagi.",
        });
        return;
      }
      setConfirmDeleteId(null);
      setBanner({
        kind: "success",
        text: "Karya budaya berhasil dihapus. Bukti Program Regenerasi tetap terjaga.",
      });
      await refreshPortfolio();
    } catch {
      setBanner({
        kind: "error",
        text: "Gangguan jaringan saat menghapus karya budaya.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSavePrivacy(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSavingPrivacy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/v1/portfolio/visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio_visibility: visibilityInput,
          bio: bioInput.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.success) {
        setBanner({
          kind: "error",
          text:
            json?.error?.message ??
            "Gagal menyimpan pengaturan privasi portofolio.",
        });
        return;
      }

      setBanner({
        kind: "success",
        text:
          visibilityInput === "public"
            ? "Portofolio Anda kini dipublikasikan (opt-in). Hanya karya bertanda Publik dan ringkasan aman yang ditampilkan."
            : "Publikasi portofolio dicabut. Akses publik langsung dinonaktifkan.",
      });
      await refreshPortfolio();
    } catch {
      setBanner({
        kind: "error",
        text: "Gangguan jaringan saat memperbarui visibilitas portofolio.",
      });
    } finally {
      setSavingPrivacy(false);
    }
  }

  async function handleCopyPublicLink() {
    const fullUrl = `${globalThis.location.origin}${portfolio.owner.public_url}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setBanner({
        kind: "success",
        text: `Tautan portofolio publik disalin: ${fullUrl}`,
      });
    } catch {
      setBanner({
        kind: "success",
        text: `Tautan portofolio publik Anda: ${fullUrl}`,
      });
    }
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-4 rounded-2xl border border-border bg-surface-sage p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className={
                portfolio.owner.portfolio_visibility === "public"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground"
              }
            >
              {portfolio.owner.portfolio_visibility === "public"
                ? "Portofolio Publik (Opt-In)"
                : "Portofolio Privat (Default)"}
            </Badge>
            <Badge>Portofolio Keterampilan Budaya</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("works");
                setEditingItem(null);
                setShowCreateForm(true);
              }}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              + Tambah Karya Budaya
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("privacy")}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5"
            >
              Privasi & Publikasi
            </button>
          </div>
        </div>

        <div className="grid gap-1">
          <h1 className="stitch-display text-3xl font-extrabold text-primary">
            Portofolio {portfolio.owner.full_name}
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {portfolio.owner.bio ??
              "Dokumentasikan karya praktik budaya mandiri, pantau keterampilan yang divalidasi mentor Program Regenerasi, pencapaian belajar bahasa daerah, serta partisipasi workshop terverifikasi."}
          </p>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Keterampilan Tervalidasi
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.verified_skills_count}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Karya Budaya
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.cultural_works_count}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Regenerasi Selesai
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.completed_regeneration_count}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pelajaran Bahasa & XP
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.completed_lessons_count}{" "}
              <span className="text-xs font-semibold text-muted-foreground">
                ({portfolio.stats.total_xp} XP)
              </span>
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Workshop Dihadiri
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.attended_workshops_count}
            </dd>
          </div>
        </dl>
      </header>

      {banner && (
        <output
          className={`block rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.kind === "success"
              ? "border-emerald-600/40 bg-emerald-50 text-emerald-950"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          {banner.text}
        </output>
      )}

      {isEmptyPortfolio && (
        <Card className="grid gap-3 border-primary/25 bg-primary/5 p-6">
          <h2 className="font-display text-lg font-bold text-primary">
            Mulai Bangun Portofolio Budaya Anda
          </h2>
          <p className="text-sm text-muted-foreground">
            Portofolio Anda masih kosong — kami tidak pernah mengisi pencapaian
            palsu. Mulai perjalanan pelestarian Anda melalui salah satu jalur
            berikut atau unggah dokumentasi karya mandiri Anda:
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/regenerasi"
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Jelajahi Program Regenerasi
            </Link>
            <Link
              href="/belajar-bahasa"
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary"
            >
              Mulai Belajar Bahasa Daerah
            </Link>
            <Link
              href="/workshop"
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground"
            >
              Temukan Katalog Workshop
            </Link>
          </div>
        </Card>
      )}

      <nav
        aria-label="Bagian portofolio keterampilan"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            ["skills", "Keterampilan & Regenerasi"],
            ["works", `Karya Budaya (${portfolio.cultural_works.length})`],
            ["learning", "Pencapaian Pembelajaran"],
            ["workshops", "Partisipasi Budaya"],
            ["privacy", "Privasi & Publikasi"],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            aria-pressed={activeTab === tabKey}
            onClick={() => setActiveTab(tabKey)}
            className={`ui-focus min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              activeTab === tabKey
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-surface-sage text-foreground hover:bg-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "skills" && (
        <div className="grid gap-6">
          <VerifiedSkillsSection
            skills={portfolio.verified_skills}
            selectedSkillId={selectedSkillId}
            onSelectSkill={setSelectedSkillId}
          />

          <section
            aria-labelledby="regen-history-heading"
            className="grid gap-3"
          >
            <h2
              id="regen-history-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Riwayat Program Regenerasi (
              {portfolio.regeneration_history.length})
            </h2>
            {portfolio.regeneration_history.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada riwayat pendaftaran Program Regenerasi.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {portfolio.regeneration_history.map((item) => (
                  <Card
                    key={item.application_id}
                    className="grid gap-2 bg-surface-sage p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {item.region} · {item.mentor_name}
                      </span>
                      <Badge>
                        {APPLICATION_STATUS_LABELS[
                          item.status as ApplicationStatus
                        ] ?? item.status}
                      </Badge>
                    </div>
                    <h3 className="font-display text-base font-bold text-primary">
                      {item.program_title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Milestone disetujui: {item.approved_milestones}/
                      {item.total_milestones} ({item.progress_percent}%)
                    </p>
                    <Link
                      href={`/regenerasi/aplikasi/${item.application_id}`}
                      className="ui-focus text-xs font-semibold text-primary underline"
                    >
                      Buka Detail Program Regenerasi
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "works" && (
        <section aria-labelledby="works-heading" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="works-heading"
                className="font-display text-xl font-bold text-primary"
              >
                Galeri Karya Budaya ({portfolio.cultural_works.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                {PORTFOLIO_DISCLAIMERS.cultural_work}
              </p>
            </div>
            {!showCreateForm && !editingItem && (
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                + Tambah Karya Budaya
              </button>
            )}
          </div>

          {showCreateForm && (
            <PortfolioWorkForm
              mode="create"
              cultures={portfolio.available_cultures}
              onSaved={async () => {
                setShowCreateForm(false);
                setBanner({
                  kind: "success",
                  text: "Karya budaya mandiri berhasil ditambahkan ke portofolio Anda.",
                });
                await refreshPortfolio();
              }}
              onCancel={() => setShowCreateForm(false)}
            />
          )}

          {editingItem && (
            <PortfolioWorkForm
              mode="edit"
              initialItem={editingItem}
              cultures={portfolio.available_cultures}
              onSaved={async () => {
                setEditingItem(null);
                setBanner({
                  kind: "success",
                  text: "Perubahan karya budaya berhasil disimpan.",
                });
                await refreshPortfolio();
              }}
              onCancel={() => setEditingItem(null)}
            />
          )}

          {portfolio.cultural_works.length === 0 ? (
            <Card className="grid gap-2 bg-surface-sage p-6">
              <h3 className="font-display text-base font-bold text-primary">
                Belum Ada Karya Budaya
              </h3>
              <p className="text-sm text-muted-foreground">
                Unggah latihan batik, dokumentasi musik tradisional, miniatur
                kriya, atau refleksi pembelajaran budaya Anda sebagai Karya
                Mandiri.
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {portfolio.cultural_works.map((work) => (
                <Card key={work.id} className="grid gap-3 bg-surface-sage p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge>Karya Mandiri</Badge>
                      <Badge
                        className={
                          work.visibility === "public"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        }
                      >
                        {work.visibility === "public" ? "Publik" : "Privat"}
                      </Badge>
                    </div>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {work.culture_name}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-primary">
                    {work.title}
                  </h3>
                  <p className="text-sm text-foreground">{work.description}</p>

                  {work.media_signed_url && work.media_kind === "image" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={work.media_signed_url}
                      alt={`Lampiran media karya ${work.title}`}
                      className="max-h-56 w-full rounded-xl border border-border object-cover"
                    />
                  )}
                  {work.media_signed_url && work.media_kind === "pdf" && (
                    <a
                      href={work.media_signed_url}
                      target="_blank"
                      rel="noreferrer"
                      className="ui-focus text-xs font-semibold text-primary underline"
                    >
                      Buka Dokumen PDF Lampiran (Tautan Bertanda Tangan 5 Menit)
                    </a>
                  )}

                  <dl className="grid gap-1 text-xs text-muted-foreground">
                    {work.category_label && (
                      <div>
                        <dt className="inline font-semibold">Kategori: </dt>
                        <dd className="inline">{work.category_label}</dd>
                      </div>
                    )}
                    {work.created_date && (
                      <div>
                        <dt className="inline font-semibold">Tanggal: </dt>
                        <dd className="inline">{work.created_date}</dd>
                      </div>
                    )}
                    {work.learning_context && (
                      <div>
                        <dt className="inline font-semibold">Konteks: </dt>
                        <dd className="inline">{work.learning_context}</dd>
                      </div>
                    )}
                    {work.attribution && (
                      <div>
                        <dt className="inline font-semibold">Atribusi: </dt>
                        <dd className="inline">{work.attribution}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateForm(false);
                        setEditingItem(work);
                      }}
                      className="ui-focus text-xs font-semibold text-primary underline"
                    >
                      Edit Karya
                    </button>
                    {confirmDeleteId === work.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-destructive">
                          Yakin hapus karya ini?
                        </span>
                        <button
                          type="button"
                          disabled={deletingId === work.id}
                          onClick={() => handleDeleteWork(work.id)}
                          className="ui-focus rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-white"
                        >
                          {deletingId === work.id
                            ? "Menghapus..."
                            : "Konfirmasi Hapus"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="ui-focus text-xs underline"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(work.id)}
                        className="ui-focus text-xs font-semibold text-destructive underline"
                      >
                        Hapus Karya
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "learning" && (
        <section aria-labelledby="learning-heading" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="learning-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Pencapaian Pembelajaran Bahasa Daerah
            </h2>
            <Badge>
              {portfolio.learning.total_xp} XP · Streak{" "}
              {portfolio.learning.current_streak} hari
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {portfolio.learning.disclaimer}
          </p>

          {portfolio.learning.courses.length === 0 ? (
            <Card className="grid gap-3 bg-surface-sage p-6">
              <p className="text-sm text-muted-foreground">
                Belum ada progres pembelajaran bahasa daerah yang tercatat.
              </p>
              <div>
                <Link
                  href="/belajar-bahasa"
                  className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  Mulai Belajar Bahasa Daerah
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {portfolio.learning.courses.map((course) => (
                <Card
                  key={course.course_id}
                  className="grid gap-2 bg-surface-sage p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge>Pencapaian Pembelajaran</Badge>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {course.region}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-primary">
                    {course.language_name}
                  </h3>
                  <p className="text-sm font-medium text-foreground">
                    {course.achievement_label}
                  </p>
                  <progress
                    aria-label={`Progres ${course.language_name}`}
                    value={course.progress_percent}
                    max={100}
                    className="h-2 w-full overflow-hidden rounded-full accent-primary"
                  />
                  <p className="text-xs text-muted-foreground">
                    {course.completed_lessons}/{course.total_lessons} pelajaran
                    · {course.completed_units}/{course.total_units} unit (
                    {course.progress_percent}%)
                  </p>
                  <Link
                    href={`/belajar-bahasa/${course.language_slug}`}
                    className="ui-focus text-xs font-semibold text-primary underline"
                  >
                    Lanjutkan Pembelajaran
                  </Link>
                </Card>
              ))}
            </div>
          )}

          {portfolio.learning.achievements.some((a) => a.earned) && (
            <Card className="grid gap-3 bg-surface-sage p-5">
              <h3 className="font-display text-base font-bold text-primary">
                Lencana Pembelajaran Tercapai
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {portfolio.learning.achievements
                  .filter((a) => a.earned)
                  .map((ach) => (
                    <div
                      key={ach.id}
                      className="rounded-xl border border-border bg-background/80 p-3"
                    >
                      <p className="text-sm font-bold text-primary">
                        {ach.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ach.description}
                      </p>
                    </div>
                  ))}
              </div>
            </Card>
          )}
        </section>
      )}

      {activeTab === "workshops" && (
        <section aria-labelledby="workshops-heading" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="workshops-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Partisipasi Budaya — Workshop Terverifikasi (
              {portfolio.workshop_participation.attended.length})
            </h2>
            <Badge>Hanya Kehadiran Check-in Nyata</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {portfolio.workshop_participation.disclaimer}
          </p>

          {portfolio.workshop_participation.attended.length === 0 ? (
            <Card className="grid gap-3 bg-surface-sage p-6">
              <h3 className="font-display text-base font-bold text-primary">
                Belum Ada Kehadiran Workshop Terverifikasi
              </h3>
              <p className="text-sm text-muted-foreground">
                Hanya sesi Katalog Workshop yang sudah diverifikasi kehadiran
                (check-in Mitra) yang tercatat sebagai Partisipasi Budaya.
                Reservasi belum dibayar atau belum check-in tidak dihitung
                sebagai kehadiran.
              </p>
              <div>
                <Link
                  href="/workshop"
                  className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  Jelajahi Katalog Workshop
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {portfolio.workshop_participation.attended.map((item) => (
                <Card
                  key={item.booking_id}
                  className="grid gap-2 bg-surface-sage p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className="bg-primary text-primary-foreground">
                      {item.verification_label}
                    </Badge>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {item.workshop_region}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-primary">
                    {item.workshop_title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Penyelenggara: {item.organizer_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tanggal Sesi: {formatShortDate(item.starts_at)}
                    {item.checked_in_at
                      ? ` · Check-in: ${formatShortDate(item.checked_in_at)}`
                      : ""}
                  </p>
                </Card>
              ))}
            </div>
          )}

          {portfolio.workshop_participation.other_reservations.length > 0 && (
            <Card className="grid gap-2 bg-surface-sage/50 p-4">
              <h3 className="font-display text-sm font-bold text-foreground">
                Reservasi Lain (Belum Dihitung Sebagai Kehadiran:{" "}
                {portfolio.workshop_participation.other_reservations.length})
              </h3>
              <ul className="grid gap-1 text-xs text-muted-foreground">
                {portfolio.workshop_participation.other_reservations.map(
                  (item) => (
                    <li key={item.booking_id}>
                      {item.workshop_title} ({formatShortDate(item.starts_at)})
                      — <strong>{item.verification_label}</strong>
                    </li>
                  ),
                )}
              </ul>
            </Card>
          )}
        </section>
      )}

      {activeTab === "privacy" && (
        <section aria-labelledby="privacy-heading" className="grid gap-5">
          <Card className="grid gap-4 bg-surface-sage p-5">
            <h2
              id="privacy-heading"
              className="font-display text-xl font-bold text-primary"
            >
              Kontrol Privasi & Publikasi Portofolio (Opt-In)
            </h2>
            <p className="text-xs text-muted-foreground">
              Secara default, portofolio Anda bersifat <strong>Privat</strong>.
              Memublikasikan portofolio hanya menampilkan nama tampilan,
              biografi singkat, keterampilan tervalidasi, ringkasan pembelajaran
              & workshop dihadiri, serta Karya Budaya yang Anda tandai{" "}
              <strong>Publik</strong>. Email, bukti praktik privat Program
              Regenerasi, catatan mentor, dan data transaksi tidak pernah
              ditampilkan.
            </p>

            <form onSubmit={handleSavePrivacy} className="grid gap-4">
              <fieldset className="grid gap-2">
                <legend className="text-xs font-semibold text-foreground">
                  Status Visibilitas Portofolio
                </legend>
                <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <input
                    id="portfolio-visibility-private"
                    type="radio"
                    name="portfolio_visibility"
                    value="private"
                    checked={visibilityInput === "private"}
                    onChange={() => setVisibilityInput("private")}
                    className="mt-1 size-4 cursor-pointer accent-primary"
                  />
                  <label
                    htmlFor="portfolio-visibility-private"
                    className="grid cursor-pointer gap-0.5 text-sm"
                  >
                    <strong className="text-primary">Privat (Default)</strong>
                    <span className="text-xs text-muted-foreground">
                      Hanya dapat dilihat oleh Anda. Tautan publik dan API
                      publik mengembalikan 404.
                    </span>
                  </label>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <input
                    id="portfolio-visibility-public"
                    type="radio"
                    name="portfolio_visibility"
                    value="public"
                    checked={visibilityInput === "public"}
                    onChange={() => setVisibilityInput("public")}
                    className="mt-1 size-4 cursor-pointer accent-primary"
                  />
                  <label
                    htmlFor="portfolio-visibility-public"
                    className="grid cursor-pointer gap-0.5 text-sm"
                  >
                    <strong className="text-primary">
                      Publik (Opt-In — Dapat Dibagikan)
                    </strong>
                    <span className="text-xs text-muted-foreground">
                      Menampilkan proyeksi publik aman pada tautan{" "}
                      <code>{portfolio.owner.public_url}</code> tanpa hak
                      sunting dan dapat dicabut kapan saja.
                    </span>
                  </label>
                </div>
              </fieldset>

              <label className="grid gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Biografi Singkat Portofolio (Opsional)
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Perkenalkan minat budaya dan perjalanan pelestarian Anda (jangan cantumkan nomor telepon atau alamat rumah)."
                  className="ui-focus rounded-xl border border-border bg-background p-3 text-sm"
                />
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={savingPrivacy}
                  className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
                >
                  {getSubmitLabel("edit", savingPrivacy)}
                </button>
                {portfolio.owner.portfolio_visibility === "public" && (
                  <>
                    <Link
                      href={portfolio.owner.public_url}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full border border-primary px-5 text-sm font-semibold text-primary hover:bg-primary/5"
                    >
                      Buka Halaman Portofolio Publik
                    </Link>
                    <button
                      type="button"
                      onClick={handleCopyPublicLink}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground"
                    >
                      Salin Tautan Publik
                    </button>
                  </>
                )}
              </div>
            </form>
          </Card>

          <Card className="grid gap-2 bg-surface-sage/50 p-5">
            <h3 className="font-display text-base font-bold text-primary">
              Pratinjau Proyeksi Publik
            </h3>
            <p className="text-xs text-muted-foreground">
              Saat status <strong>Publik</strong> aktif, pengunjung akan
              melihat: <strong>{portfolio.stats.verified_skills_count}</strong>{" "}
              keterampilan tervalidasi,{" "}
              <strong>{portfolio.stats.public_works_count}</strong> karya budaya
              bertanda Publik (dari {portfolio.stats.cultural_works_count}{" "}
              total), <strong>{portfolio.stats.completed_lessons_count}</strong>{" "}
              pelajaran bahasa selesai, dan{" "}
              <strong>{portfolio.stats.attended_workshops_count}</strong>{" "}
              workshop dihadiri. Media karya publik memakai tautan bertanda
              tangan berumur pendek (5 menit); mencabut publikasi langsung
              menolak akses publik baru namun tidak dapat menghapus berkas yang
              sudah diunduh pihak lain sebelumnya.
            </p>
          </Card>
        </section>
      )}
    </div>
  );
}
