import {
  LocalFeaturePoint,
  LocalLandmarkKind,
  LocalWaterway,
} from '../types/earth';
import { haversineKm, RAD_DEG } from './astronomy';
import {
  loadLocalPackByKey,
  loadNearestLocalPack,
  LocalGroundPackRecord,
  localPackKey,
  saveLocalPack,
} from './offlineCache';

export const LOCAL_GRID_SIZE = 224;
export const LOCAL_RADIUS_KM = 9.0; // 18 km x 18 km high-detail ground stage

export interface LoadedLocalTerrainPack extends LocalGroundPackRecord {
  dataSource: 'hd-live' | 'hd-offline' | 'global-fallback';
}

const TERRARIUM_HOSTS = [
  'https://s3.amazonaws.com/elevation-tiles-prod',
  'https://elevation-tiles-prod.s3.amazonaws.com',
];

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function lonLatToTileXY(lon: number, lat: number, z: number): { fx: number; fy: number } {
  const clampedLat = Math.max(-85.05, Math.min(85.05, lat));
  const normLon = ((((lon + 180) % 360) + 360) % 360) - 180;
  const n = 2 ** z;
  const fx = ((normLon + 180) / 360) * n;
  const latRad = clampedLat * RAD_DEG;
  const fy = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { fx, fy };
}

/**
 * Computes light D8 slope/valley flow accumulation so real gorges, riverbeds, and drainage lines
 * stand out cleanly in the 3D terrain even when offline or in sparsely tagged areas.
 */
function computeValleyFlow(elev: Float32Array, size: number): Float32Array {
  const len = size * size;
  const flow = new Float32Array(len);
  flow.fill(1);

  const indices = new Uint32Array(len);
  for (let i = 0; i < len; i++) indices[i] = i;
  // Sort highest to lowest so each cell routes downstream cleanly in a single pass
  indices.sort((a, b) => elev[b] - elev[a]);

  const dxs = [-1, 0, 1, -1, 1, -1, 0, 1];
  const dys = [-1, -1, -1, 0, 0, 1, 1, 1];

  for (let k = 0; k < len; k++) {
    const idx = indices[k];
    const x = idx % size;
    const y = (idx / size) | 0;
    const h = elev[idx];

    let bestIdx = -1;
    let bestSlope = 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + dxs[d];
      const ny = y + dys[d];
      if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
      const nIdx = ny * size + nx;
      const dist = dxs[d] !== 0 && dys[d] !== 0 ? 1.414 : 1.0;
      const slope = (h - elev[nIdx]) / dist;
      if (slope > bestSlope) {
        bestSlope = slope;
        bestIdx = nIdx;
      }
    }
    if (bestIdx >= 0) {
      flow[bestIdx] += flow[idx];
    }
  }

  // Normalize log-accumulation to [0, 1]
  for (let i = 0; i < len; i++) {
    flow[i] = Math.min(1, Math.log10(Math.max(1, flow[i])) / 2.65);
  }
  return flow;
}

