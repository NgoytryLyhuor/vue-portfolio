# Wren Calder Photography · Print Shop — plan

Marketplace template IM-06 (Portfolio): a landscape photographer's print shop whose home page is a blue-hour flight over a procedural, snow-capped range. Each location is a chapter; its photograph stands on the terrain as a glass plate. Opening a plate gives the real print options; the trip ends in a normal order-request form with a press-and-hold confirm. Customers follow their order at a private link; the owner works the orders at `/admin`.

## Implementation

- **Stack**: web-db-user starter (React 19 + Vite, Express + tRPC, Drizzle/MySQL, Manus OAuth). Plain three.js (no R3F) for the scene, loaded with a dynamic `import()` only when the scene can run.
- **One config file**: `shared/brand.config.ts` holds brand, contact, hours, payment text, theme colours/fonts, SEO, sizes/materials/frames, price table, status copy, the prints (one per location: copy, readouts, image paths, terrain position, camera framing) and the terrain description (ridges, peaks, lakes, river, light). `shared/pricing.ts` computes prices for both client and server, so the server never trusts a client price.
- **Scene** (`client/src/scene/`): `field.ts` (analytic height field from config, used for mesh, plate placement, route draping, camera clearance), `terrain.ts` (warped grid mesh, dense in the centre; MeshStandardMaterial patched with snow/rock/pine colouring, contour lines from world height with `fwidth`, direction-aware fog), `sky.ts` (blue-hour dome + PMREM env), `plates.ts` (glass plates: photo with print margin and a light-driven glass sheen, glass edges, feet, contact shadow, stop ring), `route.ts` (draped tube lit by progress, dashed ahead, travelling head), `water.ts` (lake + river surfaces), `snow.ts` (a few drifting flakes), `stage.ts` (renderer, one warm light moved by the pointer, camera on Catmull-Rom splines through chapter shots driven by scroll, plate hover/click by raycast, focus mode when a print is open, hold "dawn" boost, visibility/offscreen pause, context-loss fallback).
- **Sharpness**: canvas backing store = CSS size × min(devicePixelRatio, 2) on every resize; phones get fewer segments, smaller textures and fewer flakes instead of a blurry canvas.
- **Fallback**: `?still`, `prefers-reduced-motion`, Save-Data, no WebGL2, lost context or any error → the poster render and the plain photographs; everything stays usable. With JavaScript off, index.html carries a `<noscript>` version (generated from the config by a Vite plugin) with a plain form that posts to `/api/order-request`.
- **Data**: `orders` (token, print snapshot, options, price, edition number, customer + shipping, status and timestamps, tracking), `print_settings` (availability per print id), `app_meta` (seed marker). Seed 14 sample orders once.
- **API (tRPC)**: `shop.prints` (availability + next edition numbers), `orders.create`, `orders.byToken`, `orders.updateByToken`, `orders.cancelByToken`; `admin.orders.list/update`, `admin.prints.list/setAvailable` (admin role only). Owner notification on every new request and on customer changes/cancellations.
- **Pages**: `/` (journey + order step), `/r/:token` (status + actions), `/admin` (orders, print list), `/404`.

## Project structure

```
shared/brand.config.ts      all brand + business + scene content
shared/pricing.ts           price + label helpers
drizzle/schema.ts           tables
server/db.ts, seed.ts       queries, one-time sample data
server/routers.ts           tRPC routers
server/orderForm.ts         no-JS form handler
client/src/scene/*          three.js world (lazy)
client/src/components/*     header, HUD, print sheet, options, order form, hold button
client/src/pages/*          Home, Status, Admin, NotFound
client/public/scene/        prints + poster renders
client/public/brand/        logo.svg, mark.svg, mark.png
scripts/                    asset + poster scripts
```

## Design

Three directions considered: (a) "Survey chart" — engraved topographic linework on a cold blue-hour range, glass plates as lantern slides (p≈0.07); (b) "Darkroom" — black page, prints lit like a gallery wall in the snow (p≈0.04); (c) "Field notebook" — paper tones, pencil contours and hand labels (p≈0.03). Chosen: **(a) Survey chart**.

- **Design movement**: mid-century USGS survey sheets meets large-format lantern slides; quiet, technical, cold.
- **Core principles**: one light, one plate in focus per screen; numbers carry the place (elevation, trail miles, air, light); type is large and sparse; UI is frosted glacier glass floating over the range.
- **Color philosophy**: the scene lives in slate and glacier blue; snow is the brightest thing; alpenglow `#E9A07A` is reserved for the light, the lit route and the one primary action, so warmth always means "this way". Pine `#2E4636` marks progress (printing) in the calm pages.
- **Layout paradigm**: full-bleed scene; copy hugs the left third, readouts stand in a narrow right column like a survey margin; the plate sits in the open middle. Phones stack: plate in the upper half, chapter copy and readouts in the lower half, options in a bottom sheet.
- **Signature elements**: contour linework (scene + faint margins of inner pages), glass plates with a sheen that follows the light, the press-and-hold ring that ends in a "Received" stamp.
- **Interaction philosophy**: the pointer is the light; hovering a plate lifts it and names it; a click brings it forward and opens its options; holding the ring brings the dawn up.
- **Animation**: camera moves are eased and damped (≈1 s settle); readouts count with the flight; plate sheen and snow drift are slow; the stamp is a single 300 ms press. Nothing loops fast.
- **Typography**: Cormorant Garamond 500 for headlines (64–120 px desktop, 40–56 px phone), italic for place names; Inter 400/500 for UI (≥18 px desktop, ≥16 px phone), tabular figures for readouts (44 px).
- **Brand essence**: fine-art prints of the northern Rockies by a photographer who walks to every frame — quiet, exact, cold-bright.
- **Brand voice**: plain, specific, first-hand. "Still enough to hold the peaks." / "Hold to send your request."
- **Wordmark & logo**: three nested summit contours with an alpenglow dot at the top; wordmark "WREN CALDER" in spaced Cormorant capitals over a hairline.
- **Signature brand color**: alpenglow `#E9A07A`.
