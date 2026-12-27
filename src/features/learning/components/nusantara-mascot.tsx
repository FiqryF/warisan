import { cn } from "@/lib/utils/cn";

export type MascotId = "sunda" | "jawa" | "minang" | "bali";
export type MascotMood = "happy" | "cheer" | "thinking" | "celebrate";

export interface MascotMeta {
  readonly id: MascotId;
  readonly name: string;
  readonly species: string;
  readonly greeting: string;
  readonly cheerText: string;
  readonly accentBg: string;
  readonly accentRing: string;
}

export const NUSANTARA_MASCOTS: Record<MascotId, MascotMeta> = {
  sunda: {
    id: "sunda",
    name: "Kina",
    species: "Surili Sunda",
    greeting: "Wilujeng sumping! Ayo latihan Basa Sunda bareng Kina!",
    cheerText: "Alus pisan! Progresmu makin mantap!",
    accentBg: "bg-[#eaf5ee]",
    accentRing: "border-[#2e7d52]/30",
  },
  jawa: {
    id: "jawa",
    name: "Nara",
    species: "Rusa Bawean",
    greeting: "Sugeng rawuh! Yuk tambah XP Basa Jawa bareng Nara!",
    cheerText: "Apik tenan! Lanjut ke pelajaran berikutnya!",
    accentBg: "bg-[#fef3dc]",
    accentRing: "border-[#d98a1e]/35",
  },
  minang: {
    id: "minang",
    name: "Sari",
    species: "Harimau Sumatera",
    greeting: "Salamaik datang! Semangat belajar Baso Minang bareng Sari!",
    cheerText: "Rancak bana! Kamu hebat sekali!",
    accentBg: "bg-[#fdebe4]",
    accentRing: "border-[#c95b3b]/35",
  },
  bali: {
    id: "bali",
    name: "Raka",
    species: "Jalak Bali",
    greeting: "Om Swastyastu! Yuk kenali Basa Bali bareng Raka!",
    cheerText: "Becik pisan! Terus jaga streak belajarmu!",
    accentBg: "bg-[#e7f3f7]",
    accentRing: "border-[#246a82]/35",
  },
};

export function resolveMascotId(slug?: string | null): MascotId {
  const normalized = (slug ?? "").toLowerCase();
  if (normalized.includes("sunda")) return "sunda";
  if (normalized.includes("jawa")) return "jawa";
  if (normalized.includes("minang")) return "minang";
  return "bali";
}

