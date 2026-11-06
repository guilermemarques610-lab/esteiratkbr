import { useEffect, useRef, useState } from "react";
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { LocateFixed, Minus, Plus, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoMapProgress, demoRoute, type DemoStop } from "@/lib/tracking-demo-map";

export default function TrackingDemoMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop | null }) {
  if (!destination) return <div className="tracking-demo-map grid h-64 place-items-center bg-muted px-16 text-center text-sm text-muted-foreground">Destino demonstrativo indisponível para este endereço.</div>;
  return <DestinationMap createdAt={createdAt} now={now} destination={destination} />;
}

function DestinationMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop }) {
  const stops = demoRoute(destination);
  const latitudes = stops.map(p => p.latitude);
  const longitudes = stops.map(p => p.longitude);
  const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes);
  const project = (latitude: number, longitude: number) => ({ x: 70 + (longitude - minLon) / Math.max(0.01, maxLon - minLon) * 620, y: 80 + (maxLat - latitude) / Math.max(0.01, maxLat - minLat) * 180 });
  const points = stops.map(stop => ({ ...stop, ...project(stop.latitude, stop.longitude) }));
  const progress = demoMapProgress(createdAt, now, destination);
  const position = project(progress.latitude, progress.longitude);
  const transform = useRef<ReactZoomPanPinchRef | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const [following, setFollowing] = useState(true);
  const completed = [...points.slice(0, Math.floor(progress.routeProgress) + 1), position];
  const center = () => {
    const width = frame.current?.clientWidth ?? 393;
    transform.current?.setTransform(width / 2 - position.x, 128 - position.y, 1, 800);
  };
  useEffect(() => {
    if (following) center();
  }, [position.x, position.y, following]);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(() => { if (following) center(); });
    observer.observe(element);
    return () => observer.disconnect();
  }, [position.x, position.y, following]);
  return <div ref={frame} className="tracking-demo-map relative h-64 w-full overflow-hidden bg-muted" role="region" aria-label="Mapa demonstrativo interativo">
    <TransformWrapper ref={transform} minScale={0.65} maxScale={3} limitToBounds={false} onPanningStart={() => setFollowing(false)} onZoomStart={() => setFollowing(false)}>
      {({ zoomIn, zoomOut }) => <>
        <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: 800, height: 420 }}>
          <svg width="800" height="420" viewBox="0 0 800 420" className="bg-muted" aria-label={`Percurso ilustrativo de ${stops[0]?.city} - ${stops[0]?.region} até ${destination.city} - ${destination.region}`}>
            <g className="text-background" stroke="currentColor" strokeWidth="3" fill="none">
              <path d="M0 80L800 110M0 240L800 220M0 360L800 320M70 0L160 420M310 0L280 420M520 0L610 420M750 0L700 420M0 400L800 20" />
            </g>
            <polyline points={points.map(p => `${p.x},${p.y}`).join(" ")} fill="none" className="stroke-border" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={completed.map(p => `${p.x},${p.y}`).join(" ")} fill="none" className="stroke-pix" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            {points.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r="5" className={i <= progress.stopIndex ? "fill-pix" : "fill-muted-foreground"} />{(i === 0 || i === 7) && <text x={p.x} y={p.y + 28} textAnchor="middle" className="fill-foreground text-sm">{p.city} - {p.region}</text>}</g>)}
          </svg>
          <div className="demo-map-marker absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: position.x, top: position.y }}>
            <MapPin className="size-8 fill-pix text-pix" />
          </div>
        </TransformComponent>
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Aumentar mapa" onClick={() => zoomIn()}><Plus /></Button>
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Diminuir mapa" onClick={() => zoomOut()}><Minus /></Button>
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Centralizar encomenda simulada" onClick={() => { setFollowing(true); center(); }}><LocateFixed /></Button>
        </div>
      </>}
    </TransformWrapper>
    <span className="pointer-events-none absolute left-1/2 top-14 max-w-[70%] -translate-x-1/2 rounded bg-background px-2 py-0.5 text-center text-xs font-medium text-pix-text shadow-sm" role="status">{progress.city}{progress.completed && " · Percurso concluído"}</span>
    <span className="pointer-events-none absolute bottom-2 left-3 text-[10px] text-muted-foreground">Mapa demonstrativo · percurso ilustrativo</span>
  </div>;
}