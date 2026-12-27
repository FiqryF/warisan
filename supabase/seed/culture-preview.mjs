const date = "2026-12-15";
const unesco = (title, path) => [
  title,
  "UNESCO",
  "https://ich.unesco.org/en/" + path,
  date,
];
const whc = (title, id, maps = false) => [
  title,
  "UNESCO World Heritage Centre",
  `https://whc.unesco.org/en/list/${id}/${maps ? "maps" : ""}`,
  date,
];
const source = (title, publisher, url) => [title, publisher, url, date];
const dms = (degree, minute, second = 0) =>
  Number((degree + minute / 60 + second / 3600).toFixed(6));
const site = (
  name,
  province,
  city,
  latitude,
  longitude,
  evidence = 1,
  precision = "approximate",
) => ({
  name,
  province,
  city,
  latitude,
  longitude,
  evidence,
  precision,
  kind: precision === "city" ? "representative" : "site",
});
const asset = (path, title, creator, license, filename, licenseUrl) => ({
  path,
  title,
  creator,
  license,
  url: "https://commons.wikimedia.org/wiki/File:" + filename,
  licenseUrl,
});

export const categories = {
  architecture: "Arsitektur",
  community: "Kampung adat",
  "cultural-landscape": "Lanskap budaya",
  archaeology: "Arkeologi",
  music: "Seni musik",
  performance: "Seni pertunjukan",
  craft: "Kriya dan keterampilan",
  "living-practice": "Tradisi dan praktik hidup",
};

