import { brand, type FrameId, type MaterialId, type SizeId } from "./brand.config";

export const SIZE_IDS = brand.sizes.map(s => s.id) as SizeId[];
export const MATERIAL_IDS = brand.materials.map(m => m.id) as MaterialId[];
export const FRAME_IDS = brand.frames.map(f => f.id) as FrameId[];

export type PrintChoice = { size: SizeId; material: MaterialId; frame: FrameId };

export const DEFAULT_CHOICE: PrintChoice = { size: "24x36", material: "paper", frame: "none" };

export function isSize(v: string): v is SizeId {
  return (SIZE_IDS as string[]).includes(v);
}
export function isMaterial(v: string): v is MaterialId {
  return (MATERIAL_IDS as string[]).includes(v);
}
export function isFrame(v: string): v is FrameId {
  return (FRAME_IDS as string[]).includes(v);
}

/** Price in cents, computed from the table in brand.config. */
export function priceCents(choice: PrintChoice): number {
  const base = brand.priceTable[choice.material][choice.size];
  const frame = choice.frame === "none" ? 0 : brand.priceTable.frame[choice.size];
  return (base + frame) * 100;
}

/** Lowest price for any print, in cents. */
export function fromPriceCents(): number {
  const all = MATERIAL_IDS.map(m => brand.priceTable[m]["12x18"]);
  return Math.min(...all) * 100;
}

export function formatUSD(cents: number, opts: { cents?: boolean } = {}): string {
  const showCents = opts.cents ?? cents % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(cents / 100);
}

export function sizeLabel(id: string) {
  return brand.sizes.find(s => s.id === id)?.label ?? id;
}
export function materialLabel(id: string) {
  return brand.materials.find(m => m.id === id)?.label ?? id;
}
export function frameLabel(id: string) {
  return brand.frames.find(f => f.id === id)?.label ?? id;
}
export function printById(id: string) {
  return brand.prints.find(p => p.id === id);
}

/** "24 × 36 in · Metal · Natural oak" */
export function choiceLine(c: { size: string; material: string; frame: string }) {
  return `${sizeLabel(c.size)} in · ${materialLabel(c.material)} · ${frameLabel(c.frame)}`;
}

/** "Tue, 11/25" in the shop's time zone. */
export function formatDay(d: Date | string | number) {
  const date = new Date(d);
  const wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: brand.timeZone }).format(date);
  const md = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: brand.timeZone }).format(date);
  return `${wd}, ${md}`;
}

/** "2:30 pm" in the shop's time zone. */
export function formatTime(d: Date | string | number) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: brand.timeZone })
    .format(new Date(d))
    .replace(" AM", " am")
    .replace(" PM", " pm");
}

export function formatDayTime(d: Date | string | number) {
  return `${formatDay(d)} · ${formatTime(d)}`;
}

export function telHref() {
  return `tel:${brand.contact.phoneE164}`;
}
export function smsHref(body?: string) {
  return `sms:${brand.contact.phoneE164}${body ? `?&body=${encodeURIComponent(body)}` : ""}`;
}
export function mailHref(subject?: string, body?: string) {
  const q = new URLSearchParams();
  if (subject) q.set("subject", subject);
  if (body) q.set("body", body);
  const qs = q.toString().replace(/\+/g, "%20");
  return `mailto:${brand.contact.email}${qs ? `?${qs}` : ""}`;
}
export function waHref(text?: string) {
  return `https://wa.me/${brand.contact.whatsapp}?text=${encodeURIComponent(text ?? brand.contact.whatsappText)}`;
}

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
] as const;
