"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  DiscoveryBrand,
  DiscoveryIcon,
} from "@/components/shared/discovery-ui";
import { PublicMobileMenu } from "./public-mobile-menu";
import { useHeroHeaderSolid } from "./use-hero-header-solid";

const sections = [
  { id: "kenali", label: "Kenali WARISAN" },
  { id: "arsip", label: "Peta Budaya" },
  { id: "regenerasi", label: "Regenerasi" },
  { id: "workshop", label: "Workshop" },
  { id: "belajar", label: "Bahasa Daerah" },
  { id: "mitra-budaya", label: "Kemitraan" },
] as const;

function subscribeToSection(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  window.addEventListener("resize", listener);
  return () => {
    window.removeEventListener("scroll", listener);
    window.removeEventListener("resize", listener);
  };
}

function readActiveSection() {
  return sections.findLast(({ id }) => {
    const section = document.getElementById(id);
    return section && section.getBoundingClientRect().top <= 120;
  })?.id;
}

export function PublicHeader() {
  const isLanding = usePathname() === "/";
  const solid = useHeroHeaderSolid();
  const activeSection = useSyncExternalStore(
    subscribeToSection,
    readActiveSection,
    () => undefined,
  );
  const currentSection = isLanding ? activeSection : undefined;
  const isDarkHeader = isLanding && !solid;
  return (
    <header className="stitch-public-header" data-solid={!isLanding || solid}>
      <div className="stitch-frame stitch-public-header-inner">
        <DiscoveryBrand inverse={isDarkHeader} />
        <nav
          aria-label="Navigasi publik"
          className="stitch-public-desktop-menu"
        >
          {sections.map(({ id, label }) => (
            <Link
              href={"/#" + id}
              aria-current={currentSection === id ? "location" : undefined}
              className="ui-focus"
              key={id}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/masuk" className="ui-focus stitch-public-account">
          <DiscoveryIcon name="account_circle" /> Masuk
        </Link>
        <PublicMobileMenu items={sections} currentSection={currentSection} />
      </div>
    </header>
  );
}
