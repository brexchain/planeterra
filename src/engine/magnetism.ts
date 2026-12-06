import * as THREE from 'three';
import { CernMagneticMode, MagneticFlowMode, MagneticPresetId } from '../types/earth';
import { DISK_RAD } from './astronomy';

const A1 = DISK_RAD;
const A2 = 60;
const REQ = DISK_RAD / 2;
const MK = 28;
const CURVE_SAMPLES = 256;

interface TracedCurve {
  pts: Array<[number, number, number, number]>;
  closed: boolean;
}

interface MagneticBundle {
  dotGeo: THREE.BufferGeometry;
  lineGeo: THREE.BufferGeometry;
  tex: THREE.DataTexture;
}

function packCurvesToMagneticBundle(
  curves: TracedCurve[],
  dotSpacing: number,
  minDots: number,
  maxDots: number,
  worldSpeed: number
): MagneticBundle {
  const validCurves: Array<{
    pts: Array<[number, number, number, number]>;
    S: number[];
    totalS: number;
    closed: boolean;
  }> = [];

  const lnb: number[] = [];
  for (const c of curves) {
    if (c.pts.length < 2) continue;
    const S: number[] = [0];
    for (let i = 1; i < c.pts.length; i++) {
      const ds = Math.hypot(
        c.pts[i][0] - c.pts[i - 1][0],
        c.pts[i][1] - c.pts[i - 1][1],
        c.pts[i][2] - c.pts[i - 1][2]
      );
      S.push(S[i - 1] + (Number.isFinite(ds) ? ds : 0));
    }
    const totalS = S[S.length - 1];
    if (!Number.isFinite(totalS) || totalS < 1e-3) continue;
    validCurves.push({ pts: c.pts, S, totalS, closed: c.closed });
    for (const v of c.pts) {
      if (Number.isFinite(v[3])) lnb.push(Math.log(Math.max(v[3], 1e-12)));
    }
  }

  lnb.sort((a, b) => a - b);
  const lo = lnb[Math.floor(lnb.length * 0.05)] ?? 0;
  const hi = lnb[Math.floor(lnb.length * 0.95)] ?? 1;
  const spanB = hi - lo || 1;

  const numCurves = Math.max(1, validCurves.length);
  const texData = new Float32Array(CURVE_SAMPLES * numCurves * 4);

  const pos: number[] = [];
  const aSeedT: number[] = [];
  const aRow: number[] = [];
  const aClosed: number[] = [];
  const aSpeed: number[] = [];
  const aStream: number[] = [];
  const aDetail: number[] = [];
  const aPairFreq: number[] = [];

  // Screen-space expanded ribbon triangles for crisp customizable line thickness
  const linePos: number[] = [];
  const lineOtherPos: number[] = [];
  const lineSide: number[] = [];
  const lineEnd: number[] = [];
  const lineS: number[] = [];
  const lineB: number[] = [];
  const linePol: number[] = [];
  const lineIdx: number[] = [];
  let lineVertCount = 0;

  for (let row = 0; row < validCurves.length; row++) {
    const { pts, S, totalS, closed } = validCurves[row];
    const rowBase = row * CURVE_SAMPLES * 4;
    let segIdx = 0;

    for (let k = 0; k < CURVE_SAMPLES; k++) {
      const targetS = (k / (CURVE_SAMPLES - 1)) * totalS;
      while (segIdx < S.length - 2 && S[segIdx + 1] < targetS) {
        segIdx++;
      }
      const s0 = S[segIdx];
      const s1 = S[segIdx + 1];
      const f = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
      const p0 = pts[segIdx];
      const p1 = pts[segIdx + 1];

      const x = p0[0] + (p1[0] - p0[0]) * f;
      const y = p0[1] + (p1[1] - p0[1]) * f;
      const z = p0[2] + (p1[2] - p0[2]) * f;
      const bVal = p0[3] + (p1[3] - p0[3]) * f;
      const bn = Math.max(0, Math.min(1, (Math.log(Math.max(bVal, 1e-12)) - lo) / spanB));

      const o = rowBase + k * 4;
      texData[o] = Number.isFinite(x) ? x : 0;
      texData[o + 1] = Number.isFinite(y) ? y : 0;
      texData[o + 2] = Number.isFinite(z) ? z : 0;
      texData[o + 3] = Number.isFinite(bn) ? bn : 0.5;
    }

    // Build screen-space quad strips per segment (stride 2 on ultra-dense polylines for smooth 60fps perf)
    const stride = pts.length > 260 ? 2 : 1;
    let prevPt = pts[0];
    let prevS = S[0];
    let prevB = Math.max(0, Math.min(1, (Math.log(Math.max(prevPt[3], 1e-12)) - lo) / spanB));
    let prevPol = closed ? 0 : 1;

    for (let i = stride; i < pts.length; i += stride) {
      const pt = pts[i];
      const tNorm = S[i] / totalS;
      const bn = Math.max(0, Math.min(1, (Math.log(Math.max(pt[3], 1e-12)) - lo) / spanB));
      const pol = closed ? Math.sin(tNorm * Math.PI * 2) : 1 - 2 * tNorm;

      const ax = prevPt[0];
      const ay = prevPt[1];
      const az = prevPt[2];
      const bx = pt[0];
      const by = pt[1];
      const bz = pt[2];

      if (
        Number.isFinite(ax) &&
        Number.isFinite(ay) &&
        Number.isFinite(az) &&
        Number.isFinite(bx) &&
        Number.isFinite(by) &&
        Number.isFinite(bz)
      ) {
        const base = lineVertCount;
        // v0: start, -side
        linePos.push(ax, ay, az);
        lineOtherPos.push(bx, by, bz);
        lineSide.push(-1);
        lineEnd.push(0);
        lineS.push(prevS);
        lineB.push(prevB);
        linePol.push(prevPol);

        // v1: start, +side
        linePos.push(ax, ay, az);
        lineOtherPos.push(bx, by, bz);
        lineSide.push(1);
        lineEnd.push(0);
        lineS.push(prevS);
        lineB.push(prevB);
        linePol.push(prevPol);

        // v2: end, -side
        linePos.push(bx, by, bz);
        lineOtherPos.push(ax, ay, az);
        lineSide.push(-1);
        lineEnd.push(1);
        lineS.push(S[i]);
        lineB.push(bn);
        linePol.push(pol);

        // v3: end, +side
        linePos.push(bx, by, bz);
        lineOtherPos.push(ax, ay, az);
        lineSide.push(1);
        lineEnd.push(1);
        lineS.push(S[i]);
        lineB.push(bn);
        linePol.push(pol);

        lineIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        lineVertCount += 4;
      }

      prevPt = pt;
      prevS = S[i];
      prevB = bn;
      prevPol = pol;
    }

    const rowV = (row + 0.5) / numCurves;
    // Keep multiple of 4 so opposing Red/Blue streams pair symmetrically at all zoom densities
    const rawDots = Math.max(minDots, Math.min(maxDots, Math.round(totalS / dotSpacing)));
    const numDots = Math.max(4, Math.round(rawDots / 4) * 4);
    const speedNorm = Math.max(0.18, Math.min(2.6, worldSpeed / Math.max(totalS, 24)));
    const stagger = ((row * 0.37) % 1) / numDots;

    for (let d = 0; d < numDots; d++) {
      const t = (d / numDots + stagger) % 1;
      const sIdx = Math.min(CURVE_SAMPLES - 1, Math.floor(t * (CURVE_SAMPLES - 1)));
      const o = rowBase + sIdx * 4;
      pos.push(texData[o], texData[o + 1], texData[o + 2]);
      aSeedT.push(t);
      aRow.push(rowV);
      aClosed.push(closed ? 1.0 : 0.0);
      aSpeed.push(speedNorm);
      // Balanced North (+1) and South (-1) counter-flowing streams
      aStream.push((Math.floor(d / 2) + row) % 2 === 0 ? 1.0 : -1.0);
      // 0 = always visible core dot; 1 = high-frequency detail dot revealed when zoomed out (~30,000 km) or Magnetic Only
      aDetail.push(d % 2 === 1 ? 1.0 : 0.0);
      aPairFreq.push(numDots);
    }
  }

  const tex = new THREE.DataTexture(
    texData,
    CURVE_SAMPLES,
    numCurves,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  dotGeo.setAttribute('aSeedT', new THREE.Float32BufferAttribute(aSeedT, 1));
  dotGeo.setAttribute('aRow', new THREE.Float32BufferAttribute(aRow, 1));
  dotGeo.setAttribute('aClosed', new THREE.Float32BufferAttribute(aClosed, 1));
  dotGeo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(aSpeed, 1));
  dotGeo.setAttribute('aStream', new THREE.Float32BufferAttribute(aStream, 1));
  dotGeo.setAttribute('aDetail', new THREE.Float32BufferAttribute(aDetail, 1));
  dotGeo.setAttribute('aPairFreq', new THREE.Float32BufferAttribute(aPairFreq, 1));

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  lineGeo.setAttribute('aOtherPos', new THREE.Float32BufferAttribute(lineOtherPos, 3));
  lineGeo.setAttribute('aSide', new THREE.Float32BufferAttribute(lineSide, 1));
  lineGeo.setAttribute('aEnd', new THREE.Float32BufferAttribute(lineEnd, 1));
  lineGeo.setAttribute('aS', new THREE.Float32BufferAttribute(lineS, 1));
  lineGeo.setAttribute('aB', new THREE.Float32BufferAttribute(lineB, 1));
  lineGeo.setAttribute('aPol', new THREE.Float32BufferAttribute(linePol, 1));
  lineGeo.setIndex(new THREE.Uint32BufferAttribute(lineIdx, 1));

  return { dotGeo, lineGeo, tex };
}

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

