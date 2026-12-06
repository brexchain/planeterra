import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Cloud,
  Compass,
  Minus,
  Mountain,
  Plane,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sun,
  X,
  ZoomIn,
} from 'lucide-react';
import { useSwipeAway } from '../hooks/useSwipeAway';
import { FlipAxis } from '../types/earth';

interface NavigatorRigProps {
  visible: boolean;
  minimized: boolean;
  sunBarVisible: boolean;
  flightHudOpen: boolean;
  weatherPanelOpen: boolean;
  exaggeration: number;
  agl: number;
  flipped: boolean;
  flipDeg: number;
  flipAxis: FlipAxis;
  globeMode: boolean;
  camDist: number;
  camRotDeg: number;
  eyeView: boolean;
  onHidePanel: () => void;
  onShowPanel: () => void;
  onToggleMinimize: () => void;
  onToggleSunBar: () => void;
  onToggleFlightHud: () => void;
  onToggleWeatherPanel: () => void;
  onSetExaggeration: (v: number) => void;
  onSetAgl: (v: number) => void;
  onSetDiskFlipDeg: (deg: number) => void;
  onFlipStep: (deltaDeg: number) => void;
  onSetFlipAxis: (axis: FlipAxis) => void;
  onSetZoomDistance: (dist: number) => void;
  onZoomStep: (factor: number) => void;
  onSetDiskRotationDeg: (deg: number) => void;
  onRotateStep: (deltaDeg: number) => void;
  onResetTop: () => void;
  onVirtualKey: (code: string, down: boolean) => void;
}

const MIN_DIST = 15;
const MAX_DIST = 4500;
const LOG_SPAN = Math.log(MAX_DIST / MIN_DIST);

