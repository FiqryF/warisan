import { describe, expect, it } from "vitest";
import {
  buildLearningAchievementLabel,
  buildSafePortfolioObjectPath,
  computePortfolioStats,
  deduplicateVerifiedSkills,
  detectMediaKind,
  encodePortfolioDescription,
  extractPortfolioDescription,
  isOwnedPortfolioMediaPath,
  isValidExtensionForMime,
  projectPublicPortfolio,
} from "@/features/portfolio/engine";
import {
  createPortfolioItemSchema,
  MAX_PORTFOLIO_MEDIA_BYTES,
  portfolioUploadUrlSchema,
  type PersonalPortfolioView,
  type VerifiedSkillView,
} from "@/features/portfolio/schemas";

const USER_ID = "00000000-0000-4000-8000-000000000111";
const OTHER_USER_ID = "00000000-0000-4000-8000-000000000222";
const CULTURE_ID = "544daddd-c079-8bf1-a336-e413074091bf";

function makeSkill(
  overrides: Partial<VerifiedSkillView> = {},
): VerifiedSkillView {
  return {
    id: "00000000-0000-4000-8000-000000001001",
    evaluation_id: "00000000-0000-4000-8000-000000002001",
    skill_id: "00000000-0000-4000-8000-000000003001",
    skill_name: "Permainan Dasar Angklung",
    skill_description: "Penguasaan teknik getar dasar dan tangga nada.",
    level: "dasar",
    status: "valid",
    validated_at: "2026-12-16T08:00:00Z",
    evaluation_result: "competent",
    program_id: "00000000-0000-4000-8000-000000004001",
    program_slug: "pewaris-nada-angklung",
    program_title: "Pewaris Nada Angklung",
    culture_id: CULTURE_ID,
    culture_slug: "angklung",
    culture_name: "Angklung Indonesia",
    mentor_name: "Mentor Angklung — Demo",
    verification_statement:
      "Keterampilan tervalidasi melalui Program Regenerasi WARISAN",
    ...overrides,
  };
}

describe("Portfolio metadata, Storage paths, and anti-spoofing schemas", () => {
  it("encodes and extracts structured cultural work metadata safely", () => {
    const encoded = encodePortfolioDescription("Latihan pola batik parang.", {
      category_label: "Kriya Batik",
      created_date: "2026-12-10",
      learning_context: "Latihan sanggar mingguan",
      attribution: "Dokumentasi pribadi",
    });
    const decoded = extractPortfolioDescription(encoded);
    expect(decoded.summary).toBe("Latihan pola batik parang.");
    expect(decoded.meta.category_label).toBe("Kriya Batik");
    expect(decoded.meta.created_date).toBe("2026-12-10");
    expect(decoded.meta.learning_context).toBe("Latihan sanggar mingguan");
    expect(decoded.meta.attribution).toBe("Dokumentasi pribadi");
  });

  it("enforces owner storage paths and prevents path traversal or foreign ownership", () => {
    const safePath = buildSafePortfolioObjectPath(
      USER_ID,
      "image/webp",
      "abcdef1234567890",
    );
    expect(safePath).toBe(`${USER_ID}/pf_abcdef1234567890.webp`);
    expect(isOwnedPortfolioMediaPath(USER_ID, safePath)).toBe(true);
    expect(isOwnedPortfolioMediaPath(OTHER_USER_ID, safePath)).toBe(false);
    expect(
      isOwnedPortfolioMediaPath(USER_ID, `${USER_ID}/../other/a.png`),
    ).toBe(false);
    expect(isOwnedPortfolioMediaPath(USER_ID, `${USER_ID}/a/b.png`)).toBe(
      false,
    );
    expect(isOwnedPortfolioMediaPath(USER_ID, `${USER_ID}/malware.svg`)).toBe(
      false,
    );
    expect(detectMediaKind(safePath)).toBe("image");
    expect(detectMediaKind(`${USER_ID}/pf_1234.pdf`)).toBe("pdf");
  });

  it("validates MIME-to-extension matching and rejects oversized or unsupported uploads", () => {
    expect(isValidExtensionForMime("karya.jpg", "image/jpeg")).toBe(true);
    expect(isValidExtensionForMime("karya.png", "image/jpeg")).toBe(false);
    expect(isValidExtensionForMime("../karya.pdf", "application/pdf")).toBe(
      false,
    );

    expect(
      portfolioUploadUrlSchema.safeParse({
        filename: "batik.jpg",
        content_type: "image/jpeg",
        size_bytes: MAX_PORTFOLIO_MEDIA_BYTES + 1,
      }).success,
    ).toBe(false);

    expect(
      portfolioUploadUrlSchema.safeParse({
        filename: "script.svg",
        content_type: "image/svg+xml",
        size_bytes: 1024,
      }).success,
    ).toBe(false);
  });

  it("rejects client-submitted verification spoofing fields in cultural work schema", () => {
    const spoofed = createPortfolioItemSchema.safeParse({
      title: "Karya Palsu",
      culture_id: CULTURE_ID,
      description: "Mencoba memalsukan status validasi mentor melalui klien.",
      verified: true,
      competent: true,
      validated_by: USER_ID,
    });
    expect(spoofed.success).toBe(false);
  });
});

