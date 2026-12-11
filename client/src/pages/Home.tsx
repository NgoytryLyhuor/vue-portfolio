import { Header } from "@/components/Brand";
import { ContactLinks, StudioLines } from "@/components/Contact";
import { Hud, readoutsAt, type HudHandle } from "@/components/Hud";
import { OrderForm, type Selection } from "@/components/OrderForm";
import { PrintSheet } from "@/components/PrintSheet";
import { queryFlag, queryNumber, stillReason, useIsMobile } from "@/lib/mode";
import { trpc } from "@/lib/trpc";
import type { Stage, StageFrame } from "@/scene/stage";
import { brand } from "@shared/brand.config";
import { DEFAULT_CHOICE, formatUSD, fromPriceCents, type PrintChoice } from "@shared/pricing";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "wouter";

const N = brand.prints.length;
const PANEL = 496;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = () => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth") as ScrollBehavior;

export default function Home() {
  const mobile = useIsMobile();
  const [still, setStill] = useState(() => stillReason() !== null);
  const [ready, setReady] = useState(false);
  const posterOnly = queryFlag("poster");
  const fixedSeq = queryNumber("seq");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HudHandle>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const anchors = useRef<number[]>([]);
  const scrollSeq = useRef(0);

  const [hover, setHover] = useState(-1);
  const hoverRef = useRef(-1);
  const [sheet, setSheet] = useState(-1);
  const sheetMeta = useRef({ idx: -1, seq: 0, quietUntil: 0 });
  const [choice, setChoice] = useState<PrintChoice>(DEFAULT_CHOICE);
  const [selection, setSelection] = useState<Selection>({ printId: brand.prints[0].id, choice: DEFAULT_CHOICE });
  const avails = trpc.shop.prints.useQuery(undefined, { staleTime: 60_000, retry: 1 }).data;
  const [, navigate] = useLocation();

  /* ---------- scroll → seq ---------- */
  const measure = useCallback(() => {
    const vh = window.innerHeight;
    const a = [0];
    for (let k = 1; k <= N; k++) {
      const el = sectionRefs.current[k];
      if (!el) continue;
      const top = el.getBoundingClientRect().top + window.scrollY;
      a.push(top + (el.offsetHeight - vh) / 2);
    }
    const o = sectionRefs.current[N + 1];
    if (o) a.push(o.getBoundingClientRect().top + window.scrollY - vh * 0.35);
    anchors.current = a;
  }, []);

  const seqAt = useCallback((y: number) => {
    const a = anchors.current;
    if (a.length < 2 || y <= a[0]) return 0;
    for (let i = 0; i < a.length - 1; i++) {
      if (y < a[i + 1]) return i + (y - a[i]) / Math.max(1, a[i + 1] - a[i]);
    }
    return a.length - 1;
  }, []);

  /** Chapter copy and counters follow the camera (or the scroll before the scene is ready). */
  const paint = useCallback((seq: number) => {
    for (let k = 1; k <= N; k++) {
      const el = chapterRefs.current[k];
      if (!el) continue;
      const o = clamp01(1 - Math.abs(seq - k) * 2.3);
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(k - seq) * 36}px)`;
      el.style.visibility = o < 0.02 ? "hidden" : "visible";
    }
    hudRef.current?.set(seq);
  }, []);

  const closeSheet = useCallback(() => {
    setSheet(-1);
    sheetMeta.current.idx = -1;
    stageRef.current?.setFocus(-1, window.innerWidth < 768 ? 0 : PANEL);
  }, []);

  const onScroll = useCallback(() => {
    const s = seqAt(window.scrollY);
    scrollSeq.current = s;
    // the hero copy fades before it climbs into the top bar or the readouts
    const h = heroRef.current;
    if (h) {
      const o = clamp01(1 - window.scrollY / (window.innerHeight * 0.3));
      h.style.opacity = String(o);
      h.style.visibility = o < 0.02 ? "hidden" : "visible";
    }
    if (fixedSeq === null) stageRef.current?.setSeq(s);
    if (!stageRef.current || still) paint(s);
    const m = sheetMeta.current;
    if (m.idx >= 0 && performance.now() > m.quietUntil && Math.abs(s - m.seq) > 0.6) closeSheet();
  }, [seqAt, paint, closeSheet, fixedSeq, still]);

  useLayoutEffect(() => {
    measure();
    onScroll();
    const onResize = () => {
      measure();
      onScroll();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [measure, onScroll, mobile, still]);

  /* ---------- the scene (lazy) ---------- */
  const onFrame = useCallback(
    (f: StageFrame) => {
      paint(f.seq);
      const h = hoverRef.current;
      const tag = labelRef.current;
      if (!tag) return;
      const l = h >= 0 ? f.labels[h] : null;
      if (l && l.visible && sheetMeta.current.idx < 0) {
        tag.style.opacity = "1";
        tag.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -100%)`;
      } else {
        tag.style.opacity = "0";
      }
    },
    [paint],
  );

  const openSheet = useCallback((i: number) => {
    setSheet(i);
    sheetMeta.current = { idx: i, seq: scrollSeq.current, quietUntil: performance.now() + 900 };
    stageRef.current?.setFocus(i, window.innerWidth < 768 ? 0 : PANEL);
  }, []);
  const openRef = useRef(openSheet);
  openRef.current = openSheet;

  useEffect(() => {
    if (still) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let stage: Stage | null = null;
    import("@/scene/stage")
      .then(({ createStage }) =>
        createStage({
          canvas,
          mobile: window.innerWidth < 768,
          onReady: () => {
            if (!disposed) setReady(true);
          },
          onFail: reason => {
            console.warn("[scene] still mode:", reason);
            if (!disposed) setStill(true);
          },
          onFrame,
          onHover: i => {
            hoverRef.current = i;
            setHover(i);
          },
          onPick: i => openRef.current(i),
        }),
      )
      .then(s => {
        if (disposed) {
          s.dispose();
          return;
        }
        stage = s;
        stageRef.current = s;
        s.setSeq(fixedSeq ?? scrollSeq.current, true);
      })
      .catch(err => {
        console.warn("[scene] still mode:", err);
        if (!disposed) setStill(true);
      });
    return () => {
      disposed = true;
      stage?.dispose();
      stageRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  /* ---------- actions ---------- */
  const step = (dir: -1 | 1) => {
    const j = (sheet + dir + N) % N;
    setSheet(j);
    sheetMeta.current = { idx: j, seq: j + 1, quietUntil: performance.now() + 900 };
    stageRef.current?.setFocus(j, mobile ? 0 : PANEL);
    const a = anchors.current[j + 1];
    if (a !== undefined) window.scrollTo({ top: a, behavior: "instant" as ScrollBehavior });
  };

  const goOrder = () => sectionRefs.current[N + 1]?.scrollIntoView({ behavior: smooth(), block: "start" });

  const request = () => {
    const p = brand.prints[sheet];
    if (p) setSelection({ printId: p.id, choice });
    closeSheet();
    setTimeout(goOrder, 60);
  };

  const onSent = (token: string) => {
    stageRef.current?.setDawn(true);
    setTimeout(() => navigate(`/r/${token}`), 1500);
  };
  const onCharge = useCallback((c: number) => stageRef.current?.setCharge(c), []);

  useEffect(() => {
    document.documentElement.style.background = "var(--c-night)";
    return () => {
      document.documentElement.style.background = "";
    };
  }, []);

  const from = formatUSD(fromPriceCents());
  const poster = mobile ? brand.scene.poster.mobile : brand.scene.poster.desktop;
  const hidden = posterOnly ? "invisible" : "";

  return (
    <div className={`relative min-h-screen bg-night text-snow ${ready && !still ? "gl-ready" : ""}`}>
      <div className="scene-poster" style={{ backgroundImage: `url(${poster})` }} aria-hidden />
      {!still && <canvas ref={canvasRef} className="scene-canvas" aria-hidden />}
      {!posterOnly && <div className="scene-veil" aria-hidden />}

      <div className={hidden}>
        <Header
          tone="light"
          right={
            <button type="button" className="btn btn-glass" onClick={goOrder}>
              {mobile ? "Order" : "Request a print"}
            </button>
          }
        />
        {!still && !posterOnly && (
          <div className={`transition-opacity duration-300 ${mobile && sheet >= 0 ? "opacity-0" : ""}`}>
            <Hud ref={hudRef} mobile={mobile} />
          </div>
        )}
        {!still && (
          <div
            ref={labelRef}
            aria-hidden
            className="glass-dark pointer-events-none fixed left-0 top-0 z-20 rounded-full px-5 py-3 text-lg transition-opacity duration-200"
            style={{ opacity: 0 }}
          >
            {hover >= 0 ? brand.prints[hover].title : ""}
          </div>
        )}
      </div>

      <main className={`relative z-10 ${hidden}`} data-sheet={sheet >= 0 ? "open" : undefined}>
        {/* hero */}
        <section
          ref={el => {
            sectionRefs.current[0] = el;
          }}
          className="relative flex min-h-[100svh] items-end px-5 pb-[max(40px,env(safe-area-inset-bottom))] md:items-center md:px-10 md:pb-0"
        >
          <div ref={heroRef} className="on-scene max-w-[640px] md:mt-[10vh]">
            <h1 className="display text-[54px] md:text-[112px]">{brand.hero.headline}</h1>
            <p className="mt-5 max-w-[30ch] text-[17px] text-snow/90 md:mt-7 md:max-w-[40ch] md:text-[21px]">{brand.hero.sub}</p>
            <div className="mt-8 flex flex-col gap-3 md:mt-10 md:flex-row md:items-center md:gap-6">
              <button
                type="button"
                className="btn btn-glow w-full md:w-auto"
                onClick={() => sectionRefs.current[1]?.scrollIntoView({ behavior: smooth(), block: "center" })}
              >
                {brand.hero.cta}
              </button>
              <span className="nums text-center text-snow/85 md:text-left">Prints from {from}</span>
            </div>
          </div>
        </section>

        {/* one chapter per location */}
        {brand.prints.map((p, i) => {
          const k = i + 1;
          const r = readoutsAt(k);
          const a = avails?.find(x => x.id === p.id);
          const edition = a?.soldOut ? "Sold out" : `Edition of ${p.edition}`;
          if (still) {
            return (
              <section
                key={p.id}
                id={p.id}
                ref={el => {
                  sectionRefs.current[k] = el;
                }}
                className="relative px-5 py-16 md:px-10 md:py-28"
                style={{ background: "rgb(20 28 36 / 0.9)" }}
              >
                <div className="mx-auto grid max-w-[1320px] items-center gap-8 md:grid-cols-[7fr_5fr] md:gap-16">
                  <button
                    type="button"
                    className="block overflow-hidden rounded-[6px]"
                    onClick={() => openSheet(i)}
                    aria-label={`${p.title}, sizes and prices`}
                  >
                    <img src={mobile ? p.image.small : p.image.large} alt={p.image.alt} className="block h-auto w-full" loading="lazy" />
                  </button>
                  <div>
                    <h2 className="display text-[40px] md:text-[60px]">{p.headline}</h2>
                    <p className="mt-4 text-snow/85 md:text-[20px]">{p.line}</p>
                    <dl className="mt-8 grid grid-cols-2 gap-6">
                      <div>
                        <dt className="text-base text-snow/75">ft elevation</dt>
                        <dd className="nums text-[40px] font-light leading-tight">{r.elevation}</dd>
                      </div>
                      <div>
                        <dt className="text-base text-snow/75">trail miles</dt>
                        <dd className="nums text-[40px] font-light leading-tight">{r.trail}</dd>
                      </div>
                      <div>
                        <dt className="text-base text-snow/75">air</dt>
                        <dd className="nums text-[40px] font-light leading-tight">{r.temp}°F</dd>
                      </div>
                      <div>
                        <dt className="text-base text-snow/75">{r.date}</dt>
                        <dd className="nums text-[40px] font-light leading-tight">{r.light}</dd>
                      </div>
                    </dl>
                    <p className="mt-8 text-snow/85">
                      {p.title} · {edition}
                    </p>
                    <button type="button" className="btn btn-glow mt-5 w-full md:w-auto" onClick={() => openSheet(i)}>
                      Sizes &amp; prices
                    </button>
                  </div>
                </div>
              </section>
            );
          }
          return (
            <section
              key={p.id}
              id={p.id}
              ref={el => {
                sectionRefs.current[k] = el;
              }}
              className="relative"
              style={{ height: mobile ? "170svh" : "190vh" }}
            >
              {/* the copy stays put on screen and only fades with the camera, so it never climbs into the top bar or the readouts */}
              <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div
                  ref={el => {
                    chapterRefs.current[k] = el;
                  }}
                  className="chapter-copy on-scene pointer-events-auto absolute inset-x-5 bottom-[max(36px,env(safe-area-inset-bottom))] will-change-[opacity,transform] md:bottom-[13vh] md:left-10 md:right-auto md:w-[560px]"
                  style={{ opacity: 0, visibility: "hidden" }}
                >
                  <h2 className="display text-[40px] md:text-[72px]">{p.headline}</h2>
                  <p className="mt-3 text-[16px] text-snow/90 md:mt-5 md:text-[20px]">{p.line}</p>
                  <p className="mt-4 text-snow/85 md:mt-6">
                    {p.title} · {edition}
                  </p>
                  <button type="button" className="btn btn-glow mt-5 w-full md:w-auto" onClick={() => openSheet(i)}>
                    Sizes &amp; prices
                  </button>
                </div>
              </div>
            </section>
          );
        })}

        {/* order */}
        <section
          id="order"
          ref={el => {
            sectionRefs.current[N + 1] = el;
          }}
          className="relative px-4 pb-24 pt-[18vh] md:px-10 md:pb-32 md:pt-[26vh]"
        >
          <div className="mx-auto flex max-w-[1320px] flex-col gap-10 md:flex-row md:items-start md:justify-between">
            <div className="on-scene px-1 md:sticky md:top-[24vh] md:max-w-[460px] md:px-0">
              <h2 className="display text-[52px] md:text-[96px]">{brand.order.headline}</h2>
              <p className="mt-5 text-snow/90 md:text-[20px]">{brand.order.line}</p>
            </div>
            <div className="glass w-full rounded-[28px] p-5 md:w-[600px] md:p-10" data-ui>
              <OrderForm selection={selection} onSelection={setSelection} avails={avails} onCharge={onCharge} onSent={onSent} />
            </div>
          </div>
        </section>

        <footer className="glass-dark relative border-x-0 border-b-0 px-5 py-14 md:px-10">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="space-y-5">
              <p className="display text-[34px]">Questions before you choose?</p>
              <ContactLinks tone="light" subject="A question about a print" />
            </div>
            <div className="md:text-right">
              <StudioLines tone="light" />
              <p className="mt-4 text-snow/60">
                © {new Date().getFullYear()} {brand.name}
              </p>
            </div>
          </div>
        </footer>
      </main>

      <PrintSheet
        index={sheet}
        mobile={mobile}
        choice={choice}
        avail={sheet >= 0 ? avails?.find(a => a.id === brand.prints[sheet].id) : undefined}
        onChoice={setChoice}
        onClose={closeSheet}
        onStep={step}
        onRequest={request}
      />
    </div>
  );
}