async function fetchHdDemMosaic(
  centerLat: number,
  centerLon: number
): Promise<{ elev: Float32Array; minAltM: number; maxAltM: number; resolutionM: number } | null> {
  const z = 12;
  const n = 2 ** z;
  const { fx: centerFx, fy: centerFy } = lonLatToTileXY(centerLon, centerLat, z);
  const cxTile = Math.floor(centerFx);
  const cyTile = Math.floor(centerFy);

  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = 768;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const offsets = [-1, 0, 1];
  let fetchedTiles = 0;

  await Promise.all(
    offsets.flatMap((dy) =>
      offsets.map(async (dx) => {
        const tx = (((cxTile + dx) % n) + n) % n;
        const ty = Math.max(0, Math.min(n - 1, cyTile + dy));
        for (let h = 0; h < TERRARIUM_HOSTS.length; h++) {
          try {
            const resp = await fetch(`${TERRARIUM_HOSTS[h]}/terrarium/${z}/${tx}/${ty}.png`, {
              mode: 'cors',
            });
            if (!resp.ok) continue;
            const bmp = await createImageBitmap(await resp.blob(), {
              colorSpaceConversion: 'none',
              premultiplyAlpha: 'none',
            });
            ctx.drawImage(bmp, (dx + 1) * 256, (dy + 1) * 256, 256, 256);
            bmp.close();
            fetchedTiles++;
            return;
          } catch {
            // Try mirror host
          }
        }
      })
    )
  );

  if (fetchedTiles < 5) return null;

  const raw = ctx.getImageData(0, 0, 768, 768).data;
  const mosaic = new Float32Array(768 * 768);
  for (let i = 0; i < 768 * 768; i++) {
    mosaic[i] = raw[i * 4] * 256 + raw[i * 4 + 1] + raw[i * 4 + 2] / 256 - 32768;
  }

  const sampleMosaic = (px: number, py: number): number => {
    const cx = Math.max(0, Math.min(766.999, px));
    const cy = Math.max(0, Math.min(766.999, py));
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const tx = cx - x0;
    const ty = cy - y0;
    const g00 = mosaic[y0 * 768 + x0];
    const g10 = mosaic[y0 * 768 + x0 + 1];
    const g01 = mosaic[(y0 + 1) * 768 + x0];
    const g11 = mosaic[(y0 + 1) * 768 + x0 + 1];
    return (g00 * (1 - tx) + g10 * tx) * (1 - ty) + (g01 * (1 - tx) + g11 * tx) * ty;
  };

  // Resample from geographic degrees inside the 3x3 Mercator tile mosaic onto a uniform 18km x 18km metric grid
  const size = LOCAL_GRID_SIZE;
  const elev = new Float32Array(size * size);
  const kmPerDegLat = 111.32;
  const kmPerDegLon = Math.max(12, 111.32 * Math.cos(centerLat * RAD_DEG));
  const halfLatDeg = LOCAL_RADIUS_KM / kmPerDegLat;
  const halfLonDeg = LOCAL_RADIUS_KM / kmPerDegLon;

  let minAltM = 1e9;
  let maxAltM = -1e9;

  for (let row = 0; row < size; row++) {
    // row 0 = North (+halfLatDeg), row size-1 = South (-halfLatDeg)
    const vNorm = row / (size - 1);
    const lat = centerLat + (1 - 2 * vNorm) * halfLatDeg;
    for (let col = 0; col < size; col++) {
      const uNorm = col / (size - 1);
      const lon = centerLon + (2 * uNorm - 1) * halfLonDeg;
      const { fx, fy } = lonLatToTileXY(lon, lat, z);
      const px = (fx - (cxTile - 1)) * 256;
      const py = (fy - (cyTile - 1)) * 256;
      const h = sampleMosaic(px, py);
      elev[row * size + col] = h;
      if (h < minAltM) minAltM = h;
      if (h > maxAltM) maxAltM = h;
    }
  }

  // Approximate metric ground pixel resolution of zoom-12 Terrarium tile at centerLat
  const resolutionM = Math.max(12, Math.round(38.2 * Math.cos(centerLat * RAD_DEG)));
  return { elev, minAltM, maxAltM, resolutionM };
}

interface OverpassResult {
  features: LocalFeaturePoint[];
  waterways: LocalWaterway[];
}

function classifyFeatureKind(tags: Record<string, string>): LocalLandmarkKind | null {
  const nat = tags.natural;
  if (nat === 'peak' || nat === 'volcano') return 'peak';
  if (nat === 'hill' || nat === 'saddle' || nat === 'ridge' || nat === 'cliff') return 'hill';
  if (tags.place) return 'town';
  if (tags.historic || tags.tourism || tags.man_made) return 'landmark';
  return null;
}

