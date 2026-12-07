import React from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  FastForward,
  Gauge,
  Moon,
  Pause,
  Play,
  Rewind,
  Square,
  Sun,
  X,
} from 'lucide-react';
import {
  formatSimUtc,
  formatTimeSpeedLabel,
  ratioFromWarpSpeed,
  warpSpeedFromRatio,
} from '../engine/astronomy';
import { useSwipeAway } from '../hooks/useSwipeAway';
import { EngineSnapshot, RideSpeedMode } from '../types/earth';

export type CelestialMotionKind =
  | 'sunDay'
  | 'moonCycle'
  | 'tropicsYear'
  | 'causticDance'
  | 'sarosMultiYear';

interface SunTravelBarProps {
  snap: EngineSnapshot;
  visible: boolean;
  minimized: boolean;
  onToggleMinimize: () => void;
  onShow: () => void;
  onHide: () => void;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onToggleSunMoon: (enabled: boolean) => void;
  onToggleSecondSun: (enabled: boolean) => void;
  onChangeSpeed: (val: string) => void;
  onSetTimeWarpSpeed: (speedMag: number, dir?: 1 | -1) => void;
  onSetTimePlayback: (action: 'play' | 'pause' | 'reverse') => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
}

const PRESET_SPEED_VALUES = new Set([
  '0',
  '1',
  '60',
  '3600',
  '2880',
  '86400',
  '2592000',
  '31536000',
  '315576000',
  '3155760000',
  '31557600000',
  'ana',
]);

