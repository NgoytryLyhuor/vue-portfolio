import { Header } from "@/components/Brand";
import { ContactLinks } from "@/components/Contact";
import { CustomerFields, checkCustomer, focusFirstError, type CustomerDraft, type FieldErrors } from "@/components/CustomerFields";
import { PriceLine, PrintOptions } from "@/components/PrintOptions";
import { trpc } from "@/lib/trpc";
import * as AD from "@radix-ui/react-alert-dialog";
import { brand, type OrderStatus } from "@shared/brand.config";
import { choiceLine, formatDayTime, formatUSD, printById, type PrintChoice } from "@shared/pricing";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useRoute } from "wouter";

const STEPS: OrderStatus[] = ["received", "printing", "shipped"];

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="contour-margin min-h-screen bg-glacier text-slate">
      <Header
        tone="ink"
        right={
          <Link href="/" className="btn btn-line">
            <span className="md:hidden">Prints</span>
            <span className="hidden md:inline">All prints</span>
          </Link>
        }
      />
      <main className="mx-auto max-w-[1180px] px-5 pb-24 pt-28 md:px-10 md:pt-36">{children}</main>
    </div>
  );
}

export default function Status() {
  const [, params] = useRoute("/r/:token");
  const token = params?.token ?? "";
  const utils = trpc.useUtils();
  const q = trpc.orders.byToken.useQuery(
    { token },
    { enabled: token.length >= 10, refetchInterval: 30_000, retry: false, refetchOnWindowFocus: true },
  );
  const update = trpc.orders.updateByToken.useMutation({
    onSuccess: data => data && utils.orders.byToken.setData({ token }, data),
  });
  const cancel = trpc.orders.cancelByToken.useMutation({
    onSuccess: data => data && utils.orders.byToken.setData({ token }, data),
  });
  const [mode, setMode] = useState<"none" | "print" | "ship">("none");
  const [choice, setChoice] = useState<PrintChoice | null>(null);
  const [draft, setDraft] = useState<CustomerDraft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const o = q.data;

  if (q.isLoading) {
    return (
      <Shell>
        <div className="grid gap-10 md:grid-cols-[7fr_5fr]">
          <div className="aspect-[3/2] animate-pulse rounded-[6px] bg-slate/10" />
          <div className="space-y-4">
            <div className="h-16 w-2/3 animate-pulse rounded bg-slate/10" />
            <div className="h-6 w-full animate-pulse rounded bg-slate/10" />
          </div>
        </div>
      </Shell>
    );
  }

  if (!o) {
    return (
      <Shell>
        <div className="max-w-[640px]">
          <h1 className="display text-[52px] md:text-[80px]">We can't find that request.</h1>
          <p className="mt-5 text-slate/80 md:text-[20px]">
            Check that the whole link was copied. Wren can look it up by your email too.
          </p>
          <ContactLinks className="mt-8" subject="Finding my print request" />
        </div>
      </Shell>
    );
  }

  const p = printById(o.printId);
  const status = o.status as OrderStatus;
  const S = brand.statuses[status];
  const editable = status === "received";
  const stamps: Record<OrderStatus, Date | null> = {
    received: o.createdAt,
    printing: o.printingAt,
    shipped: o.shippedAt,
    cancelled: o.cancelledAt,
  };
  const reached = (s: OrderStatus) => STEPS.indexOf(s) <= STEPS.indexOf(status);
  const current: PrintChoice = { size: o.size, material: o.material, frame: o.frame } as PrintChoice;
  const ref = token.slice(0, 6).toUpperCase();
  const asDraft = (): CustomerDraft => ({
    name: o.name,
    email: o.email,
    phone: o.phone ?? "",
    address1: o.address1,
    address2: o.address2 ?? "",
    city: o.city,
    state: o.state,
    zip: o.zip,
    note: o.note ?? "",
  });

  async function savePrint() {
    if (!choice) return;
    try {
      await update.mutateAsync({ token, choice });
      setMode("none");
      toast.success("Print updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  }
  async function saveShip() {
    if (!draft) return;
    const r = checkCustomer(draft);
    if (!r.ok) {
      setErrors(r.errors);
      focusFirstError(r.errors, "s");
      return;
    }
    try {
      await update.mutateAsync({ token, customer: r.value });
      setMode("none");
      toast.success("Details updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  }
  async function doCancel() {
    try {
      await cancel.mutateAsync({ token });
      setMode("none");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not cancel");
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Copy the address from your browser bar to keep this page.");
    }
  }

  return (
    <Shell>
      <div className="grid gap-10 md:grid-cols-[7fr_5fr] md:gap-16">
        <div>
          {p && (
            <img
              src={p.image.large}
              alt={p.image.alt}
              className="block h-auto w-full rounded-[6px] shadow-[0_30px_60px_-30px_rgb(20_28_36/0.55)]"
            />
          )}
          <div className="mt-8">
            <h2 className="display text-[34px] md:text-[44px]">{o.printTitle}</h2>
            <p className="mt-2 text-slate/80">{choiceLine(o)}</p>
            <div className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <span className="nums text-[44px] font-medium leading-none">{formatUSD(o.priceCents)}</span>
              <span className="nums text-[20px] text-slate/80">
                No. {o.editionNo} of {p?.edition ?? "—"}
              </span>
            </div>
          </div>
        </div>

        <div>
          <p className="nums text-slate/70">Request {ref}</p>
          <h1 className="display mt-2 text-[64px] md:text-[88px]">{S.label}.</h1>
          <p className="mt-3 text-slate/85 md:text-[20px]">{S.line}</p>

          {status === "cancelled" ? (
            <p className="nums mt-8 text-slate/70">Cancelled {o.cancelledAt ? formatDayTime(o.cancelledAt) : ""}</p>
          ) : (
            <ol className="mt-10 space-y-0">
              {STEPS.map((s, i) => {
                const on = reached(s);
                const now = s === status;
                return (
                  <li key={s} className="relative flex gap-5 pb-8 last:pb-0">
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden
                        className="absolute left-[13px] top-8 h-[calc(100%-24px)] w-[2px]"
                        style={{ background: reached(STEPS[i + 1]) ? "var(--c-slate)" : "rgb(47 59 69 / 0.18)" }}
                      />
                    )}
                    <span
                      aria-hidden
                      className="relative mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      style={{
                        background: now ? "var(--c-alpenglow)" : on ? "var(--c-slate)" : "transparent",
                        border: on ? "none" : "2px solid rgb(47 59 69 / 0.25)",
                        boxShadow: now ? "0 0 0 6px color-mix(in oklab, var(--c-alpenglow) 28%, transparent)" : "none",
                      }}
                    >
                      {on && !now && <Check size={16} strokeWidth={2.4} color="var(--c-snow)" />}
                    </span>
                    <div>
                      <p className={`text-[20px] font-medium ${on ? "text-slate" : "text-slate/50"}`}>{brand.statuses[s].label}</p>
                      <p className="nums text-slate/70">{stamps[s] ? formatDayTime(stamps[s]!) : "—"}</p>
                      {s === "shipped" && o.trackingNumber && (
                        <p className="nums mt-1 text-[20px]">
                          {o.trackingCarrier} {o.trackingNumber}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {editable && (
            <div className="mt-10 rounded-[20px] bg-snow/70 p-6">
              <p className="text-[20px] font-medium">Paying</p>
              <p className="mt-2 text-slate/85">{brand.payment.detail}</p>
              <p className="nums mt-3">
                Venmo {brand.payment.venmo} · Zelle {brand.payment.zelle}
              </p>
            </div>
          )}

          <button type="button" className="btn btn-line mt-8" onClick={copyLink}>
            {copied ? <Check size={20} strokeWidth={1.8} /> : <Copy size={20} strokeWidth={1.6} />}
            {copied ? "Link copied" : "Copy this page's link"}
          </button>
        </div>
      </div>

      <div className="mt-16 grid gap-10 border-t border-slate/15 pt-12 md:grid-cols-[7fr_5fr] md:gap-16">
        <div>
          {mode === "print" && choice ? (
            <div className="space-y-8">
              <h3 className="display text-[36px]">Change the print</h3>
              <PrintOptions value={choice} onChange={setChoice} idPrefix="s-opt" disabled={update.isPending} />
              <PriceLine choice={choice} />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn btn-ink" onClick={savePrint} disabled={update.isPending}>
                  Save changes
                </button>
                <button type="button" className="btn btn-line" onClick={() => setMode("none")}>
                  Keep as is
                </button>
              </div>
            </div>
          ) : mode === "ship" && draft ? (
            <div className="space-y-8">
              <h3 className="display text-[36px]">Shipping and contact</h3>
              <CustomerFields value={draft} onChange={setDraft} errors={errors} prefix="s" />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn btn-ink" onClick={saveShip} disabled={update.isPending}>
                  Save details
                </button>
                <button type="button" className="btn btn-line" onClick={() => setMode("none")}>
                  Keep as is
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h3 className="display text-[36px]">Ships to</h3>
              <div className="mt-4 space-y-1 text-slate/85 md:text-[20px]">
                <p>{o.name}</p>
                <p>
                  {o.address1}
                  {o.address2 ? `, ${o.address2}` : ""}
                </p>
                <p>
                  {o.city}, {o.state} {o.zip}
                </p>
                <p className="pt-2">
                  {o.email}
                  {o.phone ? ` · ${o.phone}` : ""}
                </p>
                {o.note && <p className="pt-2 italic">“{o.note}”</p>}
              </div>
              {editable && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setChoice(current);
                      setMode("print");
                    }}
                  >
                    Change size or frame
                  </button>
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setDraft(asDraft());
                      setErrors({});
                      setMode("ship");
                    }}
                  >
                    Edit shipping
                  </button>
                  <AD.Root>
                    <AD.Trigger asChild>
                      <button type="button" className="btn btn-line text-[#a5483a]">
                        Cancel request
                      </button>
                    </AD.Trigger>
                    <AD.Portal>
                      <AD.Overlay className="fixed inset-0 z-50 bg-[rgb(20_28_36/0.4)]" />
                      <AD.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-[24px] bg-glacier p-7 text-slate shadow-2xl">
                        <AD.Title className="display text-[36px]">Cancel this request?</AD.Title>
                        <AD.Description className="mt-3 text-slate/85">
                          {o.printTitle}, {choiceLine(o)}. Nothing has been charged. Edition No. {o.editionNo} goes back to the studio.
                        </AD.Description>
                        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                          <AD.Action asChild>
                            <button type="button" className="btn btn-ink" onClick={doCancel}>
                              Cancel request
                            </button>
                          </AD.Action>
                          <AD.Cancel asChild>
                            <button type="button" className="btn btn-line">
                              Keep it
                            </button>
                          </AD.Cancel>
                        </div>
                      </AD.Content>
                    </AD.Portal>
                  </AD.Root>
                </div>
              )}
            </div>
          )}
        </div>
        <div>
          <h3 className="display text-[36px]">Talk to Wren</h3>
          <p className="mt-3 text-slate/80">
            {editable ? "Changes are open until printing starts." : brand.payment.shipping}
          </p>
          <ContactLinks
            className="mt-6"
            subject={`Print request ${ref}`}
            message={`Hi Wren, about my request ${ref} (${o.printTitle}).`}
          />
        </div>
      </div>
    </Shell>
  );
}
