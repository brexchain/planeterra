import React from 'react';
import {
  CalendarClock,
  Eye,
  Globe2,
  MapPin,
  Mountain,
  RefreshCw,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, TRENCHES } from '../data/places';
import { EngineSnapshot, TerrainMode } from '../types/earth';
import { RulerHud } from './RulerHud';

interface MainInspectionBarProps {
  snap: EngineSnapshot;
  drawerOpen: boolean;
  onSetMode: (mode: TerrainMode) => void;
  onSelectPlace: (placeId: string) => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onUndoRuler: () => void;
  onFinishRulerPlacing: () => void;
  onClearRuler: () => void;
}

const INSPECTION_MODES: Array<{ id: TerrainMode; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'lidarXray', label: 'LiDAR X-Ray' },
  { id: 'bathymetry', label: 'Sea Depths' },
  { id: 'reliefSlope', label: 'Slope Relief' },
  { id: 'infrared', label: 'Infrared' },
  { id: 'sight', label: 'Eye of Sight' },
  { id: 'magneticOnly', label: 'Magnetic Only' },
];

export const MainInspectionBar: React.FC<MainInspectionBarProps> = ({
  snap,
  drawerOpen,
  onSetMode,
  onSelectPlace,
  onToggleFlip,
  onToggleGlobe,
  onGlobeBodyView,
  onCameraPresetView,
  onToggleEyeView,
  onUndoRuler,
  onFinishRulerPlacing,
  onClearRuler,
}) => {
  const iso = new Date(snap.simTimeMs).toISOString();
  const datePart = iso.slice(0, 10);
  const timePart = iso.slice(11, 16) + ' UTC';
  const groundRounded = Math.round(snap.obsGroundAlt);
  const totalAltRounded = Math.round(snap.obsAlt);

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <div
      className={`fixed top-3 z-20 flex flex-col items-center gap-1.5 pointer-events-none transition-[left] duration-200 ${
        drawerOpen
          ? 'left-[324px] right-[118px] hidden md:flex'
          : 'left-4 right-[118px] flex'
      }`}
    >
      {/* Main-window Inspection Mode Tabs, Projection/Camera & Go-To Place + NPC Location, Elevation & Time */}
      <div
        className="w-fit max-w-full bg-[#0a1120]/70 border border-slate-400/20 rounded-xl px-3 py-1.5 shadow-xl pointer-events-auto flex flex-col items-center gap-1.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Row 1: NPC Location, Coordinates, Elevation, Date & Time */}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-200">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-300 whitespace-nowrap">
            <MapPin className="w-3 h-3 shrink-0" />
            <span>{snap.obsLocationLabel}</span>
          </span>
          <span className="font-mono-tabular text-slate-300 whitespace-nowrap">
            {snap.obsLat.toFixed(2)}°, {snap.obsLon.toFixed(2)}°
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-200 whitespace-nowrap">
            <Mountain className="w-3 h-3 text-sky-300 shrink-0" />
            <span>
              {totalAltRounded.toLocaleString('en-US')} m
              {snap.agl > 0 ? (
                <span className="text-slate-400">
                  {' '}
                  (gnd {groundRounded.toLocaleString('en-US')} m)
                </span>
              ) : null}
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular text-sky-200 whitespace-nowrap">
            <CalendarClock className="w-3 h-3 text-amber-300 shrink-0" />
            <span>
              {datePart} · {timePart}
            </span>
          </span>
        </div>

        {/* Row 2: 1-Click Inspection Mode Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-1 pt-1 border-t border-slate-400/15 w-full">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400 mr-1 whitespace-nowrap">
            <Eye className="w-3 h-3 text-sky-300" />
            Inspect
          </span>
          {INSPECTION_MODES.map((m) => {
            const active = snap.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={(e) => {
                  onSetMode(m.id);
                  blurOnDone(e);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? m.id === 'magneticOnly'
                      ? 'bg-sky-600/90 text-white border-sky-400'
                      : m.id === 'lidarXray'
                        ? 'bg-teal-600/90 text-white border-teal-400'
                        : m.id === 'bathymetry'
                          ? 'bg-indigo-600/90 text-white border-indigo-400'
                          : 'bg-emerald-600/90 text-white border-emerald-400'
                    : 'bg-slate-800/75 text-slate-300 border-slate-600/40 hover:text-white hover:border-slate-400'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Row 3 (below Inspect row): Projection & Camera + Go To City, LiDAR Site, Peak or Trench */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 border-t border-slate-400/15 w-full text-[11px]">
          <button
            type="button"
            onClick={(e) => {
              onToggleGlobe();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              snap.globeMode
                ? 'bg-sky-600/90 text-white border-sky-400'
                : 'bg-slate-800/80 text-slate-100 border-slate-600/50 hover:border-sky-400/60'
            }`}
          >
            <Globe2 className="w-3 h-3" />
            {snap.globeMode ? 'Disk' : 'Globe'}
          </button>

          <button
            type="button"
            disabled={snap.globeMode}
            onClick={(e) => {
              onToggleFlip();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium whitespace-nowrap transition-colors ${
              snap.globeMode
                ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                : snap.flipped
                  ? 'bg-purple-700/80 text-white border-purple-400 cursor-pointer'
                  : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-purple-400/60 cursor-pointer'
            }`}
          >
            <RefreshCw className="w-3 h-3" />
            Flip
          </button>

          {snap.globeMode && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  onGlobeBodyView('moon');
                  blurOnDone(e);
                }}
                className="px-2 py-0.5 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-sky-400/60 cursor-pointer whitespace-nowrap"
              >
                Moon
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onGlobeBodyView('sun');
                  blurOnDone(e);
                }}
                className="px-2 py-0.5 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-amber-400/60 cursor-pointer whitespace-nowrap"
              >
                Sun
              </button>
            </>
          )}

          {(['top', 'tilt', 'edge'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={(e) => {
                onCameraPresetView(v);
                blurOnDone(e);
              }}
              className="px-2 py-0.5 bg-slate-800/75 text-slate-200 border border-slate-600/40 rounded-md hover:border-slate-400 capitalize cursor-pointer whitespace-nowrap"
            >
              {v}
            </button>
          ))}

          <button
            type="button"
            disabled={snap.globeMode}
            onClick={(e) => {
              onToggleEyeView();
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 rounded-md border font-medium whitespace-nowrap ${
              snap.globeMode
                ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                : snap.eyeView
                  ? 'bg-emerald-600 text-white border-emerald-400 cursor-pointer'
                  : 'bg-slate-800/75 text-slate-200 border-slate-600/40 hover:border-emerald-400/60 cursor-pointer'
            }`}
          >
            {snap.eyeView ? 'Orbit' : 'Eye View'}
          </button>

          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
            |
          </span>

          <label htmlFor="main-place-select" className="sr-only">
            Go to City, LiDAR Site, Peak, or Trench
          </label>
          <select
            id="main-place-select"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onSelectPlace(e.target.value);
              }
              e.currentTarget.blur();
            }}
            className="max-w-[230px] bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded-md px-2 py-0.5 text-[11px] focus:outline-none focus:border-amber-400 cursor-pointer truncate"
          >
            <option value="" disabled>
              Go to city, LiDAR site, peak, trench…
            </option>
            <optgroup label="Archaeological Sites (LiDAR)">
              {LIDAR_ARCHAEOLOGY_SITES.map((site) => (
                <option key={site.id} value={site.id}>
                  ❖ {site.name} ({site.surveyYear})
                </option>
              ))}
            </optgroup>
            {(
              Object.entries(CITIES_BY_CONTINENT) as Array<
                [string, Array<[string, number, number]>]
              >
            ).map(([continent, cities]) => (
              <optgroup
                key={continent}
                label={
                  continent === 'Antarctica'
                    ? 'Antarctica Stations & Domes'
                    : `${continent} Cities`
                }
              >
                {cities.map(([name]) => (
                  <option key={`${continent}-${name}`} value={`city:${continent}:${name}`}>
                    ● {name}
                  </option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Mountain Peaks">
              {PEAKS.map(([name, , , alt]) => (
                <option key={name} value={`pk:${name}`}>
                  ▲ {name} ({alt.toLocaleString('en-US')} m)
                </option>
              ))}
            </optgroup>
            <optgroup label="Ocean Trenches (Auto-Flip)">
              {TRENCHES.map(([name, , , alt]) => (
                <option key={name} value={`tr:${name}`}>
                  ▼ {name} ({alt.toLocaleString('en-US')} m)
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {/* Distance Ruler stacks cleanly right below so nothing ever overlaps */}
      <RulerHud
        ruler={snap.ruler}
        onUndo={onUndoRuler}
        onFinishPlacing={onFinishRulerPlacing}
        onClear={onClearRuler}
      />
    </div>
  );
};

