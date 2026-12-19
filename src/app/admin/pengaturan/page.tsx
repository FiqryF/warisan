import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { readSafePlatformSettings } from "@/features/admin-dashboard/server/overview";
import { Card } from "@/components/ui/surfaces";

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
      <div className="grid gap-6">
        <header className="grid gap-1">
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pengaturan &amp; Kebijakan Operasional Platform
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Tampilan baca-saja atas konfigurasi operasional non-sensitif.
            Rahasia lingkungan (`GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, kunci
            Midtrans) tidak pernah ditampilkan dan hanya dikelola melalui
            environment server oleh pemilik proyek.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="grid gap-3 bg-background p-5">
            <h2 className="font-display text-base font-bold text-primary">
              Identitas, Autentikasi &amp; Pembayaran
            </h2>
            <dl className="grid gap-2 text-xs">
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Lingkungan / Aplikasi
                </dt>
                <dd className="text-foreground">
                  {settings.app_name} ({settings.environment})
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Payment Gateway &amp; Komisi Development
                </dt>
                <dd className="text-foreground">
                  {settings.payment_gateway} ·{" "}
                  {settings.platform_commission_dev}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Kebijakan Login Admin
                </dt>
                <dd className="text-foreground">
                  {settings.auth_policy.admin_login}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">
                  2FA / MFA &amp; Reauthentication
                </dt>
                <dd className="text-foreground">
                  {settings.auth_policy.mfa_2fa} ·{" "}
                  {settings.auth_policy.reauthentication}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="grid gap-3 bg-background p-5">
            <h2 className="font-display text-base font-bold text-primary">
              Konfigurasi Operasional Asisten Budaya AI
            </h2>
            <dl className="grid gap-2 text-xs">
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Provider &amp; Model Aktif
                </dt>
                <dd className="text-foreground">
                  {settings.ai_runtime.provider} · Chat:{" "}
                  {settings.ai_runtime.chat_model} · Embedding:{" "}
                  {settings.ai_runtime.embedding_model}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Live Web Retrieval
                </dt>
                <dd className="text-foreground">
                  {settings.ai_runtime.web_search_enabled
                    ? "Aktif"
                    : "Nonaktif"}{" "}
                  · Provider: {settings.ai_runtime.web_search_provider} · Kuota:{" "}
                  {settings.ai_runtime.web_search_daily_limit}/hari
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">
                  Penyimpanan Riwayat Percakapan
                </dt>
                <dd className="text-foreground">
                  {settings.ai_runtime.chat_history_storage}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </main>
  );
}
