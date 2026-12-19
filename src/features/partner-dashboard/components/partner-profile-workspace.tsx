"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  PARTNER_STATUS_LABELS,
  PARTNER_TYPES,
  PARTNER_TYPE_LABELS,
} from "@/features/partners/schemas";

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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="grid gap-5 bg-background p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-primary">
            Informasi Profil Publik Mitra
          </h2>
          <Link
            href={`/pelaku-budaya/${partner.id}`}
            className="ui-focus inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline"
          >
            Pratinjau Halaman Publik
            <ExternalLink size={13} aria-hidden="true" />
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label
                htmlFor="partner-name"
                className="text-sm font-semibold text-foreground"
              >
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
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="partner-type"
                className="text-sm font-semibold text-foreground"
              >
                Jenis Mitra
              </label>
              <select
                id="partner-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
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
            <div className="grid gap-1.5">
              <label
                htmlFor="partner-region"
                className="text-sm font-semibold text-foreground"
              >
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
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="partner-expertise"
                className="text-sm font-semibold text-foreground"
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
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="partner-description"
              className="text-sm font-semibold text-foreground"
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
              className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label
                htmlFor="partner-community"
                className="text-sm font-semibold text-foreground"
              >
                Komunitas / Sanggar (Opsional)
              </label>
              <input
                id="partner-community"
                type="text"
                maxLength={150}
                value={communityName}
                onChange={(e) => setCommunityName(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="partner-public-location"
                className="text-sm font-semibold text-foreground"
              >
                Lokasi Publik (Opsional)
              </label>
              <input
                id="partner-public-location"
                type="text"
                maxLength={200}
                value={publicLocation}
                onChange={(e) => setPublicLocation(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label
                htmlFor="partner-experience"
                className="text-sm font-semibold text-foreground"
              >
                Ringkasan Pengalaman (Opsional)
              </label>
              <input
                id="partner-experience"
                type="text"
                maxLength={500}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div className="grid gap-1.5">
              <label
                htmlFor="partner-public-contact"
                className="text-sm font-semibold text-foreground"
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
                className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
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

          <div>
            <button
              type="submit"
              disabled={saving}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
          </div>
        </form>
      </Card>

      <aside className="grid content-start gap-4">
        <Card className="grid gap-3 bg-surface-sage p-5">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck size={18} aria-hidden="true" />
            <h2 className="font-display text-base font-bold">
              Status Verifikasi Mitra
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              {PARTNER_STATUS_LABELS[partner.status] ?? partner.status}
            </Badge>
            {partner.is_demo && (
              <Badge className="border border-border bg-background text-primary">
                Mitra Demonstrasi
              </Badge>
            )}
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Status verifikasi dan peran akun dikelola secara eksklusif oleh
            Admin WARISAN. Mitra tidak dapat mengubah status verifikasi atau
            menghapus riwayat audit secara mandiri.
          </p>

          {verifications.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada catatan dokumen verifikasi tambahan.
            </p>
          ) : (
            <ul className="grid gap-2 pt-1">
              {verifications.map((v) => (
                <li
                  key={v.id}
                  className="rounded-lg border border-border bg-background p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-primary">
                      Status: {v.status}
                    </span>
                    <span className="text-muted-foreground">
                      {v.has_document
                        ? "Dokumen privat tersimpan"
                        : "Tanpa lampiran"}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Diajukan: {v.created_at.slice(0, 10)}
                    {v.reviewed_at
                      ? ` · Ditinjau: ${v.reviewed_at.slice(0, 10)}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
