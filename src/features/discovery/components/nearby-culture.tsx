"use client";
import { useState } from "react";
import Link from "next/link";
import { LocateFixed } from "lucide-react";
export type NearbyPlace = {
  readonly name: string;
  readonly detailHref: string;
  readonly coordinates: readonly [number, number];
};

function distanceScore(
  lat: number,
  lon: number,
  [y, x]: NearbyPlace["coordinates"],
) {
  const rad = Math.PI / 180;
  return (
    Math.sin(((y - lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(y * rad) *
      Math.sin(((x - lon) * rad) / 2) ** 2
  );
}
export function NearbyCulture({
  locations,
}: {
  readonly locations: readonly NearbyPlace[];
}) {
  const [nearest, setNearest] = useState<NearbyPlace>();
  const [message, setMessage] = useState("Gunakan lokasi perangkat");
  const [pending, setPending] = useState(false);
  function locate() {
    if (!navigator.geolocation) {
      setMessage("Lokasi tidak didukung");
      return;
    }
    setPending(true);
    setMessage("Mencari lokasi…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const score = (place: NearbyPlace) =>
          distanceScore(coords.latitude, coords.longitude, place.coordinates);
        setNearest(locations.reduce((a, b) => (score(a) <= score(b) ? a : b)));
        setPending(false);
      },
      () => {
        setMessage("Lokasi tidak tersedia");
        setPending(false);
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }
  return (
    <div id="lokasi-budaya">
      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[#bdd4c2] bg-[#dfece1] text-primary">
        <LocateFixed size={16} />
      </span>
      <div aria-live="polite">
        <strong>Budaya di Sekitarmu</strong>
        <p>
          {nearest
            ? nearest.name
            : locations.length
              ? message
              : "Buka peta untuk menjelajah"}
        </p>
      </div>
      {nearest || !locations.length ? (
        <Link className="home-pill" href={nearest?.detailHref ?? "#arsip"}>
          Jelajahi
        </Link>
      ) : (
        <button
          className="home-pill"
          disabled={pending}
          type="button"
          onClick={locate}
        >
          Aktifkan
        </button>
      )}
    </div>
  );
}
