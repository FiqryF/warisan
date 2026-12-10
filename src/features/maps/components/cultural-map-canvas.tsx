"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { GeoJsonObject } from "geojson";
import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { CulturalLocation } from "../preview-locations";
import "leaflet/dist/leaflet.css";

const tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
type Leaflet = typeof import("leaflet");
type MapInstance = { map: LeafletMap; leaflet: Leaflet; points: LayerGroup };

export function CulturalMapCanvas({
  locations,
  selected,
  onSelect,
  center,
  zoom,
}: Readonly<{
  locations: readonly CulturalLocation[];
  selected?: string;
  onSelect: (id: string) => void;
  center: readonly [number, number];
  zoom: number;
}>) {
  const container = useRef<HTMLDivElement>(null);
  const markerFocus = useRef<string>(null);
  const [instance, setInstance] = useState<MapInstance>();
  const [failed, setFailed] = useState(false);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);
  const [tilesEnabled, setTilesEnabled] = useState(false);
  const [touchPan, setTouchPan] = useState(false);
  const select = useEffectEvent((id: string) => onSelect(id));

  const [latitude, longitude] = center;
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const request = new AbortController();
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;

    async function mount(target: HTMLDivElement) {
      const leaflet = await import("leaflet");
      if (request.signal.aborted) return;
      map = leaflet
        .map(target, {
          zoomControl: false,
          minZoom: 4,
          maxZoom: 15,
          scrollWheelZoom: false,
          touchZoom: false,
          dragging: !leaflet.Browser.touch,
          attributionControl: false,
          worldCopyJump: true,
        })
        .setView([latitude, longitude], zoom);
      const points = leaflet.layerGroup().addTo(map);
      observer = new ResizeObserver(() => map?.invalidateSize({ pan: false }));
      observer.observe(target);
      setInstance({ map, leaflet, points });

      try {
        const response = await fetch("/maps/southeast-asia-land.geojson", {
          signal: request.signal,
        });
        if (!response.ok) throw new Error("Peta dasar gagal dimuat.");
        const land: GeoJsonObject = await response.json();
        if (request.signal.aborted) return;
        leaflet
          .geoJSON(land, {
            interactive: false,
            style: {
              color: "#a4b2a1",
              fillColor: "#e8ead8",
              fillOpacity: 1,
              weight: 1.1,
            },
          })
          .addTo(map);
      } catch {
        if (!request.signal.aborted) setBasemapFailed(true);
      }
    }

    void mount(element).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });

    return () => {
      request.abort();
      observer?.disconnect();
      map?.remove();
    };
  }, [latitude, longitude, zoom]);

  useEffect(() => {
    if (!instance) return;
    const markers = new Map<string, Marker>();
    const { map, leaflet, points } = instance;
    for (const location of locations) {
      const marker = leaflet.marker([...location.coordinates], {
        title: location.name,
        alt: location.name,
        icon: leaflet.divIcon({
          className:
            location.id === selected
              ? "cultural-pin cultural-pin-selected"
              : "cultural-pin",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
        zIndexOffset: location.id === selected ? 1_000 : 0,
        riseOnHover: true,
      });
      marker.on("click", () => {
        if (document.activeElement === marker.getElement())
          markerFocus.current = location.id;
        select(location.id);
      });
      marker.addTo(points);
      markers.set(location.id, marker);
    }

    const active = selected ? markers.get(selected) : undefined;
    if (active) {
      map.panInside(active.getLatLng(), {
        paddingTopLeft: [28, 28],
        paddingBottomRight: [76, 36],
        animate: false,
      });
      if (markerFocus.current === selected)
        active.getElement()?.focus({ preventScroll: true });
    }
    markerFocus.current = null;
    return () => {
      points.clearLayers();
    };
  }, [instance, locations, selected]);

  useEffect(() => {
    if (!instance || !tilesEnabled) return;
    const { map, leaflet } = instance;
    const layer = leaflet.tileLayer(tileUrl, {
      referrerPolicy: "strict-origin-when-cross-origin",
      maxZoom: 15,
    });
    layer.on("tileerror", () => setTileFailed(true));
    layer.addTo(map);
    return () => {
      layer.remove();
    };
  }, [instance, tilesEnabled]);

  function changeTouchPan() {
    if (!instance) return;
    if (touchPan) {
      instance.map.dragging.disable();
      instance.map.touchZoom.disable();
    } else {
      instance.map.dragging.enable();
      instance.map.touchZoom.enable();
    }
    setTouchPan(!touchPan);
  }

  function enableTiles() {
    setTileFailed(false);
    setTilesEnabled(!tilesEnabled || tileFailed);
    if (tileFailed) {
      instance?.map.eachLayer((layer) => {
        if (instance && layer instanceof instance.leaflet.TileLayer)
          layer.redraw();
      });
    }
  }

  function reset() {
    instance?.map.setView([latitude, longitude], zoom, { animate: false });
  }

  return (
    <div className="cultural-viewport">
      <div
        ref={container}
        className="cultural-surface"
        data-tiles={tilesEnabled && !tileFailed}
        role="region"
        aria-label="Peta interaktif lokasi budaya"
        aria-describedby="cultural-map-help"
        onKeyDown={(event) => {
          if (event.key === "Escape" && touchPan) changeTouchPan();
        }}
      />
      {!instance && (
        <output className="cultural-loading">
          {failed
            ? "Peta tidak dapat dimuat. Pilih lokasi melalui daftar."
            : "Menyiapkan peta budaya…"}
        </output>
      )}
      {instance && (
        <div className="cultural-map-tools">
          <IconButton
            aria-label="Perbesar peta"
            onClick={() => instance.map.zoomIn()}
          >
            <Plus size={18} aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="Perkecil peta"
            onClick={() => instance.map.zoomOut()}
          >
            <Minus size={18} aria-hidden="true" />
          </IconButton>
          <IconButton aria-label="Atur ulang tampilan peta" onClick={reset}>
            <LocateFixed size={18} aria-hidden="true" />
          </IconButton>
        </div>
      )}
      <div className="cultural-map-caption">
        <a
          href="https://www.naturalearthdata.com/"
          className="underline underline-offset-2"
        >
          Natural Earth
        </a>
        {tilesEnabled && (
          <>
            {" "}
            ·{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              className="underline underline-offset-2"
            >
              © OpenStreetMap contributors
            </a>
          </>
        )}
      </div>
      <div className="cultural-map-actions">
        <p id="cultural-map-help" className="text-xs text-muted-foreground">
          Gunakan tombol panah saat peta berfokus, atau pilih lokasi dari
          daftar.
        </p>
        {instance && (
          <div className="flex flex-wrap gap-x-4">
            <button
              type="button"
              className="ui-focus min-h-11 text-sm font-semibold text-primary underline underline-offset-4 touch-map-toggle"
              aria-pressed={touchPan}
              onClick={changeTouchPan}
            >
              Geser peta
            </button>
            <button
              type="button"
              className="ui-focus min-h-11 text-sm font-semibold text-primary underline underline-offset-4"
              aria-pressed={tilesEnabled}
              onClick={enableTiles}
            >
              {tileFailed
                ? "Muat ulang detail peta"
                : tilesEnabled
                  ? "Sembunyikan detail jalan"
                  : "Tampilkan detail jalan"}
            </button>
          </div>
        )}
        {(tileFailed || basemapFailed) && (
          <output className="block text-sm text-muted-foreground">
            Sebagian peta tidak tersedia. Daftar lokasi tetap dapat digunakan.
          </output>
        )}
      </div>
    </div>
  );
}