function simplifyPolyline(pts: Array<[number, number]>, maxPts = 28): Array<[number, number]> {
  if (pts.length <= maxPts) return pts;
  const step = (pts.length - 1) / (maxPts - 1);
  const out: Array<[number, number]> = [];
  for (let i = 0; i < maxPts - 1; i++) {
    out.push(pts[Math.round(i * step)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

async function fetchOverpassLocalFeatures(
  centerLat: number,
  centerLon: number
): Promise<OverpassResult> {
  const query = `
[out:json][timeout:9];
(
  node["natural"~"^(peak|hill|saddle|volcano)$"]["name"](around:9000,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  node["place"~"^(city|town|village|suburb|hamlet)$"]["name"](around:9000,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  node["tourism"~"^(viewpoint|attraction)$"]["name"](around:8500,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  node["historic"~"^(castle|monument|ruins|fort|memorial)$"]["name"](around:8500,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  node["man_made"~"^(tower|lighthouse|bridge)$"]["name"](around:8500,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  way["waterway"~"^(river|stream|canal)$"](around:9000,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
  way["natural"="water"]["name"](around:8000,${centerLat.toFixed(5)},${centerLon.toFixed(5)});
);
out geom qt 180;
`.trim();

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9500);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (!resp.ok) continue;

      const data = (await resp.json()) as {
        elements?: Array<{
          type: 'node' | 'way';
          id: number;
          lat?: number;
          lon?: number;
          tags?: Record<string, string>;
          geometry?: Array<{ lat: number; lon: number }>;
        }>;
      };

      const elements = data.elements ?? [];
      const seenNames = new Set<string>();
      const features: LocalFeaturePoint[] = [];
      const waterways: LocalWaterway[] = [];

      for (const el of elements) {
        const tags = el.tags ?? {};
        const name = (tags.name ?? '').trim();

        if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number' && name) {
          const kind = classifyFeatureKind(tags);
          if (!kind) continue;
          const dedupeKey = `${kind}:${name.toLowerCase()}`;
          if (seenNames.has(dedupeKey)) continue;
          seenNames.add(dedupeKey);

          const rawEle = tags.ele ? Number.parseFloat(tags.ele.replace(/[^\d.-]/g, '')) : NaN;
          const altM = Number.isFinite(rawEle) ? Math.round(rawEle) : null;
          const dist = haversineKm(centerLat, centerLon, el.lat, el.lon);

          let subtitle = tags.place ?? tags.natural ?? tags.historic ?? tags.tourism ?? tags.man_made ?? 'Landmark';
          if (kind === 'peak') subtitle = altM !== null ? `Peak · ${altM.toLocaleString('en-US')} m` : 'Mountain Peak';
          else if (kind === 'hill') subtitle = altM !== null ? `Hill · ${altM.toLocaleString('en-US')} m` : 'Hill / Ridge';
          else if (kind === 'town') subtitle = tags.place ? tags.place.charAt(0).toUpperCase() + tags.place.slice(1) : 'Settlement';
          else subtitle = subtitle.charAt(0).toUpperCase() + subtitle.slice(1);

          features.push({
            id: `osm-n-${el.id}`,
            name,
            kind,
            lat: el.lat,
            lon: el.lon,
            altM,
            subtitle,
            distanceKm: Number(dist.toFixed(1)),
          });
        } else if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 2) {
          const rawPts: Array<[number, number]> = el.geometry.map((g) => [g.lat, g.lon]);
          const pts = simplifyPolyline(rawPts, 28);
          const isLake = tags.natural === 'water';
          const wKind: LocalWaterway['kind'] = isLake
            ? 'lake'
            : tags.waterway === 'river' || tags.waterway === 'canal'
              ? 'river'
              : 'stream';

          waterways.push({
            id: `osm-w-${el.id}`,
            name: name || (isLake ? 'Lake' : 'Stream'),
            kind: wKind,
            points: pts,
          });

          if (name && waterways.length <= 48) {
            const labelKey = `water:${name.toLowerCase()}`;
            if (!seenNames.has(labelKey)) {
              seenNames.add(labelKey);
              const mid = pts[Math.floor(pts.length / 2)];
              const dist = haversineKm(centerLat, centerLon, mid[0], mid[1]);
              features.push({
                id: `osm-wl-${el.id}`,
                name,
                kind: isLake ? 'lake' : 'river',
                lat: mid[0],
                lon: mid[1],
                altM: null,
                subtitle: isLake ? 'Lake / Basin' : wKind === 'river' ? 'River' : 'Stream',
                distanceKm: Number(dist.toFixed(1)),
              });
            }
          }
        }
      }

      // Sort by kind priority (peaks & rivers first) then proximity
      const kindRank: Record<LocalLandmarkKind, number> = {
        peak: 0,
        river: 1,
        hill: 2,
        lake: 3,
        town: 4,
        landmark: 5,
      };
      features.sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || a.distanceKm - b.distanceKm);

      return {
        features: features.slice(0, 48),
        waterways: waterways.slice(0, 56),
      };
    } catch {
      window.clearTimeout(timer);
      // Try next Overpass mirror
    }
  }

  return { features: [], waterways: [] };
}

