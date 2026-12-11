import { useEffect, useRef, useState } from "react";

type Props = {
  label: string;
  /** Called before charging starts; return false to refuse (e.g. form invalid). */
  canStart: () => boolean;
  onCharge?: (c: number) => void;
  onComplete: () => void;
  busy?: boolean;
  done?: boolean;
  /** Seconds to fill the ring. */
  duration?: number;
};

const R = 22;
const C = 2 * Math.PI * R;

/** Press and hold (pointer, Space or Enter). The ring fills; letting go early drains it. */
export function HoldButton({ label, canStart, onCharge, onComplete, busy, done, duration = 1.6 }: Props) {
  const [charge, setCharge] = useState(0);
  const holding = useRef(false);
  const value = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const fired = useRef(false);
  const locked = busy || done;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last.current) / 1000);
    last.current = now;
    const v = holding.current ? value.current + dt / duration : value.current - dt * 2.4;
    value.current = Math.max(0, Math.min(1, v));
    setCharge(value.current);
    onCharge?.(value.current);
    if (value.current >= 1 && !fired.current) {
      fired.current = true;
      holding.current = false;
      if (navigator.vibrate) navigator.vibrate(18);
      onComplete();
      return;
    }
    if (value.current > 0 || holding.current) raf.current = requestAnimationFrame(tick);
  }

  function begin() {
    if (locked || holding.current) return;
    if (!canStart()) return;
    fired.current = false;
    holding.current = true;
    last.current = performance.now();
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  }
  function end() {
    if (!holding.current) return;
    holding.current = false;
    if (!fired.current) {
      last.current = performance.now();
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(tick);
    }
  }

  // reset after a failed send
  useEffect(() => {
    if (!busy && !done && fired.current) {
      fired.current = false;
      value.current = 0;
      setCharge(0);
      onCharge?.(0);
    }
  }, [busy, done, onCharge]);

  const shown = done || busy ? 1 : charge;
  return (
    <button
      type="button"
      className="group relative flex min-h-[76px] w-full select-none items-center gap-4 rounded-full bg-slate pl-3 pr-8 text-left text-snow transition-transform active:scale-[0.99] disabled:opacity-60"
      style={{ touchAction: "none", WebkitUserSelect: "none" }}
      disabled={locked}
      aria-label={label}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={e => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={e => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          end();
        }
      }}
    >
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden className="shrink-0">
        <circle cx="28" cy="28" r={R} fill="none" stroke="rgb(246 247 248 / 0.22)" strokeWidth="3" />
        <circle
          cx="28"
          cy="28"
          r={R}
          fill="none"
          stroke="var(--c-alpenglow)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - shown)}
          transform="rotate(-90 28 28)"
        />
        <circle cx="28" cy="28" r={6 + shown * 7} fill="var(--c-alpenglow)" opacity={0.25 + shown * 0.75} />
      </svg>
      <span className="text-[19px] font-medium">{busy ? "Sending" : label}</span>
    </button>
  );
}
