import { brand } from "@shared/brand.config";
import type { PrintChoice } from "@shared/pricing";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Drawer } from "vaul";
import { formatUSD, priceCents } from "@shared/pricing";
import { PrintOptions, SizePreview } from "./PrintOptions";

export type Avail = {
  id: string;
  available: boolean;
  switchedOn: boolean;
  soldOut: boolean;
  nextEdition: number;
  edition: number;
};

type Props = {
  index: number;
  mobile: boolean;
  choice: PrintChoice;
  avail?: Avail;
  onChoice: (c: PrintChoice) => void;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
  onRequest: () => void;
};

export function editionLine(p: { edition: number }, a?: Avail) {
  if (!a) return `Edition of ${p.edition}`;
  if (a.soldOut) return `Edition of ${p.edition}, sold out`;
  if (!a.switchedOn) return `Not offered right now`;
  return `No. ${a.nextEdition} of ${p.edition}`;
}

function Body({ index, choice, avail, onChoice, mobile }: Props) {
  const p = brand.prints[index];
  const ok = avail ? avail.available : true;
  return (
    <div className="space-y-8">
      <div>
        <p className="text-slate/75">{p.place}</p>
        <p className="nums mt-3 text-[20px] font-medium text-slate">{editionLine(p, avail)}</p>
      </div>
      <PrintOptions value={choice} onChange={onChoice} disabled={!ok} idPrefix={`sheet-${mobile ? "m" : "d"}`} />
      <SizePreview choice={choice} thumb={p.image.thumb} />
      <p className="pb-2 text-slate/75">
        {brand.payment.summary} {brand.payment.leadTime}
      </p>
    </div>
  );
}

/** Price and the one action stay in reach while the options scroll. */
function Footer({ index, choice, avail, onRequest, mobile }: Props) {
  const p = brand.prints[index];
  const ok = avail ? avail.available : true;
  return (
    <div
      className={`shrink-0 border-t border-slate/10 ${mobile ? "px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4" : "px-8 pb-7 pt-5"}`}
    >
      <div className="flex items-center gap-5">
        <div className="shrink-0">
          <p className="nums text-[40px] font-medium leading-none text-slate">{formatUSD(priceCents(choice))}</p>
          <p className="mt-2 text-slate/70">free US shipping</p>
        </div>
        <button type="button" className="btn btn-glow min-w-0 flex-1" onClick={onRequest} disabled={!ok}>
          {ok ? (mobile ? "Request" : "Request this print") : editionLine(p, avail)}
        </button>
      </div>
    </div>
  );
}

function Steps({ onStep, onClose }: Pick<Props, "onStep" | "onClose">) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn btn-line btn-round" aria-label="Previous print" onClick={() => onStep(-1)}>
        <ArrowLeft size={22} strokeWidth={1.6} />
      </button>
      <button type="button" className="btn btn-line btn-round" aria-label="Next print" onClick={() => onStep(1)}>
        <ArrowRight size={22} strokeWidth={1.6} />
      </button>
      <button type="button" className="btn btn-line btn-round ml-auto" aria-label="Close" onClick={onClose}>
        <X size={22} strokeWidth={1.6} />
      </button>
    </div>
  );
}

/** Desktop: a glass panel on the right; the plate stays in view on the left. */
export function PrintSheet(props: Props) {
  const open = props.index >= 0;
  const p = open ? brand.prints[props.index] : null;

  if (props.mobile) {
    return (
      <Drawer.Root open={open} onOpenChange={o => !o && props.onClose()} modal={false} noBodyStyles shouldScaleBackground={false}>
        <Drawer.Portal>
          <Drawer.Content
            data-ui
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[66svh] flex-col rounded-t-[28px] outline-none"
            style={{
              background: "color-mix(in oklab, var(--c-glacier) 94%, white)",
              boxShadow: "0 -20px 60px -24px rgb(10 16 22 / 0.5)",
            }}
          >
            <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-slate/25" aria-hidden />
            {p && (
              <>
                <div className="shrink-0 px-5 pb-3 pt-3">
                  <Steps onStep={props.onStep} onClose={props.onClose} />
                  <Drawer.Title className="display mt-4 text-[32px] text-slate">{p.title}</Drawer.Title>
                  <Drawer.Description className="sr-only">Choose a size, material and frame.</Drawer.Description>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
                  <Body {...props} />
                </div>
                <Footer {...props} />
              </>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <aside
      data-ui
      role="dialog"
      aria-modal="false"
      aria-label={p ? p.title : "Print"}
      aria-hidden={!open}
      className="glass fixed bottom-4 right-4 top-4 z-40 flex w-[480px] flex-col overflow-hidden rounded-[28px] transition-[transform,opacity] duration-500"
      style={{
        transform: open ? "translateX(0)" : "translateX(calc(100% + 32px))",
        opacity: open ? 1 : 0,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        background: "color-mix(in oklab, var(--c-glacier) 90%, transparent)",
        pointerEvents: open ? "auto" : "none",
      }}
    >
      {p && (
        <>
          <div className="shrink-0 px-8 pb-4 pt-7">
            <Steps onStep={props.onStep} onClose={props.onClose} />
            <h2 className="display mt-6 text-[44px] text-slate">{p.title}</h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-6">
            <Body {...props} />
          </div>
          <Footer {...props} />
        </>
      )}
    </aside>
  );
}
