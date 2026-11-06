import { useEffect, useId, useRef, useState } from "react";
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { LocateFixed, Minus, Plus } from "lucide-react";
import trackingRedPin from "@/assets/tracking-red-pin.png";
import { Button } from "@/components/ui/button";
import { demoMapProgress, demoRoute, demoRoadRoute, type DemoStop } from "@/lib/tracking-demo-map";

export default function TrackingDemoMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop | null }) {
  if (!destination) return <div className="tracking-demo-map grid h-64 place-items-center bg-muted px-16 text-center text-sm text-muted-foreground">Destino demonstrativo indisponível para este endereço.</div>;
  return <DestinationMap createdAt={createdAt} now={now} destination={destination} />;
}

function DestinationMap({ createdAt, now, destination }: { createdAt: string; now: number; destination: DemoStop }) {
  const stops = demoRoute(destination);
  const road = demoRoadRoute(destination);
  const latitudes = road.map(p => p.latitude);
  const longitudes = road.map(p => p.longitude);
  const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes);
  // Leave clear margins around both endpoints, including their pin and city label.
  // At minimum zoom these keep the route below the header and left of the controls.
  const project = (latitude: number, longitude: number) => ({ x: 230 + (longitude - minLon) / Math.max(0.01, maxLon - minLon) * 610, y: 250 + (maxLat - latitude) / Math.max(0.01, maxLat - minLat) * 200 });
  const points = stops.map(stop => ({ ...stop, ...project(stop.latitude, stop.longitude) }));
  const roadPoints = road.map(stop => project(stop.latitude, stop.longitude));
  const progress = demoMapProgress(createdAt, now, destination);
  const position = project(progress.latitude, progress.longitude);
  const transform = useRef<ReactZoomPanPinchRef | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const [following, setFollowing] = useState(false);
  const [minimumScale, setMinimumScale] = useState(256 / 700);
  const completed = [...roadPoints.slice(0, progress.roadIndex + 1), position];
  const gradientId = useId().replace(/:/g, "");
  // The animated overlay stops halfway to the next checkpoint; it never changes the clock.
  const nextStage = Math.min(7, progress.stage + 1);
  const halfwayStage = (progress.routeProgress + nextStage) / 2;
  const halfway = demoMapProgress(createdAt, Date.parse(createdAt) + halfwayStage * 86400000, destination);
  const animatedPoints = [position, ...roadPoints.slice(progress.roadIndex + 1, halfway.roadIndex + 1), project(halfway.latitude, halfway.longitude)];
  const center = () => {
    const width = frame.current?.clientWidth ?? 393;
    const height = frame.current?.clientHeight ?? 256;
    const scale = Math.max(minimumScale, transform.current?.instance.state.scale ?? minimumScale);
    const x = Math.max(width - 1200 * scale, Math.min(0, width / 2 - position.x * scale));
    const y = Math.max(height - 700 * scale, Math.min(0, height / 2 - position.y * scale));
    transform.current?.setTransform(x, y, scale, 300);
  };
  useEffect(() => {
    if (following) center();
  }, [position.x, position.y, following]);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const fit = () => {
      const width = element.clientWidth, height = element.clientHeight;
      const scale = Math.max(width / 1200, height / 700);
      setMinimumScale(scale);
      transform.current?.setTransform((width - 1200 * scale) / 2, (height - 700 * scale) / 2, scale, 0);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [destination.city, destination.region]);
  return <div ref={frame} className="tracking-demo-map relative h-64 w-full overflow-hidden bg-muted" role="region" aria-label="Mapa demonstrativo interativo">
    <TransformWrapper ref={transform} minScale={minimumScale} maxScale={minimumScale * 3} limitToBounds centerZoomedOut disablePadding panning={{ velocityDisabled: true }} wheel={{ step: 0.002 }} doubleClick={{ disabled: true }} onPanningStart={() => setFollowing(false)} onZoomStart={() => setFollowing(false)}>
      {({ zoomIn, zoomOut }) => <>
        <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: 1200, height: 700 }}>
          <svg width="1200" height="700" viewBox="0 0 1200 700" className="bg-muted" aria-label={`Percurso ilustrativo de ${stops[0]?.city} - ${stops[0]?.region} até ${destination.city} - ${destination.region}`}>
            <defs>
              <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={position.x} y1={position.y} x2={animatedPoints.at(-1)?.x} y2={animatedPoints.at(-1)?.y}>
                <stop offset="0" className="map-motion-stop" stopOpacity="0.2" />
                <stop offset="0.5" className="map-motion-stop" />
                <stop offset="1" className="map-motion-stop" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <g className="map-streets" fill="none" strokeLinejoin="round" strokeLinecap="round">
              {Array.from({ length: 10 }, (_, i) => <path key={`street-v-${i}`} className="map-street" d={`M${55 + i * 121} -30 L${55 + i * 121} ${190 + i % 3 * 60} L${95 + i * 121} ${230 + i % 3 * 60} L${95 + i * 121} 730`} />)}
              {Array.from({ length: 7 }, (_, i) => <path key={`street-h-${i}`} className="map-street" d={`M-30 ${50 + i * 102} H${310 + i % 3 * 145} L${370 + i % 3 * 145} ${85 + i * 102} H1230`} />)}
              <path className="map-avenue" d="M-40 610 L260 490 L430 310 L790 180 L1240 70 M80 -30 L290 220 L580 390 L860 570 L1070 740 M-30 160 L340 160 L540 270 L940 270 L1230 390" />
              <path className="map-street" d="M180 0V110H420 M0 390H170V700 M740 0V95H1080 M850 700V470H1200 M530 700V530H710V390 M0 285H95 M980 0V150 M420 0V70H620 M1130 400V600H1200" />
            </g>
            <g className="text-background" stroke="currentColor" fill="none">
              <polyline points={roadPoints.map(p => `${p.x},${p.y}`).join(" ")} strokeWidth="18" strokeLinejoin="round" />
            </g>
            <polyline points={roadPoints.map(p => `${p.x},${p.y}`).join(" ")} fill="none" className="stroke-border" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={completed.map(p => `${p.x},${p.y}`).join(" ")} fill="none" className="stroke-pix" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {!progress.completed && <polyline points={animatedPoints.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={`url(#${gradientId})`} className="map-motion-route" pathLength="100" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />}
            {points.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r="11" className={i <= progress.stopIndex ? "fill-pix" : "fill-muted-foreground"} />{i <= progress.stopIndex && <path d={`M${p.x - 5} ${p.y}l3 3 7-7`} fill="none" className="stroke-background" strokeWidth="3" />}{(i === 0 || i === 7) && <text x={p.x} y={p.y + 46} textAnchor={p.x < 600 ? "start" : "end"} className="fill-foreground text-[26px] font-semibold">{p.city} - {p.region}</text>}</g>)}
          </svg>
          <div className="demo-map-marker absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: position.x, top: position.y }}>
            <img src={trackingRedPin} alt="" aria-hidden="true" className="size-16 object-contain" draggable={false} />
          </div>
        </TransformComponent>
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Aumentar mapa" onClick={() => zoomIn((transform.current?.instance.state.scale ?? minimumScale) * 0.1, 250)}><Plus /></Button>
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Diminuir mapa" onClick={() => zoomOut((transform.current?.instance.state.scale ?? minimumScale) / 11, 250)}><Minus /></Button>
          <Button variant="ghost" size="icon" className="rounded-full bg-background shadow" aria-label="Centralizar encomenda simulada" onClick={() => { setFollowing(true); center(); }}><LocateFixed /></Button>
        </div>
      </>}
    </TransformWrapper>
    <span className="pointer-events-none absolute left-1/2 top-14 max-w-[70%] -translate-x-1/2 rounded bg-background px-2 py-0.5 text-center text-xs font-medium text-pix-text shadow-sm" role="status">{progress.city}{progress.completed && " · Percurso concluído"}</span>
    <span className="pointer-events-none absolute bottom-2 left-3 text-[10px] text-muted-foreground">Mapa demonstrativo · percurso ilustrativo</span>
  </div>;
}