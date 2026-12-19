import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import type { AiRecommendation } from "../schemas";
import type { RankedKnowledgeChunk } from "../engine";
import { listPublishedCourses } from "@/features/learning/server/catalogue";
import { listPublishedRegenerationPrograms } from "@/features/regeneration/server/catalogue";
import { listPublishedWorkshops } from "@/features/experiences/server/catalogue";
import { formatRupiah } from "@/features/experiences/engine";

export interface FeatureIntegrationResult {
  readonly recommendations: AiRecommendation[];
  readonly livePlatformSnapshot: string | null;
}

function asksAboutWorkshops(message: string): boolean {
  return /\b(workshop|reservasi|tiket|jadwal\s+workshop|harga\s+workshop|biaya\s+workshop|kuota\s+workshop|katalog\s+workshop)\b/i.test(
    message,
  );
}

function asksAboutRegeneration(message: string): boolean {
  return /\b(regenerasi|mentor|pendampingan|program\s+regenerasi|daftar\s+program)\b/i.test(
    message,
  );
}

function asksAboutLanguage(message: string): boolean {
  return /\b(belajar\s+bahasa|kursus\s+bahasa|pelajaran\s+bahasa|bahasa\s+(sunda|jawa|minang|bali)|kosakata|sapaan|hatur\s+nuhun|sampurasun)\b/i.test(
    message,
  );
}

function asksAboutMap(message: string): boolean {
  return /\b(peta|lokasi|provinsi|persebaran|koordinat)\b/i.test(message);
}

