"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import {
  PARTNER_STATUS_LABELS,
  PARTNER_TYPES,
  PARTNER_TYPE_LABELS,
} from "@/features/partners/schemas";
import { PartnerFeedbackBanner, PartnerStatusBadge } from "./partner-ui";

interface PartnerProfileWorkspaceProps {
  readonly initialData: {
    readonly partner: {
      readonly id: string;
      readonly name: string;
      readonly type: string;
      readonly description: string;
      readonly status: string;
      readonly region: string;
      readonly expertise: string;
      readonly community_name: string;
      readonly experience_summary: string;
      readonly public_location: string;
      readonly public_contact: string;
      readonly is_demo: boolean;
    };
    readonly verifications: readonly {
      readonly id: string;
      readonly status: string;
      readonly has_document: boolean;
      readonly reviewed_at: string | null;
      readonly created_at: string;
    }[];
  };
}

export function PartnerProfileWorkspace({
  initialData,
}: PartnerProfileWorkspaceProps) {
  const { partner, verifications } = initialData;
  const [name, setName] = useState(partner.name);
  const [type, setType] = useState(
    PARTNER_TYPES.includes(partner.type as (typeof PARTNER_TYPES)[number])
      ? partner.type
      : "sanggar",
  );
  const [region, setRegion] = useState(partner.region);
  const [expertise, setExpertise] = useState(partner.expertise);
  const [description, setDescription] = useState(partner.description);
  const [communityName, setCommunityName] = useState(partner.community_name);
  const [experienceSummary, setExperienceSummary] = useState(
    partner.experience_summary,
  );
  const [publicLocation, setPublicLocation] = useState(partner.public_location);
  const [publicContact, setPublicContact] = useState(partner.public_contact);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initials =
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase("id") || "M";

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/partner/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          region,
          expertise,
          description,
          community_name: communityName,
          experience_summary: experienceSummary,
          public_location: publicLocation,
          public_contact: publicContact,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Profil mitra gagal diperbarui.");
        return;
      }
      setNotice(
        "Profil mitra berhasil disimpan dan otomatis tersinkronisasi ke halaman publik Pelaku Budaya.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan profil mitra.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <section className="partner-panel partner-panel-body">
        {/* Identity Header */}
        <div className="partner-profile-hero">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#a84627] text-base font-bold text-white"
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="grid min-w-0 gap-0.5">
              <h2 className="truncate font-display text-lg font-semibold text-[#faf8f3]">
                {name || "Profil Mitra"}
              </h2>
              <p className="text-xs text-[#c7d9d0]">
                {PARTNER_TYPE_LABELS[type] ?? type} · {region || "Indonesia"}
              </p>
            </div>
          </div>
          <Link
            href={`/pelaku-budaya/${partner.id}`}
            className="ui-focus partner-hero-btn-ghost"
          >
            Pratinjau Halaman Publik
            <ExternalLink size={13} aria-hidden="true" />
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-5">
          <div className="partner-form-section">
            <p className="partner-form-section-title">
              1. Identitas Lembaga &amp; Pelaku Budaya
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="partner-field">
                <label htmlFor="partner-name" className="partner-field-label">
                  Nama Pelaku Budaya / Organisasi
                </label>
                <input
                  id="partner-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="partner-input"
                />
              </div>
              <div className="partner-field">
                <label htmlFor="partner-type" className="partner-field-label">
                  Jenis Mitra
                </label>
                <select
                  id="partner-type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="partner-select"
                >
                  {PARTNER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PARTNER_TYPE_LABELS[t] ?? t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="partner-field">
                <label
                  htmlFor="partner-community"
                  className="partner-field-label"
                >
                  Komunitas / Sanggar (Opsional)
                </label>
                <input
                  id="partner-community"
                  type="text"
                  maxLength={150}
                  value={communityName}
                  onChange={(e) => setCommunityName(e.target.value)}
                  className="partner-input"
                />
              </div>
              <div className="partner-field">
                <label
                  htmlFor="partner-expertise"
                  className="partner-field-label"
                >
                  Bidang Keahlian Budaya
                </label>
                <input
                  id="partner-expertise"
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={expertise}
                  onChange={(e) => setExpertise(e.target.value)}
                  className="partner-input"
                />
              </div>
            </div>
          </div>

          <div className="partner-form-section">
            <p className="partner-form-section-title">
              2. Narasi &amp; Rekam Jejak
            </p>
            <div className="partner-field">
              <label
                htmlFor="partner-description"
                className="partner-field-label"
              >
                Deskripsi Singkat &amp; Misi Pelestarian
              </label>
              <textarea
                id="partner-description"
                required
                minLength={20}
                maxLength={2000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="partner-textarea"
              />
            </div>
            <div className="partner-field">
              <label
                htmlFor="partner-experience"
                className="partner-field-label"
              >
                Ringkasan Pengalaman (Opsional)
              </label>
              <input
                id="partner-experience"
                type="text"
                maxLength={500}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
                className="partner-input"
              />
            </div>
          </div>

          <div className="partner-form-section">
            <p className="partner-form-section-title">
              3. Lokasi &amp; Kontak Publik
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="partner-field">
                <label htmlFor="partner-region" className="partner-field-label">
                  Wilayah Utama
                </label>
                <input
                  id="partner-region"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="partner-input"
                />
              </div>
              <div className="partner-field">
                <label
                  htmlFor="partner-public-location"
                  className="partner-field-label"
                >
                  Alamat / Lokasi Publik (Opsional)
                </label>
                <input
                  id="partner-public-location"
                  type="text"
                  maxLength={200}
                  value={publicLocation}
                  onChange={(e) => setPublicLocation(e.target.value)}
                  className="partner-input"
                />
              </div>
            </div>
            <div className="partner-field">
              <label
                htmlFor="partner-public-contact"
                className="partner-field-label"
              >
                Kontak Publik Resmi (Opsional)
              </label>
              <input
                id="partner-public-contact"
                type="text"
                maxLength={200}
                value={publicContact}
                onChange={(e) => setPublicContact(e.target.value)}
                placeholder="Situs web atau media sosial resmi"
                className="partner-input"
              />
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

          <div className="border-t border-border pt-4">
            <button
              type="submit"
              disabled={saving}
              className="ui-focus partner-btn-primary"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
          </div>
        </form>
      </section>

      <aside className="grid content-start gap-4 lg:sticky lg:top-20">
        <div className="partner-panel partner-panel-body">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck size={18} aria-hidden="true" />
            <h2>Status Verifikasi Mitra</h2>
          </div>
          <PartnerStatusBadge
            status={partner.status}
            labelOverride={
              PARTNER_STATUS_LABELS[partner.status] ?? partner.status
            }
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Status verifikasi dan hak akses mitra dikelola secara eksklusif oleh
            Admin WARISAN untuk menjaga kredibilitas ekosistem budaya.
          </p>

          <div className="grid gap-2 border-t border-border pt-3">
            <p className="partner-mono text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
              Riwayat Verifikasi
            </p>
            {verifications.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum ada catatan dokumen verifikasi tambahan.
              </p>
            ) : (
              <ul className="grid gap-2" role="list">
                {verifications.map((v) => (
                  <li
                    key={v.id}
                    className="rounded-lg border border-border bg-surface-warm/70 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PartnerStatusBadge status={v.status} />
                      <span className="text-[11px] text-muted-foreground">
                        {v.has_document
                          ? "Lampiran tersimpan"
                          : "Tanpa lampiran"}
                      </span>
                    </div>
                    <p className="partner-mono mt-1.5 text-[11px] text-muted-foreground">
                      Diajukan: {v.created_at.slice(0, 10)}
                      {v.reviewed_at
                        ? ` · Ditinjau: ${v.reviewed_at.slice(0, 10)}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
