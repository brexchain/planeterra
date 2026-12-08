import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cable,
  Calendar,
  ChevronDown,
  Cloud,
  Compass,
  EyeOff,
  FastForward,
  Flame,
  Footprints,
  Gamepad2,
  Gauge,
  Globe2,
  Grid3x3,
  Info,
  Layers,
  Magnet,
  MapPin,
  Minus,
  Moon,
  Mountain,
  Orbit,
  Pause,
  Plane,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  RotateCcw,
  RotateCw,
  Ruler,
  ScrollText,
  Sparkles,
  Square,
  Sun,
  Video,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  WIREFRAME_COLOR_SWATCHES,
  formatSimUtc,
  formatTimeSpeedLabel,
  ratioFromWarpSpeed,
  warpSpeedFromRatio,
} from '../engine/astronomy';
import { HISTORICAL_MAPS } from '../engine/historicalMaps';
import {
  CernMagneticMode,
  EngineSnapshot,
  EyeAltitudePreset,
  FlipAxis,
  HistoricalMapId,
  LayerToggles,
  MagneticFlowMode,
  MagneticPresetId,
  RideSpeedMode,
  TerrainMode,
  WasdTarget,
} from '../types/earth';
import { LighthouseIcon } from './LighthouseIcon';
import { CelestialMotionKind } from './SunTravelBar';

export type BottomNavTab = 'views' | 'inspect' | 'layers' | 'sky' | 'move';

