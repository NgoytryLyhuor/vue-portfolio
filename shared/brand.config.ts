/**
 * ONE file for everything brand- and business-specific.
 * Components, the 3D scene, the server and the no-JS fallback all read from here.
 * See CUSTOMIZE.md for what each field does.
 */

export type Readouts = {
  /** Elevation of the location, in feet. */
  elevationFt: number;
  /** Trail miles from the trailhead at this stop (the route counter). */
  trailMi: number;
  /** Air temperature when the frame was made, °F. */
  tempF: number;
  /** Clock time of the frame, e.g. "4:58 pm". */
  light: string;
  /** Date of the frame, e.g. "Dec 14, 2025". */
  date: string;
};

export type PrintItem = {
  /** Stable id (stored on orders — do not change once orders exist). */
  id: string;
  title: string;
  /** Place line under the title. */
  place: string;
  /** Chapter copy on the home journey. */
  headline: string;
  line: string;
  /** Total prints in the edition. */
  edition: number;
  readouts: Readouts;
  /** Image files in client/public/scene/prints/ (see CUSTOMIZE.md §5). */
  image: { large: string; small: string; thumb: string; alt: string };
  /** Where the glass plate stands on the terrain and how the camera frames it. */
  scene: {
    x: number;
    z: number;
    /** Degrees the plate is turned (0 = faces +z, toward the start of the trip). */
    yaw: number;
    /** Camera distance and height above the plate base, and turn around the plate (degrees). */
    shot: { distance: number; height: number; orbit: number };
  };
};

const prints: PrintItem[] = [
  {
    id: "tamarack-ridge",
    title: "Blue Hour, Tamarack Ridge",
    place: "Tamarack Ridge, Gallatin County",
    headline: "The last light leaves the ridge.",
    line: "Twenty minutes of blue after sundown. The summit kept one band of color, then let it go.",
    edition: 50,
    readouts: { elevationFt: 9412, trailMi: 6.2, tempF: 9, light: "4:58 pm", date: "Dec 14, 2025" },
    image: {
      large: "/scene/prints/tamarack-ridge-1600.webp",
      small: "/scene/prints/tamarack-ridge-1024.webp",
      thumb: "/scene/prints/tamarack-ridge-480.webp",
      alt: "Snow ridge at blue hour with a last band of alpenglow on the summit",
    },
    scene: { x: -6.2, z: -1.2, yaw: 8, shot: { distance: 6.2, height: 1.6, orbit: 4 } },
  },
  {
    id: "hollowell-lake",
    title: "First Light, Hollowell Lake",
    place: "Hollowell Lake, Absaroka high country",
    headline: "Still enough to hold the peaks.",
    line: "Mist lifted off the water at 6:10 am. No wind for four minutes, long enough for one frame.",
    edition: 50,
    readouts: { elevationFt: 8790, trailMi: 9.4, tempF: 27, light: "6:12 am", date: "Sep 28, 2025" },
    image: {
      large: "/scene/prints/hollowell-lake-1600.webp",
      small: "/scene/prints/hollowell-lake-1024.webp",
      thumb: "/scene/prints/hollowell-lake-480.webp",
      alt: "Alpine lake at dawn mirroring snow-dusted granite peaks",
    },
    scene: { x: 4.6, z: 0.6, yaw: -14, shot: { distance: 6.4, height: 1.5, orbit: -6 } },
  },
  {
    id: "ptarmigan-saddle",
    title: "Spindrift, Ptarmigan Saddle",
    place: "Ptarmigan Saddle, Madison Range",
    headline: "Wind writes on the snow.",
    line: "A low January sun across the saddle, spindrift pouring off the crest.",
    edition: 30,
    readouts: { elevationFt: 10205, trailMi: 13.1, tempF: -4, light: "3:41 pm", date: "Jan 19, 2026" },
    image: {
      large: "/scene/prints/ptarmigan-saddle-1600.webp",
      small: "/scene/prints/ptarmigan-saddle-1024.webp",
      thumb: "/scene/prints/ptarmigan-saddle-480.webp",
      alt: "Wind-sculpted snow on a high mountain saddle under a low sun",
    },
    scene: { x: 13.6, z: -12.2, yaw: -24, shot: { distance: 6.6, height: 1.8, orbit: 6 } },
  },
  {
    id: "larch-basin",
    title: "Larch Basin in October",
    place: "Larch Basin, Spanish Creek drainage",
    headline: "Gold, for about a week.",
    line: "The larches turn and the first snow lands on the peaks above them in the same few days.",
    edition: 50,
    readouts: { elevationFt: 8120, trailMi: 15.8, tempF: 31, light: "9:26 am", date: "Oct 6, 2025" },
    image: {
      large: "/scene/prints/larch-basin-1600.webp",
      small: "/scene/prints/larch-basin-1024.webp",
      thumb: "/scene/prints/larch-basin-480.webp",
      alt: "Golden larches below granite peaks with fresh snow",
    },
    scene: { x: 19.4, z: -3.0, yaw: -48, shot: { distance: 6.4, height: 1.5, orbit: -4 } },
  },
  {
    id: "stillwater-bend",
    title: "Stillwater Bend at Dusk",
    place: "Stillwater River, Paradise Valley",
    headline: "Down to the river, the storm lifting.",
    line: "Walking out in November, the clouds broke over the range for the last ten minutes of the day.",
    edition: 75,
    readouts: { elevationFt: 4960, trailMi: 21.4, tempF: 30, light: "4:49 pm", date: "Nov 9, 2025" },
    image: {
      large: "/scene/prints/stillwater-bend-1600.webp",
      small: "/scene/prints/stillwater-bend-1024.webp",
      thumb: "/scene/prints/stillwater-bend-480.webp",
      alt: "Braided river through a wide valley at dusk under a clearing storm",
    },
    scene: { x: 9.6, z: 9.4, yaw: -10, shot: { distance: 6.6, height: 1.7, orbit: 8 } },
  },
];

