import React, { useEffect, useRef } from 'react';
import {
  Compass,
  Eye,
  Globe2,
  Layers,
  Magnet,
  MapPin,
  Moon,
  RefreshCw,
  Ruler,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';
import { ContextMenuState, EngineSnapshot, LayerToggles, TerrainMode } from '../types/earth';
import { CelestialMotionKind } from './SunTravelBar';

interface ContextMenuProps {
  menu: ContextMenuState;
  snap: EngineSnapshot;
  drawerOpen: boolean;
  sunBarVisible: boolean;
  onClose: () => void;
  onMoveLighthouse: (u: number, v: number) => void;
  onStartRuler: (lat: number, lon: number, alt: number) => void;
  onMeasureFromLighthouse: (lat: number, lon: number, alt: number) => void;
  onAddWaypoint: (lat: number, lon: number, alt: number) => void;
  onUndoWaypoint: () => void;
  onClearRuler: () => void;
  onSetMode: (mode: TerrainMode) => void;
  onSetMagnetismEnabled: (enabled: boolean) => void;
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
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  snap,
  drawerOpen,
  sunBarVisible,
  onClose,
  onMoveLighthouse,
  onStartRuler,
  onMeasureFromLighthouse,
  onAddWaypoint,
  onUndoWaypoint,
  onClearRuler,
  onSetMode,
  onSetMagnetismEnabled,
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
}) => {
  const ref = useRef<HTMLDivElement>(null);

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

  const menuW = 296;
  const menuH = 600;
  const left = Math.min(menu.x, window.innerWidth - menuW - 12);
  const top = Math.min(menu.y, Math.max(10, window.innerHeight - menuH - 12));

  return (
    <div
      ref={ref}
      style={{ left: Math.max(10, left), top: Math.max(10, top), width: menuW }}
      className="fixed z-40 max-h-[calc(100vh-20px)] overflow-y-auto drawer-scroll bg-[#0a1120]/78 border border-slate-400/25 rounded-xl shadow-2xl py-2 text-xs text-slate-200 pointer-events-auto"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Coordinate header */}
      <div className="px-3 pb-2 mb-1.5 border-b border-slate-400/15 flex items-center justify-between">
        <span className="font-semibold text-slate-100 inline-flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-amber-300" />
          Map Actions
        </span>
        <span className="font-mono-tabular text-[11px] text-slate-400">
          {menu.hitValid
            ? `${menu.lat.toFixed(1)}°, ${menu.lon.toFixed(1)}° · ${Math.round(menu.alt)}m`
            : 'Space'}
        </span>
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

      {/* Inspection Modes */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
          <Eye className="w-3 h-3" /> Inspection Mode
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ['terrain', 'Terrain'],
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
      </div>

      {/* Sun & Moon Timeline Movements */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <div className="text-[10px] uppercase tracking-wider text-indigo-300 mb-1 flex items-center gap-1">
          <Moon className="w-3 h-3" /> Sun &amp; Moon Movements
        </div>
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
        <div className="grid grid-cols-3 gap-1 mt-1">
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
      </div>

      {/* Quick Disk Navigation (Zoom & Rotate) */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <div className="text-[10px] uppercase tracking-wider text-sky-300 mb-1 flex items-center gap-1">
          <Compass className="w-3 h-3" /> Camera &amp; Disk Nav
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

      {/* Redundant Feature Toggles */}
      <div className="px-3 py-1.5 border-b border-slate-400/15">
        <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
          <Layers className="w-3 h-3" /> Quick Features
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onSetMagnetismEnabled(!snap.magnetismEnabled)}
            className={`px-2 py-1 rounded text-[11px] text-left truncate cursor-pointer ${
              snap.magnetismEnabled
                ? 'bg-sky-600/30 border border-sky-400/50 text-sky-200'
                : 'bg-slate-800/60 border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {snap.magnetismEnabled ? '✓ ' : ''}
            Magnetism
          </button>
          {(
            [
              ['navRig', 'Compass Nav Rig'],
              ['sunMoon', 'Sun & Moon'],
              ['dayNight', 'Day / Night'],
              ['secondSunCusp', '2nd Sun Cusp'],
              ['graticule', 'Lat/Lon Grid'],
              ['water', 'Water'],
              ['flatOceans', 'Flat Oceans'],
              ['lidarLabels', 'LiDAR Sites'],
              ['cityLabels', 'City Labels'],
              ['seasonalSnow', 'Surface Snow'],
            ] as Array<[keyof LayerToggles, string]>
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => onSetLayer(k, !snap.layers[k])}
              className={`px-2 py-1 rounded text-[11px] text-left truncate cursor-pointer ${
                snap.layers[k]
                  ? 'bg-emerald-600/30 border border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800/60 border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {snap.layers[k] ? '✓ ' : ''}
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* View & Menu Redundancy */}
      <div className="px-1.5 pt-1.5 flex gap-1">
        <button
          type="button"
          disabled={snap.globeMode}
          onClick={() => {
            onToggleFlip();
            onClose();
          }}
          className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] ${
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
          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] hover:bg-slate-800 text-slate-200 cursor-pointer"
        >
          <Globe2 className="w-3 h-3" />
          {snap.globeMode ? 'Disk' : 'Globe'}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleSunBar();
            onClose();
          }}
          className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] hover:bg-slate-800 cursor-pointer ${
            sunBarVisible ? 'text-amber-200' : 'text-sky-300 font-semibold'
          }`}
        >
          <Sun className="w-3 h-3" />
          {sunBarVisible ? 'Hide Sun' : 'Show Sun'}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleDrawer();
            onClose();
          }}
          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] hover:bg-slate-800 text-amber-300 cursor-pointer"
        >
          <Magnet className="w-3 h-3" />
          {drawerOpen ? 'Hide UI' : 'Show UI'}
        </button>
      </div>
    </div>
  );
};
