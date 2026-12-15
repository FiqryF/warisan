import Link from "next/link";
import { PublicMobileMenu } from "./public-mobile-menu";
import { PublicHeader } from "./public-header";
import { featureNavigation } from "@/config/discovery-navigation";
import { PhotoCredits } from "@/components/shared/cultural-previews";
import {
  DiscoveryBrand,
  DiscoveryIcon,
} from "@/components/shared/discovery-ui";

const landingLinks = [
  { id: "arsip", label: "Eksplorasi Budaya" },
  { id: "belajar", label: "Belajar Budaya" },
  { id: "regenerasi", label: "Regenerasi" },
  { id: "workshop", label: "Workshop" },
] as const;

export function PublicNavigation() {
  return (
    <PublicHeader>
      <div className="stitch-frame stitch-public-header-inner">
        <DiscoveryBrand inverse />
        <nav
          aria-label="Navigasi publik"
          className="stitch-public-desktop-menu"
        >
          {landingLinks.map(({ id, label }) => (
            <Link href={"/#" + id} className="ui-focus" key={id}>
              {label}
            </Link>
          ))}
        </nav>
        <Link
          href="/masuk"
          aria-label="Account, masuk ke WARISAN"
          className="ui-focus stitch-public-account"
        >
          <DiscoveryIcon name="account_circle" /> Account
        </Link>
        <PublicMobileMenu items={landingLinks} />
      </div>
    </PublicHeader>
  );
}

export function PublicFooter() {
  return (
    <footer className="stitch-footer">
      <div className="stitch-frame">
        <div className="stitch-footer-main">
          <div className="stitch-footer-identity">
            <DiscoveryBrand />
            <p>
              <span>
                Ruang digital untuk mengenal, mempelajari, dan meneruskan
                warisan budaya Nusantara
              </span>
              <span className="hidden lg:inline"> bersama pelaku budaya</span>.
            </p>
          </div>
          <nav aria-label="Navigasi fitur">
            <h2>Fitur Utama</h2>
            {[
              featureNavigation[1],
              featureNavigation[2],
              featureNavigation[0],
              featureNavigation[4],
              featureNavigation[3],
            ].map(({ id, label }, index) => (
              <Link
                className={index >= 3 ? "hidden lg:block ui-focus" : "ui-focus"}
                href={"/#" + id}
                key={id}
              >
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Informasi dan legal">
            <h2>
              Informasi<span className="hidden lg:inline"> &amp; Legal</span>
            </h2>
            <Link className="hidden lg:block ui-focus" href="/#kenali">
              Tentang WARISAN
            </Link>
            <Link className="ui-focus" href="/syarat-dan-ketentuan">
              Syarat &amp; Ketentuan
            </Link>
            <Link className="ui-focus" href="/kebijakan-privasi">
              Kebijakan Privasi
            </Link>
            <Link className="ui-focus" href="/#kredit-foto">
              Kredit foto
            </Link>
          </nav>
        </div>
        <PhotoCredits />
        <div className="stitch-footer-foot">
          <span>© 2026 WARISAN — Living Cultural Heritage Ecosystem.</span>
          <span className="hidden lg:inline">Bahasa Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
