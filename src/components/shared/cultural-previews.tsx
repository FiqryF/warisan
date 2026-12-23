import { CulturalMap } from "@/features/maps/components/cultural-map";
import type { CulturalLocation } from "@/features/maps/preview-locations";
import { LanguagePreview } from "@/features/learning/components/language-preview";
import { LandingLanguagePreview } from "@/features/learning/components/landing-language-preview";
import type { PublicLandingLanguageItem } from "@/features/learning/schemas";
import type { PublicProgramSummary } from "@/features/regeneration/schemas";
import { instrumentExample } from "@/features/cultural-ai/chat-examples";
import { WorkshopShowcase } from "@/components/shared/workshop-showcase";
import { RegenerationPrograms } from "@/components/landing/regeneration-programs";
import { MobileRegenerationJourney } from "@/components/landing/mobile-regeneration-journey";
import {
  DiscoveryHeading,
  DiscoveryIcon,
  DiscoveryLink,
  DiscoveryPhoto,
} from "./discovery-ui";

export function MapSection({
  user = false,
  locations,
  unavailable,
}: Readonly<{
  user?: boolean;
  locations: readonly CulturalLocation[];
  unavailable: boolean;
}>) {
  const heading = (
    <DiscoveryHeading
      title={
        user ? (
          "Jelajahi Budaya Nusantara"
        ) : (
          <>
            Jelajahi Budaya dari Berbagai <em>Penjuru Nusantara.</em>
          </>
        )
      }
    >
      <p>
        {user
          ? "Temukan tradisi, kesenian, dan warisan budaya dari berbagai daerah."
          : "Pilih penanda pada peta untuk mengenal arsitektur tradisional dan kampung adat di Nusantara."}
      </p>
    </DiscoveryHeading>
  );

  return (
    <section
      id="arsip"
      aria-label="Arsip Budaya dan Peta Interaktif"
      className={
        user
          ? "stitch-map-section stitch-map-user"
          : "stitch-map-section stitch-map-landing"
      }
    >
      <div className="stitch-map-shell">
        {user && <div className="stitch-section-top">{heading}</div>}
        <CulturalMap
          locations={locations}
          mode={user ? "user" : "public"}
          heading={user ? undefined : heading}
        />
        {unavailable && (
          <output className="block">
            Pratinjau peta sementara tidak tersedia.
          </output>
        )}
        {user && (
          <nav
            aria-label="Pilihan jelajah"
            className="stitch-group-links lg:hidden"
          >
            <DiscoveryLink href="#workshop" variant="text">
              Katalog Workshop
            </DiscoveryLink>
          </nav>
        )}
      </div>
    </section>
  );
}

const regeneration = [
  {
    title: "Pewarisan Pembuatan & Laras Angklung",
    short: "Pewarisan Laras Angklung",
    discipline: "Seni Musik & Bambu",
    region: "Bandung",
    duration: "12 minggu",
    text: "Pratinjau program bimbingan memilih bambu, meraut, hingga menyetem nada.",
    photo: "/images/discovery/angklung.webp",
    alt: "Pertunjukan angklung di Bandung",
  },
  {
    title: "Batik Tulis & Pewarna Alam Nusantara",
    short: "Batik Tulis & Pewarna Alam Nusantara",
    discipline: "Kriya & Tekstil",
    region: "Cirebon",
    duration: "8 minggu",
    text: "Pratinjau pendampingan pola klasik, teknik canting, dan racikan warna alam.",
    photo: "/images/discovery/batik.webp",
    alt: "Perajin batik tulis di Trusmi, Cirebon",
  },
] as const;

const journey = [
  [
    "Eksplorasi",
    "Mengenal kekayaan budaya Nusantara dan asal daerahnya.",
    "explore",
  ],
  [
    "Pembelajaran",
    "Memahami sejarah, bahasa daerah, dan teknik dasar budaya.",
    "menu_book",
  ],
  [
    "Praktik",
    "Mencoba langsung lewat lokakarya dan kunjungan budaya.",
    "handyman",
  ],
  [
    "Regenerasi",
    "Meneruskan keahlian bersama mentor budaya secara bertahap.",
    "diversity_3",
  ],
  [
    "Dokumentasi",
    "Menjaga catatan dan pengalaman untuk generasi berikutnya.",
    "inventory_2",
  ],
] as const;

