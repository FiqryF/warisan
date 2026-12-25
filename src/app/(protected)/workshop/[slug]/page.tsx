import { userCataloguePhoto } from "@/features/discovery/user-catalogue-photos";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import { WorkshopSessionBooking } from "@/features/experiences/components/workshop-session-booking";
import { formatRupiah } from "@/features/experiences/engine";
import {
  listUserWorkshopBookings,
  readPublishedWorkshopByIdOrSlug,
} from "@/features/experiences/server/catalogue";
import { BookmarkButton } from "@/features/bookmarks/components/bookmark-button";
import { isTargetBookmarked } from "@/features/bookmarks/server/service";
import { ProgramReviewsSection } from "@/features/reviews/components/program-reviews-section";
import { readProgramReviews } from "@/features/reviews/server/service";

interface WorkshopDetailPageProps {
  readonly params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WorkshopDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const workshop = await readPublishedWorkshopByIdOrSlug(slug);
  if (!workshop) {
    return { title: "Workshop Tidak Ditemukan | WARISAN" };
  }
  return {
    title: `${workshop.title} | Katalog Workshop WARISAN`,
    description: workshop.summary,
  };
}

export default async function WorkshopDetailPage({
  params,
}: WorkshopDetailPageProps) {
  const { profile } = await requirePageAccount("user");
  const { slug } = await params;
  const client = await createRequestSupabaseClient();
  const workshop = await readPublishedWorkshopByIdOrSlug(slug, client);
  if (!workshop) notFound();
  const photo = workshop.photo ?? userCataloguePhoto(workshop.slug);

  const [userBookings, bookmarkState, reviewsSummary] = await Promise.all([
    listUserWorkshopBookings(client, profile.id).catch(() => []),
    isTargetBookmarked(client, profile.id, "workshop", workshop.id).catch(
      () => ({ saved: false, bookmarkId: null }),
    ),
    readProgramReviews({
      programId: workshop.id,
      viewerUserId: profile.id,
    }).catch(() => ({
      program_id: workshop.id,
      average_rating: null,
      review_count: 0,
      items: [],
      eligible_booking_ids: [],
      own_reviews: [],
    })),
  ]);
  const existingBookingBySession: Record<string, string> = {};
  for (const booking of userBookings) {
    if (
      booking.workshop_id === workshop.id &&
      (booking.status === "pending" ||
        booking.status === "awaiting_payment" ||
        booking.status === "confirmed" ||
        booking.status === "completed")
    ) {
      existingBookingBySession[booking.session_id] = booking.id;
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="user-content grid gap-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground"
      >
        <BackButton fallbackHref="/workshop" label="Kembali" />
        <span aria-hidden="true">/</span>
        <Link
          href="/workshop"
          className="ui-focus font-semibold text-primary underline"
        >
          Katalog Workshop
        </Link>
        <span aria-hidden="true">/</span>
        <span>{workshop.title}</span>
      </nav>

      <header className="grid gap-6 rounded-lg border border-border bg-card p-6 lg:grid-cols-12">
        <div className="grid gap-3 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              {formatRupiah(workshop.price)}
            </Badge>
            <Badge>{workshop.demo_label}</Badge>
            {workshop.payment_notice && (
              <Badge>{workshop.payment_notice}</Badge>
            )}
          </div>
          <h1 className="stitch-display text-3xl font-extrabold text-primary">
            {workshop.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {workshop.summary}
          </p>
          <dl className="grid gap-3 rounded-xl border border-border bg-background/80 p-4 sm:grid-cols-3">
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Wilayah & Kategori
              </dt>
              <dd className="text-sm font-semibold text-foreground">
                {workshop.region} · {workshop.category}
              </dd>
            </div>
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Durasi
              </dt>
              <dd className="text-sm font-semibold text-foreground">
                {workshop.duration_hours} jam per sesi
              </dd>
            </div>
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Penyelenggara
              </dt>
              <dd className="text-sm font-semibold text-foreground">
                <Link
                  href={`/pelaku-budaya/${workshop.organizer.id}`}
                  className="ui-focus text-primary underline underline-offset-4"
                >
                  {workshop.organizer.organization_name}
                </Link>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <BookmarkButton
              targetType="workshop"
              targetId={workshop.id}
              initialSaved={bookmarkState.saved}
              initialBookmarkId={bookmarkState.bookmarkId}
            />
            <Link
              href={`/arsip-budaya/${workshop.culture.slug}`}
              className="ui-focus inline-flex min-h-10 items-center rounded-full border border-primary px-4 font-semibold text-primary hover:bg-primary/5"
            >
              Pelajari Arsip Budaya: {workshop.culture.name}
            </Link>
            <span className="stitch-mono text-muted-foreground">
              Status Prioritas Regenerasi Budaya:{" "}
              {workshop.culture.regeneration_status === "belum_dinilai"
                ? "Belum dinilai (DD-014)"
                : workshop.culture.regeneration_status}
            </span>
          </div>
        </div>

        {photo && (
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted lg:col-span-5">
            <Image
              src={photo}
              alt={workshop.photo_alt ?? ""}
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
              preload
            />
          </div>
        )}
      </header>

      <WorkshopSessionBooking
        workshopTitle={workshop.title}
        isFree={workshop.is_free}
        paymentNotice={workshop.payment_notice}
        sessions={workshop.sessions}
        existingBookingBySession={existingBookingBySession}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="grid gap-3 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Rangkaian Kegiatan Workshop
          </h2>
          <ol className="grid list-decimal gap-2 pl-5 text-sm text-foreground">
            {workshop.activities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          {workshop.expected_outcome && (
            <div className="rounded-xl border border-border bg-background/80 p-3">
              <h3 className="stitch-mono text-xs font-semibold text-primary">
                Hasil Pengalaman Peserta
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {workshop.expected_outcome}
              </p>
            </div>
          )}
        </Card>

        <Card className="grid gap-3 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Ketentuan Peserta & Keselamatan
          </h2>
          <ul className="grid list-disc gap-2 pl-5 text-sm text-foreground">
            {workshop.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {workshop.safety_note && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50 p-3 text-xs text-amber-950">
              <strong className="block font-semibold">
                Catatan Keselamatan & Etika Budaya
              </strong>
              <p className="mt-1">{workshop.safety_note}</p>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Catatan: Kehadiran workshop merupakan partisipasi wisata pengalaman
            budaya dan tidak otomatis menerbitkan sertifikasi kompetensi Program
            Regenerasi.
          </p>
        </Card>
      </div>

      {workshop.sources.length > 0 && (
        <Card className="grid gap-2 bg-surface-sage p-5">
          <h2 className="font-display text-base font-bold text-primary">
            Referensi Budaya Terkait
          </h2>
          <ul className="grid gap-1 text-xs text-muted-foreground">
            {workshop.sources.map((src) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="ui-focus font-semibold text-primary underline"
                >
                  {src.title}
                </a>{" "}
                — {src.publisher}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ProgramReviewsSection initialSummary={reviewsSummary} />
    </main>
  );
}
