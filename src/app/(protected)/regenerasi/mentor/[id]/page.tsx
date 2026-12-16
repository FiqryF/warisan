import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { Badge, Card } from "@/components/ui/surfaces";
import { readPublicMentor } from "@/features/regeneration/server/catalogue";

export const metadata: Metadata = {
  title: "Profil Mentor Budaya | WARISAN",
};

export default async function MentorProfilePage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  await requirePageAccount("user");
  const { id } = await params;
  const mentor = await readPublicMentor(id);
  if (!mentor) notFound();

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
            Kembali ke Program Regenerasi
          </Link>
        </div>

        <header className="grid gap-3 rounded-2xl border border-border bg-surface-sage p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            {mentor.is_demo && (
              <Badge className="bg-primary text-primary-foreground">
                Mentor Demonstrasi
              </Badge>
            )}
            {mentor.verified && (
              <Badge className="bg-background text-primary border border-border">
                <CheckCircle2 size={14} aria-hidden="true" className="mr-1" />
                {mentor.is_demo
                  ? "Terverifikasi (Fixture Pengembangan)"
                  : "Mitra Terverifikasi"}
              </Badge>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
            {mentor.display_name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <MapPin size={15} aria-hidden="true" className="text-primary" />
            {mentor.region} · {mentor.expertise}
          </p>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
            {mentor.bio}
          </p>
          <p className="text-xs text-muted-foreground">
            Demi privasi, kontak pribadi, dokumen verifikasi, dan informasi
            internal tidak ditampilkan pada profil publik.
          </p>
        </header>

        <section
          aria-labelledby="program-mentor-heading"
          className="grid gap-4"
        >
          <h2
            id="program-mentor-heading"
            className="font-display text-xl font-bold text-primary"
          >
            Program Regenerasi Terkait ({mentor.programs.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {mentor.programs.map((program) => (
              <Card
                key={program.id}
                className="flex flex-col justify-between gap-4 bg-background p-5"
              >
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {program.demo_label && (
                      <Badge className="bg-secondary text-primary">
                        {program.demo_label}
                      </Badge>
                    )}
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {program.duration_weeks} minggu ·{" "}
                      {program.milestone_count} milestone
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-primary">
                    {program.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {program.summary}
                  </p>
                </div>
                <div>
                  <Link
                    href={`/regenerasi/${program.slug}`}
                    className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    Buka Detail Program
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
