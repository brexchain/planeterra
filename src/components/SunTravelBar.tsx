import React from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  FastForward,
  Moon,
  Pause,
  Play,
  Rewind,
  Square,
  Sun,
  X,
} from 'lucide-react';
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
  onToggleSecondSun: (enabled: boolean) => void;
  onChangeSpeed: (val: string) => void;
  onJumpHours: (hours: number) => void;
  onJumpYears: (years: number) => void;
  onSetYearDate: (isoDate: string) => void;
  onStartCelestialMotion: (kind: CelestialMotionKind) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
}

export const SunTravelBar: React.FC<SunTravelBarProps> = ({
  snap,
  visible,
  minimized,
  onToggleMinimize,
  onShow,
  onHide,
  onStartRide,
  onStopRide,
  onToggleSecondSun,
  onChangeSpeed,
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

  const dt = new Date(snap.simTimeMs);
  const dateIso = dt.toISOString().slice(0, 10);
  const utcStr = dt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const curYear = dt.getUTCFullYear();
  const clampedYear = Math.max(1950, Math.min(2050, curYear));

  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <div
      style={swipeStyle}
      {...swipeProps}
      className="fixed bottom-[66px] md:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1020px,calc(100vw-16px))] md:w-[min(1020px,calc(100vw-24px))] max-h-[45vh] overflow-y-auto drawer-scroll bg-[#0a1120]/80 backdrop-blur-sm border border-slate-400/20 rounded-xl px-3 sm:px-3.5 py-2 shadow-2xl pointer-events-auto touch-pan-y"
      onPointerDown={(e) => {
        e.stopPropagation();
        swipeProps.onPointerDown(e);
      }}
    >
      {/* Row 1: Sun Ride + Cusp 2nd Sun + Speeds + UTC telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 mr-0.5 whitespace-nowrap">
            <Sun className="w-3.5 h-3.5" />
            Sun Travel
          </span>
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

        {/* Speed Presets + Jumps */}
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['3600', '1h/s'],
              ['86400', '1d/s'],
              ['2592000', '30d/s'],
              ['31536000', '1y/s'],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={(e) => {
                onChangeSpeed(val);
                blurOnDone(e);
              }}
              className={`px-1.5 py-0.5 text-[11px] font-mono-tabular rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                snap.speedValue === val
                  ? 'bg-sky-500/85 text-white border-sky-400 font-semibold'
                  : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-sky-400/60'
              }`}
            >
              {lbl}
            </button>
          ))}

          <select
            aria-label="Simulation speed"
            value={snap.speedValue}
            onChange={(e) => {
              onChangeSpeed(e.target.value);
              e.currentTarget.blur();
            }}
            className="bg-slate-900/90 text-slate-100 text-[11px] border border-slate-600/50 rounded-md px-1.5 py-0.5 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="0">Paused</option>
            <option value="1">Real time (1×)</option>
            <option value="60">1 min / s</option>
            <option value="3600">1 hour / s</option>
            <option value="2880">1 day / 30s</option>
            <option value="86400">1 day / s</option>
            <option value="2592000">30 days / s</option>
            <option value="31536000">1 year / s</option>
            <option value="ana">Analemma step</option>
          </select>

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

        {/* UTC + Sun Alt telemetry + Minimize / Hide buttons */}
        <div className="flex items-center gap-2 text-[11px] text-slate-300 font-mono-tabular whitespace-nowrap">
          <span>{utcStr}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-amber-300">
            ☀ {snap.obsSunAlt.toFixed(1)}° alt
          </span>
          <div className="flex items-center gap-1 ml-1 font-sans">
            <button
              type="button"
              title={minimized ? 'Expand full timeline' : 'Minimize to single bar'}
              onClick={(e) => {
                onToggleMinimize();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10.5px] bg-slate-800/75 text-slate-200 border border-slate-600/50 rounded hover:border-sky-400 cursor-pointer"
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
        </div>
      </div>

      {/* Row 2: Multi-Year Date Timeline + Sun & Moon Movements */}
      {!minimized && (
        <>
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
            value={dateIso}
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
                onSetYearDate(`${yr}-${dateIso.slice(5)}`);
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

      {/* Row 3: Day-of-Year Scrubber + Solstice/Equinox */}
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
            {snap.speedValue === '0' ? (
              <span className="inline-flex items-center gap-0.5 text-slate-400">
                <Pause className="w-2.5 h-2.5" /> Paused
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-emerald-300">
                <Play className="w-2.5 h-2.5" /> Running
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
