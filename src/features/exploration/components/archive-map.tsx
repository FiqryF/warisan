"use client";

import { useEffect, useState } from "react";
import { CulturalMap } from "@/features/maps/components/cultural-map";
import { mapLocations } from "../presentation";
import type { CultureFeatures } from "../server/catalogue";
import { priorities, priorityLabels } from "../queries";

const nusantaraCenter = [-2.4, 118] as const;

export function ArchiveMap({
  initial,
  query,
  base,
  atlas = false,
}: Readonly<{
  initial: CultureFeatures;
  query: string;
  base: string;
  atlas?: boolean;
}>) {
  const [viewport, setViewport] = useState<{ bbox: string; zoom: number }>();
  const [result, setResult] = useState<CultureFeatures>();
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!viewport) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams(query);
      params.set("bbox", viewport.bbox);
      params.set("zoom", String(viewport.zoom));
      setState("loading");
      try {
        const response = await fetch("/api/v1/maps/cultures?" + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Map request failed");
        const data: CultureFeatures = await response.json();
        if (controller.signal.aborted) return;
        setResult(data);
        setState("ready");
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, viewport, retry]);
  const data = result ?? initial;
  const firstPoint = initial.features[0]?.geometry.coordinates;
  const singleLocation = initial.features.length === 1 && firstPoint;
  const center = singleLocation
    ? ([firstPoint[1], firstPoint[0]] as const)
    : nusantaraCenter;
  const regeneration =
    new URLSearchParams(query).get("layer") === "regeneration";
  return (
    <>
      {!atlas && (
        <p className="text-sm text-muted-foreground">
          <strong>Prioritas regenerasi</strong> · Tinggi, sedang, rendah, atau
          belum dinilai. Status ditampilkan saat penanda dipilih.
        </p>
      )}
      {regeneration && (
        <ul
          aria-label="Legenda prioritas regenerasi"
          className="flex flex-wrap gap-4 text-sm"
        >
          {priorities.map((priority) => (
            <li key={priority} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={"cultural-priority-key cultural-pin-" + priority}
              />
              {priorityLabels[priority]}
            </li>
          ))}
        </ul>
      )}
      <CulturalMap
        locations={mapLocations(data, base)}
        mode="user"
        landingStyle={atlas}
        center={center}
        zoom={singleLocation ? 7 : 5}
        filterControls={false}
        displayPriority
        markPriority={regeneration}
        cluster
        onViewportChange={(bbox, zoom) =>
          setViewport((current) =>
            current?.bbox === bbox && current.zoom === zoom
              ? current
              : { bbox, zoom },
          )
        }
      />
      <output className="block text-sm">
        {state === "loading" && "Memuat lokasi untuk area peta…"}
        {state === "ready" &&
          `${data.features.length} lokasi pada hasil pencarian.`}
        {state === "ready" &&
          data.meta.truncated &&
          " Sebagian lokasi ditampilkan. Perbesar peta atau pilih filter."}
      </output>
      {state === "error" && (
        <div role="alert" className="text-sm">
          Permintaan lokasi gagal. Peta mempertahankan hasil sebelumnya.{" "}
          <button
            className="ui-focus underline"
            type="button"
            onClick={() => setRetry(retry + 1)}
          >
            Coba lagi
          </button>
        </div>
      )}
    </>
  );
}
