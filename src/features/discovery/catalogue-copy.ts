// Public copy only. Fixture metadata and stored text remain available to operators.
export function catalogueSummary(value: string) {
  return value
    .replace(/\s+bersama (mentor|fasilitator) demonstrasi\./gi, " bersama $1.")
    .replace(
      /; seluruh rincian merupakan skenario demonstrasi WARISAN\./gi,
      ".",
    )
    .replace(
      /\s+(?:Seluruh (?:jadwal|rincian|pelaksanaan)[^.]*skenario demonstrasi[^.]*|Disusun sebagai skenario demonstrasi[^.]*|Disiapkan sebagai skenario demonstrasi[^.]*|Diadaptasi pada catatan budaya[^.]*sebagai skenario demonstrasi|Kegiatan ini merupakan skenario demonstrasi[^.]*)\./gi,
      "",
    )
    .trim();
}

export function catalogueRequirements(items: readonly string[]) {
  return items.flatMap((item) => {
    if (
      /^Memahami bahwa .* (?:tidak memberikan akses ke ruang atau upacara adat tertutup)\.$/i.test(
        item,
      )
    ) {
      return [
        "Akses ke ruang dan upacara adat tertutup mengikuti izin komunitas.",
      ];
    }
    return /^Memahami bahwa .*\b(?:demonstrasi|sandbox)\b/i.test(item)
      ? []
      : [item];
  });
}

export function catalogueName(value: string) {
  return value
    .replace(/\s+[—–-]\s+Demo$/i, "")
    .replace(/\b(Sanggar|Komunitas|Lokakarya) Demonstrasi\b/gi, "$1")
    .trim();
}
