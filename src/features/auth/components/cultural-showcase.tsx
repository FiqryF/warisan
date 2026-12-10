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
      className="relative isolate flex min-h-[19rem] min-w-0 flex-col justify-end overflow-hidden px-4 pt-20 pb-8 text-white sm:min-h-[22rem] sm:px-6 lg:h-full lg:min-h-0 lg:pt-14 lg:pr-7 lg:pb-6 lg:pl-4 xl:pr-10 xl:pb-8"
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
                <p className="flex items-center gap-1.5 text-sm font-medium text-amber-100">
                  <MapPin aria-hidden="true" size={15} className="shrink-0" />
                  {location}
                </p>
                <p className="text-balance font-display text-[1.5rem] leading-[1.13] font-extrabold tracking-tight lg:text-[clamp(2.25rem,3.8vw,3.5rem)]">
                  {title}
                </p>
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
