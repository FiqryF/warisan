import { userCataloguePhoto } from "@/features/discovery/user-catalogue-photos";
import { HomeDetail } from "@/features/discovery/components/home-detail";
import { HomePractice } from "@/features/discovery/components/home-practice";
import { readPublicLandingLanguages } from "@/features/learning/server/catalogue";
import Link from "next/link";
import { BadgeCheck, ArrowRight, Compass, MapPin } from "lucide-react";
import {
  QuickStrip,
  HomeFooter,
} from "@/features/discovery/components/home-exploration";
import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { archivePhoto, regionName } from "@/features/exploration/presentation";
import { listCultures } from "@/features/exploration/server/catalogue";
import { readCulturePreview } from "@/features/exploration/server/preview";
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
import { readUserPortfolioPreview } from "@/features/portfolio/server/catalogue";
import {
  DiscoveryIcon,
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";
import {
  regenerationPreview,
  UserArchivePreview,
  UserCultureMap,
} from "@/features/discovery/components/user-discovery-previews";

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
type PortfolioPreviewResult = Awaited<
  ReturnType<typeof readUserPortfolioPreview>
>;

function PortfolioPreviewBody({
  preview,
}: Readonly<{ preview: PortfolioPreviewResult | null }>) {
  if (preview === null) {
    return (
      <p>Simpan karya dan keterampilan budaya yang sudah kamu pelajari.</p>
    );
  }
  const hasAny =
    preview.stats.verified_skills_count > 0 ||
    preview.stats.cultural_works_count > 0 ||
    preview.stats.completed_lessons_count > 0 ||
    preview.stats.attended_workshops_count > 0;
  if (!hasAny) {
    return (
      <p>
        Portofolio Anda masih kosong (
        {preview.visibility === "public" ? "Publik" : "Privat"}). Mulai bangun
        karya budaya mandiri atau selesaikan Program Regenerasi.
      </p>
    );
  }
  return (
    <div className="grid gap-1">
      <p className="stitch-mono">
        {preview.stats.verified_skills_count} keterampilan tervalidasi ·{" "}
        {preview.stats.cultural_works_count} karya budaya ·{" "}
        {preview.stats.attended_workshops_count} workshop dihadiri
      </p>
      {preview.latest_skill && (
        <p className="text-xs text-muted-foreground">
          Validasi terbaru: <strong>{preview.latest_skill.skill_name}</strong> (
          {preview.latest_skill.program_title})
        </p>
      )}
      {!preview.latest_skill && preview.latest_work && (
        <p className="text-xs text-muted-foreground">
          Karya terbaru: <strong>{preview.latest_work.title}</strong> (
          {preview.latest_work.culture_name})
        </p>
      )}
    </div>
  );
}

function WorkshopPreviewBody({
  summary,
}: Readonly<{ summary: WorkshopSummaryResult | null }>) {
  if (summary === null) {
    return (
      <output className="stitch-intro block">
        Ringkasan katalog workshop sementara tidak tersedia.
      </output>
    );
  }

  const featured = summary.featured_workshops.slice(0, 4).map((item) => ({
    ...item,
    photo: userCataloguePhoto(item.slug, item.photo ?? ""),
  }));
  const latestBooking = summary.recent_bookings[0] ?? null;

  return (
    <div className="grid gap-3">
      {latestBooking && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
          <p className="stitch-mono text-primary">
            Reservasi Terbaru · {formatBookingStatusLabel(latestBooking.status)}
          </p>
          <p className="mt-0.5 font-semibold text-foreground">
            {latestBooking.workshop_title} (
            {formatShortWorkshopDate(latestBooking.starts_at)})
          </p>
          <div className="mt-1 flex flex-wrap gap-3">
            <DiscoveryLink
              href={`/workshop/reservasi/${latestBooking.id}`}
              variant="text"
            >
              Lihat Reservasi
            </DiscoveryLink>
            {latestBooking.ticket && (
              <DiscoveryLink
                href={`/workshop/tiket/${latestBooking.ticket.id}`}
                variant="text"
              >
                Buka E-Tiket ({latestBooking.ticket.ticket_code})
              </DiscoveryLink>
            )}
          </div>
        </div>
      )}

      <div className="user-workshop-list">
        {featured.map((item) => (
          <article key={item.id}>
            {item.photo && (
              <div className="user-preview-photo">
                <DiscoveryPhoto
                  src={item.photo}
                  alt=""
                  sizes="(min-width:1024px) 45vw, 160px"
                />
              </div>
            )}
            <div>
              <div className="workshop-heading">
                <HomeDetail
                  title={item.title}
                  description={item.summary}
                  meta={item.region + " · " + formatRupiah(item.price)}
                  action="Lihat jadwal"
                  photo={item.photo}
                  href={"/workshop/" + item.slug}
                  className="ui-focus"
                >
                  <h3>{item.title}</h3>
                </HomeDetail>
                <span className="hidden lg:block text-sm font-bold">
                  {formatRupiah(item.price)}
                </span>
              </div>
              <p className="stitch-mono">
                {item.region}
                <span className="lg:hidden"> · {formatRupiah(item.price)}</span>
              </p>
              <p className="lg:hidden">{item.summary}</p>
              <p className="hidden lg:block">
                {item.total_remaining_seats > 0
                  ? "Tersisa " + item.total_remaining_seats + " tempat"
                  : "Belum ada kuota"}{" "}
                · {item.demo_label}
              </p>
            </div>
          </article>
        ))}
      </div>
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

function RegenerationPreviewBody({
  summary,
}: Readonly<{ summary: RegenerationSummaryResult | null }>) {
  if (summary === null) {
    return (
      <output className="stitch-intro block">
        Ringkasan Program Regenerasi sementara tidak tersedia.
      </output>
    );
  }

  const activeRegeneration = summary.active_participant;
  if (activeRegeneration) {
    const nextLabel = activeRegeneration.progress.next_milestone_title
      ? ` Tahap aktif: ${activeRegeneration.progress.next_milestone_title}.`
      : "";
    return (
      <article>
        <p className="stitch-mono">
          {activeRegeneration.program?.region ?? "Program Aktif"} ·{" "}
          {APPLICATION_STATUS_LABELS[activeRegeneration.status]}
        </p>
        <h3>{activeRegeneration.program?.title ?? "Program Regenerasi"}</h3>
        <p>
          Progres milestone: {activeRegeneration.progress.approved_count} dari{" "}
          {activeRegeneration.progress.total_count} disetujui (
          {activeRegeneration.progress.progress_percent}%).{nextLabel}
        </p>
        <progress
          aria-label="Progres milestone Program Regenerasi"
          value={activeRegeneration.progress.progress_percent}
          max={100}
          className="h-2 w-full overflow-hidden rounded-full accent-primary"
        />
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${activeRegeneration.id}`}
        >
          Lanjutkan Pendampingan
        </DiscoveryLink>
      </article>
    );
  }

  const pendingRegeneration = summary.pending_application;
  if (pendingRegeneration) {
    return (
      <article>
        <p className="stitch-mono">
          Status Pendaftaran ·{" "}
          {APPLICATION_STATUS_LABELS[pendingRegeneration.status]}
        </p>
        <h3>{pendingRegeneration.program?.title ?? "Program Regenerasi"}</h3>
        <p>
          Pendaftaranmu telah tercatat dan menunggu tinjauan mentor sebelum
          akses milestone dibuka.
        </p>
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${pendingRegeneration.id}`}
        >
          Lihat Status Pendaftaran
        </DiscoveryLink>
      </article>
    );
  }

  const completedRegeneration = summary.completed_application;
  if (completedRegeneration) {
    return (
      <article>
        <p className="stitch-mono">Program Selesai · 100%</p>
        <h3>{completedRegeneration.program?.title ?? "Program Regenerasi"}</h3>
        <p>
          Seluruh milestone dan evaluasi kompetensi mentor telah dituntaskan.
        </p>
        <DiscoveryLink
          href={`${userRoutes.regenerasi.href}/aplikasi/${completedRegeneration.id}`}
        >
          Lihat Hasil Pendampingan
        </DiscoveryLink>
      </article>
    );
  }

  const featuredProgram = summary.featured_programs[0] ?? null;
  if (featuredProgram) {
    return (
      <article>
        <div className="user-preview-photo">
          <DiscoveryPhoto
            src={userCataloguePhoto(
              featuredProgram.slug,
              regenerationPreview.photo,
            )}
            alt=""
            sizes="(min-width: 1024px) 35vw, 90vw"
          />
        </div>
        <p className="stitch-mono">
          {featuredProgram.region} · {featuredProgram.duration_weeks} minggu ·{" "}
          {featuredProgram.demo_label ?? "Terbuka"}
        </p>
        <h3>{featuredProgram.title}</h3>
        <p>
          {featuredProgram.summary} Tersedia {summary.total_programs} program
          regenerasi demonstrasi berbasis database.
        </p>
      </article>
    );
  }

  return (
    <p className="stitch-intro">
      Belum ada program regenerasi yang dipublikasikan saat ini.
    </p>
  );
}

function LearningPreviewBody({
  overview,
}: Readonly<{ overview: LearningOverviewResult | null }>) {
  if (overview === null) {
    return (
      <>
        <output className="stitch-intro block">
          Ringkasan pembelajaran bahasa daerah sementara tidak tersedia.
        </output>
        <DiscoveryLink href={userRoutes.belajar.href}>
          Buka Pembelajaran Bahasa
        </DiscoveryLink>
      </>
    );
  }

  const activeCourse = overview.active_course;
  if (activeCourse) {
    const continueHref = resolveContinueLearningHref(activeCourse);
    return (
      <>
        <p className="stitch-mono">
          {activeCourse.language.name} · {activeCourse.language.region}
        </p>
        <p className="user-word-example">
          {activeCourse.progress_percent}% selesai
        </p>
        <p className="stitch-intro">
          {activeCourse.completed_lessons} dari {activeCourse.total_lessons}{" "}
          pelajaran selesai · {overview.gamification.total_xp} XP ·{" "}
          {overview.gamification.streak.current_streak} hari beruntun.
        </p>
        <progress
          aria-label={`Progres ${activeCourse.language.name}`}
          value={activeCourse.progress_percent}
          max={100}
          className="h-2 w-full overflow-hidden rounded-full accent-primary"
        />
        <DiscoveryLink href={continueHref}>Lanjutkan Belajar</DiscoveryLink>
      </>
    );
  }

  if (overview.courses.length > 0) {
    return (
      <>
        <p className="stitch-mono">
          {overview.courses.length} bahasa daerah tersedia
        </p>
        <p className="stitch-intro">
          Pilih dari{" "}
          {overview.courses.map((course) => course.language.name).join(", ")}{" "}
          untuk mulai belajar kosakata dan percakapan sehari-hari.
        </p>
        <DiscoveryLink href={userRoutes.belajar.href}>
          Mulai Belajar
        </DiscoveryLink>
      </>
    );
  }

  return (
    <>
      <p className="stitch-intro">
        Katalog pembelajaran bahasa daerah belum tersedia saat ini.
      </p>
      <DiscoveryLink href={userRoutes.belajar.href}>
        Lihat Pembelajaran Bahasa
      </DiscoveryLink>
    </>
  );
}

export default async function UserHomepage() {
  const { profile } = await requirePageAccount("user");
  const name = profile.full_name.trim();
  const client = await createRequestSupabaseClient();
  const [
    { locations, unavailable },
    archive,
    learningOverview,
    regenerationSummary,
    workshopSummary,
    portfolioPreview,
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
    readUserPortfolioPreview(client, profile.id).catch(
      (): PortfolioPreviewResult | null => null,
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
  const verifiedSkills = portfolioPreview?.stats.verified_skills_count ?? 0;
  const culturalWorks = portfolioPreview?.stats.cultural_works_count ?? 0;

  return (
    <main id="main-content" tabIndex={-1} className="user-content user-home">
      <div className="ue-bento-hero">
        {featured && (
          <section
            className="user-featured"
            aria-labelledby="user-featured-title"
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
            <div className="user-featured-copy">
              <p className="stitch-mono inline-flex w-fit items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs text-white backdrop-blur-sm">
                <DiscoveryIcon name="location_on" /> {featured.region}
              </p>
              <h2 id="user-featured-title">
                Mengenal <em>{featured.name}.</em>
              </h2>
              <DiscoveryLink
                variant="light"
                href={featured.detailHref ?? userRoutes.arsip.href}
              >
                Jelajahi Budaya
              </DiscoveryLink>
            </div>
          </section>
        )}
        <aside
          className="ue-pulse-panel"
          aria-label="Ringkasan perjalanan budaya"
        >
          <header className="user-welcome grid gap-1.5">
            <p className="home-greeting hidden lg:flex">
              Halo, {name || "Pelestari"} — selamat datang kembali
            </p>
            <p className="user-editorial-eyebrow">Ekosistem Budaya Nusantara</p>
            <h1 className="stitch-display">
              <span className="lg:hidden">
                {name ? "Halo, " + name + "!" : "Halo, Pelestari!"}
              </span>
              <span className="hidden lg:inline">
                Merawat cerita
                <br />
                <em>budaya Nusantara</em>
              </span>
            </h1>
            <p className="lg:hidden">
              Budaya apa yang ingin kamu kenali hari ini?
            </p>
            <p className="home-intro hidden lg:block">
              Temukan destinasi adat, pelajari bahasa daerah dari penuturnya,
              dan ikuti workshop langsung bersama pelaku budaya lokal.
            </p>
            <div className="home-actions hidden lg:flex items-center flex-wrap gap-4">
              <Link className="home-pill" href="#arsip">
                <Compass size={16} /> Jelajahi Peta Budaya
              </Link>
              <Link className="home-pill" href="#bahasa-daerah">
                Lanjutkan Belajar <ArrowRight size={16} />
              </Link>
              {featured?.photo && (
                <span className="ml-auto flex items-center gap-2 text-sm font-medium">
                  <MapPin size={16} />
                  {featured.name}, {featured.region}
                </span>
              )}
            </div>
          </header>
          <dl className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-border bg-surface-sage/70 p-3.5">
              <dt className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Total XP
              </dt>
              <dd className="mt-1 font-display text-xl font-extrabold text-primary">
                {totalXp} XP
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface-sage/70 p-3.5">
              <dt className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Streak (WIB)
              </dt>
              <dd className="mt-1 font-display text-xl font-extrabold text-primary">
                {streakDays} hari
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface-sage/70 p-3.5">
              <dt className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Kompetensi
              </dt>
              <dd className="mt-1 font-display text-xl font-extrabold text-primary">
                {verifiedSkills}
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface-sage/70 p-3.5">
              <dt className="stitch-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Karya Budaya
              </dt>
              <dd className="mt-1 font-display text-xl font-extrabold text-primary">
                {culturalWorks}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <DiscoveryLink href={userRoutes.arsip.href}>
              Buka Arsip Budaya
            </DiscoveryLink>
            <DiscoveryLink href={userRoutes.asisten.href} variant="outline">
              Tanya Asisten AI
            </DiscoveryLink>
          </div>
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

      <UserCultureMap
        overview
        locations={locations}
        unavailable={unavailable}
      />
      <div className="lg:hidden">
        <UserArchivePreview locations={locations} />
      </div>
      <div className="user-discovery-grid">
        <section
          id="program-regenerasi"
          className="user-regeneration-preview"
          aria-labelledby="user-programs-title"
        >
          <h2 id="user-programs-title">Program Regenerasi</h2>
          <p className="home-title hidden lg:block">
            Belajar langsung bersama <em>mentor</em> budaya
          </p>
          <p className="hidden lg:block">
            Bangun portofolio keterampilan seni tradisi bersama mentor
            terverifikasi.
          </p>
          <div className="home-programs">
            <div className="home-program-lead">
              <RegenerationPreviewBody summary={regenerationSummary} />
              <Link
                className="ui-focus hidden lg:inline-flex items-center gap-2 font-semibold"
                href="/regenerasi"
              >
                Jelajahi Program <ArrowRight size={16} />
              </Link>
            </div>
            {regenerationSummary?.featured_programs
              .slice(1, 3)
              .map((program) => (
                <article key={program.slug} className="home-mentor hidden">
                  <div className="mentor-image relative">
                    {userCataloguePhoto(program.slug, "") && (
                      <DiscoveryPhoto
                        src={userCataloguePhoto(program.slug, "")}
                        alt=""
                        sizes="30vw"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#ebf3ec] font-bold text-primary">
                      {program.mentor.display_name.charAt(0)}
                    </span>
                    <div>
                      <strong>{program.mentor.display_name}</strong>
                      <p className="text-xs">{program.region}</p>
                    </div>
                  </div>
                  {program.mentor.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      <BadgeCheck size={15} />
                      Mitra terverifikasi
                    </span>
                  )}
                  <h3>{program.title}</h3>
                  <p>{program.summary}</p>
                  <p className="stitch-mono">
                    {program.duration_weeks} minggu · {program.milestone_count}{" "}
                    tahap
                  </p>
                  <HomeDetail
                    title={program.title}
                    description={program.summary}
                    photo={userCataloguePhoto(program.slug, "")}
                    meta={program.region}
                    href={"/regenerasi/" + program.slug}
                    className="home-pill ui-focus"
                    action="Buka program"
                  >
                    Lihat Program
                  </HomeDetail>
                </article>
              ))}
          </div>
          <DiscoveryLink href={userRoutes.regenerasi.href} variant="text">
            Lihat Semua Program
          </DiscoveryLink>
        </section>
        <section
          id="katalog-workshop"
          className="user-workshops-panel"
          aria-labelledby="user-workshops-title"
        >
          <div className="user-section-heading">
            <h2 id="user-workshops-title">Katalog Workshop</h2>
          </div>
          <p className="home-title hidden lg:block">
            Sesi praktik bersama <em>pelaku seni</em>
          </p>
          <WorkshopPreviewBody summary={workshopSummary} />
          <DiscoveryLink href={userRoutes.workshop.href} variant="text">
            Lihat Semua Workshop
          </DiscoveryLink>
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
        <section
          className="user-assistant-preview"
          aria-labelledby="user-assistant-title"
        >
          <h2 id="user-assistant-title">Asisten Budaya AI</h2>
          <p>Apa bedanya angklung dan calung?</p>
          <DiscoveryLink href={userRoutes.asisten.href} variant="outline">
            Buka Asisten Budaya
          </DiscoveryLink>
        </section>
      </div>
      <div className="user-discovery-grid user-personal-preview">
        <section
          className="user-personal-card"
          aria-labelledby="user-activity-title"
        >
          <h2 id="user-activity-title">Aktivitas Saya</h2>
          <p className="lg:hidden">
            Mulai dari budaya atau bahasa yang ingin kamu pelajari.
          </p>
          <p className="hidden lg:block">
            {totalXp} XP · {streakDays} hari beruntun · {verifiedSkills}{" "}
            keterampilan · {culturalWorks} karya budaya
          </p>
          <DiscoveryLink href={userRoutes.aktivitas.href} variant="text">
            Buka Aktivitas Saya
          </DiscoveryLink>
        </section>
        <section
          className="user-personal-card"
          aria-labelledby="user-portfolio-title"
        >
          <h2 id="user-portfolio-title">Portofolio</h2>
          <PortfolioPreviewBody preview={portfolioPreview} />
          <DiscoveryLink href={userRoutes.portofolio.href} variant="text">
            Buka Portofolio
          </DiscoveryLink>
        </section>
      </div>
      <HomeFooter />
    </main>
  );
}
