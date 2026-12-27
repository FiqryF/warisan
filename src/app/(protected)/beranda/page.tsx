import {
  assignUniqueCataloguePhotos,
  userCataloguePhoto,
} from "@/features/discovery/user-catalogue-photos";
import { HomeDetail } from "@/features/discovery/components/home-detail";
import { HomePractice } from "@/features/discovery/components/home-practice";
import { ProgramSwipeRail } from "@/features/discovery/components/program-swipe-rail";
import { readPublicLandingLanguages } from "@/features/learning/server/catalogue";
import Link from "next/link";
import { BadgeCheck, Compass, MapPin } from "lucide-react";
import {
  QuickStrip,
  HomeFooter,
} from "@/features/discovery/components/home-exploration";
import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { archivePhoto, regionName } from "@/features/exploration/presentation";
import { listCultures } from "@/features/exploration/server/catalogue";
import { readCulturePreview } from "@/features/exploration/server/preview";
import { CulturalMapSection } from "@/features/maps/components/cultural-map-section";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { readUserRegenerationSummary } from "@/features/regeneration/server/catalogue";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatShortWorkshopDate,
} from "@/features/experiences/engine";
import { readUserWorkshopSummary } from "@/features/experiences/server/catalogue";
import {
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";

export const metadata: Metadata = { title: "Beranda | WARISAN" };

type LearningOverviewResult = Awaited<
  ReturnType<typeof readUserLearningOverview>
>;
type RegenerationSummaryResult = Awaited<
  ReturnType<typeof readUserRegenerationSummary>
>;
type WorkshopSummaryResult = Awaited<
  ReturnType<typeof readUserWorkshopSummary>
>;

function WorkshopPreviewBody({
  summary,
  featuredWorkshops,
}: Readonly<{
  summary: WorkshopSummaryResult | null;
  featuredWorkshops: ReadonlyArray<
    WorkshopSummaryResult["featured_workshops"][number] & {
      resolvedPhoto: string;
    }
  >;
}>) {
  if (summary === null) {
    return (
      <output className="stitch-intro block">
        Ringkasan katalog workshop sementara tidak tersedia.
      </output>
    );
  }

  const latestBooking = summary.recent_bookings[0] ?? null;

  return (
    <div className="grid gap-6">
      {latestBooking && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent-forest)] bg-[var(--bg-surface)] px-5 py-4">
          <div className="grid min-w-0 gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                Reservasi Terbaru
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                {formatBookingStatusLabel(latestBooking.status)}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-serif text-lg font-medium tracking-tight text-[var(--ink-primary)]">
                {latestBooking.workshop_title}
              </p>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                {formatShortWorkshopDate(latestBooking.starts_at)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {latestBooking.ticket && (
              <Link
                href={`/workshop/tiket/${latestBooking.ticket.id}`}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[#faf8f3] transition-colors duration-150 ease-out hover:bg-[var(--accent-forest-hover)]"
              >
                E-Tiket ({latestBooking.ticket.ticket_code})
              </Link>
            )}
            <Link
              href={`/workshop/reservasi/${latestBooking.id}`}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 text-xs font-semibold text-[var(--ink-primary)] transition-colors duration-150 ease-out hover:border-[var(--accent-forest)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-forest)]"
            >
              Lihat Reservasi
            </Link>
          </div>
        </div>
      )}

      {featuredWorkshops.length === 0 ? (
        <p className="stitch-intro">
          Belum ada workshop yang dipublikasikan saat ini.
        </p>
      ) : (
        <div className="user-workshop-list home-workshop-grid">
          {featuredWorkshops.map((item) => (
            <article key={item.id} className="home-workshop-card">
              <div className="home-card-media">
                {item.resolvedPhoto && (
                  <DiscoveryPhoto
                    src={item.resolvedPhoto}
                    alt=""
                    sizes="(min-width:1024px) 45vw, 92vw"
                  />
                )}
                <span className="home-card-category">{item.category}</span>
                <span
                  className={
                    item.price === 0
                      ? "home-card-price home-card-price-free"
                      : "home-card-price"
                  }
                >
                  {formatRupiah(item.price)}
                </span>
              </div>
              <div className="home-card-body">
                <p className="home-card-meta">
                  <MapPin size={14} aria-hidden="true" />
                  <span>
                    {item.region} · {item.duration_hours} jam
                  </span>
                </p>
                <h3>
                  <HomeDetail
                    title={item.title}
                    description={item.summary}
                    meta={item.region + " · " + formatRupiah(item.price)}
                    action="Lihat jadwal"
                    photo={item.resolvedPhoto}
                    href={"/workshop/" + item.slug}
                    className="home-card-title-link ui-focus"
                  >
                    {item.title}
                  </HomeDetail>
                </h3>
                <p className="home-card-summary">{item.summary}</p>
                <div className="home-card-footer">
                  <span className="home-card-quota">
                    {item.total_remaining_seats > 0
                      ? `Tersisa ${item.total_remaining_seats} tempat`
                      : "Belum ada kuota"}
                  </span>
                  <HomeDetail
                    title={item.title}
                    description={item.summary}
                    meta={item.region + " · " + formatRupiah(item.price)}
                    action="Lihat jadwal"
                    photo={item.resolvedPhoto}
                    href={"/workshop/" + item.slug}
                    className="home-pill ui-focus"
                  >
                    Lihat Jadwal
                  </HomeDetail>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function resolveContinueLearningHref(
  activeCourse: LearningOverviewResult["active_course"] | null,
): string {
  if (!activeCourse) return userRoutes.belajar.href;
  if (activeCourse.next_lesson_id) {
    return `${userRoutes.belajar.href}/${activeCourse.language.slug}/pelajaran/${activeCourse.next_lesson_id}`;
  }
  return `${userRoutes.belajar.href}/${activeCourse.language.slug}`;
}

function RegenerationStatusBanner({
  summary,
}: Readonly<{ summary: RegenerationSummaryResult | null }>) {
  if (!summary) return null;

  const activeRegeneration = summary.active_participant;
  if (activeRegeneration) {
    const nextLabel = activeRegeneration.progress.next_milestone_title
      ? ` Tahap aktif: ${activeRegeneration.progress.next_milestone_title}.`
      : "";
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent-forest)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              Pendampingan Aktif
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
              {APPLICATION_STATUS_LABELS[activeRegeneration.status]}
            </span>
          </div>
          <p className="font-serif text-lg font-medium tracking-tight text-[var(--ink-primary)]">
            {activeRegeneration.program?.title ?? "Program Regenerasi"}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Progres milestone: {activeRegeneration.progress.approved_count} dari{" "}
            {activeRegeneration.progress.total_count} disetujui (
            {activeRegeneration.progress.progress_percent}%).{nextLabel}
          </p>
          <progress
            aria-label="Progres milestone Program Regenerasi"
            value={activeRegeneration.progress.progress_percent}
            max={100}
            className="h-2 w-full max-w-md overflow-hidden rounded-full accent-primary"
          />
        </div>
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${activeRegeneration.id}`}
        >
          Lanjutkan Pendampingan
        </DiscoveryLink>
      </div>
    );
  }

  const pendingRegeneration = summary.pending_application;
  if (pendingRegeneration) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent-terracotta)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="grid min-w-0 gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              Status Pendaftaran
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
              {APPLICATION_STATUS_LABELS[pendingRegeneration.status]}
            </span>
          </div>
          <p className="font-serif text-lg font-medium tracking-tight text-[var(--ink-primary)]">
            {pendingRegeneration.program?.title ?? "Program Regenerasi"}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Pendaftaranmu telah tercatat dan menunggu tinjauan mentor sebelum
            akses milestone dibuka.
          </p>
        </div>
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${pendingRegeneration.id}`}
        >
          Lihat Status Pendaftaran
        </DiscoveryLink>
      </div>
    );
  }

  const completedRegeneration = summary.completed_application;
  if (completedRegeneration) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent-forest)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="grid min-w-0 gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              Program Selesai · 100%
            </span>
          </div>
          <p className="font-serif text-lg font-medium tracking-tight text-[var(--ink-primary)]">
            {completedRegeneration.program?.title ?? "Program Regenerasi"}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Seluruh milestone dan evaluasi kompetensi mentor telah dituntaskan.
          </p>
        </div>
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${completedRegeneration.id}`}
        >
          Lihat Hasil Pendampingan
        </DiscoveryLink>
      </div>
    );
  }

  return null;
}

function LearningPreviewBody({
  overview,
}: Readonly<{ overview: LearningOverviewResult | null }>) {
  if (overview === null) {
    return (
      <div className="mt-6 grid justify-items-start gap-3 border-t border-white/20 pt-6">
        <output className="stitch-intro block text-sm text-[#e4dfd4]">
          Ringkasan pembelajaran bahasa daerah sementara tidak tersedia.
        </output>
        <Link
          href={userRoutes.belajar.href}
          className="ui-focus studio-tactile-btn-honey"
        >
          Buka Pembelajaran Bahasa
        </Link>
      </div>
    );
  }

  const activeCourse = overview.active_course;
  if (activeCourse) {
    return (
      <>
        <p className="stitch-mono mt-6 border-t border-white/20 pt-6 text-xs uppercase tracking-[0.08em] text-[#f5d08a]">
          {activeCourse.language.name} · {activeCourse.language.region}
        </p>
        <p className="stitch-intro text-sm text-[#e4dfd4]">
          <strong className="mr-2 font-serif text-2xl font-medium italic text-[#faf8f3]">
            {activeCourse.progress_percent}% selesai
          </strong>
          {activeCourse.completed_lessons} dari {activeCourse.total_lessons}{" "}
          pelajaran selesai · {overview.gamification.total_xp} XP ·{" "}
          {overview.gamification.streak.current_streak} hari beruntun
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <progress
            aria-label={`Progres ${activeCourse.language.name}`}
            value={activeCourse.progress_percent}
            max={100}
            className="h-2.5 w-full max-w-md overflow-hidden rounded-full bg-white/20 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-[#f5b841] [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-white/20 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#f5b841]"
          />
          <Link
            href={userRoutes.belajar.href}
            className="ui-focus studio-tactile-btn-honey"
          >
            Lanjutkan Belajar
          </Link>
        </div>
      </>
    );
  }

  if (overview.courses.length > 0) {
    return (
      <div className="mt-5 flex flex-col gap-3 border-t border-white/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-1.5">
          <p className="stitch-mono text-xs uppercase tracking-[0.08em] text-[#f5d08a]">
            {overview.courses.length} bahasa daerah tersedia
          </p>
          <p className="stitch-intro max-w-2xl text-sm leading-6 text-[#e4dfd4]">
            Pilih dari{" "}
            {overview.courses.map((course) => course.language.name).join(", ")}{" "}
            untuk mulai belajar kosakata dan percakapan sehari-hari.
          </p>
        </div>
        <Link
          href={userRoutes.belajar.href}
          className="ui-focus studio-tactile-btn-honey shrink-0 self-start sm:self-center"
        >
          Mulai Belajar
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 grid justify-items-start gap-3 border-t border-white/20 pt-6">
      <p className="stitch-intro text-sm text-[#e4dfd4]">
        Katalog pembelajaran bahasa daerah belum tersedia saat ini.
      </p>
      <Link
        href={userRoutes.belajar.href}
        className="ui-focus studio-tactile-btn-honey"
      >
        Lihat Pembelajaran Bahasa
      </Link>
    </div>
  );
}

export default async function UserHomepage() {
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const [
    { locations, unavailable },
    archive,
    learningOverview,
    regenerationSummary,
    workshopSummary,
    practice,
  ] = await Promise.all([
    readCulturePreview("/arsip-budaya"),
    listCultures({ sort: "name", page: 1, page_size: 24 }).catch(() => null),
    readUserLearningOverview(client, profile.id).catch(
      (): LearningOverviewResult | null => null,
    ),
    readUserRegenerationSummary(client, profile.id).catch(
      (): RegenerationSummaryResult | null => null,
    ),
    readUserWorkshopSummary(client, profile.id).catch(
      (): WorkshopSummaryResult | null => null,
    ),
    readPublicLandingLanguages(),
  ]);
  const featured =
    locations.find((place) => place.name === "Kampung Naga") ?? locations[0];
  const nearbyPlaces =
    archive?.items.flatMap((item) =>
      item.locations.flatMap((location) =>
        location.latitude === null || location.longitude === null
          ? []
          : [
              {
                name: item.name,
                detailHref: "/arsip-budaya/" + item.slug,
                coordinates: [location.latitude, location.longitude] as const,
              },
            ],
      ),
    ) ?? [];

  const course = learningOverview?.active_course;
  const continueHref = resolveContinueLearningHref(course ?? null);
  const totalXp = learningOverview?.gamification.total_xp ?? 0;
  const streakDays = learningOverview?.gamification.streak.current_streak ?? 0;

  const usedHomePhotoFamilies = new Set<string>();
  const featuredPrograms = assignUniqueCataloguePhotos(
    regenerationSummary?.featured_programs ?? [],
    usedHomePhotoFamilies,
  );
  const featuredWorkshops = assignUniqueCataloguePhotos(
    workshopSummary?.featured_workshops ?? [],
    usedHomePhotoFamilies,
  );

  return (
    <main id="main-content" tabIndex={-1} className="user-content user-home">
      <div className="ue-bento-hero">
        {featured && (
          <section
            className="user-featured"
            aria-label="Sorotan budaya Nusantara"
          >
            {featured.photo && (
              <DiscoveryPhoto
                src={
                  featured.name === "Kampung Naga"
                    ? "/images/discovery/home-naga.webp"
                    : featured.photo
                }
                alt=""
                sizes="100vw"
                preload
              />
            )}
          </section>
        )}
        <aside
          className="ue-pulse-panel"
          aria-label="Ringkasan perjalanan budaya"
        >
          <header className="user-welcome grid gap-1.5">
            <h1 className="stitch-display">
              <span>
                Merawat cerita
                <br />
                <em>budaya Nusantara</em>
              </span>
            </h1>
            <p className="home-intro">
              Temukan destinasi adat, pelajari bahasa daerah dari penuturnya,
              dan ikuti workshop langsung bersama pelaku budaya lokal.
            </p>
            <div className="home-actions flex flex-wrap items-center gap-3 lg:gap-4">
              <Link className="home-pill" href="#arsip">
                <Compass size={16} /> Jelajahi Peta Budaya
              </Link>
              <Link className="home-pill" href="#bahasa-daerah">
                Lanjutkan Belajar
              </Link>
              {featured?.photo && (
                <span className="flex items-center gap-2 text-sm font-medium lg:ml-auto">
                  <MapPin size={16} />
                  {featured.name}, {featured.region}
                </span>
              )}
            </div>
          </header>
        </aside>
      </div>
      <QuickStrip
        selections={(archive?.items ?? [])
          .map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category.slug,
            categoryLabel: item.category.name,
            description: item.description,
            photo: userCataloguePhoto(
              item.slug,
              archivePhoto(item.media[0]?.storage_path),
            ),
            region: regionName(item.locations[0]),
            detailHref: "/arsip-budaya/" + item.slug,
          }))
          .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)))}
        locations={nearbyPlaces}
        href={continueHref}
        active={!!course}
        xp={totalXp}
        progress={
          course
            ? course.completed_lessons +
              " dari " +
              course.total_lessons +
              " pelajaran selesai"
            : (learningOverview?.courses.length ?? 0) + " bahasa tersedia"
        }
      />

      <CulturalMapSection
        mode="user"
        locations={locations}
        unavailable={unavailable}
      />
      <div className="user-discovery-grid">
        <section
          id="program-regenerasi"
          className="user-regeneration-preview"
          aria-labelledby="user-programs-title"
        >
          <div className="user-section-heading flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="user-programs-title">Program Regenerasi</h2>
              <p className="home-title">
                Belajar langsung bersama <em>mentor</em> budaya
              </p>
              <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                Bangun portofolio keterampilan seni tradisi bersama mentor
                terverifikasi.
              </p>
            </div>
            <DiscoveryLink href={userRoutes.regenerasi.href} variant="text">
              Lihat Semua Program
            </DiscoveryLink>
          </div>
          {regenerationSummary === null ? (
            <output className="stitch-intro block">
              Ringkasan Program Regenerasi sementara tidak tersedia.
            </output>
          ) : (
            <>
              <RegenerationStatusBanner summary={regenerationSummary} />
              {featuredPrograms.length === 0 ? (
                <p className="stitch-intro">
                  Belum ada program regenerasi yang dipublikasikan saat ini.
                </p>
              ) : (
                <ProgramSwipeRail itemCount={featuredPrograms.length}>
                  {featuredPrograms.map((program) => (
                    <article key={program.slug} className="home-program-card">
                      <div className="home-card-media">
                        {program.resolvedPhoto && (
                          <DiscoveryPhoto
                            src={program.resolvedPhoto}
                            alt=""
                            sizes="(min-width: 1024px) 32vw, (min-width: 768px) 48vw, 85vw"
                          />
                        )}
                        <span className="home-card-category">
                          {program.category}
                        </span>
                      </div>
                      <div className="home-card-body">
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ebf3ec] text-sm font-bold text-primary">
                            {program.mentor.display_name.charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <strong className="block truncate text-sm font-semibold text-[var(--ink-primary)]">
                              {program.mentor.display_name}
                            </strong>
                            <p className="truncate text-xs text-[var(--ink-secondary)]">
                              {program.region}
                            </p>
                          </div>
                        </div>
                        {program.mentor.verified && (
                          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#ebf3ec] px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                            <BadgeCheck size={13} aria-hidden="true" />
                            Mitra terverifikasi
                          </span>
                        )}
                        <h3>
                          <HomeDetail
                            title={program.title}
                            description={program.summary}
                            photo={program.resolvedPhoto}
                            meta={program.region}
                            href={"/regenerasi/" + program.slug}
                            className="home-card-title-link ui-focus"
                            action="Buka program"
                          >
                            {program.title}
                          </HomeDetail>
                        </h3>
                        <p className="home-card-summary">{program.summary}</p>
                        <div className="home-card-footer">
                          <span className="home-card-quota stitch-mono tabular-nums">
                            {program.duration_weeks} minggu ·{" "}
                            {program.milestone_count} tahap
                          </span>
                          <HomeDetail
                            title={program.title}
                            description={program.summary}
                            photo={program.resolvedPhoto}
                            meta={program.region}
                            href={"/regenerasi/" + program.slug}
                            className="home-pill ui-focus"
                            action="Buka program"
                          >
                            Lihat Program
                          </HomeDetail>
                        </div>
                      </div>
                    </article>
                  ))}
                </ProgramSwipeRail>
              )}
            </>
          )}
        </section>
        <section
          id="katalog-workshop"
          className="user-workshops-panel"
          aria-labelledby="user-workshops-title"
        >
          <div className="user-section-heading flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="user-workshops-title">Katalog Workshop</h2>
              <p className="home-title">
                Sesi praktik bersama <em>pelaku seni</em>
              </p>
            </div>
            <DiscoveryLink href={userRoutes.workshop.href} variant="text">
              Lihat Semua Workshop
            </DiscoveryLink>
          </div>
          <WorkshopPreviewBody
            summary={workshopSummary}
            featuredWorkshops={featuredWorkshops}
          />
        </section>
      </div>
      <div className="user-discovery-grid">
        <section
          id="bahasa-daerah"
          className="user-learning-preview"
          aria-labelledby="user-learning-title"
        >
          <h2 id="user-learning-title">Pembelajaran Bahasa Daerah</h2>
          <HomePractice
            items={practice.items}
            streak={streakDays}
            xp={totalXp}
            courses={
              learningOverview?.courses.map((item) => ({
                slug: item.language.slug,
                region: item.language.region,
                nextLesson: item.next_lesson_title,
                progress: item.progress_percent,
                completed: item.completed_lessons,
                total: item.total_lessons,
                href: resolveContinueLearningHref(item),
              })) ?? []
            }
          />
          <LearningPreviewBody overview={learningOverview} />
        </section>
      </div>
      <HomeFooter />
    </main>
  );
}
