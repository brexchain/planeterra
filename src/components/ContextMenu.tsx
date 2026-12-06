import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Compass,
  Eye,
  Flame,
  Globe2,
  Layers,
  Magnet,
  MapPin,
  Moon,
  Plane,
  RefreshCw,
  Ruler,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { ContextMenuState, EngineSnapshot, LayerToggles, TerrainMode } from '../types/earth';
import { CelestialMotionKind } from './SunTravelBar';

interface ContextMenuProps {
  menu: ContextMenuState;
  snap: EngineSnapshot;
  drawerOpen: boolean;
  sunBarVisible: boolean;
  flightHudOpen: boolean;
  weatherPanelOpen: boolean;
  onClose: () => void;
  onMoveLighthouse: (u: number, v: number) => void;
  onStartRuler: (lat: number, lon: number, alt: number) => void;
  onMeasureFromLighthouse: (lat: number, lon: number, alt: number) => void;
  onAddWaypoint: (lat: number, lon: number, alt: number) => void;
  onUndoWaypoint: () => void;
  onClearRuler: () => void;
  onSetMode: (mode: TerrainMode) => void;
  onSetExaggeration: (v: number) => void;
  onSetMagnetismEnabled: (enabled: boolean) => void;
  onSetMagDotScale: (scale: number) => void;
  onSetMagLineWidth: (width: number) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onZoomStep: (factor: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onJumpYears: (years: number) => void;
  onNow: () => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onToggleDrawer: () => void;
  onToggleSunBar: () => void;
  onToggleFlightHud: () => void;
  onToggleWeatherPanel: () => void;
  onFocusRingOfFire: () => void;
}

type SectionKey =
  | 'modes'
  | 'liveOverlays'
  | 'magnetism'
  | 'surface'
  | 'labelsAndOptics'
  | 'celestialNav';

const LIVE_OVERLAY_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['flightRoutes', 'Flight Routes & Planes'],
  ['weatherClouds', 'Live Weather & Clouds'],
  ['disasters', 'Quakes, Volcanoes & Ring of Fire'],
];

const MAGNETISM_CHECKBOX_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['magDots', 'Magnetic Moving Dots'],
  ['magLines', 'Magnetic Field Lines'],
  ['magRings', 'Ring Magnet Sources'],
  ['aurora', 'Arctic Northern Lights'],
  ['seaDots', 'Sea Depth Dots'],
  ['seaLines', 'Sea Depth Lines'],
];

const SURFACE_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['wireframe', 'Terrain Wireframe'],
  ['water', 'Water Surface'],
  ['flatOceans', 'Flat Oceans'],
  ['seasonalSnow', 'Seasonal Snow'],
  ['graticule', 'Lat / Lon Grid'],
  ['dayNight', 'Day / Night Terminator'],
  ['historyMap', 'Historical Map Overlay'],
  ['altitudeSlice', 'Altitude Plane Slice'],
];

