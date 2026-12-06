import * as THREE from 'three';
import { HistoricalMapId } from '../types/earth';
import { RAD_DEG } from './astronomy';

export interface HistoricalLandmark {
  id: string;
  name: string;
  lat: number;
  lon: number;
  note: string;
}

export interface HistoricalMapMeta {
  id: HistoricalMapId;
  title: string;
  shortLabel: string;
  year: string;
  cartographer: string;
  projectionNote: string;
  accuracySummary: string;
  landmarks: HistoricalLandmark[];
}

export const HISTORICAL_MAPS: HistoricalMapMeta[] = [
  {
    id: 'gleason1892',
    title: "Gleason's New Standard Map of the World",
    shortLabel: 'Gleason (1892)',
    year: '1892',
    cartographer: 'Alexander Gleason (Buffalo, NY)',
    projectionNote: 'Azimuthal Equidistant · North Pole Center · 24-Hour Time Dial',
    accuracySummary:
      'North-centered equidistant meridian projection matching the Flat Earth disk 1:1. Notice crisp northern-hemisphere coastlines vs. stretched southern oceanic longitudes along the Antarctic rim.',
    landmarks: [
      {
        id: 'gl-np',
        name: 'North Pole Axial Dial',
        lat: 89.2,
        lon: 0,
        note: 'Center of Gleason’s 24-hour UTC time & meridian dial.',
      },
      {
        id: 'gl-london',
        name: 'Prime Meridian (0h UTC)',
        lat: 51.48,
        lon: 0,
        note: 'Greenwich hour ray directly dividing East and West.',
      },
      {
        id: 'gl-sydney',
        name: 'Sydney & Southern Rim',
        lat: -33.87,
        lon: 151.21,
        note: 'Inspect East–West azimuthal scale expansion south of the Equator.',
      },
      {
        id: 'gl-patagonia',
        name: 'Cape Horn & Strait',
        lat: -55.98,
        lon: -67.27,
        note: 'Check South America curvature against ETOP01 shoreline.',
      },
    ],
  },
  {
    id: 'tartaria1587',
    title: 'Grand Tartaria & Hyperborea (1587)',
    shortLabel: 'Tartaria (1587)',
    year: '1587',
    cartographer: 'Urbano Monte / Gerardus Mercator',
    projectionNote: '60-Sheet Polar Planisphere · Eurasian Steppe & Arctic Sea Detail',
    accuracySummary:
      '16th-century polar-centered cartography depicting Grand Tartaria spanning Siberia, Central Asia, Samarkand, Karakorum, Tibet, and four polar islands around Rupes Nigra.',
    landmarks: [
      {
        id: 'ta-magna',
        name: 'Tartaria Magna',
        lat: 57.5,
        lon: 92.0,
        note: 'Siberian & Central Asian heartland labeled Grand Tartaria.',
      },
      {
        id: 'ta-karakorum',
        name: 'Karakorum (Mongolia)',
        lat: 47.2,
        lon: 102.84,
        note: 'Historic Mongol & Tartar imperial capital on the Orkhon plateau.',
      },
      {
        id: 'ta-samarkand',
        name: 'Samarkand (Transoxiana)',
        lat: 39.65,
        lon: 66.96,
        note: 'Silk Road jewel in western Tartaria Independent.',
      },
      {
        id: 'ta-cathay',
        name: 'Cambaluc / Cathay',
        lat: 39.9,
        lon: 116.4,
        note: 'Northern China & Khanbaliq depicted southeast of the Great Wall.',
      },
      {
        id: 'ta-hyperborea',
        name: 'Rupes Nigra & Polar Isles',
        lat: 85.0,
        lon: 45.0,
        note: 'Four concentric Arctic islands & central magnetic black rock.',
      },
    ],
  },
  {
    id: 'antarctica1570',
    title: 'Pre-Ice Antarctica & Mountain Chains',
    shortLabel: 'Antarctica Mts',
    year: '1570 / 1737',
    cartographer: 'Ortelius · Buache · Piri Reis Synthesis',
    projectionNote: 'Terra Australis Nondum Cognita · Subglacial Range Alignment',
    accuracySummary:
      'Compares 16th–18th century Terra Australis mountain-range engravings against modern BEDMAP/ETOPO1 elevation across Queen Maud, Transantarctic, Vinson, Ellsworth & Gamburtsev peaks.',
    landmarks: [
      {
        id: 'an-vinson',
        name: 'Vinson Massif & Ellsworth',
        lat: -78.52,
        lon: -85.62,
        note: 'Antarctica’s highest range (4,892 m) — inspect spine alignment.',
      },
      {
        id: 'an-gamburtsev',
        name: 'Gamburtsev Subglacial Mts',
        lat: -80.5,
        lon: 77.0,
        note: 'Alpine-scale range beneath Dome A (peaks > 2,700 m under ice).',
      },
      {
        id: 'an-queenmaud',
        name: 'Queen Maud & Mühlig-Hofmann',
        lat: -72.0,
        lon: 5.0,
        note: 'Dramatic coastal escarpments facing the Atlantic sector.',
      },
      {
        id: 'an-transantarctic',
        name: 'Transantarctic Spine',
        lat: -82.0,
        lon: 162.0,
        note: '3,500 km mountain barrier splitting East and West Antarctica.',
      },
      {
        id: 'an-erebus',
        name: 'Mt. Erebus & Ross Rift',
        lat: -77.53,
        lon: 167.15,
        note: 'Active Antarctic volcano (3,794 m) beside Ross Sea.',
      },
    ],
  },
];

