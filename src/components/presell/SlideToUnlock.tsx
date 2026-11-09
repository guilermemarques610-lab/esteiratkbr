import { useRef, useState } from "react";
import { ChevronsRight } from "lucide-react";
import boxIcon from "@/assets/presell-box-icon.png";

const KNOB = 56;
const THRESHOLD = 0.9;

function vibrate(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
}

/** Requires a real, continuous drag gesture (trusted pointer events) to unlock. */
export function SlideToUnlock({
  onUnlock,
  disabled,
  label = "Arraste para liberar",
  doneLabel = "Desconto liberado!",
  ariaLabel = "Arraste para liberar seu desconto",
}: { onUnlock: () => void; disabled?: boolean; label?: string; doneLabel?: string; ariaLabel?: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; id: number } | null>(null);
  const lastStep = useRef(0);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  const max = () => Math.max(1, (trackRef.current?.clientWidth ?? 300) - KNOB - 8);
  const progress = Math.min(1, x / max());

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (disabled || done || !e.isTrusted) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX - x, id: e.pointerId };
    setDragging(true);
    vibrate(10);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current || start.current.id !== e.pointerId || done) return;
    const next = Math.min(max(), Math.max(0, e.clientX - start.current.x));
    setX(next);
    const step = Math.floor((next / max()) * 5);
    if (step > lastStep.current) vibrate(8);
    lastStep.current = step;
  }
  function up() {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (x / max() >= THRESHOLD) {
      setX(max());
      setDone(true);
      vibrate([30, 40, 60]);
      onUnlock();
    } else {
      setX(0);
      lastStep.current = 0;
    }
  }

  return (
    <div
      ref={trackRef}
      data-presell-slider
      role="slider"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`presell-slider ${done ? "is-done" : ""}`}
      style={{ "--p": progress } as React.CSSProperties}
    >
      <div className="presell-slider-fill" style={{ width: x + KNOB + 4 }} />
      <span className="presell-slider-label" style={{ opacity: done ? 1 : 1 - progress * 1.3 }}>
        {done ? doneLabel : <>{label} <ChevronsRight className="h-4 w-4" /></>}
      </span>
      <div
        data-presell-knob
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="presell-slider-knob"
        style={{ transform: `translateX(${x}px)`, transition: dragging ? "none" : "transform 300ms cubic-bezier(.2,.9,.3,1.2)" }}
      >
        <img src={boxIcon} alt="" aria-hidden draggable={false} className="presell-slider-knob-icon" />
      </div>
    </div>
  );
}

const COLORS = ["var(--primary)", "#facc15", "#22c55e", "#3b82f6", "#ec4899", "#f97316"];

export function Confetti() {
  const pieces = Array.from({ length: 70 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const dist = 90 + Math.random() * 180;
    return {
      i,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 80,
      rot: Math.random() * 720 - 360,
      size: 4 + Math.random() * 4,
      delay: Math.random() * 120,
      color: COLORS[i % COLORS.length],
      round: Math.random() > 0.5,
    };
  });
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      {pieces.map((p) => (
        <span
          key={p.i}
          className="presell-confetti"
          style={{
            width: p.size, height: p.size * (p.round ? 1 : 1.6), background: p.color,
            borderRadius: p.round ? "9999px" : "1px", animationDelay: `${p.delay}ms`,
            "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--rot": `${p.rot}deg`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
