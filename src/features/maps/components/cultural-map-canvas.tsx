"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { GeoJsonObject } from "geojson";
import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { CulturalLocation } from "../preview-locations";
import "leaflet/dist/leaflet.css";

const tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const nusantaraBounds: [[number, number], [number, number]] = [
  [-11.2, 94.7],
  [6.1, 141.2],
];
type Leaflet = typeof import("leaflet");
type MapInstance = { map: LeafletMap; leaflet: Leaflet; points: LayerGroup };

function setOverview(map: LeafletMap) {
  const width = map.getSize().x;
  if (width < 640) {
    map.setView([-12, 116], 4.25, { animate: false });
    return;
  }
  const wide = width >= 1024;
  map.fitBounds(nusantaraBounds, {
    paddingTopLeft: wide ? [72, 52] : [16, 28],
    paddingBottomRight: wide ? [Math.round(width * 0.25), 60] : [16, 32],
    maxZoom: 5.5,
    animate: false,
  });
}

function showSelectedMarker(
  map: LeafletMap,
  marker: Marker,
  restoreFocus: boolean,
) {
  map.panInside(marker.getLatLng(), {
    paddingTopLeft: [28, 28],
    paddingBottomRight: [76, 36],
    animate: false,
  });
  if (restoreFocus) marker.getElement()?.focus({ preventScroll: true });
}

