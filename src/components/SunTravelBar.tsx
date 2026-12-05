import React from 'react';
import { Compass, FastForward, Pause, Play, Rewind, Square, Sun } from 'lucide-react';
import { EngineSnapshot, RideSpeedMode } from '../types/earth';

interface SunTravelBarProps {
  snap: EngineSnapshot;
  onStartRide: (mode: Exclude<RideSpeedMode, null>) => void;
  onStopRide: () => void;
  onChangeSpeed: (val: string) => void;
  onJumpHours: (hours: number) => void;
  onNow: () => void;
  onDayOfYear: (doy: number) => void;
  onSeason: (s: 'mar' | 'jun' | 'sep' | 'dec') => void;
}

export const SunTravelBar: React.FC<SunTravelBarProps> = ({
  snap,
  onStartRide,
  onStopRide,
  onChangeSpeed,
  onJumpHours,
  onNow,
  onDayOfYear,
  onSeason,
}) => {
  const utcStr = new Date(snap.simTimeMs).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  return (
    <div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(880px,calc(100vw-24px))] bg-[#0a1120]/92 border border-slate-400/20 rounded-xl px-4 py-2.5 shadow-2xl pointer-events-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Top row: Sun Ride + Time controls + UTC telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 mr-1 whitespace-nowrap">
            <Sun className="w-3.5 h-3.5" />
            Sun Travel
          </span>
          <button
            type="button"
            onClick={(e) => {
              onStartRide('real');
              blurOnDone(e);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.ride === 'day'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
            }`}
          >
            1 Day / 30s
          </button>
          <button
            type="button"
            onClick={(e) => {
              onStartRide('ana');
              blurOnDone(e);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              snap.ride === 'ana'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/60'
            }`}
          >
            Analemma
          </button>
          {snap.ride && (
            <button
              type="button"
              onClick={(e) => {
                onStopRide();
                blurOnDone(e);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-500/90 text-white border border-rose-400 hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop
            </button>
          )}
        </div>

        {/* Speed & Hour step controls */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Simulation speed"
            value={snap.speedValue}
            onChange={(e) => {
              onChangeSpeed(e.target.value);
              e.currentTarget.blur();
            }}
            className="bg-slate-900/90 text-slate-100 text-xs border border-slate-600/50 rounded-md px-2 py-1 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="0">Paused</option>
            <option value="1">Real time (1×)</option>
            <option value="60">1 min / s</option>
            <option value="3600">1 hour / s</option>
            <option value="2880">1 day / 30s</option>
            <option value="86400">1 day / s</option>
            <option value="2592000">30 days / s</option>
            <option value="ana">Analemma step</option>
          </select>

          <button
            type="button"
            title="Jump back 6 hours"
            onClick={(e) => {
              onJumpHours(-6);
              blurOnDone(e);
            }}
            className="inline-flex items-center gap-0.5 px-2 py-1 text-xs bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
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
            className="px-2 py-1 text-xs font-medium bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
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
            className="inline-flex items-center gap-0.5 px-2 py-1 text-xs bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            +6h
            <FastForward className="w-3 h-3" />
          </button>
        </div>

        {/* Unboxed tabular solar status */}
        <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-tabular whitespace-nowrap">
          <span>{utcStr}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-amber-300">
            ☀ {snap.obsSunAlt.toFixed(1)}° alt · {snap.obsSunAz.toFixed(0)}° az
          </span>
        </div>
      </div>

      {/* Bottom row: Day-of-Year scrubber + Equinox/Solstice shortcuts */}
      <div className="mt-2 pt-2 border-t border-slate-400/15 flex flex-wrap items-center gap-3">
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
    </div>
  );
};
