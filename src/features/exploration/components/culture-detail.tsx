import { publicAssessment } from "../assessment";
import { notFound } from "next/navigation";
import Link from "next/link";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";
import { CulturalMap } from "@/features/maps/components/cultural-map";
import { archivePhoto, regionName, safeSource } from "../presentation";
import { cultureSlug, priorityLabels } from "../queries";
import { cultureDetail } from "../server/catalogue";
import { listPublishedProgramsForCulture } from "@/features/regeneration/server/catalogue";
import { formatRupiah } from "@/features/experiences/engine";
import { listWorkshopsByCultureId } from "@/features/experiences/server/catalogue";
import { Badge } from "@/components/ui/surfaces";
import { BookmarkButton } from "@/features/bookmarks/components/bookmark-button";
import { isTargetBookmarked } from "@/features/bookmarks/server/service";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

export async function CultureDetailContent({
  slug,
  base,
  bookmarkUserId,
}: Readonly<{ slug: string; base: string; bookmarkUserId?: string }>) {
  if (!cultureSlug.safeParse(slug).success) notFound();
  let record;
  try {
    record = await cultureDetail(slug);
  } catch {
    return (
      <p role="alert">
        Catatan budaya sementara tidak tersedia.{" "}
        <a className="ui-focus underline" href={base + "/" + slug}>
          Coba lagi
        </a>
      </p>
    );
  }
  if (!record) notFound();
  const [relatedPrograms, relatedWorkshops, bookmarkState] = await Promise.all([
    listPublishedProgramsForCulture(record.id),
    listWorkshopsByCultureId(record.id).catch(() => []),
    bookmarkUserId
      ? createRequestSupabaseClient()
          .then((client) =>
            isTargetBookmarked(client, bookmarkUserId, "culture", record.id),
          )
          .catch(() => ({ saved: false, bookmarkId: null }))
      : Promise.resolve(null),
  ]);
  const assessment = publicAssessment(record.assessments);
  const assessments = new Map(
    record.assessments.map((item) => [item.id, item]),
  );
  const images = record.media.flatMap((media) => {
    const src = archivePhoto(media.storage_path);
    return src ? [{ ...media, src }] : [];
  });
  const mapLocations = record.locations.map((location) => ({
    id: location.id,
    name: location.location_name,
    region: regionName(location),
    category: record.category.slug,
    categoryLabel: record.category.name,
    coordinates: [location.latitude, location.longitude] as const,
    description: record.description,
    photo: images[0]?.src ?? "",
    source: "#sumber-budaya",
    priorityLabel:
      priorityLabels[
        publicAssessment(record.assessments, location.id).priority
      ],
  }));
  return (
    <div className="culture-detail-editorial grid gap-6">
      <nav aria-label="Jejak navigasi">
        <Link
          className="ui-focus text-sm font-semibold text-primary underline underline-offset-4"
          href={base}
        >
          Arsip Budaya
        </Link>
      </nav>
      <header className="user-feature-heading grid gap-2">
        <p className="stitch-mono text-xs uppercase tracking-wider text-primary">
          {record.category.name} · {regionName(record.locations[0])}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="stitch-display">{record.name}</h1>
          {bookmarkState && (
            <BookmarkButton
              targetType="culture"
              targetId={record.id}
              initialSaved={bookmarkState.saved}
              initialBookmarkId={bookmarkState.bookmarkId}
            />
          )}
        </div>
      </header>
      {images.length > 0 && (
        <div
          className={
            images.length === 1 ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"
          }
        >
          {images.map((image) => (
            <figure key={image.id} className="culture-hero-figure">
              <div className="relative aspect-video overflow-hidden">
                <DiscoveryPhoto
                  src={image.src}
                  alt={image.caption ?? record.name}
                  sizes={
                    images.length === 1
                      ? "(min-width: 1024px) 70vw, 100vw"
                      : "(min-width: 768px) 45vw, 90vw"
                  }
                />
              </div>
              {image.attribution && (
                <figcaption className="border-t border-border bg-background px-4 py-2.5 text-xs text-muted-foreground">
                  {image.attribution}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
      <section className="grid gap-3">
        <h2>Gambaran umum</h2>
        <p>{record.description}</p>
      </section>
      {record.history && (
        <section className="grid gap-3">
          <h2>Sejarah</h2>
          <p>{record.history}</p>
        </section>
      )}
      {record.philosophy && (
        <section className="grid gap-3">
          <h2>Makna budaya</h2>
          <p>{record.philosophy}</p>
        </section>
      )}
      <section className="grid gap-3">
        <h2>Prioritas regenerasi</h2>
        <p>
          {priorityLabels[assessment.priority]}
          {assessment.reviewed_at &&
            ` · Ditinjau ${assessment.reviewed_at.slice(0, 10)}`}
        </p>
        {assessment.priority === "unassessed" && (
          <p>Belum tersedia penilaian terbit untuk keseluruhan catatan ini.</p>
        )}
        {record.regeneration_summaries.map((summary) => {
          const review = assessments.get(summary.assessment_id);
          if (!review) return null;
          const link = safeSource(summary.source.source_url);
          return (
            <article
              key={summary.assessment_id}
              id={"penilaian-" + summary.assessment_id}
              className="grid scroll-mt-24 gap-2 rounded-xl border border-border p-4"
            >
              <h3>
                {
                  priorityLabels[
                    publicAssessment([review], review.location_id ?? undefined)
                      .priority
                  ]
                }{" "}
                · {summary.scope}
              </h3>
              <p>
                <strong>Periode bukti</strong> · {summary.period_start} hingga{" "}
                {summary.period_end}
              </p>
              <p>
                <strong>Alasan</strong> · {summary.reason}
              </p>
              <p>
                <strong>Sumber penilaian</strong> ·{" "}
                {link ? (
                  <a className="ui-focus underline" href={link}>
                    {summary.source.title}
                  </a>
                ) : (
                  summary.source.title
                )}
                {" · "}
                {summary.source.publisher}
                {summary.source_date && " · " + summary.source_date}
                {" · "}
                {summary.source_reference}
              </p>
              <p>
                Ditinjau {review.reviewed_at?.slice(0, 10)} · Metode WARISAN v
                {summary.method_version}
              </p>
            </article>
          );
        })}
      </section>
      {mapLocations.length > 0 && (
        <section className="grid gap-3" aria-label="Lokasi budaya">
          <h2>Lokasi</h2>
          <ul className="list-disc pl-5">
            {record.locations.map((location) => (
              <li key={location.id}>
                {location.location_name} · {regionName(location)}
                {location.coordinate_precision !== "exact" &&
                  " · Titik representatif"}
              </li>
            ))}
          </ul>
          <CulturalMap
            locations={mapLocations}
            mode="user"
            center={mapLocations[0].coordinates}
            zoom={7}
            filterControls={false}
            displayPriority
          />
        </section>
      )}
      <section id="sumber-budaya" className="grid gap-3">
        <h2>Sumber</h2>
        {record.sources.length ? (
          <ul className="list-disc pl-5">
            {record.sources.map((source) => {
              const url = safeSource(source.source_url);
              return (
                <li key={source.id}>
                  {url ? (
                    <a className="ui-focus underline" href={url}>
                      {source.title}
                    </a>
                  ) : (
                    source.title
                  )}
                  {source.publisher && ` · ${source.publisher}`}
                </li>
              );
            })}
          </ul>
        ) : (
          <p>Belum ada sumber yang tersedia untuk publik.</p>
        )}
      </section>
      {relatedPrograms.length > 0 && (
        <section
          aria-labelledby="program-regenerasi-terkait-heading"
          className="grid gap-3"
        >
          <h2 id="program-regenerasi-terkait-heading">
            Program Regenerasi Terkait
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {relatedPrograms.map((program) => {
              const programPath = `/regenerasi/${program.slug}`;
              const targetHref =
                base === "/arsip-budaya"
                  ? programPath
                  : `/masuk?next=${encodeURIComponent(programPath)}`;
              return (
                <article
                  key={program.id}
                  className="grid gap-2.5 rounded-xl border border-border bg-surface-sage p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {program.demo_label && (
                      <Badge className="bg-primary text-primary-foreground">
                        {program.demo_label}
                      </Badge>
                    )}
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {program.region} · {program.duration_weeks} minggu ·{" "}
                      {program.milestone_count} milestone
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-primary">
                    {program.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {program.summary}
                  </p>
                  <p className="text-xs font-semibold text-foreground">
                    Mentor: {program.mentor.display_name}
                  </p>
                  <div>
                    <Link
                      href={targetHref}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      {base === "/arsip-budaya"
                        ? "Buka Program Regenerasi"
                        : "Masuk untuk Lihat Program"}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {relatedWorkshops.length > 0 && (
        <section
          aria-labelledby="workshop-terkait-heading"
          className="grid gap-3"
        >
          <h2 id="workshop-terkait-heading">Workshop Budaya Terkait</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {relatedWorkshops.map((workshop) => {
              const targetHref =
                base === "/arsip-budaya"
                  ? `/workshop/${workshop.slug}`
                  : "/masuk";
              return (
                <article
                  key={workshop.id}
                  className="grid gap-2 rounded-2xl border border-border bg-surface-sage p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-primary text-primary-foreground">
                      {formatRupiah(workshop.price)}
                    </Badge>
                    <Badge>{workshop.demo_label}</Badge>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {workshop.region} · {workshop.duration_hours} jam ·{" "}
                      {workshop.available_sessions} sesi
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-primary">
                    {workshop.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {workshop.summary}
                  </p>
                  <p className="text-xs font-semibold text-foreground">
                    Penyelenggara: {workshop.organizer.organization_name}
                  </p>
                  <div>
                    <Link
                      href={targetHref}
                      className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      {base === "/arsip-budaya"
                        ? "Buka Katalog Workshop"
                        : "Masuk untuk Reservasi Workshop"}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {base === "/arsip-budaya" && (
        <section
          aria-labelledby="asisten-budaya-terkait-heading"
          className="grid gap-2.5 rounded-2xl border border-border bg-surface-sage p-4"
        >
          <h2 id="asisten-budaya-terkait-heading">Tanya Asisten Budaya AI</h2>
          <p className="text-sm text-muted-foreground">
            Ingin mendalami sejarah, filosofi, atau konteks pelestarian{" "}
            {record.name} berdasarkan sumber terverifikasi WARISAN?
          </p>
          <div>
            <Link
              href={`/asisten-budaya?culture_id=${record.id}`}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Diskusikan {record.name} dengan Asisten AI
            </Link>
          </div>
        </section>
      )}
      {record.related.length > 0 && (
        <section className="grid gap-3">
          <h2>Budaya terkait</h2>
          <ul className="list-disc pl-5">
            {record.related.map((item) => (
              <li key={item.slug}>
                <Link
                  className="ui-focus underline"
                  href={base + "/" + item.slug}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
