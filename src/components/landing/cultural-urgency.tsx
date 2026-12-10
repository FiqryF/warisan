"use client";

import { useState } from "react";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

const topics = [
  {
    title: "Regenerasi Pelaku Budaya",
    desktop:
      "Banyak maestro dan perajin tradisi kesulitan menemukan murid yang siap belajar secara tekun dari generasi muda.",
    mobile:
      "Banyak maestro dan perajin kesulitan menemukan murid yang siap belajar secara tekun.",
    action: "Lihat Program Regenerasi",
    href: "#regenerasi",
    photo: "/images/discovery/angklung.webp",
    alt: "Pelaku budaya memainkan instrumen bambu tradisional bersama komunitasnya",
  },
  {
    title: "Akses Belajar Terbatas",
    desktop:
      "Pengetahuan tradisi dan bahasa daerah sering tersebar tanpa panduan belajar bertahap yang mudah diikuti masyarakat umum.",
    mobile:
      "Pengetahuan tradisi dan bahasa daerah sering tersebar tanpa panduan yang mudah diikuti.",
    action: "Mulai Belajar Budaya",
    href: "#belajar",
    photo: "/images/discovery/batik.webp",
    alt: "Pelaku budaya mengerjakan batik tulis",
  },
  {
    title: "Pengetahuan Terancam Hilang",
    desktop:
      "Teknik pembuatan karya, makna di balik tradisi, dan kosakata daerah bisa memudar jika tidak dipraktikkan lagi.",
    mobile:
      "Keahlian dan kosakata daerah bisa memudar jika tidak dipraktikkan lagi.",
    action: "Jelajahi Arsip Budaya",
    href: "#arsip",
    photo: "/images/discovery/kampung.webp",
    alt: "Permukiman adat Kampung Naga",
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
          <p className="stitch-mono">Penerus · Akses · Pengetahuan</p>
          <h2 className="stitch-heading">Budaya Tidak Cukup Hanya Diingat.</h2>
          <p className="stitch-intro">
            <span className="hidden lg:inline">
              Catatan dan foto saja tidak cukup membuat sebuah tradisi terus
              hidup. Tanpa ruang belajar yang terbuka, banyak keahlian lokal
              terancam berhenti di generasi sekarang.
            </span>
            <span className="lg:hidden">
              Catatan dan foto saja tidak cukup membuat tradisi terus hidup.
              Tanpa ruang belajar yang terbuka, banyak keahlian lokal terancam
              berhenti.
            </span>
          </p>
        </div>
        <div className="stitch-urgency-photo">
          <DiscoveryPhoto
            src={active.photo}
            alt={active.alt}
            sizes="(min-width: 1024px) 1344px, 92vw"
          />
        </div>
        <ol className="stitch-urgency-list">
          {topics.map(({ title, desktop, mobile, action, href }, i) => (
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
                <span className="stitch-urgency-rule" aria-hidden="true" />
                <span>{title}</span>
              </button>
              <p className="stitch-intro">
                <span className="hidden lg:inline">{desktop}</span>
                <span className="lg:hidden">{mobile}</span>
              </p>
              {i === index && (
                <a className="ui-focus stitch-urgency-action" href={href}>
                  {action}
                </a>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
