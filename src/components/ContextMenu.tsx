import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ChevronDown,
  ChevronRight,
  Cloud,
  Compass,
  Eye,
  Flame,
  Footprints,
  Globe2,
  Grid3x3,
  Layers,
  LayoutGrid,
  Magnet,
  MapPin,
  Moon,
  Mountain,
  Navigation,
  Orbit,
  Pause,
  Plane,
  Play,
  RefreshCw,
  Rewind,
  Ruler,
  ScrollText,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { WIREFRAME_COLOR_SWATCHES } from '../engine/astronomy';
import { HISTORICAL_MAPS } from '../engine/historicalMaps';
import {
  CernMagneticMode,
  ContextMenuState,
  EngineSnapshot,
  EyeAltitudePreset,
  FlipAxis,
  HistoricalMapId,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { CelestialMotionKind } from './SunTravelBar';

interface ContextMenuProps {
  menu: ContextMenuState;
  snap: EngineSnapshot;
  drawerOpen: boolean;
  mainBarVisible: boolean;
  sunBarVisible: boolean;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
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
  onSetWireframeColor: (hex: string) => void;
  onSetMagnetismEnabled: (enabled: boolean) => void;
  onSetMagneticPreset: (preset: MagneticPresetId) => void;
  onSetMagneticFlowMode: (mode: MagneticFlowMode) => void;
  onReversePolarity: () => void;
  onSetMagDotScale: (scale: number) => void;
  onSetMagLineWidth: (width: number) => void;
  onSetAuroraIntensity: (intensity: number) => void;
  onSetCernActive: (active: boolean) => void;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetHistoryMap: (id: HistoricalMapId) => void;
  onSetHistoryMapOpacity: (opacity: number) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onZoomStep: (factor: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onSelectEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onSetAgl: (agl: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onSetTimeWarpSpeed: (speedMag: number) => void;
  onJumpYears: (years: number) => void;
  onNow: () => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onToggleMainBar: () => void;
  onToggleDrawer: () => void;
  onToggleSunBar: () => void;
  onToggleFlightHud: () => void;
  onToggleCockpitView: () => void;
  onToggleYachtHud: () => void;
  onToggleBowView: () => void;
  onToggleWeatherPanel: () => void;
  onFocusRingOfFire: () => void;
}

type BoxSectionKey =
  | 'eyeCamera'
  | 'modes'
  | 'liveOverlays'
  | 'magnetism'
  | 'surface'
  | 'celestialLabels';

const INSPECTION_MODES: Array<{ id: TerrainMode; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'weather', label: 'Weather & Clouds' },
  { id: 'lidarXray', label: 'LiDAR X-Ray' },
  { id: 'bathymetry', label: 'Sea Depths' },
  { id: 'reliefSlope', label: 'Slope Relief' },
  { id: 'infrared', label: 'Infrared' },
  { id: 'sight', label: 'Eye of Sight' },
  { id: 'magneticOnly', label: 'Magnetic Only' },
];

const EYE_ALT_PRESETS: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'localDetail', label: 'HD Ground', title: 'Most Detailed Ground View (~28 m Terrain, Rivers & Offline)', agl: 28 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground Walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: 'Lighthouse View (1,000 m AGL)', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Airliner Cruise View (10 km AGL)', agl: 10000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS Orbital View (400 km AGL)', agl: 400000 },
];

const LIVE_OVERLAY_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['flightRoutes', 'Flight Routes & Planes'],
  ['yachtRoutes', 'World-Record Yachts'],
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

const MAG_PRESETS: Array<{ id: MagneticPresetId; label: string }> = [
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland Helix' },
  { id: 'doubleTorusCell', label: 'Ferrocell 8-Lobe' },
];

const SURFACE_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['water', 'Water Surface'],
  ['flatOceans', 'Flat Oceans'],
  ['seasonalSnow', 'Seasonal Snow'],
  ['graticule', 'Lat / Lon Grid'],
  ['dayNight', 'Day / Night Terminator'],
  ['altitudeSlice', 'Altitude Plane Slice'],
  ['faceted', 'Faceted Low-Poly Mesh'],
];

