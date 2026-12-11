# Customize this template

A print shop for a landscape photographer. The home page flies over a snowy 3D mountain range; at each location a photograph stands in the landscape as a glass plate. Visitors open a print, choose size, material and frame, and send an order request. They follow it on a private status page. The owner manages everything at `/admin`.

Almost everything you will change lives in **`shared/brand.config.ts`**.

## 1. Quick swap table

| What to change | File | Field |
| --- | --- | --- |
| Business name, photographer | `shared/brand.config.ts` | `name`, `shortName`, `photographer` |
| Hero headline and line | `shared/brand.config.ts` | `hero.headline`, `hero.sub`, `hero.cta` |
| Order step headline, hold label | `shared/brand.config.ts` | `order` |
| Email, phone, WhatsApp | `shared/brand.config.ts` | `contact` |
| Studio address, hours, service area | `shared/brand.config.ts` | `studio` |
| Payment text, Venmo / Zelle handles | `shared/brand.config.ts` | `payment` |
| Social links | `shared/brand.config.ts` | `social` |
| Colors and fonts | `shared/brand.config.ts` | `theme.colors`, `theme.fonts` |
| Page title and search description | `shared/brand.config.ts` | `seo` |
| Prints (title, place, chapter copy, edition, readouts, photo, spot on the map) | `shared/brand.config.ts` | `prints` (top of file) |
| Sizes, materials, frames, prices | `shared/brand.config.ts` | `sizes`, `materials`, `frames`, `priceTable` |
| Order status names and lines | `shared/brand.config.ts` | `statuses` |
| Shipping carriers in the dashboard | `shared/brand.config.ts` | `carriers` |
| Mountains, lakes, river, light, camera | `shared/brand.config.ts` | `scene` |
| Effect switches | `shared/brand.config.ts` | `scene.effect` |
| Logo files | `client/public/brand/` | `logo.svg`, `mark.svg`, `mark.png` |
| Print photos | `client/public/scene/prints/` | `<print-id>-1600/1024/480.webp` |
| Still poster of the scene | `client/public/scene/` | `poster-hero.webp`, `poster-hero-mobile.webp` |
| Sample orders | `server/seed.ts` | `SAMPLES` |

## 2. Replace the logo

The logo is drawn by `scripts/make-logo.py` (three summit contours and an alpenglow dot, plus the spaced name as outlines).

1. Edit `NAME` and the colors at the top of `scripts/make-logo.py`.
2. Run `python3 scripts/make-logo.py path/to/CormorantGaramond[wght].ttf`. It writes `client/public/brand/logo.svg`, `logo-light.svg`, `mark.svg`, `mark-light.svg`, `mark.png` and `client/public/favicon.png`.
3. Or drop in your own SVG files with the same names.
4. Upload the new `mark.png` (`manus-upload-file client/public/brand/mark.png`) and paste the returned URL into `logoUrl` in `app.config.ts`.

## 3. Colors and fonts

`theme.colors` becomes CSS variables (`--c-glacier`, `--c-slate`, `--c-alpenglow`, `--c-pine`, `--c-snow`, `--c-night`) and also tints the 3D scene (snow, rock, contour ink, the warm light). `theme.fonts.display` is the serif for headlines, `theme.fonts.ui` is for everything else. `theme.fonts.href` is the Google Fonts stylesheet; change it together with the font names.

## 4. Business info and lists

- **Prints**: each entry in `prints` is one chapter of the trip and one product. Keep `id` stable once real orders exist (orders store it). `edition` is the edition size; the next edition number is counted from orders. `readouts` are the numbers that count up on the side while flying (elevation ft, trail miles, °F, time of the frame, date).
- **Prices** are whole dollars in `priceTable` by material and size; the frame price is added for every frame except "No frame". The server recomputes the price; the browser never decides it.
- **Contact** buttons are plain links (`mailto:`, `tel:`, `sms:`, `https://wa.me/...`). No email or SMS service is connected.
- **Payment**: nothing is charged online. The request is saved, the owner sends an invoice, and the Venmo / Zelle handles from `payment` are shown as text.

## 5. Replace scene pictures and rebuild the scene

**Print photos.** Run `python3 scripts/make-scene-assets.py <print-id> <photo.jpg>` (repeat pairs for several prints). It centre-crops to 3:2 and writes `client/public/scene/prints/<print-id>-1600.webp` (the plate on desktop), `-1024.webp` (phones and the print panel) and `-480.webp` (thumbnails). Then update that print's `image.alt`.

