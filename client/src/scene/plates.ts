import * as THREE from "three";
import { brand, type PrintItem } from "@shared/brand.config";
import { heightAt, normalAt } from "./field";
import { atmosphere, FOG_PARS } from "./atmosphere";

export const PLATE_W = 2.4;
export const PLATE_H = 1.6;
export const PLATE_LIFT = 0.16;

const DEG = Math.PI / 180;

function radialTexture(inner: string, outer: string, size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function ringTexture(size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, size, size);
  g.strokeStyle = "rgba(255,255,255,1)";
  g.lineWidth = size * 0.035;
  g.beginPath();
  g.arc(size / 2, size / 2, size * 0.4, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = size * 0.012;
  g.beginPath();
  g.arc(size / 2, size / 2, size * 0.47, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** A patch of ground-hugging geometry centred on (cx, cz), turned by yaw. */
function conformingPatch(cx: number, cz: number, w: number, d: number, yaw: number, lift: number, segs = 14) {
  const geo = new THREE.PlaneGeometry(w, d, segs, Math.max(4, Math.round(segs * (d / w))));
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const cs = Math.cos(yaw);
  const sn = Math.sin(yaw);
  for (let i = 0; i < p.count; i++) {
    const lx = p.getX(i);
    const lz = p.getZ(i);
    const x = cx + lx * cs + lz * sn;
    const z = cz - lx * sn + lz * cs;
    p.setXYZ(i, x, heightAt(x, z) + lift, z);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export type Plate = {
  index: number;
  item: PrintItem;
  root: THREE.Group;
  holder: THREE.Group;
  photo: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  open: number;
  base: THREE.Vector3;
  facing: THREE.Vector3;
  hover: number;
  active: number;
  dim: number;
};

export function buildPlates(envMap: THREE.Texture | null) {
  const group = new THREE.Group();
  const plates: Plate[] = [];
  const shadowTex = radialTexture("rgba(0,0,0,1)", "rgba(0,0,0,0)");
  const ringTex = ringTexture();
  const glow = new THREE.Color(brand.theme.colors.alpenglow);

  const edgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#cfe2e8"),
    roughness: 0.08,
    metalness: 0.1,
    envMap,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.92,
    emissive: new THREE.Color("#8fb1c0"),
    emissiveIntensity: 0.12,
  });
  const footMat = new THREE.MeshStandardMaterial({ color: new THREE.Color("#b9c4cb"), roughness: 0.45, metalness: 0.25, envMap, envMapIntensity: 0.8 });

  const T = 0.07; // glass thickness
  const E = 0.035; // edge width
  const edgeGeoH = new THREE.BoxGeometry(PLATE_W + E * 2, E, T);
  const edgeGeoV = new THREE.BoxGeometry(E, PLATE_H, T);
  // slender steel posts; long enough to reach the ground on a slope
  const POST = 2.4;
  const footGeo = new THREE.CylinderGeometry(0.022, 0.022, POST, 10);
  footGeo.translate(0, -POST / 2, 0);

  brand.prints.forEach((item, index) => {
    const { x, z, yaw } = item.scene;
    const yawR = yaw * DEG;
    // stand on the highest ground under the plate so the slope never cuts into the glass;
    // the two posts run down into the ground on the low side
    const cs = Math.cos(yawR);
    const sn = Math.sin(yawR);
    let high = -Infinity;
    for (const s of [-0.55, -0.3, 0, 0.3, 0.55]) {
      for (const d of [-0.2, 0, 0.2]) {
        high = Math.max(high, heightAt(x + s * PLATE_W * cs + d * sn, z - s * PLATE_W * sn + d * cs));
      }
    }
    const base = new THREE.Vector3(x, high, z);
    const facing = new THREE.Vector3(Math.sin(yawR), 0, Math.cos(yawR));

    const root = new THREE.Group();
    root.position.copy(base);
    root.rotation.y = yawR;
    group.add(root);

    const holder = new THREE.Group();
    holder.position.y = PLATE_LIFT + PLATE_H / 2;
    root.add(holder);

    const uniforms: Record<string, THREE.IUniform> = {
      ...atmosphere,
      uMap: { value: null },
      uHasMap: { value: 0 },
      uAspect: { value: PLATE_W / PLATE_H },
      uHover: { value: 0 },
      uDim: { value: 0 },
      uBand: { value: 0.5 },
      uLightCol: { value: new THREE.Vector3(1.0, 0.78, 0.62) },
      uTint: { value: new THREE.Vector3(0.62, 0.68, 0.74) },
    };
    const photoMat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vWPos; varying vec3 vWN;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          vWN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform float uHasMap; uniform float uAspect;
        uniform float uHover; uniform float uDim; uniform float uBand;
        uniform vec3 uLightCol; uniform vec3 uTint;
        varying vec2 vUv; varying vec3 vWPos; varying vec3 vWN;
        ${FOG_PARS}
        void main() {
          vec2 m = vec2(0.035, 0.035 * uAspect);
          vec2 inner = (vUv - m) / (1.0 - 2.0 * m);
          float inside = step(0.0, inner.x) * step(inner.x, 1.0) * step(0.0, inner.y) * step(inner.y, 1.0);
          vec3 photo = uHasMap > 0.5 ? texture2D(uMap, clamp(inner, 0.0, 1.0)).rgb : uTint;
          vec3 paper = vec3(0.90, 0.92, 0.93) * (0.9 + 0.06 * vUv.y);
          vec3 col = mix(paper, photo * 0.94, inside);
          vec3 N = normalize(vWN);
          vec3 V = normalize(cameraPosition - vWPos);
          if (!gl_FrontFacing) { N = -N; col *= 0.42; }
          vec3 R = reflect(-V, N);
          float spec = pow(max(dot(R, normalize(uLightDir)), 0.0), 90.0);
          float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          float band = exp(-pow((vUv.x + (vUv.y - 0.5) * 0.4 - uBand) * 6.0, 2.0));
          col = col * mix(1.0, 0.5, uDim) * (1.0 + uHover * 0.06);
          col += uLightCol * spec * 0.8 + vec3(0.78, 0.85, 0.92) * (fres * 0.22 + band * 0.075);
          col = applyFog(col, vWPos);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_W, PLATE_H), photoMat);
    photo.userData.plateIndex = index;
    photo.castShadow = true;
    holder.add(photo);

    // polished glass edges
    const top = new THREE.Mesh(edgeGeoH, edgeMat);
    top.position.y = PLATE_H / 2 + E / 2;
    const bottom = top.clone();
    bottom.position.y = -PLATE_H / 2 - E / 2;
    const left = new THREE.Mesh(edgeGeoV, edgeMat);
    left.position.x = -PLATE_W / 2 - E / 2;
    const right = left.clone();
    right.position.x = PLATE_W / 2 + E / 2;
    for (const e of [top, bottom, left, right]) {
      e.castShadow = true;
      holder.add(e);
    }

    // two posts from the bottom edge down into the snow
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(s * (PLATE_W / 2 - 0.3), PLATE_LIFT + 0.02, -0.045);
      foot.castShadow = true;
      foot.receiveShadow = true;
      root.add(foot);
    }

    // contact shadow hugging the ground
    const shadow = new THREE.Mesh(
      conformingPatch(x, z, PLATE_W * 1.35, 1.1, yawR, 0.025),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.5, depthWrite: false, color: 0x0b1016, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    shadow.renderOrder = 2;
    group.add(shadow);

    // stop marker ring in front of the plate
    const fx = x + facing.x * 1.05;
    const fz = z + facing.z * 1.05;
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: glow,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const ring = new THREE.Mesh(conformingPatch(fx, fz, 1.1, 1.1, 0, 0.03, 10), ringMat);
    ring.renderOrder = 3;
    group.add(ring);

    plates.push({ index, item, root, holder, photo, uniforms, ring, ringMat, base, facing, hover: 0, active: 0, dim: 0, open: 0 });
  });

  function setTexture(i: number, tex: THREE.Texture) {
    const p = plates[i];
    p.uniforms.uMap.value = tex;
    p.uniforms.uHasMap.value = 1;
  }

  const n = new THREE.Vector3();
  function update(dt: number, time: number, opts: { hover: number; focus: number; reached: number[]; bandFromLight: number }) {
    for (const p of plates) {
      const k = 1 - Math.exp(-dt * 6);
      const hoverT = opts.hover === p.index || opts.focus === p.index ? 1 : 0;
      const dimT = opts.focus >= 0 && opts.focus !== p.index ? 1 : 0;
      p.hover += (hoverT - p.hover) * k;
      p.dim += (dimT - p.dim) * k;
      p.active += ((opts.reached[p.index] ?? 0) - p.active) * k;
      p.holder.position.y = PLATE_LIFT + PLATE_H / 2 + p.hover * 0.1;
      p.holder.rotation.z = Math.sin(time * 1.1 + p.index) * 0.012 * p.hover;
      p.holder.rotation.y = Math.sin(time * 0.7 + p.index * 2.0) * 0.02 * p.hover;
      p.uniforms.uHover.value = p.hover;
      p.uniforms.uDim.value = p.dim;
      p.uniforms.uBand.value = opts.bandFromLight + p.index * 0.07;
      // an open print speaks for itself: its stop ring steps back
      p.open += ((opts.focus === p.index ? 1 : 0) - p.open) * k;
      p.ringMat.opacity = (0.18 + p.active * 0.5 + p.hover * 0.25) * (1 - p.open * 0.85);
    }
    void n;
  }

  return { group, plates, setTexture, update };
}
