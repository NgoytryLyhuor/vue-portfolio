/**
 * Analytic height field built from brand.config.scene.terrain.
 * Used by the terrain mesh, plate placement, route draping and camera clearance.
 * Pure math, no three.js.
 */
import { brand } from "@shared/brand.config";

const T = brand.scene.terrain;
const SEED = T.seed;

function hash(x: number, y: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + SEED * 17.17) * 43758.5453;
  return h - Math.floor(h);
}

function vnoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, oct = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += vnoise(x * f, y * f) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}

/** Ridged multifractal, 0..~1. Sharp crests, eroded-looking gullies. */
function ridged(x: number, y: number) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  let w = 1;
  for (let i = 0; i < 5; i++) {
    let n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1);
    n *= n * w;
    w = Math.min(1, n * 1.7);
    s += n * amp;
    f *= 2.11;
    amp *= 0.5;
  }
  return s;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

type Poly = { pts: [number, number][]; len: number[]; total: number };

function makePoly(pts: readonly (readonly [number, number])[]): Poly {
  const p = pts.map(q => [q[0], q[1]] as [number, number]);
  const len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { pts: p, len, total: len[len.length - 1] };
}

let _t = 0;
/** Distance from (px,pz) to a polyline; also sets _t to the 0..1 position along it. */
function polyDist(px: number, pz: number, poly: Poly) {
  let best = Infinity;
  let bestT = 0;
  const p = poly.pts;
  for (let i = 0; i < p.length - 1; i++) {
    const ax = p[i][0];
    const az = p[i][1];
    const vx = p[i + 1][0] - ax;
    const vz = p[i + 1][1] - az;
    const l2 = vx * vx + vz * vz;
    let t = ((px - ax) * vx + (pz - az) * vz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = px - (ax + vx * t);
    const dz = pz - (az + vz * t);
    const d = dx * dx + dz * dz;
    if (d < best) {
      best = d;
      bestT = (poly.len[i] + Math.sqrt(l2) * t) / poly.total;
    }
  }
  _t = bestT;
  return Math.sqrt(best);
}

const ridges = T.ridges.map(r => ({ poly: makePoly(r.points), h: r.height, w2: r.width * r.width }));
const river = makePoly(T.river.points);

function landHeight(x: number, z: number): number {
  let mass = 0;
  for (let i = 0; i < ridges.length; i++) {
    const r = ridges[i];
    const d = polyDist(x, z, r.poly);
    mass += r.h * Math.exp(-(d * d) / r.w2) * (0.8 + 0.2 * Math.sin(_t * 23 + i * 1.7));
  }
  for (const p of T.peaks) {
    const dx = x - p.x;
    const dz = z - p.z;
    mass += p.height * Math.exp(-(dx * dx + dz * dz) / (p.width * p.width));
  }

  const n = ridged(x * 0.085 + SEED, z * 0.085 - SEED * 0.7);
  const detail = fbm(x * 0.42 + 3.1, z * 0.42 - 1.7, 3) - 0.5;
  const broad = fbm(x * 0.045 - 5.2, z * 0.045 + 2.4, 3);
  const m = smooth(0.15, 2.6, mass);
  let h = 0.3 + broad * 0.9 + mass * (0.68 + 0.5 * n) + n * 1.25 * m + detail * (0.12 + 0.22 * m);

  // far rim of mountains so the world never ends in a hard edge
  const r = Math.hypot(x, z);
  h += smooth(32, 50, r) * (2.2 + 3.2 * n);

  // valley and river channel
  const dv = polyDist(x, z, river);
  const R = T.river;
  const valley = 1 - smooth(R.channelWidth, R.valleyWidth, dv);
  const floor = R.level + 0.06 + Math.max(0, dv - R.channelWidth) * 0.07 + (fbm(x * 0.6, z * 0.6, 2) - 0.5) * 0.08;
  h = h * (1 - valley * 0.92) + floor * valley * 0.92;
  if (dv < R.channelWidth * 1.6) {
    const c = 1 - smooth(R.channelWidth * 0.4, R.channelWidth * 1.6, dv);
    h = h * (1 - c) + (R.level - 0.14) * c;
  }
  return h;
}

/**
 * Lakes: the water sits just below the lowest point of the shore, so it never hangs in the air.
 * (brand.config gives the place and size; the level is found from the land around it.)
 */
export const LAKES = T.lakes.map(L => {
  let rim = Infinity;
  for (const k of [1.05, 1.25, 1.45]) {
    for (let a = 0; a < 48; a++) {
      const t = (a / 48) * Math.PI * 2;
      rim = Math.min(rim, landHeight(L.x + Math.cos(t) * L.radius * k, L.z + Math.sin(t) * L.radius * k));
    }
  }
  return { x: L.x, z: L.z, radius: L.radius, level: Math.min(L.level, rim - 0.12) };
});

function rawHeight(x: number, z: number): number {
  let h = landHeight(x, z);
  // lakes: a bowl below the water level, with a soft shore
  for (const L of LAKES) {
    const d = Math.hypot(x - L.x, z - L.z) + (vnoise(x * 0.9, z * 0.9) - 0.5) * 0.7;
    if (d < L.radius * 1.9) {
      const k = d / L.radius;
      const bowl = L.level - 0.45 * Math.max(0, 1 - k * k) + Math.max(0, k - 0.85) * 0.5;
      const blend = 1 - smooth(L.radius * 1.0, L.radius * 1.9, d);
      const target = Math.min(h, bowl);
      h = h * (1 - blend) + target * blend;
    }
  }
  return h;
}

/**
 * Each print stands on a small level shelf (cut into the slope uphill, built up downhill),
 * so the glass never sinks into the ground or floats above it.
 */
const PAD_HALF_W = 1.5;
const PAD_HALF_D = 0.85;
const PAD_FALL = 1.2;
const pads = brand.prints.map(p => {
  const r = (p.scene.yaw * Math.PI) / 180;
  return { x: p.scene.x, z: p.scene.z, cs: Math.cos(r), sn: Math.sin(r), level: rawHeight(p.scene.x, p.scene.z) };
});

export function heightAt(x: number, z: number): number {
  let h = rawHeight(x, z);
  for (const p of pads) {
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz > 16) continue;
    // local axes: along the plate's width and along its facing
    const u = Math.abs(dx * p.cs - dz * p.sn);
    const v = Math.abs(dx * p.sn + dz * p.cs);
    const e = Math.max(u - PAD_HALF_W, 0) ** 2 + Math.max(v - PAD_HALF_D, 0) ** 2;
    const w = 1 - smooth(0, PAD_FALL, Math.sqrt(e));
    if (w > 0) h = h + (p.level - h) * w;
  }
  return h;
}

export function normalAt(x: number, z: number): [number, number, number] {
  const e = 0.05;
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  const nx = -hx;
  const ny = 2 * e;
  const nz = -hz;
  const l = Math.hypot(nx, ny, nz);
  return [nx / l, ny / l, nz / l];
}

/** Grid warp: dense in the middle where the trip happens, sparse toward the far rim. */
export const WORLD_HALF = 60;
export function warp(u: number) {
  return WORLD_HALF * (0.4 * u + 0.6 * u * u * u);
}
