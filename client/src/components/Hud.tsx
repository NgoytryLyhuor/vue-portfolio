import { brand } from "@shared/brand.config";
import { useImperativeHandle, useRef } from "react";

/** Readouts per seq: 0 = trailhead, 1..N = prints, N+1 = order (same as the last stop). */
const STOPS = [
  brand.hero.start,
  ...brand.prints.map(p => p.readouts),
  brand.prints[brand.prints.length - 1].readouts,
];

const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function readoutsAt(seq: number) {
  const s = Math.max(0, Math.min(STOPS.length - 1, seq));
  const i = Math.min(STOPS.length - 2, Math.floor(s));
  const f = s - i;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const near = f < 0.5 ? a : b;
  return {
    elevation: int.format(Math.round(a.elevationFt + (b.elevationFt - a.elevationFt) * f)),
    trail: one.format(a.trailMi + (b.trailMi - a.trailMi) * f),
    temp: int.format(Math.round(a.tempF + (b.tempF - a.tempF) * f)),
    light: near.light,
    date: near.date,
  };
}

export type HudHandle = { set(seq: number): void };

type Props = { ref?: React.Ref<HudHandle>; mobile: boolean };

/** Live counters that follow the camera. Updated imperatively every frame (no re-render). */
export function Hud({ ref, mobile }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const el = {
    elevation: useRef<HTMLSpanElement>(null),
    trail: useRef<HTMLSpanElement>(null),
    temp: useRef<HTMLSpanElement>(null),
    light: useRef<HTMLSpanElement>(null),
    date: useRef<HTMLSpanElement>(null),
  };
  const lastSeq = useRef(-1);
  const first = readoutsAt(0);

  useImperativeHandle(ref, () => ({
    set(seq: number) {
      if (Math.abs(seq - lastSeq.current) < 0.0005) return;
      lastSeq.current = seq;
      const r = readoutsAt(seq);
      (Object.keys(el) as (keyof typeof el)[]).forEach(k => {
        const node = el[k].current;
        if (node && node.textContent !== r[k]) node.textContent = r[k];
      });
      const N = brand.prints.length;
      const o = Math.max(0, Math.min(1, (N + 0.55 - seq) / 0.3));
      if (root.current) {
        root.current.style.opacity = String(o);
        root.current.style.visibility = o < 0.02 ? "hidden" : "visible";
      }
    },
  }));

  if (mobile) {
    return (
      <div
        ref={root}
        aria-hidden
        className="on-scene pointer-events-none fixed inset-x-0 z-20 grid grid-cols-2 gap-x-6 px-5 transition-opacity"
        style={{ top: "calc(88px + env(safe-area-inset-top))" }}
      >
        <div>
          <span ref={el.elevation} className="nums block text-[40px] font-light leading-none">
            {first.elevation}
          </span>
          <span className="mt-1 block text-base text-snow/80">ft elevation</span>
        </div>
        <div>
          <span ref={el.trail} className="nums block text-[40px] font-light leading-none">
            {first.trail}
          </span>
          <span className="mt-1 block text-base text-snow/80">trail miles</span>
        </div>
        <p className="nums col-span-2 mt-3 text-base text-snow/80">
          <span ref={el.temp}>{first.temp}</span>°F · <span ref={el.light}>{first.light}</span>
          <span className="hidden" ref={el.date} />
        </p>
      </div>
    );
  }

  const Item = ({ r, value, label }: { r: React.RefObject<HTMLSpanElement | null>; value: string; label: string }) => (
    <div>
      <span ref={r} className="nums block text-[48px] font-light leading-none">
        {value}
      </span>
      <span className="mt-2 block text-base text-snow/80">{label}</span>
    </div>
  );

  return (
    <div
      ref={root}
      aria-hidden
      className="on-scene pointer-events-none fixed right-10 top-1/2 z-20 w-[230px] -translate-y-1/2 space-y-8 text-right"
    >
      <Item r={el.elevation} value={first.elevation} label="ft elevation" />
      <Item r={el.trail} value={first.trail} label="trail miles" />
      <div>
        <span className="nums block text-[48px] font-light leading-none">
          <span ref={el.temp}>{first.temp}</span>°F
        </span>
        <span className="mt-2 block text-base text-snow/80">air</span>
      </div>
      <div>
        <span ref={el.light} className="nums block whitespace-nowrap text-[40px] font-light leading-none">
          {first.light}
        </span>
        <span ref={el.date} className="mt-2 block min-h-[1.5em] text-base text-snow/80">
          {first.date}
        </span>
      </div>
    </div>
  );
}
