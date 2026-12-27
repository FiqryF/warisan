const accessedOn = "2026-12-26";

const registry = (id, name) => [
  name,
  "Kementerian Kebudayaan RI",
  `https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/${id}`,
  accessedOn,
];

export function culture({
  slug,
  name,
  category,
  province,
  city,
  coordinates,
  source,
  references = [],
  description,
  history,
  philosophy,
  photo,
  point,
  reviewedOn = accessedOn,
  precision = "approximate",
}) {
  const [latitude, longitude] = coordinates;
  const [file, title, creator, licenseType = "by-sa", version = "4.0"] = photo;
  const url = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;
  const rights = {
    zero: ["CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"],
    mark: [
      "Public Domain Mark 1.0",
      "https://creativecommons.org/publicdomain/mark/1.0/",
    ],
  };
  const [license, licenseUrl] = rights[licenseType] ?? [
    `CC ${licenseType.toUpperCase()} ${version}`,
    `https://creativecommons.org/licenses/${licenseType}/${version}/`,
  ];
  return {
    slug,
    name,
    category,
    description,
    history,
    philosophy,
    heritage: null,
    locations: [
      {
        name: point ?? name,
        kind: point ? "representative" : "site",
        province,
        city,
        latitude,
        longitude,
        precision,
        evidence: 0,
      },
    ],
    sources: [
      source,
      ...references,
      ...([source, ...references].some((reference) => reference[2] === url)
        ? []
        : [[title, "Wikimedia Commons", url, reviewedOn]]),
    ],
    media: {
      path: `/images/discovery/${slug}.webp`,
      title,
      creator,
      url,
      license,
      licenseUrl,
    },
  };
}