function MascotSvg({
  id,
  mood,
  className,
}: Readonly<{
  id: MascotId;
  mood: MascotMood;
  className?: string;
}>) {
  const mouthPath =
    mood === "thinking"
      ? "M44 66 Q50 64 56 66"
      : mood === "celebrate" || mood === "cheer"
        ? "M41 62 Q50 74 59 62 Z"
        : "M42 63 Q50 71 58 63";

  if (id === "sunda") {
    // Kina — Cheerful Sundanese Surili buddy with bamboo leaf
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cn("shrink-0", className)}
      >
        <circle cx="50" cy="52" r="44" fill="#eaf5ee" />
        {/* Bamboo leaf sprout on top */}
        <path
          d="M50 18 C54 6, 68 8, 62 20 C58 22, 52 21, 50 18 Z"
          fill="#2e7d52"
        />
        <path
          d="M50 19 C45 9, 34 12, 41 21 C44 22, 48 21, 50 19 Z"
          fill="#46a06e"
        />
        {/* Ears */}
        <circle cx="21" cy="52" r="10" fill="#5c4636" />
        <circle cx="21" cy="52" r="5" fill="#f3d4b8" />
        <circle cx="79" cy="52" r="10" fill="#5c4636" />
        <circle cx="79" cy="52" r="5" fill="#f3d4b8" />
        {/* Head */}
        <ellipse cx="50" cy="54" rx="30" ry="28" fill="#6b5240" />
        {/* Warm cream face mask */}
        <ellipse cx="50" cy="58" rx="22" ry="19" fill="#f7e3ce" />
        {/* Hair tuft */}
        <path
          d="M36 30 Q50 20 64 30 Q55 34 50 32 Q45 34 36 30 Z"
          fill="#4e3a2c"
        />
        {/* Eyes */}
        <circle cx="40" cy="52" r="4.5" fill="#1c1b18" />
        <circle cx="60" cy="52" r="4.5" fill="#1c1b18" />
        <circle cx="41.5" cy="50.5" r="1.6" fill="#ffffff" />
        <circle cx="61.5" cy="50.5" r="1.6" fill="#ffffff" />
        {/* Rosy cheeks */}
        <ellipse
          cx="33"
          cy="60"
          rx="4.5"
          ry="2.6"
          fill="#e8947d"
          opacity="0.65"
        />
        <ellipse
          cx="67"
          cy="60"
          rx="4.5"
          ry="2.6"
          fill="#e8947d"
          opacity="0.65"
        />
        {/* Nose & Smile */}
        <ellipse cx="50" cy="57" rx="3" ry="2" fill="#4e3a2c" />
        <path
          d={mouthPath}
          fill={mood === "cheer" || mood === "celebrate" ? "#c95b3b" : "none"}
          stroke="#4e3a2c"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Forest green neck scarf */}
        <path d="M30 78 Q50 86 70 78 L66 88 Q50 93 34 88 Z" fill="#1a3a2e" />
      </svg>
    );
  }

  if (id === "jawa") {
    // Nara — Friendly Bawean Deer with warm batik collar
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cn("shrink-0", className)}
      >
        <circle cx="50" cy="52" r="44" fill="#fef3dc" />
        {/* Cute little antlers */}
        <path
          d="M36 27 L31 13 M33 20 L25 18"
          stroke="#8a5a32"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M64 27 L69 13 M67 20 L75 18"
          stroke="#8a5a32"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Ears */}
        <ellipse
          cx="22"
          cy="44"
          rx="10"
          ry="6"
          transform="rotate(-24 22 44)"
          fill="#c97b42"
        />
        <ellipse
          cx="78"
          cy="44"
          rx="10"
          ry="6"
          transform="rotate(24 78 44)"
          fill="#c97b42"
        />
        {/* Head */}
        <ellipse cx="50" cy="55" rx="28" ry="26" fill="#d98c50" />
        {/* Forehead fawn spots */}
        <circle cx="43" cy="37" r="2.2" fill="#fff4e2" />
        <circle cx="57" cy="37" r="2.2" fill="#fff4e2" />
        <circle cx="50" cy="34" r="1.8" fill="#fff4e2" />
        {/* Snout */}
        <ellipse cx="50" cy="64" rx="16" ry="12" fill="#fff2de" />
        {/* Eyes */}
        <circle cx="38" cy="51" r="4.5" fill="#1c1b18" />
        <circle cx="62" cy="51" r="4.5" fill="#1c1b18" />
        <circle cx="39.5" cy="49.5" r="1.6" fill="#ffffff" />
        <circle cx="63.5" cy="49.5" r="1.6" fill="#ffffff" />
        {/* Rosy cheeks */}
        <ellipse
          cx="31"
          cy="59"
          rx="4.5"
          ry="2.5"
          fill="#e5886d"
          opacity="0.6"
        />
        <ellipse
          cx="69"
          cy="59"
          rx="4.5"
          ry="2.5"
          fill="#e5886d"
          opacity="0.6"
        />
        {/* Nose & smile */}
        <ellipse cx="50" cy="58" rx="4" ry="2.8" fill="#4e321e" />
        <path
          d={mouthPath}
          fill={mood === "cheer" || mood === "celebrate" ? "#c95b3b" : "none"}
          stroke="#4e321e"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Batik gold/forest collar */}
        <path d="M31 79 Q50 87 69 79 L65 89 Q50 94 35 89 Z" fill="#1a3a2e" />
        <circle cx="50" cy="85" r="3" fill="#f5b841" />
      </svg>
    );
  }

  if (id === "minang") {
    // Sari — Playful Sumatran Tiger cub with Minang songket collar
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cn("shrink-0", className)}
      >
        <circle cx="50" cy="52" r="44" fill="#fdebe4" />
        {/* Ears */}
        <circle cx="25" cy="31" r="9.5" fill="#e58d35" />
        <circle cx="25" cy="31" r="5" fill="#fce4c4" />
        <circle cx="75" cy="31" r="9.5" fill="#e58d35" />
        <circle cx="75" cy="31" r="5" fill="#fce4c4" />
        {/* Head */}
        <ellipse cx="50" cy="54" rx="30" ry="27" fill="#ef9b3f" />
        {/* Friendly tiger stripes */}
        <path
          d="M46 28 L47 36 M50 27 L50 37 M54 28 L53 36"
          stroke="#4a2b14"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M22 50 L29 51 M23 57 L30 56"
          stroke="#4a2b14"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M78 50 L71 51 M77 57 L70 56"
          stroke="#4a2b14"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Cream muzzle */}
        <ellipse cx="50" cy="63" rx="17" ry="13" fill="#fff5e6" />
        {/* Eyes */}
        <circle cx="38" cy="50" r="4.5" fill="#1c1b18" />
        <circle cx="62" cy="50" r="4.5" fill="#1c1b18" />
        <circle cx="39.5" cy="48.5" r="1.6" fill="#ffffff" />
        <circle cx="63.5" cy="48.5" r="1.6" fill="#ffffff" />
        {/* Cheeks */}
        <ellipse
          cx="32"
          cy="59"
          rx="4.2"
          ry="2.4"
          fill="#e27c63"
          opacity="0.65"
        />
        <ellipse
          cx="68"
          cy="59"
          rx="4.2"
          ry="2.4"
          fill="#e27c63"
          opacity="0.65"
        />
        {/* Nose & smile */}
        <path d="M46 57 L54 57 L50 61 Z" fill="#9a3918" />
        <path
          d={mouthPath}
          fill={mood === "cheer" || mood === "celebrate" ? "#c95b3b" : "none"}
          stroke="#4a2b14"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Songket crimson & gold collar */}
        <path d="M30 79 Q50 86 70 79 L66 89 Q50 93 34 89 Z" fill="#9a3918" />
        <path d="M44 85 L50 81 L56 85 L50 89 Z" fill="#f5b841" />
      </svg>
    );
  }

  // Raka — Cheerful Bali Myna (Jalak Bali) with bright cerulean eye-ring & golden crest
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <circle cx="50" cy="52" r="44" fill="#e7f3f7" />
      {/* Graceful crest feathers */}
      <path
        d="M44 26 C40 12, 52 10, 50 24"
        fill="#ffffff"
        stroke="#d5cfc2"
        strokeWidth="1.5"
      />
      <path d="M51 24 C53 10, 66 13, 57 26" fill="#f5b841" />
      {/* White body/head */}
      <ellipse
        cx="50"
        cy="56"
        rx="28"
        ry="27"
        fill="#ffffff"
        stroke="#e4dfd4"
        strokeWidth="1.5"
      />
      {/* Iconic Jalak Bali cerulean eye-mask */}
      <ellipse cx="38" cy="51" rx="8.5" ry="6.5" fill="#2e8bc0" />
      <ellipse cx="62" cy="51" rx="8.5" ry="6.5" fill="#2e8bc0" />
      {/* Eyes */}
      <circle cx="38" cy="51" r="4" fill="#1c1b18" />
      <circle cx="62" cy="51" r="4" fill="#1c1b18" />
      <circle cx="39.3" cy="49.7" r="1.5" fill="#ffffff" />
      <circle cx="63.3" cy="49.7" r="1.5" fill="#ffffff" />
      {/* Cheerful golden beak */}
      <path
        d="M44 57 Q50 53 56 57 L50 67 Z"
        fill="#f5b841"
        stroke="#c98816"
        strokeWidth="1.2"
      />
      {mood === "celebrate" || mood === "cheer" ? (
        <path
          d="M46 61 Q50 66 54 61"
          fill="none"
          stroke="#9a3918"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : null}
      {/* Warm cheeks */}
      <ellipse cx="29" cy="60" rx="4" ry="2.2" fill="#f29b82" opacity="0.6" />
      <ellipse cx="71" cy="60" rx="4" ry="2.2" fill="#f29b82" opacity="0.6" />
      {/* Forest green sash */}
      <path d="M31 80 Q50 87 69 80 L65 89 Q50 93 35 89 Z" fill="#1a3a2e" />
    </svg>
  );
}