describe("Portfolio statistics, deduplication, and public privacy projection", () => {
  it("deduplicates skill validations and excludes revoked or non-competent records", () => {
    const dup1 = makeSkill({ validated_at: "2026-12-15T08:00:00Z" });
    const dup2 = makeSkill({
      id: "00000000-0000-4000-8000-000000001002",
      validated_at: "2026-12-16T08:00:00Z",
    });
    const revoked = makeSkill({
      id: "00000000-0000-4000-8000-000000001003",
      skill_id: "00000000-0000-4000-8000-000000003002",
      status: "revoked",
    });

    const deduped = deduplicateVerifiedSkills([dup1, dup2, revoked]);
    expect(deduped).toHaveLength(2);

    const stats = computePortfolioStats({
      verifiedSkills: deduped,
      culturalWorks: [{ visibility: "public" }, { visibility: "private" }],
      regenerationHistory: [{ status: "completed" }, { status: "in_progress" }],
      learningCourses: [{ completed_lessons: 9, completed_units: 3 }],
      totalXp: 300,
      currentStreak: 4,
      attendedWorkshopsCount: 1,
    });

    expect(stats.verified_skills_count).toBe(1);
    expect(stats.revoked_skills_count).toBe(1);
    expect(stats.cultural_works_count).toBe(2);
    expect(stats.public_works_count).toBe(1);
    expect(stats.completed_regeneration_count).toBe(1);
    expect(stats.completed_lessons_count).toBe(9);
    expect(stats.completed_units_count).toBe(3);
    expect(stats.attended_workshops_count).toBe(1);
  });

  it("blocks public projection when private and strips private works and revoked skills when public", () => {
    const basePersonal: PersonalPortfolioView = {
      owner: {
        id: USER_ID,
        full_name: "Siti Pelestari",
        bio: "Pelestari batik dan angklung.",
        portfolio_visibility: "private",
        show_portfolio: false,
        public_url: `/portofolio/${USER_ID}`,
      },
      stats: {
        verified_skills_count: 1,
        revoked_skills_count: 1,
        cultural_works_count: 2,
        public_works_count: 1,
        completed_regeneration_count: 1,
        completed_lessons_count: 3,
        completed_units_count: 1,
        total_xp: 90,
        current_streak: 2,
        attended_workshops_count: 1,
      },
      verified_skills: [
        makeSkill(),
        makeSkill({
          id: "00000000-0000-4000-8000-000000001099",
          skill_id: "00000000-0000-4000-8000-000000003099",
          status: "revoked",
        }),
      ],
      cultural_works: [
        {
          id: "w-pub",
          user_id: USER_ID,
          culture_id: CULTURE_ID,
          culture_slug: "angklung",
          culture_name: "Angklung Indonesia",
          title: "Dokumentasi Latihan Angklung",
          description: "Latihan ritme dasar.",
          visibility: "public",
          media_path: `${USER_ID}/pf_1.jpg`,
          media_signed_url: "https://signed.example.invalid/1",
          media_kind: "image",
          category_label: "Musik",
          created_date: "2026-12-10",
          learning_context: null,
          attribution: null,
          verification_label: "Karya Mandiri",
          created_at: "2026-12-10T00:00:00Z",
          updated_at: "2026-12-10T00:00:00Z",
        },
        {
          id: "w-priv",
          user_id: USER_ID,
          culture_id: CULTURE_ID,
          culture_slug: "angklung",
          culture_name: "Angklung Indonesia",
          title: "Catatan Privat",
          description: "Tidak boleh tampil publik.",
          visibility: "private",
          media_path: `${USER_ID}/pf_2.jpg`,
          media_signed_url: "https://signed.example.invalid/2",
          media_kind: "image",
          category_label: null,
          created_date: null,
          learning_context: null,
          attribution: null,
          verification_label: "Karya Mandiri",
          created_at: "2026-12-11T00:00:00Z",
          updated_at: "2026-12-11T00:00:00Z",
        },
      ],
      learning: {
        total_xp: 90,
        current_streak: 2,
        longest_streak: 2,
        achievements: [
          {
            id: "unit-1",
            title: "Penuntas Unit Pertama",
            description: "Menyelesaikan 1 unit.",
            earned: true,
          },
        ],
        courses: [
          {
            course_id: "c-1",
            language_slug: "sunda",
            language_name: "Bahasa Sunda",
            region: "Jawa Barat",
            completed_lessons: 3,
            total_lessons: 9,
            completed_units: 1,
            total_units: 3,
            progress_percent: 33,
            achievement_label: buildLearningAchievementLabel({
              language_name: "Bahasa Sunda",
              completed_lessons: 3,
              total_lessons: 9,
              completed_units: 1,
            }),
          },
        ],
        disclaimer: "Bukan sertifikasi kemahiran formal.",
      },
      workshop_participation: {
        attended: [
          {
            booking_id: "b-1",
            workshop_id: "ws-1",
            workshop_slug: "bermain-angklung-bersama",
            workshop_title: "Bermain Angklung Bersama",
            workshop_region: "Jawa Barat",
            organizer_name: "Mentor Angklung — Demo",
            starts_at: "2027-02-06T02:00:00Z",
            checked_in_at: "2027-02-06T02:05:00Z",
            participation_status: "attended",
            verification_label: "Partisipasi Terverifikasi",
          },
        ],
        other_reservations: [
          {
            booking_id: "b-2",
            workshop_id: "ws-2",
            workshop_slug: "pengalaman-membatik-tulis",
            workshop_title: "Pengalaman Membatik Tulis",
            workshop_region: "Jawa Tengah",
            organizer_name: "Mentor Batik — Demo",
            starts_at: "2027-02-07T02:00:00Z",
            checked_in_at: null,
            participation_status: "awaiting_payment",
            verification_label: "Menunggu Pembayaran",
          },
        ],
        disclaimer: "Kehadiran workshop bukan sertifikasi kompetensi.",
      },
      regeneration_history: [],
      available_cultures: [],
    };

    expect(projectPublicPortfolio(basePersonal)).toBeNull();

    const publicView = projectPublicPortfolio({
      ...basePersonal,
      owner: {
        ...basePersonal.owner,
        portfolio_visibility: "public",
        show_portfolio: true,
      },
    });
    expect(publicView).not.toBeNull();
    expect(publicView?.verified_skills).toHaveLength(1);
    expect(publicView?.cultural_works).toHaveLength(1);
    expect(publicView?.cultural_works[0].id).toBe("w-pub");
    expect(publicView?.attended_workshops).toHaveLength(1);
    expect(JSON.stringify(publicView)).not.toContain("Catatan Privat");
    expect(JSON.stringify(publicView)).not.toContain(
      "Pengalaman Membatik Tulis",
    );
  });
});