function fieldVecTwoRing(r: number, y: number): [number, number] {
  const p = loopB(A1, 480, r, y);
  const q = loopB(A2, 160, r, y);
  return [p[0] + KQ * q[0], p[1] + KQ * q[1]];
}

function fieldVecEquatorRing(r: number, y: number): [number, number] {
  return loopB(REQ, 320, r, y);
}

/* ---------- "The Big Apple" Plane of Inertia (Bloch Wall Toroid) ---------- */
const APPLE_OUTER_R = 1140;
const APPLE_CORE_R = 36;
const APPLE_INERTIA_RING_R = 480;
const K_APPLE_CORE =
  -loopB(APPLE_OUTER_R, 420, APPLE_INERTIA_RING_R, 0)[1] /
  loopB(APPLE_CORE_R, 140, APPLE_INERTIA_RING_R, 0)[1];

function fieldVecPlaneOfInertia(r: number, y: number): [number, number] {
  const outer = loopB(APPLE_OUTER_R, 420, r, y);
  const core = loopB(APPLE_CORE_R, 140, r, y);
  // Subtle equatorial waist compression so y = 0 (Flat Earth disk) forms a sharp Bloch Plane of Inertia
  const waist = loopB(APPLE_INERTIA_RING_R, 240, r, y);
  return [
    outer[0] + K_APPLE_CORE * core[0] - 0.14 * waist[0],
    outer[1] + K_APPLE_CORE * core[1] - 0.14 * waist[1],
  ];
}

/* ---------- Dual Cell Ferrocell (Symmetric Figure-8 Null Cells) ---------- */
const FERRO_INNER_R = 210;
const FERRO_MID_R = 540;
const FERRO_RIM_R = 990;

function fieldVecDoubleTorusCell(r: number, y: number): [number, number] {
  const cCore = loopB(48, 120, r, y);
  const cInner = loopB(FERRO_INNER_R, 180, r, y);
  const cMid = loopB(FERRO_MID_R, 220, r, y);
  const cRim = loopB(FERRO_RIM_R, 280, r, y);
  return [
    -2.2 * cCore[0] + 1.35 * cInner[0] - 1.15 * cMid[0] + 0.95 * cRim[0],
    -2.2 * cCore[1] + 1.35 * cInner[1] - 1.15 * cMid[1] + 0.95 * cRim[1],
  ];
}

const geoSeries = (d0: number, d1: number, n: number) =>
  Array.from({ length: n }, (_, i) => d0 * Math.pow(d1 / d0, n > 1 ? i / (n - 1) : 0));

function traceAxisymmetricPolyline(
  vecFn: (r: number, y: number) => [number, number],
  r0: number,
  y0: number,
  dir: number,
  nearestRadius: (r: number, y: number) => number,
  maxRadiusBound = 2300,
  stepClamp: [number, number] = [1.5, 16]
): { pts: Array<[number, number, number]>; closed: boolean } {
  const stepFn = (r: number, y: number): [number, number, number] => {
    const b = vecFn(r, y);
    const m = Math.hypot(b[0], b[1]) || 1e-12;
    return [(dir * b[0]) / m, (dir * b[1]) / m, m];
  };

  let r = r0;
  let y = y0;
  let closed = false;
  const pts: Array<[number, number, number]> = [];
  for (let n = 0; n < 2200; n++) {
    const h = Math.max(stepClamp[0], Math.min(stepClamp[1], 0.1 * nearestRadius(r, y)));
    const k1 = stepFn(r, y);
    const k2 = stepFn(r + (h / 2) * k1[0], y + (h / 2) * k1[1]);
    const k3 = stepFn(r + (h / 2) * k2[0], y + (h / 2) * k2[1]);
    const k4 = stepFn(r + h * k3[0], y + h * k3[1]);
    r += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    pts.push([r, y, k1[2]]);
    if (r * r + y * y > maxRadiusBound * maxRadiusBound) break;
    if (n > 25 && Math.hypot(r - r0, y - y0) < h * 1.1) {
      closed = true;
      break;
    }
  }
  return { pts, closed };
}

function buildAxisymmetricMagneticBundle(
  vecFn: (r: number, y: number) => [number, number],
  seeds: Array<[number, number]>,
  nearestRadius: (r: number, y: number) => number,
  azimuthCount = MK,
  maxRadiusBound = 2300,
  stepClamp: [number, number] = [1.5, 16],
  dotSpacing = 9.5,
  worldSpeed = 190
): MagneticBundle {
  const radialPolys: Array<{ pts: Array<[number, number, number]>; closed: boolean }> = [];
  for (const [r0, y0] of seeds) {
    const fw = traceAxisymmetricPolyline(vecFn, r0, y0, 1, nearestRadius, maxRadiusBound, stepClamp);
    const bw = fw.closed
      ? { pts: [] }
      : traceAxisymmetricPolyline(vecFn, r0, y0, -1, nearestRadius, maxRadiusBound, stepClamp);
    const b0 = vecFn(r0, y0);
    const seed: [number, number, number] = [r0, y0, Math.hypot(b0[0], b0[1]) || 1e-12];
    const pts = [...bw.pts.reverse(), seed, ...fw.pts];
    if (fw.closed) pts.push(seed);
    radialPolys.push({ pts, closed: fw.closed });
  }

  const curves: TracedCurve[] = [];
  for (const q of radialPolys) {
    for (let m = 0; m < azimuthCount; m++) {
      const ph = (m / azimuthCount) * 2 * Math.PI;
      const c = Math.cos(ph);
      const sn = Math.sin(ph);
      const pts3d: Array<[number, number, number, number]> = q.pts.map((p) => [
        p[0] * c,
        p[1],
        p[0] * sn,
        p[2],
      ]);
      curves.push({ pts: pts3d, closed: q.closed });
    }
  }

  return packCurvesToMagneticBundle(curves, dotSpacing, 24, 168, worldSpeed);
}

/* ---------- 4-Magnet 90° Dielectric Funnel ("Trichter") Model ---------- */
const R_NP_FUNNEL = 165;
const R_ANT_FUNNEL = 925;
const A_AXIS_CORE = 56;
const A_NP_COIL = 52;
const A_ANT_COIL = 95;

