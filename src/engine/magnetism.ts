import * as THREE from 'three';
import { DISK_RAD } from './astronomy';

const A1 = DISK_RAD;
const A2 = 60;
const REQ = DISK_RAD / 2;
const MK = 20;

function loopB(a: number, n: number, r: number, y: number): [number, number] {
  let bx = 0;
  let by = 0;
  const dl = (2 * Math.PI * a) / n;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    const rx = r - a * c;
    const rz = -a * sn;
    const d2 = rx * rx + y * y + rz * rz + 1e-9;
    const f = dl / (d2 * Math.sqrt(d2));
    bx += -c * y * f;
    by += (c * rx + sn * rz) * f;
  }
  return [bx, by];
}

const KQ = -loopB(A1, 480, REQ, 0)[1] / loopB(A2, 160, REQ, 0)[1];

function fieldVec(r: number, y: number): [number, number] {
  const p = loopB(A1, 480, r, y);
  const q = loopB(A2, 160, r, y);
  return [p[0] + KQ * q[0], p[1] + KQ * q[1]];
}

function fieldStep(r: number, y: number, dir: number): [number, number, number] {
  const b = fieldVec(r, y);
  const m = Math.hypot(b[0], b[1]) || 1e-12;
  return [(dir * b[0]) / m, (dir * b[1]) / m, m];
}

function tracePolyline(
  r0: number,
  y0: number,
  dir: number
): { pts: Array<[number, number, number]>; closed: boolean } {
  let r = r0;
  let y = y0;
  let closed = false;
  const pts: Array<[number, number, number]> = [];
  for (let n = 0; n < 2200; n++) {
    const h = Math.max(
      1.5,
      Math.min(16, 0.1 * Math.min(Math.hypot(r - A1, y), Math.hypot(r - A2, y)))
    );
    const k1 = fieldStep(r, y, dir);
    const k2 = fieldStep(r + (h / 2) * k1[0], y + (h / 2) * k1[1], dir);
    const k3 = fieldStep(r + (h / 2) * k2[0], y + (h / 2) * k2[1], dir);
    const k4 = fieldStep(r + h * k3[0], y + h * k3[1], dir);
    r += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    pts.push([r, y, k1[2]]);
    if (r * r + y * y > 2300 * 2300) break;
    if (n > 25 && Math.hypot(r - r0, y - y0) < h * 1.1) {
      closed = true;
      break;
    }
  }
  return { pts, closed };
}

const geoSeries = (d0: number, d1: number, n: number) =>
  Array.from({ length: n }, (_, i) => d0 * Math.pow(d1 / d0, n > 1 ? i / (n - 1) : 0));

function buildFieldPolylines(): Array<Array<[number, number, number]>> {
  const R0 = [
    8,
    24,
    40,
    ...geoSeries(14, 420, 7).map((d) => A2 + d),
    ...geoSeries(28, 460, 10).map((d) => A1 - d),
    ...geoSeries(30, 880, 10).map((d) => A1 + d),
  ];
  const polys: Array<Array<[number, number, number]>> = [];
  for (const r0 of R0) {
    const fw = tracePolyline(r0, 0, 1);
    const bw = fw.closed ? { pts: [] } : tracePolyline(r0, 0, -1);
    const seed: [number, number, number] = [r0, 0, fieldStep(r0, 0, 1)[2]];
    const pts = [...bw.pts.reverse(), seed, ...fw.pts];
    if (fw.closed) pts.push(seed);
    polys.push(pts);
  }
  return polys;
}

export interface MagneticSystem {
  fieldLines: THREE.LineSegments;
  ringGroup: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uDir: { value: number };
    uIsolated: { value: number };
  };
  dispose: () => void;
}