const SIZE_CLASSES = {
  sm: "size-12",
  md: "size-16",
  lg: "size-24",
} as const;

export function NusantaraMascot({
  id,
  mood = "happy",
  size = "md",
  showName = false,
  className,
}: Readonly<{
  id: MascotId;
  mood?: MascotMood;
  size?: keyof typeof SIZE_CLASSES;
  showName?: boolean;
  className?: string;
}>) {
  const meta = NUSANTARA_MASCOTS[id];
  return (
    <div className={cn("inline-flex flex-col items-center gap-1", className)}>
      <div
        className={cn(
          "grid place-items-center rounded-full border-2 p-0.5 transition-transform duration-150 ease-out hover:scale-105",
          meta.accentBg,
          meta.accentRing,
        )}
      >
        <MascotSvg id={id} mood={mood} className={SIZE_CLASSES[size]} />
      </div>
      {showName && (
        <span className="font-mono text-[11px] font-semibold text-current opacity-85">
          {meta.name}
        </span>
      )}
    </div>
  );
}

export function MascotCompanionBanner({
  id,
  message,
  mood = "happy",
  dark = false,
  className,
}: Readonly<{
  id: MascotId;
  message?: string;
  mood?: MascotMood;
  dark?: boolean;
  className?: string;
}>) {
  const meta = NUSANTARA_MASCOTS[id];
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3",
        dark
          ? "border-white/20 bg-white/10 text-[#faf8f3]"
          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]",
        className,
      )}
    >
      <NusantaraMascot id={id} mood={mood} size="sm" />
      <div className="min-w-0">
        <p
          className={cn(
            "font-mono text-[11px] font-semibold uppercase tracking-[0.08em]",
            dark ? "text-[#f5d08a]" : "text-[#9a3918]",
          )}
        >
          {meta.name} · {meta.species}
        </p>
        <p className="mt-0.5 text-sm leading-snug font-medium">
          {message ?? meta.greeting}
        </p>
      </div>
    </div>
  );
}
