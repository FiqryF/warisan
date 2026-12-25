import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/ui/back-button";
import { Badge, Card } from "@/components/ui/surfaces";
import { formatSkillLevelLabel } from "@/features/portfolio/engine";
import { uuidSchema } from "@/features/portfolio/schemas";
import { readPublicPortfolioByUserId } from "@/features/portfolio/server/catalogue";

export const dynamic = "force-dynamic";

interface PublicPortfolioPageProps {
  readonly params: Promise<{ userId: string }>;
}

export async function generateMetadata({
  params,
}: PublicPortfolioPageProps): Promise<Metadata> {
  const { userId } = await params;
  if (!uuidSchema.safeParse(userId).success) {
    return { title: "Portofolio Tidak Tersedia | WARISAN" };
  }
  const portfolio = await readPublicPortfolioByUserId(userId);
  if (!portfolio) {
    return { title: "Portofolio Bersifat Privat | WARISAN" };
  }
  return {
    title: `Portofolio Budaya ${portfolio.owner.display_name} | WARISAN`,
    description:
      portfolio.owner.bio ??
      "Proyeksi publik portofolio keterampilan dan karya budaya WARISAN.",
  };
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function PublicPortfolioPage({
  params,
}: PublicPortfolioPageProps) {
  const { userId } = await params;
  if (!uuidSchema.safeParse(userId).success) notFound();

  const portfolio = await readPublicPortfolioByUserId(userId);
  if (!portfolio) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="stitch-frame grid gap-6 pb-16 pt-28"
    >
      <div>
        <BackButton fallbackHref="/" label="Kembali" />
      </div>
      <header className="grid gap-4 rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-primary text-primary-foreground">
            Portofolio Publik WARISAN
          </Badge>
          <Badge>Tampilan Hanya-Baca</Badge>
        </div>
        <h1 className="stitch-display text-3xl font-extrabold text-primary">
          {portfolio.owner.display_name}
        </h1>
        {portfolio.owner.bio && (
          <p className="max-w-3xl text-sm text-muted-foreground">
            {portfolio.owner.bio}
          </p>
        )}

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Keterampilan Tervalidasi
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.verified_skills_count}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Karya Budaya Publik
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.public_works_count}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Pelajaran Bahasa & XP
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.completed_lessons_count}{" "}
              <span className="text-xs font-semibold text-muted-foreground">
                ({portfolio.stats.total_xp} XP)
              </span>
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/80 p-3">
            <dt className="stitch-mono text-xs text-muted-foreground">
              Workshop Dihadiri
            </dt>
            <dd className="font-display text-2xl font-extrabold text-primary">
              {portfolio.stats.attended_workshops_count}
            </dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="public-skills-heading" className="grid gap-3">
        <h2
          id="public-skills-heading"
          className="font-display text-xl font-bold text-primary"
        >
          Keterampilan Tervalidasi ({portfolio.verified_skills.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          {portfolio.disclaimers.verified_skill}
        </p>
        {portfolio.verified_skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada keterampilan tervalidasi yang ditampilkan.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {portfolio.verified_skills.map((skill) => (
              <Card key={skill.id} className="grid gap-2 bg-surface-sage p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge className="bg-primary text-primary-foreground">
                    Keterampilan Tervalidasi
                  </Badge>
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {formatSkillLevelLabel(skill.level)}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-primary">
                  {skill.skill_name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {skill.verification_statement}
                </p>
                <p className="text-xs text-foreground">
                  Budaya: <strong>{skill.culture_name}</strong> · Program:{" "}
                  <strong>{skill.program_title}</strong> · Mentor:{" "}
                  <strong>{skill.mentor_name}</strong> ·{" "}
                  {formatDate(skill.validated_at)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="public-works-heading" className="grid gap-3">
        <h2
          id="public-works-heading"
          className="font-display text-xl font-bold text-primary"
        >
          Karya Budaya Publik ({portfolio.cultural_works.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          {portfolio.disclaimers.cultural_work}
        </p>
        {portfolio.cultural_works.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada karya budaya yang dipilih untuk ditampilkan secara publik.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {portfolio.cultural_works.map((work) => (
              <Card key={work.id} className="grid gap-3 bg-surface-sage p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>Karya Mandiri</Badge>
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {work.culture_name}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-primary">
                  {work.title}
                </h3>
                <p className="text-sm text-foreground">{work.description}</p>
                {work.media_signed_url && work.media_kind === "image" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={work.media_signed_url}
                    alt={`Media karya ${work.title}`}
                    className="max-h-56 w-full rounded-xl border border-border object-cover"
                  />
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section
          aria-labelledby="public-learning-heading"
          className="grid gap-3"
        >
          <h2
            id="public-learning-heading"
            className="font-display text-xl font-bold text-primary"
          >
            Pencapaian Pembelajaran
          </h2>
          <p className="text-xs text-muted-foreground">
            {portfolio.learning.disclaimer}
          </p>
          {portfolio.learning.courses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada pencapaian pembelajaran bahasa yang ditampilkan.
            </p>
          ) : (
            <div className="grid gap-3">
              {portfolio.learning.courses.map((course) => (
                <Card
                  key={course.course_id}
                  className="grid gap-1 bg-surface-sage p-4"
                >
                  <h3 className="font-display text-base font-bold text-primary">
                    {course.language_name} ({course.region})
                  </h3>
                  <p className="text-xs text-foreground">
                    {course.achievement_label}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section
          aria-labelledby="public-workshops-heading"
          className="grid gap-3"
        >
          <h2
            id="public-workshops-heading"
            className="font-display text-xl font-bold text-primary"
          >
            Partisipasi Budaya ({portfolio.attended_workshops.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            {portfolio.disclaimers.workshop}
          </p>
          {portfolio.attended_workshops.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada kehadiran workshop terverifikasi.
            </p>
          ) : (
            <div className="grid gap-3">
              {portfolio.attended_workshops.map((item) => (
                <Card
                  key={`${item.workshop_title}-${item.starts_at}`}
                  className="grid gap-1 bg-surface-sage p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge>{item.verification_label}</Badge>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {item.workshop_region}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-primary">
                    {item.workshop_title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {item.organizer_name} · {formatDate(item.starts_at)}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      <div>
        <Link
          href="/"
          className="ui-focus text-sm font-semibold text-primary underline"
        >
          Kembali ke Beranda WARISAN
        </Link>
      </div>
    </main>
  );
}