export const brand = {
  name: "Wren Calder Photography",
  shortName: "Wren Calder",
  photographer: "Wren Calder",
  logo: {
    wordmark: "/brand/logo.svg",
    mark: "/brand/mark.svg",
    markPng: "/brand/mark.png",
  },
  tagline: "Fine-art landscape prints from the Montana high country",

  hero: {
    headline: "Places worth the climb.",
    sub: "Fine-art prints of the northern Rockies, photographed on foot by Wren Calder and printed to order in Bozeman.",
    cta: "See the prints",
    /** Readouts shown before the first stop (the trailhead). */
    start: { label: "Bozeman, MT", elevationFt: 4820, trailMi: 0, tempF: 22, light: "Blue hour", date: "" },
  },

  order: {
    headline: "Bring one home.",
    line: "Pick a print and a size. Wren replies within one business day with an invoice. Nothing is charged here.",
    holdLabel: "Hold to send",
    stamp: "Received",
  },

  contact: {
    email: "prints@example.com",
    phoneDisplay: "(555) 010-0142",
    phoneE164: "+15550100142",
    /** Digits only, country code first, for wa.me links. */
    whatsapp: "15550100142",
    whatsappText: "Hi Wren, I have a question about a print.",
  },

  studio: {
    street: "118 W Babcock St, Studio 3",
    city: "Bozeman",
    state: "MT",
    zip: "59715",
    hours: "Studio visits by appointment, Tue–Sat, 10 am–5 pm",
    serviceArea: "Ships across the US from Bozeman, MT",
  },

  payment: {
    summary: "Nothing is charged online.",
    detail:
      "Wren confirms your print by email within one business day and sends an invoice. Pay by Venmo or Zelle; printing starts once it is paid.",
    venmo: "@wren-calder-prints",
    zelle: "prints@example.com",
    shipping: "Free shipping in the US. Framed and metal prints ship in a wooden crate.",
    leadTime: "Printed and shipped in 10–14 days.",
  },

  social: [
    { label: "Instagram", url: "https://www.instagram.com/" },
  ],

  theme: {
    colors: {
      glacier: "#DCE6EC",
      slate: "#2F3B45",
      alpenglow: "#E9A07A",
      pine: "#2E4636",
      snow: "#F6F7F8",
      /** Deep night tone behind the scene and on the dark text veil. */
      night: "#141C24",
    },
    fonts: {
      display: "Cormorant Garamond",
      ui: "Inter",
      /** Google Fonts stylesheet loaded in index.html. */
      href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600&display=swap",
    },
  },

  seo: {
    title: "Wren Calder Photography — Fine-art landscape prints from Montana",
    description:
      "Museum-grade paper and metal prints of the northern Rockies by Bozeman landscape photographer Wren Calder. Choose a size from 12×18 to 40×60 in and request your print.",
  },

  /** Time zone used for dates on the status page and in the dashboard. */
  timeZone: "America/Denver",

  prints,

  sizes: [
    { id: "12x18", label: "12 × 18", w: 12, h: 18 },
    { id: "16x24", label: "16 × 24", w: 16, h: 24 },
    { id: "20x30", label: "20 × 30", w: 20, h: 30 },
    { id: "24x36", label: "24 × 36", w: 24, h: 36 },
    { id: "30x45", label: "30 × 45", w: 30, h: 45 },
    { id: "40x60", label: "40 × 60", w: 40, h: 60 },
  ],

  materials: [
    { id: "paper", label: "Archival paper", line: "Cotton rag, matte, deep blacks" },
    { id: "metal", label: "Metal", line: "Dye-infused aluminum, float-mounted" },
  ],

  frames: [
    { id: "none", label: "No frame", swatch: "transparent" },
    { id: "black-ash", label: "Black ash", swatch: "#22262a" },
    { id: "natural-oak", label: "Natural oak", swatch: "#b8946a" },
    { id: "white-maple", label: "White maple", swatch: "#ece6dc" },
  ],

  /** USD, whole dollars, by size id. Frame prices apply to every frame except "none". */
  priceTable: {
    paper: { "12x18": 145, "16x24": 225, "20x30": 345, "24x36": 465, "30x45": 690, "40x60": 1150 },
    metal: { "12x18": 225, "16x24": 345, "20x30": 520, "24x36": 695, "30x45": 1040, "40x60": 1690 },
    frame: { "12x18": 95, "16x24": 140, "20x30": 185, "24x36": 235, "30x45": 320, "40x60": 460 },
  },

  /** Reference width (inches) for the size preview under the options: a typical sofa. */
  scaleReference: { label: "84 in sofa", widthIn: 84 },

  statuses: {
    received: { label: "Received", line: "Wren has your request and emails an invoice within one business day." },
    printing: { label: "Printing", line: "Paid and on the printer. Paper rests 24 hours before framing." },
    shipped: { label: "Shipped", line: "On its way, packed flat and crated." },
    cancelled: { label: "Cancelled", line: "This request was cancelled. Nothing was charged." },
  },

  /** Shipping carriers offered in the dashboard (tracking is shown as text). */
  carriers: ["UPS", "FedEx", "USPS"],

  /**
   * The 3D world. Units are scene units (about 400 ft each). The terrain is built from
   * these ridges, peaks, lakes and the river; plates stand at each print's scene.x / scene.z.
   */
  scene: {
    /** Switches for the 3D effect (see CUSTOMIZE.md §6). */
    effect: {
      /** false = every visitor gets the still poster version (the shop works the same). */
      enabled: true,
      /** Falling snow in front of the camera. */
      snowfall: true,
      /** How much the camera drifts with the pointer: 0 = none, 1 = default. */
      parallax: 1,
    },
    poster: {
      desktop: "/scene/poster-hero.webp",
      mobile: "/scene/poster-hero-mobile.webp",
    },
    terrain: {
      seed: 7.3,
      /** Height (scene units) where snow takes over from rock. */
      snowline: 2.3,
      /** Height between contour lines; every 5th line is heavier. */
      contourSpacing: 0.16,
      ridges: [
        { points: [[-30, -16], [-20, -9], [-11, -4.5], [-5, -3.2], [1, -6.5], [8, -12], [14, -14.4], [20, -12.5], [28, -17]], height: 3.6, width: 4.2 },
        { points: [[-5, -3.2], [-8.5, 2.5], [-13, 6]], height: 1.6, width: 2.8 },
        { points: [[20, -12.5], [23, -5], [24, 2], [27, 6]], height: 2.4, width: 3.2 },
        { points: [[-34, -30], [-10, -26], [12, -30], [34, -27]], height: 4.4, width: 6 },
      ] as { points: [number, number][]; height: number; width: number }[],
      peaks: [
        { x: -14, z: -7, height: 2.4, width: 2.6 },
        { x: 3.5, z: -9, height: 2.2, width: 2.2 },
        { x: 11.6, z: -15.4, height: 2.8, width: 2.0 },
        { x: 16.4, z: -15.2, height: 2.9, width: 2.1 },
        { x: 24.5, z: -8, height: 2.0, width: 2.4 },
        { x: -22, z: -12, height: 2.6, width: 3 },
      ],
      lakes: [{ x: 4.2, z: -2.6, radius: 2.6, level: 1.75 }],
      river: {
        points: [[-34, 15], [-20, 12.5], [-8, 15], [2, 13.8], [10, 11.6], [17, 14], [26, 11], [36, 13]] as [number, number][],
        level: 0.12,
        valleyWidth: 8.5,
        channelWidth: 0.7,
      },
    },
    light: {
      /** Direction the warm light comes from: degrees around (0 = from the viewer, 270 = from the left) and above the horizon. */
      azimuth: 248,
      elevation: 9,
      color: "#F0A57E",
      /** How far the pointer can swing the light (degrees). */
      swing: 56,
    },
    shots: {
      hero: { position: [-3.4, 5.6, 8.6], target: [-6.0, 3.9, -2.0], fov: 38 },
      order: { position: [3, 27, 31], target: [6, 0, -2.5], fov: 36 },
    },
    /** Extra points the route passes through between stops (x, z), in order of travel. */
    routeVia: [
      [[-9.5, 8.5], [-8.2, 3.5]],
      [[-2.4, -1.6], [1.6, 1.2]],
      [[7.8, -2.2], [10.8, -7.2]],
      [[17.2, -9.6], [19.2, -6.6]],
      [[17.6, 1.6], [13.2, 6.2]],
    ] as [number, number][][],
    /** Where the route starts (the trailhead) before the first stop. */
    trailhead: [-10.5, 11.5] as [number, number],
  },
} as const;

export type Brand = typeof brand;
export type SizeId = (typeof brand.sizes)[number]["id"];
export type MaterialId = (typeof brand.materials)[number]["id"];
export type FrameId = (typeof brand.frames)[number]["id"];
export type OrderStatus = keyof typeof brand.statuses;
export const ORDER_STATUSES = ["received", "printing", "shipped", "cancelled"] as const;
