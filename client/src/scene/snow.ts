import * as THREE from "three";

/** A few slow flakes in a box that follows the camera. Faint by design. */
export function buildSnow(count: number) {
  const BOX = new THREE.Vector3(26, 12, 26);
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = Math.random() * BOX.x;
    pos[i * 3 + 1] = Math.random() * BOX.y;
    pos[i * 3 + 2] = Math.random() * BOX.z;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const uniforms = {
    uTime: { value: 0 },
    uBox: { value: BOX },
    uOrigin: { value: new THREE.Vector3() },
    uScale: { value: 1 },
    uOpacity: { value: 0.55 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform vec3 uBox; uniform vec3 uOrigin; uniform float uScale;
      attribute float aSeed;
      varying float vA;
      void main() {
        vec3 p = position;
        p.y -= uTime * (0.22 + aSeed * 0.18);
        p.x += sin(uTime * 0.4 + aSeed * 30.0) * 0.6 + uTime * 0.08;
        p.z += cos(uTime * 0.3 + aSeed * 17.0) * 0.4;
        // wrap inside a box centred on the camera
        p = mod(p - uOrigin + uBox * 0.5, uBox) + uOrigin - uBox * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vA = smoothstep(0.6, 2.5, d) * (1.0 - smoothstep(9.0, 13.0, d));
        gl_PointSize = uScale * (0.9 + aSeed * 1.4) * 22.0 / max(d, 0.1);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        float a = smoothstep(0.5, 0.1, r) * vA * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.92, 0.95, 0.98, a);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  return { points, uniforms };
}
