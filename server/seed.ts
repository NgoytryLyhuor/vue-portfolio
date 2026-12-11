/**
 * Sample orders so the dashboard and status pages look alive in a fresh copy.
 * Runs once at server start: only when the orders table is empty and the
 * "sample-seeded" marker is not set. Clearing the orders later does not bring them back.
 * All people, emails, phones and addresses are fictional.
 */
import { brand } from "@shared/brand.config";
import { priceCents, type PrintChoice } from "@shared/pricing";
import { orders, type InsertOrder } from "../drizzle/schema";
import { getDb } from "./db";
import { getMeta, newToken, setMeta } from "./shop";

type Sample = {
  print: string;
  choice: PrintChoice;
  status: InsertOrder["status"];
  daysAgo: number;
  name: string;
  email: string;
  phone?: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  note?: string;
  tracking?: [string, string];
};

const SAMPLES: Sample[] = [
  { print: "hollowell-lake", choice: { size: "30x45", material: "metal", frame: "none" }, status: "shipped", daysAgo: 44, name: "Maya Okafor", email: "maya.okafor@example.com", phone: "(555) 010-0187", address1: "2231 SE Clinton St", city: "Portland", state: "OR", zip: "97202", tracking: ["UPS", "1Z84W2E70392416655"] },
  { print: "tamarack-ridge", choice: { size: "24x36", material: "paper", frame: "black-ash" }, status: "shipped", daysAgo: 39, name: "Daniel Reyes", email: "d.reyes@example.com", phone: "(555) 010-0133", address1: "1480 Gaylord St", address2: "Apt 3", city: "Denver", state: "CO", zip: "80206", tracking: ["FedEx", "771943058812"] },
  { print: "stillwater-bend", choice: { size: "20x30", material: "paper", frame: "natural-oak" }, status: "shipped", daysAgo: 33, name: "Hannah Brooks", email: "hannah.brooks@example.com", address1: "612 S 5th St W", city: "Missoula", state: "MT", zip: "59801", tracking: ["USPS", "9405511899223197428490"] },
  { print: "ptarmigan-saddle", choice: { size: "40x60", material: "metal", frame: "none" }, status: "shipped", daysAgo: 27, name: "Grace Kim", email: "grace.kim@example.com", phone: "(555) 010-0164", address1: "355 Frederick St", city: "San Francisco", state: "CA", zip: "94117", note: "Please call before delivery, the building has no lobby.", tracking: ["UPS", "1Z84W2E70392418871"] },
  { print: "larch-basin", choice: { size: "16x24", material: "paper", frame: "white-maple" }, status: "shipped", daysAgo: 21, name: "Owen Harper", email: "owen.harper@example.com", address1: "2047 W Concord Pl", city: "Chicago", state: "IL", zip: "60647", tracking: ["FedEx", "771943061190"] },
  { print: "tamarack-ridge", choice: { size: "30x45", material: "metal", frame: "none" }, status: "cancelled", daysAgo: 16, name: "Ben Adler", email: "ben.adler@example.com", address1: "88 Prospect Park W", address2: "Apt 5B", city: "Brooklyn", state: "NY", zip: "11215", note: "Ordered the wrong size, will reorder." },
  { print: "hollowell-lake", choice: { size: "24x36", material: "paper", frame: "natural-oak" }, status: "printing", daysAgo: 12, name: "Elena Petrova", email: "elena.petrova@example.com", phone: "(555) 010-0119", address1: "1717 N 13th St", city: "Boise", state: "ID", zip: "83702" },
  { print: "ptarmigan-saddle", choice: { size: "20x30", material: "paper", frame: "black-ash" }, status: "printing", daysAgo: 10, name: "Ruth Calloway", email: "ruth.calloway@example.com", address1: "940 E 2nd Ave", city: "Salt Lake City", state: "UT", zip: "84103", note: "It's a gift. No invoice in the box, please." },
  { print: "stillwater-bend", choice: { size: "40x60", material: "metal", frame: "none" }, status: "printing", daysAgo: 8, name: "Marcus Bell", email: "marcus.bell@example.com", phone: "(555) 010-0152", address1: "4105 Avenue G", city: "Austin", state: "TX", zip: "78751" },
  { print: "larch-basin", choice: { size: "24x36", material: "metal", frame: "none" }, status: "printing", daysAgo: 6, name: "Lucia Moreno", email: "lucia.moreno@example.com", address1: "522 Agua Fria St", city: "Santa Fe", state: "NM", zip: "87501" },
  { print: "tamarack-ridge", choice: { size: "40x60", material: "paper", frame: "black-ash" }, status: "received", daysAgo: 3, name: "Jonah Fields", email: "jonah.fields@example.com", phone: "(555) 010-0171", address1: "330 E Kelly Ave", city: "Jackson", state: "WY", zip: "83001", note: "For a cabin wall that faces west. Is the 40 × 60 too big for an 8 ft wall?" },
  { print: "hollowell-lake", choice: { size: "16x24", material: "paper", frame: "white-maple" }, status: "received", daysAgo: 2, name: "Priya Shah", email: "priya.shah@example.com", address1: "4427 Fremont Ave N", city: "Seattle", state: "WA", zip: "98103" },
  { print: "stillwater-bend", choice: { size: "24x36", material: "paper", frame: "none" }, status: "received", daysAgo: 1, name: "Tom Lindqvist", email: "tom.lindqvist@example.com", phone: "(555) 010-0128", address1: "3318 Bryant Ave S", city: "Minneapolis", state: "MN", zip: "55408" },
  { print: "ptarmigan-saddle", choice: { size: "12x18", material: "paper", frame: "natural-oak" }, status: "received", daysAgo: 0, name: "Sam Whitaker", email: "sam.whitaker@example.com", address1: "715 S Willson Ave", city: "Bozeman", state: "MT", zip: "59715", note: "Happy to pick it up at the studio." },
];

