import * as THREE from "three";
import { brand } from "@shared/brand.config";
import { heightAt, LAKES, warp } from "./field";
import { patchAtmosphere } from "./atmosphere";

const T = brand.scene.terrain;
const C = brand.theme.colors;

export function buildTerrain(tier: "high" | "low") {
  const seg = tier === "low" ? 200 : 320;
  const n = seg + 1;
  const pos = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    const z = warp((j / seg) * 2 - 1);
    for (let i = 0; i < n; i++) {
      const x = warp((i / seg) * 2 - 1);
      const k = (j * n + i) * 3;
      pos[k] = x;
      pos[k + 1] = heightAt(x, z);
      pos[k + 2] = z;
    }
  }
  const idx = new Uint32Array(seg * seg * 6);
  let q = 0;
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * n + i;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b;
      idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const uniforms = {
    uSnowline: { value: T.snowline },
    uSpacing: { value: T.contourSpacing },
    uSnow: { value: new THREE.Color("#eef3f7") },
    uRock: { value: new THREE.Color(C.slate) },
    uPine: { value: new THREE.Color(C.pine) },
    uFloor: { value: new THREE.Color("#5a5c55") },
    uLine: { value: new THREE.Color("#3b4b5a") },
    uGlow: { value: new THREE.Color(C.alpenglow) },
    uRoute: { value: 0 },
  };

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0 });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    patchAtmosphere(shader);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWN;")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vWN;
uniform float uSnowline; uniform float uSpacing;
uniform vec3 uSnow, uRock, uPine, uFloor, uLine, uGlow;
float th(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(th(i), th(i+vec2(1,0)), u.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), u.x), u.y); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float h = vWPos.y;
vec3 Nw = normalize(vWN);
float slope = Nw.y;
float nA = tn(vWPos.xz * 0.55);
float nB = tn(vWPos.xz * 2.4 + 7.0);
// fine grain fades out where it would shimmer (far away / grazing)
float px = length(fwidth(vWPos.xz));
float nG = mix(0.5, tn(vWPos.xz * 11.0 + 1.7), 1.0 - smoothstep(0.04, 0.09, px));
float nF = mix(0.5, tn(vWPos.xz * 26.0 - 4.3), 1.0 - smoothstep(0.02, 0.04, px));
float snowEdge = uSnowline + (nA - 0.5) * 1.1;
// crisp, ragged edges (grain-scale noise) instead of wide soft ramps, so rock reads as
// outcrops and gullies rather than blurred smudges
float rag = (nG - 0.5) * 0.12 + (nF - 0.5) * 0.06;
float snow = smoothstep(snowEdge - 0.12, snowEdge + 0.12, h + rag * 2.0) * smoothstep(-0.04, 0.04, slope - 0.36 + (nB - 0.5) * 0.08 + rag * 0.6);
// a thin, even dusting on gentler ground
// only steep faces stay bare, so gentle ground never shows dirty patches
float dust = smoothstep(-0.035, 0.035, slope - mix(0.22, 0.4, smoothstep(1.2, 2.4, h)) + (nB - 0.5) * 0.06 + rag * 0.5) * smoothstep(0.2, 0.6, h) * 0.9;
snow = max(snow, dust);
float flat0 = smoothstep(0.85, 0.97, slope) * (1.0 - smoothstep(0.35, 0.9, h));
// rock: a cold mid grey-blue (blue hour haze), steeper = a little darker, faint grain
vec3 rockCol = mix(uRock, vec3(0.5, 0.57, 0.64), 0.38);
vec3 rock = rockCol * (0.84 + 0.12 * smoothstep(0.45, 0.95, slope) + 0.05 * nB + 0.06 * (nF - 0.5));
vec3 base = rock;
base = mix(base, uFloor * (0.95 + 0.05 * nB), flat0);
base = mix(base, uSnow * (0.93 + 0.07 * nB), snow);
// engraved contour lines
float hc = h / uSpacing;
float fw = fwidth(hc);
float dl = abs(fract(hc - 0.5) - 0.5) / max(fw, 1e-4);
float cLine = 1.0 - smoothstep(0.45, 1.35, dl);
float hm = h / (uSpacing * 5.0);
float fw2 = fwidth(hm);
float dm = abs(fract(hm - 0.5) - 0.5) / max(fw2, 1e-4);
float cMajor = 1.0 - smoothstep(0.6, 1.7, dm);
float fade = 1.0 - smoothstep(0.22, 0.6, fw);
float line = max(cLine * 0.5, cMajor * 0.9) * fade * smoothstep(0.02, 0.2, h);
vec3 inked = mix(base, uLine, 0.62);
base = mix(base, inked, line * (0.35 + 0.45 * snow));
diffuseColor.rgb = base;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(0.92, 0.62, snow);`,
      )
      .replace(
        "#include <aomap_fragment>",
        `// blue hour: the warm low sun reaches the high ground; valleys sit in cold sky light
float sunAmt = mix(0.42, 1.0, smoothstep(1.1, 3.2, h));
reflectedLight.directDiffuse *= sunAmt;
reflectedLight.directSpecular *= sunAmt;
#include <aomap_fragment>`,
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return { mesh, uniforms, material: mat };
}

/** Lake and river surfaces: dark water that mirrors the blurred sky. */
export function buildWater(envMap: THREE.Texture | null) {
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#16212b"),
    roughness: 0.12,
    metalness: 0.0,
    envMap,
    envMapIntensity: 1.1,
  });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    patchAtmosphere(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
vec2 wp = vWPos.xz;
float r1 = sin(wp.x * 3.1 + uTime * 0.7) * sin(wp.y * 2.3 - uTime * 0.5);
float r2 = sin(wp.x * 7.7 - uTime * 1.1 + wp.y * 3.0) * 0.5;
normal = normalize(normal + vec3(r1 * 0.012 + r2 * 0.008, 0.0, r2 * 0.012));`,
      );
  };
  const R = brand.scene.terrain.river;
  const river = new THREE.Mesh(new THREE.PlaneGeometry(160, 160, 1, 1), mat);
  river.rotation.x = -Math.PI / 2;
  river.position.y = R.level;
  river.receiveShadow = true;
  group.add(river);
  for (const L of LAKES) {
    const lake = new THREE.Mesh(new THREE.CircleGeometry(L.radius * 1.4, 64), mat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(L.x, L.level, L.z);
    lake.receiveShadow = true;
    group.add(lake);
  }
  return { group, uniforms };
}
