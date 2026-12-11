import { useAuth } from "@/_core/hooks/useAuth";
import { Header } from "@/components/Brand";
import { Switch } from "@/components/ui/switch";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { brand, ORDER_STATUSES, type OrderStatus } from "@shared/brand.config";
import { choiceLine, formatDay, formatDayTime, formatTime, formatUSD, printById } from "@shared/pricing";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Order } from "../../../drizzle/schema";
import { toast } from "sonner";

type Tab = "orders" | "prints";
type Filter = "all" | OrderStatus;

const PILL: Record<OrderStatus, { bg: string; fg: string }> = {
  received: { bg: "color-mix(in oklab, var(--c-alpenglow) 30%, white)", fg: "#7a4127" },
  printing: { bg: "color-mix(in oklab, var(--c-glacier) 55%, var(--c-slate) 18%)", fg: "var(--c-slate)" },
  shipped: { bg: "color-mix(in oklab, var(--c-pine) 18%, white)", fg: "var(--c-pine)" },
  cancelled: { bg: "rgb(47 59 69 / 0.08)", fg: "rgb(47 59 69 / 0.7)" },
};

function Pill({ s }: { s: OrderStatus }) {
  return (
    <span className="inline-flex min-h-8 items-center rounded-full px-3 text-base font-medium" style={{ background: PILL[s].bg, color: PILL[s].fg }}>
      {brand.statuses[s].label}
    </span>
  );
}

function Frame({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-glacier text-slate">
      <Header tone="ink" right={right} />
      <main className="mx-auto max-w-[1320px] px-4 pb-20 pt-28 md:px-10">{children}</main>
    </div>
  );
}