interface CoilSeg {
  x: number;
  y: number;
  z: number;
  lx: number;
  ly: number;
  lz: number;
}

function makeCoilSegments(cx: number, cy: number, cz: number, radius: number, current: number, n: number): CoilSeg[] {
  const segs: CoilSeg[] = [];
  const dl = (2 * Math.PI * radius) / n;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    const c = Math.cos(t);
    const s = Math.sin(t);
    segs.push({
      x: cx + radius * c,
      y: cy,
      z: cz + radius * s,
      lx: s * dl * current,
      ly: 0,
      lz: -c * dl * current,
    });
  }
  return segs;
}

function evalCoilSegments(segs: CoilSeg[], x: number, y: number, z: number, soft2 = 2.5): [number, number, number] {
  let bx = 0;
  let by = 0;
  let bz = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const rx = x - s.x;
    const ry = y - s.y;
    const rz = z - s.z;
    const d2 = rx * rx + ry * ry + rz * rz + soft2;
    const inv = 1 / (d2 * Math.sqrt(d2));
    bx += (s.ly * rz - s.lz * ry) * inv;
    by += (s.lz * rx - s.lx * rz) * inv;
    bz += (s.lx * ry - s.ly * rx) * inv;
  }
  return [bx, by, bz];
}

function buildFourPoleCoilSet(): CoilSeg[] {
  const makeCoils = (wAxis: number, wNP: number, wAnt: number): CoilSeg[] => {
    const segs: CoilSeg[] = [];
    if (wAxis !== 0) segs.push(...makeCoilSegments(0, 0, 0, A_AXIS_CORE, wAxis, 64));
    for (let k = 0; k < 4; k++) {
      const th = (k * Math.PI) / 2;
      const sx = Math.sin(th);
      const cz = Math.cos(th);
      if (wNP !== 0) segs.push(...makeCoilSegments(R_NP_FUNNEL * sx, 0, R_NP_FUNNEL * cz, A_NP_COIL, wNP, 28));
      if (wAnt !== 0) segs.push(...makeCoilSegments(R_ANT_FUNNEL * sx, 0, R_ANT_FUNNEL * cz, A_ANT_COIL, wAnt, 32));
    }
    return segs;
  };

  const wAxis = -3.0;
  const wAnt = 0.75;
  const byBase = evalCoilSegments(makeCoils(wAxis, 0, wAnt), 0, 0, REQ)[1];
  const byNPUnit = evalCoilSegments(makeCoils(0, 1, 0), 0, 0, REQ)[1];
  const wNP = -byBase / (byNPUnit || 1);
  return makeCoils(wAxis, wNP, wAnt);
}

const FOUR_POLE_COILS = buildFourPoleCoilSet();

function fieldVecFourPole3D(x: number, y: number, z: number): [number, number, number] {
  return evalCoilSegments(FOUR_POLE_COILS, x, y, z, 2.5);
}

/* ---------- Birkeland Vortex Helix Global Field ---------- */
const BIRKELAND_COILS: CoilSeg[] = [
  ...makeCoilSegments(0, 0, 0, A2, -2.1, 72),
  ...makeCoilSegments(0, 0, 0, REQ, 0.85, 96),
  ...makeCoilSegments(0, 0, 0, A1, 1.35, 110),
];

function fieldVecBirkelandHelix3D(x: number, y: number, z: number): [number, number, number] {
  const b = evalCoilSegments(BIRKELAND_COILS, x, y, z, 4.0);
  const r2 = x * x + z * z;
  const rr = Math.sqrt(r2);
  // Azimuthal field-aligned Birkeland twist peaking in Arctic & mid-latitude funnels
  const swirl = (0.0028 * Math.exp(-Math.abs(y) / 480)) / Math.pow(r2 + 2800, 0.88);
  const signTwist = rr < REQ ? 1 : -0.65;
  return [b[0] - z * swirl * signTwist, b[1], b[2] + x * swirl * signTwist];
}

function trace3DStreamlineBundle(
  evalFn: (x: number, y: number, z: number) => [number, number, number],
  seeds: Array<[number, number, number]>,
  nearestDistFn: (x: number, y: number, z: number) => number,
  maxRadiusBound: number,
  stepClamp: [number, number],
  dotSpacing = 9.5,
  worldSpeed = 190
): MagneticBundle {
  const traceOne = (x0: number, y0: number, z0: number, dir: number) => {
    const stepFn = (x: number, y: number, z: number): [number, number, number, number] => {
      const b = evalFn(x, y, z);
      const m = Math.hypot(b[0], b[1], b[2]) || 1e-12;
      return [(dir * b[0]) / m, (dir * b[1]) / m, (dir * b[2]) / m, m];
    };

    let x = x0;
    let y = y0;
    let z = z0;
    let closed = false;
    const pts: Array<[number, number, number, number]> = [];

    for (let n = 0; n < 1200; n++) {
      const minD = nearestDistFn(x, y, z);
      const h = Math.max(stepClamp[0], Math.min(stepClamp[1], 0.09 * minD + stepClamp[0] * 0.65));
      const k1 = stepFn(x, y, z);
      const k2 = stepFn(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], z + 0.5 * h * k1[2]);
      const k3 = stepFn(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], z + 0.5 * h * k2[2]);
      const k4 = stepFn(x + h * k3[0], y + h * k3[1], z + h * k3[2]);

      x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      z += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      pts.push([x, y, z, k1[3]]);

      if (x * x + y * y + z * z > maxRadiusBound * maxRadiusBound) break;
      if (n > 20 && Math.hypot(x - x0, y - y0, z - z0) < h * 1.35) {
        closed = true;
        break;
      }
    }
    return { pts, closed };
  };

  const curves: TracedCurve[] = [];
  for (const [x0, y0, z0] of seeds) {
    const fw = traceOne(x0, y0, z0, 1);
    const bw = fw.closed ? { pts: [] } : traceOne(x0, y0, z0, -1);
    const b0 = evalFn(x0, y0, z0);
    const seed: [number, number, number, number] = [x0, y0, z0, Math.hypot(b0[0], b0[1], b0[2]) || 1e-12];
    const pts = [...bw.pts.reverse(), seed, ...fw.pts];
    if (fw.closed) pts.push(seed);
    curves.push({ pts, closed: fw.closed });
  }

  return packCurvesToMagneticBundle(curves, dotSpacing, 24, 156, worldSpeed);
}

function buildFourPoleDielectricBundle(): MagneticBundle {
  const seeds: Array<[number, number, number]> = [];

  for (const rAxis of [3.5, 14, 28, 42]) {
    const count = rAxis < 10 ? 4 : 8;
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      seeds.push([rAxis * Math.sin(th), 0, rAxis * Math.cos(th)]);
    }
  }

  for (let k = 0; k < 4; k++) {
    const th0 = (k * Math.PI) / 2;
    const sx = Math.sin(th0);
    const cz = Math.cos(th0);

    const npX = R_NP_FUNNEL * sx;
    const npZ = R_NP_FUNNEL * cz;
    seeds.push([npX, 0, npZ]);
    for (const dr of [-26, 26]) {
      seeds.push([(R_NP_FUNNEL + dr) * sx, 0, (R_NP_FUNNEL + dr) * cz]);
    }
    for (const side of [-1, 1]) {
      seeds.push([npX + Math.cos(th0) * side * 26, 0, npZ - Math.sin(th0) * side * 26]);
    }

    const antX = R_ANT_FUNNEL * sx;
    const antZ = R_ANT_FUNNEL * cz;
    seeds.push([antX, 0, antZ]);
    for (const dr of [-55, -24, 24, 58]) {
      seeds.push([(R_ANT_FUNNEL + dr) * sx, 0, (R_ANT_FUNNEL + dr) * cz]);
    }
    for (const side of [-1, 1]) {
      seeds.push([antX + Math.cos(th0) * side * 44, 0, antZ - Math.sin(th0) * side * 44]);
    }

    for (const rMid of [340, 460, 540, 680]) {
      seeds.push([rMid * sx, 0, rMid * cz]);
    }
  }

  return trace3DStreamlineBundle(
    fieldVecFourPole3D,
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(x, y, z), Math.abs(rr - R_ANT_FUNNEL), Math.abs(rr - R_NP_FUNNEL));
    },
    2350,
    [2.2, 11.5],
    9.5,
    190
  );
}