export const records = [
  {
    slug: "borobudur",
    name: "Candi Borobudur",
    category: "architecture",
    heritage: "world-heritage",
    description:
      "Candi Buddha di Lembah Kedu, Jawa Tengah. Relief dan stupa menjadi bagian dari susunan bertingkat yang memperlihatkan perkembangan seni dan arsitektur Jawa pada masa itu.",
    history:
      "Kompleks Borobudur dibangun pada abad ke-8 dan ke-9. Daftar Warisan Dunia UNESCO mencakup Borobudur, Mendut, dan Pawon.",
    philosophy:
      "UNESCO menjelaskan tiga bagian bangunannya melalui gagasan kosmologi Buddhis, dari ranah keinginan hingga ranah tanpa bentuk.",
    sources: [
      whc("Borobudur Temple Compounds", 592),
      whc("Borobudur Temple Compounds — peta", 592, true),
    ],
    locations: [
      site(
        "Candi Borobudur",
        "Jawa Tengah",
        "Magelang",
        -dms(7, 36, 28.001),
        dms(110, 12, 13),
      ),
    ],
    media: asset(
      "/images/auth/borobudur.webp",
      "Borobudur Sunrise 2012-01-05",
      "Justine Hong",
      "CC BY 2.0",
      "Borobudur_Sunrise_2012-01-05.jpg",
      "https://creativecommons.org/licenses/by/2.0/",
    ),
  },
  {
    slug: "kampung-naga",
    name: "Kampung Naga",
    category: "community",
    heritage: null,
    description:
      "Permukiman adat Sunda di Desa Neglasari, Salawu, Kabupaten Tasikmalaya. Bentuk rumah dan susunan kampung memperlihatkan tradisi arsitektur masyarakat setempat.",
    sources: [
      source(
        "Desa Wisata Kampung Naga",
        "Kementerian Pariwisata",
        "https://jadesta.kemenpar.go.id/desa/kampung_naga",
      ),
      source(
        "Kampung Naga — koordinat lokasi",
        "Wikimedia Commons",
        "https://commons.wikimedia.org/wiki/Category:Kampung_Naga",
      ),
    ],
    locations: [
      site(
        "Kampung Naga",
        "Jawa Barat",
        "Tasikmalaya",
        -dms(7, 21, 39.45),
        dms(107, 59, 32.3),
      ),
    ],
    media: asset(
      "/images/discovery/kampung.webp",
      "DSC00032 Java Ouest Little Village Kampung Naga",
      "DANIEL JULIE",
      "CC BY 2.0",
      "DSC00032_Java_Ouest_Little_Village_Kampung_Naga_(6220092346).jpg",
      "https://creativecommons.org/licenses/by/2.0/",
    ),
  },
  {
    slug: "prambanan",
    name: "Kompleks Candi Prambanan",
    category: "architecture",
    heritage: "world-heritage",
    description:
      "Kompleks candi dari masa klasik Jawa. Bangunan Hindu utamanya menampilkan relief yang mengisahkan Ramayana.",
    sources: [
      whc("Prambanan Temple Compounds", 642),
      whc("Prambanan Temple Compounds — peta", 642, true),
    ],
    locations: [
      site(
        "Kompleks utama Prambanan",
        "DI Yogyakarta",
        "Sleman",
        -dms(7, 45, 7.992),
        dms(110, 29, 30.012),
      ),
    ],
  },
  {
    slug: "sangiran",
    name: "Situs Manusia Purba Sangiran",
    category: "archaeology",
    heritage: "world-heritage",
    description:
      "Bentang situs di Jawa Tengah yang menyimpan fosil manusia purba, hewan, dan bukti kehidupan masa lampau. Temuan dari Sangiran membantu penelitian evolusi manusia.",
    sources: [
      whc("Sangiran Early Man Site", 593),
      whc("Sangiran Early Man Site — peta", 593, true),
    ],
    locations: [
      site(
        "Titik representatif kawasan Sangiran",
        "Jawa Tengah",
        null,
        -dms(7, 24),
        dms(110, 49),
      ),
    ],
  },
  {
    slug: "subak-bali",
    name: "Lanskap Budaya Subak Bali",
    category: "cultural-landscape",
    heritage: "world-heritage",
    description:
      "Jaringan sawah, saluran irigasi dan pura air yang memperlihatkan cara kelompok petani Bali mengelola air secara bersama melalui sistem subak.",
    philosophy:
      "Dalam uraian UNESCO, lanskap ini mewujudkan Tri Hita Karana melalui hubungan manusia dengan lingkungan, sesama, dan kehidupan spiritual.",
    sources: [
      whc("Cultural Landscape of Bali Province: the Subak System", 1194),
      whc("Cultural Landscape of Bali Province — peta", 1194, true),
    ],
    locations: [
      site(
        "Lanskap Subak Catur Angga Batukaru",
        "Bali",
        null,
        -dms(8, 20, 37),
        dms(115, 7, 20),
      ),
      site(
        "Lanskap Subak DAS Pekerisan",
        "Bali",
        null,
        -dms(8, 25, 46),
        dms(115, 18, 44),
      ),
    ],
  },
  {
    slug: "ombilin",
    name: "Warisan Tambang Batu Bara Ombilin",
    category: "cultural-landscape",
    heritage: "world-heritage",
    description:
      "Kawasan industri bersejarah di Sumatera Barat yang menghubungkan lokasi tambang, permukiman, dan jaringan transportasi batu bara.",
    sources: [
      whc("Ombilin Coal Mining Heritage of Sawahlunto", 1610),
      whc("Ombilin Coal Mining Heritage — peta", 1610, true),
    ],
    locations: [
      site(
        "Titik situs Soengai Doerian",
        "Sumatera Barat",
        "Sawahlunto",
        -dms(0, 40, 39.01),
        dms(100, 46, 39.26),
      ),
    ],
  },
  {
    slug: "sumbu-yogyakarta",
    name: "Sumbu Filosofi Yogyakarta",
    category: "cultural-landscape",
    heritage: "world-heritage",
    description:
      "Tatanan ruang bersejarah Yogyakarta yang menghubungkan unsur tata kota, bangunan penanda, dan gagasan filosofis Jawa.",
    sources: [
      whc(
        "The Cosmological Axis of Yogyakarta and its Historic Landmarks",
        1671,
      ),
      whc("The Cosmological Axis of Yogyakarta — peta", 1671, true),
    ],
    locations: [
      site(
        "Titik rujukan Sumbu Filosofi",
        "DI Yogyakarta",
        "Yogyakarta",
        -dms(7, 48, 5),
        dms(110, 21, 53.2),
      ),
    ],
  },
  {
    slug: "wae-rebo",
    name: "Kampung Adat Wae Rebo",
    category: "community",
    heritage: null,
    description:
      "Kampung pegunungan di Kabupaten Manggarai dengan rumah-rumah berbentuk kerucut yang disebut niang dalam bahasa Manggarai.",
    sources: [
      source(
        "Wae Rebo",
        "Badan Pelaksana Otorita Labuan Bajo Flores",
        "https://bpolbf.kemenpar.go.id/destinasi/wae-rebo",
      ),
      source(
        "Wae Rebo — koordinat kampung",
        "Dinas Kebudayaan dan Pariwisata Kabupaten Manggarai",
        "https://pariwisata.manggaraikab.go.id/destinasi/wae-rebo-the-most-beautiful-village-in-the-world/",
      ),
    ],
    locations: [
      site(
        "Kampung Wae Rebo",
        "Nusa Tenggara Timur",
        "Manggarai",
        -dms(8, 46.152),
        dms(120, 17.04),
      ),
    ],
  },
  {
    slug: "angklung",
    name: "Angklung Indonesia",
    category: "music",
    heritage: "ich-representative",
    description:
      "Alat musik bambu yang dibunyikan dengan menggoyangkan rangka. Pemain menggabungkan nada dari beberapa angklung untuk membentuk melodi.",
    sources: [
      unesco("Indonesian Angklung", "RL/indonesian-angklung-00393"),
      source(
        "Peta Saung Angklung Udjo",
        "Mapcarta",
        "https://mapcarta.com/26229560",
      ),
      source(
        "Saung Angklung Udjo",
        "Pemerintah Provinsi Jawa Barat",
        "https://smilingwestjava.jabarprov.go.id/destination/11/",
      ),
    ],
    locations: [
      site(
        "Saung Angklung Udjo · lokasi representatif pertunjukan",
        "Jawa Barat",
        "Kota Bandung",
        -6.89778,
        107.655,
        1,
        "city",
      ),
    ],
    media: asset(
      "/images/discovery/angklung.webp",
      "Pertunjukan Saung Angklung Udjo",
      "Clarasaragih",
      "CC BY-SA 4.0",
      "Pertunjukan_Saung_Angklung_Udjo.jpg",
      "https://creativecommons.org/licenses/by-sa/4.0/",
    ),
  },
  {
    slug: "batik-indonesia",
    name: "Batik Indonesia",
    category: "craft",
    heritage: "ich-representative",
    description:
      "Teknik pewarnaan kain dengan perintang malam. Motif dan pemakaian kain beragam, termasuk untuk keseharian dan upacara.",
    sources: [
      unesco("Indonesian Batik", "RL/indonesian-batik-00170"),
      source(
        "Museum Batik Pekalongan",
        "Kementerian Kebudayaan RI",
        "https://museum.kemenbud.go.id/museum/profile/uptd+museum+batik+pekalongan",
      ),
    ],
    locations: [
      site(
        "Museum Batik Pekalongan · lokasi representatif pelestarian",
        "Jawa Tengah",
        "Kota Pekalongan",
        -6.878617,
        109.675473,
        1,
        "city",
      ),
    ],
    media: asset(
      "/images/discovery/batik.webp",
      "Intergenerational Batik Making in Trusmi Cirebon",
      "Ahaetulla",
      "CC BY-SA 4.0",
      "Intergenerational_Batik_Making_in_Trusmi_Cirebon_-_Mother_and_Daughter_Practicing_Batik_Tulis.jpg",
      "https://creativecommons.org/licenses/by-sa/4.0/",
    ),
  },
  {
    slug: "wayang",
    name: "Teater Wayang",
    category: "performance",
    heritage: "ich-representative",
    description:
      "Pertunjukan boneka yang dibawakan dalang. Wayang kulit memanfaatkan bayangan siluet, sedangkan bentuk lain menggunakan boneka kayu tiga dimensi.",
    sources: [
      unesco("Wayang puppet theatre", "RL/wayang-puppet-theatre-00063"),
      source(
        "Museum Wayang dan peta lokasi",
        "Kementerian Kebudayaan RI",
        "https://museum.kemenbud.go.id/museum/profile/museum+wayang",
      ),
    ],
    locations: [
      site(
        "Museum Wayang Jakarta · lokasi representatif pelestarian",
        "DKI Jakarta",
        "Kota Administrasi Jakarta Barat",
        -6.135107,
        106.812439,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "keris",
    name: "Keris Indonesia",
    category: "craft",
    heritage: "ich-representative",
    description:
      "Bilah asimetris yang dibuat melalui keterampilan tempa. Keris memiliki berbagai fungsi sosial dan seremonial di masyarakat Indonesia.",
    sources: [
      unesco("Indonesian Kris", "RL/indonesian-kris-00112"),
      source(
        "Peta Museum Keris Nusantara",
        "Universitas Muhammadiyah Surakarta",
        "https://eprints.ums.ac.id/115522/3/BAB%20I.pdf#page=5",
      ),
      source(
        "Museum Keris Nusantara",
        "Kementerian Kebudayaan RI",
        "https://museum.kemenbud.go.id/museum/profile/museum+keris+nusantara",
      ),
    ],
    locations: [
      site(
        "Museum Keris Nusantara · lokasi representatif pelestarian",
        "Jawa Tengah",
        "Kota Surakarta",
        -7.56903,
        110.81087,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "gamelan",
    name: "Gamelan",
    category: "music",
    heritage: "ich-representative",
    description:
      "Ansambel musik Indonesia dengan seperangkat instrumen yang dimainkan bersama, termasuk berbagai jenis gong dan instrumen bilah.",
    sources: [
      unesco("Gamelan", "RL/gamelan-01607"),
      source(
        "Museum Sonobudoyo dan peta lokasi",
        "Kementerian Kebudayaan RI",
        "https://museum.kemenbud.go.id/museum/profile/museum+sonobudoyo",
      ),
      source(
        "Gamelan Mega Mendung Koleksi Museum Sonobudoyo",
        "Pemerintah Daerah DI Yogyakarta",
        "https://jogjacagar.jogjaprov.go.id/detail/4012/gamelan-mega-mendung-koleksi-museum-negeri-sonobudoyo",
      ),
    ],
    locations: [
      site(
        "Museum Sonobudoyo · lokasi representatif koleksi gamelan",
        "DI Yogyakarta",
        "Kota Yogyakarta",
        -7.802092,
        110.363922,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "jamu",
    name: "Budaya Jamu",
    category: "living-practice",
    heritage: "ich-representative",
    description:
      "Tradisi meracik minuman herbal dengan bahan tumbuhan dan rempah. Pengetahuan meramu diteruskan melalui keluarga dan lingkungan sekitar.",
    sources: [
      unesco("Jamu wellness culture", "RL/jamu-wellness-culture-01972"),
      source(
        "Peta kawasan Nguter",
        "Mapcarta",
        "https://mapcarta.com/16217388",
      ),
      source(
        "Sukoharjo Kota Jamu",
        "Pemerintah Kabupaten Sukoharjo",
        "https://diskominfo.sukoharjokab.go.id/berita/sukoharjo-kota-jamu-warisan-budaya-nusantara-di-hari-jamu-nasional-ke-17",
      ),
    ],
    locations: [
      site(
        "Nguter · wilayah representatif tradisi jamu",
        "Jawa Tengah",
        "Kabupaten Sukoharjo",
        -7.7375,
        110.87306,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "pencak-silat",
    name: "Tradisi Pencak Silat",
    category: "living-practice",
    heritage: "ich-representative",
    description:
      "Praktik bela diri yang juga mencakup unsur seni, pendidikan, dan nilai sosial. Bentuk gerak dan tradisinya berbeda antarkomunitas.",
    sources: [
      unesco(
        "Traditions of Pencak Silat",
        "RL/traditions-of-pencak-silat-01391",
      ),
      source(
        "Peta Padepokan Pencak Silat TMII",
        "Near Place",
        "https://id.near-place.com/padepokan-pencak-silat-tmii-hotel-jakarta-timur-rt4rw3-pinang-ranti",
      ),
      source(
        "Padepokan PB IPSI",
        "Pengurus Besar Ikatan Pencak Silat Indonesia",
        "https://pbipsi.com/contact/",
      ),
    ],
    locations: [
      site(
        "Padepokan Pencak Silat TMII · lokasi representatif pelestarian",
        "DKI Jakarta",
        "Kota Administrasi Jakarta Timur",
        -6.295216,
        106.882085,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "tari-bali",
    name: "Tiga Ragam Tari Tradisional Bali",
    category: "performance",
    heritage: "ich-representative",
    description:
      "Tiga ragam tari Bali menurut konteks pertunjukan, yaitu tari sakral, semisakral, dan hiburan. Pertunjukan menggunakan gerak tubuh yang terstruktur dengan iringan musik.",
    sources: [
      unesco(
        "Three genres of traditional dance in Bali",
        "RL/three-genres-of-traditional-dance-in-bali-00617",
      ),
      source(
        "Peta Taman Werdhi Budaya",
        "Wikipedia",
        "https://en.wikipedia.org/wiki/Taman_Werdhi_Budaya_Art_Centre",
      ),
      source(
        "Taman Budaya dan Pesta Kesenian Bali",
        "Pemerintah Provinsi Bali",
        "https://disbud.baliprov.go.id/taman-budaya/",
      ),
    ],
    locations: [
      site(
        "Taman Werdhi Budaya · lokasi representatif pentas budaya Bali",
        "Bali",
        "Kota Denpasar",
        -8.654624,
        115.233957,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "tari-saman",
    name: "Tari Saman",
    category: "performance",
    heritage: "ich-urgent",
    description:
      "Seni pertunjukan masyarakat Gayo di Aceh. Para penari duduk berjajar dan mengoordinasikan gerakan tubuh, tepukan, serta syair.",
    sources: [
      unesco("Saman dance", "USL/saman-dance-00509"),
      source(
        "Rujukan koordinat Blangkejeren",
        "IAIN Ponorogo",
        "https://repository.iainponorogo.ac.id/117/3/falak%20isi.pdf#page=132",
      ),
    ],
    locations: [
      site(
        "Blangkejeren · titik representatif Gayo Lues",
        "Aceh",
        "Gayo Lues",
        dms(4, 2),
        dms(97, 18),
        1,
        "city",
      ),
    ],
  },
  {
    slug: "reog-ponorogo",
    name: "Reog Ponorogo",
    category: "performance",
    heritage: "ich-urgent",
    description:
      "Tari teater tradisional yang berkaitan dengan Ponorogo. Pertunjukan dikenal dengan topeng besar berbentuk kepala harimau dan hiasan bulu merak.",
    sources: [
      unesco(
        "Reog Ponorogo performing art",
        "USL/reog-ponorogo-performing-art-01969",
      ),
      source(
        "Kabupaten Ponorogo — koordinat administratif",
        "GeoNames",
        "https://www.geonames.org/1630797/kabupaten-ponorogo.html",
      ),
    ],
    locations: [
      site(
        "Kabupaten Ponorogo · titik representatif",
        "Jawa Timur",
        "Ponorogo",
        -7.93333,
        111.5,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "noken",
    name: "Noken Papua",
    category: "craft",
    heritage: "ich-urgent",
    description:
      "Tas serbaguna yang dibuat dengan menyimpul atau menganyam bahan berserat. Tradisinya dipraktikkan oleh berbagai masyarakat di Tanah Papua. Jayapura menjadi salah satu titik representatif pada peta.",
    sources: [
      unesco(
        "Noken multifunctional knotted or woven bag",
        "USL/noken-multifunctional-knotted-or-woven-bag-handcraft-of-the-people-of-papua-00619",
      ),
      source(
        "Jayapura — koordinat kota",
        "University of North Texas Digital Library",
        "https://digital.library.unt.edu/explore/locations/p15104/",
      ),
      source(
        "Noken bag and its makers in Jayapura",
        "Associated Press",
        "https://apnews.com/article/028d6e0090578ab44828b8ae4624d8be",
      ),
    ],
    locations: [
      site(
        "Jayapura · titik representatif",
        "Papua",
        "Jayapura",
        -2.53371,
        140.71813,
        1,
        "city",
      ),
    ],
  },
  {
    slug: "pinisi",
    name: "Tradisi Pembuatan Pinisi",
    category: "craft",
    heritage: "ich-representative",
    description:
      "Pengetahuan pembuatan perahu dan pengaturan layar di Sulawesi Selatan. Praktik ini diteruskan melalui komunitas pembuat perahu, termasuk di kawasan Bira.",
    sources: [
      unesco(
        "Pinisi, art of boatbuilding in South Sulawesi",
        "RL/pinisi-art-of-boatbuilding-in-south-sulawesi-01197",
      ),
      source(
        "Rujukan koordinat Bira",
        "IAIN Ponorogo",
        "https://repository.iainponorogo.ac.id/117/3/falak%20isi.pdf#page=132",
      ),
    ],
    locations: [
      site(
        "Bira · titik representatif",
        "Sulawesi Selatan",
        "Bulukumba",
        -dms(5, 32),
        dms(120, 27),
        1,
        "city",
      ),
    ],
  },
];
