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
      S.push(S[i - 1] + ds);
    }
    const totalS = S[S.length - 1];
    if (totalS < 1e-3) continue;
    validCurves.push({ pts: c.pts, S, totalS, closed: c.closed });
    for (const v of c.pts) lnb.push(Math.log(Math.max(v[3], 1e-12)));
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

  const linePos: number[] = [];
  const lineS: number[] = [];
  const lineB: number[] = [];
  const linePol: number[] = [];
  const lineIdx: number[] = [];
  let lineBase = 0;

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
      texData[o] = x;
      texData[o + 1] = y;
      texData[o + 2] = z;
      texData[o + 3] = bn;
    }

    // Build matching polyline segments for optional Magnetic Lines mode
    for (let i = 0; i < pts.length; i++) {
      const tNorm = S[i] / totalS;
      const bn = Math.max(0, Math.min(1, (Math.log(Math.max(pts[i][3], 1e-12)) - lo) / spanB));
      const cycPol = closed ? Math.sin(tNorm * Math.PI * 2) : 1 - 2 * tNorm;
      linePos.push(pts[i][0], pts[i][1], pts[i][2]);
      lineS.push(S[i]);
      lineB.push(bn);
      linePol.push(cycPol);
      if (i > 0) lineIdx.push(lineBase + i - 1, lineBase + i);
    }
    lineBase += pts.length;

    const rowV = (row + 0.5) / numCurves;
    const numDots = Math.max(minDots, Math.min(maxDots, Math.round(totalS / dotSpacing)));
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
      // Balanced North (+1) and South (-1) counter-flowing streams across both normal & dense subsets
      aStream.push((Math.floor(d / 2) + row) % 2 === 0 ? 1.0 : -1.0);
      aDetail.push(d % 2 === 1 ? 1.0 : 0.0);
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

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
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
  dotSpacing = 13,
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

  return packCurvesToMagneticBundle(curves, dotSpacing, 20, 110, worldSpeed);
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

function trace3DStreamlineBundle(
  evalFn: (x: number, y: number, z: number) => [number, number, number],
  seeds: Array<[number, number, number]>,
  nearestDistFn: (x: number, y: number, z: number) => number,
  maxRadiusBound: number,
  stepClamp: [number, number],
  dotSpacing = 12,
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

  return packCurvesToMagneticBundle(curves, dotSpacing, 20, 110, worldSpeed);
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
    12,
    190
  );
}

/* ---------- CERN Large Hadron Collider (LHC) Localized Magnetic Engine ---------- */
/* Centered directly over Geneva (46.233°N, 6.0557°E) on flat disk: offset to Earth North Pole (0,0,0) */
const CERN_R_OUTER = 46;
const CERN_R_INNER = 19;
const CERN_R_NULL = 32;
const CERN_AXIS_R = 5.5;
const CERN_QUAD_R = 39;

// Exact flat-disk displacement from Geneva (46.233°N, 6.0557°E) -> North Pole (0, 0, 0)
const CERN_S_GENEVA = ((90 - 46.233) / 180) * DISK_RAD;
const CERN_LON_RAD = (6.0557 * Math.PI) / 180;
const CERN_NP_LOCAL_X = -CERN_S_GENEVA * Math.sin(CERN_LON_RAD);
const CERN_NP_LOCAL_Z = -CERN_S_GENEVA * Math.cos(CERN_LON_RAD);
const CERN_NP_DIST = Math.hypot(CERN_NP_LOCAL_X, CERN_NP_LOCAL_Z);
const CERN_DIR_U_X = CERN_NP_LOCAL_X / CERN_NP_DIST;
const CERN_DIR_U_Z = CERN_NP_LOCAL_Z / CERN_NP_DIST;
// Perpendicular horizontal axis (lateral East/West flanking the Geneva–North Pole meridian)
const CERN_PERP_W_X = -CERN_DIR_U_Z;
const CERN_PERP_W_Z = CERN_DIR_U_X;

const CERN_KQ = -loopB(CERN_R_OUTER, 220, CERN_R_NULL, 0)[1] / loopB(CERN_R_INNER, 120, CERN_R_NULL, 0)[1];

