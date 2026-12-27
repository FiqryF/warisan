"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { GeoJsonObject } from "geojson";
import type { LatLng, LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import { Hand, Maximize, Minus, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { CulturalLocation } from "../preview-locations";
import "leaflet/dist/leaflet.css";

const tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const markerSize = 44;
const markerSpacing = markerSize + 4;
const nusantaraBounds: [[number, number], [number, number]] = [
  [-11.2, 94.7],
  [6.1, 141.2],
];
type Leaflet = typeof import("leaflet");
type MapInstance = { map: LeafletMap; leaflet: Leaflet; points: LayerGroup };

function setOverview(map: LeafletMap) {
  const width = map.getSize().x;
  const wide = width >= 1024;
  map.fitBounds(nusantaraBounds, {
    paddingTopLeft: wide ? [72, 52] : [16, 28],
    paddingBottomRight: wide ? [Math.round(width * 0.25), 60] : [16, 32],
    maxZoom: 5.5,
    animate: false,
  });
}

function centerOnMarker(
  map: LeafletMap,
  position: LatLng,
  zoom = map.getZoom(),
) {
  const target = map.getContainer();
  const size = map.getSize();
  const surface = target.getBoundingClientRect();
  const details = target
    .closest(".cultural-map-layout")
    ?.querySelector(".cultural-map-details")
    ?.getBoundingClientRect();
  const width =
    details &&
    size.x >= 1024 &&
    details.left >= surface.left &&
    details.left < surface.right
      ? details.left - surface.left
      : size.x;
  const height =
    details &&
    size.x < 1024 &&
    details.top > surface.top &&
    details.top < surface.bottom
      ? details.top - surface.top
      : size.y;
  const offset = size.subtract([width, height]).divideBy(2);
  map.stop();
  map.setView(
    map.unproject(map.project(position, zoom).add(offset), zoom),
    zoom,
    {
      animate: false,
    },
  );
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
  fitResults = false,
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
  fitResults?: boolean;
}>) {
  const container = useRef<HTMLDivElement>(null);
  const markerFocus = useRef<string>(null);
  const [instance, setInstance] = useState<MapInstance>();
  const [failed, setFailed] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);
  const [touchPan, setTouchPan] = useState(false);
  const [mapZoom, setMapZoom] = useState(zoom);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>();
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
      setMapZoom(map.getZoom());
      const spokes = map.createPane("culture-marker-spokes");
      spokes.style.zIndex = "450";
      spokes.style.pointerEvents = "none";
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
        // GeoJSON fallback is optional when OpenStreetMap tiles are active.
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
    function collapse() {
      setExpanded(undefined);
    }
    instance.map.on("click", collapse);
    instance.map.on("zoomstart", collapse);
    return () => {
      instance.map.off("moveend", changed);
      instance.map.off("click", collapse);
      instance.map.off("zoomstart", collapse);
    };
  }, [instance]);

  useEffect(() => {
    if (!instance || !overview) return;
    if (!fitResults) {
      setOverview(instance.map);
      return;
    }
    if (locations.length === 0) return;
    const { map, leaflet } = instance;
    const bounds = leaflet.latLngBounds(
      locations.map(({ coordinates }) => [...coordinates]),
    );
    map.fitBounds(bounds, {
      paddingTopLeft: [38, 48],
      paddingBottomRight: [
        map.getSize().x >= 1024 ? Math.round(map.getSize().x * 0.28) : 68,
        44,
      ],
      maxZoom: 10,
      animate: false,
    });
  }, [instance, overview, fitResults, locations]);

  useEffect(() => {
    if (!instance) return;
    const markers = new Map<string, Marker>();
    const { map, leaflet, points } = instance;
    const spreadKey = Symbol();
    const groups = new Map<string | symbol, CulturalLocation[]>();
    for (const location of locations) {
      const point = map.project([...location.coordinates], mapZoom);
      const coordinatesKey = location.coordinates.join(",");
      const key = expanded?.has(location.id)
        ? spreadKey
        : !cluster
          ? location.id
          : mapZoom < 16
            ? `${Math.floor(point.x / 76)}:${Math.floor(point.y / 76)}`
            : coordinatesKey;
      const group = groups.get(key);
      if (group) group.push(location);
      else groups.set(key, [location]);
    }
    const separated: {
      locations: CulturalLocation[];
      center: ReturnType<LeafletMap["project"]>;
      spread: boolean;
    }[] = [];
    function mapBounds(group: CulturalLocation[]) {
      return leaflet.latLngBounds(
        group.map(({ coordinates }) => [...coordinates]),
      );
    }
    function displayCenter(group: CulturalLocation[]) {
      return map.project(mapBounds(group).getCenter(), mapZoom);
    }

    for (const [key, group] of groups) {
      const spread = key === spreadKey;
      let center = displayCenter(group);
      if (cluster && !spread) {
        const overlaps = (other: (typeof separated)[number]) =>
          !other.spread &&
          Math.abs(other.center.x - center.x) < markerSpacing &&
          Math.abs(other.center.y - center.y) < markerSpacing;
        let near = separated.findIndex(overlaps);
        while (near !== -1) {
          group.push(...separated[near].locations);
          separated.splice(near, 1);
          center = displayCenter(group);
          near = separated.findIndex(overlaps);
        }
      }
      separated.push({ locations: group, center, spread });
    }

    function renderMarker(location: CulturalLocation, position: LatLng) {
      const isSelected = location.id === selected;
      const priority = markPriority
        ? (location.priority ?? "unassessed")
        : undefined;
      const label =
        priority && location.priorityLabel
          ? location.name + " · " + location.priorityLabel
          : location.name;
      const marker = leaflet.marker(position, {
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
          iconSize: [markerSize, markerSize],
        }),
        zIndexOffset: isSelected ? 1_000 : expanded?.has(location.id) ? 500 : 0,
        riseOnHover: true,
      });
      marker.on("click", () => {
        if (document.activeElement === marker.getElement())
          markerFocus.current = location.id;
        if (!expanded?.has(location.id)) setExpanded(undefined);
        centerOnMarker(map, position);
        select(location.id);
      });
      marker.addTo(points);
      marker.getElement()?.setAttribute("aria-label", label);
      if (isSelected) marker.getElement()?.setAttribute("aria-current", "true");
      if (overview && isSelected) {
        const text = document.createElement("span");
        text.textContent = location.name;
        marker.bindTooltip(text, {
          permanent: true,
          direction: "top",
          offset: [0, -15],
          className: "cultural-map-label",
        });
      }
      markers.set(location.id, marker);
    }

    for (const { locations: group, spread } of separated) {
      const [location] = group;
      if (group.length > 1) {
        const bounds = mapBounds(group);
        const samePoint = bounds.getSouthWest().equals(bounds.getNorthEast());
        if (spread) {
          const pixel = map.project(bounds.getCenter(), mapZoom);
          const radius = Math.max(
            46,
            markerSpacing / (Math.SQRT2 * Math.sin(Math.PI / group.length)),
          );
          group.forEach((place, index) => {
            const angle = (index * 2 * Math.PI) / group.length - Math.PI / 2;
            const point = map.unproject(
              pixel.add([Math.cos(angle) * radius, Math.sin(angle) * radius]),
              mapZoom,
            );
            leaflet
              .polyline([[...place.coordinates], point], {
                pane: "culture-marker-spokes",
                color: "#315d4b",
                dashArray: "4 3",
                weight: 2,
                interactive: false,
              })
              .addTo(points);
            renderMarker(place, point);
          });
          continue;
        }
        const canSpread = samePoint || mapZoom >= map.getMaxZoom();
        const title = canSpread
          ? `Pisahkan ${group.length} penanda budaya`
          : `Jelajahi ${group.length} lokasi budaya`;
        const marker = leaflet.marker(bounds.getCenter(), {
          title,
          alt: title,
          icon: leaflet.divIcon({
            className:
              "cultural-marker-cluster" +
              (group.some(({ id }) => id === selected)
                ? " cultural-marker-cluster-selected"
                : ""),
            html: String(group.length),
            iconSize: [markerSize, markerSize],
          }),
        });
        marker.addTo(points);
        marker.getElement()?.setAttribute("aria-label", title);
        marker.on("click", () => {
          if (document.activeElement === marker.getElement())
            markerFocus.current =
              group.find(({ id }) => id === selected)?.id ?? location.id;
          if (canSpread) {
            centerOnMarker(map, bounds.getCenter(), Math.max(12, mapZoom));
            setExpanded(new Set(group.map(({ id }) => id)));
            return;
          }
          setExpanded(undefined);
          const nextZoom = Math.min(
            map.getMaxZoom(),
            Math.max(
              mapZoom + 1,
              map.getBoundsZoom(bounds, false, leaflet.point(120, 120)),
            ),
          );
          centerOnMarker(map, bounds.getCenter(), nextZoom);
        });
        for (const place of group) markers.set(place.id, marker);
        continue;
      }
      renderMarker(location, leaflet.latLng([...location.coordinates]));
    }

    const active = selected ? markers.get(selected) : undefined;
    if (active && followSelection && !expanded)
      map.panInside(active.getLatLng(), {
        paddingTopLeft: [28, 28],
        paddingBottomRight: [76, 36],
        animate: false,
      });
    if (markerFocus.current)
      markers
        .get(markerFocus.current)
        ?.getElement()
        ?.focus({ preventScroll: true });
    markerFocus.current = null;
    return () => {
      if (!markerFocus.current) {
        for (const [id, marker] of markers) {
          if (marker.getElement() === document.activeElement) {
            markerFocus.current = id;
            break;
          }
        }
      }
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
    expanded,
  ]);

  useEffect(() => {
    if (!instance) return;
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
  }, [instance]);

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
    if (event.key !== "Escape") return;
    setExpanded(undefined);
    if (touchPan) changeTouchPan();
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
      if (
        (event.key === "Enter" || event.key === " ") &&
        event.target instanceof HTMLElement &&
        event.target.matches(".cultural-pin, .cultural-marker-cluster")
      ) {
        event.preventDefault();
        event.target.click();
        return;
      }
      releaseTouchPan(event);
    }

    target.addEventListener("pointerdown", updateDragging, true);
    target.addEventListener("keydown", handleKeyDown);
    return () => {
      target.removeEventListener("pointerdown", updateDragging, true);
      target.removeEventListener("keydown", handleKeyDown);
    };
  }, [instance, touchPan]);

  function reset() {
    if (!instance) return;
    setExpanded(undefined);
    if (overview) setOverview(instance.map);
    else instance.map.setView([latitude, longitude], zoom, { animate: false });
  }

  return (
    <div className="cultural-viewport">
      <section
        id="peta-interaktif"
        ref={container}
        className="cultural-surface"
        data-tiles={!tileFailed}
        aria-label="Peta interaktif lokasi budaya"
      />
      {!instance && (
        <output className="cultural-loading">
          {failed
            ? "Peta tidak dapat dimuat. Gunakan pilihan lokasi yang tersedia."
            : "Menyiapkan peta budaya…"}
        </output>
      )}
      {instance && (
        <div
          className="cultural-map-tools"
          role="group"
          aria-label="Kontrol tampilan peta"
        >
          <IconButton
            aria-label="Perbesar peta"
            title="Perbesar peta"
            disabled={mapZoom >= instance.map.getMaxZoom()}
            onClick={() => instance.map.zoomIn(undefined, { animate: false })}
          >
            <Plus size={18} aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="Perkecil peta"
            title="Perkecil peta"
            disabled={mapZoom <= instance.map.getMinZoom()}
            onClick={() => instance.map.zoomOut(undefined, { animate: false })}
          >
            <Minus size={18} aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="Atur ulang tampilan peta"
            title="Tampilkan seluruh Nusantara"
            onClick={reset}
          >
            <Maximize size={17} aria-hidden="true" />
          </IconButton>
        </div>
      )}
      {instance && (
        <div className="cultural-map-actions">
          <button
            type="button"
            className="ui-focus min-h-11 items-center gap-2 text-sm font-semibold text-primary touch-map-toggle"
            aria-label="Geser peta"
            aria-pressed={touchPan}
            onClick={changeTouchPan}
          >
            <Hand size={16} aria-hidden="true" />
            {touchPan ? "Selesai menggeser" : "Geser peta"}
          </button>
        </div>
      )}
    </div>
  );
}
