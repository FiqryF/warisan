import Link from "next/link";
import { Card } from "@/components/ui/surfaces";

export default function PublicPortfolioNotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-16 pt-28"
    >
      <Card className="mx-auto grid max-w-xl gap-4 bg-surface-sage p-8 text-center">
        <h1 className="stitch-display text-2xl font-extrabold text-primary">
          Portofolio Bersifat Privat atau Tidak Tersedia
        </h1>
        <p className="text-sm text-muted-foreground">
          Portofolio yang Anda buka belum dipublikasikan oleh pemiliknya,
          publikasinya telah dicabut, atau tautan tidak ditemukan.
        </p>
        <div>
          <Link
            href="/"
            className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Kembali ke Beranda WARISAN
          </Link>
        </div>
      </Card>
    </main>
  );
}