interface MapPalette {
  oceanBase: [number, number, number];
  oceanCoast: [number, number, number];
  landLow: [number, number, number];
  landHigh: [number, number, number];
  coastInk: string;
  gridInk: string;
  tropicInk: string;
  labelInk: string;
  subLabelInk: string;
  accentInk: string;
}

const PALETTES: Record<HistoricalMapId, MapPalette> = {
  gleason1892: {
    oceanBase: [228, 223, 206],
    oceanCoast: [198, 214, 216],
    landLow: [238, 224, 185],
    landHigh: [194, 152, 108],
    coastInk: '#2f2922',
    gridInk: 'rgba(54, 46, 36, 0.34)',
    tropicInk: 'rgba(155, 52, 34, 0.56)',
    labelInk: '#1f1914',
    subLabelInk: '#4b3e30',
    accentInk: '#8b261d',
  },
  tartaria1587: {
    oceanBase: [212, 198, 168],
    oceanCoast: [176, 178, 154],
    landLow: [232, 209, 162],
    landHigh: [172, 124, 72],
    coastInk: '#3b2818',
    gridInk: 'rgba(92, 54, 24, 0.30)',
    tropicInk: 'rgba(136, 44, 24, 0.52)',
    labelInk: '#2b190c',
    subLabelInk: '#5c3920',
    accentInk: '#7c2d12',
  },
  antarctica1570: {
    oceanBase: [38, 56, 76],
    oceanCoast: [64, 96, 122],
    landLow: [218, 204, 174],
    landHigh: [158, 112, 74],
    coastInk: '#1e1b18',
    gridInk: 'rgba(216, 196, 152, 0.28)',
    tropicInk: 'rgba(234, 179, 8, 0.55)',
    labelInk: '#f7ead2',
    subLabelInk: '#e6c896',
    accentInk: '#fbbf24',
  },
};

function hSampleUV(H: Float32Array, N: number, u: number, v: number): number {
  if (N < 2 || H.length < N * N) return 0;
  const c = Math.max(0, Math.min(N - 1, Math.round(u * (N - 1))));
  const r = Math.max(0, Math.min(N - 1, Math.round(v * (N - 1))));
  const val = H[r * N + c];
  return Number.isFinite(val) ? val : 0;
}

function drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, ink: string, accent: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const len = i % 4 === 0 ? radius : i % 2 === 0 ? radius * 0.72 : radius * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.strokeStyle = i % 4 === 0 ? accent : ink;
    ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.0;
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMountainHachures(ctx: CanvasRenderingContext2D, cx: number, cy: number, count: number, spread: number, ink: string) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = 'rgba(130, 88, 48, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < count; i++) {
    const dx = (i - (count - 1) * 0.5) * spread * 0.42;
    const dy = Math.sin(i * 1.9) * spread * 0.18;
    const w = spread * (0.38 + (i % 2) * 0.12);
    const h = spread * (0.34 + ((i + 1) % 3) * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx + dx - w, cy + dy + h * 0.5);
    ctx.lineTo(cx + dx, cy + dy - h * 0.6);
    ctx.lineTo(cx + dx + w, cy + dy + h * 0.5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function buildHistoricalMapTexture(
  mapId: HistoricalMapId,
  H: Float32Array,
  N: number
): THREE.CanvasTexture {
  const MASK_SIZE = 768;
  const SIZE = 2048;
  const pal = PALETTES[mapId];

  // 1. Rasterize real Azimuthal Equidistant coastlines, ocean stipple, and antique elevation tints
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MASK_SIZE;
  maskCanvas.height = MASK_SIZE;
  const mctx = maskCanvas.getContext('2d')!;
  const img = mctx.createImageData(MASK_SIZE, MASK_SIZE);
  const d = img.data;

  const hasDem = N >= 8 && H.length >= N * N;

  for (let py = 0; py < MASK_SIZE; py++) {
    for (let px = 0; px < MASK_SIZE; px++) {
      const dx = (px / (MASK_SIZE - 1)) * 2 - 1;
      // Canvas Y=0 (top) corresponds to UV v=1 so text renders upright with CanvasTexture.flipY=true
      const dyCanvas = (py / (MASK_SIZE - 1)) * 2 - 1;
      const r = Math.hypot(dx, dyCanvas);
      const idx = (py * MASK_SIZE + px) * 4;

      if (r > 1.005) {
        d[idx + 3] = 0;
        continue;
      }

      const u = (dx + 1) * 0.5;
      const v = 1.0 - (dyCanvas + 1) * 0.5;
      const h = hasDem ? hSampleUV(H, N, u, v) : 0;

      // Subtle parchment fiber grain
      const grain = Math.sin(px * 0.19 + py * 0.13) * 4 + Math.cos(px * 0.07 - py * 0.11) * 3;
      const edgeVignette = Math.max(0, (r - 0.85) / 0.15) * 18;

      if (h > 0) {
        const elev = Math.min(1, h / 4600);
        let lr = pal.landLow[0] + (pal.landHigh[0] - pal.landLow[0]) * elev;
        let lg = pal.landLow[1] + (pal.landHigh[1] - pal.landLow[1]) * elev;
        let lb = pal.landLow[2] + (pal.landHigh[2] - pal.landLow[2]) * elev;

        // Emphasize pre-ice Terra Australis Antarctic parchment glow for Antarctica Ranges map
        if (mapId === 'antarctica1570' && r > 0.74) {
          lr = 236 - elev * 75;
          lg = 205 - elev * 95;
          lb = 148 - elev * 82;
        }

        // Crisp dark sepia coastline edge where neighbor pixel drops below 0
        const step = 1.4 / MASK_SIZE;
        const coast =
          hSampleUV(H, N, u + step, v) <= 0 ||
          hSampleUV(H, N, u - step, v) <= 0 ||
          hSampleUV(H, N, u, v + step) <= 0 ||
          hSampleUV(H, N, u, v - step) <= 0;

        if (coast) {
          d[idx] = Math.max(15, lr * 0.25);
          d[idx + 1] = Math.max(12, lg * 0.22);
          d[idx + 2] = Math.max(10, lb * 0.2);
        } else {
          d[idx] = Math.max(0, Math.min(255, lr + grain - edgeVignette));
          d[idx + 1] = Math.max(0, Math.min(255, lg + grain - edgeVignette));
          d[idx + 2] = Math.max(0, Math.min(255, lb + grain * 0.7 - edgeVignette));
        }
        d[idx + 3] = 255;
      } else {
        const shallow = Math.exp(h / 900);
        const ripple = Math.sin(r * 220) * 3 * shallow;
        const or = pal.oceanBase[0] + (pal.oceanCoast[0] - pal.oceanBase[0]) * shallow + ripple + grain * 0.6;
        const og = pal.oceanBase[1] + (pal.oceanCoast[1] - pal.oceanBase[1]) * shallow + ripple + grain * 0.6;
        const ob = pal.oceanBase[2] + (pal.oceanCoast[2] - pal.oceanBase[2]) * shallow + ripple + grain * 0.5;
        d[idx] = Math.max(0, Math.min(255, or - edgeVignette));
        d[idx + 1] = Math.max(0, Math.min(255, og - edgeVignette));
        d[idx + 2] = Math.max(0, Math.min(255, ob - edgeVignette));
        d[idx + 3] = 255;
      }
    }
  }
  mctx.putImageData(img, 0, 0);

  // 2. Compose 2048×2048 vector cartography, rhumb lines, compass roses, dials & period typography
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  const ctx = cv.getContext('2d')!;
  const C = SIZE / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(C, C, C - 4, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(maskCanvas, 0, 0, SIZE, SIZE);

  const llToXY = (lon: number, lat: number): [number, number] => {
    const r = ((90 - lat) / 180) * C;
    return [C + r * Math.sin(lon * RAD_DEG), C + r * Math.cos(lon * RAD_DEG)];
  };

  // Parallels & meridians
  ctx.strokeStyle = pal.gridInk;
  ctx.lineWidth = 1.6;
  for (let lon = 0; lon < 360; lon += 15) {
    const [x1, y1] = llToXY(lon, 85);
    const [x2, y2] = llToXY(lon, -90);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (const lat of [66.56, 45, 23.44, 0, -23.44, -66.56]) {
    const rr = ((90 - lat) / 180) * C;
    const isSpecial = Math.abs(lat) === 23.44 || lat === 0 || Math.abs(lat) === 66.56;
    ctx.beginPath();
    ctx.arc(C, C, rr, 0, Math.PI * 2);
    ctx.strokeStyle = isSpecial ? pal.tropicInk : pal.gridInk;
    ctx.lineWidth = lat === 0 ? 3.2 : isSpecial ? 2.2 : 1.4;
    if (Math.abs(lat) === 66.56 || Math.abs(lat) === 23.44) {
      ctx.setLineDash([12, 8]);
    } else {
      ctx.setLineDash([]);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const drawLabel = (
    text: string,
    lon: number,
    lat: number,
    font: string,
    color = pal.labelInk,
    subText?: string
  ) => {
    const [x, y] = llToXY(lon, lat);
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = mapId === 'antarctica1570' ? 'rgba(16, 22, 34, 0.86)' : 'rgba(244, 236, 214, 0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    if (subText) {
      ctx.font = 'italic 600 17px Georgia, serif';
      ctx.strokeText(subText, x, y + 20);
      ctx.fillStyle = pal.subLabelInk;
      ctx.fillText(subText, x, y + 20);
    }
    ctx.restore();
  };

  if (mapId === 'gleason1892') {
    // Authentic Gleason 1892 outer 24-hour clock dial & degree ring
    ctx.strokeStyle = '#2b241c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(C, C, C - 34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(C, C, C - 8, 0, Math.PI * 2);
    ctx.stroke();

    for (let h = 0; h < 24; h++) {
      const lon = h * 15;
      const rad = lon * RAD_DEG;
      const rTickIn = C - 34;
      const rTickOut = C - 8;
      ctx.beginPath();
      ctx.moveTo(C + rTickIn * Math.sin(rad), C + rTickIn * Math.cos(rad));
      ctx.lineTo(C + rTickOut * Math.sin(rad), C + rTickOut * Math.cos(rad));
      ctx.stroke();

      const labelR = C - 21;
      const tx = C + labelR * Math.sin(rad + 0.04);
      const ty = C + labelR * Math.cos(rad + 0.04);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = '#1f1914';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = h === 0 ? 'XII' : h === 12 ? 'XII NOON' : `${h > 12 ? h - 12 : h}${h >= 12 ? 'P' : 'A'}`;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    drawLabel("GLEASON'S NEW STANDARD MAP (1892)", 0, 82, 'bold 26px Georgia, serif', pal.accentInk, 'North Pole Center · Azimuthal Equidistant');
    drawLabel('NORTH AMERICA', -102, 46, 'bold 28px Georgia, serif');
    drawLabel('SOUTH AMERICA', -60, -16, 'bold 26px Georgia, serif');
    drawLabel('EUROPE', 16, 51, 'bold 24px Georgia, serif');
    drawLabel('ASIA', 92, 48, 'bold 30px Georgia, serif');
    drawLabel('AFRICA', 20, 6, 'bold 28px Georgia, serif');
    drawLabel('AUSTRALIA', 135, -24, 'bold 24px Georgia, serif');
    drawLabel('ANTARCTIC CIRCLE (ICE BARRIER)', 180, -68, 'bold 20px Georgia, serif', pal.accentInk);
    drawLabel('EQUATOR (0°)', -38, -2, 'italic bold 20px Georgia, serif', pal.accentInk);
    drawLabel('TROPIC OF CANCER', -145, 23.4, 'italic 18px Georgia, serif', pal.subLabelInk);
    drawLabel('TROPIC OF CAPRICORN', 42, -23.4, 'italic 18px Georgia, serif', pal.subLabelInk);
  } else if (mapId === 'tartaria1587') {
    // Rhumb line wind-rose web from four oceanic compass roses
    const roses: Array<[number, number]> = [
      [-35, 32],
      [-145, 18],
      [75, -28],
      [-120, -45],
    ];
    for (const [lon, lat] of roses) {
      const [rx, ry] = llToXY(lon, lat);
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 58, 22, 0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * 950, ry + Math.sin(a) * 950);
        ctx.stroke();
      }
      ctx.restore();
      drawCompassRose(ctx, rx, ry, 48, pal.coastInk, pal.accentInk);
    }

    // Engraved 16th-century Tartaria mountain hachures & labels
    for (const [lon, lat, n] of [
      [84, 30, 6],
      [96, 48, 5],
      [74, 41, 4],
      [112, 54, 4],
      [44, 42, 4],
    ] as Array<[number, number, number]>) {
      const [mx, my] = llToXY(lon, lat);
      drawMountainHachures(ctx, mx, my, n, 26, pal.coastInk);
    }

    drawLabel('GRAND TARTARIA (TARTARIA MAGNA)', 92, 58, 'bold 30px Georgia, serif', pal.accentInk, 'Urbano Monte · 1587 Polar Atlas');
    drawLabel('TARTARIA DESERTA', 66, 49, 'bold 23px Georgia, serif');
    drawLabel('KARAKORUM', 102.8, 47.2, 'bold 21px Georgia, serif', pal.accentInk, 'Imperial Horde');
    drawLabel('SAMARKAND', 67.0, 39.6, 'bold 20px Georgia, serif');
    drawLabel('CATHAY / CAMBALUC', 116.4, 39.9, 'bold 22px Georgia, serif', pal.accentInk);
    drawLabel('TIBET / IMAUS MONS', 87.0, 32.0, 'bold 21px Georgia, serif');
    drawLabel('MARE TARTARICUM', 124, 74, 'italic bold 21px Georgia, serif', pal.subLabelInk);
    drawLabel('HYPERBOREA · RUPES NIGRA', 25, 84, 'bold 20px Georgia, serif', pal.accentInk);
    drawLabel('GROENLANDIA', -42, 72, 'bold 21px Georgia, serif');
    drawLabel('EUROPA', 14, 50, 'bold 24px Georgia, serif');
    drawLabel('AMERICA SEPTENTRIONALIS', -100, 44, 'bold 23px Georgia, serif');
    drawLabel('TERRA AUSTRALIS INCOGNITA', 150, -73, 'bold 24px Georgia, serif', pal.accentInk);
  } else {
    // Pre-Ice Antarctica & Mountain Ranges Overlay (aligned directly to subglacial ranges)
    const antRanges: Array<{ name: string; sub: string; lon: number; lat: number; peaks: number }> = [
      { name: 'VINSON MASSIF · 4,892 m', sub: 'Ellsworth Range', lon: -85.6, lat: -78.5, peaks: 5 },
      { name: 'GAMBURTSEV SUBGLACIAL MTS', sub: 'Dome A Core · ~2,700 m relief', lon: 77.0, lat: -80.5, peaks: 6 },
      { name: 'TRANSANTARCTIC MOUNTAINS', sub: '3,500 km Spine', lon: 158.0, lat: -81.5, peaks: 7 },
      { name: 'QUEEN MAUD MOUNTAINS', sub: 'Mühlig-Hofmann & Wohlthat', lon: 8.0, lat: -72.2, peaks: 6 },
      { name: 'MT. EREBUS · 3,794 m', sub: 'Ross Volcanic Rift', lon: 167.2, lat: -77.5, peaks: 4 },
      { name: 'SHACKLETON RANGE', sub: 'Coats Land Escarpment', lon: -25.0, lat: -80.5, peaks: 4 },
      { name: 'LAMBERT RIFT & PRINCE CHARLES MTS', sub: 'Amery Graben', lon: 68.0, lat: -72.5, peaks: 5 },
      { name: 'ANTARCTIC PENINSULA CORDILLERA', sub: 'Graham & Palmer Land', lon: -63.0, lat: -67.5, peaks: 5 },
      { name: 'WILKES SUBGLACIAL BASIN', sub: 'Aurora Rim', lon: 132.0, lat: -71.5, peaks: 4 },
    ];

    // Antique border ring around Southern Convergence / Terra Australis
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(C, C, ((90 - -60) / 180) * C, 0, Math.PI * 2);
    ctx.stroke();

    for (const r of antRanges) {
      const [mx, my] = llToXY(r.lon, r.lat);
      drawMountainHachures(ctx, mx, my, r.peaks, 24, '#fcd34d');
      drawLabel(r.name, r.lon, r.lat - 2.4, 'bold 19px Georgia, serif', '#fef08a', r.sub);
    }

    drawLabel('TERRA AUSTRALIS NONDUM COGNITA', 0, -64, 'bold 26px Georgia, serif', '#fbbf24', 'Pre-Ice Cartography (1570/1737) vs. Subglacial Relief');
    drawLabel('SOUTH POLE DOME', 0, -88.2, 'bold 21px Georgia, serif', '#ffffff');
    drawCompassRose(ctx, C - 480, C + 480, 56, '#d97706', '#fbbf24');
    drawCompassRose(ctx, C + 480, C - 480, 56, '#d97706', '#fbbf24');
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