export const SunTravelBar: React.FC<SunTravelBarProps> = ({
  snap,
  visible,
  minimized,
  onToggleMinimize,
  onShow,
  onHide,
  onStartRide,
  onStopRide,
  onToggleSunMoon,
  onToggleSecondSun,
  onChangeSpeed,
  onSetTimeWarpSpeed,
  onSetTimePlayback,
  onJumpHours,
  onJumpYears,
  onSetYearDate,
  onStartCelestialMotion,
  onNow,
  onDayOfYear,
  onSeason,
}) => {
  const { swipeProps, swipeStyle } = useSwipeAway({
    direction: 'eitherX',
    onDismiss: onHide,
    threshold: 56,
    disabled: !visible,
  });

  if (!visible) {
    return (
      <div
        className="hidden md:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          title="Show Sun Travel & Timeline Bar"
          onClick={(e) => {
            onShow();
            (e.currentTarget as HTMLElement).blur();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0a1120]/80 backdrop-blur-sm border border-amber-400/35 rounded-full text-[11px] font-semibold text-amber-200 hover:border-amber-300 shadow-xl cursor-pointer"
        >
          <Sun className="w-3.5 h-3.5 text-amber-300" />
          <span>Sun Travel</span>
          <ChevronUp className="w-3.5 h-3.5 text-amber-300" />
        </button>
      </div>
    );
  }

  const utcFmt = formatSimUtc(snap.simTimeMs);
  const curYear = utcFmt.year;
  const clampedYear = Math.max(1950, Math.min(2050, curYear));
  const isPaused = snap.speedValue === '0';
  const isAnalemma = snap.speedValue === 'ana';
  const isPlayingForward = !isPaused && snap.timeDir > 0;
  const isPlayingReverse = !isPaused && snap.timeDir < 0;
  const warpSliderVal = Math.round(ratioFromWarpSpeed(snap.timeSpeedMag) * 1000);
  const speedBadge = formatTimeSpeedLabel(snap.timeSpeed, snap.timeDir, isAnalemma);

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <div
      style={swipeStyle}
      {...swipeProps}
      className="fixed bottom-[66px] md:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1040px,calc(100vw-16px))] md:w-[min(1040px,calc(100vw-24px))] max-h-[48vh] overflow-y-auto drawer-scroll bg-[#0a1120]/84 backdrop-blur-sm border border-slate-400/20 rounded-xl px-3 sm:px-3.5 py-2 shadow-2xl pointer-events-auto touch-pan-y"
      onPointerDown={(e) => {
        e.stopPropagation();
        swipeProps.onPointerDown(e);
      }}
    >
      {/* Upper-Right Corner: Minimize & Red Close (X) */}
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1 font-sans">
        <button
          type="button"
          title={minimized ? 'Expand full timeline' : 'Minimize to single bar'}
          onClick={(e) => {
            onToggleMinimize();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10.5px] bg-slate-800/85 text-slate-200 border border-slate-600/50 rounded hover:border-sky-400 cursor-pointer"
        >
          {minimized ? (
            <>
              <ChevronUp className="w-3 h-3" />
              Expand
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              Min
            </>
          )}
        </button>
        <button
          type="button"
          title="Close Sun Travel bar (recall via Navigator or Right-Click)"
          aria-label="Close Sun Travel bar"
          onClick={(e) => {
            onHide();
            blurOnDone(e);
          }}
          className="inline-flex items-center justify-center p-1 text-[10.5px] bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white rounded-md cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 1: Sun Travel Transport (Sun & Moon On/Off + Reverse / Pause / Play) + Ride Presets + UTC Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2 pr-[86px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 mr-0.5 whitespace-nowrap">
            <Sun className="w-3.5 h-3.5" />
            Sun Travel
          </span>

          {/* Sun & Moon Bodies On/Off Button */}
          <button
            type="button"
            title={
              snap.layers.sunMoon
                ? 'Hide Sun & Moon bodies on the map'
                : 'Show Sun & Moon bodies on the map'
            }
            aria-pressed={snap.layers.sunMoon}
            onClick={(e) => {
              onToggleSunMoon(!snap.layers.sunMoon);
              blurOnDone(e);
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.layers.sunMoon
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/75 hover:bg-amber-500/30'
                : 'bg-slate-900/85 text-slate-400 border-slate-600/60 hover:text-slate-200 hover:border-slate-400'
            }`}
          >
            <Sun className="w-3 h-3 text-amber-300" />
            <Moon className="w-3 h-3 text-indigo-300" />
            <span>{snap.layers.sunMoon ? 'Sun & Moon On' : 'Sun & Moon Off'}</span>
          </button>

          {/* Prominent Reverse / Pause / Play Transport Controls */}
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900/90 border border-slate-600/50">
            <button
              type="button"
              title="Play backwards in time"
              aria-label="Play backwards"
              onClick={(e) => {
                onSetTimePlayback('reverse');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isPlayingReverse
                  ? 'bg-indigo-500 text-white border-indigo-300 shadow'
                  : 'bg-slate-800/80 text-indigo-200 border-transparent hover:border-indigo-400/60'
              }`}
            >
              <Rewind className="w-3 h-3" />
              Rev
            </button>
            <button
              type="button"
              title="Pause sun and moon simulation"
              aria-label="Pause simulation"
              onClick={(e) => {
                onSetTimePlayback('pause');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isPaused
                  ? 'bg-rose-600 text-white border-rose-300 shadow'
                  : 'bg-slate-800/80 text-slate-200 border-transparent hover:border-rose-400/60'
              }`}
            >
              <Pause className="w-3 h-3" />
              Pause
            </button>
            <button
              type="button"
              title="Play forward in time"
              aria-label="Play forward"
              onClick={(e) => {
                onSetTimePlayback('play');
                blurOnDone(e);
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isPlayingForward
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                  : 'bg-slate-800/80 text-emerald-200 border-transparent hover:border-emerald-400/60'
              }`}
            >
              <Play className="w-3 h-3" />
              Play
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              onStartRide('real');
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.ride === 'real'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
            }`}
          >
            1× Ride
          </button>
          <button
            type="button"
            onClick={(e) => {
              onStartRide('day');
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.ride === 'day'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
            }`}
          >
            1d/30s Ride
          </button>
          <button
            type="button"
            onClick={(e) => {
              onStartRide('ana');
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.ride === 'ana'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
            }`}
          >
            Analemma
          </button>
          <button
            type="button"
            title="Show 2nd Sun caustic cusp & nephroid across the main 3D disk"
            onClick={(e) => {
              onToggleSecondSun(!snap.layers.secondSunCusp);
              blurOnDone(e);
            }}
            className={`px-2 py-0.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.layers.secondSunCusp
                ? 'bg-yellow-400/25 text-yellow-200 border-yellow-300/75 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-yellow-400/60'
            }`}
          >
            Cusp 2nd Sun
          </button>
          {snap.ride && (
            <button
              type="button"
              onClick={(e) => {
                onStopRide();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-md bg-rose-500/90 text-white border border-rose-400 hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop
            </button>
          )}
        </div>

        {/* Step Jumps + UTC + Sun Alt */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 font-mono-tabular whitespace-nowrap">
          <div className="flex items-center gap-1 font-sans">
            <button
              type="button"
              title="Jump back 6 hours"
              onClick={(e) => {
                onJumpHours(-6);
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Rewind className="w-3 h-3" />
              6h
            </button>
            <button
              type="button"
              onClick={(e) => {
                onNow();
                blurOnDone(e);
              }}
              className="px-2 py-0.5 text-[11px] font-medium bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Now
            </button>
            <button
              type="button"
              title="Jump forward 6 hours"
              onClick={(e) => {
                onJumpHours(6);
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              +6h
              <FastForward className="w-3 h-3" />
            </button>
          </div>

          <span>{utcFmt.fullUtc}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-amber-300">
            ☀ {snap.obsSunAlt.toFixed(1)}° alt
          </span>
        </div>
      </div>

      {/* Row 2: Warp Speed Slider (1h/s -> 1,000y/s) + Quick Speed Presets */}
      {!minimized && (
        <>
          <div className="mt-1.5 pt-1.5 border-t border-slate-400/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <span className="inline-flex items-center gap-1 text-sky-300 font-semibold whitespace-nowrap">
                <Gauge className="w-3.5 h-3.5" />
                Speed
              </span>
              <span className="text-[10px] font-mono-tabular text-slate-400 whitespace-nowrap">
                1h/s
              </span>
              <input
                type="range"
                aria-label="Time warp speed slider from 1 hour per second to 1000 years per second"
                min={0}
                max={1000}
                step={1}
                value={warpSliderVal}
                onChange={(e) => {
                  const mag = warpSpeedFromRatio(Number(e.target.value) / 1000);
                  onSetTimeWarpSpeed(mag);
                }}
                onPointerUp={blurOnDone}
                className="w-full accent-sky-400 cursor-pointer h-1.5"
              />
              <span className="text-[10px] font-mono-tabular text-amber-300 whitespace-nowrap">
                1,000y/s
              </span>
              <span
                className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tabular font-semibold whitespace-nowrap ${
                  isPaused
                    ? 'bg-rose-950/60 border-rose-400/50 text-rose-200'
                    : isPlayingReverse
                      ? 'bg-indigo-950/70 border-indigo-400/60 text-indigo-200'
                      : 'bg-sky-950/70 border-sky-400/60 text-sky-200'
                }`}
              >
                {speedBadge}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['3600', '1h/s'],
                  ['86400', '1d/s'],
                  ['2592000', '30d/s'],
                  ['31536000', '1y/s'],
                  ['315576000', '10y/s'],
                  ['3155760000', '100y/s'],
                  ['31557600000', '1000y/s'],
                ] as const
              ).map(([val, lbl]) => {
                const active =
                  !isPaused && Math.abs(snap.timeSpeed) === Number(val);
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={(e) => {
                      onSetTimeWarpSpeed(Number(val));
                      blurOnDone(e);
                    }}
                    className={`px-1.5 py-0.5 text-[10.5px] font-mono-tabular rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-500/85 text-white border-sky-400 font-semibold'
                        : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-sky-400/60'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}

              <select
                aria-label="Simulation speed preset"
                value={
                  PRESET_SPEED_VALUES.has(String(Math.abs(Number(snap.speedValue)))) ||
                  snap.speedValue === '0' ||
                  snap.speedValue === 'ana'
                    ? snap.speedValue === '0' || snap.speedValue === 'ana'
                      ? snap.speedValue
                      : String(Math.abs(Number(snap.speedValue)))
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    const v = e.target.value;
                    if (v === '0') {
                      onSetTimePlayback('pause');
                    } else if (v === 'ana') {
                      onChangeSpeed('ana');
                    } else {
                      onSetTimeWarpSpeed(Number(v));
                    }
                  }
                  e.currentTarget.blur();
                }}
                className="bg-slate-900/90 text-slate-100 text-[10.5px] border border-slate-600/50 rounded-md px-1.5 py-0.5 focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value="0">Paused</option>
                <option value="1">Real time (1×)</option>
                <option value="60">1 min / s</option>
                <option value="3600">1 hour / s</option>
                <option value="2880">1 day / 30s</option>
                <option value="86400">1 day / s</option>
                <option value="2592000">30 days / s</option>
                <option value="31536000">1 year / s</option>
                <option value="315576000">10 years / s</option>
                <option value="3155760000">100 years / s</option>
                <option value="31557600000">1,000 years / s</option>
                <option value="ana">Analemma step</option>
                {!PRESET_SPEED_VALUES.has(String(Math.abs(Number(snap.speedValue)))) &&
                  snap.speedValue !== '0' &&
                  snap.speedValue !== 'ana' && (
                    <option value="custom">{speedBadge}</option>
                  )}
              </select>
            </div>
          </div>

          {/* Row 3: Multi-Year Date Timeline + Sun & Moon Movements */}
          <div className="mt-1.5 pt-1.5 border-t border-slate-400/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-sky-300 font-semibold whitespace-nowrap">
                <Calendar className="w-3 h-3" />
                Timeline
              </span>
              <button
                type="button"
                onClick={(e) => {
                  onJumpYears(-1);
                  blurOnDone(e);
                }}
                className="px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-sky-400 font-mono-tabular cursor-pointer"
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
                className="bg-slate-900/90 text-slate-100 border border-slate-600/50 rounded px-1.5 py-0.5 text-[11px] font-mono-tabular focus:outline-none focus:border-amber-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={(e) => {
                  onJumpYears(1);
                  blurOnDone(e);
                }}
                className="px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-sky-400 font-mono-tabular cursor-pointer"
              >
                +1y
              </button>
              <div className="flex items-center gap-1.5 w-[135px]">
                <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">{curYear}</span>
                <input
                  type="range"
                  aria-label="Timeline year slider"
                  min={1950}
                  max={2050}
                  value={clampedYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    onSetYearDate(`${yr}-${utcFmt.inputDateValue.slice(5)}`);
                  }}
                  onPointerUp={blurOnDone}
                  className="w-full accent-sky-400 cursor-pointer h-1.5"
                />
              </div>
            </div>

            {/* Animated Sun & Moon Movements */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="inline-flex items-center gap-1 text-indigo-300 font-semibold mr-0.5 whitespace-nowrap">
                <Moon className="w-3 h-3" />
                Movements
              </span>
              {(
                [
                  ['sunDay', 'Sun Day Sweep'],
                  ['moonCycle', 'Moon 29.5d Cycle'],
                  ['tropicsYear', 'Tropics / Analemma'],
                  ['sarosMultiYear', 'Multi-Year Drift'],
                ] as const
              ).map(([kind, lbl]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={(e) => {
                    onStartCelestialMotion(kind);
                    blurOnDone(e);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-600/50 text-slate-200 hover:border-indigo-400 hover:text-indigo-100 cursor-pointer whitespace-nowrap"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Row 4: Day-of-Year Scrubber + Solstice/Equinox */}
          <div className="mt-1.5 pt-1.5 border-t border-slate-400/15 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <span className="text-[11px] text-slate-400 whitespace-nowrap font-mono-tabular">
                Day {snap.dayOfYear}/365
              </span>
              <input
                type="range"
                aria-label="Day of year"
                min={1}
                max={365}
                value={snap.dayOfYear}
                onChange={(e) => onDayOfYear(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full accent-amber-400 cursor-pointer h-1.5"
              />
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  ['mar', 'Mar Equinox'],
                  ['jun', 'Cancer ☀'],
                  ['sep', 'Sep Equinox'],
                  ['dec', 'Capricorn ☀'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    onSeason(id);
                    blurOnDone(e);
                  }}
                  className="px-2 py-0.5 text-[11px] bg-slate-800/70 text-slate-300 border border-slate-600/40 rounded hover:border-amber-400/60 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-400 font-mono-tabular whitespace-nowrap">
              <Compass className="w-3 h-3 text-slate-400" />
              <span>
                {snap.obsSunDayMin > 0
                  ? '24h polar sun'
                  : snap.obsSunDayMax < 0
                    ? 'Polar night'
                    : `Today ${snap.obsSunDayMin.toFixed(0)}°…${snap.obsSunDayMax.toFixed(0)}°`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isPaused ? (
                  <span className="inline-flex items-center gap-0.5 text-rose-300">
                    <Pause className="w-2.5 h-2.5" /> Paused
                  </span>
                ) : isPlayingReverse ? (
                  <span className="inline-flex items-center gap-0.5 text-indigo-300">
                    <Rewind className="w-2.5 h-2.5" /> Reverse ({speedBadge})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-emerald-300">
                    <Play className="w-2.5 h-2.5" /> Running ({speedBadge})
                  </span>
                )}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