export function createMagneticSystem(): MagneticSystem {
  const uniforms = {
    uTime: { value: 0 },
    uDir: { value: 1 },
    uIsolated: { value: 0 },
  };

  // Thinner, crisp dual-polarity (Blue = North, Red = South) field lines
  const fieldMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      attribute float aS;
      attribute float aB;
      attribute float aPol;
      varying float vS, vB, vPol;
      void main() {
        vS = aS;
        vB = aB;
        vPol = aPol;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uIsolated;
      varying float vS, vB, vPol;
      void main() {
        float pulse = 0.55 + 0.45 * sin(vS * 0.016 - uTime * 2.6 * uDir);
        float p = vPol * uDir;
        vec3 northBlue = vec3(0.20, 0.68, 1.00);
        vec3 midNeutral = vec3(0.82, 0.88, 0.98);
        vec3 southRed = vec3(0.96, 0.25, 0.28);
        float t = smoothstep(-0.32, 0.32, p);
        vec3 polColor = mix(southRed, northBlue, t);
        float midBlend = 1.0 - smoothstep(0.0, 0.22, abs(p));
        polColor = mix(polColor, midNeutral, midBlend * 0.45);
        float baseAlpha = mix(0.24, 0.62, vB) * (0.58 + 0.42 * pulse);
        float alpha = clamp(baseAlpha * (uIsolated > 0.5 ? 1.32 : 0.85), 0.14, 0.92);
        gl_FragColor = vec4(polColor, alpha);
      }
    `,
  });

  const polys = buildFieldPolylines();
  const lnb: number[] = [];
  for (const q of polys) {
    for (const v of q) lnb.push(Math.log(v[2]));
  }
  lnb.sort((a, b) => a - b);
  const lo = lnb[Math.floor(lnb.length * 0.05)] ?? 0;
  const hi = lnb[Math.floor(lnb.length * 0.95)] ?? 1;

  const pos: number[] = [];
  const aS: number[] = [];
  const aB: number[] = [];
  const aPol: number[] = [];
  const idx: number[] = [];
  let base = 0;

  for (const q of polys) {
    const S: number[] = [0];
    for (let i = 1; i < q.length; i++) {
      S.push(S[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    }
    const totalS = S[S.length - 1] || 1;
    const Bn = q.map((v) => Math.max(0, Math.min(1, (Math.log(v[2]) - lo) / (hi - lo || 1))));

    // Polarity parameter along the arc: +1 (North/Blue) on first half -> -1 (South/Red) on second half
    const polArr = S.map((s) => 1 - 2 * (s / totalS));

    for (let m = 0; m < MK; m++) {
      const ph = (m / MK) * 2 * Math.PI;
      const c = Math.cos(ph);
      const sn = Math.sin(ph);
      for (let i = 0; i < q.length; i++) {
        pos.push(q[i][0] * c, q[i][1], q[i][0] * sn);
        aS.push(S[i]);
        aB.push(Bn[i]);
        aPol.push(polArr[i]);
        if (i > 0) idx.push(base + i - 1, base + i);
      }
      base += q.length;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  geo.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 1));
  geo.setAttribute('aPol', new THREE.Float32BufferAttribute(aPol, 1));
  geo.setIndex(new THREE.Uint32BufferAttribute(idx, 1));

  const fieldLines = new THREE.LineSegments(geo, fieldMaterial);
  fieldLines.frustumCulled = false;

  const ringGroup = new THREE.Group();
  const ringGeometries: THREE.BufferGeometry[] = [];
  const ringMaterials: THREE.Material[] = [];

  const addTorus = (r: number, tube: number, color: number, opacity: number) => {
    const g = new THREE.TorusGeometry(r, tube, 12, 256);
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
    });
    ringGeometries.push(g);
    ringMaterials.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = Math.PI / 2;
    ringGroup.add(mesh);
  };

  // Antarctic rim ring (South red tint), Polar ring (North blue tint), Equator null (neutral)
  addTorus(A1 + 3, 4.2, 0xf87171, 0.92);
  addTorus(A2, 2.4, 0x38bdf8, 0.95);
  addTorus(REQ, 0.9, 0xe2e8f0, 0.55);

  return {
    fieldLines,
    ringGroup,
    uniforms,
    dispose: () => {
      geo.dispose();
      fieldMaterial.dispose();
      ringGeometries.forEach((g) => g.dispose());
      ringMaterials.forEach((m) => m.dispose());
    },
  };
}