export const NavigatorRig: React.FC<NavigatorRigProps> = ({
  visible,
  minimized,
  sunBarVisible,
  flightHudOpen,
  weatherPanelOpen,
  exaggeration,
  agl,
  flipped,
  flipDeg,
  flipAxis,
  globeMode,
  camDist,
  camRotDeg,
  eyeView,
  onHidePanel,
  onShowPanel,
  onToggleMinimize,
  onToggleSunBar,
  onToggleFlightHud,
  onToggleWeatherPanel,
  onSetExaggeration,
  onSetAgl,
  onSetDiskFlipDeg,
  onFlipStep,
  onSetFlipAxis,
  onSetZoomDistance,
  onZoomStep,
  onSetDiskRotationDeg,
  onRotateStep,
  onResetTop,
  onVirtualKey,
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fastShift, setFastShift] = useState(false);

  const { swipeProps, swipeStyle } = useSwipeAway({
    direction: 'right',
    onDismiss: onHidePanel,
    threshold: 52,
    disabled: !visible,
  });

  // Release any held virtual keys if hidden or minimized
  useEffect(() => {
    if (!visible || minimized) {
      if (activeKey) {
        onVirtualKey(activeKey, false);
        setActiveKey(null);
      }
      if (fastShift) {
        onVirtualKey('ShiftLeft', false);
        setFastShift(false);
      }
    }
  }, [visible, minimized, activeKey, fastShift, onVirtualKey]);

  if (!visible) {
    return (
      <button
        type="button"
        title="Show Navigator Rig"
        onClick={(e) => {
          onShowPanel();
          (e.currentTarget as HTMLElement).blur();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed top-[140px] right-0 z-20 inline-flex items-center gap-1 pl-2 pr-1.5 py-2 bg-[#0a1120]/80 border border-r-0 border-sky-400/40 rounded-l-xl text-[11px] font-semibold text-sky-200 hover:border-sky-300 shadow-xl pointer-events-auto cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-sky-300" />
        <Compass className="w-3.5 h-3.5 text-sky-300" />
        <span className="hidden sm:inline">Nav</span>
      </button>
    );
  }

  const clampedDist = Math.max(MIN_DIST, Math.min(MAX_DIST, camDist || MIN_DIST));
  const sliderVal = Math.round((Math.log(clampedDist / MIN_DIST) / LOG_SPAN) * 1000);
  // Higher slider = Zoom IN (right), Lower slider = Zoom OUT (left), intuitive for users
  const zoomInSliderVal = 1000 - sliderVal;

  const handleZoomSlider = (val: number) => {
    const t = (1000 - val) / 1000;
    const targetDist = MIN_DIST * Math.exp(t * LOG_SPAN);
    onSetZoomDistance(targetDist);
  };

  const holdKey = (code: string) => {
    setActiveKey(code);
    if (fastShift) onVirtualKey('ShiftLeft', true);
    onVirtualKey(code, true);
  };

  const releaseKey = (code: string) => {
    if (activeKey === code) setActiveKey(null);
    onVirtualKey(code, false);
  };

  const approxKm = eyeView ? `${Math.round(camDist * 20)} m eye` : `~${Math.round(camDist * 20).toLocaleString('en-US')} km`;

  const normFlipDeg = ((flipDeg % 360) + 360) % 360;
  const flipFaceLabel = globeMode
    ? 'Glober lock'
    : normFlipDeg > 90 && normFlipDeg < 270
      ? 'Underside'
      : normFlipDeg === 90 || normFlipDeg === 270
        ? 'Edge-on'
        : 'Top Face';

  return (
    <section
      aria-label="Compass Navigator Controls"
      style={swipeStyle}
      {...swipeProps}
      className="fixed top-[128px] right-2 sm:right-4 z-20 w-[min(238px,calc(100vw-20px))] max-h-[calc(100vh-205px)] md:max-h-[calc(100vh-160px)] overflow-y-auto drawer-scroll bg-[#0a1120]/78 backdrop-blur-sm border border-slate-400/25 rounded-xl shadow-2xl pointer-events-auto text-xs text-slate-200 touch-pan-y"
      onPointerDown={(e) => {
        e.stopPropagation();
        swipeProps.onPointerDown(e);
      }}
    >
      {/* Header / Minimize + Swipe-away Bar */}
      <div
        data-swipe-handle
        className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/55 border-b border-slate-700/60 cursor-grab active:cursor-grabbing"
      >
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-100 text-[11.5px]">
          <Compass className="w-3.5 h-3.5 text-sky-400" />
          <span>Navigator</span>
        </div>
        <div className="flex items-center gap-1">
          {minimized && (
            <span className="font-mono-tabular text-[10px] text-amber-300">{camRotDeg}°</span>
          )}
          <button
            type="button"
            title={minimized ? 'Expand navigator controls' : 'Minimize navigator'}
            onClick={(e) => {
              onToggleMinimize();
              (e.currentTarget as HTMLElement).blur();
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-[10.5px] text-slate-300 hover:text-white hover:border-sky-400 cursor-pointer"
          >
            {minimized ? (
              <>
                <ChevronDown className="w-3 h-3" />
                Open
              </>
            ) : (
              <>
                <ChevronUp className="w-3 h-3" />
                Min
              </>
            )}
          </button>
          <button
            type="button"
            title="Close Navigator panel (or swipe right)"
            aria-label="Close Navigator panel"
            onClick={(e) => {
              onHidePanel();
              (e.currentTarget as HTMLElement).blur();
            }}
            className="inline-flex items-center p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Multi-Fold Controls Stacked One Below the Other */}
      {!minimized && (
        <div className="divide-y divide-slate-700/50">
          {/* Fold 1 (Above Zoom): Vertical Exaggeration & Lighthouse Eye Height Sliders */}
          <div className="px-3 py-2 space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                  <Mountain className="w-3 h-3 text-amber-300" />
                  Vertical Exaggeration
                </span>
                <span className="font-mono-tabular text-[10.5px] text-amber-300">{exaggeration}×</span>
              </div>
              <input
                type="range"
                aria-label="Vertical exaggeration slider"
                min={10}
                max={500}
                value={exaggeration}
                onChange={(e) => onSetExaggeration(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="font-medium text-slate-200">Lighthouse Eye Height</span>
                <span className="font-mono-tabular text-[10.5px] text-amber-300">{agl} m</span>
              </div>
              <input
                type="range"
                aria-label="Lighthouse eye height slider"
                min={0}
                max={9000}
                step={100}
                value={agl}
                onChange={(e) => onSetAgl(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>
          </div>

          {/* Fold 2: Zoom In & Out Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <ZoomIn className="w-3 h-3 text-sky-300" />
                Zoom
              </span>
              <span className="font-mono-tabular text-[10.5px] text-amber-300">{approxKm}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Zoom Out"
                onClick={(e) => {
                  onZoomStep(1.35);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Zoom distance slider"
                min={0}
                max={1000}
                value={zoomInSliderVal}
                onChange={(e) => handleZoomSlider(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-sky-400 h-1.5 cursor-pointer"
              />
              <button
                type="button"
                title="Zoom In"
                onClick={(e) => {
                  onZoomStep(0.74);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Fold 3 (Below Zoom): Flip Disk 360° Horizontal / Vertical-Screen Axis Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <RefreshCw className="w-3 h-3 text-indigo-300" />
                Flip Plate
              </span>
              <span className="font-mono-tabular text-[10.5px] text-indigo-300">
                {globeMode ? 'Glober lock' : `${normFlipDeg}° · ${flipFaceLabel}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={globeMode}
                title="Flip −45°"
                onClick={(e) => {
                  onFlipStep(-45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-indigo-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Flip plate 360 degrees"
                disabled={globeMode}
                min={0}
                max={360}
                value={normFlipDeg}
                onChange={(e) => onSetDiskFlipDeg(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-indigo-400 h-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                disabled={globeMode}
                title="Flip +45°"
                onClick={(e) => {
                  onFlipStep(45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-indigo-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                disabled={globeMode}
                title={globeMode ? 'Switch to Flat Disk to flip' : 'Set to 0° (Top Face)'}
                onClick={(e) => {
                  onSetDiskFlipDeg(0);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  !flipped && !globeMode
                    ? 'bg-sky-600/80 border-sky-400 text-white'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-200 hover:border-sky-400'
                }`}
              >
                0° Top
              </button>
              <button
                type="button"
                disabled={globeMode}
                title={globeMode ? 'Switch to Flat Disk to flip' : 'Set to 180° (Underside)'}
                onClick={(e) => {
                  onSetDiskFlipDeg(180);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipped && !globeMode
                    ? 'bg-indigo-600/85 border-indigo-400 text-white'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-200 hover:border-indigo-400'
                }`}
              >
                180°
              </button>
              <button
                type="button"
                disabled={globeMode}
                title="Front-to-back vertical plate flip (X axis)"
                onClick={(e) => {
                  onSetFlipAxis('x');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipAxis === 'x'
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-400 hover:text-slate-200'
                }`}
              >
                Axis X
              </button>
              <button
                type="button"
                disabled={globeMode}
                title="Side-to-side roll flip (Z axis)"
                onClick={(e) => {
                  onSetFlipAxis('z');
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`py-0.5 px-1 rounded border text-[10px] font-medium cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  flipAxis === 'z'
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800/75 border-slate-600/45 text-slate-400 hover:text-slate-200'
                }`}
              >
                Axis Z
              </button>
            </div>
          </div>

          {/* Fold 2: Disk Rotation Slider */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <RotateCw className="w-3 h-3 text-amber-300" />
                Rotate Disk
              </span>
              <span className="font-mono-tabular text-[10.5px] text-amber-300">{camRotDeg}°</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Rotate −45°"
                onClick={(e) => {
                  onRotateStep(-45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <input
                type="range"
                aria-label="Disk rotation angle"
                min={0}
                max={360}
                value={camRotDeg}
                onChange={(e) => onSetDiskRotationDeg(Number(e.target.value))}
                onPointerUp={(e) => (e.currentTarget as HTMLElement).blur()}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
              <button
                type="button"
                title="Rotate +45°"
                onClick={(e) => {
                  onRotateStep(45);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="p-1 rounded bg-slate-800/85 border border-slate-600/50 text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Fold 3: WASD Arrow Pad */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-200">Pan / WASD Pad</span>
              <button
                type="button"
                onClick={(e) => {
                  const next = !fastShift;
                  setFastShift(next);
                  onVirtualKey('ShiftLeft', next);
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${
                  fastShift
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                    : 'bg-slate-800/70 border-slate-600/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                Fast 3×
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 w-[136px] mx-auto">
              <div />
              <button
                type="button"
                aria-label="Pan Up (W)"
                onPointerDown={() => holdKey('KeyW')}
                onPointerUp={() => releaseKey('KeyW')}
                onPointerLeave={() => releaseKey('KeyW')}
                onPointerCancel={() => releaseKey('KeyW')}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyW'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">W</span>
              </button>
              <div />

              <button
                type="button"
                aria-label="Pan Left (A)"
                onPointerDown={() => holdKey('KeyA')}
                onPointerUp={() => releaseKey('KeyA')}
                onPointerLeave={() => releaseKey('KeyA')}
                onPointerCancel={() => releaseKey('KeyA')}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyA'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">A</span>
              </button>
              <button
                type="button"
                title="Reset to North Top View"
                onClick={(e) => {
                  onSetDiskRotationDeg(0);
                  onResetTop();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className="h-7 rounded border bg-slate-900/90 border-slate-600/50 text-[10px] font-semibold text-amber-300 hover:border-amber-400 cursor-pointer"
              >
                Top
              </button>
              <button
                type="button"
                aria-label="Pan Right (D)"
                onPointerDown={() => holdKey('KeyD')}
                onPointerUp={() => releaseKey('KeyD')}
                onPointerLeave={() => releaseKey('KeyD')}
                onPointerCancel={() => releaseKey('KeyD')}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyD'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <span className="text-[9.5px] font-mono-tabular">D</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div />
              <button
                type="button"
                aria-label="Pan Down (S)"
                onPointerDown={() => holdKey('KeyS')}
                onPointerUp={() => releaseKey('KeyS')}
                onPointerLeave={() => releaseKey('KeyS')}
                onPointerCancel={() => releaseKey('KeyS')}
                className={`h-7 rounded border flex items-center justify-center gap-0.5 cursor-pointer select-none ${
                  activeKey === 'KeyS'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-800/85 text-slate-200 border-slate-600/50 hover:border-sky-400'
                }`}
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span className="text-[9.5px] font-mono-tabular">S</span>
              </button>
              <div />
            </div>
          </div>

          {/* Fold Below Pan/WASD Pad: Recall / Toggle Bottom Sun Travel Bar & Flight Cockpit HUD */}
          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-200">
                <Sun className="w-3 h-3 text-amber-300" />
                Sun Travel Bar
              </span>
              <button
                type="button"
                onClick={(e) => {
                  onToggleSunBar();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`px-2 py-0.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  sunBarVisible
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30'
                    : 'bg-sky-600/80 border-sky-400 text-white hover:bg-sky-500'
                }`}
              >
                {sunBarVisible ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-200">
                <Plane className="w-3 h-3 text-sky-300" />
                Flights &amp; Cockpit
              </span>
              <button
                type="button"
                onClick={(e) => {
                  onToggleFlightHud();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`px-2 py-0.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  flightHudOpen
                    ? 'bg-sky-500/25 border-sky-400 text-sky-100 hover:bg-sky-500/35'
                    : 'bg-sky-600/80 border-sky-400 text-white hover:bg-sky-500'
                }`}
              >
                {flightHudOpen ? 'Hide' : 'Open'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-200">
                <Cloud className="w-3 h-3 text-cyan-300" />
                Weather &amp; Clouds
              </span>
              <button
                type="button"
                onClick={(e) => {
                  onToggleWeatherPanel();
                  (e.currentTarget as HTMLElement).blur();
                }}
                className={`px-2 py-0.5 rounded border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  weatherPanelOpen
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 hover:bg-cyan-500/35'
                    : 'bg-cyan-600/80 border-cyan-400 text-white hover:bg-cyan-500'
                }`}
              >
                {weatherPanelOpen ? 'Hide' : 'Open'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
