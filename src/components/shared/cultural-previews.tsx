import { CulturalMap } from "@/features/maps/components/cultural-map";
import {
  culturalCategories,
  previewLocations,
} from "@/features/maps/preview-locations";
import { LanguagePreview } from "@/features/learning/components/language-preview";
import { WorkshopShowcase } from "@/components/shared/workshop-showcase";
import {
  DiscoveryHeading,
  DiscoveryIcon,
  DiscoveryLink,
  DiscoveryPhoto,
} from "./discovery-ui";

export function MapSection({ user = false }: Readonly<{ user?: boolean }>) {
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
      <div
        className={user ? "stitch-map-shell" : "stitch-map-shell stitch-frame"}
      >
        <div className="stitch-section-top">
          <DiscoveryHeading
            kicker={user ? undefined : "Arsip Budaya & Peta Nusantara"}
            title={
              user
                ? "Jelajahi Budaya Nusantara"
                : "Jelajahi Budaya dari Berbagai Penjuru Nusantara."
            }
          >
            <p className="stitch-map-description">
              {user
                ? "Temukan tradisi, kesenian, dan warisan budaya dari berbagai daerah."
                : "Pilih titik daerah pada peta untuk melihat pratinjau warisan budaya dari berbagai daerah."}
            </p>
          </DiscoveryHeading>
          {!user && (
            <a
              className="ui-focus stitch-button stitch-button-solid stitch-map-jump"
              href="#peta-lokasi"
            >
              <DiscoveryIcon name="map" /> Buka Peta Lengkap
            </a>
          )}
        </div>
        <CulturalMap
          locations={previewLocations}
          mode={user ? "user" : "public"}
        />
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

export function EditorialDiscovery() {
  return (
    <section id="pilihan" className="stitch-discovery">
      <div className="stitch-section-top">
        <DiscoveryHeading title="Budaya Pilihan Untukmu">
          <p>
            Ragam seni tradisi, arsitektur, dan kriya dari berbagai penjuru
            Indonesia. Pilihan editorial WARISAN.
          </p>
        </DiscoveryHeading>
        <DiscoveryLink href="#arsip" variant="text">
          Lihat Semua
        </DiscoveryLink>
      </div>
      <div className="stitch-editorial-grid">
        <article className="stitch-editorial-feature">
          <DiscoveryPhoto
            src="/images/discovery/angklung.webp"
            alt="Orkes angklung pada pertunjukan budaya"
            sizes="(min-width: 1024px) 580px, 92vw"
          />
          <div>
            <p>Seni Musik · Jawa Barat</p>
            <h3>Seni Angklung Sunda</h3>
            <p>
              Harmoni bambu yang dimainkan bersama sebagai simbol gotong royong.
            </p>
          </div>
        </article>
        {previewLocations.map((location) => (
          <article className="stitch-editorial-item" key={location.id}>
            <a className="ui-focus" href={location.source}>
              <div className="stitch-card-photo">
                <DiscoveryPhoto
                  src={location.photo}
                  alt=""
                  sizes="(min-width: 1024px) 260px, 92vw"
                />
              </div>
              <p className="stitch-eyebrow">
                {culturalCategories[location.category]} · {location.region}
              </p>
              <h3>{location.name}</h3>
            </a>
          </article>
        ))}
        <article className="stitch-editorial-note">
          <p className="stitch-eyebrow">Kerajinan · Jawa Barat</p>
          <h3>Batik Tulis &amp; Pewarna Alam Nusantara</h3>
          <p className="stitch-intro">
            Baca tentang teknik canting dan pewarna alami di pratinjau Program
            Regenerasi.
          </p>
          <DiscoveryLink href="#regenerasi" variant="text">
            Lihat Program Regenerasi
          </DiscoveryLink>
        </article>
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
          <p className="stitch-eyebrow">Living Cultural Heritage</p>
          <h3>Bukan Sekadar Melestarikan, Tetapi Menghidupkan Kembali.</h3>
        </div>
        <p className="stitch-intro hidden lg:block">
          WARISAN merangkai tahap-tahap yang membantu budaya terus hidup dan
          memberi ruang belajar bagi generasi berikutnya.
        </p>
      </div>
      <ol>
        {journey.map(([title, text, icon], index) => (
          <li
            key={title}
            className={index === 3 ? "stitch-journey-active" : undefined}
          >
            <span className="stitch-mono">0{index + 1}</span>
            <DiscoveryIcon name={icon} className="stitch-journey-icon" />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function RegenerationSection({
  user = false,
}: Readonly<{ user?: boolean }>) {
  return (
    <section
      id="regenerasi"
      aria-label="Program Regenerasi"
      className={
        user
          ? "stitch-regeneration stitch-regeneration-user"
          : "stitch-regeneration stitch-regeneration-landing"
      }
    >
      <div className={user ? undefined : "stitch-frame"}>
        <div className="stitch-regeneration-layout">
          <div className="stitch-regeneration-intro">
            <DiscoveryHeading
              kicker={user ? undefined : "Program Regenerasi"}
              title={
                user
                  ? "Belajar Langsung dari Pelaku Budaya"
                  : "Belajar dari Mereka, Teruskan untuk Generasi Berikutnya."
              }
            >
              {!user && (
                <p>
                  <span className="hidden lg:inline">
                    Bukan sekadar kelas daring. Melalui Program Regenerasi, Anda
                    belajar langsung dari mentor budaya dalam pendampingan
                    bertahap hingga benar-benar menguasai keahliannya.
                  </span>
                  <span className="lg:hidden">
                    Pendampingan bertahap bersama mentor budaya agar kamu
                    benar-benar menguasai keahliannya.
                  </span>
                </p>
              )}
            </DiscoveryHeading>
            {!user && (
              <div className="stitch-regeneration-note">
                <DiscoveryIcon name="diversity_3" />
                <div>
                  <strong>Bimbingan Terarah Bersama Mentor</strong>
                  <p>
                    Belajar dari praktisi budaya, mulai dari praktik dasar
                    hingga penguasaan keterampilan.
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="stitch-regeneration-cards">
            {regeneration.map((item, index) => (
              <article
                className={
                  index === (user ? 1 : 0) ? "stitch-desktop-card" : undefined
                }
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
                    {user
                      ? item.region + " · Tatap Muka · Pratinjau"
                      : item.text}
                  </p>
                </div>
              </article>
            ))}
          </div>
          <DiscoveryLink
            href={
              user
                ? "/#regenerasi"
                : "https://www.indonesia.travel/id/en/destination/java/west-java/cirebon---trusmi-batik-village"
            }
            variant={user ? "outline" : "solid"}
          >
            {user ? "Jelajahi Program" : "Temukan Program Regenerasi"}
          </DiscoveryLink>
        </div>
        {!user && <RegenerationJourney />}
      </div>
    </section>
  );
}

export function WorkshopSection({
  user = false,
}: Readonly<{ user?: boolean }>) {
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
        <div className="stitch-section-top">
          <DiscoveryHeading
            kicker={user ? "Katalog Workshop · Pengalaman Singkat" : undefined}
            title={
              user
                ? "Pengalaman Budaya Menantimu"
                : "Rasakan Budaya, Bukan Hanya Melihatnya."
            }
          />
          {user && (
            <DiscoveryLink href="/#workshop" variant="text">
              Lihat Semua Workshop
            </DiscoveryLink>
          )}
        </div>
        <WorkshopShowcase user={user} />
      </div>
    </section>
  );
}

export function LearningSection({
  user = false,
}: Readonly<{ user?: boolean }>) {
  return (
    <section
      id="belajar"
      aria-label="Pembelajaran Bahasa Daerah"
      className={
        user ? "stitch-learning stitch-learning-user" : "stitch-learning"
      }
    >
      <div className="stitch-learning-intro">
        <DiscoveryHeading
          kicker="Pembelajaran Bahasa Daerah"
          title={
            user
              ? "Beda Bahasa, Satu Nusantara"
              : "Bahasa Daerah, Tetap Hidup di Setiap Generasi."
          }
        >
          {!user && (
            <p>
              Kenali kosakata sehari-hari dari berbagai daerah dan uji
              pemahamanmu lewat kuis singkat.
            </p>
          )}
        </DiscoveryHeading>
        {!user && (
          <DiscoveryLink href="#latihan-bahasa">
            Mulai Belajar Bahasa
          </DiscoveryLink>
        )}
      </div>
      <div className="stitch-language-frame" id="latihan-bahasa">
        <div className="stitch-language-word">
          <p className="stitch-eyebrow">Bahasa Sunda · Pratinjau</p>
          <h3 lang="su">Hatur Nuhun</h3>
          <p className="stitch-mono">/ha·tur nu·hun/</p>
          <p>Artinya: Terima kasih dalam sapaan sehari-hari.</p>
        </div>
        <LanguagePreview user={user} />
      </div>
      {user && (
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
      )}
    </section>
  );
}

export function AssistantSection({
  user = false,
}: Readonly<{ user?: boolean }>) {
  return (
    <section
      id="asisten"
      aria-label="Asisten Budaya AI"
      className={
        user ? "stitch-assistant stitch-assistant-user" : "stitch-assistant"
      }
    >
      <div className="stitch-assistant-intro">
        <DiscoveryHeading
          kicker={user ? undefined : "Pendamping Belajar"}
          title={
            user ? "Penasaran tentang Budaya?" : "Kenali Budaya Lebih Dekat."
          }
        >
          <p>
            {user
              ? "Tanyakan makna motif batik, sejarah angklung, atau tradisi daerah."
              : "Tanyakan sejarah tradisi, istilah adat, atau rekomendasi program belajar yang cocok untukmu."}
          </p>
        </DiscoveryHeading>
      </div>
      <details
        id="contoh-asisten"
        open={!user}
        className="stitch-assistant-preview"
      >
        <summary className="ui-focus">
          <DiscoveryIcon name="forum" />
          {user ? "Tanya Asisten Budaya" : "Asisten Budaya AI"}
          <span className="stitch-mono">Pratinjau</span>
        </summary>
        <div className="stitch-assistant-chat">
          <p lang="id">Apa perbedaan angklung dan calung?</p>
          <p>
            Angklung dimainkan dengan cara digoyangkan, sedangkan calung umumnya
            dimainkan dengan cara dipukul. Keduanya merupakan alat musik
            tradisional berbahan bambu.
          </p>
          <small>Contoh jawaban editorial</small>
        </div>
      </details>
      {!user && (
        <DiscoveryLink href="#contoh-asisten" variant="outline" icon={false}>
          Kenali Asisten Budaya
        </DiscoveryLink>
      )}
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
      <div className="stitch-partner-copy">
        <DiscoveryHeading
          kicker="Untuk Mentor, Seniman, Pengrajin & Komunitas"
          title="Bersama Pelaku Budaya, Kita Jaga Warisan Nusantara."
        >
          <p>
            WARISAN membuka ruang kolaborasi bagi mentor budaya, seniman,
            pengrajin, sanggar seni, komunitas budaya, dan pengelola destinasi
            budaya.
          </p>
        </DiscoveryHeading>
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
              {item}
            </li>
          ))}
        </ul>
        <details>
          <summary className="ui-focus stitch-button stitch-button-solid">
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
      <div className="stitch-partner-photo">
        <DiscoveryPhoto
          src="/images/discovery/batik.webp"
          alt="Pelaku budaya membatik bersama di Cirebon"
          sizes="(min-width: 1024px) 50vw, 92vw"
        />
      </div>
    </section>
  );
}

const licenseBy = "https://creativecommons.org/licenses/by/2.0/";
const licenseShareAlike = "https://creativecommons.org/licenses/by-sa/4.0/";
const photos = [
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
