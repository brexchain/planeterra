import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  Footprints,
  Gauge,
  Globe2,
  Layers,
  LocateFixed,
  MapPin,
  Moon,
  Mountain,
  Plane,
  RefreshCw,
  Satellite,
  Search,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, TRENCHES } from '../data/places';
import { EARTH_RADIUS_KM, formatSimUtc } from '../engine/astronomy';
import {
  EngineSnapshot,
  EyeAltitudePreset,
  ObsWeatherInfo,
  TerrainMode,
} from '../types/earth';
import { LighthouseIcon } from './LighthouseIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { RulerHud } from './RulerHud';

interface MainInspectionBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  onShow: () => void;
  onHide: () => void;
  onSelectPlace: (placeId: string) => void;
  onToggleEyeView: () => void;
  onToggleEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onToggleMode: (mode: TerrainMode) => void;
  onToggleGlobe: () => void;
  onToggleFlip: () => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onUseMyGps?: () => void;
  gpsBusy?: boolean;
  onUndoRuler: () => void;
  onFinishRulerPlacing: () => void;
  onClearRuler: () => void;
}

interface SearchPlaceItem {
  id: string;
  name: string;
  group: string;
  meta: string;
}

const FAST_INSPECT_MODES: Array<{ id: TerrainMode; label: string; title: string }> = [
  { id: 'terrain', label: 'Terrain', title: 'Topographic elevation & ocean depth shader' },
  { id: 'seasons', label: 'Seasons', title: 'Winter snowpack & summer melt cycle across Europe & Asia' },
  { id: 'weather', label: 'Weather', title: 'Live global clouds, wind vectors & precipitation' },
  { id: 'lidarXray', label: 'LiDAR', title: 'NASA canopy-stripped bare-earth archaeological X-Ray' },
  { id: 'bathymetry', label: 'Sea Depths', title: 'Submerged seafloor bathymetry & ocean ridges' },
  { id: 'reliefSlope', label: 'Slope', title: 'Tectonic scarp gradient & relief contrast' },
  { id: 'magneticOnly', label: 'Mag Only', title: 'Hide Earth surface and isolate magnetic flux' },
];

const FAST_ALTITUDE_PRESETS: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
  icon: 'hd' | 'walk' | 'plane' | 'iss';
}> = [
  { id: 'localDetail', label: 'HD 28m', title: 'Most detailed 28 m local ground explorer (offline ready)', agl: 28, icon: 'hd' },
  { id: 'ground', label: 'Walk 0m', title: 'Walk on ground surface (0 m AGL)', agl: 0, icon: 'walk' },
  { id: 'airliner', label: '10 km', title: 'Commercial airliner altitude (10 km)', agl: 10000, icon: 'plane' },
  { id: 'iss', label: 'ISS 400k', title: 'ISS orbital height (400 km)', agl: 400000, icon: 'iss' },
];

function degToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

function formatAglDistance(aglM: number): string {
  if (aglM >= 10000) return `${Math.round(aglM / 1000).toLocaleString('en-US')} km`;
  if (aglM >= 1000) {
    const km = aglM / 1000;
    return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
  }
  return `${Math.round(aglM).toLocaleString('en-US')} m`;
}