interface IosBottomDockProps {
  visible: boolean;
  activeTab: BottomNavTab | null;
  drawerOpen: boolean;
  snap: EngineSnapshot;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
  weatherPanelOpen: boolean;
  issHudOpen: boolean;
  onSelectTab: (tab: BottomNavTab | null) => void;
  onToggleDrawer: () => void;
  onHideNavbar: () => void;
  onShowNavbar: () => void;
  onToggleMode: (mode: TerrainMode) => void;
  onToggleEyeView: () => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onToggleGlobe: () => void;
  onToggleFlip: () => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onSetWasdTarget: (target: WasdTarget) => void;
  onSetAgl: (agl: number) => void;
  onSetExaggeration: (v: number) => void;
  onSetBandStep: (v: number) => void;
  onSetMeshDetail: (d: number) => void;
  onSetWireframeColor: (hex: string) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onSetSubseaCableOptions: (opts: { seabedMode?: boolean; showPulses?: boolean }) => void;
  onInspectBottomCables: () => void;
  onToggleRuler: () => void;
  onFocusRingOfFire: () => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
  onToggleWeatherPanel: () => void;
  onToggleIssHud: () => void;
  onToggleCockpitView: () => void;
  onToggleBowView: () => void;
  onToggleIssCupola: () => void;
  onSetMagnetismEnabled: (en: boolean) => void;
  onSetMagneticPreset: (p: MagneticPresetId) => void;
  onSetMagneticFlowMode: (fm: MagneticFlowMode) => void;
  onReversePolarity: () => void;
  onSetMagDotScale: (s: number) => void;
  onSetMagLineWidth: (w: number) => void;
  onSetAuroraIntensity: (v: number) => void;
  onSetCernActive: (active: boolean) => void;
  onSetCernMode: (mode: CernMagneticMode) => void;
  onSetHistoryMap: (id: HistoricalMapId) => void;
  onSetHistoryMapOpacity: (opacity: number) => void;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onToggleSunMoon: (enabled: boolean) => void;
  onToggleSecondSun: (enabled: boolean) => void;
  onSetTimeWarpSpeed: (speedMag: number, dir?: 1 | -1) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
  onNudgeWasd: (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', fast?: boolean) => void;
  onVirtualKey: (code: string, down: boolean) => void;
  onSetZoomDistance: (dist: number) => void;
  onZoomStep: (factor: number) => void;
  onSetDiskRotationDeg: (deg: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onSetDiskFlipDeg: (deg: number) => void;
  onFlipStep: (deltaDeg: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onOpenImpressum: () => void;
  onZenMode: () => void;
}

const INSPECT_MODES: Array<{ id: TerrainMode; label: string; title: string }> = [
  { id: 'terrain', label: 'Terrain', title: 'Topographic elevation & ocean depth shader' },
  { id: 'seasons', label: 'Seasons', title: 'Animated winter snowpack & summer melt cycle' },
  { id: 'weather', label: 'Weather', title: 'Live global clouds, wind vectors & precipitation' },
  { id: 'lidarXray', label: 'LiDAR', title: 'NASA canopy-stripped bare-earth archaeological X-Ray' },
  { id: 'bathymetry', label: 'Sea Depths', title: 'Submerged seafloor bathymetry & ocean ridges' },
  { id: 'reliefSlope', label: 'Slope', title: 'Tectonic scarp gradient & relief contrast' },
  { id: 'infrared', label: 'Infrared', title: 'Altitude bands relative to Lighthouse elevation' },
  { id: 'sight', label: 'Sight', title: '360° line-of-sight horizon visibility from Lighthouse' },
  { id: 'magneticOnly', label: 'Mag Only', title: 'Hide Earth surface and isolate magnetic flux' },
];

const TRAVEL_ALTITUDES: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  { id: 'localDetail', label: 'HD 28m', title: 'Most detailed 28 m local ground explorer (offline ready)', agl: 28 },
  { id: 'ground', label: 'Walk 0m', title: 'Ground surface walk (0 m AGL)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: '1 km Lighthouse lookout height', agl: 1000 },
  { id: 'airliner', label: '10 km', title: 'Commercial airliner altitude (10 km)', agl: 10000 },
  { id: 'iss', label: 'ISS 400k', title: 'ISS orbital height (400 km)', agl: 400000 },
];

const MAG_PRESETS: Array<{ id: MagneticPresetId; label: string }> = [
  { id: 'twoRing', label: '2 Rings' },
  { id: 'equatorRing', label: '1 Equator' },
  { id: 'fourPoleDielectric', label: '4×90° Funnel' },
  { id: 'planeOfInertia', label: 'Big Apple' },
  { id: 'birkelandHelix', label: 'Birkeland' },
  { id: 'doubleTorusCell', label: 'Ferrocell' },
];

const SURFACE_SWITCHES: Array<[keyof LayerToggles, string]> = [
  ['water', 'Water'],
  ['flatOceans', 'Flat Seas'],
  ['seasonalSnow', 'Snow'],
  ['graticule', 'Grid'],
  ['dayNight', 'Day/Night'],
  ['altitudeSlice', 'Alt Slice'],
  ['faceted', 'Faceted'],
];

const LABEL_OPTIC_SWITCHES: Array<[keyof LayerToggles, string]> = [
  ['cityLabels', 'Cities'],
  ['peakLabels', 'Peaks'],
  ['lidarLabels', 'LiDAR Sites'],
  ['trenchLabels', 'Trenches'],
  ['geoLabels', 'Regions'],
  ['sunTrack', 'Sun Track'],
  ['coffeeCup', 'Coffee Cup'],
  ['legend', 'Legend'],
];

const TAB_TITLES: Record<BottomNavTab, string> = {
  views: 'Views, Lighthouse & Projection',
  inspect: 'Inspect Surface, Relief & Wireframe',
  layers: 'Craft, Subsea Cables, Magnetism & Maps',
  sky: 'Sky, Seasons & Time Warp',
  move: 'Touch Navigator, Zoom, Rotate & Flip',
};

const MIN_DIST = 15;
const MAX_DIST = 4500;
const LOG_SPAN = Math.log(MAX_DIST / MIN_DIST);

function formatAglShort(agl: number): string {
  if (agl >= 10000) return `${Math.round(agl / 1000).toLocaleString('en-US')} km`;
  if (agl >= 1000) {
    const km = agl / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(agl).toLocaleString('en-US')} m`;
}

export const IosBottomDock: React.FC<IosBottomDockProps> = ({
  visible,
  activeTab,
  drawerOpen,
  snap,
  flightHudOpen,
  yachtHudOpen,
  weatherPanelOpen,
  issHudOpen,
  onSelectTab,
  onToggleDrawer,
  onHideNavbar,
  onShowNavbar,
  onToggleMode,
  onToggleEyeView,
  onToggleEyeAltitudePreset,
  onToggleGlobe,
  onToggleFlip,
  onCameraPresetView,
  onGlobeBodyView,
  onSetWasdTarget,
  onSetAgl,
  onSetExaggeration,
  onSetBandStep,
  onSetMeshDetail,
  onSetWireframeColor,
  onSetLayer,
  onSetSubseaCableOptions,
  onInspectBottomCables,
  onToggleRuler,
  onFocusRingOfFire,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onToggleIssHud,
  onToggleCockpitView,
  onToggleBowView,
  onToggleIssCupola,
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
  onStartRide,
  onStopRide,
  onToggleSunMoon,
  onToggleSecondSun,
  onSetTimeWarpSpeed,
  onSetTimePlayback,
  onJumpHours,
  onJumpYears,
  onSetYearDate,
  onStartCelestialMotion,
  onNow,
  onDayOfYear,
  onSeason,
  onNudgeWasd,
  onVirtualKey,
  onSetZoomDistance,
  onZoomStep,
  onSetDiskRotationDeg,
  onRotateStep,
  onSetDiskFlipDeg,
  onFlipStep,
  onSetFlipAxis,
  onOpenImpressum,
  onZenMode,
}) => {
  const [wirePaletteOpen, setWirePaletteOpen] = useState(false);
  const [layersSubGroup, setLayersSubGroup] = useState<'craft' | 'magnetism' | 'maps'>('craft');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fastShift, setFastShift] = useState(false);
  const keyDownTsRef = useRef<number>(0);

  useEffect(() => {
    if (!visible || activeTab !== 'move') {
      if (activeKey) {
        onVirtualKey(activeKey, false);
        setActiveKey(null);
      }
      if (fastShift) {
        onVirtualKey('ShiftLeft', false);
        setFastShift(false);
      }
    }
  }, [visible, activeTab, activeKey, fastShift, onVirtualKey]);

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!visible) {
    return (
      <div
        className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            onShowNavbar();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full bg-[#0a101d]/88 border border-sky-400/40 text-xs font-semibold text-slate-100 shadow-2xl backdrop-blur-xl hover:border-sky-300 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-sky-300" />
          <span>Controls</span>
        </button>
      </div>
    );
  }

  const holdKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD') => {
    keyDownTsRef.current = performance.now();
    setActiveKey(code);
    if (fastShift) onVirtualKey('ShiftLeft', true);
    onVirtualKey(code, true);
  };

  const releaseKey = (code: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD', allowNudge = false) => {
    const heldMs = performance.now() - keyDownTsRef.current;
    if (activeKey === code) {
      setActiveKey(null);
      onVirtualKey(code, false);
      if (allowNudge && heldMs < 190) {
        onNudgeWasd(code, fastShift);
      }
    } else {
      onVirtualKey(code, false);
    }
  };

  const utcFmt = formatSimUtc(snap.simTimeMs);
  const curYear = utcFmt.year;
  const clampedYear = Math.max(1950, Math.min(2050, curYear));
  const isPaused = snap.speedValue === '0';
  const isAnalemma = snap.speedValue === 'ana';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;
  const warpSliderVal = Math.round(ratioFromWarpSpeed(snap.timeSpeedMag) * 1000);
  const speedBadge = formatTimeSpeedLabel(snap.timeSpeed, snap.timeDir, isAnalemma);

  const clampedDist = Math.max(MIN_DIST, Math.min(MAX_DIST, snap.camDist || MIN_DIST));
  const sliderVal = Math.round((Math.log(clampedDist / MIN_DIST) / LOG_SPAN) * 1000);
  const zoomInSliderVal = 1000 - sliderVal;
  const normFlipDeg = ((snap.flipDeg % 360) + 360) % 360;
  const isFlipped = normFlipDeg > 90 && normFlipDeg < 270;

  const handleZoomSlider = (val: number) => {
    const t = (1000 - val) / 1000;
    onSetZoomDistance(MIN_DIST * Math.exp(t * LOG_SPAN));
  };

  const activeLayersCount =
    Number(flightHudOpen || snap.layers.flightRoutes) +
    Number(yachtHudOpen || snap.layers.yachtRoutes) +
    Number(weatherPanelOpen || snap.layers.weatherClouds) +
    Number(snap.layers.subseaCables) +
    Number(issHudOpen || snap.layers.issOrbit) +
    Number(snap.layers.disasters);

  const navItems: Array<{
    id: BottomNavTab | 'places';
    label: string;
    active: boolean;
    badge?: string;
    accentClass: string;
    activeBgClass: string;
    renderIcon: (cls: string) => React.ReactNode;
  }> = [
    {
      id: 'views',
      label: 'Views',
      active: activeTab === 'views',
      accentClass: snap.eyeView ? 'text-emerald-300' : 'text-amber-300',
      activeBgClass: 'bg-amber-500/20 border-amber-400/60 text-amber-100',
      renderIcon: (cls) => <LighthouseIcon className={cls} />,
    },
    {
      id: 'inspect',
      label: 'Inspect',
      active: activeTab === 'inspect',
      accentClass: 'text-emerald-300',
      activeBgClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100',
      renderIcon: (cls) => <Layers className={cls} />,
    },
    {
      id: 'layers',
      label: 'Layers',
      active: activeTab === 'layers',
      badge: activeLayersCount > 0 ? String(activeLayersCount) : undefined,
      accentClass: 'text-cyan-300',
      activeBgClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100',
      renderIcon: (cls) => <Orbit className={cls} />,
    },
    {
      id: 'sky',
      label: 'Sky',
      active: activeTab === 'sky',
      accentClass: 'text-amber-300',
      activeBgClass: 'bg-amber-500/20 border-amber-400/60 text-amber-100',
      renderIcon: (cls) => <Sun className={cls} />,
    },
    {
      id: 'move',
      label: 'Move',
      active: activeTab === 'move',
      accentClass: 'text-sky-300',
      activeBgClass: 'bg-sky-500/20 border-sky-400/60 text-sky-100',
      renderIcon: (cls) => <Gamepad2 className={cls} />,
    },
    {
      id: 'places',
      label: 'Places',
      active: drawerOpen,
      accentClass: 'text-indigo-300',
      activeBgClass: 'bg-indigo-500/25 border-indigo-400/65 text-indigo-100',
      renderIcon: (cls) => <MapPin className={cls} />,
    },
  ];

  const handleNavTap = (id: BottomNavTab | 'places') => {
    if (id === 'places') {
      if (!drawerOpen && activeTab !== null) onSelectTab(null);
      onToggleDrawer();
      return;
    }
    onSelectTab(activeTab === id ? null : id);
  };

  return (
    <div
      className="fixed bottom-2 left-2 right-2 z-30 flex flex-col items-stretch gap-1.5 pointer-events-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Full-Width Horizontal Expandable Bottom Tray */}
      {activeTab && (
        <section
          aria-label={TAB_TITLES[activeTab]}
          className="pointer-events-auto w-full bg-[#0a101d]/92 backdrop-blur-xl border border-slate-400/25 rounded-2xl shadow-2xl overflow-hidden text-xs text-slate-200"
        >
          {/* Sleek Compact Tray Header with Upper-Right Red X Close */}
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/75 border-b border-slate-700/60">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-block w-7 h-1 rounded-full bg-slate-500/70 shrink-0 sm:hidden" />
              <span className="font-semibold text-slate-100 truncate text-[11.5px]">
                {TAB_TITLES[activeTab]}
              </span>
              <span className="hidden sm:inline text-[10px] font-mono-tabular text-slate-400 truncate">
                Click button to toggle On / Off
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                title="Collapse tray"
                aria-label="Close bottom tray"
                onClick={(e) => {
                  onSelectTab(null);
                  blurOnDone(e);
                }}
                className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Horizontal Full-Width Tray Body */}
          <div className="p-2.5 sm:px-3 sm:py-2.5 max-h-[42vh] sm:max-h-[34vh] overflow-y-auto drawer-scroll space-y-2.5">
            {/* ==================== TAB 1: VIEWS ==================== */}
            {activeTab === 'views' && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Prominent Lighthouse Button */}
                  <button
                    type="button"
                    aria-pressed={snap.eyeView}
                    onClick={(e) => {
                      onToggleEyeView();
                      blurOnDone(e);
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl border font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      snap.eyeView
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-lg'
                        : 'bg-amber-500/20 text-amber-100 border-amber-400/60 hover:border-amber-300'
                    }`}
                  >
                    <LighthouseIcon className="w-4 h-4 shrink-0" />
                    <span>{snap.eyeView ? 'Lighthouse · ON' : 'Lighthouse View'}</span>
                  </button>

                  {TRAVEL_ALTITUDES.map((p) => {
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
                        aria-pressed={active}
                        title={p.title}
                        onClick={(e) => {
                          onToggleEyeAltitudePreset(p.id);
                          blurOnDone(e);
                        }}
                        className={`inline-flex items-center gap-1.5 min-h-[42px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? p.id === 'localDetail'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                              : 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-amber-400/60'
                        }`}
                      >
                        {p.id === 'localDetail' && <Mountain className="w-3.5 h-3.5 shrink-0" />}
                        {p.id === 'ground' && <Footprints className="w-3.5 h-3.5 shrink-0" />}
                        {p.id === 'lighthouse' && <LighthouseIcon className="w-3.5 h-3.5 shrink-0" />}
                        {p.id === 'airliner' && <Plane className="w-3.5 h-3.5 shrink-0" />}
                        {p.id === 'iss' && <Orbit className="w-3.5 h-3.5 shrink-0" />}
                        <span>{p.label}</span>
                      </button>
                    );
                  })}

                  <span aria-hidden="true" className="hidden sm:inline-block w-px h-7 bg-slate-700/80 mx-0.5" />

                  {/* Globe / Disk Projection & Orientation */}
                  <button
                    type="button"
                    aria-pressed={snap.globeMode}
                    onClick={(e) => {
                      onToggleGlobe();
                      blurOnDone(e);
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      snap.globeMode
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-sky-400'
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{snap.globeMode ? '3D Globe' : 'Flat Disk'}</span>
                  </button>

                  {!snap.globeMode && (
                    <button
                      type="button"
                      aria-pressed={isFlipped}
                      onClick={(e) => {
                        onToggleFlip();
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[42px] px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        isFlipped
                          ? 'bg-indigo-600/85 text-white border-indigo-400'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-indigo-400'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>Flip Seabed</span>
                    </button>
                  )}

                  {snap.globeMode ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('sun');
                          blurOnDone(e);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl border text-[11px] font-medium bg-slate-800/85 text-amber-200 border-slate-600/55 hover:border-amber-400 cursor-pointer"
                      >
                        Sun View
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onGlobeBodyView('moon');
                          blurOnDone(e);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl border text-[11px] font-medium bg-slate-800/85 text-indigo-200 border-slate-600/55 hover:border-indigo-400 cursor-pointer"
                      >
                        Moon View
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          onCameraPresetView('top');
                          blurOnDone(e);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl border text-[11px] font-medium bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-sky-400 cursor-pointer"
                      >
                        Top
                      </button>
                    </>
                  ) : (
                    (['top', 'tilt', 'edge'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={(e) => {
                          onCameraPresetView(v);
                          blurOnDone(e);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl border text-[11px] font-medium bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-amber-400 capitalize cursor-pointer"
                      >
                        {v}
                      </button>
                    ))
                  )}
                </div>

                {/* Horizontal Footer Row: WASD Target + Eye Altitude AGL Slider */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-700/50 items-center">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-300 font-medium">WASD / Arrow Target</span>
                    <div className="inline-flex rounded-xl bg-slate-900/90 border border-slate-700/60 p-0.5 gap-1">
                      <button
                        type="button"
                        onClick={() => onSetWasdTarget('lighthouse')}
                        className={`px-3 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          snap.wasdTarget === 'lighthouse'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Lighthouse NPC
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetWasdTarget('map')}
                        className={`px-3 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          snap.wasdTarget === 'map'
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Map Pan
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-slate-300 whitespace-nowrap shrink-0">
                      Eye Height AGL
                    </span>
                    <input
                      type="range"
                      aria-label="Lighthouse Eye Altitude AGL"
                      min={0}
                      max={15000}
                      step={50}
                      value={Math.min(15000, snap.agl)}
                      onChange={(e) => onSetAgl(Number(e.target.value))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-2 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[11px] text-amber-300 font-semibold min-w-[54px] text-right shrink-0">
                      {formatAglShort(snap.agl)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: INSPECT ==================== */}
            {activeTab === 'inspect' && (
              <>
                {/* Full-Width Horizontal Row of Inspection Modes */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {INSPECT_MODES.map((m) => {
                    const active = snap.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={active}
                        title={
                          active && m.id !== 'terrain'
                            ? `${m.title} (click to switch back to Terrain)`
                            : m.title
                        }
                        onClick={(e) => {
                          onToggleMode(m.id);
                          blurOnDone(e);
                        }}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-[11.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                            : 'bg-slate-800/85 text-slate-200 border-slate-600/55 hover:border-emerald-400/70'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {/* Relief, Wireframe & Mesh Detail Horizontal Bar */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-700/50 items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-300 whitespace-nowrap shrink-0">
                      Exaggeration
                    </span>
                    <input
                      type="range"
                      aria-label="Vertical relief exaggeration"
                      min={10}
                      max={500}
                      value={snap.exaggeration}
                      onChange={(e) => onSetExaggeration(Number(e.target.value))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-amber-400 h-2 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-amber-300 font-semibold min-w-[38px] text-right">
                      {snap.exaggeration}×
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={snap.layers.wireframe}
                      onClick={(e) => {
                        onSetLayer('wireframe', !snap.layers.wireframe);
                        blurOnDone(e);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        snap.layers.wireframe
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-800/85 border-slate-600/55 text-slate-300'
                      }`}
                    >
                      <Grid3x3 className="w-3.5 h-3.5" />
                      Wireframe {snap.layers.wireframe ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      aria-expanded={wirePaletteOpen}
                      onClick={(e) => {
                        setWirePaletteOpen((p) => !p);
                        blurOnDone(e);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-2 py-1 rounded-lg bg-slate-800/90 border border-slate-600/60 hover:border-sky-400 cursor-pointer text-[10.5px]"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-400/70 inline-block"
                        style={{ backgroundColor: snap.wireframeColor }}
                      />
                      <span>Color</span>
                    </button>

                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[10.5px] text-slate-400">Mesh:</span>
                      {[512, 1024, 1536, 2048].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onSetMeshDetail(d)}
                          className={`px-1.5 py-1 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                            snap.meshDetail === d
                              ? 'bg-sky-500 text-white border-sky-300 font-semibold'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Surface Checkboxes */}
                  <div className="flex flex-wrap items-center gap-1">
                    {SURFACE_SWITCHES.map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={snap.layers[k]}
                        onClick={() => onSetLayer(k, !snap.layers[k])}
                        className={`px-2 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                          snap.layers[k]
                            ? 'bg-sky-500/25 border-sky-400/75 text-sky-100'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {wirePaletteOpen && (
                  <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-950/85 border border-slate-700/60">
                    <span className="text-[10.5px] text-slate-400 mr-1">Mesh Color:</span>
                    {WIREFRAME_COLOR_SWATCHES.map((sw) => {
                      const selected = snap.wireframeColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={(e) => {
                            if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                            onSetWireframeColor(sw.hex);
                            blurOnDone(e);
                          }}
                          style={{ backgroundColor: sw.hex }}
                          className={`w-7 h-6 rounded border cursor-pointer ${
                            selected ? 'border-sky-300 ring-1 ring-sky-300' : 'border-slate-700'
                          }`}
                        />
                      );
                    })}
                    <input
                      type="color"
                      aria-label="Custom wireframe mesh color"
                      value={snap.wireframeColor}
                      onChange={(e) => {
                        if (!snap.layers.wireframe) onSetLayer('wireframe', true);
                        onSetWireframeColor(e.target.value);
                      }}
                      className="w-8 h-6 rounded border border-slate-600/70 bg-transparent cursor-pointer p-0"
                    />
                  </div>
                )}

                {snap.mode === 'infrared' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/40">
                    <span className="text-[11px] text-amber-200 font-medium">Infrared Band Step:</span>
                    {[250, 500, 1000, 2000].map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => onSetBandStep(step)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-mono-tabular border cursor-pointer ${
                          snap.bandStep === step
                            ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {step} m
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ==================== TAB 3: LAYERS & CRAFT ==================== */}
            {activeTab === 'layers' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-700/50">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['craft', 'Craft, Weather & Cables'],
                        ['magnetism', 'Magnetism, Aurora & CERN'],
                        ['maps', 'Historical Maps & Labels'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLayersSubGroup(id)}
                        className={`px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors ${
                          layersSubGroup === id
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                            : 'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {layersSubGroup === 'craft' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={flightHudOpen || snap.layers.flightRoutes}
                        onClick={onToggleFlightHud}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          flightHudOpen || snap.layers.flightRoutes
                            ? 'bg-sky-500 text-slate-950 border-sky-300'
                            : 'bg-slate-800/85 text-sky-200 border-slate-600/55 hover:border-sky-400'
                        }`}
                      >
                        <Plane className="w-3.5 h-3.5" />
                        Flights
                      </button>
                      <button
                        type="button"
                        aria-pressed={snap.flight.cockpitView}
                        onClick={onToggleCockpitView}
                        className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl border text-[10.5px] font-medium cursor-pointer ${
                          snap.flight.cockpitView
                            ? 'bg-sky-400 text-slate-950 border-sky-200 font-semibold'
                            : 'bg-slate-900/75 text-sky-200 border-slate-700/60 hover:border-sky-400'
                        }`}
                      >
                        <Video className="w-3 h-3" />
                        Cockpit
                      </button>

                      <button
                        type="button"
                        aria-pressed={yachtHudOpen || snap.layers.yachtRoutes}
                        onClick={onToggleYachtHud}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          yachtHudOpen || snap.layers.yachtRoutes
                            ? 'bg-teal-500 text-slate-950 border-teal-300'
                            : 'bg-slate-800/85 text-teal-200 border-slate-600/55 hover:border-teal-400'
                        }`}
                      >
                        <Anchor className="w-3.5 h-3.5" />
                        Yachts
                      </button>
                      <button
                        type="button"
                        aria-pressed={snap.yacht.bowView}
                        onClick={onToggleBowView}
                        className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl border text-[10.5px] font-medium cursor-pointer ${
                          snap.yacht.bowView
                            ? 'bg-teal-400 text-slate-950 border-teal-200 font-semibold'
                            : 'bg-slate-900/75 text-teal-200 border-slate-700/60 hover:border-teal-400'
                        }`}
                      >
                        <Anchor className="w-3 h-3" />
                        Bow Ride
                      </button>

                      <button
                        type="button"
                        aria-pressed={issHudOpen || snap.layers.issOrbit}
                        onClick={onToggleIssHud}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          issHudOpen || snap.layers.issOrbit
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-slate-800/85 text-cyan-200 border-slate-600/55 hover:border-cyan-400'
                        }`}
                      >
                        <Orbit className="w-3.5 h-3.5" />
                        ISS
                      </button>
                      <button
                        type="button"
                        aria-pressed={snap.iss.cockpitView}
                        onClick={onToggleIssCupola}
                        className={`inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl border text-[10.5px] font-medium cursor-pointer ${
                          snap.iss.cockpitView
                            ? 'bg-cyan-300 text-slate-950 border-cyan-100 font-semibold'
                            : 'bg-slate-900/75 text-cyan-200 border-slate-700/60 hover:border-cyan-400'
                        }`}
                      >
                        <Orbit className="w-3 h-3" />
                        Cupola
                      </button>

                      <button
                        type="button"
                        aria-pressed={weatherPanelOpen || snap.layers.weatherClouds}
                        onClick={onToggleWeatherPanel}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          weatherPanelOpen || snap.layers.weatherClouds
                            ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                            : 'bg-slate-800/85 text-cyan-200 border-slate-600/55 hover:border-cyan-400'
                        }`}
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        Weather 3D
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.subseaCables}
                        onClick={() => onSetLayer('subseaCables', !snap.layers.subseaCables)}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          snap.layers.subseaCables
                            ? 'bg-sky-400 text-slate-950 border-sky-200'
                            : 'bg-slate-800/85 text-sky-200 border-slate-600/55 hover:border-sky-400'
                        }`}
                      >
                        <Cable className="w-3.5 h-3.5" />
                        Cables
                      </button>

                      <button
                        type="button"
                        aria-pressed={snap.layers.disasters}
                        onClick={() => onSetLayer('disasters', !snap.layers.disasters)}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          snap.layers.disasters
                            ? 'bg-orange-500 text-slate-950 border-orange-300'
                            : 'bg-slate-800/85 text-orange-200 border-slate-600/55 hover:border-orange-400'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        Quakes &amp; Volcanoes
                      </button>
                    </div>

                    {/* Sub-row: Cable Seabed Actions & Distance Ruler */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-700/45">
                      <button
                        type="button"
                        onClick={onInspectBottomCables}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10.5px] font-medium cursor-pointer ${
                          snap.layers.subseaCables && snap.mode === 'bathymetry'
                            ? 'bg-purple-500/30 border-purple-400 text-purple-100 font-semibold'
                            : 'bg-slate-900/75 border-slate-700/60 text-purple-200 hover:border-purple-400'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        Bottom Seabed View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                          onSetSubseaCableOptions({ seabedMode: !snap.cables.seabedMode });
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] cursor-pointer ${
                          snap.cables.seabedMode
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100 font-semibold'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                        }`}
                      >
                        Seabed Trace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!snap.layers.subseaCables) onSetLayer('subseaCables', true);
                          onSetSubseaCableOptions({ showPulses: !snap.cables.showPulses });
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] cursor-pointer ${
                          snap.cables.showPulses
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 font-semibold'
                            : 'bg-slate-900/75 border-slate-700/60 text-slate-300'
                        }`}
                      >
                        Data Pulses
                      </button>
                      <button
                        type="button"
                        onClick={onToggleRuler}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10.5px] font-medium cursor-pointer ${
                          snap.ruler.active
                            ? 'bg-teal-500 text-slate-950 border-teal-300 font-semibold'
                            : 'bg-slate-900/75 border-slate-700/60 text-teal-200 hover:border-teal-400'
                        }`}
                      >
                        <Ruler className="w-3 h-3" />
                        Distance Ruler
                      </button>
                      <button
                        type="button"
                        onClick={onFocusRingOfFire}
                        className="px-2.5 py-1.5 rounded-xl border bg-orange-600/20 border-orange-400/50 text-orange-100 hover:bg-orange-600/35 text-[10.5px] font-medium cursor-pointer"
                      >
                        Ring of Fire
                      </button>
                    </div>
                  </div>
                )}

                {layersSubGroup === 'magnetism' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          snap.magnetismEnabled
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        <Magnet className="w-3.5 h-3.5" />
                        Magnetism {snap.magnetismEnabled ? 'On' : 'Off'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetLayer('aurora', !snap.layers.aurora)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer ${
                          snap.layers.aurora
                            ? 'bg-teal-500/25 border-teal-400 text-teal-100 font-semibold'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        Aurora {snap.layers.aurora ? 'On' : 'Off'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetCernActive(!snap.cernActive)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          snap.cernActive
                            ? 'bg-fuchsia-600/80 border-fuchsia-400 text-white'
                            : 'bg-slate-800 border-slate-700 text-fuchsia-200'
                        }`}
                      >
                        CERN LHC {snap.cernActive ? 'On' : 'Off'}
                      </button>

                      {MAG_PRESETS.map((mp) => (
                        <button
                          key={mp.id}
                          type="button"
                          onClick={() => {
                            if (!snap.magnetismEnabled) onSetMagnetismEnabled(true);
                            onSetMagneticPreset(mp.id);
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[10.5px] border cursor-pointer ${
                            snap.magneticPreset === mp.id
                              ? 'bg-sky-600/85 text-white border-sky-400 font-semibold'
                              : 'bg-slate-900/75 text-slate-300 border-slate-700/60 hover:border-sky-400/60'
                          }`}
                        >
                          {mp.label}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => onSetMagneticFlowMode(snap.magneticFlowMode === 'dc' ? 'ac' : 'dc')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-indigo-500/25 border border-indigo-400/60 text-indigo-100 cursor-pointer uppercase"
                      >
                        {snap.magneticFlowMode} Flow
                      </button>

                      <button
                        type="button"
                        onClick={onReversePolarity}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-[10.5px] bg-slate-800/85 border border-slate-600/60 text-amber-200 cursor-pointer"
                      >
                        {snap.polarityDir > 0 ? 'N → S' : 'S → N'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center pt-1.5 border-t border-slate-700/45">
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            ['magDots', 'Pole Dots'],
                            ['magLines', 'Field Lines'],
                            ['magRings', 'Rings'],
                            ['seaDots', 'Sea Dots'],
                            ['seaLines', 'Sea Lines'],
                          ] as Array<[keyof LayerToggles, string]>
                        ).map(([k, lbl]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => onSetLayer(k, !snap.layers[k])}
                            className={`px-2 py-1 rounded border text-[10px] cursor-pointer ${
                              snap.layers[k]
                                ? 'bg-sky-500/25 border-sky-400/70 text-sky-100 font-medium'
                                : 'bg-slate-900/70 border-slate-700 text-slate-400'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] text-slate-400 shrink-0">Dots</span>
                        <input
                          type="range"
                          aria-label="Magnetic dot size"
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
                        <span className="font-mono-tabular text-[10px] text-sky-300">{snap.magDotScale.toFixed(1)}×</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] text-slate-400 shrink-0">Lines</span>
                        <input
                          type="range"
                          aria-label="Magnetic line thickness"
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
                        <span className="font-mono-tabular text-[10px] text-indigo-300">{snap.magLineWidth.toFixed(1)}×</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] text-slate-400 shrink-0">Aurora</span>
                        <input
                          type="range"
                          aria-label="Aurora glow intensity"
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
                        <span className="font-mono-tabular text-[10px] text-teal-300">{snap.auroraIntensity.toFixed(1)}×</span>
                      </div>
                    </div>

                    {snap.cernActive && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <span className="text-[10.5px] text-fuchsia-200 font-semibold">CERN Mode:</span>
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
                            onClick={() => onSetCernMode(cm)}
                            className={`px-2.5 py-1 rounded text-[10.5px] border cursor-pointer ${
                              snap.cernMode === cm
                                ? 'bg-fuchsia-600/80 text-white border-fuchsia-400 font-semibold'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {layersSubGroup === 'maps' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSetLayer('historyMap', !snap.layers.historyMap)}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          snap.layers.historyMap
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-800 text-amber-200 border-slate-600/60'
                        }`}
                      >
                        <ScrollText className="w-3.5 h-3.5" />
                        Historical Map {snap.layers.historyMap ? 'On' : 'Off'}
                      </button>

                      {HISTORICAL_MAPS.map((hm) => (
                        <button
                          key={hm.id}
                          type="button"
                          onClick={() => {
                            if (!snap.layers.historyMap) onSetLayer('historyMap', true);
                            onSetHistoryMap(hm.id);
                          }}
                          className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[10.5px] cursor-pointer ${
                            snap.historyMapId === hm.id && snap.layers.historyMap
                              ? 'bg-amber-600/80 text-white border-amber-400 font-semibold'
                              : 'bg-slate-900/75 text-slate-300 border-slate-700/60'
                          }`}
                        >
                          {hm.title} ({hm.year})
                        </button>
                      ))}

                      <div className="flex items-center gap-2 ml-auto min-w-[160px]">
                        <span className="text-[10.5px] text-slate-400">Opacity</span>
                        <input
                          type="range"
                          aria-label="Historical map opacity"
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

                    <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-slate-700/45">
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400 mr-1">
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        Labels &amp; Optics:
                      </span>
                      {LABEL_OPTIC_SWITCHES.map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={snap.layers[k]}
                          onClick={() => onSetLayer(k, !snap.layers[k])}
                          className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer ${
                            snap.layers[k]
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-slate-900/75 border-slate-700/60 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ==================== TAB 4: SKY & SUN ==================== */}
            {activeTab === 'sky' && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={snap.layers.sunMoon}
                    onClick={(e) => {
                      onToggleSunMoon(!snap.layers.sunMoon);
                      blurOnDone(e);
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      snap.layers.sunMoon
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/75'
                        : 'bg-slate-900/85 text-slate-400 border-slate-600/60'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                    <Moon className="w-3.5 h-3.5 text-indigo-300" />
                    <span>{snap.layers.sunMoon ? 'Bodies On' : 'Off'}</span>
                  </button>

                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-900/90 border border-slate-600/50">
                    <button
                      type="button"
                      onClick={() => onSetTimePlayback('reverse')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                        isPlayingReverse ? 'bg-indigo-500 text-white' : 'text-indigo-200 hover:bg-slate-800'
                      }`}
                    >
                      <Rewind className="w-3 h-3" />
                      Rev
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTimePlayback('pause')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                        isPaused ? 'bg-rose-600 text-white' : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Pause className="w-3 h-3" />
                      Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTimePlayback('play')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                        isPlayingForward ? 'bg-emerald-500 text-slate-950' : 'text-emerald-200 hover:bg-slate-800'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      Play
                    </button>
                  </div>

                  <span className="font-mono-tabular text-[11px] text-amber-200 px-2">
                    {utcFmt.fullUtc} · ☉ {snap.obsSunAlt.toFixed(0)}°
                  </span>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onJumpHours(-6)}
                      className="px-2 py-1.5 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/55 rounded-lg hover:border-slate-400 cursor-pointer"
                    >
                      −6h
                    </button>
                    <button
                      type="button"
                      onClick={onNow}
                      className="px-2.5 py-1.5 text-[10.5px] font-semibold bg-slate-800/85 text-amber-200 border border-slate-600/55 rounded-lg hover:border-amber-400 cursor-pointer"
                    >
                      Now
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpHours(6)}
                      className="inline-flex items-center gap-0.5 px-2 py-1.5 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/55 rounded-lg hover:border-slate-400 cursor-pointer"
                    >
                      +6h
                      <FastForward className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRide('real')}
                      className={`px-2 py-1.5 text-[10.5px] rounded-lg border cursor-pointer ${
                        snap.ride === 'real'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                      }`}
                    >
                      1×
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRide('day')}
                      className={`px-2 py-1.5 text-[10.5px] rounded-lg border cursor-pointer ${
                        snap.ride === 'day'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                      }`}
                    >
                      1d/30s
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRide('ana')}
                      className={`px-2 py-1.5 text-[10.5px] rounded-lg border cursor-pointer ${
                        snap.ride === 'ana'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                      }`}
                    >
                      Analemma
                    </button>
                    <button
                      type="button"
                      aria-pressed={snap.layers.secondSunCusp}
                      onClick={() => onToggleSecondSun(!snap.layers.secondSunCusp)}
                      className={`px-2 py-1.5 text-[10.5px] rounded-lg border cursor-pointer ${
                        snap.layers.secondSunCusp
                          ? 'bg-yellow-400/25 text-yellow-200 border-yellow-300/75 font-semibold'
                          : 'bg-slate-800/85 text-slate-200 border-slate-600/55'
                      }`}
                    >
                      2nd Sun
                    </button>
                    {snap.ride && (
                      <button
                        type="button"
                        onClick={onStopRide}
                        className="inline-flex items-center gap-1 px-2 py-1.5 text-[10.5px] font-semibold rounded-lg bg-rose-500 text-white border border-rose-400 cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5 fill-current" />
                        Stop
                      </button>
                    )}
                  </div>
                </div>

                {/* Horizontal Grid: Time Speed Warp + Seasons / Date */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 pt-2 border-t border-slate-700/50">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                        <Gauge className="w-3.5 h-3.5" />
                        Time Speed: {speedBadge}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['3600', '1h/s'],
                            ['86400', '1d/s'],
                            ['2592000', '30d/s'],
                            ['31536000', '1y/s'],
                            ['31557600000', '1000y/s'],
                          ] as const
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => onSetTimeWarpSpeed(Number(val))}
                            className={`px-2 py-0.5 text-[10px] font-mono-tabular rounded border cursor-pointer ${
                              !isPaused && Math.abs(snap.timeSpeed) === Number(val)
                                ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                                : 'bg-slate-800/85 text-slate-200 border-slate-600/50'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      aria-label="Time warp speed"
                      min={0}
                      max={1000}
                      step={1}
                      value={warpSliderVal}
                      onChange={(e) => onSetTimeWarpSpeed(warpSpeedFromRatio(Number(e.target.value) / 1000))}
                      onPointerUp={blurOnDone}
                      className="w-full accent-sky-400 h-2 cursor-pointer"
                    />
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          ['sunDay', 'Sun Day'],
                          ['moonCycle', 'Moon 29.5d'],
                          ['tropicsYear', 'Tropics / Year'],
                          ['sarosMultiYear', 'Multi-Year'],
                        ] as const
                      ).map(([kind, lbl]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => onStartCelestialMotion(kind)}
                          className="px-2 py-1 rounded-lg bg-slate-800/85 border border-slate-600/55 text-slate-200 hover:border-indigo-400 text-[10px] cursor-pointer"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px]">
                      <span className="inline-flex items-center gap-1 text-amber-200 font-mono-tabular">
                        <Calendar className="w-3.5 h-3.5 text-sky-300" />
                        Day {snap.dayOfYear}/365 · {curYear}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onJumpYears(-1)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 text-[10px] font-mono-tabular cursor-pointer"
                        >
                          −1y
                        </button>
                        <input
                          type="date"
                          aria-label="Simulation Year and Date"
                          min="1800-01-01"
                          max="2200-12-31"
                          value={utcFmt.inputDateValue}
                          onChange={(e) => {
                            if (e.target.value) onSetYearDate(e.target.value);
                          }}
                          className="bg-slate-950 text-slate-100 border border-slate-600/50 rounded px-1.5 py-0.5 text-[10px] font-mono-tabular cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => onJumpYears(1)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-slate-200 text-[10px] font-mono-tabular cursor-pointer"
                        >
                          +1y
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="range"
                        aria-label="Day of year"
                        min={1}
                        max={365}
                        value={snap.dayOfYear}
                        onChange={(e) => onDayOfYear(Number(e.target.value))}
                        onPointerUp={blurOnDone}
                        className="w-full accent-amber-400 h-2 cursor-pointer"
                      />
                      <input
                        type="range"
                        aria-label="Year timeline"
                        min={1950}
                        max={2050}
                        value={clampedYear}
                        onChange={(e) => onSetYearDate(`${Number(e.target.value)}-${utcFmt.inputDateValue.slice(5)}`)}
                        onPointerUp={blurOnDone}
                        className="w-full accent-sky-400 h-2 cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['mar', 'Mar Eq'],
                          ['jun', 'Cancer ☀'],
                          ['sep', 'Sep Eq'],
                          ['dec', 'Capri ☀'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSeason(id)}
                          className="py-1 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/50 rounded-lg hover:border-amber-400/70 hover:text-amber-200 cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 5: MOVE (NAVIGATOR + TOUCH D-PAD) ==================== */}
            {activeTab === 'move' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                {/* Left: Ergonomic Thumb D-Pad + Target Switch */}
                <div className="flex items-center justify-between gap-2 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[10.5px] font-semibold text-amber-200">
                      {snap.wasdTarget === 'lighthouse' ? 'Move Lighthouse NPC' : 'Pan Earth View'}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="inline-flex rounded-lg bg-slate-950/85 border border-slate-700/60 p-0.5 gap-0.5">
                        <button
                          type="button"
                          onClick={() => onSetWasdTarget('lighthouse')}
                          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                            snap.wasdTarget === 'lighthouse'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-300'
                          }`}
                        >
                          NPC
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetWasdTarget('map')}
                          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                            snap.wasdTarget === 'map'
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-slate-300'
                          }`}
                        >
                          Map
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !fastShift;
                          setFastShift(next);
                          onVirtualKey('ShiftLeft', next);
                        }}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          fastShift
                            ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                            : 'bg-slate-800/80 border-slate-600/55 text-slate-300'
                        }`}
                      >
                        Speed {fastShift ? '3× On' : '1×'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 w-[144px] shrink-0">
                    <div />
                    <button
                      type="button"
                      aria-label="Move Forward (W)"
                      onPointerDown={() => holdKey('KeyW')}
                      onPointerUp={() => releaseKey('KeyW', true)}
                      onPointerLeave={() => releaseKey('KeyW', false)}
                      onPointerCancel={() => releaseKey('KeyW', false)}
                      className={`h-11 rounded-xl border flex items-center justify-center cursor-pointer select-none touch-none ${
                        activeKey === 'KeyW'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                      }`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      aria-label="Move Left (A)"
                      onPointerDown={() => holdKey('KeyA')}
                      onPointerUp={() => releaseKey('KeyA', true)}
                      onPointerLeave={() => releaseKey('KeyA', false)}
                      onPointerCancel={() => releaseKey('KeyA', false)}
                      className={`h-11 rounded-xl border flex items-center justify-center cursor-pointer select-none touch-none ${
                        activeKey === 'KeyA'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                      }`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Reset North Top View"
                      onClick={() => {
                        onSetDiskRotationDeg(0);
                        onCameraPresetView('top');
                      }}
                      className="h-11 rounded-xl border bg-slate-900 border-slate-600/60 text-[10px] font-bold text-amber-300 cursor-pointer"
                    >
                      Top
                    </button>
                    <button
                      type="button"
                      aria-label="Move Right (D)"
                      onPointerDown={() => holdKey('KeyD')}
                      onPointerUp={() => releaseKey('KeyD', true)}
                      onPointerLeave={() => releaseKey('KeyD', false)}
                      onPointerCancel={() => releaseKey('KeyD', false)}
                      className={`h-11 rounded-xl border flex items-center justify-center cursor-pointer select-none touch-none ${
                        activeKey === 'KeyD'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                      }`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      aria-label="Move Back (S)"
                      onPointerDown={() => holdKey('KeyS')}
                      onPointerUp={() => releaseKey('KeyS', true)}
                      onPointerLeave={() => releaseKey('KeyS', false)}
                      onPointerCancel={() => releaseKey('KeyS', false)}
                      className={`h-11 rounded-xl border flex items-center justify-center cursor-pointer select-none touch-none ${
                        activeKey === 'KeyS'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800/90 text-slate-100 border-slate-600/60'
                      }`}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <div />
                  </div>
                </div>

                {/* Middle: Zoom & Rotation */}
                <div className="space-y-2.5 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                        <ZoomIn className="w-3.5 h-3.5" />
                        Zoom
                      </span>
                      <span className="font-mono-tabular text-amber-300">
                        ~{Math.round(snap.camDist * 20).toLocaleString('en-US')} km
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Zoom out"
                        onClick={() => onZoomStep(1.35)}
                        className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="range"
                        aria-label="Zoom distance"
                        min={0}
                        max={1000}
                        value={zoomInSliderVal}
                        onChange={(e) => handleZoomSlider(Number(e.target.value))}
                        className="w-full accent-sky-400 h-2 cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label="Zoom in"
                        onClick={() => onZoomStep(0.74)}
                        className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                        <RotateCw className="w-3.5 h-3.5" />
                        Rotate Disk
                      </span>
                      <span className="font-mono-tabular text-amber-300">{snap.camRotDeg}°</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Rotate counterclockwise 45 degrees"
                        onClick={() => onRotateStep(-45)}
                        className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="range"
                        aria-label="Disk rotation degrees"
                        min={0}
                        max={360}
                        value={snap.camRotDeg}
                        onChange={(e) => onSetDiskRotationDeg(Number(e.target.value))}
                        className="w-full accent-amber-400 h-2 cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label="Rotate clockwise 45 degrees"
                        onClick={() => onRotateStep(45)}
                        className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Flip Plate & HUD Actions */}
                <div className="space-y-2 bg-slate-900/65 border border-slate-700/55 rounded-xl p-2.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-indigo-300 font-semibold">
                      <RefreshCw className="w-3.5 h-3.5" />
                      Flip Plate (Seabed)
                    </span>
                    <span className="font-mono-tabular text-indigo-200">
                      {snap.globeMode ? 'Globe lock' : `${normFlipDeg}°`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onFlipStep(-45)}
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      aria-label="Flip disk 360 degrees"
                      disabled={snap.globeMode}
                      min={0}
                      max={360}
                      value={normFlipDeg}
                      onChange={(e) => onSetDiskFlipDeg(Number(e.target.value))}
                      className="w-full accent-indigo-400 h-2 cursor-pointer disabled:opacity-40"
                    />
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onFlipStep(45)}
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-600/55 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onSetDiskFlipDeg(0)}
                      className={`py-1 rounded border text-[10px] cursor-pointer disabled:opacity-40 ${
                        !snap.flipped && !snap.globeMode
                          ? 'bg-sky-600/80 text-white border-sky-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      0° Top
                    </button>
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onSetDiskFlipDeg(180)}
                      className={`py-1 rounded border text-[10px] cursor-pointer disabled:opacity-40 ${
                        snap.flipped && !snap.globeMode
                          ? 'bg-indigo-600/85 text-white border-indigo-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      180°
                    </button>
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onSetFlipAxis('x')}
                      className={`py-1 rounded border text-[10px] cursor-pointer disabled:opacity-40 ${
                        snap.flipAxis === 'x'
                          ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      Axis X
                    </button>
                    <button
                      type="button"
                      disabled={snap.globeMode}
                      onClick={() => onSetFlipAxis('z')}
                      className={`py-1 rounded border text-[10px] cursor-pointer disabled:opacity-40 ${
                        snap.flipAxis === 'z'
                          ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      Axis Z
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-700/45">
                    <button
                      type="button"
                      onClick={onOpenImpressum}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800/85 border border-slate-600/55 text-[10.5px] text-sky-200 hover:border-sky-400 cursor-pointer"
                    >
                      <Info className="w-3 h-3" />
                      About
                    </button>
                    <button
                      type="button"
                      onClick={onZenMode}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800/85 border border-slate-600/55 text-[10.5px] text-rose-200 hover:border-rose-400 cursor-pointer"
                    >
                      <EyeOff className="w-3 h-3" />
                      Hide All HUD
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* iOS-Style Full-Width Frosted Bottom Navigation Bar */}
      <nav
        aria-label="iOS Observatory Bottom Navigation"
        className="pointer-events-auto w-full bg-[#0a101d]/88 backdrop-blur-xl border border-slate-400/22 rounded-2xl shadow-2xl px-1.5 py-1 flex items-center gap-1"
      >
        <div className="grid grid-cols-6 gap-1 flex-1 min-w-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.active}
              onClick={(e) => {
                handleNavTap(item.id);
                blurOnDone(e);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[46px] sm:min-h-[48px] px-1 py-1 rounded-xl border text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                item.active
                  ? `${item.activeBgClass} shadow`
                  : 'bg-slate-900/40 border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {item.renderIcon(`w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 ${item.active ? 'text-white' : item.accentClass}`)}
              <span className="truncate leading-none">{item.label}</span>
              {item.badge && (
                <span className="absolute top-1 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-cyan-400 text-slate-950 font-mono-tabular text-[9px] font-bold flex items-center justify-center leading-none">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          title="Collapse bottom navbar"
          aria-label="Hide bottom navbar"
          onClick={(e) => {
            onHideNavbar();
            blurOnDone(e);
          }}
          className="hidden sm:flex items-center justify-center min-h-[46px] w-9 rounded-xl bg-slate-900/55 hover:bg-slate-800 text-slate-400 hover:text-slate-100 border border-transparent hover:border-slate-600/50 cursor-pointer shrink-0 transition-colors"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
};
