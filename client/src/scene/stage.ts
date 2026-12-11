/**
 * The blue-hour flight. Loaded lazily; the page works without it.
 * Scroll sets a "seq" (0 = hero, 1..N = locations, N+1 = order); the camera follows
 * Catmull-Rom splines through one shot per chapter. The pointer swings the one warm light.
 */
import * as THREE from "three";
import { brand } from "@shared/brand.config";
import { heightAt } from "./field";
import { atmosphere, buildEnvironment, buildSky } from "./atmosphere";
import { buildTerrain, buildWater } from "./terrain";
import { buildPlates, PLATE_H, PLATE_LIFT, PLATE_W } from "./plates";
import { buildRoute } from "./route";
import { buildSnow } from "./snow";

const DEG = Math.PI / 180;
const N = brand.prints.length;
const LAST = N + 1;

export type StageLabel = { x: number; y: number; visible: boolean };
export type StageFrame = { seq: number; labels: StageLabel[] };

export type StageOptions = {
  canvas: HTMLCanvasElement;
  mobile: boolean;
  onReady: () => void;
  onFail: (reason: string) => void;
  onFrame?: (f: StageFrame) => void;
  onHover?: (i: number) => void;
  onPick?: (i: number) => void;
};

export type Stage = {
  setSeq(seq: number, immediate?: boolean): void;
  setFocus(i: number, panelPx: number): void;
  setCharge(c: number): void;
  setDawn(on: boolean): void;
  setPointer(nx: number, ny: number): void;
  dispose(): void;
};

const ease = (f: number) => {
  const t = Math.min(1, Math.max(0, (f - 0.12) / 0.76));
  return t * t * (3 - 2 * t);
};
const damp = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

type Shot = { pos: THREE.Vector3; tgt: THREE.Vector3; fov: number; sx: number; sy: number };