const LABELS_AND_OPTICS_LAYERS: Array<[keyof LayerToggles, string]> = [
  ['sunTrack', 'Sun Yearly Analemma'],
  ['coffeeCup', 'Coffee Cup Caustic'],
  ['secondSunCusp', '2nd Sun Caustic Cusp'],
  ['cityLabels', 'City Labels'],
  ['lidarLabels', 'LiDAR Arch Sites'],
  ['peakLabels', 'Mountain Peak Labels'],
  ['trenchLabels', 'Ocean Trench Labels'],
  ['geoLabels', 'Continent & Region Names'],
  ['legend', 'Dynamic Elevation Legend'],
];

function formatAglReadout(agl: number): string {
  if (agl >= 10000) return `${Math.round(agl / 1000).toLocaleString('en-US')} km`;
  if (agl >= 1000) {
    const km = agl / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(agl).toLocaleString('en-US')} m`;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  snap,
  drawerOpen,
  mainBarVisible,
  sunBarVisible,
  flightHudOpen,
  yachtHudOpen,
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
  onSetWireframeColor,
  onSetMagnetismEnabled,
  onSetMagneticPreset,
  onSetMagneticFlowMode,
  onReversePolarity,
  onSetMagDotScale,
  onSetMagLineWidth,
  onSetAuroraIntensity,
  onSetCernActive,
  onSetCernMode,
  onSetHistoryMap,
  onSetHistoryMapOpacity,
  onSetLayer,
  onZoomStep,
  onRotateStep,
  onCameraPresetView,
  onToggleEyeView,
  onSelectEyeAltitudePreset,
  onSetWasdTarget,
  onSetAgl,
  onSetFlipAxis,
  onStartCelestialMotion,
  onSetTimePlayback,
  onSetTimeWarpSpeed,
  onJumpYears,
  onNow,
  onToggleFlip,
  onToggleGlobe,
  onToggleMainBar,
  onToggleDrawer,
  onToggleSunBar,
  onToggleFlightHud,
  onToggleCockpitView,
  onToggleYachtHud,
  onToggleBowView,
  onToggleWeatherPanel,
  onFocusRingOfFire,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [openBoxes, setOpenBoxes] = useState<Record<BoxSectionKey, boolean>>({
    eyeCamera: false,
    modes: false,
    liveOverlays: false,
    magnetism: false,
    surface: false,
    celestialLabels: false,
  });
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);

  const toggleBox = (key: BoxSectionKey) => {
    setOpenBoxes((prev) => ({ ...prev, [key]: !prev[key] }));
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

  const menuW = typeof window !== 'undefined' ? Math.min(332, window.innerWidth - 20) : 332;
  const menuH = typeof window !== 'undefined' ? Math.min(640, window.innerHeight - 20) : 640;
  const left = typeof window !== 'undefined' ? Math.min(menu.x, window.innerWidth - menuW - 10) : menu.x;
  const top = typeof window !== 'undefined' ? Math.min(menu.y, Math.max(10, window.innerHeight - menuH - 10)) : menu.y;

  const activeModeLabel = INSPECTION_MODES.find((m) => m.id === snap.mode)?.label ?? snap.mode;
  const isPaused = snap.speedValue === '0';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;

  const renderBoxArrowBtn = (key: BoxSectionKey, label: string, badge?: string) => {
    const isOpen = openBoxes[key];
    return (
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => toggleBox(key)}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-600/60 hover:border-sky-400 text-[10.5px] text-slate-200 cursor-pointer shrink-0 transition-colors"
      >
        {badge && <span className="font-mono-tabular text-sky-300">{badge}</span>}
        <span className="text-slate-300">{label}</span>
        {isOpen ? (
          <ChevronDown className="w-3 h-3 text-sky-300" />
        ) : (
          <ChevronRight className="w-3 h-3 text-slate-300" />
        )}
      </button>
    );
  };

  const renderCheckboxGrid = (list: Array<[keyof LayerToggles, string]>, cols: 1 | 2 = 1) => (
    <div className={`grid ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-1`}>
      {list.map(([k, lbl]) => (
        <label
          key={k}
          className="flex items-center gap-2 px-2 py-1 rounded bg-slate-900/60 hover:bg-slate-800/90 border border-slate-700/40 cursor-pointer select-none min-w-0"
        >
          <input
            type="checkbox"
            checked={snap.layers[k]}
            onChange={(e) => onSetLayer(k, e.target.checked)}
            className="accent-sky-400 rounded cursor-pointer shrink-0"
          />
          <span
            className={`text-[10.5px] truncate ${
              snap.layers[k] ? 'text-slate-100 font-medium' : 'text-slate-300'
            }`}
          >
            {lbl}
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div
      ref={ref}
      style={{ left: Math.max(10, left), top: Math.max(10, top), width: menuW }}
      className="fixed z-40 max-h-[calc(100vh-20px)] overflow-y-auto drawer-scroll bg-[#0a1120]/90 backdrop-blur-md border border-slate-400/25 rounded-xl shadow-2xl text-xs text-slate-200 pointer-events-auto"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Sticky Header with Red X strictly in the Upper-Right Corner */}
      <div className="sticky top-0 z-10 bg-[#0a1120]/95 backdrop-blur-md border-b border-slate-400/20 px-3 py-2 pr-9">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-100 inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            Map Options
          </span>
          <span className="font-mono-tabular text-[10.5px] text-slate-400 truncate">
            {menu.hitValid
              ? `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}° · ${Math.round(menu.alt)}m`
              : 'Space View'}
          </span>
        </div>
        <button
          type="button"
          title="Close Menu"
          aria-label="Close Context Menu"
          onClick={onClose}
          className="absolute top-2 right-2 p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="p-2 space-y-2">
        {/* Point Actions Box (Right-click on Earth surface) */}
        {(menu.hitValid || snap.ruler.points.length > 0) && (
          <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-1.5 space-y-1">
            {menu.hitValid && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onMoveLighthouse(menu.u, menu.v);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-left text-amber-200 font-medium cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  Set Lighthouse NPC Here
                </button>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onMeasureFromLighthouse(menu.lat, menu.lon, menu.alt);
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[10.5px] cursor-pointer"
                  >
                    <Ruler className="w-3 h-3 shrink-0" />
                    From NPC
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (snap.ruler.points.length > 0) {
                        onAddWaypoint(menu.lat, menu.lon, menu.alt);
                      } else {
                        onStartRuler(menu.lat, menu.lon, menu.alt);
                      }
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/30 text-teal-200 text-[10.5px] cursor-pointer"
                  >
                    <Ruler className="w-3 h-3 shrink-0" />
                    {snap.ruler.points.length > 0 ? '+ Waypoint' : 'Start Ruler'}
                  </button>
                </div>
              </>
            )}
            {snap.ruler.points.length > 0 && (
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onUndoWaypoint();
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-slate-900/75 hover:bg-slate-700 border border-slate-600/50 text-slate-200 text-[10.5px] cursor-pointer"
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
                  className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-[10.5px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear Ruler
                </button>
              </div>
            )}
          </div>
        )}

        {/* Box 1: Eye View, Camera & Altitude Views */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onToggleEyeView}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  snap.eyeView
                    ? 'bg-emerald-600/90 text-white border-emerald-400'
                    : 'bg-slate-900/80 text-slate-200 border-slate-600/50 hover:border-emerald-400/60'
                }`}
              >
                <Eye className="w-3 h-3" />
                {snap.eyeView ? 'Eye View: On' : 'Eye View'}
              </button>
              <button
                type="button"
                onClick={onToggleGlobe}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-medium border cursor-pointer ${
                  snap.globeMode
                    ? 'bg-sky-600/85 text-white border-sky-400'
                    : 'bg-slate-900/80 text-slate-200 border-slate-600/50 hover:border-sky-400/60'
                }`}
              >
                <Globe2 className="w-3 h-3" />
                {snap.globeMode ? '3D Globe' : 'Disk'}
              </button>
            </div>
            {renderBoxArrowBtn('eyeCamera', 'Options')}
          </div>

          {/* Fast Eye Altitude & HD Ground Presets */}
          <div className="grid grid-cols-5 gap-1">
            {EYE_ALT_PRESETS.map((p) => {
              const active =
                p.id === 'localDetail'
                  ? snap.localGround.active
                  : !snap.localGround.active &&
                    snap.eyeView &&
                    Math.abs(snap.agl - p.agl) < (p.agl >= 10000 ? 1500 : 120);
              return (
                <button
                  key={p.id}
                  type="button"
                  title={p.title}
                  onClick={() => onSelectEyeAltitudePreset(p.id)}
                  className={`inline-flex items-center justify-center gap-0.5 px-1 py-1 rounded text-[9.5px] font-medium border cursor-pointer ${
                    active
                      ? p.id === 'localDetail'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-semibold'
                        : 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                      : 'bg-slate-900/70 text-slate-200 border-slate-700/60 hover:border-amber-400/60'
                  }`}
                >
                  {p.id === 'localDetail' && <Mountain className="w-2.5 h-2.5 shrink-0" />}
                  {p.id === 'ground' && <Footprints className="w-2.5 h-2.5 shrink-0" />}
                  {p.id === 'lighthouse' && <Navigation className="w-2.5 h-2.5 shrink-0" />}
                  {p.id === 'airliner' && <Plane className="w-2.5 h-2.5 shrink-0" />}
                  {p.id === 'iss' && <Orbit className="w-2.5 h-2.5 shrink-0" />}
                  <span className="truncate">{p.label}</span>
                </button>
              );
            })}
          </div>

          {openBoxes.eyeCamera && (
            <div
              className="pt-1.5 border-t border-slate-700/60 space-y-1.5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {/* WASD Target */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10.5px] text-slate-300">WASD Target</span>
                <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => onSetWasdTarget('lighthouse')}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                      snap.wasdTarget === 'lighthouse'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Lighthouse NPC
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetWasdTarget('map')}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                      snap.wasdTarget === 'map'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Map Pan
                  </button>
                </div>
              </div>

              {/* Lighthouse Eye Height Slider */}
              <div className="px-2 py-1 rounded bg-slate-900/65 border border-slate-700/50">
                <div className="flex justify-between text-[10.5px] text-slate-300">
                  <span>Lighthouse Eye Height</span>
                  <span className="font-mono-tabular text-amber-300">{formatAglReadout(snap.agl)}</span>
                </div>
                <input
                  type="range"
                  aria-label="Context menu Lighthouse eye height slider"
                  min={0}
                  max={15000}
                  step={50}
                  value={Math.min(15000, snap.agl)}
                  onChange={(e) => onSetAgl(Number(e.target.value))}
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Camera Angles, Zoom & Flip Axis */}
              <div className="grid grid-cols-6 gap-1">
                {(['top', 'tilt', 'edge'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      onCameraPresetView(v);
                      onClose();
                    }}
                    className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-amber-400 capitalize cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onZoomStep(0.72)}
                  className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
                >
                  Zoom+
                </button>
                <button
                  type="button"
                  onClick={() => onZoomStep(1.38)}
                  className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
                >
                  Zoom−
                </button>
                <button
                  type="button"
                  onClick={() => onRotateStep(90)}
                  className="py-1 rounded text-[10px] bg-slate-900/80 text-slate-200 border border-slate-700/60 hover:border-sky-400 cursor-pointer"
                >
                  +90°
                </button>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  disabled={snap.globeMode}
                  onClick={onToggleFlip}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10.5px] border ${
                    snap.globeMode
                      ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                      : snap.flipped
                        ? 'bg-purple-600/85 text-white border-purple-400 font-semibold cursor-pointer'
                        : 'bg-slate-900/80 text-slate-200 border-slate-700/60 hover:border-purple-400 cursor-pointer'
                  }`}
                >
                  <RefreshCw className="w-3 h-3" />
                  {snap.flipped ? 'Flipped Bottom' : 'Flip Disk'}
                </button>
                <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
                  {(['x', 'z'] as const).map((ax) => (
                    <button
                      key={ax}
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onSetFlipAxis(ax)}
                      className={`px-2 py-0.5 rounded text-[10px] uppercase cursor-pointer ${
                        snap.flipAxis === ax
                          ? 'bg-purple-600 text-white font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Axis {ax}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Box 2: Inspection Modes */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
              <Eye className="w-3.5 h-3.5 text-sky-300" />
              Inspection Mode
            </span>
            {renderBoxArrowBtn('modes', 'Options', activeModeLabel)}
          </div>
          {openBoxes.modes && (
            <div className="pt-1.5 border-t border-slate-700/60 grid grid-cols-2 gap-1">
              {INSPECTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSetMode(m.id);
                    onClose();
                  }}
                  className={`px-2 py-1 rounded text-[10.5px] text-left border cursor-pointer ${
                    snap.mode === m.id
                      ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                      : 'bg-slate-900/70 text-slate-300 border-slate-700/50 hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Box 3: Flights, Yachts, Weather & Quakes */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Flights, Yachts &amp; Wx
            </span>
            {renderBoxArrowBtn(
              'liveOverlays',
              'Options',
              `${LIVE_OVERLAY_LAYERS.filter(([k]) => snap.layers[k]).length}/${LIVE_OVERLAY_LAYERS.length}`
            )}
          </div>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={onToggleFlightHud}
              className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                flightHudOpen || snap.layers.flightRoutes
                  ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                  : 'bg-slate-900/75 text-sky-200 border-slate-700/60 hover:border-sky-400'
              }`}
            >
              <Plane className="w-3 h-3" />
              Flights
            </button>
            <button
              type="button"
              onClick={onToggleYachtHud}
              className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                yachtHudOpen || snap.layers.yachtRoutes
                  ? 'bg-teal-600/85 text-white border-teal-400 font-semibold'
                  : 'bg-slate-900/75 text-teal-200 border-slate-700/60 hover:border-teal-400'
              }`}
            >
              <Anchor className="w-3 h-3" />
              Yachts
            </button>
            <button
              type="button"
              onClick={onToggleWeatherPanel}
              className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                weatherPanelOpen || snap.layers.weatherClouds
                  ? 'bg-cyan-600/85 text-white border-cyan-400 font-semibold'
                  : 'bg-slate-900/75 text-cyan-200 border-slate-700/60 hover:border-cyan-400'
              }`}
            >
              <Cloud className="w-3 h-3" />
              Wx
            </button>
            <button
              type="button"
              onClick={() => onSetLayer('disasters', !snap.layers.disasters)}
              className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                snap.layers.disasters
                  ? 'bg-orange-600/85 text-white border-orange-400 font-semibold'
                  : 'bg-slate-900/75 text-orange-200 border-slate-700/60 hover:border-orange-400'
              }`}
            >
              <Flame className="w-3 h-3" />
              Quakes
            </button>
          </div>
          {openBoxes.liveOverlays && (
            <div className="pt-1.5 border-t border-slate-700/60 space-y-1.5">
              {renderCheckboxGrid(LIVE_OVERLAY_LAYERS)}
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleCockpitView();
                    onClose();
                  }}
                  className={`py-1 px-2 rounded text-[10.5px] font-medium border cursor-pointer ${
                    snap.flight.cockpitView
                      ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                      : 'bg-slate-900/75 text-sky-200 border-sky-500/40 hover:border-sky-400'
                  }`}
                >
                  {snap.flight.cockpitView ? '✓ Cockpit View' : '✈ Cockpit View'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBowView();
                    onClose();
                  }}
                  className={`py-1 px-2 rounded text-[10.5px] font-medium border cursor-pointer ${
                    snap.yacht.bowView
                      ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                      : 'bg-slate-900/75 text-teal-200 border-teal-500/40 hover:border-teal-400'
                  }`}
                >
                  {snap.yacht.bowView ? '✓ Bow Boat Ride' : '⛵ Bow Boat Ride'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onFocusRingOfFire();
                  onClose();
                }}
                className="w-full py-1 px-2 rounded bg-orange-600/25 border border-orange-400/50 text-orange-100 hover:bg-orange-600/40 text-[10.5px] font-medium cursor-pointer"
              >
                Focus Pacific Ring of Fire (Quakes &amp; Volcanoes)
              </button>
            </div>
          )}
        </div>

        {/* Box 4: Magnetism, Aurora & CERN LHC */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  snap.magnetismEnabled
                    ? 'bg-sky-600/85 text-white border-sky-400'
                    : 'bg-slate-900/80 text-rose-200 border-rose-500/50'
                }`}
              >
                <Magnet className="w-3 h-3" />
                {snap.magnetismEnabled ? 'Mag: On' : 'Mag: Off'}
              </button>
              <button
                type="button"
                onClick={() => onSetLayer('aurora', !snap.layers.aurora)}
                className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                  snap.layers.aurora
                    ? 'bg-teal-600/75 text-white border-teal-400'
                    : 'bg-slate-900/75 text-slate-400 border-slate-700/60'
                }`}
              >
                Aurora
              </button>
            </div>
            {renderBoxArrowBtn(
              'magnetism',
              'Options',
              `${MAGNETISM_CHECKBOX_LAYERS.filter(([k]) => snap.layers[k]).length}/${MAGNETISM_CHECKBOX_LAYERS.length}`
            )}
          </div>

          {openBoxes.magnetism && (
            <div
              className="pt-1.5 border-t border-slate-700/60 space-y-1.5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {/* 6 Magnetic Presets */}
              <div className="grid grid-cols-3 gap-1">
                {MAG_PRESETS.map((mp) => (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() => {
                      if (!snap.magnetismEnabled) onSetMagnetismEnabled(true);
                      onSetMagneticPreset(mp.id);
                    }}
                    className={`px-1.5 py-1 rounded text-[10px] border truncate cursor-pointer ${
                      snap.magneticPreset === mp.id
                        ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                        : 'bg-slate-900/70 text-slate-300 border-slate-700/50 hover:border-sky-400/60'
                    }`}
                  >
                    {mp.label}
                  </button>
                ))}
              </div>

              {/* DC/AC Flow & Reverse Polarity */}
              <div className="grid grid-cols-2 gap-1">
                <div className="inline-flex rounded bg-slate-900/90 border border-slate-700/60 p-0.5 gap-0.5">
                  {(['dc', 'ac'] as const).map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => onSetMagneticFlowMode(fm)}
                      className={`flex-1 py-0.5 rounded text-[10px] uppercase cursor-pointer ${
                        snap.magneticFlowMode === fm
                          ? 'bg-indigo-500 text-white font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {fm} Flow
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onReversePolarity}
                  className="py-1 px-2 rounded text-[10px] font-medium bg-slate-900/80 border border-slate-700/60 hover:border-rose-400 text-slate-200 cursor-pointer"
                >
                  ⇅ Polarity ({snap.polarityDir > 0 ? 'N→S' : 'S→N'})
                </button>
              </div>

              {renderCheckboxGrid(MAGNETISM_CHECKBOX_LAYERS, 2)}

              {/* Dot Size, Line Width & Aurora Intensity Sliders */}
              <div className="space-y-1.5 px-2 py-1.5 rounded bg-slate-900/65 border border-slate-700/50">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-300">
                    <span>Dot Size</span>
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
                  <div className="flex justify-between text-[10px] text-slate-300">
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
                <div>
                  <div className="flex justify-between text-[10px] text-slate-300">
                    <span>Aurora Intensity</span>
                    <span className="font-mono-tabular text-teal-300">{snap.auroraIntensity.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Context menu aurora intensity slider"
                    min={0.1}
                    max={2.5}
                    step={0.1}
                    value={snap.auroraIntensity}
                    onChange={(e) => {
                      if (!snap.layers.aurora) onSetLayer('aurora', true);
                      onSetAuroraIntensity(Number(e.target.value));
                    }}
                    className="w-full h-1.5 accent-teal-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* CERN LHC Sub-Box */}
              <div className="rounded bg-slate-900/75 border border-slate-700/55 p-1.5 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10.5px] font-semibold text-fuchsia-200">CERN LHC Ring</span>
                  <button
                    type="button"
                    onClick={() => onSetCernActive(!snap.cernActive)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      snap.cernActive
                        ? 'bg-fuchsia-600/85 text-white border-fuchsia-400'
                        : 'bg-slate-800 text-slate-300 border-slate-600/60'
                    }`}
                  >
                    {snap.cernActive ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['oneRing', '1 Ring'],
                      ['twoNested', '2 Nested'],
                      ['fourPole', '4×90°'],
                    ] as const
                  ).map(([cm, lbl]) => (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => {
                        if (!snap.cernActive) onSetCernActive(true);
                        onSetCernMode(cm);
                      }}
                      className={`py-0.5 rounded text-[10px] border cursor-pointer ${
                        snap.cernActive && snap.cernMode === cm
                          ? 'bg-fuchsia-600/80 text-white border-fuchsia-400 font-semibold'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:border-fuchsia-400/60'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Box 5: Wireframe Mesh, Terrain Relief & Historical Maps */}
        <div
          className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-1.5">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none min-w-0">
              <input
                type="checkbox"
                checked={snap.layers.wireframe}
                onChange={(e) => onSetLayer('wireframe', e.target.checked)}
                className="accent-sky-400 rounded cursor-pointer shrink-0"
              />
              <Grid3x3 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="text-[11px] font-semibold text-emerald-200 truncate">
                Wireframe Mesh
              </span>
            </label>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title="Choose wireframe color"
                aria-label="Toggle wireframe color palette"
                aria-expanded={wirePaletteOpen}
                onClick={() => setWirePaletteOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-600/60 hover:border-sky-400 cursor-pointer"
              >
                <span
                  className="w-3 h-3 rounded-sm border border-slate-400/70 inline-block"
                  style={{ backgroundColor: snap.wireframeColor }}
                />
                {wirePaletteOpen ? (
                  <ChevronDown className="w-3 h-3 text-slate-300" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-slate-300" />
                )}
              </button>
              {renderBoxArrowBtn('surface', 'Options', `${snap.exaggeration}×`)}
            </div>
          </div>

          {wirePaletteOpen && (
            <div className="grid grid-cols-5 gap-1 p-1.5 rounded bg-slate-900/75 border border-slate-700/55">
              {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                const selected = snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    aria-label={`Wireframe color ${sw.label}`}
                    onClick={() => {
                      if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                      onSetWireframeColor(sw.hex);
                    }}
                    style={{ backgroundColor: sw.hex }}
                    className={`h-5 rounded border transition-transform cursor-pointer ${
                      selected
                        ? 'border-sky-300 ring-1 ring-sky-300 scale-105'
                        : 'border-slate-700 opacity-85 hover:opacity-100'
                    }`}
                  />
                );
              })}
              <input
                type="color"
                aria-label="Context menu wireframe color picker"
                title="Custom color"
                value={snap.wireframeColor}
                onChange={(e) => {
                  if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                  onSetWireframeColor(e.target.value);
                }}
                className="w-full h-5 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
              />
            </div>
          )}

          <div className="px-2 py-1 rounded bg-slate-900/65 border border-slate-700/50">
            <div className="flex justify-between text-[10.5px] text-slate-300">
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

          {openBoxes.surface && (
            <div className="pt-1.5 border-t border-slate-700/60 space-y-1.5">
              {renderCheckboxGrid(SURFACE_LAYERS, 2)}

              {/* Historical Map Overlay Sub-Box */}
              <div className="rounded bg-slate-900/75 border border-slate-700/55 p-1.5 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-200">
                    <ScrollText className="w-3 h-3" />
                    Historical Map
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetLayer('historyMap', !snap.layers.historyMap)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      snap.layers.historyMap
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-600/60'
                    }`}
                  >
                    {snap.layers.historyMap ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {HISTORICAL_MAPS.map((hm) => (
                    <button
                      key={hm.id}
                      type="button"
                      onClick={() => {
                        if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                        onSetHistoryMap(hm.id);
                      }}
                      className={`px-1 py-0.5 rounded text-[10px] border truncate cursor-pointer ${
                        snap.historyMapId === hm.id && snap.layers.historyMap
                          ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700/50'
                      }`}
                    >
                      {hm.year}
                    </button>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-300">
                    <span>Map Opacity</span>
                    <span className="font-mono-tabular text-amber-300">
                      {Math.round(snap.historyMapOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Historical map opacity slider"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={snap.historyMapOpacity}
                    onChange={(e) => {
                      if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                      onSetHistoryMapOpacity(Number(e.target.value));
                    }}
                    className="w-full h-1.5 accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Box 6: Sun, Moon, Optics & Map Labels */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => onSetLayer('sunMoon', !snap.layers.sunMoon)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-semibold border cursor-pointer ${
                  snap.layers.sunMoon
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
                    : 'bg-slate-900/80 text-slate-400 border-slate-600/60'
                }`}
              >
                <Sun className="w-3 h-3 text-amber-300" />
                <Moon className="w-3 h-3 text-indigo-300" />
                {snap.layers.sunMoon ? 'On' : 'Off'}
              </button>
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-slate-900/90 border border-slate-700/60">
                <button
                  type="button"
                  title="Play backwards"
                  onClick={() => onSetTimePlayback('reverse')}
                  className={`p-1 rounded cursor-pointer ${
                    isPlayingReverse ? 'bg-indigo-500 text-white' : 'text-indigo-200 hover:bg-slate-800'
                  }`}
                >
                  <Rewind className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pause"
                  onClick={() => onSetTimePlayback('pause')}
                  className={`p-1 rounded cursor-pointer ${
                    isPaused ? 'bg-rose-600 text-white' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Pause className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Play forward"
                  onClick={() => onSetTimePlayback('play')}
                  className={`p-1 rounded cursor-pointer ${
                    isPlayingForward ? 'bg-emerald-500 text-slate-950' : 'text-emerald-200 hover:bg-slate-800'
                  }`}
                >
                  <Play className="w-3 h-3" />
                </button>
              </div>
            </div>
            {renderBoxArrowBtn(
              'celestialLabels',
              'Options',
              `${LABELS_AND_OPTICS_LAYERS.filter(([k]) => snap.layers[k]).length}/${LABELS_AND_OPTICS_LAYERS.length}`
            )}
          </div>

          {openBoxes.celestialLabels && (
            <div className="pt-1.5 border-t border-slate-700/60 space-y-1.5">
              {/* Time Warp Speed Presets */}
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    [3600, '1h/s'],
                    [86400, '1d/s'],
                    [2592000, '30d/s'],
                    [31536000, '1y/s'],
                    [31557600000, '1000y/s'],
                  ] as const
                ).map(([mag, lbl]) => (
                  <button
                    key={mag}
                    type="button"
                    onClick={() => onSetTimeWarpSpeed(mag)}
                    className={`py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                      !isPaused && Math.abs(snap.timeSpeed) === mag
                        ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                        : 'bg-slate-900/75 text-slate-300 border-slate-700/55 hover:border-sky-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {/* Celestial Motions & Year Jump */}
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onStartCelestialMotion('sunDay');
                    onClose();
                  }}
                  className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-amber-200 hover:border-amber-400 cursor-pointer"
                >
                  ☀ Sun Day (1h/s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStartCelestialMotion('moonCycle');
                    onClose();
                  }}
                  className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-indigo-200 hover:border-indigo-400 cursor-pointer"
                >
                  ☾ Moon 29.5d (1d/s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStartCelestialMotion('tropicsYear');
                    onClose();
                  }}
                  className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-sky-200 hover:border-sky-400 cursor-pointer"
                >
                  ↻ Tropics (30d/s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStartCelestialMotion('sarosMultiYear');
                    onClose();
                  }}
                  className="px-2 py-1 rounded text-[10.5px] text-left bg-slate-900/75 border border-slate-700/50 text-teal-200 hover:border-teal-400 cursor-pointer"
                >
                  ∞ Multi-Year (1y/s)
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => onJumpYears(-1)}
                  className="py-0.5 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-slate-200 hover:border-slate-400 cursor-pointer"
                >
                  −1 Year
                </button>
                <button
                  type="button"
                  onClick={() => onNow()}
                  className="py-0.5 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-amber-300 hover:border-amber-400 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => onJumpYears(1)}
                  className="py-0.5 rounded text-[10.5px] bg-slate-900/75 border border-slate-700/50 text-slate-200 hover:border-slate-400 cursor-pointer"
                >
                  +1 Year
                </button>
              </div>

              {/* Optics & Map Labels */}
              <div className="pt-1 border-t border-slate-700/40">
                <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  Optics &amp; Map Labels
                </div>
                {renderCheckboxGrid(LABELS_AND_OPTICS_LAYERS, 2)}
              </div>
            </div>
          )}
        </div>

        {/* Box 7: HUD Panels & Windows */}
        <div className="rounded-lg bg-slate-800/55 border border-slate-700/60 p-2 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-300">
            <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
            HUD Panels &amp; Windows
          </div>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => {
                onToggleMainBar();
                onClose();
              }}
              className={`py-1 rounded text-[10px] border cursor-pointer ${
                mainBarVisible
                  ? 'bg-sky-600/80 text-white border-sky-400 font-semibold'
                  : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
              }`}
            >
              Top Bar
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleSunBar();
                onClose();
              }}
              className={`py-1 rounded text-[10px] border cursor-pointer ${
                sunBarVisible
                  ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                  : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
              }`}
            >
              Sun Travel
            </button>
            <button
              type="button"
              onClick={() => {
                onSetLayer('navRig', !snap.layers.navRig);
                onClose();
              }}
              className={`py-1 rounded text-[10px] border cursor-pointer ${
                snap.layers.navRig
                  ? 'bg-indigo-600/80 text-white border-indigo-400 font-semibold'
                  : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
              }`}
            >
              Nav Rig
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleDrawer();
                onClose();
              }}
              className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] border cursor-pointer ${
                drawerOpen
                  ? 'bg-emerald-600/80 text-white border-emerald-400 font-semibold'
                  : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
              }`}
            >
              <Layers className="w-2.5 h-2.5" />
              {drawerOpen ? 'Controls' : 'Controls'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