function buildBirkelandHelixBundle(): MagneticBundle {
  const seeds: Array<[number, number, number]> = [];
  const azCount = 14;
  for (const rRing of [14, 34, 95, 195, 330, 560, 740, 1140]) {
    const n = rRing < 50 ? 10 : azCount;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + (rRing > 250 ? 0.14 : 0);
      seeds.push([rRing * Math.sin(th), 0, rRing * Math.cos(th)]);
    }
  }
  return trace3DStreamlineBundle(
    fieldVecBirkelandHelix3D,
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(rr - A2, y), Math.hypot(rr - REQ, y), Math.hypot(rr - A1, y));
    },
    2450,
    [2.4, 13.5],
    9.5,
    195
  );
}

/* ---------- CERN Large Hadron Collider (LHC) Localized Magnetic Engine ---------- */
const CERN_R_OUTER = 46;
const CERN_R_INNER = 19;
const CERN_R_NULL = 32;
const CERN_AXIS_R = 5.5;
const CERN_QUAD_R = 39;

const CERN_S_GENEVA = ((90 - 46.233) / 180) * DISK_RAD;
const CERN_LON_RAD = (6.0557 * Math.PI) / 180;
const CERN_NP_LOCAL_X = -CERN_S_GENEVA * Math.sin(CERN_LON_RAD);
const CERN_NP_LOCAL_Z = -CERN_S_GENEVA * Math.cos(CERN_LON_RAD);
const CERN_NP_DIST = Math.hypot(CERN_NP_LOCAL_X, CERN_NP_LOCAL_Z);
const CERN_DIR_U_X = CERN_NP_LOCAL_X / CERN_NP_DIST;
const CERN_DIR_U_Z = CERN_NP_LOCAL_Z / CERN_NP_DIST;
const CERN_PERP_W_X = -CERN_DIR_U_Z;
const CERN_PERP_W_Z = CERN_DIR_U_X;

const CERN_KQ = -loopB(CERN_R_OUTER, 220, CERN_R_NULL, 0)[1] / loopB(CERN_R_INNER, 120, CERN_R_NULL, 0)[1];

function buildCernOneRingCoupledCoils(): CoilSeg[] {
  const segs: CoilSeg[] = [];
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 1.0, 96));
  segs.push(...makeCoilSegments(CERN_NP_LOCAL_X, 0, CERN_NP_LOCAL_Z, A2, -1.65, 96));
  return segs;
}

const CERN_ONE_RING_COILS = buildCernOneRingCoupledCoils();

function findCernNorthPoleNullDistance(): number {
  let bestD = 96;
  let bestMag = Infinity;
  for (let i = 0; i <= 320; i++) {
    const d = 54 + (116 * i) / 320;
    const b = evalCoilSegments(CERN_ONE_RING_COILS, d * CERN_DIR_U_X, 0, d * CERN_DIR_U_Z, 0.35);
    const mag = Math.hypot(b[0], b[1], b[2]);
    if (mag < bestMag) {
      bestMag = mag;
      bestD = d;
    }
  }
  let lo = bestD - 1.5;
  let hi = bestD + 1.5;
  for (let step = 0; step < 18; step++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    const b1 = evalCoilSegments(CERN_ONE_RING_COILS, m1 * CERN_DIR_U_X, 0, m1 * CERN_DIR_U_Z, 0.35);
    const b2 = evalCoilSegments(CERN_ONE_RING_COILS, m2 * CERN_DIR_U_X, 0, m2 * CERN_DIR_U_Z, 0.35);
    if (Math.hypot(b1[0], b1[1], b1[2]) < Math.hypot(b2[0], b2[1], b2[2])) {
      hi = m2;
    } else {
      lo = m1;
    }
  }
  return 0.5 * (lo + hi);
}

const CERN_NULL_DIST_UNITS = findCernNorthPoleNullDistance();
const CERN_NULL_X = CERN_NULL_DIST_UNITS * CERN_DIR_U_X;
const CERN_NULL_Z = CERN_NULL_DIST_UNITS * CERN_DIR_U_Z;
const CERN_VORTEX_OFFSET = 28;
const CERN_NULL_DIST_KM = Math.round(CERN_NULL_DIST_UNITS * ((Math.PI * 6371) / DISK_RAD));

function evalCernOneRingField(
  x: number,
  y: number,
  z: number,
  twistEnabled: boolean
): [number, number, number] {
  const b = evalCoilSegments(CERN_ONE_RING_COILS, x, y, z, 0.45);
  if (!twistEnabled) return b;

  const dxNull = x - CERN_NULL_X;
  const dzNull = z - CERN_NULL_Z;
  const distNull2 = dxNull * dxNull + y * y + dzNull * dzNull;
  const nullGuard = distNull2 / (distNull2 + 42);

  const v1x = CERN_NULL_X + CERN_VORTEX_OFFSET * CERN_PERP_W_X;
  const v1z = CERN_NULL_Z + CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
  const v2x = CERN_NULL_X - CERN_VORTEX_OFFSET * CERN_PERP_W_X;
  const v2z = CERN_NULL_Z - CERN_VORTEX_OFFSET * CERN_PERP_W_Z;

  const r1x = x - v1x;
  const r1z = z - v1z;
  const d1_2 = r1x * r1x + y * y + r1z * r1z;
  const w1 = (0.0022 * nullGuard) / Math.pow(d1_2 + 180, 1.15);

  const r2x = x - v2x;
  const r2z = z - v2z;
  const d2_2 = r2x * r2x + y * y + r2z * r2z;
  const w2 = (0.0022 * nullGuard) / Math.pow(d2_2 + 180, 1.15);

  const rC2 = x * x + y * y + z * z;
  const wC = (0.0014 * nullGuard) / Math.pow(rC2 + 320, 1.1);
  const rNx = x - CERN_NP_LOCAL_X;
  const rNz = z - CERN_NP_LOCAL_Z;
  const rN2 = rNx * rNx + y * y + rNz * rNz;
  const wN = (0.0019 * nullGuard) / Math.pow(rN2 + 480, 1.1);

  const swirlX = -r1z * w1 + r2z * w2 - z * wC + rNz * wN;
  const swirlZ = r1x * w1 - r2x * w2 + x * wC - rNx * wN;
  const swirlY = 0.22 * y * (w1 - w2);

  return [b[0] + swirlX, b[1] + swirlY, b[2] + swirlZ];
}

function cernFieldTwoNested(r: number, y: number): [number, number] {
  const p = loopB(CERN_R_OUTER, 200, r, y);
  const q = loopB(CERN_R_INNER, 120, r, y);
  return [p[0] + CERN_KQ * q[0], p[1] + CERN_KQ * q[1]];
}

function buildCernFourPoleCoils(): CoilSeg[] {
  const segs: CoilSeg[] = [];
  segs.push(...makeCoilSegments(0, 0, 0, CERN_AXIS_R, -2.4, 36));
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    segs.push(
      ...makeCoilSegments(CERN_QUAD_R * Math.sin(th), 0, CERN_QUAD_R * Math.cos(th), 9.5, 0.85, 24)
    );
  }
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 0.35, 64));
  return segs;
}

const CERN_FOUR_POLE_COILS = buildCernFourPoleCoils();

