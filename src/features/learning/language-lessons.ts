export const languageLessons = {
  sunda: {
    label: "Sunda",
    lang: "su",
    syllables: "ha·tur nu·hun",
    example: "Hatur nuhun, Bu.",
    translation: "Terima kasih, Bu.",
    exercises: [
      {
        word: "Hatur nuhun",
        options: ["Selamat pagi", "Terima kasih", "Sampai jumpa"],
        correct: 1,
      },
      {
        word: "Punten",
        options: ["Permisi", "Terima kasih", "Selamat pagi"],
        correct: 0,
      },
    ],
  },
  jawa: {
    label: "Jawa",
    lang: "jv",
    syllables: "ma·tur nu·wun",
    example: "Matur nuwun, Pak.",
    translation: "Terima kasih, Pak.",
    exercises: [
      {
        word: "Matur nuwun",
        options: ["Sampai jumpa", "Selamat pagi", "Terima kasih"],
        correct: 2,
      },
      {
        word: "Sugeng enjing",
        options: ["Selamat pagi", "Permisi", "Terima kasih"],
        correct: 0,
      },
    ],
  },
  minang: {
    label: "Minang",
    lang: "min",
    syllables: "ta·ri·mo ka·sih",
    example: "Iyo, tarimo kasih.",
    translation: "Iya, terima kasih.",
    exercises: [
      {
        word: "Tarimo kasih",
        options: ["Permisi", "Terima kasih", "Apa kabar"],
        correct: 1,
      },
      {
        word: "Baa kaba?",
        options: ["Apa kabar", "Sampai jumpa", "Selamat pagi"],
        correct: 0,
      },
    ],
  },
  bali: {
    label: "Bali",
    lang: "ban",
    syllables: "suk·sma",
    example: "Inggih, suksma.",
    translation: "Iya, terima kasih.",
    exercises: [
      {
        word: "Suksma",
        options: ["Selamat jalan", "Maafkan saya", "Terima kasih"],
        correct: 2,
      },
      {
        word: "Rahajeng semeng",
        options: ["Selamat pagi", "Permisi", "Selamat malam"],
        correct: 0,
      },
    ],
  },
} as const;

export const languages = ["sunda", "jawa", "minang", "bali"] as const;
export type Language = (typeof languages)[number];