export function CulturalMapCanvas({
  locations,
  selected,
  onSelect,
  center,
  zoom,
  overview,
  landingStyle,
  onViewportChange,
  markPriority = false,
  cluster = false,
  followSelection = true,
}: Readonly<{
  locations: readonly CulturalLocation[];
  selected?: string;
  onSelect: (id: string) => void;
  center: readonly [number, number];
  zoom: number;
  overview: boolean;
  landingStyle: boolean;
  onViewportChange?: (bbox: string, zoom: number) => void;
  markPriority?: boolean;
  cluster?: boolean;
  followSelection?: boolean;
}>) {
  const container = useRef<HTMLDivElement>(null);
  const markerFocus = useRef<string>(null);
  const [instance, setInstance] = useState<MapInstance>();
  const [failed, setFailed] = useState(false);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);
  const [tilesEnabled, setTilesEnabled] = useState(false);
  const [touchPan, setTouchPan] = useState(false);
  const [mapZoom, setMapZoom] = useState(zoom);
  const select = useEffectEvent((id: string) => onSelect(id));
  const reportViewport = useEffectEvent((map: LeafletMap) => {
    const bounds = map.getBounds();
    const bbox = [
      Math.max(-180, bounds.getWest()),
      Math.max(-90, bounds.getSouth()),
      Math.min(180, bounds.getEast()),
      Math.min(90, bounds.getNorth()),
    ];
    if (bbox[0] < bbox[2] && bbox[1] < bbox[3])
      onViewportChange?.(
        bbox.map((value) => value.toFixed(5)).join(","),
        Math.round(map.getZoom()),
      );
  });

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
          minZoom: overview ? 2.5 : 4,
          maxZoom: 19,
          zoomSnap: overview ? 0.25 : 1,
          scrollWheelZoom: false,
          touchZoom: false,
          dragging: window.matchMedia("(pointer: fine)").matches,
          attributionControl: false,
          worldCopyJump: true,
        })
        .setView([latitude, longitude], zoom);
      if (overview) setOverview(map);
      const points = leaflet.layerGroup().addTo(map);
      let previousWidth = map.getSize().x;
      observer = new ResizeObserver(() => {
        if (!map) return;
        map.invalidateSize({ pan: false });
        const width = map.getSize().x;
        if (
          overview &&
          (width >= 1024 !== previousWidth >= 1024 ||
            width >= 640 !== previousWidth >= 640)
        )
          setOverview(map);
        previousWidth = width;
      });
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
              color: landingStyle ? "#b7af97" : "#a4b2a1",
              fillColor: landingStyle ? "#e7e1d3" : "#e8ead8",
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
  }, [latitude, longitude, zoom, overview, landingStyle]);

  useEffect(() => {
    if (!instance) return;
    function changed() {
      if (instance) {
        setMapZoom(instance.map.getZoom());
        reportViewport(instance.map);
      }
    }
    instance.map.on("moveend", changed);
    return () => {
      instance.map.off("moveend", changed);
    };
  }, [instance]);

  useEffect(() => {
    if (!instance) return;
    const markers = new Map<string, Marker>();
    const { map, leaflet, points } = instance;
    const groups: CulturalLocation[][] = [];
    for (const location of locations) {
      const point = map.project([...location.coordinates], mapZoom);
      const group =
        cluster && mapZoom < 16
          ? groups.find(
              ([first]) =>
                map
                  .project([...first.coordinates], mapZoom)
                  .distanceTo(point) <= 60,
            )
          : undefined;
      if (group) group.push(location);
      else groups.push([location]);
    }
    for (const group of groups) {
      const [location] = group;
      if (group.length > 1) {
        const bounds = leaflet.latLngBounds(
          group.map(({ coordinates }) => [...coordinates]),
        );
        const title = `${group.length} lokasi budaya, perbesar peta`;
        const marker = leaflet.marker(bounds.getCenter(), {
          title,
          alt: title,
          icon: leaflet.divIcon({
            className: "cultural-marker-cluster",
            html: String(group.length),
            iconSize: [34, 34],
          }),
        });
        marker
          .on("click", () =>
            map.fitBounds(bounds, {
              padding: [48, 48],
              maxZoom: 16,
              animate: false,
            }),
          )
          .addTo(points);
        continue;
      }
      const isSelected = location.id === selected;
      const priority = markPriority
        ? (location.priority ?? "unassessed")
        : undefined;
      const label =
        priority && location.priorityLabel
          ? location.name + " · " + location.priorityLabel
          : location.name;
      const marker = leaflet.marker([...location.coordinates], {
        title: label,
        alt: label,
        icon: leaflet.divIcon({
          className: [
            "cultural-pin",
            isSelected && "cultural-pin-selected",
            priority && "cultural-pin-" + priority,
          ]
            .filter(Boolean)
            .join(" "),
          iconSize: overview ? [26, 30] : [28, 28],
          iconAnchor: overview ? [13, 15] : [14, 14],
        }),
        zIndexOffset: isSelected ? 1_000 : 0,
        riseOnHover: true,
      });
      marker.on("click", () => {
        if (document.activeElement === marker.getElement())
          markerFocus.current = location.id;
        select(location.id);
      });
      marker.addTo(points);
      if (overview && isSelected) {
        const label = document.createElement("span");
        label.textContent = location.name;
        marker.bindTooltip(label, {
          permanent: true,
          direction: "top",
          offset: [0, -12],
          className: "cultural-map-label",
        });
      }
      markers.set(location.id, marker);
    }

    const active = selected ? markers.get(selected) : undefined;
    if (active && followSelection)
      showSelectedMarker(map, active, markerFocus.current === selected);
    markerFocus.current = null;
    return () => {
      points.clearLayers();
    };
  }, [
    instance,
    locations,
    selected,
    overview,
    markPriority,
    cluster,
    mapZoom,
    followSelection,
  ]);

  useEffect(() => {
    if (!instance || !tilesEnabled) return;
    const { map, leaflet } = instance;
    const layer = leaflet.tileLayer(tileUrl, {
      referrerPolicy: "strict-origin-when-cross-origin",
      maxZoom: 19,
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
      if (!window.matchMedia("(pointer: fine)").matches)
        instance.map.dragging.disable();
      instance.map.touchZoom.disable();
    } else {
      instance.map.dragging.enable();
      instance.map.touchZoom.enable();
    }
    setTouchPan(!touchPan);
  }

  const releaseTouchPan = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && touchPan) changeTouchPan();
  });

  useEffect(() => {
    if (!instance) return;
    const { map } = instance;
    const target = map.getContainer();

    function updateDragging(event: PointerEvent) {
      if (event.pointerType === "mouse" || touchPan) map.dragging.enable();
      else map.dragging.disable();
    }

    function handleKeyDown(event: KeyboardEvent) {
      releaseTouchPan(event);
    }

    target.addEventListener("pointerdown", updateDragging, true);
    target.addEventListener("keydown", handleKeyDown);
    return () => {
      target.removeEventListener("pointerdown", updateDragging, true);
      target.removeEventListener("keydown", handleKeyDown);
    };
  }, [instance, touchPan]);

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
    if (!instance) return;
    if (overview) setOverview(instance.map);
    else instance.map.setView([latitude, longitude], zoom, { animate: false });
  }

  let tileAction = "Tampilkan detail jalan";
  if (tileFailed) tileAction = "Muat ulang detail peta";
  else if (tilesEnabled) tileAction = "Sembunyikan detail jalan";

  return (
    <div className="cultural-viewport">
      <section
        id="peta-interaktif"
        ref={container}
        className="cultural-surface"
        data-tiles={tilesEnabled && !tileFailed}
        aria-label="Peta interaktif lokasi budaya"
        aria-describedby="cultural-map-help"
      />
      {!instance && (
        <output className="cultural-loading">
          {failed
            ? "Peta tidak dapat dimuat. Gunakan pilihan lokasi yang tersedia."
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
          Tarik peta dengan mouse atau gunakan tombol panah saat peta berfokus.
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
              {tileAction}
            </button>
          </div>
        )}
        {(tileFailed || basemapFailed) && (
          <output className="block text-sm text-muted-foreground">
            Sebagian peta tidak tersedia. Pilihan lokasi tetap dapat digunakan.
          </output>
        )}
      </div>
    </div>
  );
}
