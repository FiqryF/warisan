import { regenerationPrograms } from "./regeneration-preview.mjs";
import { workshopId } from "./validate-workshop-preview.mjs";

const ACCESS_DATE = "2026-12-16";

const src = (title, publisher, url) => ({
  title,
  publisher,
  url,
  accessed_at: ACCESS_DATE,
});

const partnerByCultureSlug = new Map(
  regenerationPrograms.map((p) => [p.culture_slug, p.mentor.partner_id]),
);
const cultureIdBySlug = new Map(
  regenerationPrograms.map((p) => [p.culture_slug, p.culture_id]),
);

function buildTwoSessions(slug, capacity, price, loc, dates) {
  return dates.map(([suffix, startsAt, endsAt]) => ({
    id: workshopId("session", `${slug}/${suffix}`),
    starts_at: startsAt,
    ends_at: endsAt,
    capacity,
    price,
    location_name: loc.location_name,
    province: loc.province,
    city: loc.city,
    location_visibility: "public",
  }));
}

export const workshopPreviewsSeed = [
  {
    id: workshopId("program", "bermain-angklung-bersama"),
    slug: "bermain-angklung-bersama",
    culture_slug: "angklung",
    culture_id: cultureIdBySlug.get("angklung"),
    partner_id: partnerByCultureSlug.get("angklung"),
    title: "Bermain Angklung Bersama",
    category: "Seni Musik Tradisional",
    region: "Jawa Barat",
    duration_hours: 2,
    price: 50_000,
    capacity_per_session: 20,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: "/images/discovery/angklung.webp",
    photo_alt: "Pertunjukan angklung di Bandung",
    summary:
      "Pengalaman partisipatif mengenal filosofi angklung, tangga nada bambu, teknik getar dasar, dan latihan bermain bersama dalam ansambel singkat. Seluruh jadwal, lokasi, dan tarif merupakan skenario demonstrasi WARISAN.",
    activities: [
      "Pengenalan sejarah dan filosofi kebersamaan angklung.",
      "Pengenalan tangga nada dan anatomi instrumen bambu.",
      "Praktik teknik dasar memegang dan menggetarkan angklung.",
      "Latihan bermain musik bersama dalam kelompok singkat.",
    ],
    requirements: [
      "Terbuka bagi pemula tanpa prasyarat kemampuan musik.",
      "Hadir 15 menit sebelum sesi untuk verifikasi e-ticket QR.",
      "Memahami bahwa kegiatan dan pembayaran ini adalah simulasi demonstrasi WARISAN.",
    ],
    expected_outcome:
      "Peserta memperoleh pengalaman praktis pengantar memainkan angklung secara terkoordinasi dalam ansambel dasar.",
    safety_note:
      "Gunakan instrumen bambu sesuai panduan fasilitator agar bilah bambu tetap terjaga.",
    sources: [
      src(
        "Indonesian Angklung — Representative List of the Intangible Cultural Heritage of Humanity",
        "UNESCO",
        "https://ich.unesco.org/en/RL/indonesian-angklung-00393",
      ),
    ],
    sessions: buildTwoSessions(
      "bermain-angklung-bersama",
      20,
      50_000,
      {
        location_name: "Ruang Sanggar Demonstrasi Angklung (Ilustrasi)",
        province: "Jawa Barat",
        city: "Kota Bandung",
      },
      [
        ["sesi-1", "2027-02-06T02:00:00Z", "2027-02-06T04:00:00Z"],
        ["sesi-2", "2027-02-20T06:00:00Z", "2027-02-20T08:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "pengalaman-membatik-tulis"),
    slug: "pengalaman-membatik-tulis",
    culture_slug: "batik-indonesia",
    culture_id: cultureIdBySlug.get("batik-indonesia"),
    partner_id: partnerByCultureSlug.get("batik-indonesia"),
    title: "Pengalaman Membatik Tulis",
    category: "Kriya Tradisional",
    region: "Jawa Tengah",
    duration_hours: 3,
    price: 125_000,
    capacity_per_session: 15,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: "/images/discovery/batik.webp",
    photo_alt: "Perajin batik tulis menggunakan canting",
    summary:
      "Sesi praktik pengantar mengenal makna motif batik tradisional, menggambar pola dasar pada kain kecil, mencanting terbimbing, serta pengenalan tahap pewarnaan. Disusun sebagai skenario demonstrasi pengembangan WARISAN.",
    activities: [
      "Pengenalan sejarah dan makna motif batik tradisional.",
      "Penyusunan pola dasar sederhana pada kain latihan.",
      "Praktik mencanting terbimbing dengan pendampingan fasilitator.",
      "Pengenalan tahap pewarnaan dan penyelesaian kain.",
    ],
    requirements: [
      "Peserta berusia minimal 15 tahun atau didampingi wali saat area malam panas.",
      "Mengenakan pakaian nyaman yang aman dari percikan pewarna.",
      "Memahami bahwa ini adalah Workshop Demonstrasi dengan pembayaran Midtrans Sandbox.",
    ],
    expected_outcome:
      "Peserta menghasilkan sampel latihan batik tulis sederhana serta memahami tahapan dasar proses membatik.",
    safety_note:
      "Penanganan malam panas, wajan, dan larutan pewarna dilakukan di bawah pengawasan fasilitator dengan celemek pelindung serta ventilasi ruang yang baik.",
    sources: [
      src(
        "Indonesian Batik — Representative List of the Intangible Cultural Heritage of Humanity",
        "UNESCO",
        "https://ich.unesco.org/en/RL/indonesian-batik-00170",
      ),
    ],
    sessions: buildTwoSessions(
      "pengalaman-membatik-tulis",
      15,
      125_000,
      {
        location_name: "Bengkel Kriya Demonstrasi Batik (Ilustrasi)",
        province: "Jawa Tengah",
        city: "Kota Surakarta",
      },
      [
        ["sesi-1", "2027-02-07T02:00:00Z", "2027-02-07T05:00:00Z"],
        ["sesi-2", "2027-02-21T06:00:00Z", "2027-02-21T09:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "mengenal-seni-wayang-kulit"),
    slug: "mengenal-seni-wayang-kulit",
    culture_slug: "wayang",
    culture_id: cultureIdBySlug.get("wayang"),
    partner_id: partnerByCultureSlug.get("wayang"),
    title: "Mengenal Seni Wayang Kulit",
    category: "Seni Pertunjukan",
    region: "DI Yogyakarta & Jawa Tengah",
    duration_hours: 2,
    price: 75_000,
    capacity_per_session: 15,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: null,
    photo_alt: null,
    summary:
      "Pengenalan karakter tokoh wayang, tradisi tutur pedalangan, olah gerak dasar wayang di depan kelir, serta praktik adegan singkat bersama fasilitator demonstrasi.",
    activities: [
      "Pengenalan karakter dan ikonografi tokoh wayang.",
      "Pengenalan tradisi tutur dan struktur singkat lakon.",
      "Latihan teknik dasar memegang dan menggerakkan wayang.",
      "Praktik narasi dan gerak adegan pendek terbimbing.",
    ],
    requirements: [
      "Terbuka bagi peserta umum yang berminat pada seni pertunjukan tradisi.",
      "Siap mengikuti tata cara penanganan properti wayang dengan hati-hati.",
      "Memahami bahwa kegiatan ini adalah Workshop Demonstrasi WARISAN.",
    ],
    expected_outcome:
      "Peserta memahami konsep dasar pertunjukan wayang kulit dan mampu mempraktikkan olah gerak pengantar.",
    safety_note:
      "Properti wayang dan pencahayaan kelir digunakan secara bergantian mengikuti arahan fasilitator.",
    sources: [
      src(
        "Wayang Puppet Theatre — Representative List of the Intangible Cultural Heritage of Humanity",
        "UNESCO",
        "https://ich.unesco.org/en/RL/wayang-puppet-theatre-00063",
      ),
    ],
    sessions: buildTwoSessions(
      "mengenal-seni-wayang-kulit",
      15,
      75_000,
      {
        location_name: "Pendopo Pertunjukan Demonstrasi Wayang (Ilustrasi)",
        province: "DI Yogyakarta",
        city: "Kota Yogyakarta",
      },
      [
        ["sesi-1", "2027-02-13T03:00:00Z", "2027-02-13T05:00:00Z"],
        ["sesi-2", "2027-02-27T07:00:00Z", "2027-02-27T09:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "pengenalan-tari-saman"),
    slug: "pengenalan-tari-saman",
    culture_slug: "tari-saman",
    culture_id: cultureIdBySlug.get("tari-saman"),
    partner_id: partnerByCultureSlug.get("tari-saman"),
    title: "Pengenalan Tari Saman",
    category: "Seni Tari Tradisional",
    region: "Aceh",
    duration_hours: 2,
    price: 0,
    capacity_per_session: 20,
    demo_label: "Workshop Demonstrasi",
    payment_notice: null,
    photo: null,
    photo_alt: null,
    summary:
      "Sesi pengenalan gratis konteks budaya Gayo, tata krama tradisi, posisi duduk dan tepukan ritmis dasar, serta latihan koordinasi kelompok Tari Saman. Kegiatan ini merupakan skenario demonstrasi, bukan pelatihan resmi komunitas.",
    activities: [
      "Pengenalan konteks sejarah dan nilai budaya Gayo dalam Tari Saman.",
      "Pengenalan posisi dasar dan etika gerak tradisi.",
      "Latihan pola ritme tepukan tangan dan tempo bertahap.",
      "Latihan koordinasi gerak kelompok tingkat pengantar.",
    ],
    requirements: [
      "Mengenakan pakaian sopan dan nyaman untuk latihan duduk bersimpuh.",
      "Menghormati konteks budaya Gayo dan arahan fasilitator.",
      "Gratis (Rp0) — reservasi langsung terkonfirmasi tanpa Midtrans.",
    ],
    expected_outcome:
      "Peserta memahami konteks budaya Tari Saman dan mampu mengikuti rangkaian ritme koordinasi dasar.",
    safety_note:
      "Lakukan pemanasan ringan pada bahu dan lutut sebelum sesi; menghormati konvensi tradisi dan tidak mengklaim pelatihan resmi komunitas Gayo.",
    sources: [
      src(
        "Saman Dance — List of Intangible Cultural Heritage in Need of Urgent Safeguarding",
        "UNESCO",
        "https://ich.unesco.org/en/USL/saman-dance-00509",
      ),
    ],
    sessions: buildTwoSessions(
      "pengenalan-tari-saman",
      20,
      0,
      {
        location_name: "Balai Latihan Demonstrasi Tari Aceh (Ilustrasi)",
        province: "Aceh",
        city: "Kota Banda Aceh",
      },
      [
        ["sesi-1", "2027-02-14T02:00:00Z", "2027-02-14T04:00:00Z"],
        ["sesi-2", "2027-02-28T06:00:00Z", "2027-02-28T08:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "mengenal-tradisi-wae-rebo"),
    slug: "mengenal-tradisi-wae-rebo",
    culture_slug: "wae-rebo",
    culture_id: cultureIdBySlug.get("wae-rebo"),
    partner_id: partnerByCultureSlug.get("wae-rebo"),
    title: "Mengenal Tradisi Wae Rebo",
    category: "Tradisi Komunitas & Arsitektur Vernakular",
    region: "Nusa Tenggara Timur",
    duration_hours: 2,
    price: 0,
    capacity_per_session: 15,
    demo_label: "Workshop Demonstrasi",
    payment_notice: null,
    photo: "/images/discovery/kampung.webp",
    photo_alt: "Ilustrasi lanskap kampung adat Nusantara",
    summary:
      "Sesi edukasi budaya gratis mengenai warisan komunitas Manggarai di Kampung Adat Wae Rebo, prinsip arsitektur tradisional Mbaru Niang, nilai gotong royong, dan praktik wisata budaya bertanggung jawab. Bukan kolaborasi resmi atau akses upacara adat tertutup.",
    activities: [
      "Pengenalan sejarah dan warisan komunitas Kampung Adat Wae Rebo.",
      "Memahami fungsi dan filosofi arsitektur tradisional Mbaru Niang.",
      "Pengenalan nilai kebersamaan dan pelestarian lingkungan komunitas.",
      "Diskusi interaktif prinsip wisata budaya yang etis dan bertanggung jawab.",
    ],
    requirements: [
      "Terbuka untuk umum yang ingin memahami wisata budaya bertanggung jawab.",
      "Gratis (Rp0) — reservasi langsung terkonfirmasi tanpa Midtrans.",
      "Memahami bahwa sesi ini adalah edukasi demonstrasi dan tidak memberikan akses ke ruang atau upacara adat tertutup.",
    ],
    expected_outcome:
      "Peserta memahami aspek pengantar warisan Wae Rebo serta prinsip etis dalam berpartisipasi pada wisata budaya.",
    safety_note:
      "Materi bersifat edukatif dan tidak mengklaim kolaborasi resmi dengan komunitas Wae Rebo maupun akses ke ruang upacara tertutup.",
    sources: [
      src(
        "Mbaru Niang — Wae Rebo Village Conservation Project (UNESCO Asia-Pacific Heritage Award of Excellence 2012)",
        "UNESCO Bangkok",
        "https://www.unesco.org/en/articles/indonesia-mbaru-niang-wae-rebo-village",
      ),
    ],
    sessions: buildTwoSessions(
      "mengenal-tradisi-wae-rebo",
      15,
      0,
      {
        location_name: "Ruang Diskusi Demonstrasi Budaya NTT (Ilustrasi)",
        province: "Nusa Tenggara Timur",
        city: "Kabupaten Manggarai",
      },
      [
        ["sesi-1", "2027-02-15T02:00:00Z", "2027-02-15T04:00:00Z"],
        ["sesi-2", "2027-03-01T06:00:00Z", "2027-03-01T08:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "membuat-miniatur-pinisi"),
    slug: "membuat-miniatur-pinisi",
    culture_slug: "pinisi",
    culture_id: cultureIdBySlug.get("pinisi"),
    partner_id: partnerByCultureSlug.get("pinisi"),
    title: "Membuat Miniatur Pinisi",
    category: "Kriya & Pengetahuan Bahari",
    region: "Sulawesi Selatan",
    duration_hours: 4,
    price: 150_000,
    capacity_per_session: 10,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: null,
    photo_alt: null,
    summary:
      "Sesi pengantar kriya bahari merakit komponen miniatur kapal Pinisi skala kecil yang aman dan terbimbing, lengkap dengan pengenalan struktur layar serta dokumentasi model selesai.",
    activities: [
      "Pengenalan sejarah dan filosofi kriya pembuatan kapal Pinisi.",
      "Pengenalan bagian lambung, tiang, dan layar pada komponen kit miniatur.",
      "Perakitan miniatur Pinisi skala kecil secara aman dan terbimbing.",
      "Dokumentasi karya miniatur dan refleksi pengetahuan bahari.",
    ],
    requirements: [
      "Terbuka untuk pemula; seluruh komponen kayu miniatur telah dipotong siap rakit.",
      "Mengikuti arahan keselamatan penggunaan lem kayu dan alat rakit ringan.",
      "Memahami bahwa ini adalah Workshop Demonstrasi dengan pembayaran Midtrans Sandbox.",
    ],
    expected_outcome:
      "Peserta memahami anatomi dasar Pinisi dan menyelesaikan perakitan miniatur Pinisi skala kecil dengan aman.",
    safety_note:
      "Aktivitas dibatasi pada perakitan kit miniatur skala kecil tanpa gergaji mesin atau pertukangan berat tanpa pengawasan.",
    sources: [
      src(
        "Pinisi, Art of Boatbuilding in South Sulawesi — Representative List of the Intangible Cultural Heritage of Humanity",
        "UNESCO",
        "https://ich.unesco.org/en/RL/pinisi-art-of-boatbuilding-in-south-sulawesi-01197",
      ),
    ],
    sessions: buildTwoSessions(
      "membuat-miniatur-pinisi",
      10,
      150_000,
      {
        location_name: "Studio Kriya Demonstrasi Bahari (Ilustrasi)",
        province: "Sulawesi Selatan",
        city: "Kota Makassar",
      },
      [
        ["sesi-1", "2027-02-20T01:00:00Z", "2027-02-20T05:00:00Z"],
        ["sesi-2", "2027-03-06T05:00:00Z", "2027-03-06T09:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "pengenalan-kerajinan-noken"),
    slug: "pengenalan-kerajinan-noken",
    culture_slug: "noken",
    culture_id: cultureIdBySlug.get("noken"),
    partner_id: partnerByCultureSlug.get("noken"),
    title: "Pengenalan Kerajinan Noken",
    category: "Kriya Tradisional",
    region: "Papua",
    duration_hours: 3,
    price: 100_000,
    capacity_per_session: 12,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: null,
    photo_alt: null,
    summary:
      "Pengenalan makna sosial dan keragaman tradisi Noken di Papua, pengenalan serat dan bahan lokal, serta latihan terbimbing simpul dasar pembuatan sampel Noken.",
    activities: [
      "Pengenalan makna sosial, fungsi budaya, dan keragaman Noken antar wilayah Papua.",
      "Pengenalan jenis serat alami dan bahan latihan ramah pemula.",
      "Praktik terbimbing teknik dasar merajut atau menyimpul sampel Noken.",
      "Dokumentasi proses latihan dan apresiasi kriya komunitas.",
    ],
    requirements: [
      "Terbuka bagi peserta pemula dengan minat pada kriya serat Nusantara.",
      "Menghormati keragaman teknik Noken yang berbeda di tiap komunitas Papua.",
      "Memahami bahwa ini adalah Workshop Demonstrasi dengan pembayaran Midtrans Sandbox.",
    ],
    expected_outcome:
      "Peserta memahami makna budaya Noken serta mampu membuat sampel simpul dasar sesuai ragam yang diperkenalkan.",
    safety_note:
      "Materi menghormati keragaman teknik Noken antar komunitas di Papua dan tidak menyeragamkannya menjadi satu teknik tunggal.",
    sources: [
      src(
        "Noken Multifunctional Knotted or Woven Bag, Handcraft of the People of Papua — Urgent Safeguarding List",
        "UNESCO",
        "https://ich.unesco.org/en/USL/noken-multifunctional-knotted-or-woven-bag-handcraft-of-the-people-of-papua-00619",
      ),
    ],
    sessions: buildTwoSessions(
      "pengenalan-kerajinan-noken",
      12,
      100_000,
      {
        location_name: "Sanggar Kriya Demonstrasi Noken (Ilustrasi)",
        province: "Papua",
        city: "Kota Jayapura",
      },
      [
        ["sesi-1", "2027-02-21T01:00:00Z", "2027-02-21T04:00:00Z"],
        ["sesi-2", "2027-03-07T04:00:00Z", "2027-03-07T07:00:00Z"],
      ],
    ),
  },
  {
    id: workshopId("program", "bermain-gamelan-bali"),
    slug: "bermain-gamelan-bali",
    culture_slug: "gamelan",
    culture_id: cultureIdBySlug.get("gamelan"),
    partner_id: partnerByCultureSlug.get("gamelan"),
    title: "Bermain Gamelan Bali",
    category: "Seni Musik Tradisional",
    region: "Bali",
    duration_hours: 2,
    price: 85_000,
    capacity_per_session: 18,
    demo_label: "Workshop Demonstrasi",
    payment_notice: "Pembayaran Simulasi — Midtrans Sandbox",
    photo: null,
    photo_alt: null,
    summary:
      "Pengalaman bermain bersama perangkat Gamelan Bali mencakup pengenalan instrumen bilah dan pencon, pola ritme dasar, teknik tabuh, dan latihan koordinasi ansambel pengantar.",
    activities: [
      "Pengenalan konteks budaya dan fungsi instrumen dalam Gamelan Bali.",
      "Pengenalan pola ritme dasar dan dinamika tempo.",
      "Praktik teknik memegang panggul dan meredam nada terbimbing.",
      "Latihan bermain bersama dalam koordinasi kelompok singkat.",
    ],
    requirements: [
      "Terbuka bagi pemula tanpa pengalaman gamelan sebelumnya.",
      "Mengenakan pakaian rapi dan mengikuti etika ruang perangkat gamelan.",
      "Memahami bahwa ini adalah Workshop Demonstrasi dengan pembayaran Midtrans Sandbox.",
    ],
    expected_outcome:
      "Peserta memperoleh pengalaman pengantar memainkan instrumen Gamelan Bali secara terkoordinasi dalam kelompok.",
    safety_note:
      "Ikuti etika memperlakukan perangkat gamelan (tidak melangkahi instrumen) serta gunakan panggul sesuai instruksi fasilitator.",
    sources: [
      src(
        "Gamelan — Representative List of the Intangible Cultural Heritage of Humanity",
        "UNESCO",
        "https://ich.unesco.org/en/RL/gamelan-01607",
      ),
    ],
    sessions: buildTwoSessions(
      "bermain-gamelan-bali",
      18,
      85_000,
      {
        location_name: "Bale Seni Demonstrasi Gamelan (Ilustrasi)",
        province: "Bali",
        city: "Kabupaten Gianyar",
      },
      [
        ["sesi-1", "2027-02-27T01:00:00Z", "2027-02-27T03:00:00Z"],
        ["sesi-2", "2027-03-13T05:00:00Z", "2027-03-13T07:00:00Z"],
      ],
    ),
  },
];
