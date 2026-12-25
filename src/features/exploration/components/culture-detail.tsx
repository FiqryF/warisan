import { publicAssessment } from "../assessment";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";
import { CulturalMap } from "@/features/maps/components/cultural-map";
import { archivePhoto, regionName, safeSource } from "../presentation";
import { cultureSlug, priorityLabels } from "../queries";
import { cultureDetail } from "../server/catalogue";
import { listPublishedProgramsForCulture } from "@/features/regeneration/server/catalogue";
import { formatRupiah } from "@/features/experiences/engine";
import { listWorkshopsByCultureId } from "@/features/experiences/server/catalogue";
import { BookmarkButton } from "@/features/bookmarks/components/bookmark-button";
import { OpenAssistantPopupButton } from "@/features/cultural-ai/components/assistant-popup";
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
      <p
        role="alert"
        className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
      >
        Catatan budaya sementara tidak tersedia.{" "}
        <a
          className="ui-focus font-semibold underline"
          href={base + "/" + slug}
        >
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
  const primaryRegion = regionName(record.locations[0]);

  return (
    <article className="mx-auto grid w-full max-w-5xl gap-10 sm:gap-12">
      <div className="grid gap-5 border-b border-border pb-8">
        <nav aria-label="Jejak navigasi">
          <BackButton fallbackHref={base} label="Kembali" />
        </nav>

        <header className="grid gap-3">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-terracotta)]">
            {record.category.name} · {primaryRegion}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-serif text-3xl font-medium tracking-[-0.025em] text-[var(--ink-primary)] sm:text-5xl sm:leading-[1.08]">
              {record.name}
            </h1>
            {bookmarkState && (
              <BookmarkButton
                targetType="culture"
                targetId={record.id}
                initialSaved={bookmarkState.saved}
                initialBookmarkId={bookmarkState.bookmarkId}
              />
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Prioritas regenerasi: {priorityLabels[assessment.priority]}
            {assessment.reviewed_at &&
              ` · Ditinjau ${assessment.reviewed_at.slice(0, 10)}`}
          </p>
        </header>
      </div>

      {images.length > 0 && (
        <div
          className={
            images.length === 1 ? "grid gap-4" : "grid gap-5 sm:grid-cols-2"
          }
        >
          {images.map((image) => (
            <figure key={image.id} className="grid gap-2.5">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-surface-sage">
                <DiscoveryPhoto
                  src={image.src}
                  alt={image.caption ?? record.name}
                  sizes={
                    images.length === 1
                      ? "(min-width: 1024px) 1024px, 100vw"
                      : "(min-width: 768px) 500px, 100vw"
                  }
                />
              </div>
              {image.attribution && (
                <figcaption className="text-xs text-muted-foreground">
                  {image.attribution}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-16">
        <div className="grid min-w-0 max-w-[68ch] gap-10">
          <section className="grid gap-3">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
              Gambaran umum
            </h2>
            <p className="whitespace-pre-line text-base leading-[1.85] text-foreground/90">
              {record.description}
            </p>
          </section>

          {record.history && (
            <section className="grid gap-3 border-t border-border pt-8">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
                Sejarah
              </h2>
              <p className="whitespace-pre-line text-base leading-[1.85] text-foreground/90">
                {record.history}
              </p>
            </section>
          )}

          {record.philosophy && (
            <section className="grid gap-3 border-l-2 border-primary pl-6">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-primary">
                Makna budaya
              </h2>
              <p className="whitespace-pre-line text-base leading-[1.85] text-foreground/90">
                {record.philosophy}
              </p>
            </section>
          )}

          <section className="grid gap-4 border-t border-border pt-8">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
              Prioritas regenerasi
            </h2>
            <div className="grid gap-1">
              <p className="text-base font-semibold text-primary">
                {priorityLabels[assessment.priority]}
                {assessment.reviewed_at &&
                  ` · Ditinjau ${assessment.reviewed_at.slice(0, 10)}`}
              </p>
              {assessment.priority === "unassessed" && (
                <p className="text-sm leading-6 text-muted-foreground">
                  Belum tersedia penilaian terbit untuk keseluruhan catatan ini.
                </p>
              )}
            </div>
            {record.regeneration_summaries.map((summary) => {
              const review = assessments.get(summary.assessment_id);
              if (!review) return null;
              const link = safeSource(summary.source.source_url);
              return (
                <article
                  key={summary.assessment_id}
                  id={"penilaian-" + summary.assessment_id}
                  className="grid scroll-mt-24 gap-2 border-l-2 border-border-strong pl-5 text-sm leading-7"
                >
                  <h3 className="font-display text-base font-bold text-foreground">
                    {
                      priorityLabels[
                        publicAssessment(
                          [review],
                          review.location_id ?? undefined,
                        ).priority
                      ]
                    }{" "}
                    · {summary.scope}
                  </h3>
                  <p>
                    <strong className="font-semibold text-foreground">
                      Periode bukti
                    </strong>{" "}
                    · {summary.period_start} hingga {summary.period_end}
                  </p>
                  <p>
                    <strong className="font-semibold text-foreground">
                      Alasan
                    </strong>{" "}
                    · {summary.reason}
                  </p>
                  <p>
                    <strong className="font-semibold text-foreground">
                      Sumber penilaian
                    </strong>{" "}
                    ·{" "}
                    {link ? (
                      <a
                        className="ui-focus font-medium text-primary underline underline-offset-4"
                        href={link}
                      >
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
                  <p className="text-xs text-muted-foreground">
                    Ditinjau {review.reviewed_at?.slice(0, 10)} · Metode WARISAN
                    v{summary.method_version}
                  </p>
                </article>
              );
            })}
          </section>

          {mapLocations.length > 0 && (
            <section
              className="grid gap-4 border-t border-border pt-8"
              aria-label="Lokasi budaya"
            >
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
                Lokasi
              </h2>
              <ul className="grid gap-1.5 text-sm text-muted-foreground">
                {record.locations.map((location) => (
                  <li
                    key={location.id}
                    className="flex items-center gap-2 text-foreground"
                  >
                    <MapPin
                      size={15}
                      className="shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {location.location_name} · {regionName(location)}
                      {location.coordinate_precision !== "exact" &&
                        " · Titik representatif"}
                    </span>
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

          <section
            id="sumber-budaya"
            className="grid gap-4 border-t border-border pt-8"
          >
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
              Sumber
            </h2>
            {record.sources.length ? (
              <ol className="divide-y divide-border border-y border-border">
                {record.sources.map((source, index) => {
                  const url = safeSource(source.source_url);
                  return (
                    <li
                      key={source.id}
                      className="flex items-baseline gap-4 py-3.5 text-sm"
                    >
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="grid min-w-0 gap-0.5">
                        {url ? (
                          <a
                            className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span className="break-words">{source.title}</span>
                            <ArrowUpRight
                              size={14}
                              className="shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <span className="font-semibold text-foreground">
                            {source.title}
                          </span>
                        )}
                        {source.publisher && (
                          <span className="text-xs text-muted-foreground">
                            {source.publisher}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada sumber yang tersedia untuk publik.
              </p>
            )}
          </section>
        </div>

        <aside className="grid gap-8 border-t-2 border-primary pt-5 lg:sticky lg:top-24">
          <section className="grid gap-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Ringkasan Arsip
            </h2>
            <dl className="divide-y divide-border text-sm">
              <div className="grid gap-0.5 py-2.5 first:pt-0">
                <dt className="text-xs text-muted-foreground">Kategori</dt>
                <dd className="font-semibold text-foreground">
                  {record.category.name}
                </dd>
              </div>
              <div className="grid gap-0.5 py-2.5">
                <dt className="text-xs text-muted-foreground">Wilayah</dt>
                <dd className="font-semibold text-foreground">
                  {primaryRegion}
                </dd>
              </div>
              <div className="grid gap-0.5 py-2.5">
                <dt className="text-xs text-muted-foreground">
                  Prioritas regenerasi
                </dt>
                <dd className="font-semibold text-foreground">
                  {priorityLabels[assessment.priority]}
                </dd>
              </div>
              <div className="grid gap-0.5 py-2.5 last:pb-0">
                <dt className="text-xs text-muted-foreground">Dokumentasi</dt>
                <dd className="font-semibold text-foreground tabular-nums">
                  {record.sources.length} sumber · {record.locations.length}{" "}
                  lokasi
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-primary">
              {mapLocations.length > 0 && (
                <a
                  href="#peta-lokasi"
                  className="ui-focus underline underline-offset-4"
                >
                  Ke peta lokasi
                </a>
              )}
              <a
                href="#sumber-budaya"
                className="ui-focus underline underline-offset-4"
              >
                Ke daftar sumber
              </a>
            </div>
          </section>

          {base === "/arsip-budaya" && (
            <section
              aria-labelledby="asisten-budaya-terkait-heading"
              className="grid gap-3 border-t border-border pt-6"
            >
              <h2
                id="asisten-budaya-terkait-heading"
                className="font-display text-base font-bold text-foreground"
              >
                Tanya Asisten Budaya AI
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                Tanyakan sejarah, filosofi, atau konteks pelestarian{" "}
                {record.name} langsung melalui jendela obrolan ringkas.
              </p>
              <div>
                <OpenAssistantPopupButton
                  context={{ culture_id: record.id, culture_name: record.name }}
                  className="ui-focus inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  Diskusikan {record.name} dengan Asisten AI
                </OpenAssistantPopupButton>
              </div>
            </section>
          )}

          {record.related.length > 0 && (
            <section className="grid gap-3 border-t border-border pt-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Budaya terkait
              </h2>
              <ul className="divide-y divide-border">
                {record.related.map((item) => (
                  <li key={item.slug}>
                    <Link
                      className="ui-focus flex min-h-10 items-center justify-between py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                      href={base + "/" + item.slug}
                    >
                      <span>{item.name}</span>
                      <ArrowUpRight
                        size={14}
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {relatedPrograms.length > 0 && (
        <section
          aria-labelledby="program-regenerasi-terkait-heading"
          className="grid gap-5 border-t border-border pt-10"
        >
          <h2
            id="program-regenerasi-terkait-heading"
            className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground"
          >
            Program Regenerasi Terkait
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {relatedPrograms.map((program) => {
              const programPath = `/regenerasi/${program.slug}`;
              const targetHref =
                base === "/arsip-budaya"
                  ? programPath
                  : `/masuk?next=${encodeURIComponent(programPath)}`;
              return (
                <article
                  key={program.id}
                  className="grid gap-3 rounded-xl border border-border bg-surface-warm p-6"
                >
                  <p className="text-xs font-medium text-muted-foreground">
                    {program.demo_label ? `${program.demo_label} · ` : ""}
                    {program.region} · {program.duration_weeks} minggu ·{" "}
                    {program.milestone_count} milestone
                  </p>
                  <h3 className="font-display text-xl font-bold text-foreground">
                    {program.title}
                  </h3>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {program.summary}
                  </p>
                  <p className="text-xs font-medium text-foreground">
                    Mentor: {program.mentor.display_name}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={targetHref}
                      className="ui-focus inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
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
          className="grid gap-5 border-t border-border pt-10"
        >
          <h2
            id="workshop-terkait-heading"
            className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground"
          >
            Workshop Budaya Terkait
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {relatedWorkshops.map((workshop) => {
              const targetHref =
                base === "/arsip-budaya"
                  ? `/workshop/${workshop.slug}`
                  : "/masuk";
              return (
                <article
                  key={workshop.id}
                  className="grid gap-3 rounded-xl border border-border bg-surface-warm p-6"
                >
                  <p className="text-xs font-medium text-muted-foreground">
                    <span className="font-semibold text-primary">
                      {formatRupiah(workshop.price)}
                    </span>
                    {" · "}
                    {workshop.region} · {workshop.duration_hours} jam ·{" "}
                    {workshop.available_sessions} sesi
                  </p>
                  <h3 className="font-display text-xl font-bold text-foreground">
                    {workshop.title}
                  </h3>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {workshop.summary}
                  </p>
                  <p className="text-xs font-medium text-foreground">
                    Penyelenggara: {workshop.organizer.organization_name}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={targetHref}
                      className="ui-focus inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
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
    </article>
  );
}
