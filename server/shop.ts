import { randomBytes } from "node:crypto";
import { and, desc, eq, max, ne, sql } from "drizzle-orm";
import { brand } from "@shared/brand.config";
import { printById, priceCents, type PrintChoice } from "@shared/pricing";
import { appMeta, orders, printSettings, type InsertOrder, type Order } from "../drizzle/schema";
import { getDb } from "./db";

export type Customer = {
  name: string;
  email: string;
  phone?: string | null;
  address1: string;
  address2?: string | null;
  city: string;
  state: string;
  zip: string;
  note?: string | null;
};

export class ShopError extends Error {
  constructor(
    public code: "not_found" | "unavailable" | "locked" | "no_db",
    message: string,
  ) {
    super(message);
  }
}

async function db() {
  const d = await getDb();
  if (!d) throw new ShopError("no_db", "The shop is offline for a moment. Please try again.");
  return d;
}

export function newToken() {
  return randomBytes(18).toString("base64url");
}

export async function availability() {
  const d = await db();
  const rows = await d.select().from(printSettings);
  const map = new Map(rows.map(r => [r.printId, r.available]));
  const edition = await d
    .select({ printId: orders.printId, top: max(orders.editionNo), n: sql<number>`count(*)` })
    .from(orders)
    .where(ne(orders.status, "cancelled"))
    .groupBy(orders.printId);
  const em = new Map(edition.map(r => [r.printId, { top: Number(r.top ?? 0), n: Number(r.n ?? 0) }]));
  return brand.prints.map(p => {
    const e = em.get(p.id) ?? { top: 0, n: 0 };
    const next = e.top + 1;
    const soldOut = next > p.edition;
    return {
      id: p.id,
      available: (map.get(p.id) ?? true) && !soldOut,
      switchedOn: map.get(p.id) ?? true,
      soldOut,
      nextEdition: Math.min(next, p.edition),
      sold: e.n,
      edition: p.edition,
    };
  });
}

export async function createOrder(printId: string, choice: PrintChoice, c: Customer) {
  const p = printById(printId);
  if (!p) throw new ShopError("not_found", "That print is not in the shop.");
  const avail = (await availability()).find(a => a.id === printId);
  if (!avail?.available) throw new ShopError("unavailable", "This print is not taking requests right now.");
  const d = await db();
  const token = newToken();
  const row: InsertOrder = {
    token,
    printId,
    printTitle: p.title,
    size: choice.size,
    material: choice.material,
    frame: choice.frame,
    priceCents: priceCents(choice),
    editionNo: avail.nextEdition,
    status: "received",
    name: c.name,
    email: c.email,
    phone: c.phone || null,
    address1: c.address1,
    address2: c.address2 || null,
    city: c.city,
    state: c.state,
    zip: c.zip,
    note: c.note || null,
  };
  await d.insert(orders).values(row);
  const saved = await byToken(token);
  if (!saved) throw new ShopError("not_found", "The request could not be saved.");
  return saved;
}

export async function byToken(token: string) {
  const d = await db();
  const r = await d.select().from(orders).where(eq(orders.token, token)).limit(1);
  return r[0] as Order | undefined;
}

export async function updateByToken(token: string, patch: { choice?: PrintChoice; customer?: Customer }) {
  const o = await byToken(token);
  if (!o) throw new ShopError("not_found", "We could not find that request.");
  if (o.status !== "received") throw new ShopError("locked", "This print is already on the printer, so it can no longer be changed here.");
  const set: Partial<InsertOrder> = {};
  if (patch.choice) {
    set.size = patch.choice.size;
    set.material = patch.choice.material;
    set.frame = patch.choice.frame;
    set.priceCents = priceCents(patch.choice);
  }
  if (patch.customer) {
    const c = patch.customer;
    Object.assign(set, {
      name: c.name,
      email: c.email,
      phone: c.phone || null,
      address1: c.address1,
      address2: c.address2 || null,
      city: c.city,
      state: c.state,
      zip: c.zip,
      note: c.note || null,
    });
  }
  const d = await db();
  await d.update(orders).set(set).where(and(eq(orders.token, token), eq(orders.status, "received")));
  return { before: o, after: (await byToken(token))! };
}

export async function cancelByToken(token: string) {
  const o = await byToken(token);
  if (!o) throw new ShopError("not_found", "We could not find that request.");
  if (o.status === "cancelled") return o;
  if (o.status !== "received") throw new ShopError("locked", "This print is already on the printer. Please contact Wren to change it.");
  const d = await db();
  await d
    .update(orders)
    .set({ status: "cancelled", cancelledAt: new Date() })
    .where(and(eq(orders.token, token), eq(orders.status, "received")));
  return (await byToken(token))!;
}

export async function listOrders() {
  const d = await db();
  return d.select().from(orders).orderBy(desc(orders.createdAt), desc(orders.id));
}

export async function adminUpdate(
  id: number,
  patch: { status?: Order["status"]; trackingCarrier?: string | null; trackingNumber?: string | null },
) {
  const d = await db();
  const cur = (await d.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
  if (!cur) throw new ShopError("not_found", "Order not found.");
  const set: Partial<InsertOrder> = {};
  if (patch.status && patch.status !== cur.status) {
    set.status = patch.status;
    const now = new Date();
    if (patch.status === "printing") set.printingAt = cur.printingAt ?? now;
    if (patch.status === "shipped") {
      set.shippedAt = now;
      set.printingAt = cur.printingAt ?? now;
    }
    if (patch.status === "cancelled") set.cancelledAt = now;
    if (patch.status === "received") {
      set.printingAt = null;
      set.shippedAt = null;
      set.cancelledAt = null;
    }
  }
  if (patch.trackingCarrier !== undefined) set.trackingCarrier = patch.trackingCarrier || null;
  if (patch.trackingNumber !== undefined) set.trackingNumber = patch.trackingNumber || null;
  if (Object.keys(set).length) await d.update(orders).set(set).where(eq(orders.id, id));
  return (await d.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
}

export async function setAvailable(printId: string, available: boolean) {
  if (!printById(printId)) throw new ShopError("not_found", "Unknown print.");
  const d = await db();
  await d.insert(printSettings).values({ printId, available }).onDuplicateKeyUpdate({ set: { available } });
}

export async function getMeta(key: string) {
  const d = await db();
  const r = await d.select().from(appMeta).where(eq(appMeta.key, key)).limit(1);
  return r[0]?.value ?? null;
}

export async function setMeta(key: string, value: string) {
  const d = await db();
  await d.insert(appMeta).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}

/** Plain-text summary used in owner notifications. */
export function orderSummary(o: Order) {
  const lines = [
    `${o.printTitle} — No. ${o.editionNo}`,
    `${o.size.replace("x", " × ")} in · ${o.material} · frame: ${o.frame}`,
    `Price: $${(o.priceCents / 100).toLocaleString("en-US")}`,
    `Customer: ${o.name} <${o.email}>${o.phone ? ` · ${o.phone}` : ""}`,
    `Ship to: ${o.address1}${o.address2 ? `, ${o.address2}` : ""}, ${o.city}, ${o.state} ${o.zip}`,
  ];
  if (o.note) lines.push(`Note: ${o.note}`);
  return lines.join("\n");
}
