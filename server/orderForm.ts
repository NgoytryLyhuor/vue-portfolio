/**
 * Plain HTML form handler for visitors with JavaScript turned off.
 * The <noscript> version of the home page posts here; we save the same order
 * as the normal flow and answer with a small static confirmation page.
 */
import type { Express, Request, Response } from "express";
import { brand } from "@shared/brand.config";
import { choiceLine, formatUSD } from "@shared/pricing";
import { createOrderSchema } from "@shared/orderInput";
import { notifyOwner } from "./_core/notification";
import * as shop from "./shop";

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function page(title: string, body: string) {
  const C = brand.theme.colors;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(brand.name)}</title>
<link rel="stylesheet" href="${brand.theme.fonts.href}">
<style>body{margin:0;background:${C.glacier};color:${C.slate};font:18px/1.55 ${brand.theme.fonts.ui},system-ui,sans-serif}
main{max-width:620px;margin:0 auto;padding:64px 24px}h1{font:500 56px/1.05 "${brand.theme.fonts.display}",serif;margin:0 0 20px}
.k{font-size:44px;font-variant-numeric:tabular-nums}a{color:${C.slate}}p{margin:0 0 14px}</style></head>
<body><main>${body}</main></body></html>`;
}

export function registerOrderForm(app: Express) {
  app.post("/api/order-request", async (req: Request, res: Response) => {
    const b = (req.body ?? {}) as Record<string, string>;
    const parsed = createOrderSchema.safeParse({
      printId: b.printId,
      choice: { size: b.size, material: b.material, frame: b.frame || "none" },
      customer: {
        name: b.name,
        email: b.email,
        phone: b.phone || null,
        address1: b.address1,
        address2: b.address2 || null,
        city: b.city,
        state: (b.state || "").toUpperCase(),
        zip: b.zip,
        note: b.note || null,
      },
    });
    res.set("Cache-Control", "no-store");
    if (!parsed.success) {
      const msgs = parsed.error.issues.map(i => `<p>${esc(i.message)}</p>`).join("");
      res.status(400).type("html").send(page("Check the form", `<h1>Almost.</h1>${msgs}<p><a href="/#order">Back to the form</a></p>`));
      return;
    }
    try {
      const { printId, choice, customer } = parsed.data;
      const o = await shop.createOrder(printId, choice, customer);
      try {
        await notifyOwner({ title: `New print request: ${o.printTitle} — ${o.name}`, content: shop.orderSummary(o) });
      } catch (e) {
        console.warn("[notify] failed:", e);
      }
      const link = `/r/${o.token}`;
      res.type("html").send(
        page(
          "Request received",
          `<h1>Received.</h1><p>${esc(o.printTitle)}, No. ${o.editionNo}</p><p>${esc(choiceLine(o))}</p><p class="k">${formatUSD(o.priceCents)}</p>
<p>${esc(brand.statuses.received.line)}</p><p>${esc(brand.payment.detail)}</p>
<p>Keep this private link to follow your print: <a href="${link}">${esc(link)}</a></p>
<p><a href="mailto:${brand.contact.email}">${esc(brand.contact.email)}</a> · <a href="tel:${brand.contact.phoneE164}">${esc(brand.contact.phoneDisplay)}</a></p>`,
        ),
      );
    } catch (e) {
      const msg = e instanceof shop.ShopError ? e.message : "Something went wrong. Please email us instead.";
      res.status(e instanceof shop.ShopError ? 409 : 500).type("html").send(page("Not sent", `<h1>Not sent.</h1><p>${esc(msg)}</p><p><a href="mailto:${brand.contact.email}">${esc(brand.contact.email)}</a></p>`));
    }
  });
}
