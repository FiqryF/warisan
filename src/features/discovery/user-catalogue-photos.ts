const homePhotos = new Map([
  ["angklung", "angklung"],
  ["batik-indonesia", "batik"],
  ["borobudur", "borobudur"],
  ["generasi-dalang-muda", "wayang"],
  ["harmoni-gamelan-nusantara", "gamelan"],
  ["jejak-canting-nusantara", "canting"],
  ["bermain-angklung-bersama", "udjo"],
  ["pengalaman-membatik-tulis", "batik"],
  ["mengenal-seni-wayang-kulit", "wayang"],
  ["pengenalan-tari-saman", "saman"],
]);
export function userCataloguePhoto(slug: string, fallback = "") {
  const photo = homePhotos.get(slug);
  return photo ? "/images/discovery/home-" + photo + ".webp" : fallback;
}