function buildCernMagneticBundle(mode: CernMagneticMode, twistEnabled: boolean): MagneticBundle {
  if (mode === 'oneRing') {
    const seeds: Array<[number, number, number]> = [];
    for (const rC of [5, 16, 28, 38]) {
      const count = rC < 10 ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        seeds.push([rC * Math.sin(th), 0, rC * Math.cos(th)]);
      }
    }
    for (const rOut of [56, 72]) {
      for (let i = 0; i < 6; i++) {
        const th = (i / 6) * Math.PI * 2;
        seeds.push([rOut * Math.sin(th), 0, rOut * Math.cos(th)]);
      }
    }
    for (const d of [58, 72, 84, CERN_NULL_DIST_UNITS - 8, CERN_NULL_DIST_UNITS + 8, 126, 152, 174]) {
      const bx = d * CERN_DIR_U_X;
      const bz = d * CERN_DIR_U_Z;
      seeds.push([bx, 0, bz]);
      for (const latOff of [-38, -22, -10, 10, 22, 38]) {
        seeds.push([bx + latOff * CERN_PERP_W_X, 0, bz + latOff * CERN_PERP_W_Z]);
      }
    }
    for (const side of [-1, 1]) {
      const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
      const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
      seeds.push([vx, 5, vz], [vx, -5, vz], [vx + side * 12 * CERN_PERP_W_X, 0, vz + side * 12 * CERN_PERP_W_Z]);
    }
    for (const rNP of [16, 38, 76]) {
      const count = rNP < 20 ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        seeds.push([CERN_NP_LOCAL_X + rNP * Math.sin(th), 0, CERN_NP_LOCAL_Z + rNP * Math.cos(th)]);
      }
    }

    return trace3DStreamlineBundle(
      (x, y, z) => evalCernOneRingField(x, y, z, twistEnabled),
      seeds,
      (x, y, z) => {
        const rC = Math.hypot(Math.hypot(x, z) - CERN_R_OUTER, y);
        const rN = Math.hypot(Math.hypot(x - CERN_NP_LOCAL_X, z - CERN_NP_LOCAL_Z) - A2, y);
        const rNull = Math.hypot(x - CERN_NULL_X, y, z - CERN_NULL_Z);
        return Math.min(rC, rN, rNull * 0.75 + 2.0);
      },
      390,
      [0.8, 4.2],
      4.2,
      54
    );
  }

  if (mode === 'twoNested') {
    const seeds: Array<[number, number]> = [
      [2.5, 0],
      [6.5, 0],
      [11, 0],
      [15, 0],
      [23, 0],
      [28, 0],
      [36, 0],
      [41, 0],
      [52, 0],
      [60, 0],
      [72, 0],
    ];
    return buildAxisymmetricMagneticBundle(
      cernFieldTwoNested,
      seeds,
      (r, y) => Math.min(Math.hypot(r - CERN_R_OUTER, y), Math.hypot(r - CERN_R_INNER, y)),
      22,
      145,
      [0.32, 2.0],
      3.8,
      46
    );
  }

  const seeds: Array<[number, number, number]> = [];
  for (const rAxis of [1.8, 3.8, 7.5]) {
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * Math.PI * 2;
      seeds.push([rAxis * Math.sin(th), 0, rAxis * Math.cos(th)]);
    }
  }
  for (let k = 0; k < 4; k++) {
    const th0 = (k * Math.PI) / 2;
    const sx = Math.sin(th0);
    const cz = Math.cos(th0);
    for (const rPt of [14, 22, 30, 39, 44, 53]) {
      seeds.push([rPt * sx, 0, rPt * cz]);
    }
    const qx = CERN_QUAD_R * sx;
    const qz = CERN_QUAD_R * cz;
    for (const side of [-1, 1]) {
      seeds.push([qx + Math.cos(th0) * side * 6.5, 0, qz - Math.sin(th0) * side * 6.5]);
    }
  }

  return trace3DStreamlineBundle(
    (x, y, z) => evalCoilSegments(CERN_FOUR_POLE_COILS, x, y, z, 0.35),
    seeds,
    (x, y, z) => {
      const rr = Math.hypot(x, z);
      return Math.min(Math.hypot(x, y, z), Math.abs(rr - CERN_QUAD_R), Math.abs(rr - CERN_R_OUTER));
    },
    130,
    [0.35, 1.8],
    3.5,
    42
  );
}

export interface MagneticSystem {
  fieldDots: THREE.Points;
  fieldLines: THREE.Mesh;
  ringGroup: THREE.Group;
  cernGroup: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uDir: { value: number };
    uFlowMode: { value: number };
    uIsolated: { value: number };
    uPixelRatio: { value: number };
    uCamDist: { value: number };
    uDotScale: { value: number };
    uLineWidth: { value: number };
    uResolution: { value: THREE.Vector2 };
  };
  setDotsVisible: (visible: boolean) => void;
  setLinesVisible: (visible: boolean) => void;
  setPreset: (preset: MagneticPresetId) => void;
  getPreset: () => MagneticPresetId;
  setFlowMode: (mode: MagneticFlowMode) => void;
  getFlowMode: () => MagneticFlowMode;
  setDotScale: (scale: number) => void;
  getDotScale: () => number;
  setLineWidth: (width: number) => void;
  getLineWidth: () => number;
  setCernActive: (active: boolean) => void;
  setCernMode: (mode: CernMagneticMode) => void;
  getCernMode: () => CernMagneticMode;
  setCernVortexTwist: (enabled: boolean) => void;
  getCernVortexTwist: () => boolean;
  getCernNullDistanceKm: () => number;
  dispose: () => void;
}