function formatLocalSolarTime(simTimeMs: number, lonDeg: number): string {
  const localMs = simTimeMs + (lonDeg / 15) * 3600 * 1000;
  const d = new Date(localMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function describeDaylight(sunAlt: number, dayMin: number, dayMax: number): string {
  if (dayMin > 0) return '24h Polar Day';
  if (dayMax < -6) return 'Polar Night';
  if (sunAlt >= 10) return 'Daylight';
  if (sunAlt >= 0) return 'Golden Hour';
  if (sunAlt >= -6) return 'Civil Twilight';
  if (sunAlt >= -18) return 'Dusk / Dawn';
  return 'Night';
}

function renderWeatherIcon(wx: ObsWeatherInfo, sunAlt: number, sizeClass = 'w-4 h-4') {
  const code = wx.wmoCode;
  if (wx.precipKind === 'thunderstorm' || (code !== null && code >= 95)) {
    return <CloudLightning className={`${sizeClass} text-amber-300 shrink-0`} />;
  }
  if (
    wx.precipKind === 'lightSnow' ||
    wx.precipKind === 'heavySnow' ||
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77 ||
    code === 85 ||
    code === 86
  ) {
    return <CloudSnow className={`${sizeClass} text-sky-200 shrink-0`} />;
  }
  if (wx.precipKind === 'drizzle' || code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return <CloudDrizzle className={`${sizeClass} text-sky-300 shrink-0`} />;
  }
  if (
    wx.precipKind === 'lightRain' ||
    wx.precipKind === 'heavyRain' ||
    (code !== null && ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)))
  ) {
    return <CloudRain className={`${sizeClass} text-sky-400 shrink-0`} />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog className={`${sizeClass} text-slate-300 shrink-0`} />;
  }
  if (code === 3 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 75)) {
    return <Cloud className={`${sizeClass} text-slate-300 shrink-0`} />;
  }
  if (code === 1 || code === 2 || (wx.cloudTotalPct !== null && wx.cloudTotalPct >= 25)) {
    return sunAlt >= -2 ? (
      <CloudSun className={`${sizeClass} text-amber-200 shrink-0`} />
    ) : (
      <Cloud className={`${sizeClass} text-slate-300 shrink-0`} />
    );
  }
  return sunAlt >= -2 ? (
    <Sun className={`${sizeClass} text-amber-300 shrink-0`} />
  ) : (
    <Moon className={`${sizeClass} text-indigo-200 shrink-0`} />
  );
}

