import type { Metadata } from "next";
import { getPublicMidtransClientConfig } from "@/features/experiences/server/midtrans";
import { Lock } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { readSafePlatformSettings } from "@/features/admin-dashboard/server/overview";

export const metadata: Metadata = {
  title: "Pengaturan Platform (Read-Only) | Admin WARISAN",
};

export default async function AdminSettingsPage() {
  await requirePageAccount("admin");
  const settings = readSafePlatformSettings();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="admin-page-header">
        <div className="admin-page-header-copy">
          <p className="admin-eyebrow">Administrasi</p>
          <h1>Pengaturan &amp; Kebijakan Operasional Platform</h1>
          <p>
            Tampilan baca-saja atas konfigurasi operasional non-sensitif.
            Rahasia lingkungan (
            <code className="admin-code-chip">GEMINI_API_KEY</code>,{" "}
            <code className="admin-code-chip">SUPABASE_SECRET_KEY</code>, kunci
            Midtrans) tidak pernah ditampilkan dan hanya dikelola melalui
            environment server oleh pemilik proyek.
          </p>
        </div>
        <span className="admin-badge admin-badge-gold">
          <Lock size={12} aria-hidden="true" />
          Terkunci Read-Only
        </span>
      </header>

      <div className="grid gap-5">
        <section
          aria-labelledby="settings-identity"
          className="admin-panel overflow-hidden"
        >
          <div className="admin-panel-header">
            <h2 id="settings-identity" className="admin-section-title">
              1. Identitas &amp; Lingkungan Platform
            </h2>
            <span className="admin-badge admin-badge-gold">
              {settings.environment}
            </span>
          </div>
          <dl className="divide-y divide-border px-5 text-sm">
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Nama Aplikasi
              </dt>
              <dd className="font-medium text-foreground">
                {settings.app_name}
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Mode Deployment
              </dt>
              <dd className="stitch-mono text-xs text-foreground">
                {settings.environment} (Branch main)
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="settings-auth"
          className="admin-panel overflow-hidden"
        >
          <div className="admin-panel-header">
            <h2 id="settings-auth" className="admin-section-title">
              2. Akses Akun &amp; Pembayaran
            </h2>
            <span className="admin-badge admin-badge-success">Terproteksi</span>
          </div>
          <dl className="divide-y divide-border px-5 text-sm">
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Kebijakan Login Admin
              </dt>
              <dd className="text-foreground">
                {settings.auth_policy.admin_login}
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Batas Idle Sesi Otomatis
              </dt>
              <dd className="text-foreground">
                Peringatan pada 115 menit tanpa aktivitas, keluar otomatis pada
                120 menit (2 jam)
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                2FA / MFA &amp; Reauthentication
              </dt>
              <dd className="text-foreground">
                {settings.auth_policy.mfa_2fa} ·{" "}
                {settings.auth_policy.reauthentication}
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Mode pembayaran
              </dt>
              <dd className="text-foreground">
                {getPublicMidtransClientConfig().sandbox_only
                  ? "Pembayaran uji melalui Midtrans"
                  : "Pembayaran langsung belum tersedia"}
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="settings-ai"
          className="admin-panel overflow-hidden"
        >
          <div className="admin-panel-header">
            <h2 id="settings-ai" className="admin-section-title">
              3. Runtime Asisten Budaya AI &amp; Privasi Percakapan
            </h2>
            <span
              className={
                settings.ai_runtime.web_search_enabled
                  ? "admin-badge admin-badge-success"
                  : "admin-badge admin-badge-neutral"
              }
            >
              {settings.ai_runtime.web_search_enabled
                ? "Web RAG Aktif"
                : "Web RAG Nonaktif"}
            </span>
          </div>
          <dl className="divide-y divide-border px-5 text-sm">
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Provider &amp; Model Aktif
              </dt>
              <dd className="stitch-mono text-xs text-foreground">
                {settings.ai_runtime.provider} · Chat:{" "}
                {settings.ai_runtime.chat_model} · Embedding:{" "}
                {settings.ai_runtime.embedding_model}
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Live Web Retrieval
              </dt>
              <dd className="text-foreground">
                {settings.ai_runtime.web_search_enabled ? "Aktif" : "Nonaktif"}{" "}
                · Provider: {settings.ai_runtime.web_search_provider} · Kuota:{" "}
                {settings.ai_runtime.web_search_daily_limit}/hari
              </dd>
            </div>
            <div className="grid gap-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-center">
              <dt className="text-xs font-semibold text-muted-foreground">
                Penyimpanan Riwayat Chat
              </dt>
              <dd className="text-foreground">
                {settings.ai_runtime.chat_history_storage}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
