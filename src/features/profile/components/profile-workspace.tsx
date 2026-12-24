"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Award,
  Bell,
  Bookmark,
  Camera,
  CheckCircle2,
  CreditCard,
  Handshake,
  KeyRound,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { AuthForm } from "@/features/auth/components/form";
import { userRoutes } from "@/config/user-navigation";
import type { UserProfileOverview } from "../server/service";
import {
  PARTNER_TYPES,
  PARTNER_TYPE_LABELS,
  type OwnPartnerApplicationStatus,
} from "@/features/partners/schemas";

interface ProfileWorkspaceProps {
  readonly email: string;
  readonly profile: {
    readonly id: string;
    readonly full_name: string;
    readonly role: string;
    readonly account_status: string;
    readonly bio: string | null;
    readonly avatar_path: string | null;
    readonly portfolio_visibility: "private" | "public";
  };
  readonly overview: UserProfileOverview;
  readonly initialPartnerApplication:
    OwnPartnerApplicationStatus | null | undefined;
}

export function ProfileWorkspace({
  email,
  profile,
  overview,
  initialPartnerApplication,
}: ProfileWorkspaceProps) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [domicile, setDomicile] = useState(overview.preferences.domicile ?? "");
  const [interestsText, setInterestsText] = useState(
    (overview.preferences.cultural_interests ?? []).join(", "),
  );
  const [emailNotifications, setEmailNotifications] = useState(
    overview.preferences.email_notifications ?? true,
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    overview.avatar_url,
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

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

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const partnerDocRef = useRef<HTMLInputElement>(null);
  const needsVerification =
    partnerApp?.status === "pending" && !partnerApp.verification_status;

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      const interests = interestsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const res = await fetch("/api/v1/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          bio: bio.trim() || null,
          privacy_settings: {
            show_portfolio: overview.portfolio_visibility === "public",
            domicile: domicile.trim() || null,
            cultural_interests: interests,
            email_notifications: emailNotifications,
          },
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setProfileError(
          json?.error?.message ?? "Profil belum dapat diperbarui saat ini.",
        );
        return;
      }
      setProfileNotice("Perubahan profil berhasil disimpan.");
    } catch {
      setProfileError("Gangguan jaringan saat menyimpan profil.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/v1/profiles/me/avatar", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { avatar_url: string | null };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setProfileError(
          json?.error?.message ??
            "Foto profil tidak valid atau gagal diunggah.",
        );
        return;
      }
      setAvatarUrl(json.data?.avatar_url ?? null);
      setProfileNotice("Foto profil berhasil diperbarui.");
    } catch {
      setProfileError("Gangguan jaringan saat mengunggah foto profil.");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      const res = await fetch("/api/v1/profiles/me/avatar", {
        method: "DELETE",
      });
      if (!res.ok) {
        setProfileError("Foto profil gagal dihapus.");
        return;
      }
      setAvatarUrl(null);
      setProfileNotice("Foto profil berhasil dihapus.");
    } catch {
      setProfileError("Gangguan jaringan saat menghapus foto profil.");
    } finally {
      setUploadingAvatar(false);
    }
  }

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

  const joinedLabel = overview.joined_at
    ? new Date(overview.joined_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <div className="grid min-w-0 gap-6">
      {/* Ringkasan Identitas & Foto Profil */}
      <Card className="grid gap-5 bg-surface-sage p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-background text-primary">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={`Foto profil ${fullName}`}
                width={80}
                height={80}
                unoptimized
                className="size-full object-cover"
              />
            ) : (
              <UserIcon size={32} aria-hidden="true" />
            )}
          </div>
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-extrabold text-primary break-words">
                {fullName}
              </h2>
              <Badge>{profile.role}</Badge>
              <Badge className="bg-emerald-100 text-emerald-950">
                {profile.account_status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground break-all">{email}</p>
            <p className="text-xs text-muted-foreground">
              Bergabung sejak: {joinedLabel}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleAvatarChange(e)}
              className="sr-only"
              id="avatar-upload-input"
            />
            <label
              htmlFor="avatar-upload-input"
              className="ui-focus inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Camera size={15} aria-hidden="true" />
              <span>
                {uploadingAvatar ? "Mengunggah..." : "Unggah Foto (Maks 2 MB)"}
              </span>
            </label>
            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => void handleRemoveAvatar()}
                className="ui-focus inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Hapus Foto</span>
              </button>
            )}
          </div>
        </div>

        <dl className="user-profile-data">
          <div>
            <dt>Nama</dt>
            <dd>{fullName}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt>Peran</dt>
            <dd>{profile.role}</dd>
          </div>
          <div>
            <dt>Status akun</dt>
            <dd>{profile.account_status}</dd>
          </div>
          <div>
            <dt>Portofolio Keterampilan</dt>
            <dd>
              {overview.portfolio_visibility === "public" ? "Publik" : "Privat"}{" "}
              · {overview.stats.verified_skills_count} keterampilan tervalidasi
              · {overview.stats.cultural_works_count} karya budaya
            </dd>
          </div>
        </dl>
      </Card>

      {/* Ringkasan Aktivitas Aktual */}
      <section
        aria-labelledby="ringkasan-aktivitas-heading"
        className="grid gap-3"
      >
        <h2
          id="ringkasan-aktivitas-heading"
          className="font-display text-lg font-extrabold text-primary"
        >
          Ringkasan Aktivitas &amp; Akses Cepat
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href={userRoutes.belajar.href}
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="text-xs font-semibold text-muted-foreground">
              Pembelajaran Bahasa Daerah
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.completed_lessons_count} pelajaran ·{" "}
              {overview.stats.total_xp} XP
            </span>
          </Link>
          <Link
            href={userRoutes.aktivitas.href}
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="text-xs font-semibold text-muted-foreground">
              Regenerasi &amp; Workshop
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.regeneration_applications_count} regenerasi ·{" "}
              {overview.stats.workshop_bookings_count} workshop
            </span>
          </Link>
          <Link
            href={userRoutes.portofolio.href}
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Award size={14} aria-hidden="true" />
              Portofolio Kompetensi
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.verified_skills_count} tervalidasi ·{" "}
              {overview.stats.cultural_works_count} karya
            </span>
          </Link>
          <Link
            href={userRoutes.tersimpan.href}
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Bookmark size={14} aria-hidden="true" />
              Koleksi Saya (Tersimpan)
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.bookmarks_count} item tersimpan
            </span>
          </Link>
          <Link
            href="/transaksi"
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <CreditCard size={14} aria-hidden="true" />
              Riwayat Transaksi
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.transactions_count} transaksi tercatat
            </span>
          </Link>
          <Link
            href="/notifikasi"
            className="ui-focus grid gap-1 rounded-2xl border border-border bg-background p-4 hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Bell size={14} aria-hidden="true" />
              Notifikasi Aktivitas
            </span>
            <span className="font-display text-lg font-extrabold text-primary">
              {overview.stats.unread_notifications_count} belum dibaca
            </span>
          </Link>
        </div>
      </section>

      {/* Form Edit Profil & Preferensi Privasi */}
      <Card className="grid gap-4 bg-background p-5 sm:p-6">
        <div className="grid gap-1">
          <h2 className="font-display text-lg font-extrabold text-primary">
            Perbarui Informasi Profil
          </h2>
          <p className="text-xs text-muted-foreground">
            Peran dan status akun dikelola secara aman oleh server. Anda hanya
            dapat memperbarui informasi profil milik Anda sendiri.
          </p>
        </div>

        {profileNotice && (
          <output className="block rounded-xl border border-emerald-500/40 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-950">
            {profileNotice}
          </output>
        )}
        {profileError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {profileError}
          </div>
        )}

        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="grid gap-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              <span>Nama Lengkap</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              <span>Domisili (Opsional)</span>
              <input
                type="text"
                maxLength={120}
                value={domicile}
                onChange={(e) => setDomicile(e.target.value)}
                placeholder="Contoh: Bandung, Jawa Barat"
                className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
              />
            </label>
          </div>

          <label className="grid gap-1.5 text-xs font-semibold text-foreground">
            <span>Bio Singkat</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ceritakan minat atau perjalanan belajar budaya Nusantara Anda."
              className="ui-focus rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-foreground">
            <span>Minat Budaya (pisahkan dengan koma)</span>
            <input
              type="text"
              maxLength={300}
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="Contoh: Batik, Tari Saman, Bahasa Sunda, Wayang"
              className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="size-4 rounded border-border accent-primary"
            />
            <span>
              Izinkan pemberitahuan email untuk pembaruan aktivitas penting bila
              layanan pengiriman aktif.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
            <Link
              href={userRoutes.portofolio.href}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold text-primary hover:bg-muted"
            >
              Kelola Privasi Portofolio
            </Link>
          </div>
        </form>
      </Card>

      {/* Pengajuan Menjadi Mitra Budaya */}
      <Card
        id="pengajuan-mitra"
        className="grid gap-4 bg-background p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid gap-1">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-primary">
              <Handshake size={18} aria-hidden="true" />
              <span>Pengajuan Menjadi Mitra Budaya</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Buka peluang menyelenggarakan Workshop atau Program Regenerasi
              setelah diverifikasi Administrator WARISAN. Dokumen pengajuan
              bersifat privat.
            </p>
          </div>
          <Link
            href="/pelaku-budaya"
            className="ui-focus text-xs font-semibold text-primary underline"
          >
            Lihat Direktori Pelaku Budaya
          </Link>
        </div>

        {partnerNotice && (
          <output className="block rounded-xl border border-emerald-500/40 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-950">
            {partnerNotice}
          </output>
        )}
        {partnerError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {partnerError}
          </div>
        )}

        {partnerApp === undefined && (
          <p role="status" className="text-sm text-muted-foreground">
            Status pengajuan belum dapat dimuat. Muat ulang halaman untuk
            memeriksanya.
          </p>
        )}
        {partnerApp && (
          <div className="grid gap-2 rounded-xl border border-border bg-surface-sage p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display font-bold text-primary">
                {partnerApp.name}
              </span>
              <Badge className="bg-primary text-primary-foreground">
                <CheckCircle2 size={12} aria-hidden="true" className="mr-1" />
                {needsVerification
                  ? "Antrean belum dibuat"
                  : partnerApp.status_label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {partnerApp.type_label} · {partnerApp.region} ·{" "}
              {partnerApp.expertise}
            </p>
            {partnerApp.description && (
              <p className="text-xs leading-5 text-foreground">
                {partnerApp.description}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground">
              Dokumen verifikasi privat:{" "}
              {partnerApp.has_verification_document
                ? "Terlampir aman di bucket privat"
                : "Belum dilampirkan"}
              . Perubahan peran menjadi Mitra hanya dilakukan setelah verifikasi
              Administrator.
            </p>
            {partnerApp.status === "pending" && !needsVerification && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ui-focus w-fit text-sm font-semibold text-primary underline"
              >
                Periksa status terbaru
              </button>
            )}
          </div>
        )}
        {needsVerification && (
          <p className="text-sm text-muted-foreground">
            Kirim ulang formulir untuk melanjutkan pengajuan yang tersimpan.
            Lampirkan kembali dokumen jika diperlukan.
          </p>
        )}
        {(partnerApp === null ||
          partnerApp?.status === "rejected" ||
          needsVerification) && (
          <form
            onSubmit={(e) => void handleSubmitPartner(e)}
            className="grid gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-foreground">
                <span>Nama Sanggar / Komunitas / Praktisi</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Contoh: Sanggar Tari Gayo Lestari"
                  className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-foreground">
                <span>Jenis Pelaku Budaya</span>
                <select
                  value={partnerType}
                  onChange={(e) =>
                    setPartnerType(
                      e.target.value as (typeof PARTNER_TYPES)[number],
                    )
                  }
                  className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
                >
                  {PARTNER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {PARTNER_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-foreground">
                <span>Wilayah / Provinsi</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={partnerRegion}
                  onChange={(e) => setPartnerRegion(e.target.value)}
                  placeholder="Contoh: DI Yogyakarta"
                  className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-foreground">
                <span>Bidang Keahlian Budaya</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={partnerExpertise}
                  onChange={(e) => setPartnerExpertise(e.target.value)}
                  placeholder="Contoh: Batik Tulis & Pewarna Alam"
                  className="ui-focus min-h-11 rounded-xl border border-border bg-background px-3.5 text-sm font-normal text-foreground"
                />
              </label>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              <span>Deskripsi Singkat &amp; Pengalaman (min. 20 karakter)</span>
              <textarea
                rows={3}
                required
                minLength={20}
                maxLength={1500}
                value={partnerDescription}
                onChange={(e) => setPartnerDescription(e.target.value)}
                placeholder="Jelaskan profil sanggar/komunitas dan pengalaman pelestarian budaya Anda."
                className="ui-focus rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              <span>
                Dokumen Pendukung Privat (Opsional — PDF, JPEG, PNG maks 5 MB)
              </span>
              <input
                ref={partnerDocRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                className="ui-focus text-xs text-muted-foreground"
              />
            </label>

            <div>
              <button
                type="submit"
                disabled={submittingPartner}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {submittingPartner
                  ? "Mengirim Pengajuan..."
                  : "Ajukan Menjadi Mitra Budaya"}
              </button>
            </div>
          </form>
        )}
      </Card>

      {/* Pengaturan Akun & Keamanan */}
      <Card className="grid gap-3 bg-surface-sage p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-primary">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>Pengaturan Akun &amp; Keamanan</span>
        </h2>
        <p className="text-xs leading-5 text-muted-foreground">
          Keamanan akun memakai sesi HTTP-only Supabase Auth dan kebijakan
          pemulihan kata sandi melalui email terverifikasi (tanpa 2FA/MFA sesuai
          kebijakan baseline WARISAN).
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/lupa-password"
            className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-primary hover:bg-muted"
          >
            <KeyRound size={15} aria-hidden="true" />
            <span>Atur Ulang Kata Sandi</span>
          </Link>
          <AuthForm mode="logout" />
        </div>
      </Card>
    </div>
  );
}
