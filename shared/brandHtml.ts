/**
 * HTML that goes straight into index.html at build time (see vite.config.ts):
 * SEO tags, fonts, theme colours as CSS variables, and the <noscript> still version
 * of the whole shop with a plain order form. Everything comes from brand.config.
 */
import { brand } from "./brand.config";
import { formatUSD, fromPriceCents, priceCents, US_STATES } from "./pricing";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function themeVars() {
  const c = brand.theme.colors;
  const f = brand.theme.fonts;
  return `:root{--c-glacier:${c.glacier};--c-slate:${c.slate};--c-alpenglow:${c.alpenglow};--c-pine:${c.pine};--c-snow:${c.snow};--c-night:${c.night};--f-display:"${f.display}",Georgia,serif;--f-ui:"${f.ui}",system-ui,-apple-system,sans-serif}`;
}

export function headTags() {
  const s = brand.seo;
  return [
    `<title>${esc(s.title)}</title>`,
    `<meta name="description" content="${esc(s.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(s.title)}" />`,
    `<meta property="og:description" content="${esc(s.description)}" />`,
    `<meta property="og:image" content="${brand.scene.poster.desktop}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="theme-color" content="${brand.theme.colors.night}" />`,
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`,
    `<link rel="icon" type="image/png" href="/favicon.png" />`,
    `<link rel="apple-touch-icon" href="${brand.logo.markPng}" />`,
    `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
    `<link rel="stylesheet" href="${brand.theme.fonts.href}" />`,
    `<link rel="preload" as="image" href="${brand.scene.poster.desktop}" media="(min-width: 768px)" />`,
    `<link rel="preload" as="image" href="${brand.scene.poster.mobile}" media="(max-width: 767px)" />`,
    `<style id="brand-vars">${themeVars()}</style>`,
  ].join("\n    ");
}

/** The whole shop as plain HTML for visitors without JavaScript. */
export function noscriptHtml() {
  const C = brand.theme.colors;
  const opt = (v: string, l: string, sel = false) => `<option value="${esc(v)}"${sel ? " selected" : ""}>${esc(l)}</option>`;
  const prints = brand.prints
    .map(
      p => `<section class="ns-print"><img src="${p.image.small}" alt="${esc(p.image.alt)}" width="1024" height="683" loading="lazy" />
<p class="ns-place">${esc(p.place)}</p><h2>${esc(p.title)}</h2><p>${esc(p.line)}</p>
<p class="ns-num">${p.readouts.elevationFt.toLocaleString("en-US")} ft · ${p.readouts.trailMi} mi · ${p.readouts.tempF}°F · ${esc(p.readouts.light)}</p>
<p>Edition of ${p.edition} · from ${formatUSD(priceCents({ size: "12x18", material: "paper", frame: "none" }))}</p></section>`,
    )
    .join("\n");
  const sizes = brand.sizes.map(s => opt(s.id, `${s.label} in`, s.id === "24x36")).join("");
  const mats = brand.materials.map(m => opt(m.id, m.label)).join("");
  const frames = brand.frames.map(f => opt(f.id, f.label)).join("");
  const printOpts = brand.prints.map(p => opt(p.id, p.title)).join("");
  const states = US_STATES.map(s => opt(s, s, s === brand.studio.state)).join("");
  const table = brand.sizes
    .map(
      s =>
        `<tr><td>${esc(s.label)} in</td><td>${formatUSD(brand.priceTable.paper[s.id] * 100)}</td><td>${formatUSD(brand.priceTable.metal[s.id] * 100)}</td><td>+${formatUSD(brand.priceTable.frame[s.id] * 100)}</td></tr>`,
    )
    .join("");
  return `<noscript><style>
.ns{background:${C.glacier};color:${C.slate};font:18px/1.55 var(--f-ui);padding:48px 24px 96px}
.ns>*{max-width:760px;margin-left:auto;margin-right:auto}.ns h1{font:500 72px/1 var(--f-display);margin:24px auto 16px}
.ns h2{font:500 44px/1.05 var(--f-display);margin:6px 0 10px}.ns img{width:100%;height:auto;display:block;border-radius:4px}
.ns-print{margin-top:72px}.ns-place{font:italic 22px var(--f-display);margin-top:20px}.ns-num{font-variant-numeric:tabular-nums}
.ns label{display:block;margin:16px 0 6px}.ns input,.ns select,.ns textarea{width:100%;min-height:56px;font:inherit;padding:12px 14px;border:1px solid ${C.slate}55;border-radius:10px;background:#fff;box-sizing:border-box}
.ns button{margin-top:28px;min-height:56px;padding:0 32px;border:0;border-radius:999px;background:${C.alpenglow};color:${C.night};font:600 18px var(--f-ui)}
.ns table{width:100%;border-collapse:collapse;margin-top:16px}.ns td{padding:8px 0;border-bottom:1px solid ${C.slate}22}
</style><div class="ns"><img src="${brand.logo.wordmark}" alt="${esc(brand.name)}" style="width:280px;height:auto" />
<h1>${esc(brand.hero.headline)}</h1><p>${esc(brand.hero.sub)}</p><p>Prints from ${formatUSD(fromPriceCents())}.</p>
${prints}
<section class="ns-print" id="order"><h2>${esc(brand.order.headline)}</h2><p>${esc(brand.order.line)}</p>
<table><tr><td>Size</td><td>Paper</td><td>Metal</td><td>Frame</td></tr>${table}</table>
<form method="post" action="/api/order-request">
<label>Print<select name="printId">${printOpts}</select></label>
<label>Size<select name="size">${sizes}</select></label>
<label>Material<select name="material">${mats}</select></label>
<label>Frame<select name="frame">${frames}</select></label>
<label>Name<input name="name" required autocomplete="name" /></label>
<label>Email<input name="email" type="email" required autocomplete="email" /></label>
<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" /></label>
<label>Street address<input name="address1" required autocomplete="address-line1" /></label>
<label>Apt, suite (optional)<input name="address2" autocomplete="address-line2" /></label>
<label>City<input name="city" required autocomplete="address-level2" /></label>
<label>State<select name="state">${states}</select></label>
<label>ZIP<input name="zip" required inputmode="numeric" autocomplete="postal-code" /></label>
<label>Note (optional)<textarea name="note" rows="3"></textarea></label>
<p>${esc(brand.payment.detail)}</p>
<button type="submit">Send request</button></form></section>
<section class="ns-print"><p>${esc(brand.contact.email)} · ${esc(brand.contact.phoneDisplay)}</p><p>${esc(brand.studio.street)}, ${esc(brand.studio.city)}, ${esc(brand.studio.state)} ${esc(brand.studio.zip)}</p><p>${esc(brand.studio.hours)}</p></section>
</div></noscript>`;
}