function buildCernOneRingCoupledCoils(): CoilSeg[] {
  const segs: CoilSeg[] = [];
  // Single CERN 27 km LHC ring at Geneva (0,0,0) local
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 1.0, 96));
  // Earth's North Pole ring magnet (r = A2 = 60) with opposing dipole orientation
  // so its return flux balances CERN's return flux along the northern corridor
  segs.push(...makeCoilSegments(CERN_NP_LOCAL_X, 0, CERN_NP_LOCAL_Z, A2, -1.65, 96));
  return segs;
}

const CERN_ONE_RING_COILS = buildCernOneRingCoupledCoils();

// Numerically locate the exact 3D magnetic cancellation null (B_cern + B_np = 0) along the corridor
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
  // Refine around bestD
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

  // Measure base magnitude near the corridor so vortex eddies match local flux scale cleanly
  const dxNull = x - CERN_NULL_X;
  const dzNull = z - CERN_NULL_Z;
  const distNull2 = dxNull * dxNull + y * y + dzNull * dzNull;
  // Preserve exact B = 0 at the cancellation null point
  const nullGuard = distNull2 / (distNull2 + 42);

  // Twin counter-rotating vortex eddies flanking the X-point cancellation saddle (+/- W lateral)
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

  // Gentle Birkeland azimuthal twist around CERN core and Earth's North Pole core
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
  // Central North Pole inertia axis right at the middle of the CERN circle
  segs.push(...makeCoilSegments(0, 0, 0, CERN_AXIS_R, -2.4, 36));
  // 4×90° interaction-point quadrupole funnels (ATLAS, ALICE, CMS, LHCb)
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    segs.push(
      ...makeCoilSegments(CERN_QUAD_R * Math.sin(th), 0, CERN_QUAD_R * Math.cos(th), 9.5, 0.85, 24)
    );
  }
  // Outer LHC main ring containment coil
  segs.push(...makeCoilSegments(0, 0, 0, CERN_R_OUTER, 0.35, 64));
  return segs;
}

const CERN_FOUR_POLE_COILS = buildCernFourPoleCoils();

