/**
 * Shared blue-hour atmosphere: sky colours, direction-aware fog and the sky dome.
 * All colours here are display (sRGB) values; fog is applied after tone mapping.
 */
import * as THREE from "three";

const hex = (h: string) => {
  const c = new THREE.Color();
  c.setStyle(h, THREE.NoColorSpace);
  return new THREE.Vector3(c.r, c.g, c.b);
};

export const SKY = {
  zenith: hex("#121b25"),
  mid: hex("#2c3d4f"),
  horizon: hex("#7b8fa1"),
  warm: hex("#d99a7c"),
  ground: hex("#3a4a58"),
};

/** Uniforms shared by every material that uses the fog chunk. */
export const atmosphere = {
  uLightDir: { value: new THREE.Vector3(-0.9, 0.16, -0.35).normalize() },
  uFogDensity: { value: 0.021 },
  uFogCold: { value: SKY.horizon.clone() },
  uFogWarm: { value: SKY.warm.clone() },
  uDawn: { value: 0 },
};

export const FOG_PARS = /* glsl */ `
uniform vec3 uLightDir;
uniform float uFogDensity;
uniform vec3 uFogCold;
uniform vec3 uFogWarm;
uniform float uDawn;
vec3 applyFog(vec3 col, vec3 wpos) {
  vec3 vd = wpos - cameraPosition;
  float dist = length(vd);
  vec3 dir = vd / max(dist, 1e-4);
  float f = 1.0 - exp(-pow(dist * uFogDensity, 1.5));
  float low = exp(-max(wpos.y, 0.0) * 1.1) * 0.32 * (1.0 - exp(-dist * 0.035));
  f = clamp(f + low, 0.0, 1.0);
  vec2 lx = normalize(uLightDir.xz + 1e-5);
  vec2 dx = normalize(dir.xz + 1e-5);
  float toLight = pow(max(dot(dx, lx), 0.0), 3.0);
  vec3 fc = mix(uFogCold, mix(uFogCold, uFogWarm, 0.55 + 0.25 * uDawn), toLight * (0.55 + 0.35 * uDawn));
  return mix(col, fc, f);
}
`;

/** Patch a built-in material so it uses the shared fog and exposes world position. */
export function patchAtmosphere(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, atmosphere);
  if (!shader.vertexShader.includes("varying vec3 vWPos")) {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
  }
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 vWPos;\n${FOG_PARS}`)
    .replace("#include <fog_fragment>", "gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vWPos);");
}

export function buildSky() {
  const uniforms = {
    ...atmosphere,
    uZenith: { value: SKY.zenith },
    uMid: { value: SKY.mid },
    uHorizon: { value: SKY.horizon },
    uWarm: { value: SKY.warm },
    uGround: { value: SKY.ground },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir; uniform float uDawn;
      uniform vec3 uZenith, uMid, uHorizon, uWarm, uGround;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec3 d = normalize(vDir);
        float y = d.y;
        vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.22, y));
        c = mix(c, uZenith, smoothstep(0.18, 0.75, y));
        vec2 lx = normalize(uLightDir.xz + 1e-5);
        vec2 dx = normalize(d.xz + 1e-5);
        float toL = max(dot(dx, lx), 0.0);
        float band = exp(-max(y + 0.02, 0.0) * (8.0 - 3.0 * uDawn)) * pow(toL, 2.2);
        c = mix(c, uWarm, band * (0.6 + 0.3 * uDawn));
        c += uWarm * 0.08 * uDawn * (1.0 - smoothstep(0.0, 0.5, y));
        c = mix(c, uGround, smoothstep(0.0, -0.25, y));
        // gentle dither against banding
        c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/** Soft environment for glass edges and water: a blurred copy of the sky. */
export function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const { mesh } = buildSky();
  (mesh.material as THREE.ShaderMaterial).depthTest = true;
  scene.add(mesh);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.04);
  pmrem.dispose();
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
  return rt.texture;
}