**The landscape.** The mountains are made in code from `scene.terrain`: `ridges` (lines of high ground), `peaks`, `lakes`, `river`, `snowline` and `contourSpacing`. Each print stands at `prints[i].scene.x / z`, turned by `yaw`; the ground under it is levelled automatically. `prints[i].scene.shot` sets how the camera frames that plate. `scene.routeVia` lists the bends of the glowing route between stops; `scene.trailhead` is where it starts. `scene.shots.hero` and `scene.shots.order` are the first and last camera positions. `scene.light` sets the low warm light (direction, color, how far the pointer swings it).

**Still posters.** After changing prints or the landscape, rebuild the posters shown while the scene loads and in the still version. With `pnpm dev` running: `python3 scripts/capture-poster.py` (needs `pip install playwright pillow` and `python3 -m playwright install chromium`). It opens `/?poster` and writes `client/public/scene/poster-hero.webp` and `poster-hero-mobile.webp`.

**Calm-page texture.** `python3 scripts/make-contours.py` redraws the faint contour lines used on the status page and dashboard (`client/public/scene/contours.svg`).

## 6. Turn the effect off or tone it down

In `scene.effect`:

- `enabled: false`: every visitor gets the still version (poster image, same chapters, same order form).
- `snowfall: false`: no falling snow.
- `parallax`: how far the camera drifts with the pointer (`0` = none, `1` = default).
- `scene.light.swing`: how far the pointer swings the light (`0` = fixed light).

The still version is also used automatically with `?still` in the address, with reduced motion, Save-Data, no WebGL2, a lost graphics context or any error, and when JavaScript is off (a plain HTML order form). Keep it.

## 7. Edit or clear the sample data

On first start with an empty `orders` table, `server/seed.ts` adds 14 fictional orders in every status and sets a `sample-seeded` marker in `app_meta`, so clearing orders later does not bring them back. To change the samples, edit `SAMPLES` before the first start. To clear them, delete the rows from `orders` (the dashboard database view or SQL). Print availability switches live in `print_settings`.

## 8. Owner dashboard and login

`/admin` uses Manus login. Only the project owner (the user whose account matches `OWNER_OPEN_ID`, given the `admin` role) gets in; other signed-in people are told the dashboard is for the studio owner. Signing in first does not make anyone an admin. To let a second person in, set their `role` to `admin` in the `users` table. The dashboard lists requests with filters by status, changes status (received → printing → shipped, or cancelled), records carrier and tracking number, and switches each print on or off for sale. Every new, changed or cancelled request sends a Manus owner notification.

Customers never need an account. After sending a request they land on `/r/<token>`, a private link that shows the live status and lets them change the print or shipping details or cancel while the request is still "Received".

## 9. Optional integrations (ask Manus)

- **Online payment**: "Add Stripe checkout for the print requests" (replaces the invoice step).
- **Email or SMS updates**: "Email the customer when the status changes" (needs an email provider).
- **Custom domain**: "Connect my domain prints.example.com".

None of these are needed for the template to work.

## 10. File map

| Path | What it is |
| --- | --- |
| `shared/brand.config.ts` | All brand, business and scene settings |
| `shared/pricing.ts`, `shared/orderInput.ts` | Price math and formatting; order form rules |
| `shared/brandHtml.ts` | Page head tags and the no-JavaScript order form |
| `client/src/pages/Home.tsx` | The journey: poster, 3D canvas, readouts, chapters, print panel, order |
| `client/src/scene/` | The 3D world: `stage.ts` (camera, light, loop), `field.ts` (height field), `terrain.ts` (snow, rock, contour shader, water), `plates.ts` (glass prints), `route.ts`, `atmosphere.ts`, `snow.ts` |
| `client/src/components/` | Print panel, options, hold-to-send button, order form, readouts |
| `client/src/pages/Status.tsx` | Customer status page `/r/:token` |
| `client/src/pages/Admin.tsx` | Owner dashboard `/admin` |
| `server/routers.ts`, `server/shop.ts` | API and order logic |
| `server/orderForm.ts` | No-JavaScript form handler |
| `server/seed.ts` | Sample orders |
| `drizzle/schema.ts` | Tables: `orders`, `print_settings`, `app_meta`, `users` |
| `client/public/scene/` | Posters, print photos, contour texture |
| `client/public/brand/` | Logo files |
| `scripts/` | `make-logo.py`, `make-scene-assets.py`, `capture-poster.py`, `make-contours.py` |