function RegenerationJourney() {
  return (
    <div className="stitch-journey">
      <div className="stitch-section-top">
        <div>
          <h3 className="stitch-journey-heading">
            Bukan Sekadar Melestarikan, Tetapi <em>Menghidupkan Kembali.</em>
          </h3>
        </div>
        <p className="stitch-intro">
          <strong>WARISAN</strong> merangkai tahap-tahap yang membantu budaya
          terus hidup dan memberi ruang belajar bagi generasi berikutnya.
        </p>
      </div>
      <ol className="hidden md:grid">
        {journey.map(([title, text, icon], index) => (
          <li key={title}>
            <DiscoveryIcon name={icon} className="stitch-journey-icon" />
            <span className="stitch-mono">0{index + 1}</span>
            <div>
              <h4>{title}</h4>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <MobileRegenerationJourney stages={journey} />
    </div>
  );
}

const regenerationApproach = [
  [
    "Bimbingan Terarah Bersama Mentor",
    "Belajar dari praktisi budaya, mulai dari pengenalan bahan dan etika tradisi hingga penguasaan teknik dasar.",
  ],
  [
    "Praktik Bengkel & Sanggar",
    "Latih teknik yang dipelajari melalui praktik langsung dan umpan balik mentor.",
  ],
  [
    "Dokumentasi & Karya Akhir",
    "Catat proses dan hasil praktik agar pengetahuan dapat diteruskan.",
  ],
] as const;

function mapLandingRegenerationCards(
  dbPrograms?: readonly PublicProgramSummary[],
) {
  if (!dbPrograms || dbPrograms.length < 2) return regeneration;
  const photosBySlug: Record<string, { photo: string; alt: string }> = {
    "pewaris-nada-angklung": {
      photo: "/images/discovery/angklung.webp",
      alt: "Pertunjukan angklung di Bandung",
    },
    "jejak-canting-nusantara": {
      photo: "/images/discovery/batik.webp",
      alt: "Perajin batik tulis di Trusmi, Cirebon",
    },
  };
  return dbPrograms.slice(0, 2).map((item, idx) => {
    const media = photosBySlug[item.slug] ?? {
      photo:
        idx === 0
          ? "/images/discovery/angklung.webp"
          : "/images/discovery/batik.webp",
      alt: `Ilustrasi program budaya ${item.title}`,
    };
    const demoPrefix = item.demo_label ? `${item.demo_label} · ` : "";
    return {
      title: item.title,
      short: item.title,
      discipline: item.category,
      region: item.region,
      duration: `${item.duration_weeks} minggu`,
      text: `${demoPrefix}${item.summary}`,
      photo: media.photo,
      alt: media.alt,
    };
  });
}

function LandingRegeneration({
  programs,
}: Readonly<{ programs?: readonly PublicProgramSummary[] }>) {
  const cards = mapLandingRegenerationCards(programs);
  return (
    <section
      id="regenerasi"
      aria-label="Program Regenerasi"
      className="stitch-regeneration-landing"
    >
      <div className="stitch-frame">
        <div className="stitch-regeneration-layout">
          <div className="stitch-regeneration-intro">
            <DiscoveryHeading
              title={
                <>
                  Belajar dari Mereka, <br className="md:hidden" />
                  Teruskan untuk <em>Generasi Berikutnya.</em>
                </>
              }
            >
              <p>
                Bukan sekadar kelas daring. Melalui Program Regenerasi, Anda
                belajar langsung dari mentor budaya dalam pendampingan bertahap
                hingga benar-benar menguasai keahliannya.
              </p>
            </DiscoveryHeading>
            <div className="stitch-regeneration-approach">
              {regenerationApproach.map(([title, description], index) => (
                <details
                  key={title}
                  name="pendekatan-regenerasi"
                  open={index === 0}
                >
                  <summary className="ui-focus">
                    <span aria-hidden="true" className="stitch-mono">
                      0{index + 1}
                    </span>
                    {title}
                  </summary>
                  <p className="stitch-intro">{description}</p>
                </details>
              ))}
            </div>
            <DiscoveryLink href="#pilihan-regenerasi">
              Temukan Program Regenerasi
            </DiscoveryLink>
          </div>
          <RegenerationPrograms programs={cards} />
        </div>
        <RegenerationJourney />
      </div>
    </section>
  );
}

export function RegenerationSection({
  user = false,
  programs,
}: Readonly<{ user?: boolean; programs?: readonly PublicProgramSummary[] }>) {
  if (!user) return <LandingRegeneration programs={programs} />;
  return (
    <section
      id="regenerasi"
      aria-label="Program Regenerasi"
      className="stitch-regeneration stitch-regeneration-user"
    >
      <div>
        <div className="stitch-regeneration-layout">
          <div className="stitch-regeneration-intro">
            <DiscoveryHeading title="Belajar Langsung dari Pelaku Budaya" />
          </div>
          <div className="stitch-regeneration-cards">
            {regeneration.map((item, index) => (
              <article
                className={index === 1 ? "stitch-desktop-card" : undefined}
                key={item.title}
              >
                <div className="stitch-card-photo">
                  <DiscoveryPhoto
                    src={item.photo}
                    alt={item.alt}
                    sizes="(min-width: 1024px) 370px, 92vw"
                  />
                </div>
                <div className="stitch-regeneration-card-copy">
                  <p className="stitch-meta">
                    <span>{item.discipline}</span>
                    <span className="stitch-mono">{item.duration}</span>
                  </p>
                  <h3>
                    <span className="hidden lg:inline">{item.title}</span>
                    <span className="lg:hidden">{item.short}</span>
                  </h3>
                  <p className="stitch-intro">
                    {item.region} · Tatap Muka · Pratinjau
                  </p>
                </div>
              </article>
            ))}
          </div>
          <DiscoveryLink href="/#regenerasi" variant="outline">
            Jelajahi Program
          </DiscoveryLink>
        </div>
      </div>
    </section>
  );
}

export function WorkshopSection({
  user = false,
}: Readonly<{ user?: boolean }>) {
  const heading = (
    <DiscoveryHeading
      kicker={user ? "Katalog Workshop · Pengalaman Singkat" : undefined}
      title={
        user ? (
          "Pengalaman Budaya Menantimu"
        ) : (
          <>
            Rasakan Budaya, <em>Bukan Hanya Melihatnya.</em>
          </>
        )
      }
    />
  );
  return (
    <section
      id="workshop"
      aria-label="Katalog Workshop"
      className={
        user
          ? "stitch-workshops stitch-workshops-user"
          : "stitch-workshops stitch-workshops-landing"
      }
    >
      <div className={user ? undefined : "stitch-frame"}>
        {user && (
          <div className="stitch-section-top">
            {heading}
            <DiscoveryLink href="/#workshop" variant="text">
              Lihat Semua Workshop
            </DiscoveryLink>
          </div>
        )}
        <WorkshopShowcase user={user} heading={user ? undefined : heading} />
      </div>
    </section>
  );
}

export function LearningSection({
  user = false,
  items = [],
  unavailable = false,
}: Readonly<{
  user?: boolean;
  items?: readonly PublicLandingLanguageItem[];
  unavailable?: boolean;
}>) {
  if (!user) {
    return (
      <section
        id="belajar"
        aria-label="Pembelajaran Bahasa Daerah"
        className="stitch-learning"
      >
        <LandingLanguagePreview
          items={items}
          unavailable={unavailable}
          heading={
            <DiscoveryHeading
              title={
                <>
                  Bahasa Daerah, Tetap Hidup di <em>Setiap Generasi.</em>
                </>
              }
            >
              <p>
                Kenali kosakata sehari-hari dari berbagai daerah, pahami konteks
                tuturnya, dan uji pemahamanmu lewat kuis singkat.
              </p>
            </DiscoveryHeading>
          }
        />
      </section>
    );
  }
  const featured = items[0];
  return (
    <section
      id="belajar"
      aria-label="Pembelajaran Bahasa Daerah"
      className="stitch-learning stitch-learning-user"
    >
      <div className="stitch-learning-intro">
        <DiscoveryHeading
          kicker="Pembelajaran Bahasa Daerah"
          title="Beda Bahasa, Satu Nusantara"
        />
      </div>
      {featured ? (
        <div className="stitch-language-frame" id="latihan-bahasa">
          <div className="stitch-language-word">
            <p className="stitch-eyebrow">
              Bahasa {featured.label} · Pratinjau
            </p>
            <h3 lang={featured.lang}>{featured.exercises[0]?.word}</h3>
            <p className="stitch-mono">{featured.syllables}</p>
            <p>
              Artinya:{" "}
              {featured.exercises[0]?.options[featured.exercises[0].correct]}{" "}
              dalam sapaan sehari-hari.
            </p>
          </div>
          <LanguagePreview items={items} />
        </div>
      ) : (
        <output className="stitch-intro block">
          Pratinjau pembelajaran bahasa daerah sementara tidak tersedia.
        </output>
      )}
      <nav
        aria-label="Pilihan belajar"
        className="stitch-group-links lg:hidden"
      >
        <DiscoveryLink href="#regenerasi" variant="text">
          Program Regenerasi
        </DiscoveryLink>
        <DiscoveryLink href="#asisten" variant="text">
          Asisten Budaya AI
        </DiscoveryLink>
      </nav>
    </section>
  );
}

export function AssistantSection() {
  return (
    <section
      id="asisten"
      aria-label="Asisten Budaya AI"
      className="stitch-assistant stitch-assistant-user"
    >
      <div className="stitch-assistant-intro">
        <DiscoveryHeading title="Penasaran tentang Budaya?">
          <p>
            Tanyakan makna motif batik, sejarah angklung, atau tradisi daerah.
          </p>
        </DiscoveryHeading>
      </div>
      <details id="contoh-asisten" className="stitch-assistant-preview">
        <summary className="ui-focus">
          <DiscoveryIcon name="forum" />
          Tanya Asisten Budaya
          <span className="stitch-mono">Pratinjau</span>
        </summary>
        <div className="stitch-assistant-chat">
          <p>{instrumentExample.question}</p>
          <p>{instrumentExample.answer}</p>
          <small>Contoh jawaban editorial</small>
        </div>
      </details>
    </section>
  );
}

export function PartnerInvitation() {
  return (
    <section
      id="mitra-budaya"
      aria-label="Bergabung sebagai Mitra Budaya"
      className="stitch-partner"
    >
      <div className="stitch-frame stitch-partner-layout">
        <DiscoveryHeading
          title={
            <>
              Bersama Pelaku Budaya, Kita Jaga <em>Warisan Nusantara.</em>
            </>
          }
        >
          <p>
            <strong>WARISAN</strong> membuka ruang kolaborasi bagi mentor
            budaya, seniman, pengrajin, sanggar seni, komunitas budaya, dan
            pengelola destinasi budaya.
          </p>
        </DiscoveryHeading>
        <figure className="stitch-partner-photo">
          <DiscoveryPhoto
            src="/images/discovery/batik.webp"
            alt="Dua generasi perajin membatik bersama di Trusmi, Cirebon"
            sizes="(min-width: 1440px) 640px, (min-width: 1024px) 46vw, 92vw"
          />
          <figcaption>
            <span className="stitch-mono">Dokumentasi budaya · Cirebon</span>
            <em>Pewarisan teknik batik tulis lintas generasi.</em>
          </figcaption>
        </figure>
        <div id="manfaat-mitra" className="stitch-partner-copy">
          <ul className="stitch-partner-benefits">
            {[
              "Menjangkau generasi baru",
              "Mendokumentasikan pengetahuan budaya",
              "Menyelenggarakan program belajar",
              "Memperkenalkan pengalaman budaya",
              "Mendukung regenerasi bersama komunitas",
            ].map((item) => (
              <li key={item}>
                <DiscoveryIcon name="check_circle" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <details className="stitch-partner-actions">
            <summary className="ui-focus stitch-button stitch-button-light">
              Bergabung sebagai Mitra Budaya{" "}
              <DiscoveryIcon name="arrow_forward" />
            </summary>
            <p className="stitch-intro mt-3">
              Pendaftaran Mitra Budaya belum dibuka. Kamu dapat membuat akun
              WARISAN untuk mulai menjelajah.
            </p>
            <DiscoveryLink href="/daftar" variant="text">
              Buat akun WARISAN
            </DiscoveryLink>
          </details>
        </div>
      </div>
    </section>
  );
}

const licenseBy = "https://creativecommons.org/licenses/by/2.0/";
const licenseShareAlike = "https://creativecommons.org/licenses/by-sa/4.0/";
const photos = [
  {
    name: "Pertunjukan wayang",
    file: "Wayang_Performance.jpg",
    author: "Gunawan Kartapranata",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    label: "CC BY-SA 3.0",
  },
  {
    name: "Gamelan Bali",
    file: "Gamelan_of_Bali_200507-2.jpg",
    author: "っ",
    license: "https://creativecommons.org/licenses/by-sa/2.1/jp/",
    label: "CC BY-SA 2.1 JP",
  },
  {
    name: "Tari Saman",
    file: "Saman_Dance,_Aceh_Indonesia.jpg",
    author: "IrmaRosalina",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Canting tulis",
    file: "Membatik_Teknik_Canting_Tulis.jpg",
    author: "Ivuvisual",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Kampung Naga",
    file: "Kampung_Naga.jpg",
    author: "Duduhsadarachmat",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Angklung Indonesia",
    file: "Angklung_Alat_Musik_Tradisional_Warisan_Budaya_Indonesia.jpg",
    author: "Galeri ega",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Batik Trusmi",
    file: "Batik_Artisan_Drawing_Wax_with_Canting_in_Trusmi_Cirebon_Indonesia.jpg",
    author: "Ahaetulla",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Borobudur",
    file: "Borobudur_Sunrise.jpg",
    author: "Christopher Michel",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    label: "CC BY-SA 4.0",
  },
  {
    name: "Saung Angklung Udjo",
    file: "SAUNG_ANGKLUNG_UDJO.jpg",
    author: "Aniswahyu",
    license: "https://creativecommons.org/licenses/by/4.0/",
    label: "CC BY 4.0",
  },
  {
    name: "Kampung Naga",
    author: "DANIEL JULIE",
    file: "DSC00032_Java_Ouest_Little_Village_Kampung_Naga_(6220092346).jpg",
    license: licenseBy,
    label: "CC BY 2.0",
  },
  {
    name: "Batik tulis Trusmi",
    author: "Ahaetulla",
    file: "Intergenerational_Batik_Making_in_Trusmi_Cirebon_-_Mother_and_Daughter_Practicing_Batik_Tulis.jpg",
    license: licenseShareAlike,
    label: "CC BY-SA 4.0",
  },
  {
    name: "Pertunjukan angklung",
    author: "Clarasaragih",
    file: "Pertunjukan_Saung_Angklung_Udjo.jpg",
    license: licenseShareAlike,
    label: "CC BY-SA 4.0",
  },
  {
    name: "Borobudur",
    author: "Justine Hong",
    file: "Borobudur_Sunrise_2012-01-05.jpg",
    license: licenseBy,
    label: "CC BY 2.0",
  },
  {
    name: "Rancabali",
    author: "Kerildoank",
    file: "Perkebunan_Teh_Rancabali.jpg",
    license: licenseShareAlike,
    label: "CC BY-SA 4.0",
  },
] as const;

export function PhotoCredits() {
  return (
    <details id="kredit-foto" className="stitch-credits">
      <summary className="ui-focus">Kredit foto budaya</summary>
      <ul>
        {photos.map(({ name, author, file, license, label }) => (
          <li key={file}>
            {name} ·{" "}
            <a href={"https://commons.wikimedia.org/wiki/File:" + file}>
              {author}
            </a>{" "}
            · <a href={license}>{label}</a>.
          </li>
        ))}
      </ul>
      <p>
        Foto diubah ukuran dan formatnya untuk web, dan tampil dengan crop
        responsif.
      </p>
    </details>
  );
}