export default function Admin() {
  const { user, loading, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex";
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  if (loading) {
    return (
      <Frame>
        <div className="h-14 w-64 animate-pulse rounded-xl bg-slate/10" />
      </Frame>
    );
  }

  if (!user) {
    return (
      <Frame>
        <div className="mx-auto mt-[12vh] max-w-[520px] text-center">
          <h1 className="display text-[56px] md:text-[72px]">Studio</h1>
          <p className="mt-3 text-slate/80">Orders and prints for {brand.name}.</p>
          <button type="button" className="btn btn-ink mt-8" onClick={() => startLogin()}>
            Sign in with Manus
          </button>
        </div>
      </Frame>
    );
  }

  if (!isAdmin) {
    return (
      <Frame
        right={
          <button type="button" className="btn btn-line" onClick={() => logout()}>
            Sign out
          </button>
        }
      >
        <div className="mx-auto mt-[12vh] max-w-[560px] text-center">
          <h1 className="display text-[48px] md:text-[60px]">This dashboard is for the studio owner.</h1>
          <p className="mt-4 text-slate/80">
            You are signed in as {user.name || user.email || "a guest"}. Ask the owner to give this account access.
          </p>
        </div>
      </Frame>
    );
  }

  return <Dashboard onSignOut={() => logout()} who={user.name || user.email || "Owner"} />;
}

function Dashboard({ onSignOut, who }: { onSignOut: () => void; who: string }) {
  const [tab, setTab] = useState<Tab>("orders");
  return (
    <Frame
      right={
        <div className="flex items-center gap-4">
          <span className="hidden text-slate/70 md:inline">{who}</span>
          <button type="button" className="btn btn-line" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[48px] md:text-[64px]">Studio</h1>
        <div role="tablist" className="flex gap-2 rounded-full bg-snow/70 p-1.5">
          {(["orders", "prints"] as Tab[]).map(t => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              className="btn min-w-[120px] capitalize"
              style={tab === t ? { background: "var(--c-slate)", color: "var(--c-snow)" } : undefined}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8">{tab === "orders" ? <Orders /> : <Prints />}</div>
    </Frame>
  );
}

function Orders() {
  const q = trpc.admin.orders.list.useQuery(undefined, { refetchInterval: 30_000 });
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const list = q.data ?? [];
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list.length };
    for (const s of ORDER_STATUSES) c[s] = list.filter(o => o.status === s).length;
    return c;
  }, [list]);
  const shown = filter === "all" ? list : list.filter(o => o.status === filter);
  const open = list.find(o => o.id === openId) ?? null;

  useEffect(() => {
    if (openId === null && shown.length && window.innerWidth >= 1024) setOpenId(shown[0].id);
  }, [shown, openId]);

  if (q.isLoading) return <div className="h-[420px] animate-pulse rounded-[24px] bg-snow/60" />;
  if (q.error) return <p className="text-[#a5483a]">{q.error.message}</p>;

  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">
        {(["all", ...ORDER_STATUSES] as Filter[]).map(f => (
          <button key={f} type="button" className="chip shrink-0" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : brand.statuses[f].label} <span className="nums ml-1 opacity-70">{counts[f]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_460px]">
        <ul className="overflow-hidden rounded-[24px] bg-snow/70">
          {shown.length === 0 && <li className="p-8 text-slate/70">Nothing here yet.</li>}
          {shown.map(o => {
            const p = printById(o.printId);
            const on = o.id === openId;
            return (
              <li key={o.id} className="border-b border-slate/10 last:border-0">
                <button
                  type="button"
                  className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors md:px-6"
                  style={{ background: on ? "color-mix(in oklab, var(--c-glacier) 70%, white)" : undefined }}
                  onClick={() => setOpenId(o.id)}
                >
                  {p && <img src={p.image.thumb} alt="" className="h-12 w-[72px] shrink-0 rounded-[6px] object-cover" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[18px] font-medium">{o.name}</span>
                    <span className="block truncate text-base text-slate/70">
                      {o.printTitle} · {choiceLine(o)}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right md:block">
                    <span className="nums block text-[18px] font-medium">{formatUSD(o.priceCents)}</span>
                    <span className="nums block text-base text-slate/60">{formatDay(o.createdAt)}</span>
                  </span>
                  <span className="shrink-0">
                    <Pill s={o.status as OrderStatus} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {open && (
          <div className="fixed inset-0 z-40 overflow-y-auto bg-glacier p-4 pt-6 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0">
            <OrderDetail key={open.id} order={open} onBack={() => setOpenId(null)} />
          </div>
        )}
      </div>
    </div>
  );
}

type AdminOrder = Order;

function OrderDetail({ order: o, onBack }: { order: AdminOrder; onBack: () => void }) {
  const utils = trpc.useUtils();
  const upd = trpc.admin.orders.update.useMutation({
    onSuccess: () => {
      utils.admin.orders.list.invalidate();
      utils.admin.prints.list.invalidate();
    },
  });
  const [carrier, setCarrier] = useState(o.trackingCarrier ?? brand.carriers[0]);
  const [number, setNumber] = useState(o.trackingNumber ?? "");
  const p = printById(o.printId);
  const s = o.status as OrderStatus;

  async function move(status: OrderStatus) {
    try {
      const patch: { id: number; status: OrderStatus; trackingCarrier?: string | null; trackingNumber?: string | null } = { id: o.id, status };
      if (status === "shipped" && number.trim()) {
        patch.trackingCarrier = carrier;
        patch.trackingNumber = number.trim();
      }
      await upd.mutateAsync(patch);
      toast.success(`Marked ${brand.statuses[status].label.toLowerCase()}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  }
  async function saveTracking() {
    try {
      await upd.mutateAsync({ id: o.id, trackingCarrier: number.trim() ? carrier : null, trackingNumber: number.trim() || null });
      toast.success("Tracking saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  }

  const next: { to: OrderStatus; label: string; primary?: boolean }[] =
    s === "received"
      ? [
          { to: "printing", label: "Paid, start printing", primary: true },
          { to: "cancelled", label: "Cancel" },
        ]
      : s === "printing"
        ? [
            { to: "shipped", label: "Mark shipped", primary: true },
            { to: "received", label: "Back to received" },
          ]
        : s === "shipped"
          ? [{ to: "printing", label: "Back to printing" }]
          : [{ to: "received", label: "Reopen" }];

  return (
    <article className="rounded-[24px] bg-snow/80 p-6 md:p-8 lg:sticky lg:top-28">
      <button type="button" className="btn btn-line btn-round mb-4 lg:hidden" aria-label="Back to orders" onClick={onBack}>
        <ArrowLeft size={22} strokeWidth={1.6} />
      </button>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="nums text-slate/60">
            {o.token.slice(0, 6).toUpperCase()} · {formatDay(o.createdAt)} · {formatTime(o.createdAt)}
          </p>
          <h2 className="display mt-1 text-[40px]">{o.name}</h2>
        </div>
        <Pill s={s} />
      </div>

      <div className="mt-6 flex gap-4">
        {p && <img src={p.image.thumb} alt="" className="h-[72px] w-[108px] shrink-0 rounded-[6px] object-cover" />}
        <div>
          <p className="text-[18px] font-medium">{o.printTitle}</p>
          <p className="text-slate/75">{choiceLine(o)}</p>
          <p className="nums mt-1">
            <span className="text-[24px] font-medium">{formatUSD(o.priceCents)}</span>
            <span className="ml-3 text-slate/70">
              No. {o.editionNo} of {p?.edition ?? "—"}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-1 text-slate/85">
        <p>
          <a className="underline decoration-1 underline-offset-4" href={`mailto:${o.email}`}>
            {o.email}
          </a>
          {o.phone && (
            <>
              {" · "}
              <a className="underline decoration-1 underline-offset-4" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}>
                {o.phone}
              </a>
            </>
          )}
        </p>
        <p>
          {o.address1}
          {o.address2 ? `, ${o.address2}` : ""}, {o.city}, {o.state} {o.zip}
        </p>
        {o.note && <p className="pt-2 italic">“{o.note}”</p>}
      </div>

      <div className="mt-6 space-y-1 text-base text-slate/65">
        {o.printingAt && <p className="nums">Printing since {formatDayTime(o.printingAt)}</p>}
        {o.shippedAt && <p className="nums">Shipped {formatDayTime(o.shippedAt)}</p>}
        {o.cancelledAt && <p className="nums">Cancelled {formatDayTime(o.cancelledAt)}</p>}
      </div>

      {(s === "printing" || s === "shipped") && (
        <div className="mt-6">
          <p className="label">Tracking</p>
          <div className="flex gap-2">
            <select className="field w-[120px] shrink-0 appearance-none" value={carrier} onChange={e => setCarrier(e.target.value)} aria-label="Carrier">
              {brand.carriers.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input className="field nums" value={number} onChange={e => setNumber(e.target.value)} placeholder="Tracking number" aria-label="Tracking number" />
          </div>
          {s === "shipped" && (
            <button type="button" className="btn btn-line mt-3" onClick={saveTracking} disabled={upd.isPending}>
              Save tracking
            </button>
          )}
        </div>
      )}

      <div className="mt-7 flex flex-wrap gap-3">
        {next.map(n => (
          <button
            key={n.to}
            type="button"
            className={`btn ${n.primary ? "btn-ink" : "btn-line"}`}
            onClick={() => move(n.to)}
            disabled={upd.isPending}
          >
            {n.label}
          </button>
        ))}
        <a className="btn btn-line" href={`/r/${o.token}`} target="_blank" rel="noreferrer">
          Customer page <ExternalLink size={18} strokeWidth={1.6} />
        </a>
      </div>
    </article>
  );
}

function Prints() {
  const q = trpc.admin.prints.list.useQuery();
  const utils = trpc.useUtils();
  const set = trpc.admin.prints.setAvailable.useMutation({
    onSuccess: () => {
      utils.admin.prints.list.invalidate();
      utils.shop.prints.invalidate();
    },
  });
  if (q.isLoading) return <div className="h-[420px] animate-pulse rounded-[24px] bg-snow/60" />;
  if (q.error) return <p className="text-[#a5483a]">{q.error.message}</p>;
  return (
    <ul className="overflow-hidden rounded-[24px] bg-snow/70">
      {(q.data ?? []).map(r => {
        const p = printById(r.id);
        return (
          <li key={r.id} className="flex flex-wrap items-center gap-4 border-b border-slate/10 px-4 py-5 last:border-0 md:flex-nowrap md:px-6">
            {p && <img src={p.image.thumb} alt="" className="h-16 w-24 shrink-0 rounded-[6px] object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[18px] font-medium">{r.title}</p>
              <p className="nums text-base text-slate/70">
                {r.sold} of {r.edition} sold · {r.open} open · next No. {r.nextEdition}
                {r.soldOut ? " · sold out" : ""}
              </p>
            </div>
            <p className="nums shrink-0 text-[20px] font-medium md:w-[140px] md:text-right">{formatUSD(r.revenueCents)}</p>
            <label className="flex min-h-14 shrink-0 items-center gap-3">
              <Switch
                checked={r.switchedOn}
                disabled={set.isPending}
                onCheckedChange={v => set.mutate({ printId: r.id, available: v })}
                aria-label={`Offer ${r.title}`}
              />
              <span className="w-[72px] text-base text-slate/75">{r.switchedOn ? "Offered" : "Paused"}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
