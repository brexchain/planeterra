import * as THREE from 'three';

export const RAD_DEG = Math.PI / 180;
export const TILE_Z = 4;
export const MERC_W = 256 * Math.pow(2, TILE_Z);
export const PLANE_W = 2000;
export const DISK_RAD = 1000;
export const EARTH_RADIUS_M = 6371008;
export const EARTH_RADIUS_KM = 6371.008;
export const M_PER_UNIT = (Math.PI * EARTH_RADIUS_M) / DISK_RAD;

export const HSUN = 240;
export const HMOON = 200;

export const SUN_DIST = 7.474e6;
export const SUN_RADIUS = 34759;
export const MOON_DIST = 19205;
export const MOON_RADIUS = 86.8;

export const SYNODIC_MONTH_DAYS = 29.530588853;

export interface AstroSnapshot {
  sLat: number;
  sLon: number;
  mLat: number;
  mLon: number;
  e: number;
  waxing: boolean;
  k: number;
  elongDeg: number;
  lunarAgeDays: number;
}

export function normLon(a: number): number {
  return (((a % 360) + 540) % 360) - 180;
}

export function astro(tMs: number): AstroSnapshot {
  const d = (tMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const gmst = 280.46061837 + 360.98564736629 * d;
  const eps = (23.439 - 4e-7 * d) * RAD_DEG;

  const eq = (l: number, b: number) => {
    const x = Math.cos(b) * Math.cos(l);
    const y = Math.cos(b) * Math.sin(l) * Math.cos(eps) - Math.sin(b) * Math.sin(eps);
    const z = Math.cos(b) * Math.sin(l) * Math.sin(eps) + Math.sin(b) * Math.cos(eps);
    return { ra: Math.atan2(y, x) / RAD_DEG, dec: Math.asin(z) / RAD_DEG };
  };

  const g = (357.528 + 0.9856003 * d) * RAD_DEG;
  const lam = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD_DEG;
  const S = eq(lam, 0);

  const M = (134.963 + 13.064993 * d) * RAD_DEG;
  const F = (93.272 + 13.22935 * d) * RAD_DEG;
  const D = (297.850192 + 12.190749 * d) * RAD_DEG;
  const ml =
    (218.316 +
      13.176396 * d +
      6.289 * Math.sin(M) +
      1.274 * Math.sin(2 * D - M) +
      0.658 * Math.sin(2 * D) +
      0.214 * Math.sin(2 * M) -
      0.186 * Math.sin(g) -
      0.059 * Math.sin(2 * D - 2 * M)) *
    RAD_DEG;
  const mb = (5.128 * Math.sin(F) - 0.173 * Math.sin(F - 2 * D)) * RAD_DEG;
  const Mo = eq(ml, mb);
  const e = Math.acos(Math.max(-1, Math.min(1, Math.cos(mb) * Math.cos(ml - lam))));
  const elongDeg = ((((ml - lam) / RAD_DEG) % 360) + 360) % 360;

  return {
    sLat: S.dec,
    sLon: normLon(S.ra - gmst),
    mLat: Mo.dec,
    mLon: normLon(Mo.ra - gmst),
    e,
    waxing: Math.sin(ml - lam) > 0,
    k: (1 - Math.cos(e)) / 2,
    elongDeg,
    lunarAgeDays: (elongDeg / 360) * SYNODIC_MONTH_DAYS,
  };
}

export function findLunarPhaseTime(refMs: number, targetElongDeg: number): number {
  let t = refMs;
  for (let i = 0; i < 8; i++) {
    const cur = astro(t).elongDeg;
    const diff = (((targetElongDeg - cur) % 360) + 540) % 360 - 180;
    t += (diff / 12.190749) * 864e5;
  }
  return t;
}

export function azAlt(
  lat: number,
  lon: number,
  dec: number,
  subLon: number
): { alt: number; az: number } {
  const f = lat * RAD_DEG;
  const d = dec * RAD_DEG;
  const H = (lon - subLon) * RAD_DEG;
  const sinAlt = Math.max(-1, Math.min(1, Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)));
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(
    -Math.sin(H) * Math.cos(d),
    Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H)
  );
  return { alt: alt / RAD_DEG, az: ((az / RAD_DEG) + 360) % 360 };
}

export function phaseName(k: number, waxing: boolean): string {
  if (k < 0.03) return 'New moon';
  if (k > 0.97) return 'Full moon';
  if (k < 0.47) return waxing ? 'Waxing crescent' : 'Waning crescent';
  if (k < 0.53) return waxing ? 'First quarter' : 'Last quarter';
  return waxing ? 'Waxing gibbous' : 'Waning gibbous';
}

export function lonLatToPlaneXY(lon: number, lat: number): [number, number] {
  const r = ((90 - lat) / 180) * DISK_RAD;
  return [r * Math.sin(lon * RAD_DEG), -r * Math.cos(lon * RAD_DEG)];
}

export function gpos(lon: number, lat: number, h: number, out = new THREE.Vector3()): THREE.Vector3 {
  const r = ((90 - lat) / 180) * DISK_RAD;
  return out.set(r * Math.sin(lon * RAD_DEG), h, r * Math.cos(lon * RAD_DEG));
}

export function sphDir(lat: number, lon: number, out = new THREE.Vector3()): THREE.Vector3 {
  const c = Math.cos(lat * RAD_DEG);
  return out.set(
    c * Math.sin(lon * RAD_DEG),
    Math.sin(lat * RAD_DEG),
    c * Math.cos(lon * RAD_DEG)
  );
}

export function morphPos(
  s: number,
  lon: number,
  hh: number,
  gK: number,
  gY: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const safeH = Number.isFinite(hh) ? hh : 0;
  const safeS = Number.isFinite(s) ? s : 0;
  const hx = Math.sin(lon * RAD_DEG);
  const hz = Math.cos(lon * RAD_DEG);
  const th = gK * safeS;
  const horiz = gK < 1e-5 ? safeS : Math.sin(th) / gK;
  const vert = gK < 1e-5 ? 0 : (Math.cos(th) - 1) / gK;
  return out.set(
    horiz * hx + Math.sin(th) * hx * safeH,
    vert + gY + Math.cos(th) * safeH,
    horiz * hz + Math.sin(th) * hz * safeH
  );
}

export function morphNormal(
  s: number,
  lon: number,
  gK: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const hx = Math.sin(lon * RAD_DEG);
  const hz = Math.cos(lon * RAD_DEG);
  const th = gK * s;
  return out.set(Math.sin(th) * hx, Math.cos(th), Math.sin(th) * hz).normalize();
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD_DEG;
  const dLon = (lon2 - lon1) * RAD_DEG;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * RAD_DEG) * Math.cos(lat2 * RAD_DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}
