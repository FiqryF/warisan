"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/surfaces";
import {
  PARTNER_TYPES,
  PARTNER_TYPE_LABELS,
  type OwnPartnerApplicationStatus,
} from "@/features/partners/schemas";

interface PartnerApplicationWorkspaceProps {
  readonly initialPartnerApplication:
    OwnPartnerApplicationStatus | null | undefined;
}

const VERIFICATION_STEPS = [
  {
    index: "01",
    title: "Lengkapi Profil & Dokumen",
    body: "Isi identitas sanggar, komunitas, atau praktisi beserta bidang keahlian budaya dan dokumen pendukung privat (opsional).",
  },
  {
    index: "02",
    title: "Verifikasi Administrator",
    body: "Tim Administrator WARISAN meninjau keabsahan pengajuan secara manual. Dokumen disimpan di bucket privat terisolasi.",
  },
  {
    index: "03",
    title: "Aktivasi Dashboard Mitra",
    body: "Setelah disetujui, peran akun Anda ditingkatkan menjadi Mitra Budaya untuk mengelola Workshop dan Program Regenerasi.",
  },
] as const;

export function PartnerApplicationWorkspace({
  initialPartnerApplication,
}: PartnerApplicationWorkspaceProps) {
  const [partnerApp, setPartnerApp] = useState(initialPartnerApplication);
  const [partnerName, setPartnerName] = useState("");
  const [partnerType, setPartnerType] =
    useState<(typeof PARTNER_TYPES)[number]>("sanggar");
  const [partnerRegion, setPartnerRegion] = useState("");
  const [partnerExpertise, setPartnerExpertise] = useState("");
  const [partnerDescription, setPartnerDescription] = useState("");
  const [submittingPartner, setSubmittingPartner] = useState(false);
  const [partnerNotice, setPartnerNotice] = useState<string | null>(null);
  const [partnerError, setPartnerError] = useState<string | null>(null);

  const partnerDocRef = useRef<HTMLInputElement>(null);
  const needsVerification =
    partnerApp?.status === "pending" && !partnerApp.verification_status;

  async function handleSubmitPartner(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmittingPartner(true);
    setPartnerError(null);
    setPartnerNotice(null);
    try {
      const fd = new FormData();
      fd.append("name", partnerName.trim());
      fd.append("type", partnerType);
      fd.append("region", partnerRegion.trim());
      fd.append("expertise", partnerExpertise.trim());
      fd.append("description", partnerDescription.trim());
      const docFile = partnerDocRef.current?.files?.[0];
      if (docFile) fd.append("document", docFile);

      const res = await fetch("/api/v1/partners/applications", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: OwnPartnerApplicationStatus;
        error?: { message?: string };
        request_id?: string;
      } | null;
      if (!res.ok || !json?.success || !json.data) {
        const message =
          json?.error?.message ?? "Pengajuan mitra gagal dikirim.";
        setPartnerError(
          res.status >= 500 && json?.request_id
            ? `${message} ID permintaan ${json.request_id}.`
            : message,
        );
        return;
      }
      setPartnerApp(json.data);
      setPartnerNotice(
        "Pengajuan Mitra Budaya diterima dan menunggu verifikasi Administrator.",
      );
    } catch {
      setPartnerError("Gangguan jaringan saat mengirim pengajuan mitra.");
    } finally {
      setSubmittingPartner(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)] lg:items-start lg:gap-10">
      {/* Kolom Utama: Status & Formulir Pengajuan */}
      <section className="grid min-w-0 gap-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="grid gap-1 border-b border-[var(--border-hairline)] pb-5">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
            Formulir Pengajuan Resmi
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--ink-primary)]">
            Identitas &amp; Pengalaman Pelaku Budaya
          </h2>
          <p className="text-sm leading-6 text-[var(--ink-secondary)]">
            Isi informasi sanggar, komunitas, atau praktisi budaya Anda secara
            akurat untuk ditinjau oleh Administrator WARISAN.
          </p>
        </div>

        {partnerNotice && (
          <output className="block rounded-lg border border-[var(--accent-forest)]/30 bg-[var(--bg-subtle)] px-4 py-3 text-sm font-medium text-[var(--accent-forest)]">
            {partnerNotice}
          </output>
        )}
        {partnerError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            {partnerError}
          </div>
        )}

        {partnerApp === undefined && (
          <output className="block rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-sm text-[var(--ink-secondary)]">
            Status pengajuan belum dapat dimuat. Muat ulang halaman untuk
            memeriksanya.
          </output>
        )}

        {partnerApp && (
          <div className="grid gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-medium text-[var(--ink-primary)]">
                {partnerApp.name}
              </h3>
              <Badge className="bg-[var(--accent-forest)] text-[#faf8f3]">
                <CheckCircle2 size={12} aria-hidden="true" className="mr-1.5" />
                {needsVerification
                  ? "Antrean belum dibuat"
                  : partnerApp.status_label}
              </Badge>
            </div>
            <p className="font-mono text-xs text-[var(--ink-secondary)]">
              {partnerApp.type_label} · {partnerApp.region} ·{" "}
              {partnerApp.expertise}
            </p>
            {partnerApp.description && (
              <p className="text-sm leading-6 text-[var(--ink-primary)]">
                {partnerApp.description}
              </p>
            )}
            <p className="border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
              Dokumen verifikasi privat:{" "}
              <strong className="text-[var(--ink-primary)]">
                {partnerApp.has_verification_document
                  ? "Terlampir aman di bucket privat"
                  : "Belum dilampirkan"}
              </strong>
              . Perubahan peran menjadi Mitra hanya dilakukan setelah verifikasi
              Administrator.
            </p>
            {partnerApp.status === "pending" && !needsVerification && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ui-focus w-fit text-sm font-semibold text-[var(--accent-forest)] underline underline-offset-4 hover:text-[var(--accent-forest-hover)]"
              >
                Periksa status terbaru
              </button>
            )}
          </div>
        )}

        {needsVerification && (
          <p className="text-sm text-[var(--ink-secondary)]">
            Kirim ulang formulir untuk melanjutkan pengajuan yang tersimpan.
            Lampirkan kembali dokumen jika diperlukan.
          </p>
        )}

        {(partnerApp === null ||
          partnerApp?.status === "rejected" ||
          needsVerification) && (
          <form
            onSubmit={(e) => void handleSubmitPartner(e)}
            className="grid gap-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Nama Sanggar / Komunitas / Praktisi</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Contoh: Sanggar Tari Gayo Lestari"
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Jenis Pelaku Budaya</span>
                <select
                  value={partnerType}
                  onChange={(e) =>
                    setPartnerType(
                      e.target.value as (typeof PARTNER_TYPES)[number],
                    )
                  }
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                >
                  {PARTNER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PARTNER_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Wilayah / Provinsi</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={partnerRegion}
                  onChange={(e) => setPartnerRegion(e.target.value)}
                  placeholder="Contoh: DI Yogyakarta"
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Bidang Keahlian Budaya</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={partnerExpertise}
                  onChange={(e) => setPartnerExpertise(e.target.value)}
                  placeholder="Contoh: Batik Tulis & Pewarna Alam"
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                />
              </label>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <span>Deskripsi Singkat &amp; Pengalaman (min. 20 karakter)</span>
              <textarea
                rows={4}
                required
                minLength={20}
                maxLength={1500}
                value={partnerDescription}
                onChange={(e) => setPartnerDescription(e.target.value)}
                placeholder="Jelaskan profil sanggar/komunitas, kiprah pelestarian, dan program yang ingin diselenggarakan di WARISAN."
                className="ui-focus rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
              />
            </label>

            <label className="grid gap-2 rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs font-semibold text-[var(--ink-primary)]">
              <span className="flex items-center gap-2">
                <FileText size={15} aria-hidden="true" />
                Dokumen Pendukung Privat (Opsional — PDF, JPEG, PNG maks. 5 MB)
              </span>
              <input
                ref={partnerDocRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                className="ui-focus text-xs font-normal text-[var(--ink-secondary)] file:mr-3 file:rounded-full file:border-0 file:bg-[var(--bg-subtle)] file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--accent-forest)] hover:file:bg-[#e4dfd4]"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submittingPartner}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-[var(--accent-forest)] px-6 text-sm font-semibold text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)] disabled:opacity-50"
              >
                {submittingPartner
                  ? "Mengirim Pengajuan..."
                  : "Ajukan Menjadi Mitra Budaya"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Kolom Samping: Alur Verifikasi & Privasi */}
      <aside className="grid gap-6">
        <section className="grid gap-4 rounded-lg border border-[var(--border-hairline)] border-t-2 border-t-[var(--accent-forest)] bg-[var(--bg-surface)] p-6">
          <h2 className="font-serif text-lg font-medium text-[var(--ink-primary)]">
            Alur Verifikasi Mitra
          </h2>
          <ol className="grid gap-4">
            {VERIFICATION_STEPS.map((step) => (
              <li
                key={step.index}
                className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-t border-[var(--border-hairline)] pt-4 first:border-t-0 first:pt-0"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-[#9a3918]">
                  {step.index}
                </span>
                <div className="grid gap-1">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    {step.title}
                  </p>
                  <p className="text-xs leading-5 text-[var(--ink-secondary)]">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
            <ShieldCheck
              size={16}
              aria-hidden="true"
              className="text-[var(--accent-forest)]"
            />
            <span>Keamanan &amp; Privasi Dokumen</span>
          </div>
          <p className="text-xs leading-5 text-[var(--ink-secondary)]">
            Berkas verifikasi disimpan pada penyimpanan privat terenkripsi dan
            hanya diakses oleh Administrator melalui tautan sementara untuk
            keperluan validasi.
          </p>
          <Link
            href="/pelaku-budaya"
            className="ui-focus inline-flex min-h-10 w-fit items-center gap-1.5 text-xs font-semibold text-[var(--accent-forest)] underline underline-offset-4 hover:text-[var(--accent-forest-hover)]"
          >
            <span>Lihat Direktori Pelaku Budaya Terverifikasi</span>
          </Link>
        </section>
      </aside>
    </div>
  );
}