const MARKER = "sample-seeded";

export async function seedIfEmpty() {
  const d = await getDb();
  if (!d) return;
  try {
    if (await getMeta(MARKER)) return;
    const existing = await d.select({ id: orders.id }).from(orders).limit(1);
    if (existing.length) {
      await setMeta(MARKER, "skipped: table had orders");
      return;
    }
    const edition = new Map<string, number>();
    const now = Date.now();
    const rows: InsertOrder[] = SAMPLES.map((s, i) => {
      const p = brand.prints.find(x => x.id === s.print) ?? brand.prints[0];
      const n = (edition.get(p.id) ?? 0) + 1;
      if (s.status !== "cancelled") edition.set(p.id, n);
      const created = new Date(now - s.daysAgo * 86400000 - (i % 5) * 3600000 - 2.5 * 3600000);
      const printing = s.status === "printing" || s.status === "shipped" ? new Date(created.getTime() + 1.6 * 86400000) : null;
      const shipped = s.status === "shipped" ? new Date(created.getTime() + 11 * 86400000) : null;
      return {
        token: newToken(),
        printId: p.id,
        printTitle: p.title,
        size: s.choice.size,
        material: s.choice.material,
        frame: s.choice.frame,
        priceCents: priceCents(s.choice),
        editionNo: n,
        status: s.status,
        name: s.name,
        email: s.email,
        phone: s.phone ?? null,
        address1: s.address1,
        address2: s.address2 ?? null,
        city: s.city,
        state: s.state,
        zip: s.zip,
        note: s.note ?? null,
        trackingCarrier: s.tracking?.[0] ?? null,
        trackingNumber: s.tracking?.[1] ?? null,
        createdAt: created,
        printingAt: printing,
        shippedAt: shipped,
        cancelledAt: s.status === "cancelled" ? new Date(created.getTime() + 0.4 * 86400000) : null,
      };
    });
    await d.insert(orders).values(rows);
    await setMeta(MARKER, new Date().toISOString());
    console.log(`[seed] inserted ${rows.length} sample orders`);
  } catch (e) {
    console.warn("[seed] skipped:", e);
  }
}
