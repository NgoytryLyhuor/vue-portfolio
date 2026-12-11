import { brand } from "@shared/brand.config";
import { formatUSD, priceCents, type PrintChoice } from "@shared/pricing";

type Props = {
  value: PrintChoice;
  onChange: (c: PrintChoice) => void;
  /** Disable everything (e.g. while saving). */
  disabled?: boolean;
  idPrefix?: string;
};

/** Size, material and frame. Chips are real radio groups for keyboard users. */
export function PrintOptions({ value, onChange, disabled, idPrefix = "opt" }: Props) {
  const set = (patch: Partial<PrintChoice>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-7">
      <fieldset disabled={disabled}>
        <legend id={`${idPrefix}-size`} className="label">
          Size, inches
        </legend>
        <div role="radiogroup" aria-labelledby={`${idPrefix}-size`} className="grid grid-cols-3 gap-2">
          {brand.sizes.map(s => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={value.size === s.id}
              className="chip nums"
              onClick={() => set({ size: s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend id={`${idPrefix}-mat`} className="label">
          Material
        </legend>
        <div role="radiogroup" aria-labelledby={`${idPrefix}-mat`} className="grid grid-cols-2 gap-2">
          {brand.materials.map(m => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={value.material === m.id}
              className="chip flex flex-col items-start justify-center gap-0.5 py-3 text-left"
              onClick={() => set({ material: m.id })}
            >
              <span>{m.label}</span>
              <span className="text-[15px] font-normal leading-snug opacity-75 md:text-base">{m.line}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend id={`${idPrefix}-frame`} className="label">
          Frame
        </legend>
        <div role="radiogroup" aria-labelledby={`${idPrefix}-frame`} className="grid grid-cols-2 gap-2">
          {brand.frames.map(f => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={value.frame === f.id}
              className="chip flex items-center gap-3 text-left"
              onClick={() => set({ frame: f.id })}
            >
              <span
                aria-hidden
                className="h-6 w-6 shrink-0 rounded-full"
                style={
                  f.swatch === "transparent"
                    ? { border: "1.5px dashed currentColor", opacity: 0.7 }
                    : { background: f.swatch, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.18)" }
                }
              />
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** The live price, big. */
export function PriceLine({ choice, tone = "ink" }: { choice: PrintChoice; tone?: "ink" | "light" }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className={`nums text-[44px] font-medium leading-none ${tone === "light" ? "text-snow" : "text-slate"}`}>
        {formatUSD(priceCents(choice))}
      </span>
      <span className={tone === "light" ? "text-snow/75" : "text-slate/70"}>free US shipping</span>
    </div>
  );
}

/**
 * The print at true scale above a sofa, so 12×18 and 40×60 feel different.
 * The photographs are landscape, so the long side is the width.
 */
export function SizePreview({ choice, thumb, className = "" }: { choice: PrintChoice; thumb: string; className?: string }) {
  const size = brand.sizes.find(s => s.id === choice.size) ?? brand.sizes[0];
  const frame = brand.frames.find(f => f.id === choice.frame);
  const ref = brand.scaleReference;
  const pw = Math.max(size.w, size.h);
  const ph = Math.min(size.w, size.h);
  const fw = frame && frame.id !== "none" ? 1.6 : 0;
  const W = 132;
  const H = 92;
  const floor = H - 4;
  const sofaH = 31;
  const sofaW = ref.widthIn;
  const sx = (W - sofaW) / 2;
  const sofaTop = floor - sofaH;
  const px = (W - pw) / 2;
  const py = sofaTop - 9 - ph;
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${size.label} in print above an ${ref.label}`}>
        <rect x="0" y="0" width={W} height={floor} fill="color-mix(in oklab, var(--c-glacier) 55%, white)" rx="2" />
        <line x1="0" y1={floor} x2={W} y2={floor} stroke="var(--c-slate)" strokeOpacity="0.25" strokeWidth="0.5" />
        {/* print */}
        {fw > 0 && (
          <rect
            x={px - fw}
            y={py - fw}
            width={pw + fw * 2}
            height={ph + fw * 2}
            fill={frame!.swatch}
            stroke="rgb(0 0 0 / 0.2)"
            strokeWidth="0.25"
          />
        )}
        <image href={thumb} x={px} y={py} width={pw} height={ph} preserveAspectRatio="xMidYMid slice" />
        {choice.material === "paper" && fw === 0 && (
          <rect x={px} y={py} width={pw} height={ph} fill="none" stroke="rgb(0 0 0 / 0.15)" strokeWidth="0.25" />
        )}
        <rect x={px} y={ph + py + fw} width={pw} height="1.2" fill="rgb(20 28 36 / 0.12)" />
        {/* sofa */}
        <g fill="var(--c-slate)" fillOpacity="0.82">
          <rect x={sx} y={sofaTop + 4} width={sofaW} height={sofaH - 9} rx="3.5" />
          <rect x={sx - 3} y={sofaTop + 11} width="8" height={sofaH - 15} rx="3" />
          <rect x={sx + sofaW - 5} y={sofaTop + 11} width="8" height={sofaH - 15} rx="3" />
          <rect x={sx + 4} y={floor - 5} width="2" height="5" />
          <rect x={sx + sofaW - 6} y={floor - 5} width="2" height="5" />
        </g>
      </svg>
      <figcaption className="mt-2 flex justify-between text-base text-slate/70">
        <span className="nums">
          {size.label} in{frame && frame.id !== "none" ? `, framed` : ""}
        </span>
        <span>{ref.label}</span>
      </figcaption>
    </figure>
  );
}