export async function resolveLiveFeatureIntegration(params: {
  admin: SupabaseClient<Database>;
  message: string;
  rankedChunks: readonly RankedKnowledgeChunk[];
  contextCultureId?: string | null;
  includeServiceSnapshot?: boolean;
}): Promise<FeatureIntegrationResult> {
  const {
    admin,
    message,
    rankedChunks,
    contextCultureId,
    includeServiceSnapshot = false,
  } = params;
  const cultureIds = new Set<string>();
  if (contextCultureId) cultureIds.add(contextCultureId);
  for (const chunk of rankedChunks) {
    if (chunk.culture_id) cultureIds.add(chunk.culture_id);
  }

  const recommendations: AiRecommendation[] = [];
  const snapshotLines: string[] = [];
  const seenKeys = new Set<string>();

  const pushRec = (rec: AiRecommendation) => {
    const key = `${rec.kind}:${rec.id}`;
    if (seenKeys.has(key) || recommendations.length >= 6) return;
    seenKeys.add(key);
    recommendations.push(rec);
  };

  if (cultureIds.size > 0) {
    const ids = Array.from(cultureIds).slice(0, 4);
    const [culturesRes, locsRes] = await Promise.all([
      admin
        .from("cultures")
        .select("id, slug, name")
        .in("id", ids)
        .eq("status", "published"),
      admin
        .from("culture_locations")
        .select("culture_id, province")
        .in("culture_id", ids)
        .eq("status", "published")
        .eq("access_level", "public"),
    ]);

    const provinceByCulture = new Map<string, string>();
    for (const loc of locsRes.data ?? []) {
      if (loc.province && !provinceByCulture.has(loc.culture_id)) {
        provinceByCulture.set(loc.culture_id, loc.province);
      }
    }

    for (const c of culturesRes.data ?? []) {
      const province = provinceByCulture.get(c.id) ?? "Nusantara";
      pushRec({
        kind: "culture",
        id: c.id,
        title: c.name,
        subtitle: `Arsip Budaya · ${province}`,
        href: `/arsip-budaya/${c.slug}`,
        badge: "Arsip Budaya",
      });
    }

    if (asksAboutMap(message) && (culturesRes.data?.length ?? 0) > 0) {
      pushRec({
        kind: "map",
        id: "peta-budaya",
        title: "Peta Persebaran Budaya Nusantara",
        subtitle: "Jelajahi lokasi publik budaya Indonesia secara interaktif",
        href: "/arsip-budaya/peta",
        badge: "Peta Budaya",
      });
    }
  }

  const shouldCheckCourses =
    asksAboutLanguage(message) ||
    (includeServiceSnapshot &&
      rankedChunks.some((c) => c.source_type === "language_learning"));
  if (shouldCheckCourses) {
    const courses = await listPublishedCourses(admin).catch(() => []);
    const matched = courses.filter(
      (course) =>
        cultureIds.has(course.culture_id) ||
        message.toLowerCase().includes(course.language.slug) ||
        message.toLowerCase().includes(course.language.name.toLowerCase()),
    );
    const chosen = (
      matched.length > 0 ? matched : includeServiceSnapshot ? courses : []
    ).slice(0, 2);
    for (const course of chosen) {
      pushRec({
        kind: "course",
        id: course.id,
        title: course.title,
        subtitle: `${course.units.length} unit · ${course.lessons.length} pelajaran (${course.language.register})`,
        href: `/belajar-bahasa/${course.language.slug}`,
        badge: "Bahasa Daerah",
      });
    }
  }

  const shouldCheckRegeneration =
    asksAboutRegeneration(message) ||
    (includeServiceSnapshot &&
      rankedChunks.some((c) => c.source_type === "regeneration_catalog"));
  if (shouldCheckRegeneration) {
    const { items } = await listPublishedRegenerationPrograms({
      sort: "title",
      page: 1,
      page_size: 20,
    }).catch(() => ({ items: [] }));
    const matched = items.filter((p) => cultureIds.has(p.culture.id));
    const chosen = (
      matched.length > 0 ? matched : includeServiceSnapshot ? items : []
    ).slice(0, 2);
    for (const program of chosen) {
      pushRec({
        kind: "regeneration",
        id: program.id,
        title: program.title,
        subtitle: `${program.region} · ${program.duration_weeks} minggu · Kuota ${program.capacity ?? 0} peserta (Demonstrasi)`,
        href: `/regenerasi/${program.slug}`,
        badge: "Program Regenerasi",
      });
      if (includeServiceSnapshot || asksAboutRegeneration(message)) {
        snapshotLines.push(
          `Program Regenerasi Terbit (LIVE DB): ${program.title} (/regenerasi/${program.slug}) — Budaya ${program.culture.name}, wilayah ${program.region}, durasi ${program.duration_weeks} minggu, kuota ${program.capacity ?? 0} peserta. Catatan: pendaftaran hanya melalui halaman program, bukan oleh AI.`,
        );
      }
    }
  }

  const shouldCheckWorkshops =
    asksAboutWorkshops(message) ||
    (includeServiceSnapshot &&
      rankedChunks.some((c) => c.source_type === "workshop_catalog"));
  if (shouldCheckWorkshops) {
    const { items } = await listPublishedWorkshops(
      {
        price_type: "all",
        availability: "all",
        sort: "nearest",
        page: 1,
        page_size: 20,
      },
      admin,
    ).catch(() => ({ items: [] }));
    const matched = items.filter((w) => cultureIds.has(w.culture.id));
    const chosen = (
      matched.length > 0 ? matched : includeServiceSnapshot ? items : []
    ).slice(0, 2);
    for (const workshop of chosen) {
      const nextSession = workshop.next_session;
      const seatSummary = nextSession
        ? `${nextSession.remaining_seats}/${nextSession.capacity} kursi tersedia`
        : "Belum ada sesi aktif";
      const priceLabel = formatRupiah(workshop.price);
      pushRec({
        kind: "workshop",
        id: workshop.id,
        title: workshop.title,
        subtitle: `${priceLabel} · ${seatSummary} · ${workshop.region}`,
        href: `/workshop/${workshop.slug}`,
        badge: "Workshop",
      });
      if (includeServiceSnapshot || asksAboutWorkshops(message)) {
        snapshotLines.push(
          `Workshop Terbit (LIVE DB): ${workshop.title} (/workshop/${workshop.slug}) — Budaya ${workshop.culture.name}, harga otoritatif ${priceLabel}, ketersediaan sesi terdekat: ${seatSummary}${nextSession ? ` (mulai ${nextSession.starts_at})` : ""}. Status: ${workshop.demo_label}. Reservasi hanya dilakukan pengguna pada halaman workshop, bukan oleh AI.`,
        );
      }
    }
  }

  return {
    recommendations,
    livePlatformSnapshot:
      snapshotLines.length > 0 ? snapshotLines.join("\n") : null,
  };
}