const LABELS_AND_OPTICS_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['sunMoon', 'Sun & Moon Bodies'],
  ['sunTrack', 'Sun Yearly Analemma'],
  ['coffeeCup', 'Coffee Cup Caustic'],
  ['secondSunCusp', '2nd Sun Caustic Cusp'],
  ['cityLabels', 'City Labels'],
  ['lidarLabels', 'LiDAR Arch Sites'],
  ['peakLabels', 'Mountain Peak Labels'],
  ['trenchLabels', 'Ocean Trench Labels'],
  ['geoLabels', 'Continent & Region Names'],
  ['legend', 'Dynamic Elevation Legend'],
  ['navRig', 'Compass Navigator Rig'],
  ['faceted', 'Faceted Low-Poly Mesh'],
];

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  snap,
  drawerOpen,
  sunBarVisible,
  flightHudOpen,
  weatherPanelOpen,
  onClose,
  onMoveLighthouse,
  onStartRuler,
  onMeasureFromLighthouse,
  onAddWaypoint,
  onUndoWaypoint,
  onClearRuler,
  onSetMode,
  onSetExaggeration,
  onSetMagnetismEnabled,
  onSetMagDotScale,
  onSetMagLineWidth,
  onSetLayer,
  onZoomStep,
  onRotateStep,
  onCameraPresetView,
  onStartCelestialMotion,
  onJumpYears,
  onNow,
  onToggleFlip,
  onToggleGlobe,
  onToggleDrawer,
  onToggleSunBar,
  onToggleFlightHud,
  onToggleWeatherPanel,
  onFocusRingOfFire,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    modes: false,
    liveOverlays: true,
    magnetism: true,
    surface: true,
    labelsAndOptics: false,
    celestialNav: false,
  });

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (!menu.open) return;
    const handleOutside = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menu.open, onClose]);

  if (!menu.open) return null;

  const menuW = 308;
  const menuH = 620;
  const left = Math.min(menu.x, window.innerWidth - menuW - 12);
  const top = Math.min(menu.y, Math.max(10, window.innerHeight - menuH - 12));

  const countActive = (list: Array<[keyof LayerToggles, string]>) =>
    list.filter(([k]) => snap.layers[k]).length;

  const renderCheckboxGrid = (list: Array<[keyof LayerToggles, string]>) => (
    <div className="grid grid-cols-1 gap-1 pt-1">
      {list.map(([k, lbl]) => (
        <label
          key={k}
          className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-800/55 hover:bg-slate-800/90 cursor-pointer select-none"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <input
              type="checkbox"
              checked={snap.layers[k]}
              onChange={(e) => onSetLayer(k, e.target.checked)}
              className="accent-sky-400 rounded cursor-pointer shrink-0"
            />
            <span className={`text-[11px] truncate ${snap.layers[k] ? 'text-slate-100 font-medium' : 'text-slate-300'}`}>
              {lbl}
            </span>
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div
      ref={ref}
      style={{ left: Math.max(10, left), top: Math.max(10, top), width: menuW }}
      className="fixed z-40 max-h-[calc(100vh-20px)] overflow-y-auto drawer-scroll bg-[#0a1120]/84 backdrop-blur-sm border border-slate-400/25 rounded-xl shadow-2xl py-2 text-xs text-slate-200 pointer-events-auto"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Coordinate header + Red X Close */}
      <div className="px-3 pb-2 mb-1.5 border-b border-slate-400/15 flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-100 inline-flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          Map Options
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-mono-tabular text-[11px] text-slate-400">
            {menu.hitValid
              ? `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}° · ${Math.round(menu.alt)}m`
              : 'Space'}
          </span>
          <button
            type="button"
            title="Close Menu"
            aria-label="Close Context Menu"
            onClick={onClose}
            className="p-0.5 rounded bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Leuchtturm & Distance Measurement */}
      {menu.hitValid && (
        <div className="px-1.5 space-y-0.5 pb-1.5 border-b border-slate-400/15">
          <button
            type="button"
            onClick={() => {
              onMoveLighthouse(menu.u, menu.v);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-amber-500/20 text-left text-amber-200 font-medium cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            Set Lighthouse NPC Here
          </button>

          <button
            type="button"
            onClick={() => {
              onMeasureFromLighthouse(menu.lat, menu.lon, menu.alt);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-teal-500/20 text-left text-teal-200 cursor-pointer"
          >
            <Ruler className="w-3.5 h-3.5 shrink-0" />
            Measure from Lighthouse to Here
          </button>

          {snap.ruler.points.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onAddWaypoint(menu.lat, menu.lon, menu.alt);
                onClose();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-teal-500/20 text-left text-teal-200 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              Add Ruler Waypoint Here
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onStartRuler(menu.lat, menu.lon, menu.alt);
                onClose();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-teal-500/20 text-left text-teal-200 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              Start Multi-Point Distance Ruler
            </button>
          )}
        </div>
      )}

      {snap.ruler.points.length > 0 && (
        <div className="px-1.5 py-1 border-b border-slate-400/15 flex gap-1">
          <button
            type="button"
            onClick={() => {
              onUndoWaypoint();
              onClose();
            }}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            Undo Point
          </button>
          <button
            type="button"
            onClick={() => {
              onClearRuler();
              onClose();
            }}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Clear Ruler
          </button>
        </div>
      )}

      {/* Dropdown 1: Inspection Modes */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('modes')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Eye className="w-3.5 h-3.5 text-sky-300" />
            Inspection Mode
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-sky-300 normal-case">
            {snap.mode}
            {openSections.modes ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        </button>
        {openSections.modes && (
          <div className="grid grid-cols-2 gap-1 mt-1.5">
            {(
              [
                ['terrain', 'Terrain'],
                ['weather', 'Weather & Clouds'],
                ['lidarXray', 'LiDAR X-Ray'],
                ['bathymetry', 'Sea Depths'],
                ['reliefSlope', 'Slope Relief'],
                ['infrared', 'Infrared'],
                ['sight', 'Eye of Sight'],
                ['magneticOnly', 'Magnetic Only'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onSetMode(m);
                  onClose();
                }}
                className={`px-2 py-1 rounded text-[11px] text-left cursor-pointer ${
                  snap.mode === m
                    ? 'bg-sky-600/85 text-white font-semibold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dropdown 2: Live Flights, Weather & Disasters */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('liveOverlays')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-amber-200 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            Flights, Weather &amp; Quakes
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-amber-300">
            {countActive(LIVE_OVERLAY_LAYERS)}/{LIVE_OVERLAY_LAYERS.length}
            {openSections.liveOverlays ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        </button>
        {openSections.liveOverlays && (
          <div className="mt-1 space-y-1.5">
            {renderCheckboxGrid(LIVE_OVERLAY_LAYERS)}
            <button
              type="button"
              onClick={() => {
                onFocusRingOfFire();
                onClose();
              }}
              className="w-full py-1 px-2 rounded bg-orange-600/25 border border-orange-400/50 text-orange-100 hover:bg-orange-600/40 text-[11px] font-medium cursor-pointer"
            >
              Focus Pacific Ring of Fire (Quakes &amp; Volcanoes)
            </button>
          </div>
        )}
      </div>

      {/* Dropdown 3: Magnetism, Aurora & Sea Flow */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('magnetism')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-sky-300 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Magnet className="w-3.5 h-3.5" />
            Magnetism, Aurora &amp; Sea
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-sky-300">
            {countActive(MAGNETISM_CHECKBOX_LAYERS)}/{MAGNETISM_CHECKBOX_LAYERS.length}
            {openSections.magnetism ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        </button>

        {openSections.magnetism && (
          <div className="mt-1.5 space-y-1.5">
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onSetLayer('magDots', !snap.layers.magDots)}
                className={`px-1.5 py-1 rounded text-[11px] cursor-pointer ${
                  snap.layers.magDots
                    ? 'bg-sky-600/40 border border-sky-400 text-sky-100 font-semibold'
                    : 'bg-slate-800/60 border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {snap.layers.magDots ? '✓ ' : ''}Dots
              </button>
              <button
                type="button"
                onClick={() => onSetLayer('magLines', !snap.layers.magLines)}
                className={`px-1.5 py-1 rounded text-[11px] cursor-pointer ${
                  snap.layers.magLines
                    ? 'bg-sky-600/40 border border-sky-400 text-sky-100 font-semibold'
                    : 'bg-slate-800/60 border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {snap.layers.magLines ? '✓ ' : ''}Lines
              </button>
              <button
                type="button"
                onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                className={`px-1.5 py-1 rounded text-[11px] cursor-pointer ${
                  !snap.magnetismEnabled
                    ? 'bg-rose-600/70 border border-rose-400 text-white font-semibold'
                    : 'bg-slate-800/60 border border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {snap.magnetismEnabled ? 'Mag Off' : '✓ Off'}
              </button>
            </div>

            {renderCheckboxGrid(MAGNETISM_CHECKBOX_LAYERS)}

            {/* Dot Size & Line Thickness Sliders */}
            <div
              className="space-y-1.5 pt-1 border-t border-slate-400/10"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex justify-between text-[10.5px] text-slate-300">
                  <span>Dot Thickness / Size</span>
                  <span className="font-mono-tabular text-sky-300">{snap.magDotScale.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  aria-label="Magnetic Dot Size Slider"
                  min={0.3}
                  max={2.5}
                  step={0.05}
                  value={snap.magDotScale}
                  onChange={(e) => {
                    if (!snap.layers.magDots) onSetLayer('magDots', true);
                    onSetMagDotScale(Number(e.target.value));
                  }}
                  className="w-full h-1.5 accent-sky-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10.5px] text-slate-300">
                  <span>Line Thickness</span>
                  <span className="font-mono-tabular text-sky-300">{snap.magLineWidth.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  aria-label="Magnetic Line Thickness Slider"
                  min={0.4}
                  max={3.5}
                  step={0.1}
                  value={snap.magLineWidth}
                  onChange={(e) => {
                    if (!snap.layers.magLines) onSetLayer('magLines', true);
                    onSetMagLineWidth(Number(e.target.value));
                  }}
                  className="w-full h-1.5 accent-indigo-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dropdown 4: Surface, Wireframe, Exaggeration & History Map */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('surface')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-emerald-300 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Layers className="w-3.5 h-3.5" />
            Terrain, Wireframe &amp; Relief
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-emerald-300">
            {countActive(SURFACE_LAYERS)}/{SURFACE_LAYERS.length} · {snap.exaggeration}×
            {openSections.surface ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        </button>
        {openSections.surface && (
          <div className="space-y-1.5 mt-1">
            <div
              className="px-2 py-1.5 rounded bg-slate-800/60 border border-slate-700/50"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between text-[10.5px] text-slate-200 mb-0.5">
                <span>Vertical Exaggeration</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">{snap.exaggeration}×</span>
              </div>
              <input
                type="range"
                aria-label="Vertical Exaggeration Slider"
                min={10}
                max={500}
                step={1}
                value={snap.exaggeration}
                onChange={(e) => onSetExaggeration(Number(e.target.value))}
                className="w-full h-1.5 accent-amber-400 cursor-pointer"
              />
            </div>
            {renderCheckboxGrid(SURFACE_LAYERS)}
          </div>
        )}
      </div>

      {/* Dropdown 5: Celestial, Optics, Map Labels & Mesh */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('labelsAndOptics')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Labels, Optics &amp; 3D Mesh
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-slate-300">
            {countActive(LABELS_AND_OPTICS_LAYERS)}/{LABELS_AND_OPTICS_LAYERS.length}
            {openSections.labelsAndOptics ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        </button>
        {openSections.labelsAndOptics && renderCheckboxGrid(LABELS_AND_OPTICS_LAYERS)}
      </div>

      {/* Dropdown 6: Sun, Moon & Disk Nav */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <button
          type="button"
          onClick={() => toggleSection('celestialNav')}
          className="w-full flex items-center justify-between text-[10.5px] uppercase tracking-wider text-indigo-300 hover:text-white cursor-pointer py-0.5"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Moon className="w-3.5 h-3.5" />
            Sun, Moon &amp; Camera Nav
          </span>
          {openSections.celestialNav ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openSections.celestialNav && (
          <div className="space-y-1.5 mt-1.5">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  onStartCelestialMotion('sunDay');
                  onClose();
                }}
                className="px-2 py-1 rounded text-[11px] text-left bg-slate-800/70 text-amber-200 hover:bg-slate-700 cursor-pointer"
              >
                ☀ Sun Day (1h/s)
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartCelestialMotion('moonCycle');
                  onClose();
                }}
                className="px-2 py-1 rounded text-[11px] text-left bg-slate-800/70 text-indigo-200 hover:bg-slate-700 cursor-pointer"
              >
                ☾ Moon 29.5d (1d/s)
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartCelestialMotion('tropicsYear');
                  onClose();
                }}
                className="px-2 py-1 rounded text-[11px] text-left bg-slate-800/70 text-sky-200 hover:bg-slate-700 cursor-pointer"
              >
                ↻ Tropics (30d/s)
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartCelestialMotion('sarosMultiYear');
                  onClose();
                }}
                className="px-2 py-1 rounded text-[11px] text-left bg-slate-800/70 text-teal-200 hover:bg-slate-700 cursor-pointer"
              >
                ∞ Multi-Year (1y/s)
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onJumpYears(-1)}
                className="px-2 py-1 rounded text-[11px] bg-slate-800/75 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                −1 Year
              </button>
              <button
                type="button"
                onClick={() => onNow()}
                className="px-2 py-1 rounded text-[11px] bg-slate-800/75 text-amber-300 hover:bg-slate-700 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => onJumpYears(1)}
                className="px-2 py-1 rounded text-[11px] bg-slate-800/75 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                +1 Year
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onZoomStep(0.72)}
                className="px-1.5 py-1 rounded text-[11px] bg-slate-800/75 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Zoom +
              </button>
              <button
                type="button"
                onClick={() => onZoomStep(1.38)}
                className="px-1.5 py-1 rounded text-[11px] bg-slate-800/75 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Zoom −
              </button>
              <button
                type="button"
                onClick={() => onRotateStep(90)}
                className="px-1.5 py-1 rounded text-[11px] bg-slate-800/75 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Rot +90°
              </button>
              <button
                type="button"
                onClick={() => {
                  onCameraPresetView('top');
                  onClose();
                }}
                className="px-1.5 py-1 rounded text-[11px] bg-slate-800/75 text-amber-200 hover:bg-slate-700 cursor-pointer"
              >
                Top
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View & Menu Footer */}
      <div className="px-1.5 pt-1.5 grid grid-cols-6 gap-1">
        <button
          type="button"
          disabled={snap.globeMode}
          onClick={() => {
            onToggleFlip();
            onClose();
          }}
          className={`inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] ${
            snap.globeMode
              ? 'text-slate-600 cursor-not-allowed'
              : 'hover:bg-slate-800 text-slate-200 cursor-pointer'
          }`}
        >
          <RefreshCw className="w-3 h-3" />
          Flip
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleGlobe();
            onClose();
          }}
          className="inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] hover:bg-slate-800 text-slate-200 cursor-pointer"
        >
          <Globe2 className="w-3 h-3" />
          {snap.globeMode ? 'Disk' : 'Glober'}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleWeatherPanel();
            onClose();
          }}
          className={`inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] hover:bg-slate-800 cursor-pointer ${
            weatherPanelOpen ? 'text-cyan-200 font-semibold' : 'text-cyan-300'
          }`}
        >
          <Cloud className="w-3 h-3" />
          Wx
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleFlightHud();
            onClose();
          }}
          className={`inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] hover:bg-slate-800 cursor-pointer ${
            flightHudOpen ? 'text-sky-200 font-semibold' : 'text-sky-300'
          }`}
        >
          <Plane className="w-3 h-3" />
          Fly
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleSunBar();
            onClose();
          }}
          className={`inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] hover:bg-slate-800 cursor-pointer ${
            sunBarVisible ? 'text-amber-200' : 'text-sky-300 font-semibold'
          }`}
        >
          <Sun className="w-3 h-3" />
          Sun
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleDrawer();
            onClose();
          }}
          className="inline-flex items-center justify-center gap-0.5 px-1 py-1.5 rounded text-[10px] hover:bg-slate-800 text-amber-300 cursor-pointer"
        >
          <Magnet className="w-3 h-3" />
          {drawerOpen ? 'Hide' : 'Menu'}
        </button>
      </div>
    </div>
  );
};
