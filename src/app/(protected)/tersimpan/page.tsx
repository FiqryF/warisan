import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { listUserBookmarks } from "@/features/bookmarks/server/service";
import { BookmarksWorkspace } from "@/features/bookmarks/components/bookmarks-workspace";

export const metadata: Metadata = { title: "Koleksi Saya | WARISAN" };

export default async function TersimpanPage() {
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const data = await listUserBookmarks(client, profile.id, "all");

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Tersimpan</h1>
        <p className="stitch-intro">
          Koleksi pribadi Arsip Budaya, Program Regenerasi, Workshop, dan Bahasa
          Daerah yang Anda simpan di akun WARISAN.
        </p>
      </header>

      <BookmarksWorkspace initialItems={data.items} />
    </main>
  );
}
