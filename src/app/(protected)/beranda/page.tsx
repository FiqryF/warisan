import type { Metadata } from "next";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readCulturePreview } from "@/features/exploration/server/preview";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import { APPLICATION_STATUS_LABELS } from "@/features/regeneration/engine";
import { readUserRegenerationSummary } from "@/features/regeneration/server/catalogue";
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
  UserWorkshopList,
} from "@/features/discovery/components/user-discovery-previews";

export const metadata: Metadata = { title: "Beranda | WARISAN" };

type LearningOverviewResult = Awaited<
  ReturnType<typeof readUserLearningOverview>
>;
type RegenerationSummaryResult = Awaited<
  ReturnType<typeof readUserRegenerationSummary>
>;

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
            src={regenerationPreview.photo}
            alt="Pertunjukan angklung di Bandung"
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
  const [{ locations, unavailable }, learningOverview, regenerationSummary] =
    await Promise.all([
      readCulturePreview("/arsip-budaya"),
      readUserLearningOverview(client, profile.id).catch(
        (): LearningOverviewResult | null => null,
      ),
      readUserRegenerationSummary(client, profile.id).catch(
        (): RegenerationSummaryResult | null => null,
      ),
    ]);
  const featured = locations[0];

  return (
    <main id="main-content" tabIndex={-1} className="user-content user-home">
      <header className="user-welcome">
        <h1 className="stitch-display">
          {name ? "Halo, " + name + "!" : "Halo, Pelestari!"}
        </h1>
        <p>Budaya apa yang ingin kamu kenali hari ini?</p>
      </header>
      {featured && (
        <section
          className="user-featured"
          aria-labelledby="user-featured-title"
        >
          {featured.photo && (
            <DiscoveryPhoto
              src={featured.photo}
              alt=""
              sizes="(min-width: 1024px) 72vw, 100vw"
            />
          )}
          <div className="user-featured-copy">
            <p className="stitch-mono">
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
      <UserCultureMap
        overview
        locations={locations}
        unavailable={unavailable}
      />
      <UserArchivePreview locations={locations} />
      <div className="user-discovery-grid">
        <section
          className="user-regeneration-preview"
          aria-labelledby="user-programs-title"
        >
          <h2 id="user-programs-title">Program Regenerasi</h2>
          <RegenerationPreviewBody summary={regenerationSummary} />
          <DiscoveryLink href={userRoutes.regenerasi.href} variant="text">
            Lihat Semua Program
          </DiscoveryLink>
        </section>
        <section aria-labelledby="user-workshops-title">
          <div className="user-section-heading">
            <h2 id="user-workshops-title">Katalog Workshop</h2>
          </div>
          <UserWorkshopList overview />
          <DiscoveryLink href={userRoutes.workshop.href} variant="text">
            Lihat Semua Workshop
          </DiscoveryLink>
        </section>
      </div>
      <div className="user-discovery-grid">
        <section
          className="user-learning-preview"
          aria-labelledby="user-learning-title"
        >
          <h2 id="user-learning-title">Pembelajaran Bahasa Daerah</h2>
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
        <section aria-labelledby="user-activity-title">
          <h2 id="user-activity-title">Aktivitas Saya</h2>
          <p>Mulai dari budaya atau bahasa yang ingin kamu pelajari.</p>
          <DiscoveryLink href={userRoutes.aktivitas.href} variant="text">
            Buka Aktivitas Saya
          </DiscoveryLink>
        </section>
        <section aria-labelledby="user-portfolio-title">
          <h2 id="user-portfolio-title">Portofolio</h2>
          <p>Simpan karya dan keterampilan budaya yang sudah kamu pelajari.</p>
          <DiscoveryLink href={userRoutes.portofolio.href} variant="text">
            Buka Portofolio
          </DiscoveryLink>
        </section>
      </div>
    </main>
  );
}