function buildCernMagneticBundle(mode: CernMagneticMode, twistEnabled: boolean): MagneticBundle {
  if (mode === 'oneRing') {
    const seeds: Array<[number, number, number]> = [];
    // Inside CERN's single ring
    for (const rC of [5, 16, 28, 38]) {
      const count = rC < 10 ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        seeds.push([rC * Math.sin(th), 0, rC * Math.cos(th)]);
      }
    }
    // Outer loops around CERN (away from NP side)
    for (const rOut of [56, 72]) {
      for (let i = 0; i < 6; i++) {
        const th = (i / 6) * Math.PI * 2;
        seeds.push([rOut * Math.sin(th), 0, rOut * Math.cos(th)]);
      }
    }
    // Meridian corridor + lateral flanks crossing the CERN <-> North Pole cancellation saddle & vortices
    for (const d of [58, 72, 84, CERN_NULL_DIST_UNITS - 8, CERN_NULL_DIST_UNITS + 8, 126, 152, 174]) {
      const bx = d * CERN_DIR_U_X;
      const bz = d * CERN_DIR_U_Z;
      seeds.push([bx, 0, bz]);
      for (const latOff of [-38, -22, -10, 10, 22, 38]) {
        seeds.push([bx + latOff * CERN_PERP_W_X, 0, bz + latOff * CERN_PERP_W_Z]);
      }
    }
    // Explicit elevated vortex eye seeds flanking the X-point null
    for (const side of [-1, 1]) {
      const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
      const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
      seeds.push([vx, 5, vz], [vx, -5, vz], [vx + side * 12 * CERN_PERP_W_X, 0, vz + side * 12 * CERN_PERP_W_Z]);
    }
    // Earth's North Pole ring seeds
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
      4.5,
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
      4.0,
      46
    );
  }

  // fourPole: 4×90° magnets around CERN ring with center of circle as strong North Pole torus axis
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
  fieldLines: THREE.LineSegments;
  ringGroup: THREE.Group;
  cernGroup: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uDir: { value: number };
    uFlowMode: { value: number };
    uIsolated: { value: number };
    uPixelRatio: { value: number };
  };
  setDotsVisible: (visible: boolean) => void;
  setLinesVisible: (visible: boolean) => void;
  setPreset: (preset: MagneticPresetId) => void;
  getPreset: () => MagneticPresetId;
  setFlowMode: (mode: MagneticFlowMode) => void;
  getFlowMode: () => MagneticFlowMode;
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
  };

  const lineMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uDir: uniforms.uDir,
      uIsolated: uniforms.uIsolated,
    },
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
        vec3 midNeutral = vec3(0.84, 0.90, 0.98);
        vec3 southRed = vec3(0.96, 0.25, 0.28);
        float t = smoothstep(-0.32, 0.32, p);
        vec3 polColor = mix(southRed, northBlue, t);
        float midBlend = 1.0 - smoothstep(0.0, 0.22, abs(p));
        polColor = mix(polColor, midNeutral, midBlend * 0.45);
        float baseAlpha = mix(0.20, 0.56, vB) * (0.58 + 0.42 * pulse);
        float alpha = clamp(baseAlpha * (uIsolated > 0.5 ? 1.15 : 0.72), 0.10, 0.84);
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
        uCurveTex: { value: initialTex },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform sampler2D uCurveTex;
        uniform float uTime, uDir, uFlowMode, uIsolated, uPixelRatio;
        attribute float aSeedT;
        attribute float aRow;
        attribute float aClosed;
        attribute float aSpeed;
        attribute float aStream;
        attribute float aDetail;
        varying float vB, vPol, vEdgeFade, vPulse;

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
          // Double the dot density in Magnetic Only view; keep Terrain overlay clean
          if (aDetail > 0.5 && uIsolated < 0.5) {
            gl_PointSize = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          float dirStream = uDir * aStream;
          float t;
          float polSign;
          if (uFlowMode < 0.5) {
            // DC Counter-Toroidal: North (+1) shoots one way, South (-1) shoots opposite way
            t = fract(aSeedT + uTime * 0.24 * aSpeed * dirStream);
            polSign = dirStream;
            vPulse = 0.78 + 0.22 * sin(t * 18.84955 - uTime * 3.4 * dirStream);
          } else {
            // AC Up/Down: North & South streams surge up and down in opposite phase
            float omega = 2.6;
            float osc = sin(uTime * omega);
            float vel = cos(uTime * omega);
            float amp = clamp(0.16 * aSpeed, 0.06, 0.26);
            t = fract(aSeedT + amp * osc * dirStream);
            polSign = dirStream * vel;
            vPulse = 0.68 + 0.32 * abs(vel);
          }

          vec4 cur = sampleCurve(t, aRow);
          vPol = clamp(polSign, -1.0, 1.0);
          vB = cur.a;
          vEdgeFade = aClosed > 0.5 ? 1.0 : smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.93, 1.0, t));

          vec4 mvPosition = modelViewMatrix * vec4(cur.xyz, 1.0);
          float sizeBase = mix(3400.0, 5600.0, cur.a) * (uIsolated > 0.5 ? 1.25 : 1.0);
          float maxPx = uIsolated > 0.5 ? 11.0 : 8.2;
          gl_PointSize = clamp((sizeBase * uPixelRatio) / max(-mvPosition.z, 120.0), 2.3, maxPx);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uIsolated;
        varying float vB, vPol, vEdgeFade, vPulse;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c) * 2.0;
          if (r > 1.0) discard;

          float core = exp(-r * r * 4.8);
          float halo = smoothstep(1.0, 0.12, r) * 0.52;
          float shape = max(core, halo);

          vec3 northBlue = vec3(0.20, 0.74, 1.00);
          vec3 midSilver = vec3(0.90, 0.95, 1.00);
          vec3 southRed = vec3(1.00, 0.26, 0.32);

          float t = smoothstep(-0.35, 0.35, vPol);
          vec3 polColor = mix(southRed, northBlue, t);
          float midBlend = 1.0 - smoothstep(0.0, 0.22, abs(vPol));
          polColor = mix(polColor, midSilver, midBlend * 0.45);
          polColor = mix(polColor, vec3(1.0), core * 0.42);

          float alpha = shape * vEdgeFade * mix(0.46, 0.96, vB) * vPulse * (uIsolated > 0.5 ? 1.0 : 0.88);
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

  // Global Preset 1 rings: 2 coaxial ring magnets
  addTorusTo(ringSubGroups.twoRing, A1 + 3, 4.2, 0xf87171, 0.92);
  addTorusTo(ringSubGroups.twoRing, A2, 2.4, 0x38bdf8, 0.95);
  addTorusTo(ringSubGroups.twoRing, REQ, 0.9, 0xe2e8f0, 0.55);

  // Global Preset 2 rings: Single Equatorial ring magnet
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0x38bdf8, 0.95, 0, 2, 0);
  addTorusTo(ringSubGroups.equatorRing, REQ, 3.8, 0xf87171, 0.95, 0, -2, 0);

  // Global Preset 3 rings: Central North Pole + 4 North Pole Funnels + 4 Antarctic Station Funnels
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

  const fieldLines = new THREE.LineSegments(initGlobalBundle.lineGeo, lineMaterial);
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

  // Center North Pole vertical beam/axis pillar marking middle of the CERN circle as North Pole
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

  // Mode 1: Single LHC Ring + Coupled North Pole Ring + X-Point Cancellation Null & Flanking Vortex Markers
  addTorusTo(cernRingSubGroups.oneRing, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.oneRing, CERN_AXIS_R, 0.9, 0x38bdf8, 0.95, 0, 0.5, 0);
  addTorusTo(cernRingSubGroups.oneRing, A2, 1.6, 0x38bdf8, 0.85, CERN_NP_LOCAL_X, 0.4, CERN_NP_LOCAL_Z);
  // Glowing Cancellation Null X-Point Sphere + Halo Ring
  const nullSphereGeo = new THREE.SphereGeometry(2.6, 18, 14);
  const nullSphereMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
  ringGeometries.push(nullSphereGeo);
  ringMaterials.push(nullSphereMat);
  const nullMarker = new THREE.Mesh(nullSphereGeo, nullSphereMat);
  nullMarker.position.set(CERN_NULL_X, 1.0, CERN_NULL_Z);
  cernRingSubGroups.oneRing.add(nullMarker);
  addTorusTo(cernRingSubGroups.oneRing, 8.5, 0.75, 0xfbbf24, 0.92, CERN_NULL_X, 1.0, CERN_NULL_Z);

  // Flanking Vortex Eye Torus Rings (shown when helical Birkeland vortex coupling is active)
  const cernVortexMarkers = new THREE.Group();
  for (const side of [-1, 1]) {
    const vx = CERN_NULL_X + side * CERN_VORTEX_OFFSET * CERN_PERP_W_X;
    const vz = CERN_NULL_Z + side * CERN_VORTEX_OFFSET * CERN_PERP_W_Z;
    addTorusTo(cernVortexMarkers, 10.5, 0.55, side > 0 ? 0x22d3ee : 0xc084fc, 0.85, vx, 0.8, vz);
  }
  cernRingSubGroups.oneRing.add(cernVortexMarkers);

  // Mode 2: Two Nested Rings Inside Each Other (Outer LHC + Inner SPS) + Central North Pole Core
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_OUTER, 1.35, 0xf87171, 0.94, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_INNER, 1.05, 0x38bdf8, 0.95, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_R_NULL, 0.45, 0xe2e8f0, 0.6, 0, 0, 0);
  addTorusTo(cernRingSubGroups.twoNested, CERN_AXIS_R, 0.85, 0x38bdf8, 0.95, 0, 0.5, 0);

  // Mode 3: 4×90° Quadrupole Funnels (ATLAS/ALICE/CMS/LHCb) + Outer Containment + Middle North Pole Core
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

  const cernFieldLines = new THREE.LineSegments(initCernBundle.lineGeo, lineMaterial);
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
