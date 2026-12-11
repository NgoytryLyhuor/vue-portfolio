import * as THREE from "three";
import { brand } from "@shared/brand.config";
import { heightAt } from "./field";
import { atmosphere, FOG_PARS } from "./atmosphere";

const DEG = Math.PI / 180;

/** The point on the ground just in front of a plate, where the route stops. */
export function stopPoint(i: number): [number, number] {
  const s = brand.prints[i].scene;
  const yaw = s.yaw * DEG;
  return [s.x + Math.sin(yaw) * 1.05, s.z + Math.cos(yaw) * 1.05];
}

function glowTexture(size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function buildRoute(tier: "high" | "low") {
  const S = brand.scene;
  // control points on the ground plane, in order of travel
  const ctrl: THREE.Vector3[] = [new THREE.Vector3(S.trailhead[0], 0, S.trailhead[1])];
  brand.prints.forEach((_, i) => {
    for (const v of S.routeVia[i] ?? []) ctrl.push(new THREE.Vector3(v[0], 0, v[1]));
    const [x, z] = stopPoint(i);
    ctrl.push(new THREE.Vector3(x, 0, z));
  });
  const flat = new THREE.CatmullRomCurve3(ctrl, false, "centripetal", 0.5);
  const flatLen = flat.getLength();
  const n = Math.max(200, Math.round(flatLen / 0.12));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const p = flat.getPointAt(i / n);
    p.y = heightAt(p.x, p.z) + 0.07;
    pts.push(p);
  }
  // light smoothing of the draped heights so the line never zig-zags
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < pts.length - 1; i++) {
      const y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4;
      pts[i].y = Math.max(y, heightAt(pts[i].x, pts[i].z) + 0.05);
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.2);

  // arc-length position (0..1) of each stop
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1];
  const stopU = brand.prints.map((_, i) => {
    const [x, z] = stopPoint(i);
    let best = 0;
    let bd = Infinity;
    for (let k = 0; k < pts.length; k++) {
      const d = (pts[k].x - x) ** 2 + (pts[k].z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return cum[best] / total;
  });

  const uniforms = {
    ...atmosphere,
    uProgress: { value: 0 },
    uLen: { value: total },
    uPulse: { value: 0 },
    uQuiet: { value: 0 },
    uTime: { value: 0 },
    uLit: { value: new THREE.Vector3(1.0, 0.72, 0.56) },
    uAhead: { value: new THREE.Vector3(0.78, 0.84, 0.9) },
  };
  const geo = new THREE.TubeGeometry(curve, tier === "low" ? 900 : 1600, 0.032, 6, false);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vWPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress; uniform float uLen; uniform float uPulse; uniform float uTime; uniform float uQuiet;
      uniform vec3 uLit; uniform vec3 uAhead;
      varying vec2 vUv; varying vec3 vWPos;
      ${FOG_PARS}
      void main() {
        float u = vUv.x;
        float lit = step(u, uProgress);
        float dist = u * uLen;
        if (lit < 0.5) {
          if (fract(dist / 0.34) > 0.5) discard;
        }
        float head = exp(-pow((u - uProgress) * uLen / 0.5, 2.0));
        float wave = exp(-pow(fract(u * 3.0 - uTime * 0.25) - 0.5, 2.0) * 60.0) * uPulse;
        vec3 col = lit > 0.5 ? uLit * (1.05 + head * 0.6 + wave * 0.8) : uAhead * 0.55;
        col = applyFog(col, vWPos);
        float a = (lit > 0.5 ? 0.95 : 0.5) * (1.0 - uQuiet * 0.8);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;

  const head = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: new THREE.Color(1.0, 0.7, 0.52),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      opacity: 0.7,
    }),
  );
  head.scale.setScalar(0.42);
  head.renderOrder = 5;

  const group = new THREE.Group();
  group.add(mesh, head);

  const tmp = new THREE.Vector3();
  function setProgress(p: number, pulse: number, time: number, quiet = 0) {
    uniforms.uQuiet.value = quiet;
    const q = Math.min(1, Math.max(0, p));
    uniforms.uProgress.value = q;
    uniforms.uPulse.value = pulse;
    uniforms.uTime.value = time;
    curve.getPointAt(Math.max(0.0005, q), tmp);
    head.position.copy(tmp);
    head.position.y += 0.04;
    head.visible = q > 0.002;
    (head.material as THREE.SpriteMaterial).opacity = (0.55 + pulse * 0.35) * (1 - quiet * 0.85);
  }

  return { group, curve, stopU, setProgress };
}
