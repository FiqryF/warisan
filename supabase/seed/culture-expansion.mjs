const accessedOn = "2026-12-26";

const source = (title, publisher, url) => [title, publisher, url, accessedOn];
const whc = (title, id) =>
  source(
    title,
    "UNESCO World Heritage Centre",
    `https://whc.unesco.org/en/tentativelists/${id}/`,
  );
const photo = (file, slug, title, creator, shareAlike = true) => ({
  path: `/images/discovery/${slug}.webp`,
  title,
  creator,
  license: shareAlike ? "CC BY-SA 4.0" : "CC BY 2.0",
  licenseUrl: shareAlike
    ? "https://creativecommons.org/licenses/by-sa/4.0/"
    : "https://creativecommons.org/licenses/by/2.0/",
  url: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
});
const muarajambi = photo(
  "Candi_Muaro_Jambi.jpg",
  "muarajambi",
  "Bangunan bata di kawasan percandian Muarajambi",
  "Rd ramadrian",
);
const pokekea = photo(
  "Kalamba's_at_Pokekea.jpg",
  "pokekea",
  "Kalamba di situs megalitik Pokekea",
  "Sander.van.hulsenbeek",
);
const banda = photo(
  "Fort_Belgica_(48250814991).jpg",
  "banda",
  "Benteng Belgica di Banda Neira",
  "David Stanley",
  false,
);

export const expansionRecords = [
  {
    slug: "kompleks-percandian-muarajambi",
    name: "Kompleks Percandian Muarajambi",
    category: "archaeology",
    description:
      "Di tepi Sungai Batanghari, kawasan Muarajambi menyimpan candi bata, gundukan arkeologis yang disebut menapo, dan sisa kanal. Candi Gumpung menjadi titik representatif untuk mengenal kompleks yang tersebar di beberapa desa di Kabupaten Muaro Jambi.",
    history:
      "Permukiman dan struktur keagamaan kuno di kawasan ini berkaitan dengan jaringan pengetahuan Buddha pada masa Melayu Kuno dan Sriwijaya. Pada 2013 Indonesia menetapkan Muarajambi sebagai kawasan cagar budaya nasional. Pemerintah Indonesia mengajukan kawasan ini ke Daftar Tentatif Warisan Dunia pada 2025.",
    philosophy:
      "Candi, kanal, dan sisa permukiman memberi gambaran hubungan antara pembelajaran, kehidupan masyarakat, dan lingkungan sungai.",
    heritage: null,
    locations: [
      {
        name: "Candi Gumpung · titik representatif Muarajambi",
        kind: "representative",
        province: "Jambi",
        city: "Kabupaten Muaro Jambi",
        latitude: -1.477192,
        longitude: 103.667048,
        precision: "approximate",
        evidence: 1,
      },
    ],
    sources: [
      whc("Muarajambi Temple Compound — Daftar Tentatif", 6827),
      source(
        "Registrasi Nasional Cagar Budaya — Candi Gumpung",
        "Kementerian Kebudayaan RI",
        "https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB000220",
      ),
      source(muarajambi.title, "Wikimedia Commons", muarajambi.url),
    ],
    media: muarajambi,
  },
  {
    slug: "megalitik-lore-lindu",
    name: "Warisan Megalitik Lore Lindu",
    category: "archaeology",
    description:
      "Dataran tinggi Lore Lindu menyimpan arca, wadah batu yang dikenal sebagai kalamba, dan benda megalitik lain. Pokekea di Kabupaten Poso adalah salah satu situs yang mewakili kawasan di Sulawesi Tengah ini.",
    history:
      "Arca batu dan kalamba tersebar di sejumlah lembah di Poso dan Sigi. Dokumen pengajuan Indonesia pada 2025 mengelompokkan beberapa situs ke dalam satu usulan di Daftar Tentatif Warisan Dunia.",
    philosophy:
      "Peninggalan ini membantu pembaca memahami cara masyarakat masa lalu mengolah batu dan menata ruang hidup. Fungsi setiap benda perlu dibaca menurut konteks arkeologisnya.",
    heritage: null,
    locations: [
      {
        name: "Situs Pokekea · titik representatif Lore Lindu",
        kind: "representative",
        province: "Sulawesi Tengah",
        city: "Kabupaten Poso",
        latitude: -(1 + 41 / 60 + 28.436 / 3600),
        longitude: 120 + 12 / 60 + 46.942 / 3600,
        precision: "approximate",
        evidence: 0,
      },
    ],
    sources: [
      whc(
        "Megalithic Cultural Heritage of Lore Lindu Area — Daftar Tentatif dan koordinat Pokekea",
        6826,
      ),
      source(pokekea.title, "Wikimedia Commons", pokekea.url),
    ],
    media: pokekea,
  },
  {
    slug: "lanskap-kepulauan-banda",
    name: "Lanskap Sejarah Kepulauan Banda",
    category: "cultural-landscape",
    description:
      "Kebun pala, permukiman, pelabuhan, dan benteng di Kepulauan Banda merekam hubungan masyarakat pulau dengan perdagangan rempah. Penanda memakai titik pandang foto Benteng Belgica di Banda Neira sebagai orientasi kawasan.",
    history:
      "Perdagangan pala dan bunga pala menghubungkan Banda dengan jaringan niaga antarpulau dan dunia. Perebutan kendali atas rempah pada masa kolonial meninggalkan benteng serta jejak monopoli dan kekerasan. Indonesia mengajukan lanskap sejarah dan bahari Banda ke Daftar Tentatif Warisan Dunia pada 2015.",
    philosophy:
      "Lanskap Banda membantu menjelaskan bagaimana lingkungan bahari, pengetahuan budidaya pala, dan sejarah perdagangan membentuk kehidupan masyarakat setempat.",
    heritage: null,
    locations: [
      {
        name: "Titik pandang Benteng Belgica · representatif Kepulauan Banda",
        kind: "representative",
        province: "Maluku",
        city: "Kabupaten Maluku Tengah",
        latitude: -4.525906,
        longitude: 129.898545,
        precision: "approximate",
        evidence: 1,
      },
    ],
    sources: [
      whc(
        "The Historic and Marine Landscape of the Banda Islands — Daftar Tentatif",
        6065,
      ),
      source(
        "Benteng Belgica — foto dan koordinat titik pengambilan gambar",
        "Wikimedia Commons · David Stanley",
        banda.url,
      ),
    ],
    media: banda,
  },
];
