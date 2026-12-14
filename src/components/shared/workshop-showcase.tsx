"use client";

import { useState, useRef, type ReactNode } from "react";
import { DiscoveryIcon, DiscoveryLink, DiscoveryPhoto } from "./discovery-ui";

const categories = [
  "Semua",
  "Seni Musik",
  "Batik & Tenun",
  "Kerajinan",
  "Desa Budaya",
] as const;
const workshops = [
  {
    title: "Lokakarya Angklung & Bambu",
    category: "Seni Musik",
    region: "Bandung, Jawa Barat",
    photo: "/images/discovery/angklung.webp",
    description:
      "Belajar memainkan angklung dan mengenal struktur nada bambu langsung bersama komunitas lokal.",
    duration: "2 Jam",
    price: "Rp150.000",
  },
  {
    title: "Praktik Canting & Warna Alam",
    category: "Batik & Tenun",
    region: "Cirebon, Jawa Barat",
    photo: "/images/discovery/batik.webp",
    description:
      "Membatik pola klasik dengan malam panas dan racikan pewarna alami dari tumbuhan Nusantara.",
    duration: "3 Jam",
    price: "Rp220.000",
  },
  {
    title: "Seni Ukir Kayu & Anyaman",
    category: "Kerajinan",
    region: "Jepara, Jawa Tengah",
    photo: null,
    description:
      "Mengenal teknik pahat ornamen klasik dan anyaman bambu bersama pengrajin sanggar setempat.",
    duration: "3 Jam",
    price: "Rp200.000",
  },
  {
    title: "Tradisi & Tari Kampung Adat",
    category: "Desa Budaya",
    region: "Tasikmalaya, Jawa Barat",
    photo: "/images/discovery/kampung.webp",
    description:
      "Mengenal kehidupan dan tradisi kampung adat melalui kegiatan bersama warga.",
    duration: "2 Jam",
    price: "Rp175.000",
  },
] as const;

export function WorkshopShowcase({
  user = false,
  heading,
}: Readonly<{ user?: boolean; heading?: ReactNode }>) {
  const track = useRef<HTMLDivElement>(null);
  const [category, setCategory] =
    useState<(typeof categories)[number]>("Semua");
  const [index, setIndex] = useState(0);
  const visible = workshops.filter(
    (item) => category === "Semua" || item.category === category,
  );
  const items = user
    ? visible.filter(({ title }) => title !== "Seni Ukir Kayu & Anyaman")
    : visible;
  function move(step: number) {
    const next = (index + step + items.length) % items.length;
    const carousel = track.current;
    const card = carousel?.children[next];
    if (carousel && card instanceof HTMLElement) {
      carousel.scrollTo({ left: card.offsetLeft, behavior: "instant" });
      setIndex(next);
    }
  }
  return (
    <>
      {!user && (
        <div className="stitch-workshop-heading">
          {heading}
          <fieldset className="stitch-workshop-filters">
            <legend className="sr-only">Kategori workshop</legend>
            {categories.map((name) => (
              <button
                type="button"
                className="ui-focus"
                aria-pressed={category === name}
                key={name}
                onClick={() => {
                  setCategory(name);
                  setIndex(0);
                }}
              >
                {name}
              </button>
            ))}
          </fieldset>
        </div>
      )}
      <div
        key={category}
        ref={track}
        id={user ? undefined : "daftar-workshop"}
        className="ui-focus stitch-workshop-track"
        tabIndex={0}
        role="region"
        aria-label="Daftar pratinjau workshop"
        onScroll={
          user
            ? undefined
            : ({ currentTarget }) => {
                const secondCard = currentTarget.children[1];
                if (
                  secondCard instanceof HTMLElement &&
                  secondCard.offsetLeft > 0
                ) {
                  setIndex(
                    Math.min(
                      items.length - 1,
                      Math.round(
                        currentTarget.scrollLeft / secondCard.offsetLeft,
                      ),
                    ),
                  );
                }
              }
        }
      >
        {items.map(
          ({
            title,
            region,
            category: label,
            photo,
            description,
            duration,
            price,
          }) => (
            <article key={title} className="stitch-workshop-card">
              <div className="stitch-card-photo">
                {photo && (
                  <DiscoveryPhoto
                    src={photo}
                    alt=""
                    sizes={
                      user
                        ? "(min-width: 1024px) 340px, 85vw"
                        : "(min-width: 1024px) 22vw, 88vw"
                    }
                  />
                )}
                <span className="stitch-workshop-tag">{label}</span>
                {!user && (
                  <span className="stitch-workshop-caption">
                    Ilustrasi sesi · {region.split(",")[0]}
                  </span>
                )}
              </div>
              <div className="stitch-workshop-copy">
                <p className="stitch-eyebrow">
                  {user ? duration + " · " + region.split(",")[0] : region}
                </p>
                <h3>{title}</h3>
                {user ? (
                  <p className="stitch-intro">Ilustrasi · {price}</p>
                ) : (
                  <>
                    <p className="stitch-intro">{description}</p>
                    <dl>
                      <div>
                        <dt>Ilustrasi Biaya</dt>
                        <dd>{price}</dd>
                      </div>
                      <div>
                        <dt>Durasi Sesi</dt>
                        <dd>{duration}</dd>
                      </div>
                    </dl>
                    <details>
                      <summary className="ui-focus stitch-button stitch-button-light">
                        Jelajahi<span className="sr-only"> {title}</span>
                        <DiscoveryIcon name="arrow_forward" />
                      </summary>
                      <p className="stitch-intro">Contoh pengalaman.</p>
                    </details>
                  </>
                )}
              </div>
            </article>
          ),
        )}
      </div>
      {!user && (
        <div className="stitch-workshop-actions">
          <div className="stitch-workshop-controls">
            <button
              type="button"
              className="ui-focus"
              onClick={() => move(-1)}
              disabled={items.length < 2}
              aria-label="Workshop sebelumnya"
            >
              <DiscoveryIcon name="chevron_left" />
            </button>
            <output>
              {index + 1} dari {items.length}
            </output>
            <button
              type="button"
              className="ui-focus"
              onClick={() => move(1)}
              disabled={items.length < 2}
              aria-label="Workshop berikutnya"
            >
              <DiscoveryIcon name="chevron_right" />
            </button>
          </div>
          <DiscoveryLink href="#daftar-workshop" variant="outline">
            Jelajahi Workshop
          </DiscoveryLink>
        </div>
      )}
    </>
  );
}
