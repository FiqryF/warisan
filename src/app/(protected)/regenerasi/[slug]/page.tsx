import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ExternalLink,
  MapPin,
  ShieldAlert,
  Users,
} from "lucide-react";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { priorityLabels } from "@/features/exploration/queries";
import { Badge, Card } from "@/components/ui/surfaces";
import { Disclosure } from "@/components/ui/disclosure";
import { PROGRAM_FORMAT_LABELS } from "@/features/regeneration/engine";
import { readPublishedRegenerationProgram } from "@/features/regeneration/server/catalogue";
import { ApplicationForm } from "@/features/regeneration/components/application-form";
import { BookmarkButton } from "@/features/bookmarks/components/bookmark-button";
import { isTargetBookmarked } from "@/features/bookmarks/server/service";

export const metadata: Metadata = {
  title: "Detail Program Regenerasi | WARISAN",
};

function formatDateId(iso: string | null) {
  if (!iso) return "Menyesuaikan jadwal";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export default async function RegenerationDetailPage({
  params,
}: Readonly<{
  params: Promise<{ slug: string }>;
}>) {
  const { profile } = await requirePageAccount("user");
  const { slug } = await params;
  const client = await createRequestSupabaseClient();
  const program = await readPublishedRegenerationProgram(
    slug,
    client,
    profile.id,
  );
  if (!program) notFound();

  const bookmarkState = await isTargetBookmarked(
    client,
    profile.id,
    "regeneration",
    program.id,
  ).catch(() => ({ saved: false, bookmarkId: null }));

  const priorityText =
    priorityLabels[
      program.culture.priority_level as keyof typeof priorityLabels
    ] ?? "Belum dinilai";

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-6">
        <div>
          <Link
            href="/regenerasi"
            className="ui-focus inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Kembali ke Katalog Program Regenerasi
          </Link>
        </div>

        <header className="grid gap-4 rounded-2xl border border-border bg-surface-sage p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            {program.demo_label && (
              <Badge className="bg-primary text-primary-foreground">
                {program.demo_label}
              </Badge>
            )}
            <Badge className="bg-background text-primary border border-border">
              {program.category}
            </Badge>
            <span className="stitch-mono text-xs text-muted-foreground">
              {program.region} · {PROGRAM_FORMAT_LABELS[program.format]}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
              {program.title}
            </h1>
            <BookmarkButton
              targetType="regeneration"
              targetId={program.id}
              initialSaved={bookmarkState.saved}
              initialBookmarkId={bookmarkState.bookmarkId}
            />
          </div>

          <p className="max-w-3xl text-sm leading-6 text-foreground">
            {program.summary}
          </p>

          <dl className="grid gap-3 pt-1 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <dt className="stitch-mono flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar size={14} aria-hidden="true" />
                Jadwal &amp; Durasi
              </dt>
              <dd className="mt-1 text-sm font-bold text-primary">
                {program.duration_weeks} minggu ({program.milestone_count}{" "}
                milestone)
              </dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                {formatDateId(program.starts_at)} –{" "}
                {formatDateId(program.ends_at)}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5">
              <dt className="stitch-mono flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users size={14} aria-hidden="true" />
                Kuota Peserta
              </dt>
              <dd className="mt-1 text-sm font-bold text-primary">
                {program.capacity !== null
                  ? `${program.occupied_seats} / ${program.capacity} terisi`
                  : "Terbuka"}
              </dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                {program.remaining_seats !== null
                  ? `${program.remaining_seats} kursi tersisa`
                  : "Tanpa batas kursi"}
              </dd>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5">
              <dt className="stitch-mono flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin size={14} aria-hidden="true" />
                Lokasi Kegiatan
              </dt>
              <dd className="mt-1 text-sm font-bold text-primary">
                {program.location_label ?? program.region}
              </dd>
              <dd className="mt-0.5 text-xs text-muted-foreground">
                Lokasi ilustrasi demonstrasi (bukan jadwal operasional nyata)
              </dd>
            </div>
          </dl>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="grid gap-6 content-start">
            <Card className="grid gap-4 bg-background p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold text-primary">
                Tujuan, Persyaratan, &amp; Capaian
              </h2>

              {program.objectives.length > 0 && (
                <div className="grid gap-1.5">
                  <h3 className="text-sm font-bold text-primary">
                    Tujuan Pembelajaran
                  </h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
                    {program.objectives.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {program.requirements.length > 0 && (
                <div className="grid gap-1.5">
                  <h3 className="text-sm font-bold text-primary">
                    Persyaratan Peserta
                  </h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
                    {program.requirements.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {program.expected_outcome && (
                <div className="rounded-xl border border-border bg-surface-sage p-4 text-sm">
                  <p className="font-bold text-primary">
                    Capaian Akhir yang Diharapkan
                  </p>
                  <p className="mt-1 text-foreground">
                    {program.expected_outcome}
                  </p>
                </div>
              )}

              {program.safety_note && (
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-accent-container/40 p-4 text-sm text-foreground">
                  <ShieldAlert
                    size={18}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-primary"
                  />
                  <div>
                    <p className="font-bold text-primary">
                      Catatan Keselamatan &amp; Batasan Program
                    </p>
                    <p className="mt-0.5">{program.safety_note}</p>
                  </div>
                </div>
              )}
            </Card>

            <section
              aria-labelledby="silabus-milestone-heading"
              className="grid gap-3"
            >
              <h2
                id="silabus-milestone-heading"
                className="font-display text-xl font-bold text-primary"
              >
                Pratinjau Silabus &amp; Milestone ({program.milestones.length}{" "}
                Tahap)
              </h2>
              <ol className="grid gap-3">
                {program.milestones.map((ms) => (
                  <li key={ms.id}>
                    <Card className="grid gap-1.5 bg-background p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="stitch-mono text-xs text-muted-foreground">
                          Tahap {ms.sort_order}
                          {ms.week_label ? ` · ${ms.week_label}` : ""}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-primary">
                        {ms.title}
                      </h3>
                      {ms.objective && (
                        <p className="text-sm text-foreground">
                          {ms.objective}
                        </p>
                      )}
                      {ms.required_submission && (
                        <p className="text-xs text-muted-foreground">
                          <strong>Bukti praktik:</strong>{" "}
                          {ms.required_submission}
                        </p>
                      )}
                    </Card>
                  </li>
                ))}
              </ol>
            </section>

            {program.sources.length > 0 && (
              <Card className="bg-background p-5">
                <Disclosure
                  title={`Sumber Rujukan Budaya (${program.sources.length})`}
                >
                  <ul className="mt-3 grid gap-2 text-sm">
                    {program.sources.map((src) => (
                      <li key={src.url} className="grid gap-0.5">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline"
                        >
                          {src.title}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        <span className="text-xs text-muted-foreground">
                          {src.publisher}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              </Card>
            )}
          </div>

          <aside className="grid gap-5 content-start">
            <ApplicationForm
              programId={program.id}
              programTitle={program.title}
              enrollmentState={program.enrollment_state}
              remainingSeats={program.remaining_seats}
              existingApplication={program.user_application}
            />

            <Card className="grid gap-3 bg-surface-sage p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="stitch-mono text-xs text-primary uppercase">
                  Profil Mentor
                </span>
                {program.mentor.is_demo && (
                  <Badge className="bg-background text-primary border border-border">
                    Mentor Demonstrasi
                  </Badge>
                )}
              </div>
              <h2 className="font-display text-lg font-extrabold text-primary">
                {program.mentor.display_name}
              </h2>
              <p className="text-xs font-semibold text-foreground">
                {program.mentor.expertise} · {program.mentor.region}
              </p>
              <p className="text-sm text-muted-foreground">
                {program.mentor_bio}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/pelaku-budaya/${program.mentor.partner_id}`}
                  className="ui-focus inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4"
                >
                  Lihat Profil Pelaku Budaya
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </Card>

            <Card className="grid gap-3 bg-background p-5">
              <span className="stitch-mono text-xs text-muted-foreground uppercase">
                Terkait Arsip Budaya
              </span>
              <h2 className="font-display text-lg font-extrabold text-primary">
                {program.culture.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                Status prioritas regenerasi (WARISAN 1.0):{" "}
                <strong className="text-foreground">{priorityText}</strong>
              </p>
              <div>
                <Link
                  href={`/arsip-budaya/${program.culture.slug}`}
                  className="ui-focus inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4"
                >
                  Buka Catatan Arsip Budaya
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
