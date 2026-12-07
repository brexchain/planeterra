import React from 'react';
import {
  Anchor,
  CalendarClock,
  ChevronDown,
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
  MapPin,
  Moon,
  Mountain,
  Navigation,
  Orbit,
  Plane,
  RefreshCw,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { LIDAR_ARCHAEOLOGY_SITES } from '../data/lidarSites';
import { CITIES_BY_CONTINENT, PEAKS, TRENCHES } from '../data/places';
import { EARTH_RADIUS_KM, formatSimUtc } from '../engine/astronomy';
import { useSwipeAway } from '../hooks/useSwipeAway';
import {
  EngineSnapshot,
  EyeAltitudePreset,
  ObsWeatherInfo,
  TerrainMode,
} from '../types/earth';
import { PWAInstallButton } from './PWAInstallButton';
import { RulerHud } from './RulerHud';

interface MainInspectionBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  drawerOpen: boolean;
  flightHudOpen: boolean;
  yachtHudOpen: boolean;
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
  onSelectEyeAltitudePreset: (preset: EyeAltitudePreset) => void;
  onToggleFlightHud: () => void;
  onToggleYachtHud: () => void;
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

const EYE_ALT_PRESETS: Array<{
  id: EyeAltitudePreset;
  label: string;
  title: string;
  agl: number;
}> = [
  {
    id: 'localDetail',
    label: 'Ground HD',
    title: 'Most Detailed Local Ground View (~28 m Terrain, Mountains, Rivers & Offline)',
    agl: 28,
  },
  { id: 'ground', label: 'Walk 0m', title: 'Ground Walk (0 m AGL, terrain-hugging)', agl: 0 },
  { id: 'lighthouse', label: '1 km', title: 'Lighthouse View (1,000 m AGL)', agl: 1000 },
  { id: 'airliner', label: 'Plane 10 km', title: 'Airliner Cruise Altitude (10 km AGL)', agl: 10000 },
  { id: 'iss', label: 'ISS 400 km', title: 'ISS Orbital View (400 km AGL)', agl: 400000 },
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

function renderWeatherIcon(wx: ObsWeatherInfo, sunAlt: number, sizeClass = 'w-5 h-5') {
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
  drawerOpen,
  flightHudOpen,
  yachtHudOpen,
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
  onSelectEyeAltitudePreset,
  onToggleFlightHud,
  onToggleYachtHud,
  onToggleWeatherPanel,
  onUndoRuler,
  onFinishRulerPlacing,
  onClearRuler,
}) => {
  const utcFmt = formatSimUtc(snap.simTimeMs);
  const datePart = utcFmt.dateDisplay;
  const timePart = utcFmt.timeDisplay;
  const groundRounded = Math.round(snap.obsGroundAlt);
  const localSolar = formatLocalSolarTime(snap.simTimeMs, snap.obsLon);
  const daylightLabel = describeDaylight(snap.obsSunAlt, snap.obsSunDayMin, snap.obsSunDayMax);
  const poleDistKm = Math.round(((90 - snap.obsLat) / 180) * Math.PI * EARTH_RADIUS_KM);
  const latStr = `${Math.abs(snap.obsLat).toFixed(2)}°${snap.obsLat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(snap.obsLon).toFixed(2)}°${snap.obsLon >= 0 ? 'E' : 'W'}`;
  const isWalking = snap.agl <= 50;
  const wx = snap.obsWeather;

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
          className="inline-flex items-center gap-2 px-3 py-1 bg-[#0a1120]/85 border border-slate-400/25 rounded-full text-[11px] text-slate-200 hover:border-sky-400/60 shadow-lg pointer-events-auto cursor-pointer whitespace-nowrap"
        >
          <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs font-bold text-amber-200 max-w-[150px] truncate">
            {snap.obsLocationLabel}
          </span>
          {wx.tempC !== null && (
            <>
              {renderWeatherIcon(wx, snap.obsSunAlt, 'w-3.5 h-3.5')}
              <span className="font-mono-tabular font-semibold text-white">
                {wx.tempC.toFixed(1)}°C
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono-tabular text-sky-200">
            {groundRounded.toLocaleString('en-US')} m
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
      <div
        style={swipeStyle}
        {...swipeProps}
        className="relative w-fit max-w-full bg-[#0a1120]/88 border border-slate-400/20 rounded-xl px-3 sm:px-3.5 py-2 shadow-xl pointer-events-auto flex flex-col items-center gap-1.5 touch-pan-y"
        onPointerDown={(e) => {
          e.stopPropagation();
          swipeProps.onPointerDown(e);
        }}
      >
        <button
          type="button"
          title="Close top bar (or swipe left/right)"
          aria-label="Close Main Inspection Bar"
          onClick={(e) => {
            onHide();
            blurOnDone(e);
          }}
          className="absolute top-2 right-2 z-10 inline-flex items-center justify-center p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Row 1: Large Place Title + Live Weather Icon & Temp + Key Atmospheric Telemetry */}
        <div
          data-swipe-handle
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-slate-200 w-full pr-8 cursor-grab active:cursor-grabbing"
        >
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-base sm:text-lg font-bold tracking-tight text-amber-200 truncate max-w-[230px] sm:max-w-[300px]">
              {snap.obsLocationLabel}
            </span>
          </div>

          <span aria-hidden="true" className="text-slate-600">·</span>

          <div
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
            title={wx.wmoLabel}
          >
            {renderWeatherIcon(wx, snap.obsSunAlt, 'w-5 h-5')}
            {wx.status === 'loading' && wx.tempC === null ? (
              <span className="text-xs text-slate-400">Weather…</span>
            ) : wx.tempC !== null ? (
              <>
                <span className="text-sm sm:text-base font-mono-tabular font-bold text-white">
                  {wx.tempC.toFixed(1)}°C
                </span>
                <span className="text-xs text-sky-200 font-medium">{wx.wmoLabel}</span>
              </>
            ) : (
              <span className="text-xs text-slate-400">{wx.wmoLabel}</span>
            )}
          </div>

          {wx.windKmh !== null && wx.windDirDeg !== null && (
            <>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-tabular text-slate-300 whitespace-nowrap">
                <Wind className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                {Math.round(wx.windKmh)} km/h {degToCompass(wx.windDirDeg)}
              </span>
            </>
          )}

          {wx.humidityPct !== null && wx.pressureHpa !== null && (
            <>
              <span aria-hidden="true" className="text-slate-600 hidden md:inline">·</span>
              <span className="hidden md:inline-flex items-center gap-2 text-xs font-mono-tabular text-slate-300 whitespace-nowrap">
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-cyan-300 shrink-0" />
                  {Math.round(wx.humidityPct)}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-slate-400 shrink-0" />
                  {Math.round(wx.pressureHpa)} hPa
                </span>
              </span>
            </>
          )}
        </div>

        {/* Row 1b: Ground Elevation, NPC Mode, Local Solar Time, Sun/Moon & North Pole Distance */}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-300 w-full">
          <span className="font-mono-tabular text-slate-300 whitespace-nowrap">
            {latStr}, {lonStr}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap">
            <Mountain className="w-3 h-3 text-sky-300 shrink-0" />
            <span className="text-slate-200">
              Ground {groundRounded.toLocaleString('en-US')} m
            </span>
            <span aria-hidden="true" className="text-slate-600">/</span>
            <span className={isWalking ? 'text-emerald-300 font-medium' : 'text-amber-300 font-medium'}>
              {isWalking ? 'Walking (0 m AGL)' : `Flying +${formatAglDistance(snap.agl)}`}
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-200 whitespace-nowrap">
            <Clock className="w-3 h-3 text-amber-300 shrink-0" />
            Local {localSolar} ({daylightLabel})
          </span>
          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
          <span className="hidden sm:inline-flex items-center gap-1 font-mono-tabular text-sky-200 whitespace-nowrap">
            <Compass className="w-3 h-3 text-sky-300 shrink-0" />
            {poleDistKm.toLocaleString('en-US')} km from N. Pole
          </span>
          <span aria-hidden="true" className="text-slate-600 hidden lg:inline">·</span>
          <span className="hidden lg:inline-flex items-center gap-1 font-mono-tabular text-slate-300 whitespace-nowrap">
            ☉ {Math.round(snap.obsSunAlt)}° · ☾ {Math.round(snap.obsMoonAlt)}°
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-400 whitespace-nowrap">
            <CalendarClock className="w-3 h-3 text-slate-400 shrink-0" />
            {datePart} · {timePart}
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

        {/* Row 3: Projection, Camera, Fast Altitude Views (Walk 0m / 1 km / Plane 10 km / ISS 400 km) + Place Select */}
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
            onClick={(e) => {
              onToggleEyeView();
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
              snap.eyeView
                ? 'bg-emerald-600 text-white border-emerald-400'
                : 'bg-slate-800/75 text-slate-200 border-slate-600/40 hover:border-emerald-400/60'
            }`}
          >
            {snap.eyeView ? 'Orbit' : 'Eye View'}
          </button>

          {/* Fast Eye-View Altitude Presets + Ground HD */}
          <div className="inline-flex flex-wrap items-center gap-0.5 p-0.5 bg-slate-900/90 border border-slate-700/60 rounded-md">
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
                  onClick={(e) => {
                    onSelectEyeAltitudePreset(p.id);
                    blurOnDone(e);
                  }}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? p.id === 'localDetail'
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'bg-amber-500/90 text-slate-950 font-semibold'
                      : p.id === 'localDetail'
                        ? 'text-emerald-300 hover:text-white hover:bg-emerald-900/50'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {p.id === 'localDetail' && <Mountain className="w-3 h-3" />}
                  {p.id === 'ground' && <Footprints className="w-3 h-3" />}
                  {p.id === 'lighthouse' && <Navigation className="w-3 h-3" />}
                  {p.id === 'airliner' && <Plane className="w-3 h-3" />}
                  {p.id === 'iss' && <Orbit className="w-3 h-3" />}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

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
            title="Toggle World-Record Yacht Routes & Bow Ride"
            onClick={(e) => {
              onToggleYachtHud();
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
              yachtHudOpen || snap.layers.yachtRoutes || snap.yacht.bowView
                ? 'bg-teal-600/90 text-white border-teal-400'
                : 'bg-slate-800/75 text-teal-200 border-teal-500/40 hover:border-teal-400'
            }`}
          >
            <Anchor className="w-3 h-3" />
            {snap.yacht.bowView ? 'Bow Ride' : 'Yachts'}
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

          <PWAInstallButton compact />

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
            className="max-w-[220px] bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded-md px-2 py-0.5 text-[11px] focus:outline-none focus:border-amber-400 cursor-pointer truncate"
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

        {/* Row 4 (Shown in Eye View or Ground Detail HD): Movement & Elevation Guidance */}
        {(snap.eyeView || snap.localGround.active) && (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 pt-1 border-t border-amber-400/20 w-full text-[11px] text-amber-200/95">
            <span className="font-semibold">
              {snap.localGround.active
                ? `Ground Detail HD (~${snap.localGround.resolutionM} m) · ${snap.localGround.features.length} local peaks, rivers & landmarks`
                : isWalking
                  ? `Lighthouse NPC ahead · Walking on terrain (${groundRounded.toLocaleString('en-US')} m)`
                  : `Lighthouse NPC ahead · Flying ${formatAglDistance(snap.agl)} above ${groundRounded.toLocaleString('en-US')} m terrain`}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-300">
              {snap.localGround.active
                ? 'Drag to look · WASD / Thumb Pad walk · R/F eye height · Tap badge to inspect'
                : 'WASD / Arrow keys move NPC · Shift = 3× speed · Drag to look · Scroll to zoom'}
            </span>
          </div>
        )}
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

