import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Globe2,
  Magnet,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { CITIES_BY_CONTINENT, PEAKS, PRESETS, TRENCHES } from '../data/places';
import { EngineSnapshot, LayerToggles, TerrainMode } from '../types/earth';

interface ControlDrawerProps {
  open: boolean;
  onToggleOpen: () => void;
  snap: EngineSnapshot;
  onSelectPlace: (placeId: string) => void;
  onApplyPreset: (presetId: string) => void;
  onSetMode: (mode: TerrainMode) => void;
  onSetExaggeration: (v: number) => void;
  onSetBandStep: (v: number) => void;
  onSetAgl: (v: number) => void;
  onSetMeshDetail: (detail: number) => void;
  onSetLayer: <K extends keyof LayerToggles>(key: K, val: LayerToggles[K]) => void;
  onToggleFlip: () => void;
  onToggleGlobe: () => void;
  onGlobeBodyView: (which: 'moon' | 'sun') => void;
  onCameraPresetView: (v: 'top' | 'tilt' | 'edge') => void;
  onToggleEyeView: () => void;
  onReversePolarity: () => void;
}

export const ControlDrawer: React.FC<ControlDrawerProps> = ({
  open,
  onToggleOpen,
  snap,
  onSelectPlace,
  onApplyPreset,
  onSetMode,
  onSetExaggeration,
  onSetBandStep,
  onSetAgl,
  onSetMeshDetail,
  onSetLayer,
  onToggleFlip,
  onToggleGlobe,
  onGlobeBodyView,
  onCameraPresetView,
  onToggleEyeView,
  onReversePolarity,
}) => {
  const blurOnDone = (e: React.SyntheticEvent<HTMLElement>) => {
    (e.currentTarget as HTMLElement).blur();
  };

  if (!open) {
    return (
      <div
        className="fixed top-3 left-3 z-20 flex items-center gap-2 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            onToggleOpen();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0a1120]/92 text-slate-100 border border-slate-400/25 rounded-lg text-xs font-semibold hover:border-amber-400/60 shadow-lg cursor-pointer whitespace-nowrap"
        >
          <ChevronRight className="w-4 h-4 text-amber-300" />
          <span>Controls (H)</span>
        </button>
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-[#0a1120]/85 border border-slate-400/15 rounded-lg text-xs text-slate-300">
          <span className="font-medium text-slate-100">{snap.activePresetLabel}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-mono-tabular text-amber-300">
            {snap.obsLat.toFixed(1)}°, {snap.obsLon.toFixed(1)}°
          </span>
        </div>
      </div>
    );
  }

  const scenicPresets = PRESETS.filter((p) => p.group === 'scenic');
  const phenomPresets = PRESETS.filter((p) => p.group === 'phenomena');

  return (
    <aside
      className="fixed top-3 left-3 z-20 w-[300px] max-h-[calc(100vh-126px)] flex flex-col bg-[#0a1120]/92 border border-slate-400/20 rounded-xl shadow-2xl pointer-events-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-400/15 shrink-0">
        <div className="min-w-0">
          <h1 className="text-sm font-bold text-slate-100 truncate">Earth Disk Observatory</h1>
          <div className="text-[11px] text-slate-400 truncate">
            North pole center · Right-click map for tools
          </div>
        </div>
        <button
          type="button"
          title="Minimize menu (H)"
          onClick={(e) => {
            onToggleOpen();
            blurOnDone(e);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-300 bg-slate-800/70 border border-slate-600/40 rounded-md hover:border-slate-400 shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Hide
        </button>
      </div>

      {/* Scrollable body */}
      <div className="overflow-y-auto drawer-scroll px-3.5 py-3 space-y-4 text-xs">
        {/* Projection & Camera */}
        <section className="space-y-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                onToggleGlobe();
                blurOnDone(e);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                snap.globeMode
                  ? 'bg-sky-600/90 text-white border-sky-400'
                  : 'bg-slate-800/80 text-slate-100 border-slate-600/50 hover:border-sky-400/60'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              {snap.globeMode ? 'Back to Flat Disk' : 'Globe Projection'}
            </button>
            <button
              type="button"
              disabled={snap.globeMode}
              onClick={(e) => {
                onToggleFlip();
                blurOnDone(e);
              }}
              className={`px-2.5 py-1.5 rounded-md border font-medium whitespace-nowrap transition-colors ${
                snap.globeMode
                  ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                  : snap.flipped
                    ? 'bg-purple-700/80 text-white border-purple-400 cursor-pointer'
                    : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-purple-400/60 cursor-pointer'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 inline mr-1" />
              Flip
            </button>
          </div>

          {snap.globeMode && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  onGlobeBodyView('moon');
                  blurOnDone(e);
                }}
                className="flex-1 py-1 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-sky-400/60 cursor-pointer whitespace-nowrap"
              >
                Earth–Moon View
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onGlobeBodyView('sun');
                  blurOnDone(e);
                }}
                className="flex-1 py-1 bg-slate-800/80 text-slate-200 border border-slate-600/50 rounded-md hover:border-amber-400/60 cursor-pointer whitespace-nowrap"
              >
                Sun View
              </button>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            {(['top', 'tilt', 'edge'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={(e) => {
                  onCameraPresetView(v);
                  blurOnDone(e);
                }}
                className="py-1 bg-slate-800/70 text-slate-200 border border-slate-600/40 rounded-md hover:border-slate-400 capitalize cursor-pointer whitespace-nowrap"
              >
                {v}
              </button>
            ))}
            <button
              type="button"
              disabled={snap.globeMode}
              onClick={(e) => {
                onToggleEyeView();
                blurOnDone(e);
              }}
              className={`py-1 rounded-md border font-medium whitespace-nowrap ${
                snap.globeMode
                  ? 'bg-slate-900/40 text-slate-600 border-slate-800 cursor-not-allowed'
                  : snap.eyeView
                    ? 'bg-emerald-600 text-white border-emerald-400 cursor-pointer'
                    : 'bg-slate-800/70 text-slate-200 border-slate-600/40 hover:border-emerald-400/60 cursor-pointer'
              }`}
            >
              {snap.eyeView ? 'Orbit' : 'Eye View'}
            </button>
          </div>
        </section>

        {/* Go To Cities by Continent + Peaks + Trenches */}
        <section className="space-y-1.5">
          <label
            htmlFor="place-select"
            className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
            Go to City, Peak, or Trench
          </label>
          <select
            id="place-select"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onSelectPlace(e.target.value);
              }
              e.currentTarget.blur();
            }}
            className="w-full bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="" disabled>
              Select city by continent, peak, or trench…
            </option>
            {(
              Object.entries(CITIES_BY_CONTINENT) as Array<
                [string, Array<[string, number, number]>]
              >
            ).map(([continent, cities]) => (
              <optgroup key={continent} label={`${continent} Cities`}>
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
        </section>

        {/* Curated Scenic & Topographic Presets */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-300">
              Scenery & Topography Presets
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {scenicPresets.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.subtitle}
                onClick={(e) => {
                  onApplyPreset(p.id);
                  blurOnDone(e);
                }}
                className={`text-left px-2 py-1.5 rounded-md border transition-colors cursor-pointer ${
                  snap.activePresetLabel === p.label
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                    : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="font-medium text-[11px] leading-tight truncate">{p.label}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.subtitle}</div>
              </button>
            ))}
          </div>

          <div className="text-[11px] font-semibold text-slate-300 pt-1">
            Optics, Solar & Magnetic Presets
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {phenomPresets.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.subtitle}
                onClick={(e) => {
                  onApplyPreset(p.id);
                  blurOnDone(e);
                }}
                className={`text-left px-2 py-1.5 rounded-md border transition-colors cursor-pointer ${
                  snap.activePresetLabel === p.label
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                    : 'bg-slate-800/65 border-slate-600/40 text-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="font-medium text-[11px] leading-tight truncate">{p.label}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.subtitle}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Inspection & Filter Modes */}
        <section className="space-y-2 pt-1 border-t border-slate-400/15">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
            <Eye className="w-3.5 h-3.5 text-sky-300" />
            Inspection Mode
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['terrain', 'Terrain'],
                ['infrared', 'Infrared Bands'],
                ['sight', 'Eye of Sight'],
                ['magneticOnly', 'Magnetic Only'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={(e) => {
                  onSetMode(m);
                  blurOnDone(e);
                }}
                className={`py-1.5 px-2 rounded-md border font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  snap.mode === m
                    ? m === 'magneticOnly'
                      ? 'bg-sky-600/85 text-white border-sky-400'
                      : 'bg-emerald-600/85 text-white border-emerald-400'
                    : 'bg-slate-800/70 text-slate-200 border-slate-600/40 hover:border-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="space-y-2 pt-1">
            <div>
              <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                <span>Vertical Exaggeration</span>
                <span className="font-mono-tabular text-amber-300">{snap.exaggeration}×</span>
              </div>
              <input
                type="range"
                min={10}
                max={500}
                value={snap.exaggeration}
                onChange={(e) => onSetExaggeration(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                <span>Leuchtturm Eye Height</span>
                <span className="font-mono-tabular text-amber-300">{snap.agl} m</span>
              </div>
              <input
                type="range"
                min={0}
                max={9000}
                step={100}
                value={snap.agl}
                onChange={(e) => onSetAgl(Number(e.target.value))}
                onPointerUp={blurOnDone}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            {snap.mode === 'infrared' && (
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                  <span>Infrared Color Step</span>
                  <span className="font-mono-tabular text-amber-300">{snap.bandStep} m</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={2000}
                  step={100}
                  value={snap.bandStep}
                  onChange={(e) => onSetBandStep(Number(e.target.value))}
                  onPointerUp={blurOnDone}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-300 whitespace-nowrap">Mesh Detail</span>
              <select
                value={snap.meshDetail}
                onChange={(e) => {
                  onSetMeshDetail(Number(e.target.value));
                  e.currentTarget.blur();
                }}
                className="bg-slate-900/95 text-slate-100 border border-slate-600/50 rounded px-2 py-1 text-[11px] cursor-pointer"
              >
                <option value={256}>Coarse (256²)</option>
                <option value={512}>Low (512²)</option>
                <option value={768}>Medium (768²)</option>
                <option value={1024}>Standard (1024²)</option>
                <option value={1536}>High (1536²)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Magnetism Controls */}
        <section className="space-y-2 pt-2 border-t border-slate-400/15">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <Magnet className="w-3.5 h-3.5 text-sky-400" />
              Magnetic Field (N / S Polarity)
            </span>
            <span className="text-[10px] font-mono-tabular text-slate-400">
              <span className="text-sky-400">N Blue</span> · <span className="text-rose-400">S Red</span>
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              onReversePolarity();
              blurOnDone(e);
            }}
            className="w-full py-1.5 px-2.5 bg-slate-800/80 text-slate-100 border border-slate-600/50 rounded-md hover:border-sky-400/70 font-medium cursor-pointer"
          >
            Reverse Polarity ({snap.polarityDir > 0 ? 'N → S' : 'S → N'})
          </button>
        </section>

        {/* Layer Toggles */}
        <section className="space-y-1.5 pt-2 border-t border-slate-400/15">
          <div className="text-[11px] font-semibold text-slate-300 mb-1">Layers & Labels</div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] text-slate-300">
            {(
              [
                ['water', 'Water surface'],
                ['graticule', 'Lat/lon grid'],
                ['dayNight', 'Day / night'],
                ['sunMoon', 'Sun & moon'],
                ['seasonalSnow', 'Seasonal snow'],
                ['sunTrack', 'Sun year track'],
                ['magLines', 'Magnetic lines'],
                ['magRings', 'Ring magnets'],
                ['cityLabels', 'City labels'],
                ['peakLabels', 'Peak labels'],
                ['trenchLabels', 'Trench labels'],
                ['geoLabels', 'Region names'],
                ['altitudeSlice', 'Altitude plane'],
                ['coffeeCup', 'Cup caustic'],
                ['faceted', 'Faceted mesh'],
                ['wireframe', 'Wireframe'],
              ] as Array<[keyof LayerToggles, string]>
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={snap.layers[key]}
                  onChange={(e) => {
                    onSetLayer(key, e.target.checked);
                    e.currentTarget.blur();
                  }}
                  className="accent-sky-400 rounded cursor-pointer"
                />
                <span className="truncate">{label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Observer & Astronomy Telemetry */}
        <section className="pt-2 border-t border-slate-400/15 space-y-1 text-[11px] text-slate-300 font-mono-tabular">
          <div className="flex items-center gap-1.5 text-amber-300 font-sans font-semibold">
            <Compass className="w-3.5 h-3.5" />
            Leuchtturm Observer
          </div>
          <div>
            Pos: {snap.obsLat.toFixed(2)}°, {snap.obsLon.toFixed(2)}° · Alt{' '}
            <span className="text-slate-100 font-semibold">{snap.obsAlt.toFixed(0)} m</span>
          </div>
          <div>
            ☾ {snap.moonPhaseName} ({snap.moonIllumPct}%) · alt {snap.obsMoonAlt.toFixed(0)}°
          </div>
          <div className="text-slate-400 font-sans pt-1">
            WASD / Arrows pan · Q/E rotate · R/F zoom · Shift fast · Right-click map for ruler & toggles
          </div>
        </section>
      </div>
    </aside>
  );
};
