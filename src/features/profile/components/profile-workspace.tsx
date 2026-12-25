"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Bell,
  Camera,
  CreditCard,
  Handshake,
  KeyRound,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/surfaces";
import { AuthForm } from "@/features/auth/components/form";
import { userRoutes } from "@/config/user-navigation";
import type { UserProfileOverview } from "../server/service";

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
}

export function ProfileWorkspace({
  email,
  profile,
  overview,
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

  const avatarInputRef = useRef<HTMLInputElement>(null);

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

  const joinedLabel = overview.joined_at
    ? new Date(overview.joined_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <div className="grid min-w-0 gap-8">
      {/* Identitas & Foto Profil */}
      <section className="grid gap-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]">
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
              <UserIcon size={30} aria-hidden="true" />
            )}
          </div>
          <div className="grid min-w-0 flex-1 gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--ink-primary)] break-words">
                {fullName}
              </h2>
              <Badge className="bg-[var(--bg-subtle)] text-[var(--accent-forest)]">
                {profile.role}
              </Badge>
              <Badge className="bg-[var(--badge-xp-bg)] text-[var(--badge-xp-text)]">
                {profile.account_status}
              </Badge>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] break-all">
              {email}
            </p>
            <p className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
              Bergabung sejak {joinedLabel}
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
              className="ui-focus inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)]"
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
                className="ui-focus inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Hapus Foto</span>
              </button>
            )}
          </div>
        </div>

        {/* Ringkasan Aktivitas (Ledger Strip) */}
        <div className="grid gap-px overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={userRoutes.belajar.href}
            className="ui-focus grid gap-1 bg-[var(--bg-canvas)] p-4 transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Bahasa Daerah
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {overview.stats.completed_lessons_count} pelajaran ·{" "}
              {overview.stats.total_xp} XP
            </span>
          </Link>
          <Link
            href={userRoutes.aktivitas.href}
            className="ui-focus grid gap-1 bg-[var(--bg-canvas)] p-4 transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Regenerasi &amp; Workshop
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {overview.stats.regeneration_applications_count} regenerasi ·{" "}
              {overview.stats.workshop_bookings_count} workshop
            </span>
          </Link>
          <Link
            href="/transaksi"
            className="ui-focus grid gap-1 bg-[var(--bg-canvas)] p-4 transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <CreditCard size={13} aria-hidden="true" />
              Transaksi
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {overview.stats.transactions_count} tercatat
            </span>
          </Link>
          <Link
            href="/notifikasi"
            className="ui-focus grid gap-1 bg-[var(--bg-canvas)] p-4 transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <Bell size={13} aria-hidden="true" />
              Notifikasi
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {overview.stats.unread_notifications_count} belum dibaca
            </span>
          </Link>
        </div>
      </section>

      {/* Grid 2 Kolom: Form Edit Profil + Sidebar Keamanan & Kemitraan */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)] lg:items-start lg:gap-10">
        {/* Form Edit Profil */}
        <section className="grid gap-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="grid gap-1 border-b border-[var(--border-hairline)] pb-4">
            <h2 className="font-serif text-xl font-medium tracking-tight text-[var(--ink-primary)]">
              Perbarui Informasi Profil
            </h2>
            <p className="text-xs leading-5 text-[var(--ink-secondary)]">
              Peran dan status akun dikelola secara aman oleh server. Anda hanya
              dapat memperbarui informasi profil milik Anda sendiri.
            </p>
          </div>

          {profileNotice && (
            <output className="block rounded-lg border border-[var(--accent-forest)]/30 bg-[var(--bg-subtle)] px-4 py-3 text-xs font-medium text-[var(--accent-forest)]">
              {profileNotice}
            </output>
          )}
          {profileError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
            >
              {profileError}
            </div>
          )}

          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="grid gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Nama Lengkap</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <span>Domisili (Opsional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={domicile}
                  onChange={(e) => setDomicile(e.target.value)}
                  placeholder="Contoh: Bandung, Jawa Barat"
                  className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
                />
              </label>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <span>Bio Singkat</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan minat atau perjalanan belajar budaya Nusantara Anda."
                className="ui-focus rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <span>Minat Budaya (pisahkan dengan koma)</span>
              <input
                type="text"
                maxLength={300}
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Contoh: Batik, Tari Saman, Bahasa Sunda, Wayang"
                className="ui-focus min-h-11 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-normal text-[var(--ink-primary)] transition-colors focus:border-[var(--accent-forest)] focus:bg-white"
              />
            </label>

            <label className="flex items-start gap-2.5 text-xs leading-5 font-medium text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="mt-0.5 size-4 rounded border-[var(--border-hairline)] accent-[var(--accent-forest)]"
              />
              <span>
                Izinkan pemberitahuan email untuk pembaruan aktivitas penting
                bila layanan pengiriman aktif.
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-[var(--accent-forest)] px-6 text-sm font-semibold text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)] disabled:opacity-50"
              >
                {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
              </button>
              <Link
                href={userRoutes.portofolio.href}
                className="ui-focus inline-flex min-h-11 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                Kelola Privasi Portofolio
              </Link>
            </div>
          </form>
        </section>

        {/* Sidebar: Kemitraan & Keamanan Akun */}
        <aside className="grid gap-6">
          <section className="grid gap-3 rounded-lg border border-[var(--border-hairline)] border-t-2 border-t-[var(--accent-forest)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2 text-[var(--ink-primary)]">
              <Handshake
                size={18}
                aria-hidden="true"
                className="text-[var(--accent-forest)]"
              />
              <h2 className="font-serif text-lg font-medium">
                Kemitraan Budaya
              </h2>
            </div>
            <p className="text-xs leading-5 text-[var(--ink-secondary)]">
              Anda pelaku budaya, pengelola sanggar, atau komunitas? Ajukan
              verifikasi Mitra Budaya untuk membuka Workshop dan Program
              Regenerasi.
            </p>
            <Link
              href="/profil/daftar-mitra"
              className="ui-focus mt-1 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[var(--accent-forest)] px-5 text-xs font-semibold text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)]"
            >
              <span>Buka Halaman Daftar Mitra</span>
            </Link>
          </section>

          <section className="grid gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6">
            <div className="flex items-center gap-2 text-[var(--ink-primary)]">
              <ShieldCheck
                size={18}
                aria-hidden="true"
                className="text-[var(--accent-forest)]"
              />
              <h2 className="font-serif text-lg font-medium">
                Keamanan &amp; Sesi Akun
              </h2>
            </div>
            <p className="text-xs leading-5 text-[var(--ink-secondary)]">
              Sesi menggunakan cookie HTTP-only Supabase Auth dengan batas idle
              otomatis 2 jam dan pemulihan kata sandi via email terverifikasi.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/lupa-password"
                className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-canvas)]"
              >
                <KeyRound size={14} aria-hidden="true" />
                <span>Atur Ulang Kata Sandi</span>
              </Link>
              <AuthForm mode="logout" />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
