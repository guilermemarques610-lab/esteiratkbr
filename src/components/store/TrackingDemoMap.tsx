import { useEffect, useId, useRef, useState } from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import type { LatLngBounds, LatLngExpression, Map as LeafletMap, Marker, CircleMarker } from "leaflet";
import "leaflet/dist/leaflet.css";
import trackingRedPin from "@/assets/tracking-red-pin.png";
import { Button } from "@/components/ui/button";
import { demoMapProgress, demoOrigin, demoRoadRoute, demoRoute, type DemoStop } from "@/lib/tracking-demo-map";

const coordinates = (point: DemoStop): LatLngExpression => [point.latitude, point.longitude];
const MAX_ROAD_POINTS = 600;

function compactRoad(points: DemoStop[]) {
  if (points.length <= MAX_ROAD_POINTS) return points;
  return Array.from({ length: MAX_ROAD_POINTS }, (_, index) => points[Math.round(index * (points.length - 1) / (MAX_ROAD_POINTS - 1))]!);
}

type MapApi = {
  map: LeafletMap;
  render: () => void;
  fit: () => void;
  center: () => void;
};

export default function TrackingDemoMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop | null }) {
  if (!destination) return <div className="tracking-demo-map grid h-72 place-items-center bg-muted px-16 text-center text-sm text-muted-foreground sm:h-80">Destino demonstrativo indisponível para este endereço.</div>;
  return <DestinationMap createdAt={createdAt} now={now} destination={destination} />;
}

function DestinationMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop }) {
  const container = useRef<HTMLDivElement | null>(null);
  const api = useRef<MapApi | null>(null);
  const [road, setRoad] = useState<DemoStop[]>(() => demoRoadRoute(destination));
  const latest = useRef({ createdAt, now, destination, road });
  latest.current = { createdAt, now, destination, road };
  const gradientId = `route-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const fallback = demoRoadRoute(destination);
    setRoad(fallback);
    if (destination.latitude === demoOrigin.latitude && destination.longitude === demoOrigin.longitude) return;
    const controller = new AbortController();
    const loadRoad = async () => {
      try {
        const endpoints = `${demoOrigin.longitude},${demoOrigin.latitude};${destination.longitude},${destination.latitude}`;
        const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${endpoints}?overview=full&geometries=geojson&alternatives=false&steps=false`, { signal: controller.signal });
        if (!response.ok) return;
        const payload = await response.json() as { routes?: Array<{ geometry?: { coordinates?: Array<[number, number]> } }> };
        const route = payload.routes?.[0]?.geometry?.coordinates;
        if (!route || route.length < 2) return;
        const points = route.map(([longitude, latitude]) => ({ ...demoOrigin, latitude, longitude }));
        points[0] = { ...demoOrigin };
        points[points.length - 1] = { ...destination };
        setRoad(compactRoad(points));
      } catch {
        // A rota ilustrativa local mantém o mapa utilizável sem rede.
      }
    };
    void loadRoad();
    return () => controller.abort();
  }, [destination.city, destination.region, destination.latitude, destination.longitude]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let observer: ResizeObserver | null = null;
    let maxBounds: LatLngBounds | null = null;

    void import("leaflet").then(L => {
      if (disposed || !container.current) return;
      const map = L.map(element, {
        zoomControl: false,
        attributionControl: true,
        zoomSnap: 0.25,
        zoomDelta: 0.25,
        minZoom: 3,
        maxZoom: 18,
        maxBoundsViscosity: 1,
        scrollWheelZoom: false,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const remainingCasing = L.polyline([], { color: "var(--background)", weight: 12, opacity: 0.9, lineJoin: "round", interactive: false }).addTo(map);
      const remaining = L.polyline([], { color: "var(--border)", weight: 7, opacity: 1, lineJoin: "round", interactive: false }).addTo(map);
      const completed = L.polyline([], { color: "var(--pix)", weight: 7, opacity: 1, lineCap: "round", lineJoin: "round", interactive: false }).addTo(map);
      const animated = L.polyline([], { color: "var(--pix)", weight: 8, opacity: 1, lineCap: "round", lineJoin: "round", className: "map-motion-route", interactive: false }).addTo(map);
      const animatedPath = animated.getElement() as SVGPathElement | undefined;
      const svg = animatedPath?.ownerSVGElement;
      let gradient: SVGLinearGradientElement | null = null;
      if (svg) {
        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        gradient = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        gradient.id = gradientId;
        gradient.setAttribute("gradientUnits", "userSpaceOnUse");
        for (const [offset, opacity] of [["0", "0.2"], ["0.5", "1"], ["1", "0.2"]] as const) {
          const stop = document.createElementNS("http://www.w3.org/2000/svg", "stop");
          stop.setAttribute("offset", offset);
          stop.setAttribute("stop-opacity", opacity);
          stop.setAttribute("class", "map-motion-stop");
          gradient.appendChild(stop);
        }
        defs.appendChild(gradient);
        svg.prepend(defs);
        animatedPath?.setAttribute("pathLength", "100");
        animatedPath?.setAttribute("stroke", `url(#${gradientId})`);
      }

      const checkpoints: CircleMarker[] = Array.from({ length: 8 }, () => L.circleMarker([0, 0], {
        radius: 5,
        color: "var(--background)",
        weight: 2,
        fillColor: "var(--muted-foreground)",
        fillOpacity: 1,
        interactive: false,
      }).addTo(map));
      checkpoints[0]?.bindTooltip("Guarulhos - SP", { permanent: true, direction: "bottom", offset: [0, 8], className: "demo-map-city-label" });
      checkpoints[7]?.bindTooltip(`${destination.city} - ${destination.region}`, { permanent: true, direction: "bottom", offset: [0, 10], className: "demo-map-city-label" });

      const currentMarker: Marker = L.marker(coordinates(demoOrigin), {
        icon: L.divIcon({
          className: "demo-map-marker",
          html: `<img src="${trackingRedPin}" alt="" aria-hidden="true" draggable="false" />`,
          iconSize: [64, 64],
          iconAnchor: [32, 62],
        }),
        keyboard: false,
        zIndexOffset: 800,
      }).addTo(map);
      L.marker(coordinates(destination), {
        icon: L.divIcon({
          className: "demo-map-destination-marker",
          html: '<span class="demo-map-destination-pin" aria-hidden="true"></span>',
          iconSize: [44, 44],
          iconAnchor: [22, 42],
        }),
        keyboard: false,
        zIndexOffset: 500,
      }).addTo(map);

      const updateGradient = (from: DemoStop, to: DemoStop) => {
        if (!gradient) return;
        const start = map.latLngToLayerPoint(coordinates(from));
        const end = map.latLngToLayerPoint(coordinates(to));
        gradient.setAttribute("x1", String(start.x));
        gradient.setAttribute("y1", String(start.y));
        gradient.setAttribute("x2", String(end.x));
        gradient.setAttribute("y2", String(end.y));
      };

      const render = () => {
        const current = latest.current;
        const progress = demoMapProgress(current.createdAt, current.now, current.destination, current.road);
        const position = { ...demoOrigin, latitude: progress.latitude, longitude: progress.longitude };
        const points = current.road.map(coordinates);
        const completedPoints = [...current.road.slice(0, progress.roadIndex + 1), position].map(coordinates);
        const nextStage = Math.min(7, progress.stage + 1);
        const halfwayStage = (progress.routeProgress + nextStage) / 2;
        const halfway = demoMapProgress(current.createdAt, Date.parse(current.createdAt) + halfwayStage * 86400000, current.destination, current.road);
        const halfwayPosition = { ...demoOrigin, latitude: halfway.latitude, longitude: halfway.longitude };
        const animatedPoints = progress.completed ? [] : [position, ...current.road.slice(progress.roadIndex + 1, halfway.roadIndex + 1), halfwayPosition].map(coordinates);
        remainingCasing.setLatLngs(points);
        remaining.setLatLngs(points);
        completed.setLatLngs(completedPoints);
        animated.setLatLngs(animatedPoints);
        currentMarker.setLatLng(coordinates(position));
        currentMarker.getElement()?.setAttribute("data-position", `${progress.latitude.toFixed(6)},${progress.longitude.toFixed(6)}`);
        currentMarker.getElement()?.setAttribute("data-stage", String(progress.stage));
        demoRoute(current.destination, current.road).forEach((stop, index) => {
          checkpoints[index]?.setLatLng(coordinates(stop));
          checkpoints[index]?.setStyle({ fillColor: index <= progress.stopIndex ? "var(--pix)" : "var(--muted-foreground)" });
        });
        updateGradient(position, halfwayPosition);
      };

      const fit = () => {
        const current = latest.current;
        const bounds = L.latLngBounds(current.road.map(coordinates));
        maxBounds = bounds.pad(0.8);
        map.invalidateSize();
        map.fitBounds(bounds, { paddingTopLeft: [56, 175], paddingBottomRight: [64, 74], animate: false });
        map.setMinZoom(Math.max(3, map.getZoom()));
        map.setMaxBounds(maxBounds);
        element.dataset["zoom"] = map.getZoom().toFixed(2);
      };

      map.on("zoomend", () => { element.dataset["zoom"] = map.getZoom().toFixed(2); });
      map.on("moveend", () => {
        element.dataset["withinMaxBounds"] = String(maxBounds?.contains(map.getCenter()) ?? true);
      });
      map.on("move zoom resize", () => {
        const current = latest.current;
        const progress = demoMapProgress(current.createdAt, current.now, current.destination, current.road);
        const position = { ...demoOrigin, latitude: progress.latitude, longitude: progress.longitude };
        const nextStage = Math.min(7, progress.stage + 1);
        const halfwayStage = (progress.routeProgress + nextStage) / 2;
        const halfway = demoMapProgress(current.createdAt, Date.parse(current.createdAt) + halfwayStage * 86400000, current.destination, current.road);
        updateGradient(position, { ...demoOrigin, latitude: halfway.latitude, longitude: halfway.longitude });
      });

      api.current = { map, render, fit, center: () => map.panTo(currentMarker.getLatLng(), { animate: true }) };
      render();
      fit();
      render();
      observer = new ResizeObserver(fit);
      observer.observe(element);
    }).catch(() => {
      // O restante do rastreio continua disponível se o mapa não puder carregar.
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      api.current?.map.remove();
      api.current = null;
    };
  }, [destination.city, destination.region, gradientId]);

  useEffect(() => {
    api.current?.render();
  }, [createdAt, now, destination, road]);

  useEffect(() => {
    api.current?.render();
    api.current?.fit();
  }, [road]);

  return <div className="tracking-demo-map relative isolate h-72 w-full overflow-hidden bg-muted sm:h-80" role="region" aria-label="Mapa demonstrativo interativo" data-destination={`${destination.city} - ${destination.region}`}>
    <div ref={container} className="absolute inset-0" aria-label={`Percurso ilustrativo de Guarulhos - SP até ${destination.city} - ${destination.region}`} />
    <div className="pointer-events-none absolute inset-x-16 top-4 z-[500] flex justify-center">
      <div className="relative max-w-full rounded-xl bg-background px-4 py-3 text-center shadow-lg">
        <p className="text-xs text-foreground">Entrega em</p>
        <p className="truncate text-sm font-bold text-pix-text sm:text-base">{destination.city}, {destination.region}</p>
      </div>
    </div>
    <div className="absolute bottom-4 right-4 z-[500] flex flex-col gap-2">
      <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Aumentar mapa" onClick={() => api.current?.map.zoomIn(0.25)}><Plus /></Button>
      <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Diminuir mapa" onClick={() => api.current?.map.zoomOut(0.25)}><Minus /></Button>
      <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Centralizar encomenda simulada" onClick={() => api.current?.center()}><LocateFixed /></Button>
    </div>
    <span className="sr-only" role="status">{demoMapProgress(createdAt, now, destination, road).city}{demoMapProgress(createdAt, now, destination, road).completed && " · Percurso concluído"}</span>
  </div>;
}