export const MainInspectionBar: React.FC<MainInspectionBarProps> = ({
  snap,
  visible,
  onShow,
  onHide,
  onSelectPlace,
  onToggleEyeView,
  onToggleEyeAltitudePreset,
  onToggleMode,
  onToggleGlobe,
  onToggleFlip,
  onCameraPresetView,
  onUseMyGps,
  gpsBusy = false,
  onUndoRuler,
  onFinishRulerPlacing,
  onClearRuler,
}) => {
  const [jumpOpen, setJumpOpen] = useState(false);
  const [telemetryExpanded, setTelemetryExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const jumpContainerRef = useRef<HTMLDivElement>(null);

  const allPlaces = useMemo<SearchPlaceItem[]>(() => {
    const list: SearchPlaceItem[] = [];
    for (const site of LIDAR_ARCHAEOLOGY_SITES) {
      list.push({
        id: site.id,
        name: site.name,
        group: 'LiDAR Archaeology',
        meta: `Survey ${site.surveyYear}`,
      });
    }
    for (const [name, , , alt] of PEAKS) {
      list.push({
        id: `pk:${name}`,
        name,
        group: 'Mountain Peaks',
        meta: `${alt.toLocaleString('en-US')} m`,
      });
    }
    for (const [continent, cities] of Object.entries(CITIES_BY_CONTINENT) as Array<
      [string, Array<[string, number, number]>]
    >) {
      for (const [name] of cities) {
        list.push({
          id: `city:${continent}:${name}`,
          name,
          group: continent === 'Antarctica' ? 'Antarctica' : `${continent} Cities`,
          meta: continent,
        });
      }
    }
    for (const [name, , , alt] of TRENCHES) {
      list.push({
        id: `tr:${name}`,
        name,
        group: 'Ocean Trenches',
        meta: `${alt.toLocaleString('en-US')} m`,
      });
    }
    return list;
  }, []);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPlaces.slice(0, 48);
    return allPlaces
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [allPlaces, searchQuery]);

  // Support Cmd+K / Ctrl+K shortcut for Quick Jump palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJumpOpen((prev) => !prev);
      } else if (e.key === 'Escape' && jumpOpen) {
        setJumpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jumpOpen]);

  useEffect(() => {
    if (jumpOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    } else {
      setSearchQuery('');
    }
  }, [jumpOpen]);

  useEffect(() => {
    if (!jumpOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (jumpContainerRef.current && !jumpContainerRef.current.contains(e.target as Node)) {
        setJumpOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [jumpOpen]);

  const utcFmt = formatSimUtc(snap.simTimeMs);
  const groundRounded = Math.round(snap.obsGroundAlt);
  const localSolar = formatLocalSolarTime(snap.simTimeMs, snap.obsLon);
  const daylightLabel = describeDaylight(snap.obsSunAlt, snap.obsSunDayMin, snap.obsSunDayMax);
  const poleDistKm = Math.round(((90 - snap.obsLat) / 180) * Math.PI * EARTH_RADIUS_KM);
  const latStr = `${Math.abs(snap.obsLat).toFixed(2)}°${snap.obsLat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(snap.obsLon).toFixed(2)}°${snap.obsLon >= 0 ? 'E' : 'W'}`;
  const isWalking = snap.agl <= 50;
  const normFlipDeg = ((snap.flipDeg % 360) + 360) % 360;
  const isFlipped = normFlipDeg > 90 && normFlipDeg < 270;
  const wx = snap.obsWeather;

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!visible) {
    return (
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-none">
        <button
          type="button"
          title="Restore Top Observatory Bar, NPC Position & Fast View Strip"
          onClick={(e) => {
            onShow();
            blurOnDone(e);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-2 px-3 py-1 bg-[#0a101d]/92 backdrop-blur-md border border-slate-400/25 rounded-full text-[11px] text-slate-200 hover:border-sky-400/60 shadow-lg pointer-events-auto cursor-pointer whitespace-nowrap max-w-[calc(100vw-16px)]"
        >
          <LighthouseIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-amber-200 font-semibold truncate max-w-[120px]">
            {snap.obsLocationLabel}
          </span>
          <span className="hidden sm:inline font-mono-tabular text-slate-300">
            {latStr}, {lonStr}
          </span>
          <span className="font-mono-tabular text-emerald-300">
            {isWalking ? 'Walk 0m' : `+${formatAglDistance(snap.agl)}`}
          </span>
          {wx.tempC !== null && (
            <span className="font-mono-tabular text-white">{wx.tempC.toFixed(1)}°C</span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-sky-300 shrink-0" />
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
    <header className="fixed top-2 left-2 right-2 z-30 flex flex-col gap-1.5 pointer-events-none">
      {/* Row 1: Quick Jump + Prominent Lighthouse NPC Telemetry & Live Weather */}
      <div className="flex flex-wrap items-start justify-between gap-1.5">
        {/* Top-Left Brand + Searchable Quick Jump + Instant GPS */}
        <div
          ref={jumpContainerRef}
          className="relative flex flex-col items-start pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0a101d]/90 backdrop-blur-md border border-slate-400/22 rounded-full shadow-xl max-w-[calc(100vw-16px)]">
            <button
              type="button"
              title={snap.globeMode ? 'Switch to Flat Earth Disk' : 'Switch to 3D Globe'}
              onClick={(e) => {
                onToggleGlobe();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold tracking-tight text-slate-100 hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe2
                className={`w-3.5 h-3.5 shrink-0 ${snap.globeMode ? 'text-indigo-400' : 'text-emerald-400'}`}
              />
              <span>{snap.globeMode ? '3D Globe' : 'Earth Disk'}</span>
            </button>

            <span aria-hidden="true" className="w-px h-3.5 bg-slate-700/80 shrink-0" />

            <button
              type="button"
              onClick={(e) => {
                setJumpOpen((p) => !p);
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-white cursor-pointer min-w-0"
            >
              <Search className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate max-w-[105px] sm:max-w-[165px]">
                Jump city, peak…
              </span>
              <kbd className="hidden md:inline-block px-1 py-0.5 text-[9.5px] font-mono-tabular text-sky-300 bg-slate-800/90 border border-slate-700/70 rounded shrink-0">
                ⌘K
              </kbd>
            </button>

            {onUseMyGps && (
              <button
                type="button"
                disabled={gpsBusy}
                title="Jump to my real GPS location (28 m Ground HD)"
                onClick={(e) => {
                  onUseMyGps();
                  blurOnDone(e);
                }}
                className="p-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-300 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <LocateFixed className={`w-3 h-3 ${gpsBusy ? 'animate-spin' : ''}`} />
              </button>
            )}

            <PWAInstallButton compact />
          </div>

          {/* Searchable Quick-Jump Dropdown */}
          {jumpOpen && (
            <div className="mt-1.5 w-[min(320px,calc(100vw-20px))] bg-[#0a101d]/95 backdrop-blur-md border border-slate-400/25 rounded-xl shadow-2xl overflow-hidden text-xs">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700/60">
                <Search className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cities, peaks, LiDAR sites, trenches…"
                  className="w-full bg-transparent text-slate-100 placeholder:text-slate-500 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Close quick jump"
                  onClick={() => setJumpOpen(false)}
                  className="p-0.5 rounded bg-rose-600/90 hover:bg-rose-500 text-white cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              {onUseMyGps && (
                <div className="px-2 pt-2">
                  <button
                    type="button"
                    disabled={gpsBusy}
                    onClick={() => {
                      onUseMyGps();
                      setJumpOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/45 text-emerald-200 font-semibold text-[11px] cursor-pointer disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LocateFixed className={`w-3.5 h-3.5 ${gpsBusy ? 'animate-spin' : ''}`} />
                      {gpsBusy ? 'Locating GPS…' : 'My Current GPS Location (Ground HD)'}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-emerald-300">28m</span>
                  </button>
                </div>
              )}

              <div className="max-h-[290px] overflow-y-auto drawer-scroll p-1.5 space-y-0.5">
                {filteredPlaces.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectPlace(item.id);
                      setJumpOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-800/85 text-left cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.group}</div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                      {item.meta}
                    </span>
                  </button>
                ))}
                {filteredPlaces.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-slate-400">
                    No matching locations found.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Prominent Location, Weather & Live Lighthouse NPC Coordinates/Height Pill */}
        <div
          className="relative flex flex-col items-end pointer-events-auto ml-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="inline-flex flex-wrap items-center gap-1.5 sm:gap-2 px-2.5 py-1 bg-[#0a101d]/90 backdrop-blur-md border border-slate-400/22 rounded-full shadow-xl max-w-[calc(100vw-16px)] text-[11px]">
            <button
              type="button"
              title={
                snap.eyeView
                  ? 'Lighthouse View active (click to toggle back to orbit)'
                  : 'Enter Lighthouse View at this location'
              }
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 min-w-0 cursor-pointer group"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-bold text-xs sm:text-[12.5px] text-amber-200 group-hover:text-amber-100 truncate max-w-[110px] sm:max-w-[165px]">
                {snap.obsLocationLabel}
              </span>
            </button>

            {wx.tempC !== null && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-100 whitespace-nowrap">
                {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3.5 h-3.5')}
                <span className="font-semibold">{wx.tempC.toFixed(1)}°C</span>
                {wx.windKmh !== null && wx.windDirDeg !== null && (
                  <span className="hidden xl:inline text-slate-400">
                    · {Math.round(wx.windKmh)} km/h {degToCompass(wx.windDirDeg)}
                  </span>
                )}
              </span>
            )}

            {/* Always-Visible Lighthouse NPC Position & Height Readout */}
            <span
              title="Live Lighthouse NPC coordinates, terrain ground elevation, and height above ground (AGL)"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/12 border border-amber-400/35 font-mono-tabular text-[10.5px] whitespace-nowrap"
            >
              <LighthouseIcon className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="text-amber-100 font-semibold">
                {latStr}, {lonStr}
              </span>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
              <span className="text-sky-200 hidden sm:inline">
                Gnd {groundRounded.toLocaleString('en-US')} m
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={isWalking ? 'text-emerald-300 font-semibold' : 'text-amber-200 font-semibold'}>
                {isWalking ? 'Walk 0m' : `+${formatAglDistance(snap.agl)}`}
              </span>
              <span className="hidden lg:inline text-slate-400">
                · {poleDistKm.toLocaleString('en-US')} km N.P.
              </span>
            </span>

            <span className="hidden md:inline font-mono-tabular text-emerald-300 whitespace-nowrap">
              {localSolar}
            </span>

            <span className="hidden lg:inline font-mono-tabular text-sky-300 whitespace-nowrap">
              {snap.compassHeading}
            </span>

            <button
              type="button"
              title={telemetryExpanded ? 'Hide extra telemetry' : 'Show full atmospheric & solar telemetry'}
              onClick={(e) => {
                setTelemetryExpanded((p) => !p);
                blurOnDone(e);
              }}
              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0"
            >
              {telemetryExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              title="Minimize top bar"
              aria-label="Hide Top Bar"
              onClick={(e) => {
                onHide();
                blurOnDone(e);
              }}
              className="p-0.5 rounded-full bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Expanded Telemetry Popover */}
          {telemetryExpanded && (
            <div className="mt-1.5 w-[min(330px,calc(100vw-20px))] bg-[#0a101d]/94 backdrop-blur-md border border-slate-400/25 rounded-xl p-3 shadow-2xl space-y-2 text-[11px] text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 font-bold text-sm text-amber-200 truncate">
                  {renderWeatherIcon(wx, snap.obsSunAlt, 'w-4 h-4')}
                  <span className="truncate">{snap.obsLocationLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleEyeView();
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-semibold cursor-pointer shrink-0 ${
                    snap.eyeView
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-amber-500/20 text-amber-200 border-amber-400/55 hover:bg-amber-500/35'
                  }`}
                >
                  <LighthouseIcon className="w-3.5 h-3.5" />
                  {snap.eyeView ? 'Lighthouse On' : 'Lighthouse View'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono-tabular text-[10.5px]">
                <div className="inline-flex items-center gap-1">
                  <Mountain className="w-3 h-3 text-sky-300 shrink-0" />
                  <span>Ground {groundRounded.toLocaleString('en-US')} m</span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>{localSolar} · {daylightLabel}</span>
                </div>
                {wx.windKmh !== null && wx.windDirDeg !== null && (
                  <div className="inline-flex items-center gap-1">
                    <Wind className="w-3 h-3 text-sky-300 shrink-0" />
                    <span>{Math.round(wx.windKmh)} km/h {degToCompass(wx.windDirDeg)}</span>
                  </div>
                )}
                {wx.humidityPct !== null && wx.pressureHpa !== null && (
                  <div className="inline-flex items-center gap-1">
                    <Droplets className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>{Math.round(wx.humidityPct)}% · {Math.round(wx.pressureHpa)} hPa</span>
                  </div>
                )}
                <div className="inline-flex items-center gap-1">
                  <Compass className="w-3 h-3 text-sky-300 shrink-0" />
                  <span>{poleDistKm.toLocaleString('en-US')} km N. Pole</span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>{isWalking ? 'Walking (0m)' : `+${formatAglDistance(snap.agl)} AGL`}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-slate-700/55 text-[10px] font-mono-tabular text-slate-400">
                <span>{latStr}, {lonStr} · ☉ {Math.round(snap.obsSunAlt)}° · ☾ {Math.round(snap.obsMoonAlt)}°</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" />
                  {utcFmt.dateDisplay}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Fast 1-Click Viewpoint & Inspect Strip */}
      <div className="flex flex-col items-center gap-1">
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1 bg-[#0a101d]/86 backdrop-blur-md border border-slate-400/20 rounded-full shadow-lg max-w-full overflow-x-auto no-scrollbar text-[10.5px]"
        >
          {/* Fast Viewpoints */}
          <span className="hidden lg:inline-flex items-center gap-1 px-1 text-[9.5px] uppercase tracking-wider font-semibold text-slate-400 shrink-0">
            <Eye className="w-3 h-3 text-sky-300" />
            Views
          </span>

          <button
            type="button"
            title="Enter or exit first-person Lighthouse View (On/Off)"
            onClick={(e) => {
              onToggleEyeView();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              snap.eyeView
                ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/55 hover:bg-amber-500/35'
            }`}
          >
            <LighthouseIcon className="w-3 h-3 shrink-0" />
            <span>Lighthouse</span>
          </button>

          {FAST_ALTITUDE_PRESETS.map((p) => {
            const active =
              p.id === 'localDetail'
                ? snap.localGround.active || (snap.eyeView && snap.agl <= 40 && snap.agl > 0)
                : snap.eyeView && Math.abs(snap.agl - p.agl) <= Math.max(15, p.agl * 0.12);
            const IconEl =
              p.icon === 'hd'
                ? Sparkles
                : p.icon === 'walk'
                  ? Footprints
                  : p.icon === 'plane'
                    ? Plane
                    : Satellite;
            return (
              <button
                key={p.id}
                type="button"
                title={p.title}
                onClick={(e) => {
                  onToggleEyeAltitudePreset(p.id);
                  blurOnDone(e);
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-500/85 border-sky-300 text-white'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400/70 hover:text-white'
                }`}
              >
                <IconEl className="w-3 h-3 shrink-0" />
                <span>{p.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            title="Toggle Flat Earth Disk / 3D Globe (On/Off)"
            onClick={(e) => {
              onToggleGlobe();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              snap.globeMode
                ? 'bg-indigo-500/85 border-indigo-300 text-white'
                : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-indigo-400/70'
            }`}
          >
            <Globe2 className="w-3 h-3 shrink-0" />
            <span>{snap.globeMode ? '3D Globe' : 'Disk'}</span>
          </button>

          <button
            type="button"
            title="Flip disk upside down to inspect underside seabed relief & telecom cables"
            onClick={(e) => {
              onToggleFlip();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isFlipped
                ? 'bg-cyan-600/85 border-cyan-300 text-white'
                : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-cyan-400/70'
            }`}
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span>Flip</span>
          </button>

          <button
            type="button"
            title="Overhead Top View"
            onClick={(e) => {
              onCameraPresetView('top');
              blurOnDone(e);
            }}
            className="px-2 py-0.5 rounded-full border bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400/70 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Top
          </button>

          <button
            type="button"
            title="Tilted Horizon View"
            onClick={(e) => {
              onCameraPresetView('tilt');
              blurOnDone(e);
            }}
            className="px-2 py-0.5 rounded-full border bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-sky-400/70 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tilt
          </button>

          <span aria-hidden="true" className="w-px h-3.5 bg-slate-700/90 mx-0.5 shrink-0" />

          {/* Fast Inspect Modes */}
          <span className="hidden lg:inline-flex items-center gap-1 px-1 text-[9.5px] uppercase tracking-wider font-semibold text-slate-400 shrink-0">
            <Layers className="w-3 h-3 text-emerald-300" />
            Inspect
          </span>

          {FAST_INSPECT_MODES.map((m) => {
            const active = snap.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                title={m.title}
                onClick={(e) => {
                  onToggleMode(m.id);
                  blurOnDone(e);
                }}
                className={`px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                    : 'bg-slate-800/80 border-slate-600/50 text-slate-200 hover:border-emerald-400/70 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Center Ruler Readout when active */}
        <RulerHud
          ruler={snap.ruler}
          onUndo={onUndoRuler}
          onFinishPlacing={onFinishRulerPlacing}
          onClear={onClearRuler}
        />
      </div>
    </header>
  );
};
