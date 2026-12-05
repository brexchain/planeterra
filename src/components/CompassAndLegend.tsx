import React, { useEffect, useRef } from 'react';
import { RAD_DEG } from '../engine/astronomy';
import { EngineSnapshot } from '../types/earth';

interface CompassAndLegendProps {
  snap: EngineSnapshot;
  cupSun: { az: number; alt: number };
}

const IR_PALETTE = [
  [1, 0.88, 0.15],
  [1, 0.55, 0.08],
  [0.95, 0.15, 0.15],
  [0.85, 0.1, 0.6],
  [0.5, 0.2, 0.9],
];

const rgbStr = (c: number[]) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`;

export const CompassAndLegend: React.FC<CompassAndLegendProps> = ({ snap, cupSun }) => {
  const cupCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!snap.layers.coffeeCup) return;
    const canvas = cupCanvasRef.current;
    if (!canvas) return;
    const cc = canvas.getContext('2d');
    if (!cc) return;

    const R2 = 84;
    const cx = 100;
    const cy = 104;
    cc.clearRect(0, 0, 200, 220);
    cc.fillStyle = '#0a1120';
    cc.fillRect(0, 0, 200, 220);
    cc.fillStyle = '#dbeaff';
    cc.font = '11px Plus Jakarta Sans, system-ui, sans-serif';
    cc.fillText('Coffee-cup caustic = 2nd "sun"', 10, 15);

    cc.beginPath();
    cc.arc(cx, cy, R2 + 5, 0, Math.PI * 2);
    cc.fillStyle = '#e8e2d8';
    cc.fill();
    cc.beginPath();
    cc.arc(cx, cy, R2, 0, Math.PI * 2);
    cc.fillStyle = '#2a170c';
    cc.fill();

    if (cupSun.alt > 0) {
      const A = cupSun.az * RAD_DEG;
      const d = [-Math.sin(A), Math.cos(A)];
      const e = [-d[1], d[0]];
      const k = Math.min(1, Math.cos(cupSun.alt * RAD_DEG) * 1.15 + 0.1);
      cc.save();
      cc.beginPath();
      cc.arc(cx, cy, R2, 0, Math.PI * 2);
      cc.clip();
      cc.globalCompositeOperation = 'lighter';
      cc.lineWidth = 1.2;
      for (let i = 0; i <= 300; i++) {
        const f = -Math.PI / 2 + 0.02 + (i / 300) * (Math.PI - 0.04);
        const c = Math.cos(f);
        const sn = Math.sin(f);
        const ox = c * d[0] + sn * e[0];
        const oy = c * d[1] + sn * e[1];
        const px = R2 * ox;
        const py = R2 * oy;
        const dn = -(d[0] * ox + d[1] * oy);
        const rx = d[0] - 2 * dn * -ox;
        const ry = d[1] - 2 * dn * -oy;
        const t = -2 * (px * rx + py * ry);
        cc.strokeStyle = `rgba(255,200,110,${0.07 * k})`;
        cc.beginPath();
        cc.moveTo(cx + px, cy + py);
        cc.lineTo(cx + px + rx * t, cy + py + ry * t);
        cc.stroke();
      }
      cc.restore();

      const gx = cx + (d[0] * R2) / 2;
      const gy = cy + (d[1] * R2) / 2;
      const gr = cc.createRadialGradient(gx, gy, 0, gx, gy, 16);
      gr.addColorStop(0, `rgba(255,250,220,${0.95 * k})`);
      gr.addColorStop(1, 'rgba(255,200,100,0)');
      cc.fillStyle = gr;
      cc.beginPath();
      cc.arc(gx, gy, 16, 0, Math.PI * 2);
      cc.fill();
      cc.fillStyle = '#ffe9a8';
      cc.fillText(
        'cusp = 2nd "sun"',
        Math.max(6, Math.min(104, gx - 34)),
        Math.max(30, Math.min(204, gy + 30))
      );
    }

    cc.fillStyle = '#94a8c4';
    cc.fillText(
      cupSun.alt > 0
        ? `light az ${cupSun.az.toFixed(0)}°, alt ${cupSun.alt.toFixed(0)}°`
        : 'sun below horizon – no caustic',
      8,
      214
    );
  }, [snap.layers.coffeeCup, cupSun.az, cupSun.alt]);

  const obsAltRounded = Math.round(snap.obsAlt);

  return (
    <>
      {/* Top-right rotating 3D compass */}
      <div className="fixed top-4 right-4 z-10 w-24 h-24 pointer-events-none select-none">
        <div
          style={{ transform: `rotate(${snap.compassDeg}deg)` }}
          className="relative w-full h-full rounded-full border-2 border-sky-400/60 bg-[#0a1120]/85 shadow-lg"
        >
          <span className="absolute left-1/2 top-1 -translate-x-1/2 font-bold text-xs text-rose-400">
            N
          </span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-200">
            {snap.compassEastLabel}
          </span>
          <span className="absolute left-1/2 bottom-1 -translate-x-1/2 font-bold text-xs text-slate-200">
            S
          </span>
          <span className="absolute left-2 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-200">
            {snap.compassWestLabel}
          </span>
        </div>
        {/* Heading needle */}
        <div
          className="absolute left-1/2 -top-3 -ml-1.5 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[11px] border-l-transparent border-r-transparent border-b-amber-300"
        />
        <div className="mt-1.5 text-center text-[10px] text-amber-200/90 font-mono-tabular whitespace-nowrap -mx-8">
          {snap.compassHeading}
        </div>
      </div>

      {/* Coffee-cup caustic canvas */}
      {snap.layers.coffeeCup && (
        <canvas
          ref={cupCanvasRef}
          width={200}
          height={220}
          className="fixed right-4 bottom-32 z-10 rounded-xl border border-slate-400/20 shadow-xl pointer-events-none"
        />
      )}

      {/* Dynamic Legend (hidden on narrow mobile where Sun bar needs room) */}
      <div className="hidden xl:block fixed right-4 bottom-3 z-10 w-[236px] bg-[#0a1120]/90 border border-slate-400/20 rounded-xl px-3 py-2.5 text-xs shadow-xl pointer-events-none">
        {snap.mode === 'terrain' && (
          <>
            <div className="font-semibold text-slate-100">Elevation / Depth</div>
            <div
              className="h-3 rounded my-1.5"
              style={{
                background:
                  'linear-gradient(90deg,#730a8c 0%,#1f0a4d 8%,#0a2473 25%,#2480d9 45%,#59ccf7 54.5%,#14802e 55.5%,#8dcc40 61%,#fae040 69%,#ff8020 79%,#f52650 88%,#ff14c7 95%,#ff73ff 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>−11 km</span>
              <span>0 m</span>
              <span>+9 km</span>
            </div>
          </>
        )}

        {snap.mode === 'infrared' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Infrared · above {obsAltRounded.toLocaleString('en-US')} m
            </div>
            {IR_PALETTE.map((col, idx) => (
              <div key={idx} className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-300">
                <span
                  className="inline-block w-5 h-2.5 rounded-sm shrink-0"
                  style={{ background: rgbStr(col) }}
                />
                <span>
                  {obsAltRounded + idx * snap.bandStep} – {obsAltRounded + (idx + 1) * snap.bandStep} m
                </span>
              </div>
            ))}
            <div className="text-[11px] text-slate-400 pt-0.5">Dimmed terrain = below observer</div>
          </div>
        )}

        {snap.mode === 'sight' && (
          <div className="space-y-1">
            <div className="font-semibold text-slate-100">
              Eye of Sight · {obsAltRounded.toLocaleString('en-US')} m
            </div>
            <div className="text-[11px] text-amber-200">Illuminated terrain = visible</div>
            <div className="text-[11px] text-slate-400">Dimmed terrain = occluded by relief</div>
          </div>
        )}

        {snap.mode === 'magneticOnly' && (
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-100">Magnetic Field Only</div>
            <div
              className="h-2.5 rounded"
              style={{
                background: 'linear-gradient(90deg, #38bdf8 0%, #cbd5e1 50%, #ef4444 100%)',
              }}
            />
            <div className="flex justify-between text-[11px] font-mono-tabular">
              <span className="text-sky-400">North (+)</span>
              <span className="text-slate-300">Null</span>
              <span className="text-rose-400">South (−)</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Direction: {snap.polarityDir > 0 ? 'Standard (N → S)' : 'Reversed (S → N)'}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
