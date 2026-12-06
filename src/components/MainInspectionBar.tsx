import React from 'react';
import {
  CalendarClock,
  ChevronDown,
  Cloud,
  Eye,
  Globe2,
  MapPin,
  Mountain,
  Plane,
  RefreshCw,
  X,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, TRENCHES } from '../data/places';
import { useSwipeAway } from '../hooks/useSwipeAway';
import { EngineSnapshot, TerrainMode } from '../types/earth';
import { RulerHud } from './RulerHud';

interface MainInspectionBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  drawerOpen: boolean;
  flightHudOpen: boolean;
  weatherPanelOpen: boolean;
  onShow: () => void;
  onHide: () => void;
  onSetMode: (mode: TerrainMode) => void;
  onSelectPlace: (placeId: string) => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onToggleFlightHud: () => void;
  onToggleWeatherPanel: () => void;
  onUndoRuler: () => void;
  onFinishRulerPlacing: () => void;
  onClearRuler: () => void;
}

const INSPECTION_MODES: Array<{ id: TerrainMode; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'weather', label: 'Weather' },
  { id: 'lidarXray', label: 'LiDAR X-Ray' },
  { id: 'bathymetry', label: 'Sea Depths' },
  { id: 'reliefSlope', label: 'Slope Relief' },
  { id: 'infrared', label: 'Infrared' },
  { id: 'sight', label: 'Eye of Sight' },
  { id: 'magneticOnly', label: 'Magnetic Only' },
];

export const MainInspectionBar: React.FC<MainInspectionBarProps> = ({
  snap,
  visible,
  drawerOpen,
  flightHudOpen,
  weatherPanelOpen,
  onShow,
  onHide,
  onSetMode,
  onSelectPlace,
  onToggleFlip,
  onToggleGlobe,
  onGlobeBodyView,
  onCameraPresetView,
  onToggleEyeView,
  onToggleFlightHud,
  onToggleWeatherPanel,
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

  const { swipeProps, swipeStyle } = useSwipeAway({
    direction: 'eitherX',
    onDismiss: onHide,
    threshold: 56,
    disabled: !visible,
  });

  if (!visible) {
    return (
      <div
        className={`fixed top-2.5 z-20 flex flex-col items-center gap-1.5 pointer-events-none transition-[left] duration-200 ${
          drawerOpen ? 'left-[348px] right-[118px]' : 'left-1/2 -translate-x-1/2'
        }`}
      >
        <button
          type="button"
          title="Restore Main Inspection Bar"
          onClick={(e) => {
            onShow();
            blurOnDone(e);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-2 px-3 py-1 bg-[#0a1120]/78 backdrop-blur-sm border border-slate-400/25 rounded-full text-[11px] text-slate-200 hover:border-sky-400/60 shadow-lg pointer-events-auto cursor-pointer whitespace-nowrap"
        >
          <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
          <span className="font-semibold text-amber-200 max-w-[130px] truncate">
            {snap.obsLocationLabel}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono-tabular text-sky-200">
            {totalAltRounded.toLocaleString('en-US')} m
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-sky-300" />
        </button>
        <RulerHud
          ruler={snap.ruler}
          onUndo={onUndoRuler}
          onFinishPlacing={onFinishRulerPlacing}
          onClear={onClearRuler}
        />
      </div>
    );
  }

  return (
    <div
      className={`fixed top-2.5 sm:top-3 z-20 flex flex-col items-center gap-1.5 pointer-events-none transition-[left] duration-200 ${
        drawerOpen
          ? 'left-2 right-2 md:left-[348px] md:right-[118px]'
          : 'left-2 right-[108px] sm:left-4 sm:right-[118px]'
      }`}
    >
      {/* Main-window Inspection Mode Tabs, Projection/Camera & Go To Place + NPC Location, Elevation & Time */}
      <div
        style={swipeStyle}
        {...swipeProps}
        className="w-fit max-w-full bg-[#0a1120]/80 backdrop-blur-sm border border-slate-400/20 rounded-xl px-2.5 sm:px-3 py-1.5 shadow-xl pointer-events-auto flex flex-col items-center gap-1.5 touch-pan-y"
        onPointerDown={(e) => {
          e.stopPropagation();
          swipeProps.onPointerDown(e);
        }}
      >
        {/* Row 1: NPC Location, Coordinates, Elevation, Date & Time + Hide */}
        <div
          data-swipe-handle
          className="flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-2.5 gap-y-0.5 text-[11px] text-slate-200 w-full cursor-grab active:cursor-grabbing"
        >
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
          <button
            type="button"
            title="Close top bar (or swipe left/right)"
            aria-label="Close Main Inspection Bar"
            onClick={(e) => {
              onHide();
              blurOnDone(e);
            }}
            className="inline-flex items-center justify-center p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer ml-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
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
                      : m.id === 'weather'
                        ? 'bg-cyan-600/90 text-white border-cyan-400'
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
            {snap.globeMode ? 'Disk' : 'Glober'}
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

          <button
            type="button"
            title="Toggle 10 Commercial Routes & Cockpit Flight View"
            onClick={(e) => {
              onToggleFlightHud();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
              flightHudOpen || snap.layers.flightRoutes || snap.flight.cockpitView
                ? 'bg-sky-600/90 text-white border-sky-400'
                : 'bg-slate-800/75 text-sky-200 border-sky-500/40 hover:border-sky-400'
            }`}
          >
            <Plane className="w-3 h-3" />
            {snap.flight.cockpitView ? 'Cockpit' : 'Flights'}
          </button>

          <button
            type="button"
            title="Toggle Live Global Weather & 3D Clouds Panel"
            onClick={(e) => {
              onToggleWeatherPanel();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
              weatherPanelOpen || snap.layers.weatherClouds || snap.mode === 'weather'
                ? 'bg-cyan-600/90 text-white border-cyan-400'
                : 'bg-slate-800/75 text-cyan-200 border-cyan-500/40 hover:border-cyan-400'
            }`}
          >
            <Cloud className="w-3 h-3" />
            Weather
          </button>

          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
            |
          </span>

          <label htmlFor="main-place-select" className="sr-only">
            Go to City, LiDAR Site, Peak, or Trench
          </label>
          <select
            id="main-place-select"
            value=""
            onChange={(e) => {
              if (e.target.value) {
                onSelectPlace(e.target.value);
                e.currentTarget.value = '';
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

