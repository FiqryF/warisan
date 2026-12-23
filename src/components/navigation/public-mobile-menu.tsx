"use client";

import Link from "next/link";
import { useState } from "react";
import { DiscoveryIcon } from "@/components/shared/discovery-ui";

export function PublicMobileMenu({
  items,
  currentSection,
}: Readonly<{
  items: readonly { id: string; label: string }[];
  currentSection?: string;
}>) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="stitch-mobile-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          event.currentTarget.querySelector("button")?.focus();
        }
      }}
    >
      <Link href="/masuk" className="ui-focus stitch-mobile-login">
        Masuk
      </Link>
      <Link href="/daftar" className="ui-focus stitch-mobile-register">
        Daftar
      </Link>
      <button
        type="button"
        className="ui-focus stitch-mobile-toggle"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        onClick={() => setOpen(!open)}
      >
        <DiscoveryIcon name="menu" />
      </button>
      <nav
        id="mobile-nav-drawer"
        aria-label="Navigasi publik mobile"
        hidden={!open}
      >
        {items.map(({ id, label }) => (
          <a
            className="ui-focus"
            href={"/#" + id}
            aria-current={currentSection === id ? "location" : undefined}
            key={id}
            onClick={() => setOpen(false)}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}