export const coverageRecords = [
  culture({
    slug: "bawomataluo",
    name: "Kampung Adat Bawomataluo",
    category: "community",
    province: "Sumatera Utara",
    city: "Kabupaten Nias Selatan",
    coordinates: [0.616389, 97.771389],
    point: "Bawomataluo · titik representatif kampung adat",
    source: [
      "Bawomataluo Site — Daftar Tentatif",
      "UNESCO World Heritage Centre",
      "https://whc.unesco.org/en/tentativelists/5463/",
      accessedOn,
    ],
    description:
      "Kampung di perbukitan Nias Selatan ini memiliki deretan rumah kayu, pelataran batu, dan rumah besar yang disebut omo sebua.",
    history:
      "Rumah dan unsur megalitiknya merekam perkembangan permukiman tradisional Nias Selatan. Indonesia mengajukan situs ini ke Daftar Tentatif Warisan Dunia pada 2009.",
    philosophy:
      "Sumbu kampung dan pelataran menunjukkan bagaimana ruang bersama mendukung pertemuan serta kegiatan warga.",
    photo: [
      "Omo-sebua.webp",
      "Omo sebua di Nias Selatan",
      "Derius Manao",
      "by",
    ],
  }),
  culture({
    slug: "kompleks-percandian-muara-takus",
    name: "Kompleks Percandian Muara Takus",
    category: "archaeology",
    province: "Riau",
    city: "Kabupaten Kampar",
    coordinates: [0.335906, 100.642079],
    source: registry("KB000707", "Kompleks Percandian Muara Takus"),
    description:
      "Kompleks di Kampar ini terdiri dari beberapa bangunan keagamaan, antara lain Candi Tua dan Candi Mahligai.",
    history:
      "Bentuk stupa dan susunan bangunannya menjadi bukti tinggalan Buddha di sepanjang wilayah aliran Sungai Kampar. Penanggalan situs masih menjadi bahan kajian.",
    philosophy:
      "Kompleks ini memperlihatkan hubungan antara arsitektur keagamaan, teknik bangunan, dan bentang sungai.",
    photo: [
      "Candi_Muara_Takus_(1).jpg",
      "Kompleks Candi Muara Takus",
      "Taufik Hadris",
      "by",
    ],
  }),
  culture({
    slug: "masjid-raya-sultan-riau-penyengat",
    name: "Masjid Raya Sultan Riau Penyengat",
    category: "architecture",
    province: "Kepulauan Riau",
    city: "Kota Tanjungpinang",
    coordinates: [0.929445, 104.420438],
    source: registry("KB000714", "Masjid Raya Sultan Riau Penyengat"),
    description:
      "Masjid berkubah dan bermenara ini berdiri di Pulau Penyengat, di tengah kawasan peninggalan kesultanan Melayu.",
    history:
      "Masjid berkembang pada masa pemerintahan kesultanan di Penyengat. Koleksi naskah yang disimpan di masjid turut merekam tradisi keilmuan setempat.",
    philosophy:
      "Bangunan ibadah dan naskah yang dirawat di dalamnya memperlihatkan peran masjid dalam kehidupan agama dan literasi Melayu.",
    photo: [
      "Masjid_Raya_Sultan_Riau,_Pulau_Penyengat.jpg",
      "Masjid Raya Sultan Riau di Pulau Penyengat",
      "Rahma Azizah",
    ],
  }),
  culture({
    slug: "benteng-marlborough",
    name: "Benteng Marlborough",
    category: "architecture",
    province: "Bengkulu",
    city: "Kota Bengkulu",
    coordinates: [-3.787206, 102.251739],
    source: registry("KB000059", "Benteng Marlborough"),
    description:
      "Benteng pesisir di Kota Bengkulu ini memiliki dinding tebal, bastion, dan parit yang membentuk sistem pertahanan.",
    history:
      "East India Company membangun benteng sebagai pusat pertahanan dan aktivitasnya di Bengkulu pada masa perdagangan rempah.",
    philosophy:
      "Benteng membantu pembaca memahami hubungan antara bentuk pertahanan, kekuasaan kolonial, dan perdagangan pesisir.",
    photo: [
      "Fort_Marlborough_Bengkulu.jpg",
      "Benteng Marlborough di Bengkulu",
      "MPikli",
    ],
  }),
  culture({
    slug: "benteng-kuto-besak",
    name: "Benteng Kuto Besak",
    category: "architecture",
    province: "Sumatera Selatan",
    city: "Kota Palembang",
    coordinates: [-2.992081, 104.75946],
    source: registry("KB000907", "Benteng Kuto Besak"),
    description:
      "Tembok Benteng Kuto Besak menghadap Sungai Musi di kawasan bersejarah Kota Palembang.",
    history:
      "Benteng ini dibangun pada masa Kesultanan Palembang. Letaknya di tepian Musi menghubungkan pusat pemerintahan dengan jalur utama pergerakan dan niaga.",
    philosophy:
      "Posisi benteng memperlihatkan peran sungai dalam penataan kota, pertahanan, dan kehidupan masyarakat Palembang.",
    photo: ["BKB.jpg", "Benteng Kuto Besak di Palembang", "Iwan Said"],
  }),
  culture({
    slug: "situs-purbakala-pugung-raharjo",
    name: "Situs Purbakala Pugung Raharjo",
    category: "archaeology",
    province: "Lampung",
    city: "Kabupaten Lampung Timur",
    coordinates: [-5.300672, 105.571193],
    source: registry("KB000500", "Situs Purbakala Pugung Raharjo"),
    description:
      "Kawasan arkeologi ini menyimpan punden berundak, tanggul tanah, dan aneka tinggalan batu di Lampung Timur.",
    history:
      "Temuan di Pugung Raharjo berasal dari beberapa periode. Ragamnya memperlihatkan bahwa kawasan ini mengalami perubahan penggunaan dari waktu ke waktu.",
    philosophy:
      "Tanggul dan struktur batu membantu menjelaskan bagaimana masyarakat masa lalu membentuk dan memanfaatkan ruang.",
    photo: [
      "Pugung_Raharjo.jpg",
      "Tinggalan batu di Situs Pugung Raharjo",
      "Hilman.wu",
    ],
  }),
  culture({
    slug: "keraton-kaibon",
    name: "Keraton Kaibon",
    category: "architecture",
    province: "Banten",
    city: "Kota Serang",
    coordinates: [-6.043274, 106.159998],
    source: registry("KB000236", "Keraton Kaibon"),
    description:
      "Gerbang dan sisa dinding keraton masih tampak di kawasan Banten Lama, Kota Serang.",
    history:
      "Keraton berkaitan dengan keluarga Kesultanan Banten dan Ratu Aisyah. Sebagian besar bangunannya telah hilang sehingga gerbang serta dinding menjadi jejak utama yang masih dapat diamati.",
    philosophy:
      "Tinggalan keraton membantu membaca tata ruang pusat kesultanan dan sejarah perubahan kawasan Banten Lama.",
    photo: ["Keraton_Kaibon.jpg", "Tinggalan Keraton Kaibon", "Lany pirna"],
  }),
  culture({
    slug: "museum-fatahillah",
    name: "Museum Fatahillah",
    category: "architecture",
    province: "DKI Jakarta",
    city: "Kota Administrasi Jakarta Barat",
    coordinates: [-6.135205, 106.8133],
    source: registry("KB000131", "Museum Fatahillah"),
    description:
      "Museum Sejarah Jakarta menempati bekas balai kota di tepi Lapangan Fatahillah, kawasan Kota Tua.",
    history:
      "Bangunan ini dahulu menjadi pusat administrasi Batavia. Setelah beralih fungsi menjadi museum, ruangnya dipakai untuk memperkenalkan sejarah perkembangan Jakarta.",
    philosophy:
      "Perubahan fungsi bangunan memperlihatkan bagaimana ruang administrasi kolonial dapat dirawat dan digunakan untuk pembelajaran publik.",
    photo: [
      "Fatahillah.jpg",
      "Fasad bekas Balai Kota Batavia",
      "Bungutebungute",
      "by-sa",
      "3.0",
    ],
  }),
  culture({
    slug: "benteng-kalamata",
    name: "Benteng Kalamata",
    category: "architecture",
    province: "Maluku Utara",
    city: "Kota Ternate",
    coordinates: [0.762281, 127.373062],
    source: registry("KB000613", "Benteng Kalamata"),
    description:
      "Benteng Kalamata berada di pesisir Ternate. Dinding dan sudut pertahanannya menghadap perairan di sekitar pulau.",
    history:
      "Bangunan pertahanan ini merupakan salah satu jejak persaingan kekuatan Eropa di Ternate, ketika perdagangan rempah menjadikan kepulauan ini penting.",
    philosophy:
      "Dengan melihat letaknya di pesisir, pembaca dapat memahami mengapa pengawasan jalur pelayaran menjadi bagian penting dari pertahanan pulau.",
    photo: [
      "Benteng_Kalamata,_Ternate-1.jpg",
      "Benteng Kalamata di Ternate",
      "Oceanmuse",
      "by",
    ],
  }),
  culture({
    slug: "masjid-agung-keraton-buton",
    name: "Masjid Agung Keraton Buton",
    category: "architecture",
    province: "Sulawesi Tenggara",
    city: "Kota Baubau",
    coordinates: [-5.473795, 122.60207],
    source: registry("KB000790", "Masjid Agung Keraton Buton"),
    description:
      "Masjid ini berdiri di dalam kawasan Benteng Keraton Buton di Kota Baubau.",
    history:
      "Masjid berkembang sebagai bagian dari pusat pemerintahan dan keagamaan Kesultanan Buton. Keberadaannya di dalam benteng merupakan bagian dari susunan kawasan keraton.",
    philosophy:
      "Letak masjid di lingkungan keraton memperlihatkan hubungan antara kehidupan agama dan tata ruang pusat kesultanan.",
    photo: [
      "Masjid_Agung_Keraton_Buton.jpg",
      "Masjid Agung Keraton Buton di Baubau",
      "Marwan Mohamad",
    ],
  }),
  culture({
    slug: "masjid-kuno-bayan-beleq",
    name: "Masjid Kuno Bayan Beleq",
    category: "architecture",
    province: "Nusa Tenggara Barat",
    city: "Kabupaten Lombok Utara",
    coordinates: [-8.266704, 116.427175],
    source: registry("KB000679", "Masjid Kuno Bayan Beleq"),
    description:
      "Masjid berdenah persegi di Desa Bayan ini menggunakan dinding anyaman bambu dan atap bertingkat.",
    history:
      "Masjid berkaitan dengan perkembangan awal Islam di Lombok. Bangunannya memperlihatkan penggunaan bahan dan teknik yang dikenal dalam arsitektur setempat.",
    philosophy:
      "Pilihan bahan dan susunan ruang memperlihatkan bagaimana masyarakat Bayan menyesuaikan bangunan ibadah dengan keterampilan setempat.",
    photo: [
      "Masjid_Bayan_Beleq,_Bayan_(1).jpg",
      "Masjid Kuno Bayan Beleq",
      "HannoSEA",
    ],
  }),
  culture({
    slug: "masjid-sultan-suriansyah",
    name: "Masjid Sultan Suriansyah",
    category: "architecture",
    province: "Kalimantan Selatan",
    city: "Kota Banjarmasin",
    coordinates: [-3.294312, 114.576134],
    source: registry("KB000469", "Masjid Sultan Suriansyah"),
    description:
      "Masjid kayu beratap tumpang ini berada di Kuin, bagian dari kawasan bersejarah Banjarmasin.",
    history:
      "Pendirian masjid berkaitan dengan Sultan Suriansyah dan masa awal Kesultanan Banjar. Bangunannya telah dirawat dan mengalami perubahan dalam perjalanan sejarahnya.",
    philosophy:
      "Tiang kayu serta bentuk atapnya memperlihatkan penerapan teknik dan bentuk arsitektur Banjar pada ruang ibadah.",
    photo: [
      "Interior_Masjid_Sultan_Suriansyah.jpg",
      "Interior Masjid Sultan Suriansyah",
      "Saipullah Srg",
    ],
  }),
  culture({
    slug: "istana-kuning-kotawaringin",
    name: "Istana Kuning Kotawaringin",
    category: "architecture",
    province: "Kalimantan Tengah",
    city: "Kabupaten Kotawaringin Barat",
    coordinates: [-2.676194, 111.632867],
    source: [
      "Indeks lokasi Istana Kuning",
      "Arsip Nasional Republik Indonesia",
      "https://sejarah-nusantara.anri.go.id/media/userdefined/pdf/_report_locationdetails_geographical_20151124.pdf#page=11",
      accessedOn,
    ],
    references: [
      [
        "Istana Kuning di Pangkalan Bun",
        "Pemerintah Provinsi Kalimantan Tengah",
        "https://visit.kalteng.go.id/istana-kuning-saksi-sejarah-perkembangan-islam-di-kalimantan-tengah/",
        accessedOn,
      ],
    ],
    description:
      "Istana Kuning di Pangkalan Bun merupakan bagian dari jejak sejarah Kesultanan Kotawaringin.",
    history:
      "Pangkalan Bun menjadi pusat pemerintahan Kesultanan Kotawaringin setelah perpindahan dari pusat sebelumnya. Bangunan istana yang terlihat sekarang telah dibangun kembali setelah kebakaran.",
    philosophy:
      "Istana membantu pembaca mengenali perubahan pusat pemerintahan serta upaya masyarakat merawat ingatan tentang kesultanan.",
    photo: [
      "Istana_Kuning_001.jpg",
      "Istana Kuning di Pangkalan Bun",
      "Ilham Mufti Laksono",
    ],
  }),
  culture({
    slug: "museum-mulawarman",
    name: "Museum Mulawarman",
    category: "architecture",
    province: "Kalimantan Timur",
    city: "Kabupaten Kutai Kartanegara",
    coordinates: [-0.413277, 116.990177],
    source: [
      "Inventaris cagar budaya DAS Mahakam · Istana Kutai Kartanegara",
      "Kementerian Pendidikan Dasar dan Menengah RI",
      "https://repositori.kemendikdasmen.go.id/24773/1/2020_Pengembangan%20Cagar%20Budaya%20di%20Daerah%20Aliran%20Sungai%20Mahakam%2C%20Kota%20Samarinda%20%26%20Kab.%20Kutai%20Kartanegara.pdf#page=52",
      accessedOn,
    ],
    references: [
      [
        "Museum Mulawarman Tenggarong",
        "Pemerintah Kabupaten Kutai Kartanegara",
        "https://visiting.kukarkab.go.id/wisata/1/museum-mulawarman-tenggarong",
        accessedOn,
      ],
    ],
    description:
      "Museum di Tenggarong ini menempati bekas istana Kesultanan Kutai Kartanegara Ing Martadipura, dekat Sungai Mahakam.",
    history:
      "Bangunan istana berasal dari masa kolonial pada dekade 1930-an dan kemudian dialihfungsikan menjadi museum. Koleksinya memperkenalkan sejarah kesultanan dan kebudayaan Kalimantan Timur.",
    philosophy:
      "Pemanfaatan istana sebagai museum membuat sejarah pemerintahan dan budaya setempat dapat dipelajari melalui bangunan dan koleksinya.",
    photo: [
      "Museum_Mulawarman.jpg",
      "Museum Mulawarman di Tenggarong",
      "Ezagren",
    ],
  }),
  culture({
    slug: "kompleks-benteng-otanaha",
    name: "Kompleks Benteng Otanaha",
    category: "architecture",
    province: "Gorontalo",
    city: "Kota Gorontalo",
    coordinates: [0.548272, 123.008355],
    point: "Benteng Otahia · titik representatif kompleks",
    source: registry("KB000207", "Benteng Otahia"),
    references: [
      [
        "Hasil Pemugaran · Benteng Otahiya",
        "Kementerian Pendidikan Dasar dan Menengah RI",
        "https://repositori.kemendikdasmen.go.id/8260/1/HASIL%20PEMUGARAN.pdf#page=210",
        accessedOn,
      ],
    ],
    description:
      "Otanaha, Otahia, dan Ulupahu membentuk kelompok benteng di perbukitan sekitar Danau Limboto. Marker memakai lokasi Benteng Otahia.",
    history:
      "Dokumentasi pemugaran mencatat jalur setapak yang menghubungkan Otahia dan Otanaha. Tahun pendirian dan pembuat benteng masih belum dapat dipastikan.",
    philosophy:
      "Posisi ketiga benteng menunjukkan bagaimana medan berbukit dan pandangan ke arah danau dimanfaatkan dalam pertahanan.",
    photo: [
      "Benteng_Otanaha.jpg",
      "Benteng Otanaha, salah satu bagian kompleks",
      "Hendrik Saleh",
    ],
  }),
  culture({
    slug: "kompleks-waruga-sawangan",
    name: "Kompleks Waruga Sawangan",
    category: "archaeology",
    province: "Sulawesi Utara",
    city: "Kabupaten Minahasa Utara",
    coordinates: [1.391867, 124.965167],
    source: [
      "Ragam Wadah Kubur di Indonesia · Kompleks Waruga Sawangan",
      "Kementerian Pendidikan Dasar dan Menengah RI",
      "https://repositori.kemendikdasmen.go.id/24365/1/Ragam%20wadah%20kubur%20di%20indonesia.pdf#page=64",
      accessedOn,
    ],
    references: [registry("KB001679", "Kompleks Waruga Sawangan")],
    description:
      "Situs di Desa Sawangan ini menyimpan waruga, wadah kubur batu yang terdiri dari badan dan penutup menyerupai atap.",
    history:
      "Sebagian waruga dihimpun dari kawasan sekitar Sawangan. Bentuk dan ukiran penutupnya memberi bahan kajian mengenai tradisi pemakaman masyarakat Minahasa.",
    philosophy:
      "Waruga memperlihatkan keterampilan mengolah batu dan cara masyarakat menghormati orang yang telah meninggal.",
    photo: ["Waruga.jpg", "Deretan waruga di Sawangan", "Tumanisme"],
  }),
  culture({
    slug: "pulau-mansinam",
    name: "Lanskap Sejarah Pulau Mansinam",
    category: "cultural-landscape",
    province: "Papua Barat",
    city: "Kabupaten Manokwari",
    coordinates: [-0.901826, 134.101677],
    point: "Pulau Mansinam · titik representatif pulau",
    source: [
      "Pulau Mansinam · koordinat utama",
      "Badan Informasi Geospasial",
      "https://sinar.big.go.id/Pencarian/Detail/117280",
      accessedOn,
    ],
    references: [
      [
        "Pulau Mansinam dan Museum Pekabaran Injil",
        "Dinas Pariwisata Kabupaten Manokwari",
        "https://pariwisata.manokwarikab.go.id/2021/08/pulau-mansinam-dan-pulau-lemon.html",
        accessedOn,
      ],
    ],
    description:
      "Pulau Mansinam di Teluk Doreh memiliki penanda sejarah dan Museum Pekabaran Injil. Marker menunjukkan lokasi pulau.",
    history:
      "Mansinam menjadi salah satu tempat awal kegiatan pekabaran Injil di Papua. Jejak peristiwa itu diperkenalkan melalui tugu, museum, dan situs di pulau.",
    philosophy:
      "Museum dan penanda sejarah membantu masyarakat merawat ingatan tentang perubahan sosial dan keagamaan di sekitar Manokwari.",
    photo: [
      "Museum_Pekabaran_Injil_Mansinam.jpg",
      "Museum Pekabaran Injil di Pulau Mansinam",
      "Athayahisyam",
    ],
  }),
  culture({
    slug: "lanskap-sejarah-pulau-doom",
    name: "Lanskap Sejarah Pulau Doom",
    category: "cultural-landscape",
    province: "Papua Barat Daya",
    city: "Kota Sorong",
    coordinates: [-0.890072, 131.230264],
    point: "Pulau Doom · titik representatif pulau",
    source: [
      "Bangunan Pertahanan Jepang di Pulau Doom",
      "Balai Arkeologi Jayapura",
      "https://download.garuda.kemdikbud.go.id/article.php?article=953882&title=BANGUNAN+PERTAHANAN+LOUVRAK+JEPANG+DI+PULAU+DOOM&val=14692#page=2",
      accessedOn,
    ],
    description:
      "Pulau di sebelah barat Sorong ini menyimpan jejak tata permukiman dan bangunan pertahanan abad ke-20.",
    history:
      "Letaknya dekat jalur pelayaran menjadikan Doom penting pada masa kolonial. Penelitian arkeologi mencatat tinggalan bangunan dari masa Belanda dan pendudukan Jepang.",
    philosophy:
      "Permukiman dan tinggalan pertahanan membantu pembaca memahami perubahan peran pulau dalam sejarah Sorong.",
    photo: [
      "Doom_Island_1955.jpg",
      "Foto udara Pulau Doom pada 1955",
      "Kantoor voor Voorlichting en Radio Omroep Nieuw-Guinea · Nationaal Archief",
      "zero",
    ],
  }),
  culture({
    slug: "museum-kesultanan-bulungan",
    name: "Museum Kesultanan Bulungan",
    category: "architecture",
    province: "Kalimantan Utara",
    city: "Kabupaten Bulungan",
    coordinates: [2.83205, 117.357242],
    source: [
      "Lokasi Museum Kesultanan Bulungan",
      "Wikimedia Commons / OpenStreetMap",
      "https://commons.wikimedia.org/wiki/Category:Museum_Kesultanan_Bulungan",
      accessedOn,
    ],
    references: [
      [
        "Museum Kesultanan Bulungan",
        "Pemerintah Kabupaten Bulungan",
        "https://dkop.bulungan.go.id/tic/tempat/museum-kesultanan-bulungan",
        accessedOn,
      ],
    ],
    description:
      "Museum di Tanjung Palas memperkenalkan Kesultanan Bulungan melalui perabot, foto, dan benda peninggalan.",
    history:
      "Koleksinya mencakup benda yang selamat dari kebakaran pada 1964 serta bahan dokumentasi generasi berikutnya. Benda-benda itu membantu merekam sejarah kesultanan.",
    philosophy:
      "Perawatan benda rumah tangga dan dokumen memberi cara untuk mempelajari kehidupan kesultanan melalui bukti yang masih tersedia.",
    photo: [
      "Museum_Kesultanan_Bulungan.JPG",
      "Museum Kesultanan Bulungan di Tanjung Palas",
      "KlayHeraldicam",
      "by",
    ],
  }),
  culture({
    slug: "mercusuar-pulau-lengkuas",
    name: "Mercusuar Pulau Lengkuas",
    category: "architecture",
    province: "Kepulauan Bangka Belitung",
    city: "Kabupaten Belitung",
    coordinates: [-2.53728, 107.62091],
    source: [
      "Posisi bangunan Mercusuar Pulau Lengkuas",
      "OpenStreetMap",
      "https://www.openstreetmap.org/way/1352492133",
      accessedOn,
    ],
    references: [
      [
        "Profil Provinsi Kepulauan Bangka Belitung 2020",
        "Pemerintah Provinsi Kepulauan Bangka Belitung",
        "https://rsj.babelprov.go.id/sites/default/files/dokumen/bank_data/Profil_Provinsi_Kepulauan_Bangka_Belitung_tahun_2020_3.pdf#page=102",
        accessedOn,
      ],
    ],
    description:
      "Menara suar di Pulau Lengkuas menjadi penanda pelayaran di lepas pantai utara Belitung.",
    history:
      "Mercusuar dibangun pada 1882 pada masa Hindia Belanda. Keberadaannya berkaitan dengan kebutuhan navigasi di perairan sekitar Belitung.",
    philosophy:
      "Bangunan ini membantu menjelaskan bagaimana pengetahuan navigasi dan prasarana pelayaran membentuk hubungan masyarakat dengan laut.",
    photo: [
      "Mercusuar_Pulau_Lengkuas.jpg",
      "Mercusuar Pulau Lengkuas",
      "Raflinoer32",
    ],
  }),
  culture({
    slug: "keraton-kadriah",
    name: "Keraton Kadriah Pontianak",
    category: "architecture",
    province: "Kalimantan Barat",
    city: "Kota Pontianak",
    coordinates: [-0.026472, 109.350025],
    source: [
      "Peta lokasi Istana Kadariah",
      "Wikimedia Commons / OpenStreetMap",
      "https://commons.wikimedia.org/wiki/Category:Istana_Kadariah",
      accessedOn,
    ],
    references: [
      [
        "Pendataan peninggalan sejarah Keraton Kadriah Pontianak",
        "Kementerian Pendidikan Dasar dan Menengah RI",
        "https://repositori.kemendikdasmen.go.id/29649/2/PENDATAAN%20PENINGGALAN%20SEJARAH%20KERATON%20KADRIAH%20PONTIANAK.pdf#page=37",
        accessedOn,
      ],
    ],
    description:
      "Keraton kayu di dekat Sungai Kapuas Kecil ini memiliki pendopo, balai, dan sejumlah ruang utama.",
    history:
      "Keraton menjadi bagian dari perkembangan Kesultanan Pontianak dan pusat permukiman di sekitarnya. Inventaris bangunan mencatat penggunaan kayu belian dan atap sirap.",
    philosophy:
      "Bahan dan tata ruangnya memperlihatkan keterampilan bangunan kayu serta kebutuhan pemerintahan dan upacara kesultanan.",
    photo: [
      "Istana_Kadriyah_Pontianak.jpg",
      "Istana Kadriyah Pontianak",
      "Zhilal Darma",
    ],
  }),
  culture({
    slug: "busana-adat-mandar",
    name: "Busana Adat Mandar",
    category: "living-practice",
    province: "Sulawesi Barat",
    city: "Kabupaten Majene",
    coordinates: [-3.548131, 118.959453],
    point: "Majene · titik representatif wilayah Mandar",
    source: [
      "Gazeter Republik Indonesia · Kantor Bupati Majene",
      "Badan Informasi Geospasial",
      "https://sinar.big.go.id/assets/document/gazeter/gazeter_1674633462.pdf#page=373",
      accessedOn,
    ],
    references: [
      [
        "Busana tradisional Mandar dalam katalog pameran",
        "Kementerian Pendidikan Dasar dan Menengah RI",
        "https://repositori.kemendikdasmen.go.id/27452/2/Pameran%20Bersama%20Busana%20Tradisional%20Se%20Sulawesi%20Maluku%20dan%20Irian%20Jaya.pdf#page=40",
        accessedOn,
      ],
      [
        "Pakaian adat Sulawesi Barat",
        "Kementerian Sekretariat Negara RI",
        "https://www.setneg.go.id/baca/index/kenakan_pakaian_adat_sulawesi_barat_wapres_hadiri_sidang_tahunan_mpr_dan_sidang_bersama",
        accessedOn,
      ],
    ],
    description:
      "Busana adat Mandar mencakup ragam pakaian upacara yang memadukan kain, sarung tenun, penutup kepala, dan perhiasan menurut pemakai serta acaranya.",
    history:
      "Katalog pameran busana mencatat penggunaan perhiasan telinga dan kain pada pakaian perempuan Mandar. Busana laki-laki juga dikenal melalui paduan jas, sarung tenun, dan songkok tabone.",
    philosophy:
      "Perbedaan bentuk pakaian memperlihatkan peran keterampilan menenun dan berhias dalam kehidupan sosial dan upacara.",
    photo: [
      "Perempuan_Mandar.jpg",
      "Contoh busana adat perempuan Mandar",
      "Muhammad Ridwal",
    ],
  }),
  culture({
    slug: "honai-lembah-baliem",
    name: "Honai Lembah Baliem",
    category: "architecture",
    province: "Papua Pegunungan",
    city: "Kabupaten Jayawijaya",
    coordinates: [-3.9632, 138.9299],
    point: "Kampung Jiwika · titik representatif Lembah Baliem",
    source: [
      "Titik referensi Kampung Jiwika · SD YPPK Yiwika",
      "Kementerian Pendidikan Dasar dan Menengah RI",
      "https://referensi.data.kemendikdasmen.go.id/pendidikan/npsn/60301550",
      accessedOn,
    ],
    references: [
      [
        "Arsitektur tradisional daerah Irian Jaya · Honai",
        "Kementerian Pendidikan Dasar dan Menengah RI",
        "https://repositori.kemendikdasmen.go.id/14510/1/Arsitektur%20tradisional%20daerah%20irian%20jaya.pdf#page=78",
        accessedOn,
      ],
    ],
    description:
      "Honai di Lembah Baliem dikenal lewat dinding kayu yang bundar dan atap rumput berbentuk kerucut. Penanda mengarah ke kawasan Jiwika sebagai titik orientasi lembah.",
    history:
      "Dalam permukiman Dani di sekitar Wamena, honai merupakan bagian dari kelompok bangunan dengan fungsi berbeda untuk kehidupan sehari-hari.",
    philosophy:
      "Bentuk bangunan yang rapat membantu mempertahankan kehangatan di dataran tinggi. Kelompok bangunan mencerminkan penggunaan ruang bersama dalam lingkungan keluarga.",
    photo: [
      "Papua_Village_on_hill.jpg",
      "Permukiman dengan honai di kawasan Wamena",
      "Irfantraveller",
    ],
  }),
  culture({
    slug: "seni-ukir-kamoro",
    name: "Seni Ukir Kamoro",
    category: "craft",
    province: "Papua Tengah",
    city: "Kabupaten Mimika",
    coordinates: [-4.547051, 136.888165],
    point: "Timika · titik representatif Kabupaten Mimika",
    source: [
      "InaCORS · Stasiun CTIM di Timika",
      "Badan Informasi Geospasial",
      "https://big.go.id/assets/download/InaCORS/InaCORS%20BIG%202018_compressed.pdf#page=107",
      accessedOn,
    ],
    references: [
      [
        "Naskah Akademik RTRW Papua Tengah · Seni ukir Kamoro",
        "Pemerintah Provinsi Papua Tengah",
        "https://jdih.papuatengahprov.go.id/wp-content/uploads/2025/08/Naskah-Akademik-Raperda-RTRW-Provinsi-Papua-Tengah.pdf#page=108",
        accessedOn,
      ],
    ],
    description:
      "Pengukir Kamoro menghasilkan berbagai bentuk dari kayu, termasuk tiang leluhur yang disebut mbitoro. Titik Timika dipakai sebagai orientasi wilayah Mimika.",
    history:
      "Sebagian ukiran, seperti mbitoro, berkaitan dengan upacara penghormatan bagi orang yang telah meninggal. Bentuk lain memiliki fungsi dan konteks penggunaan tersendiri.",
    philosophy:
      "Ukiran menghubungkan keterampilan membentuk kayu dengan perawatan ingatan keluarga dan hubungan antargenerasi.",
    photo: [
      "Ambassador_and_Mrs._Marciel_host_Kamoro_Art_Exhibit_to_support_Papuan_art_and_culture_(6285144357).jpg",
      "Dokumentasi pameran seni ukir Kamoro",
      "U.S. Embassy Jakarta",
      "mark",
    ],
  }),
  culture({
    slug: "seni-ukir-asmat",
    name: "Seni Ukir Asmat",
    category: "craft",
    province: "Papua Selatan",
    city: "Kabupaten Asmat",
    coordinates: [-5.532215, 138.141857],
    point: "Bis Agats · titik representatif Kabupaten Asmat",
    source: [
      "Kecamatan Agats Dalam Angka · Titik koordinat kampung",
      "Badan Pusat Statistik Kabupaten Asmat",
      "https://web-api.bps.go.id/download.php?f=zjayvg0TvahLn6SlpwbK1E1mQTk3aW9MN2VTaWJxcWptOFpiQzNNZEhPS3l6My92Vm82U0NlZnJ3MFpjQnhrSlJmd05mVERadFF3VzN6VzRIQjVjSk5qVTE2cmVQQ2lCQldsc1cyWTl2RXpjcjUyS0VNTVovei9rM0xSZEJsQVFQYnYxcS9xWlZBN1BCS0VvdXBqTE11T2hGTzBYMDY3MUlnOVRjZWEwM01kWitva09GM21jTzAwUHR6YzZEdVFkL2tpbFlxSVpCbVRMdCszR3FVZG14VlFxNkczVVF5REFXMHFjZWQreG5GOCt0eEpTTm9scDIzUWVjdG1YdDNpZmFicEc1WVNCNFhkMld3d1A%3D#page=17",
      accessedOn,
    ],
    references: [
      [
        "Museum Kebudayaan dan Kemajuan Asmat",
        "Kementerian Kebudayaan RI",
        "https://museum.kemenbud.go.id/museum/profile/museum%2Bkebudayaan%2Bdan%2Bkemajuan%2Basmat",
        accessedOn,
      ],
    ],
    description:
      "Seni ukir Asmat mencakup figur kayu dan benda lain yang dibuat dengan fungsi berbeda. Marker menggunakan Bis Agats sebagai titik orientasi wilayah.",
    history:
      "Keterampilan ukir diwariskan dalam masyarakat Asmat. Museum Kebudayaan dan Kemajuan Asmat di Agats, berdiri sejak 1973, ikut memperkenalkan karya dan konteks budayanya.",
    philosophy:
      "Sebagian figur dibuat untuk mengenang leluhur. Penafsiran bentuk dan makna mengikuti konteks pembuat serta komunitasnya.",
    photo: [
      "Perisai_Asmat_20261011_135407_650.jpg",
      "Perisai Asmat dalam koleksi Museum Nasional",
      "Hzu Hzu",
    ],
  }),
];