export async function createStage(opts: StageOptions): Promise<Stage> {
  const { canvas } = opts;
  let mobile = opts.mobile;
  const tier = mobile ? "low" : "high";

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  if (!renderer.capabilities.isWebGL2) throw new Error("webgl2");
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x141c24, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 700);

  // world
  const env = buildEnvironment(renderer);
  const sky = buildSky();
  scene.add(sky.mesh);
  const terrain = buildTerrain(tier);
  scene.add(terrain.mesh);
  const water = buildWater(env);
  scene.add(water.group);
  const plates = buildPlates(env);
  scene.add(plates.group);
  const route = buildRoute(tier);
  scene.add(route.group);
  const snow = buildSnow(mobile ? 200 : 460);
  snow.points.visible = brand.scene.effect.snowfall;
  scene.add(snow.points);

  // one warm light + cold sky fill
  const L = brand.scene.light;
  const sun = new THREE.DirectionalLight(new THREE.Color(L.color), 2.7);
  sun.castShadow = true;
  const sm = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera;
  sc.left = -15;
  sc.right = 15;
  sc.top = 15;
  sc.bottom = -15;
  sc.near = 1;
  sc.far = 140;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(new THREE.Color("#88a3bf"), new THREE.Color("#2b3744"), 1.4);
  scene.add(hemi);

  // textures
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loads = brand.prints.map(
    (p, i) =>
      new Promise<void>(resolve => {
        loader.load(
          mobile ? p.image.small : p.image.large,
          tex => {
            tex.colorSpace = THREE.NoColorSpace;
            tex.anisotropy = maxAniso;
            plates.setTexture(i, tex);
            resolve();
          },
          undefined,
          () => resolve(),
        );
      }),
  );
  await Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 8000))]);

  // state
  let w = 1;
  let h = 1;
  let shots: Shot[] = [];
  let focusShots: Shot[] = [];
  let posCurve: THREE.CatmullRomCurve3;
  let tgtCurve: THREE.CatmullRomCurve3;
  let seqTarget = 0;
  let seqCur = 0;
  let focus = -1;
  let focusAmt = 0;
  let focusIdx = 0;
  let panelPx = 0;
  let charge = 0;
  let chargeCur = 0;
  let dawn = 0;
  let dawnCur = 0;
  const ptr = new THREE.Vector2();
  const ptrCur = new THREE.Vector2();
  let hover = -1;
  let time = 0;
  let disposed = false;

  function plateShot(i: number, aspect: number, fov: number, close: number, fracOverride?: number): Shot {
    const p = plates.plates[i];
    const s = p.item.scene.shot;
    const yaw = (p.item.scene.yaw + s.orbit) * DEG;
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const tanH = Math.tan((fov / 2) * DEG) * aspect;
    const frac = fracOverride ?? (mobile ? 0.78 : 0.34);
    const fit = PLATE_W / 2 / (frac * tanH);
    const d = Math.max(s.distance, fit) * close;
    const tgt = p.base.clone().add(new THREE.Vector3(0, PLATE_LIFT + PLATE_H / 2, 0));
    const pos = tgt.clone().addScaledVector(dir, d);
    pos.y = p.base.y + s.height * (0.55 + 0.45 * (d / s.distance));
    return { pos, tgt, fov, sx: mobile ? 0 : 0.13, sy: mobile ? 0.12 : 0 };
  }

  function buildShots() {
    const aspect = w / h;
    const S = brand.scene.shots;
    const fovP = mobile ? 50 : 38;
    const hero: Shot = {
      pos: new THREE.Vector3(...S.hero.position),
      tgt: new THREE.Vector3(...S.hero.target),
      fov: mobile ? 54 : S.hero.fov,
      sx: mobile ? 0 : 0.12,
      sy: mobile ? 0.12 : 0,
    };
    if (mobile) hero.pos.add(new THREE.Vector3(-1.5, 1.2, 3.5));
    const order: Shot = {
      pos: new THREE.Vector3(...S.order.position),
      tgt: new THREE.Vector3(...S.order.target),
      fov: mobile ? 58 : S.order.fov,
      sx: mobile ? 0 : -0.2,
      sy: mobile ? 0.28 : 0,
    };
    if (mobile) order.pos.add(new THREE.Vector3(0, 8, 10));
    shots = [hero, ...brand.prints.map((_, i) => plateShot(i, aspect, fovP, 1)), order];
    focusShots = brand.prints.map((_, i) => {
      // phone: the print sits in the gap between the header (88px) and the bottom sheet (66% high)
      const f = plateShot(i, aspect, fovP, mobile ? 1 : 0.8, mobile ? 0.62 : undefined);
      f.sx = mobile ? 0 : -(panelPx / 2) / Math.max(1, w);
      f.sy = mobile ? 0.5 - (88 / Math.max(1, h) + 0.34) / 2 : 0;
      return f;
    });
    posCurve = new THREE.CatmullRomCurve3(shots.map(s => s.pos), false, "centripetal");
    tgtCurve = new THREE.CatmullRomCurve3(shots.map(s => s.tgt), false, "centripetal");
  }

  function resize() {
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    const nextMobile = w < 768;
    mobile = nextMobile;
    // sharp at any size: backing store = CSS size × devicePixelRatio (capped at 2)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    buildShots();
    shadowDirty = true;
  }

  const lightDir = new THREE.Vector3();
  const lastLight = new THREE.Vector3();
  const lastTarget = new THREE.Vector3(1e9, 0, 0);
  let shadowDirty = true;

  const pos = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const labels: StageLabel[] = brand.prints.map(() => ({ x: 0, y: 0, visible: false }));

  function lerpShot(a: Shot, b: Shot, t: number, out: { fov: number; sx: number; sy: number }) {
    out.fov = a.fov + (b.fov - a.fov) * t;
    out.sx = a.sx + (b.sx - a.sx) * t;
    out.sy = a.sy + (b.sy - a.sy) * t;
  }
  const frameShot = { fov: 38, sx: 0, sy: 0 };
  const fPos = new THREE.Vector3();
  const fTgt = new THREE.Vector3();
  const fShot = { fov: 38, sx: 0, sy: 0 };

  function progressAt(seq: number) {
    const P = [0.012, ...route.stopU, 1];
    const i = Math.min(LAST - 1, Math.floor(seq));
    const f = ease(seq - i);
    return P[i] + (P[i + 1] - P[i]) * f;
  }

  function update(dt: number) {
    time += dt;
    seqCur += (seqTarget - seqCur) * damp(dt, 3.4);
    if (Math.abs(seqTarget - seqCur) < 1e-4) seqCur = seqTarget;
    focusAmt += ((focus >= 0 ? 1 : 0) - focusAmt) * damp(dt, 3.2);
    chargeCur += (charge - chargeCur) * damp(dt, 8);
    dawnCur += (dawn - dawnCur) * damp(dt, 1.2);
    ptrCur.lerp(ptr, damp(dt, 2.6));

    // camera along the chapters
    const i = Math.min(LAST - 1, Math.floor(seqCur));
    const f = ease(seqCur - i);
    const t = (i + f) / LAST;
    posCurve.getPoint(t, pos);
    tgtCurve.getPoint(t, tgt);
    lerpShot(shots[i], shots[i + 1], f, frameShot);

    if (focusAmt > 0.001) {
      const fs = focusShots[focusIdx];
      if (focusAmt < 0.02) {
        fPos.copy(fs.pos);
        fTgt.copy(fs.tgt);
        fShot.fov = fs.fov;
        fShot.sx = fs.sx;
        fShot.sy = fs.sy;
      } else {
        // moving between neighbours while focused: glide, never jump
        const a = damp(dt, 2.6);
        fPos.lerp(fs.pos, a);
        fTgt.lerp(fs.tgt, a);
        fShot.fov += (fs.fov - fShot.fov) * a;
        fShot.sx += (fs.sx - fShot.sx) * a;
        fShot.sy += (fs.sy - fShot.sy) * a;
        const lift = heightAt(fPos.x, fPos.z) + 1.2;
        if (fPos.y < lift) fPos.y = lift;
      }
      const k = focusAmt * focusAmt * (3 - 2 * focusAmt);
      pos.lerp(fPos, k);
      tgt.lerp(fTgt, k);
      frameShot.fov += (fShot.fov - frameShot.fov) * k;
      frameShot.sx += (fShot.sx - frameShot.sx) * k;
      frameShot.sy += (fShot.sy - frameShot.sy) * k;
    }

    // pointer parallax (small, never fights the framing)
    tmp.subVectors(tgt, pos).normalize();
    right.crossVectors(tmp, up).normalize();
    const par = (mobile ? 0.12 : 0.32) * brand.scene.effect.parallax;
    pos.addScaledVector(right, ptrCur.x * par * (1 - focusAmt * 0.6));
    pos.y += -ptrCur.y * par * 0.4;
    const clear = heightAt(pos.x, pos.z) + 0.9;
    if (pos.y < clear) pos.y = clear;

    camera.position.copy(pos);
    camera.lookAt(tgt);
    if (Math.abs(camera.fov - frameShot.fov) > 1e-3) camera.fov = frameShot.fov;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -frameShot.sx * w, frameShot.sy * h, w, h);
    camera.updateProjectionMatrix();
    sky.mesh.position.copy(camera.position);

    // the light
    const glow = Math.max(chargeCur * 0.7, dawnCur);
    const az = (L.azimuth + ptrCur.x * L.swing + seqCur * 3) * DEG;
    const el = Math.min(26, Math.max(3, L.elevation - ptrCur.y * 7 + glow * 9)) * DEG;
    lightDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    atmosphere.uLightDir.value.copy(lightDir);
    atmosphere.uDawn.value = glow;
    sun.intensity = 2.7 * (1 + glow * 0.55);
    hemi.intensity = 1.4 + glow * 0.35;
    renderer.toneMappingExposure = 1.05 + glow * 0.12;

    // shadow box follows what the camera looks at
    tmp.copy(tgt);
    tmp.y = heightAt(tgt.x, tgt.z);
    if (tmp.distanceToSquared(lastTarget) > 0.25 || lightDir.distanceToSquared(lastLight) > 1e-5) shadowDirty = true;
    if (shadowDirty) {
      sun.target.position.copy(tmp);
      sun.position.copy(tmp).addScaledVector(lightDir, 60);
      sun.target.updateMatrixWorld();
      renderer.shadowMap.needsUpdate = true;
      lastTarget.copy(tmp);
      lastLight.copy(lightDir);
      shadowDirty = false;
    }

    // world motion
    water.uniforms.uTime.value = time;
    snow.uniforms.uTime.value = time;
    snow.uniforms.uOrigin.value.copy(camera.position);
    snow.uniforms.uScale.value = renderer.getPixelRatio() * (h / 900);
    route.setProgress(progressAt(seqCur), chargeCur, time, focusAmt);
    const reached = brand.prints.map((_, k) => (seqCur >= k + 0.5 ? 1 : 0));
    plates.update(dt, time, {
      hover,
      focus,
      reached,
      bandFromLight: 0.5 + ptrCur.x * 0.55 - (az / DEG - L.azimuth) * 0.004,
    });

    // label anchors above each plate
    for (let k = 0; k < N; k++) {
      const p = plates.plates[k];
      tmp.copy(p.base);
      tmp.y += PLATE_LIFT + PLATE_H + 0.32;
      const d = tmp.distanceTo(camera.position);
      tmp.project(camera);
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && d < 40;
      labels[k].x = (tmp.x * 0.5 + 0.5) * w;
      labels[k].y = (-tmp.y * 0.5 + 0.5) * h;
      labels[k].visible = vis;
    }
  }

  // picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const photos = plates.plates.map(p => p.photo);
  function pickAt(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(photos, false)[0];
    return hit ? (hit.object.userData.plateIndex as number) : -1;
  }
  const isUi = (t: EventTarget | null) =>
    t instanceof Element && !!t.closest("a,button,input,select,textarea,label,[data-ui],[role=dialog]");

  let down: { x: number; y: number; t: number } | null = null;
  function onMove(e: PointerEvent) {
    if (e.pointerType === "mouse") {
      ptr.set((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1);
      const next = isUi(e.target) ? -1 : pickAt(e.clientX, e.clientY);
      if (next !== hover) {
        hover = next;
        document.documentElement.style.cursor = hover >= 0 ? "pointer" : "";
        opts.onHover?.(hover);
      }
    }
  }
  function onDown(e: PointerEvent) {
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
  }
  function onUp(e: PointerEvent) {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 600;
    down = null;
    if (moved > 8 || !quick || isUi(e.target)) return;
    const i = pickAt(e.clientX, e.clientY);
    if (i >= 0) opts.onPick?.(i);
  }
  function onTouch(e: TouchEvent) {
    const t0 = e.touches[0];
    if (!t0) return;
    ptr.set(Math.max(-1, Math.min(1, (t0.clientX / w) * 2 - 1)) * 0.8, 0);
  }
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  window.addEventListener("touchmove", onTouch, { passive: true });

  // loop with pause when hidden
  let raf = 0;
  let last = performance.now();
  let failed = false;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
    last = now;
    try {
      resize();
      update(dt);
      renderer.render(scene, camera);
      opts.onFrame?.({ seq: Math.min(LAST, Math.floor(seqCur) + ease(seqCur - Math.floor(seqCur))), labels });
    } catch (err) {
      fail(String(err));
    }
  }
  function start() {
    if (raf || disposed || failed) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function onVis() {
    if (document.hidden) stop();
    else start();
  }
  document.addEventListener("visibilitychange", onVis);
  function fail(reason: string) {
    if (failed) return;
    failed = true;
    stop();
    opts.onFail(reason);
  }
  canvas.addEventListener("webglcontextlost", e => {
    e.preventDefault();
    fail("context-lost");
  });

  // first frame, then fade in
  resize();
  seqCur = seqTarget;
  update(0.016);
  renderer.render(scene, camera);
  start();
  requestAnimationFrame(() => opts.onReady());

  const api: Stage = {
    setSeq(seq, immediate) {
      seqTarget = Math.max(0, Math.min(LAST, seq));
      if (immediate) seqCur = seqTarget;
    },
    setFocus(i, px) {
      if (i >= 0) focusIdx = i;
      focus = i;
      if (px !== panelPx) {
        panelPx = px;
        buildShots();
      }
    },
    setCharge(c) {
      charge = Math.max(0, Math.min(1, c));
    },
    setDawn(on) {
      dawn = on ? 1 : 0;
    },
    setPointer(nx, ny) {
      ptr.set(nx, ny);
    },
    dispose() {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("touchmove", onTouch);
      document.documentElement.style.cursor = "";
      renderer.dispose();
    },
  };
  if (import.meta.env.DEV) {
    (window as unknown as { __scene: unknown }).__scene = { scene, renderer, sun, hemi, snow, terrain, water, plates, route, sky, camera, api };
  }
  return api;
}