function buildFallbackElevGrid(
  centerLat: number,
  centerLon: number,
  globalSampler: (lon: number, lat: number) => number
): { elev: Float32Array; minAltM: number; maxAltM: number } {
  const size = LOCAL_GRID_SIZE;
  const elev = new Float32Array(size * size);
  const kmPerDegLat = 111.32;
  const kmPerDegLon = Math.max(12, 111.32 * Math.cos(centerLat * RAD_DEG));
  const halfLatDeg = LOCAL_RADIUS_KM / kmPerDegLat;
  const halfLonDeg = LOCAL_RADIUS_KM / kmPerDegLon;

  let minAltM = 1e9;
  let maxAltM = -1e9;

  for (let row = 0; row < size; row++) {
    const vNorm = row / (size - 1);
    const lat = centerLat + (1 - 2 * vNorm) * halfLatDeg;
    for (let col = 0; col < size; col++) {
      const uNorm = col / (size - 1);
      const lon = centerLon + (2 * uNorm - 1) * halfLonDeg;
      const base = globalSampler(lon, lat);
      // Add smooth multi-octave procedural micro-relief so terrain shape remains readable offline
      const micro =
        base > 10
          ? Math.sin(lat * 420 + lon * 190) * 14 +
            Math.cos(lat * 880 - lon * 620) * 7
          : 0;
      const h = base + micro;
      elev[row * size + col] = h;
      if (h < minAltM) minAltM = h;
      if (h > maxAltM) maxAltM = h;
    }
  }
  return { elev, minAltM, maxAltM };
}

export async function loadLocalGroundPack(
  centerLat: number,
  centerLon: number,
  areaLabel: string,
  globalSampler: (lon: number, lat: number) => number,
  options: { forceRefresh?: boolean; pinOffline?: boolean } = {}
): Promise<LoadedLocalTerrainPack> {
  const key = localPackKey(centerLat, centerLon);

  if (!options.forceRefresh) {
    const cached = await loadNearestLocalPack(centerLat, centerLon, 5.5);
    if (cached && cached.gridSize === LOCAL_GRID_SIZE) {
      if (options.pinOffline && !cached.pinnedOffline) {
        const pinned: LocalGroundPackRecord = { ...cached, pinnedOffline: true, label: areaLabel };
        await saveLocalPack(pinned);
        return { ...pinned, dataSource: 'hd-offline' };
      }
      return { ...cached, dataSource: 'hd-offline' };
    }
  }

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (!isOffline) {
    const [demRes, osmRes] = await Promise.all([
      fetchHdDemMosaic(centerLat, centerLon),
      fetchOverpassLocalFeatures(centerLat, centerLon),
    ]);

    if (demRes) {
      const valleyFlow = computeValleyFlow(demRes.elev, LOCAL_GRID_SIZE);
      const pack: LocalGroundPackRecord = {
        key,
        label: areaLabel,
        centerLat,
        centerLon,
        radiusKm: LOCAL_RADIUS_KM,
        resolutionM: demRes.resolutionM,
        minAltM: demRes.minAltM,
        maxAltM: demRes.maxAltM,
        gridSize: LOCAL_GRID_SIZE,
        elev: demRes.elev,
        valleyFlow,
        features: osmRes.features,
        waterways: osmRes.waterways,
        savedAtIso: new Date().toISOString(),
        pinnedOffline: Boolean(options.pinOffline),
      };
      await saveLocalPack(pack);
      return { ...pack, dataSource: 'hd-live' };
    }
  }

  // Fallback: check exact key again or synthesize from offline cached global DEM
  const cachedExact = await loadLocalPackByKey(key);
  if (cachedExact) {
    return { ...cachedExact, dataSource: 'hd-offline' };
  }

  const fb = buildFallbackElevGrid(centerLat, centerLon, globalSampler);
  const valleyFlow = computeValleyFlow(fb.elev, LOCAL_GRID_SIZE);
  return {
    key,
    label: areaLabel,
    centerLat,
    centerLon,
    radiusKm: LOCAL_RADIUS_KM,
    resolutionM: 1200,
    minAltM: fb.minAltM,
    maxAltM: fb.maxAltM,
    gridSize: LOCAL_GRID_SIZE,
    elev: fb.elev,
    valleyFlow,
    features: [],
    waterways: [],
    savedAtIso: new Date().toISOString(),
    pinnedOffline: false,
    dataSource: 'global-fallback',
  };
}
