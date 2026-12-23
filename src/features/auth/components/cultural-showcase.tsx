import "server-only";

import { MapPin } from "lucide-react";
import Image from "next/image";
import { ShowcaseCarousel } from "./showcase-carousel";

type CulturalShowcaseItem = {
  id: string;
  title: string;
  location: string;
  description: string;
  image: string;
  alt: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
};

const items: readonly CulturalShowcaseItem[] = [
  {
    id: "rancabali",
    title: "Perkebunan Teh Rancabali",
    location: "Kabupaten Bandung, Jawa Barat",
    description: "Barisan tanaman teh mengikuti lereng perbukitan Rancabali.",
    image: "/images/auth/rancabali.webp",
    alt: "Hamparan kebun teh di lereng Rancabali, Jawa Barat",
    author: "Kerildoank",
    source:
      "https://commons.wikimedia.org/wiki/File:Perkebunan_Teh_Rancabali.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  {
    id: "borobudur",
    title: "Pagi di Borobudur",
    location: "Magelang, Jawa Tengah",
    description: "Cahaya pagi menyinari stupa di pelataran candi.",
    image: "/images/auth/borobudur.webp",
    alt: "Siluet stupa Borobudur saat matahari terbit di Jawa Tengah",
    author: "Justine Hong",
    source:
      "https://commons.wikimedia.org/wiki/File:Borobudur_Sunrise_2012-01-05.jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
];

export function CulturalShowcase() {
  return (
    <section
      aria-label="Sorotan budaya"
      aria-roledescription="karusel"
      className="auth-showcase relative isolate flex min-h-[19rem] min-w-0 flex-col justify-end overflow-hidden px-5 pt-20 pb-5 text-white sm:min-h-[22rem] sm:px-8 lg:h-full lg:min-h-0 lg:px-[clamp(2rem,5vw,5rem)] lg:pb-10"
    >
      <ShowcaseCarousel
        slides={items.map(
          (
            {
              id,
              title,
              location,
              description,
              image,
              alt,
              author,
              source,
              license,
              licenseUrl,
            },
            index,
          ) => ({
            id,
            photo: (
              <Image
                fill
                src={image}
                alt={alt}
                sizes="(min-width: 1024px) 55vw, 100vw"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="object-cover"
              />
            ),
            caption: (
              <>
                <p className="auth-photo-location flex items-center gap-1.5 text-sm font-medium">
                  <MapPin aria-hidden="true" size={15} className="shrink-0" />
                  {location}
                </p>
                <p className="auth-photo-title text-balance">{title}</p>
                <p className="hidden max-w-sm text-sm leading-6 text-white/90 lg:block">
                  {description}
                </p>
              </>
            ),
            credit: (
              <>
                <a
                  href={source}
                  className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {author}
                </a>
                {" · "}
                <a
                  href={licenseUrl}
                  className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {license}
                </a>
              </>
            ),
          }),
        )}
      />
    </section>
  );
}