export function createMagneticSystem(): MagneticSystem {
  const uniforms = {
    uTime: { value: 0 },
    uDir: { value: 1 },
    uFlowMode: { value: 0 }, // 0 = DC Counter-Toroidal flow, 1 = AC Up/Down oscillation
    uIsolated: { value: 0 },
    uPixelRatio: { value: 1 },
    uCamDist: { value: 1900 },
    uDotScale: { value: 1.0 },
    uLineWidth: { value: 1.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
  };

  // Screen-space expanded ribbon filament shader so line thickness adjusts smoothly across all WebGL drivers
  const lineMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uDir: uniforms.uDir,
      uIsolated: uniforms.uIsolated,
      uPixelRatio: uniforms.uPixelRatio,
      uCamDist: uniforms.uCamDist,
      uLineWidth: uniforms.uLineWidth,
      uResolution: uniforms.uResolution,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: `
      uniform float uPixelRatio, uCamDist, uLineWidth, uIsolated;
      uniform vec2 uResolution;
      attribute vec3 aOtherPos;
      attribute float aSide;
      attribute float aEnd;
      attribute float aS;
      attribute float aB;
      attribute float aPol;
      varying float vS, vB, vPol, vSide, vZoomBoost;
      void main() {
        vS = aS;
        vB = aB;
        vPol = aPol;
        vSide = aSide;

        float zoomOutT = smoothstep(800.0, 1500.0, uCamDist);
        float farOrbitT = smoothstep(1500.0, 3600.0, uCamDist);
        vZoomBoost = zoomOutT;
        float zoomWidthBoost = 1.0 + 0.95 * zoomOutT + 0.85 * farOrbitT;

        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 clipOther = projectionMatrix * modelViewMatrix * vec4(aOtherPos, 1.0);

        float wA = abs(clip.w) > 1e-4 ? clip.w : 1e-4;
        float wB = abs(clipOther.w) > 1e-4 ? clipOther.w : 1e-4;
        vec2 ndcA = clip.xy / wA;
        vec2 ndcB = clipOther.xy / wB;

        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 delta = (aEnd > 0.5 ? (ndcA - ndcB) : (ndcB - ndcA)) * vec2(aspect, 1.0);
        float len = length(delta);
        vec2 dir = len > 1e-5 ? delta / len : vec2(1.0, 0.0);
        vec2 perp = vec2(-dir.y, dir.x);

        float pxWidth = max(0.75, mix(1.15, 2.4, aB) * uLineWidth * zoomWidthBoost * (uIsolated > 0.5 ? 1.25 : 1.0));
        vec2 pxScale = (pxWidth * uPixelRatio) / max(uResolution, vec2(1.0));
        clip.xy += vec2(perp.x / max(aspect, 0.1), perp.y) * aSide * pxScale * clip.w;
        gl_Position = clip;
      }
    `,
    fragmentShader: `
      uniform float uTime, uDir, uIsolated;
      varying float vS, vB, vPol, vSide, vZoomBoost;
      void main() {
        float pulse = 0.55 + 0.45 * sin(vS * 0.016 - uTime * 2.6 * uDir);
        float p = vPol * uDir;
        vec3 northBlue = vec3(0.20, 0.68, 1.00);
        vec3 midNeutral = vec3(0.84, 0.90, 0.98);
        vec3 southRed = vec3(0.96, 0.25, 0.28);
        float t = smoothstep(-0.32, 0.32, p);
        vec3 polColor = mix(southRed, northBlue, t);
        float midBlend = 1.0 - smoothstep(0.0, 0.22, abs(p));
        polColor = mix(polColor, midNeutral, midBlend * 0.45);
        float edgeAA = 1.0 - smoothstep(0.38, 1.0, abs(vSide));
        float baseAlpha = mix(0.24, 0.66, vB) * (0.58 + 0.42 * pulse) * edgeAA;
        float alpha = clamp(baseAlpha * (uIsolated > 0.5 ? 1.22 : 0.82) * (1.0 + 0.36 * vZoomBoost), 0.0, 0.92);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(polColor, alpha);
      }
    `,
  });

  const makeDotMaterial = (initialTex: THREE.DataTexture) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: uniforms.uTime,
        uDir: uniforms.uDir,
        uFlowMode: uniforms.uFlowMode,
        uIsolated: uniforms.uIsolated,
        uPixelRatio: uniforms.uPixelRatio,
        uCamDist: uniforms.uCamDist,
        uDotScale: uniforms.uDotScale,
        uCurveTex: { value: initialTex },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform sampler2D uCurveTex;
        uniform float uTime, uDir, uFlowMode, uIsolated, uPixelRatio, uCamDist, uDotScale;
        attribute float aSeedT;
        attribute float aRow;
        attribute float aClosed;
        attribute float aSpeed;
        attribute float aStream;
        attribute float aDetail;
        attribute float aPairFreq;
        varying float vB, vPol, vEdgeFade, vPulse, vCollide, vDetailGain, vZoomOut;

        vec4 sampleCurve(float t, float rowV) {
          float s = clamp(t, 0.0, 1.0) * 255.0;
          float i0 = floor(s);
          float i1 = min(255.0, i0 + 1.0);
          float f = s - i0;
          vec4 p0 = texture2D(uCurveTex, vec2((i0 + 0.5) / 256.0, rowV));
          vec4 p1 = texture2D(uCurveTex, vec2((i1 + 0.5) / 256.0, rowV));
          return mix(p0, p1, f);
        }

        void main() {
          // Keep dots fine and compact at <=20,000 km (<=1000 units), scaling up cleanly at 30,000+ km (1500+ units)
          float zoomOutT = smoothstep(1050.0, 1750.0, uCamDist);
          float farOrbitT = smoothstep(1750.0, 3600.0, uCamDist);
          float detailT = smoothstep(820.0, 1480.0, uCamDist);
          vZoomOut = zoomOutT;
          float detailGain = (aDetail > 0.5 && uIsolated < 0.5) ? detailT : 1.0;
          if (detailGain < 0.03) {
            gl_PointSize = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vDetailGain = detailGain;

          float dirStream = uDir * aStream;
          float t;
          float polSign;
          float phaseShift;
          if (uFlowMode < 0.5) {
            phaseShift = uTime * 0.24 * aSpeed;
            t = fract(aSeedT + phaseShift * dirStream);
            polSign = dirStream;
            vPulse = 0.78 + 0.22 * sin(t * 18.84955 - uTime * 3.4 * dirStream);
          } else {
            float omega = 2.6;
            float osc = sin(uTime * omega);
            float vel = cos(uTime * omega);
            float amp = clamp(0.16 * aSpeed, 0.06, 0.26);
            phaseShift = amp * osc;
            t = fract(aSeedT + phaseShift * dirStream);
            polSign = dirStream * vel;
            vPulse = 0.68 + 0.32 * abs(vel);
          }

          float pairFreq = aPairFreq * (uIsolated > 0.5 || detailT > 0.5 ? 0.5 : 0.25);
          float crossWave = abs(sin(3.14159265 * pairFreq * abs(phaseShift)));
          vCollide = pow(crossWave, 6.0);

          vec4 cur = sampleCurve(t, aRow);
          vPol = clamp(polSign, -1.0, 1.0);
          vB = cur.a;
          vEdgeFade = aClosed > 0.5 ? 1.0 : smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.93, 1.0, t));

          vec4 mvPosition = modelViewMatrix * vec4(cur.xyz, 1.0);
          float zoomSizeScale = 1.0 + 1.65 * zoomOutT + 1.15 * farOrbitT;
          float sizeBase = mix(1350.0, 2450.0, cur.a)
            * (uIsolated > 0.5 ? 1.15 : 1.0)
            * (1.0 + 0.34 * vCollide)
            * zoomSizeScale
            * uDotScale;
          float minPx = max(0.75, (1.05 + 2.8 * zoomOutT + 1.8 * farOrbitT) * uDotScale);
          float maxPx = max(minPx + 0.5, (uIsolated > 0.5 ? 7.2 : 4.8) * (1.0 + 1.05 * zoomOutT + 0.35 * farOrbitT) * (1.0 + 0.25 * vCollide) * uDotScale);
          gl_PointSize = clamp((sizeBase * uPixelRatio) / max(-mvPosition.z, 120.0), minPx, maxPx);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uIsolated;
        varying float vB, vPol, vEdgeFade, vPulse, vCollide, vDetailGain, vZoomOut;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c) * 2.0;
          if (r > 1.0) discard;

          float core = exp(-r * r * 4.4);
          float halo = smoothstep(1.0, 0.12, r) * 0.58;
          float shape = max(core, halo);

          vec3 northBlue = vec3(0.20, 0.74, 1.00);
          vec3 midSilver = vec3(0.90, 0.95, 1.00);
          vec3 southRed = vec3(1.00, 0.26, 0.32);

          float t = smoothstep(-0.35, 0.35, vPol);
          vec3 polColor = mix(southRed, northBlue, t);
          float midBlend = 1.0 - smoothstep(0.0, 0.22, abs(vPol));
          polColor = mix(polColor, midSilver, midBlend * 0.45);
          polColor = mix(polColor, vec3(1.0), clamp(vCollide * 0.92 + core * 0.40, 0.0, 1.0));

          float alpha = shape * vEdgeFade * vDetailGain * mix(0.48, 0.98, vB) * vPulse * (uIsolated > 0.5 ? 1.0 : 0.90) * (1.0 + 0.16 * vZoomOut);
          alpha = clamp(alpha, 0.0, 1.0);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(polColor, alpha);
        }
      `,
    });

  const cachedBundles: Partial<Record<MagneticPresetId, MagneticBundle>> = {};
  const cachedCernBundles: Record<string, MagneticBundle> = {};
  const ringGeometries: THREE.BufferGeometry[] = [];
  const ringMaterials: THREE.Material[] = [];

  const ringGroup = new THREE.Group();
  const ringSubGroups: Record<MagneticPresetId, THREE.Group> = {
    twoRing: new THREE.Group(),
    equatorRing: new THREE.Group(),
    fourPoleDielectric: new THREE.Group(),
    planeOfInertia: new THREE.Group(),
    birkelandHelix: new THREE.Group(),
    doubleTorusCell: new THREE.Group(),
  };
  Object.values(ringSubGroups).forEach((g) => ringGroup.add(g));

  const addTorusTo = (
    target: THREE.Group,
    r: number,
    tube: number,
    color: number,
    opacity: number,
    x = 0,
    y = 0,
    z = 0
  ) => {
    const g = new THREE.TorusGeometry(r, tube, 12, 192);
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
    });
    ringGeometries.push(g);
    ringMaterials.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    target.add(mesh);
  };

  // Preset 1: 2 coaxial ring magnets
  addTorusTo(ringSubGroups.twoRing, A1 + 3, 4.2, 0xf87171, 0.92);
  addTorusTo(ringSubGroups.twoRing, A2, 2.4, 0x38bdf8, 0.95);
  addTorusTo(ringSubGroups.twoRing, REQ, 0.9, 0xe2e8f0, 0.55);

  // Preset 2: Single Equatorial ring magnet
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0x38bdf8, 0.95, 0, 2, 0);
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0xf87171, 0.95, 0, -2, 0);

  // Preset 3: 4×90° Dielectric Funnel
  addTorusTo(ringSubGroups.fourPoleDielectric, A_AXIS_CORE, 2.8, 0xf8fafc, 0.92, 0, 2, 0);
  addTorusTo(ringSubGroups.fourPoleDielectric, 14, 1.8, 0x38bdf8, 0.95, 0, 0, 0);
  addTorusTo(ringSubGroups.fourPoleDielectric, REQ, 1.2, 0xe2e8f0, 0.5, 0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    const sx = Math.sin(th);
    const cz = Math.cos(th);
    addTorusTo(ringSubGroups.fourPoleDielectric, 34, 2.2, 0x38bdf8, 0.94, R_NP_FUNNEL * sx, 2, R_NP_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 22, 1.6, 0xf87171, 0.85, R_NP_FUNNEL * sx, -2, R_NP_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 64, 3.4, 0xf87171, 0.94, R_ANT_FUNNEL * sx, 2, R_ANT_FUNNEL * cz);
    addTorusTo(ringSubGroups.fourPoleDielectric, 44, 2.4, 0x38bdf8, 0.9, R_ANT_FUNNEL * sx, -2, R_ANT_FUNNEL * cz);
  }

  // Preset 4: "The Big Apple" Plane of Inertia (Flat Earth Disk = equatorial Bloch wall at y = 0)
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_CORE_R, 2.8, 0x38bdf8, 0.96, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_INERTIA_RING_R, 1.4, 0xf8fafc, 0.72, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, A1, 2.2, 0xfef08a, 0.6, 0, 0, 0);
  addTorusTo(ringSubGroups.planeOfInertia, APPLE_OUTER_R, 4.6, 0xf87171, 0.9, 0, 0, 0);
  const blochPlaneGeo = new THREE.RingGeometry(APPLE_CORE_R + 6, APPLE_OUTER_R - 8, 128);
  const blochPlaneMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  ringGeometries.push(blochPlaneGeo);
  ringMaterials.push(blochPlaneMat);
  const blochPlane = new THREE.Mesh(blochPlaneGeo, blochPlaneMat);
  blochPlane.rotation.x = Math.PI / 2;
  ringSubGroups.planeOfInertia.add(blochPlane);

  // Preset 5: Birkeland Vortex Helix
  addTorusTo(ringSubGroups.birkelandHelix, A2, 2.6, 0x38bdf8, 0.96);
  addTorusTo(ringSubGroups.birkelandHelix, REQ, 2.0, 0x22d3ee, 0.85);
  addTorusTo(ringSubGroups.birkelandHelix, A1, 3.8, 0xf87171, 0.9);

  // Preset 6: Dual Cell Ferrocell 8-Lobe
  addTorusTo(ringSubGroups.doubleTorusCell, 48, 2.4, 0x38bdf8, 0.96);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_INNER_R, 2.6, 0xf87171, 0.92);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_MID_R, 3.0, 0x38bdf8, 0.9);
  addTorusTo(ringSubGroups.doubleTorusCell, FERRO_RIM_R, 3.8, 0xf87171, 0.92);

  const getBundleForPreset = (preset: MagneticPresetId): MagneticBundle => {
    const existing = cachedBundles[preset];
    if (existing) return existing;

    let built: MagneticBundle;
    if (preset === 'twoRing') {
      const seeds: Array<[number, number]> = [
        [8, 0],
        [24, 0],
        [40, 0],
        ...geoSeries(14, 420, 7).map((d): [number, number] => [A2 + d, 0]),
        ...geoSeries(28, 460, 10).map((d): [number, number] => [A1 - d, 0]),
        ...geoSeries(30, 880, 10).map((d): [number, number] => [A1 + d, 0]),
      ];
      built = buildAxisymmetricMagneticBundle(fieldVecTwoRing, seeds, (r, y) =>
        Math.min(Math.hypot(r - A1, y), Math.hypot(r - A2, y))
      );
    } else if (preset === 'equatorRing') {
      const seeds: Array<[number, number]> = [
        [20, 0],
        [65, 0],
        [130, 0],
        [220, 0],
        [320, 0],
        [410, 0],
        [455, 0],
        [545, 0],
        [595, 0],
        [680, 0],
        [790, 0],
        [930, 0],
        [1120, 0],
      ];
      built = buildAxisymmetricMagneticBundle(fieldVecEquatorRing, seeds, (r, y) =>
        Math.hypot(r - REQ, y)
      );
    } else if (preset === 'planeOfInertia') {
      // Big Apple hyperboloid-torus silhouette centered right on Flat Disk y = 0 Plane of Inertia
      const seeds: Array<[number, number]> = [
        [6, 0],
        [14, 0],
        [24, 0],
        ...geoSeries(14, 410, 8).map((d): [number, number] => [APPLE_CORE_R + d, 0]),
        ...geoSeries(28, 610, 11).map((d): [number, number] => [APPLE_OUTER_R - d, 0]),
        ...geoSeries(36, 980, 9).map((d): [number, number] => [APPLE_OUTER_R + d, 0]),
        // Diagonal waist flare seeds emphasizing the apple core pinch at y = 0
        [185, 85],
        [185, -85],
        [360, 160],
        [360, -160],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecPlaneOfInertia,
        seeds,
        (r, y) =>
          Math.min(
            Math.hypot(r - APPLE_OUTER_R, y),
            Math.hypot(r - APPLE_CORE_R, y),
            Math.hypot(r - APPLE_INERTIA_RING_R, y)
          ),
        32,
        2900,
        [1.8, 18],
        9.0,
        215
      );
    } else if (preset === 'doubleTorusCell') {
      const seeds: Array<[number, number]> = [
        [14, 0],
        [30, 0],
        [75, 0],
        [120, 0],
        [165, 0],
        [255, 0],
        [325, 0],
        [410, 0],
        [490, 0],
        [595, 0],
        [690, 0],
        [810, 0],
        [920, 0],
        [1060, 0],
        [1220, 0],
        [1420, 0],
      ];
      built = buildAxisymmetricMagneticBundle(
        fieldVecDoubleTorusCell,
        seeds,
        (r, y) =>
          Math.min(
            Math.hypot(r - 48, y),
            Math.hypot(r - FERRO_INNER_R, y),
            Math.hypot(r - FERRO_MID_R, y),
            Math.hypot(r - FERRO_RIM_R, y)
          ),
        28,
        2500,
        [1.6, 15],
        9.2,
        195
      );
    } else if (preset === 'birkelandHelix') {
      built = buildBirkelandHelixBundle();
    } else {
      built = buildFourPoleDielectricBundle();
    }

    cachedBundles[preset] = built;
    return built;
  };

  let currentPreset: MagneticPresetId = 'twoRing';
  let currentFlowMode: MagneticFlowMode = 'dc';
  const initGlobalBundle = getBundleForPreset('twoRing');
  const globalDotMaterial = makeDotMaterial(initGlobalBundle.tex);
  const fieldDots = new THREE.Points(initGlobalBundle.dotGeo, globalDotMaterial);
  fieldDots.frustumCulled = false;

  const fieldLines = new THREE.Mesh(initGlobalBundle.lineGeo, lineMaterial);
  fieldLines.frustumCulled = false;
  fieldLines.visible = false;

  const syncRingVisibility = (preset: MagneticPresetId) => {
    (Object.keys(ringSubGroups) as MagneticPresetId[]).forEach((k) => {
      ringSubGroups[k].visible = k === preset;
    });
  };
  syncRingVisibility('twoRing');

  // CERN LHC Local Magnetic Rig (Geneva)
  const cernGroup = new THREE.Group();
  cernGroup.visible = false;

  const cernRingSubGroups: Record<CernMagneticMode, THREE.Group> = {
    oneRing: new THREE.Group(),
    twoNested: new THREE.Group(),
    fourPole: new THREE.Group(),
  };
  Object.values(cernRingSubGroups).forEach((g) => cernGroup.add(g));

  const poleCylGeo = new THREE.CylinderGeometry(1.1, 1.1, 68, 16);
  const poleCylMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
  });
  ringGeometries.push(poleCylGeo);
  ringMaterials.push(poleCylMat);
  const cernNorthAxis = new THREE.Mesh(poleCylGeo, poleCylMat);
  cernGroup.add(cernNorthAxis);

  addTorusTo(cernRingSubGroups.oneRing, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.oneRing, CERN_AXIS_R, 0.9, 0x38bdf8, 0.95, 0, 0.5, 0);
  addTorusTo(cernRingSubGroups.oneRing, A2, 1.6, 0x38bdf8, 0.85, CERN_NP_LOCAL_X, 0.4, CERN_NP_LOCAL_Z);
  const nullSphereGeo = new THREE.SphereGeometry(2.6, 18, 14);
  const nullSphereMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
  ringGeometries.push(nullSphereGeo);
  ringMaterials.push(nullSphereMat);
  const nullMarker = new THREE.Mesh(nullSphereGeo, nullSphereMat);
  nullMarker.position.set(CERN_NULL_X, 1.0, CERN_NULL_Z);
  cernRingSubGroups.oneRing.add(nullMarker);
  addTorusTo(cernRingSubGroups.oneRing, 8.5, 0.75, 0xfbbf24, 0.92, CERN_NULL_X, 1.0, CERN_NULL_Z);

  const cernVortexMarkers = new THREE.Group();
  for (const side of [-1, 1]) {
    const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
    const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
    addTorusTo(cernVortexMarkers, 10.5, 0.55, side > 0 ? 0x22d3ee : 0xc084fc, 0.85, vx, 0.8, vz);
  }
  cernRingSubGroups.oneRing.add(cernVortexMarkers);

  addTorusTo(cernRingSubGroups.twoNested, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_INNER, 1.05, 0x38bdf8, 0.95, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_NULL, 0.45, 0xe2e8f0, 0.6, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_AXIS_R, 0.85, 0x38bdf8, 0.95, 0, 0.5, 0);

  addTorusTo(cernRingSubGroups.fourPole, CERN_R_OUTER, 1.05, 0xe2e8f0, 0.62, 0, 0, 0);
  addTorusTo(cernRingSubGroups.fourPole, CERN_AXIS_R, 1.15, 0x38bdf8, 0.98, 0, 0.5, 0);
  addTorusTo(cernRingSubGroups.fourPole, 11, 0.55, 0x93c5fd, 0.8, 0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    const fx = CERN_QUAD_R * Math.sin(th);
    const fz = CERN_QUAD_R * Math.cos(th);
    addTorusTo(cernRingSubGroups.fourPole, 9.5, 0.95, 0xf87171, 0.94, fx, 0.6, fz);
    addTorusTo(cernRingSubGroups.fourPole, 6.0, 0.75, 0x38bdf8, 0.92, fx, -0.6, fz);
  }

  let currentCernMode: CernMagneticMode = 'oneRing';
  let currentCernTwist = true;

  const getCernBundle = (m: CernMagneticMode, twist: boolean): MagneticBundle => {
    const key = m === 'oneRing' ? `${m}_${twist ? 'twist' : 'pure'}` : m;
    const cached = cachedCernBundles[key];
    if (cached) return cached;
    const built = buildCernMagneticBundle(m, twist);
    cachedCernBundles[key] = built;
    return built;
  };

  const initCernBundle = getCernBundle(currentCernMode, currentCernTwist);
  const cernDotMaterial = makeDotMaterial(initCernBundle.tex);
  const cernFieldDots = new THREE.Points(initCernBundle.dotGeo, cernDotMaterial);
  cernFieldDots.frustumCulled = false;

  const cernFieldLines = new THREE.Mesh(initCernBundle.lineGeo, lineMaterial);
  cernFieldLines.frustumCulled = false;
  cernFieldLines.visible = false;
  cernGroup.add(cernFieldDots, cernFieldLines);

  const syncCernRings = (m: CernMagneticMode, twist: boolean) => {
    (Object.keys(cernRingSubGroups) as CernMagneticMode[]).forEach((k) => {
      cernRingSubGroups[k].visible = k === m;
    });
    cernVortexMarkers.visible = m === 'oneRing' && twist;
  };
  syncCernRings(currentCernMode, currentCernTwist);

  return {
    fieldDots,
    fieldLines,
    ringGroup,
    cernGroup,
    uniforms,
    setDotsVisible: (visible: boolean) => {
      fieldDots.visible = visible;
      cernFieldDots.visible = visible;
    },
    setLinesVisible: (visible: boolean) => {
      fieldLines.visible = visible;
      cernFieldLines.visible = visible;
    },
    setPreset: (preset: MagneticPresetId) => {
      if (preset === currentPreset) return;
      currentPreset = preset;
      const bundle = getBundleForPreset(preset);
      fieldDots.geometry = bundle.dotGeo;
      fieldLines.geometry = bundle.lineGeo;
      globalDotMaterial.uniforms.uCurveTex.value = bundle.tex;
      syncRingVisibility(preset);
    },
    getPreset: () => currentPreset,
    setFlowMode: (mode: MagneticFlowMode) => {
      currentFlowMode = mode;
      uniforms.uFlowMode.value = mode === 'ac' ? 1 : 0;
    },
    getFlowMode: () => currentFlowMode,
    setDotScale: (scale: number) => {
      uniforms.uDotScale.value = THREE.MathUtils.clamp(scale, 0.3, 2.5);
    },
    getDotScale: () => uniforms.uDotScale.value,
    setLineWidth: (width: number) => {
      uniforms.uLineWidth.value = THREE.MathUtils.clamp(width, 0.4, 3.5);
    },
    getLineWidth: () => uniforms.uLineWidth.value,
    setCernActive: (active: boolean) => {
      cernGroup.visible = active;
    },
    setCernMode: (m: CernMagneticMode) => {
      if (m === currentCernMode) return;
      currentCernMode = m;
      const bundle = getCernBundle(m, currentCernTwist);
      cernFieldDots.geometry = bundle.dotGeo;
      cernFieldLines.geometry = bundle.lineGeo;
      cernDotMaterial.uniforms.uCurveTex.value = bundle.tex;
      syncCernRings(m, currentCernTwist);
    },
    getCernMode: () => currentCernMode,
    setCernVortexTwist: (enabled: boolean) => {
      if (enabled === currentCernTwist) return;
      currentCernTwist = enabled;
      if (currentCernMode === 'oneRing') {
        const bundle = getCernBundle('oneRing', enabled);
        cernFieldDots.geometry = bundle.dotGeo;
        cernFieldLines.geometry = bundle.lineGeo;
        cernDotMaterial.uniforms.uCurveTex.value = bundle.tex;
      }
      syncCernRings(currentCernMode, enabled);
    },
    getCernVortexTwist: () => currentCernTwist,
    getCernNullDistanceKm: () => CERN_NULL_DIST_KM,
    dispose: () => {
      (Object.values(cachedBundles) as MagneticBundle[]).forEach((b) => {
        b.dotGeo.dispose();
        b.lineGeo.dispose();
        b.tex.dispose();
      });
      Object.values(cachedCernBundles).forEach((b) => {
        b.dotGeo.dispose();
        b.lineGeo.dispose();
        b.tex.dispose();
      });
      globalDotMaterial.dispose();
      cernDotMaterial.dispose();
      lineMaterial.dispose();
      ringGeometries.forEach((g) => g.dispose());
      ringMaterials.forEach((m) => m.dispose());
    },
  };
}
