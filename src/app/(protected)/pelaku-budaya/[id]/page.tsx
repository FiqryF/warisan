import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Star,
} from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { Badge, Card } from "@/components/ui/surfaces";
import { readPublicPractitioner } from "@/features/partners/server/service";
import { formatRupiah } from "@/features/experiences/engine";

export const metadata: Metadata = {
  title: "Profil Pelaku Budaya | WARISAN",
};

export default async function PelakuBudayaDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  await requirePageAccount("user");
  const { id } = await params;
  const partner = await readPublicPractitioner(id);
  if (!partner) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <div>
          <Link
            href="/pelaku-budaya"
            className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Kembali ke Direktori Pelaku Budaya</span>
          </Link>
        </div>

        <header className="grid gap-3 rounded-2xl border border-border bg-surface-sage p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              <CheckCircle2 size={13} aria-hidden="true" className="mr-1" />
              {partner.is_demo
                ? "Mitra Demonstrasi (Pengembangan)"
                : "Mitra Terverifikasi"}
            </Badge>
            <Badge>{partner.type_label}</Badge>
            {partner.average_rating !== null ? (
              <Badge className="bg-amber-100 text-amber-950">
                <Star size={12} aria-hidden="true" className="mr-1" />
                {partner.average_rating} / 5 ({partner.review_count} ulasan)
              </Badge>
            ) : (
              <Badge>Belum ada penilaian</Badge>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            {partner.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <MapPin size={15} aria-hidden="true" className="text-primary" />
            <span>
              {partner.region} · {partner.expertise}
            </span>
          </p>
          {partner.description && (
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
              {partner.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Informasi kontak pribadi, dokumen verifikasi, dan data administratif
            internal tidak ditampilkan pada profil publik.
          </p>
        </header>

        {partner.cultures.length > 0 && (
          <section
            aria-labelledby="budaya-terkait-heading"
            className="grid gap-3"
          >
            <h2
              id="budaya-terkait-heading"
              className="font-display text-lg font-extrabold text-primary"
            >
              Arsip Budaya Terkait ({partner.cultures.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {partner.cultures.map((culture) => (
                <Link
                  key={culture.id}
                  href={`/arsip-budaya/${culture.slug}`}
                  className="ui-focus inline-flex min-h-10 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold text-primary hover:border-primary"
                >
                  {culture.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        <section
          aria-labelledby="regenerasi-mitra-heading"
          className="grid gap-3"
        >
          <h2
            id="regenerasi-mitra-heading"
            className="font-display text-lg font-extrabold text-primary"
          >
            Program Regenerasi ({partner.regeneration_programs.length})
          </h2>
          {partner.regeneration_programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada Program Regenerasi terbit dari pelaku budaya ini.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {partner.regeneration_programs.map((prog) => (
                <Card
                  key={prog.id}
                  className="flex flex-col justify-between gap-3 bg-background p-5"
                >
                  <div className="grid gap-1.5">
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {prog.region} · {prog.duration_weeks} minggu
                    </span>
                    <h3 className="font-display text-base font-extrabold text-primary">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {prog.summary}
                    </p>
                  </div>
                  <Link
                    href={`/regenerasi/${prog.slug}`}
                    className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline"
                  >
                    <span>Buka Program Regenerasi</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section
          aria-labelledby="workshop-mitra-heading"
          className="grid gap-3"
        >
          <h2
            id="workshop-mitra-heading"
            className="font-display text-lg font-extrabold text-primary"
          >
            Katalog Workshop ({partner.workshops.length})
          </h2>
          {partner.workshops.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada Workshop terbit dari pelaku budaya ini.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {partner.workshops.map((ws) => (
                <Card
                  key={ws.id}
                  className="flex flex-col justify-between gap-3 bg-background p-5"
                >
                  <div className="grid gap-1.5">
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {ws.region} · {formatRupiah(ws.price)}
                    </span>
                    <h3 className="font-display text-base font-extrabold text-primary">
                      {ws.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {ws.summary}
                    </p>
                  </div>
                  <Link
                    href={`/workshop/${ws.slug}`}
                    className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline"
                  >
                    <span>Buka Katalog Workshop</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="ulasan-mitra-heading" className="grid gap-3">
          <h2
            id="ulasan-mitra-heading"
            className="font-display text-lg font-extrabold text-primary"
          >
            Ulasan Terpublikasi ({partner.reviews.length})
          </h2>
          {partner.reviews.length === 0 ? (
            <Card className="bg-background p-4 text-sm text-muted-foreground">
              Belum ada ulasan terpublikasi untuk kegiatan pelaku budaya ini.
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {partner.reviews.map((rev) => (
                <Card key={rev.id} className="grid gap-1.5 bg-background p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">
                      {rev.reviewer_name}
                    </span>
                    <Badge className="bg-amber-100 text-amber-950">
                      {rev.rating} / 5
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {rev.program_title}
                  </p>
                  {rev.comment && (
                    <p className="text-sm text-foreground">{rev.comment}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
