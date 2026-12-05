import { useCallback, useEffect, useRef, useState } from 'react';
import { CompassAndLegend } from './components/CompassAndLegend';
import { ContextMenu } from './components/ContextMenu';
import { ControlDrawer } from './components/ControlDrawer';
import { RulerHud } from './components/RulerHud';
import { SunTravelBar } from './components/SunTravelBar';
import { EarthEngine } from './engine/EarthEngine';
import { ContextMenuState, EngineSnapshot, LayerToggles } from './types/earth';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  loaded: false,
  loadingText: 'Loading global elevation + bathymetry tiles…',
  errorText: null,
  mode: 'terrain',
  globeMode: false,
  flipped: false,
  eyeView: false,
  ride: null,
  speedValue: '1',
  simTimeMs: Date.now(),
  dayOfYear: 1,
  exaggeration: 500,
  bandStep: 500,
  agl: 0,
  meshDetail: 1024,
  polarityDir: 1,
  sunLat: 0,
  sunLon: 0,
  moonLat: 0,
  moonLon: 0,
  moonPhaseName: 'New moon',
  moonIllumPct: 0,
  obsLat: 45.833,
  obsLon: 6.865,
  obsAlt: 4808,
  obsSunAlt: 0,
  obsSunAz: 180,
  obsSunDayMin: -20,
  obsSunDayMax: 45,
  obsMoonAlt: 0,
  obsMoonAz: 180,
  dataMin: -11000,
  dataMax: 8849,
  compassDeg: 0,
  compassHeading: '0.0° 0.0°',
  compassEastLabel: 'E',
  compassWestLabel: 'W',
  activePresetLabel: 'European Alps · Mont Blanc',
  layers: {
    water: true,
    graticule: true,
    dayNight: true,
    sunMoon: true,
    peakLabels: true,
    cityLabels: true,
    trenchLabels: true,
    geoLabels: true,
    magLines: true,
    magRings: true,
    seasonalSnow: true,
    sunTrack: true,
    coffeeCup: false,
    altitudeSlice: true,
    faceted: false,
    wireframe: false,
  },
  ruler: {
    active: false,
    points: [],
    segmentsKm: [],
    totalKm: 0,
  },
};

const INITIAL_CONTEXT_MENU: ContextMenuState = {
  open: false,
  x: 0,
  y: 0,
  hitValid: false,
  lat: 0,
  lon: 0,
  alt: 0,
  u: 0.5,
  v: 0.5,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const labelLayerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EarthEngine | null>(null);

  const [snap, setSnap] = useState<EngineSnapshot>(INITIAL_SNAPSHOT);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(INITIAL_CONTEXT_MENU);
  const [cupSun, setCupSun] = useState({ az: 180, alt: 30 });

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const labels = labelLayerRef.current;
    if (!mount || !labels) return;

    const engine = new EarthEngine(mount, labels, {
      onSnapshot: (next) => setSnap(next),
      onContextMenu: (menu) => setContextMenu(menu),
      onToggleMenuShortcut: () => setDrawerOpen((prev) => !prev),
      onCupCanvasUpdate: (az, alt) => setCupSun({ az, alt }),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const closeMenu = useCallback(() => {
    setContextMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#03050a] select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* Projected 3D map labels */}
      <div ref={labelLayerRef} className="fixed inset-0 pointer-events-none z-10 overflow-hidden" />

      {/* Loading / error overlay */}
      {(!snap.loaded || snap.errorText) && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050a]/95 px-6 text-center">
          <div className="text-lg font-semibold text-slate-100">
            {snap.errorText ? 'Unable to load elevation tiles' : snap.loadingText}
          </div>
          {snap.errorText && (
            <p className="mt-2 max-w-md text-xs text-rose-300">{snap.errorText}</p>
          )}
        </div>
      )}

      {/* Collapsible Side Menu */}
      <ControlDrawer
        open={drawerOpen}
        onToggleOpen={toggleDrawer}
        snap={snap}
        onSelectPlace={(id) => engineRef.current?.goToPlace(id)}
        onApplyPreset={(id) => engineRef.current?.applyPreset(id)}
        onSetMode={(m) => engineRef.current?.setMode(m)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetLayer={(k: keyof LayerToggles, val) => engineRef.current?.setLayer(k, val)}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
      />

      {/* Multi-Point Distance Ruler HUD */}
      <RulerHud
        ruler={snap.ruler}
        onUndo={() => engineRef.current?.undoRulerPoint()}
        onFinishPlacing={() => engineRef.current?.setRulerActive(false)}
        onClear={() => engineRef.current?.clearRuler()}
      />

      {/* Prominent Floating Sun Travel & Time Bar */}
      <SunTravelBar
        snap={snap}
        onStartRide={(m) => engineRef.current?.startRide(m)}
        onStopRide={() => engineRef.current?.stopRide()}
        onChangeSpeed={(v) => engineRef.current?.setSpeed(v)}
        onJumpHours={(h) => engineRef.current?.jumpHours(h)}
        onNow={() => engineRef.current?.setNow()}
        onDayOfYear={(d) => engineRef.current?.setDayOfYear(d)}
        onSeason={(s) => engineRef.current?.setSeason(s)}
      />

      {/* Compass, Dynamic Legend & Cup Caustic */}
      <CompassAndLegend snap={snap} cupSun={cupSun} />

      {/* Right-Click Spatial & Feature Context Menu */}
      <ContextMenu
        menu={contextMenu}
        snap={snap}
        drawerOpen={drawerOpen}
        onClose={closeMenu}
        onMoveLighthouse={(u, v) => engineRef.current?.setObserverFromUV(u, v)}
        onStartRuler={(lat, lon, alt) => engineRef.current?.startRulerAt(lat, lon, alt)}
        onMeasureFromLighthouse={(lat, lon, alt) =>
          engineRef.current?.measureFromLighthouseTo(lat, lon, alt)
        }
        onAddWaypoint={(lat, lon, alt) => engineRef.current?.addRulerWaypoint(lat, lon, alt)}
        onUndoWaypoint={() => engineRef.current?.undoRulerPoint()}
        onClearRuler={() => engineRef.current?.clearRuler()}
        onSetMode={(m) => engineRef.current?.setMode(m)}
        onSetLayer={(k, val) => engineRef.current?.setLayer(k, val)}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleDrawer={toggleDrawer}
      />
    </div>
  );
}
