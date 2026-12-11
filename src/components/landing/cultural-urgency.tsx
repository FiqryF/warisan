"use client";

import { useState } from "react";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

const topics = [
  {
    label: "Regenerasi",
    title: "Regenerasi Pelaku Budaya",
    description:
      "Banyak maestro dan perajin tradisi kesulitan menemukan murid yang siap belajar secara tekun dari generasi muda.",
    photoLabel: "Sanggar • Regenerasi Lintas Usia",
    photo: "/images/discovery/angklung.webp",
    alt: "Pelaku budaya memainkan instrumen bambu tradisional bersama komunitasnya",
    caption: "Pertunjukan angklung di Saung Angklung Udjo.",
  },
  {
    label: "Akses",
    title: "Akses Belajar Terbatas",
    description:
      "Pengetahuan tradisi dan bahasa daerah sering tersebar tanpa panduan belajar bertahap yang mudah diikuti masyarakat umum.",
    photoLabel: "Batik Tulis • Belajar dari Perajin",
    photo: "/images/discovery/batik.webp",
    alt: "Pelaku budaya mengerjakan batik tulis",
    caption: "Praktik batik tulis di Trusmi, Cirebon.",
  },
  {
    label: "Pengetahuan",
    title: "Pengetahuan Terancam Hilang",
    description:
      "Teknik pembuatan karya, makna di balik tradisi, dan kosakata daerah bisa memudar jika tidak dipraktikkan lagi.",
    photoLabel: "Kampung Naga • Pengetahuan Lokal",
    photo: "/images/discovery/kampung.webp",
    alt: "Permukiman adat Kampung Naga",
    caption: "Permukiman adat Kampung Naga, Tasikmalaya.",
  },
] as const;

export function CulturalUrgency() {
  const [index, setIndex] = useState(0);
  const active = topics[index];
  return (
    <section
      id="kenali"
      aria-label="Tantangan budaya saat ini"
      className="stitch-urgency"
    >
      <div className="stitch-frame">
        <div className="stitch-urgency-heading">
          <h2 className="stitch-heading">
            Budaya tidak cukup <em>hanya diingat.</em>
          </h2>
          <p className="stitch-intro">
            Catatan dan foto saja tidak cukup membuat sebuah tradisi terus
            hidup. Tanpa ruang belajar yang terbuka, banyak keahlian lokal
            terancam berhenti di generasi sekarang.
          </p>
        </div>
        <figure className="stitch-urgency-figure">
          <div className="stitch-urgency-photo">
            <DiscoveryPhoto
              src={active.photo}
              alt={active.alt}
              sizes="(min-width: 1440px) 1344px, 95vw"
            />
          </div>
          <figcaption aria-live="polite">
            <span className="hidden md:inline">
              0{index + 1} — {active.caption}
            </span>
            <span className="stitch-mono hidden md:inline">Arsip Hidup</span>
            <span className="md:hidden">{active.photoLabel}</span>
            <span className="stitch-mono stitch-urgency-focus md:hidden">
              Fokus 0{index + 1}
            </span>
          </figcaption>
        </figure>
        <ol className="stitch-urgency-list" aria-label="Topik tantangan budaya">
          {topics.map(({ label, title, description }, i) => (
            <li
              key={title}
              className={i === index ? "stitch-urgency-current" : undefined}
            >
              <button
                className="ui-focus stitch-urgency-select"
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={i === index}
              >
                <span className="stitch-mono">0{i + 1}</span>
                <span className="md:hidden">{label}</span>
                <span className="hidden md:inline">{title}</span>
              </button>
              <p className="stitch-intro hidden md:block">{description}</p>
            </li>
          ))}
        </ol>
        <div className="stitch-urgency-detail md:hidden" aria-live="polite">
          <p className="stitch-mono">
            0{index + 1} — {active.label}
          </p>
          <h3>{active.title}</h3>
          <p className="stitch-intro">{active.description}</p>
        </div>
      </div>
    </section>
  );
}
