import { useCallback, useEffect, useRef, useState } from 'react';
import { CernLhcCard } from './components/CernLhcCard';
import { CompassAndLegend } from './components/CompassAndLegend';
import { ContextMenu } from './components/ContextMenu';
import { ControlDrawer } from './components/ControlDrawer';
import { ImpressumModal } from './components/ImpressumModal';
import { LidarSiteOverlay } from './components/LidarSiteOverlay';
import { MainInspectionBar } from './components/MainInspectionBar';
import { MobileNavBar } from './components/MobileNavBar';
import { NavigatorRig } from './components/NavigatorRig';
import { SunTravelBar } from './components/SunTravelBar';
import { EarthEngine } from './engine/EarthEngine';
import { ContextMenuState, EngineSnapshot, LayerToggles } from './types/earth';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  loaded: false,
  loadingText: 'Loading global elevation + bathymetry tiles…',
  errorText: null,
  mode: 'terrain',
  magneticPreset: 'twoRing',
  magneticFlowMode: 'dc',
  magnetismEnabled: true,
  cernActive: false,
  cernMode: 'oneRing',
  cernVortexTwist: true,
  cernNullKm: 1920,
  globeMode: false,
  flipped: false,
  flipDeg: 0,
  flipAxis: 'x',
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
  lunarAgeDays: 0,
  lunarElongDeg: 0,
  sunMoonSepDeg: 90,
  obsLat: 45.833,
  obsLon: 6.865,
  obsGroundAlt: 4808,
  obsAlt: 4808,
  obsLocationLabel: 'Mont Blanc',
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
  camDist: 1914,
  camRotDeg: 0,
  activePresetLabel: 'European Alps · Mont Blanc',
  activeEclipseId: null,
  layers: {
    water: true,
    flatOceans: false,
    graticule: true,
    dayNight: true,
    sunMoon: true,
    peakLabels: true,
    cityLabels: true,
    trenchLabels: true,
    lidarLabels: true,
    geoLabels: true,
    magLines: true,
    magRings: true,
    seasonalSnow: true,
    sunTrack: true,
    coffeeCup: false,
    secondSunCusp: false,
    altitudeSlice: true,
    faceted: false,
    wireframe: false,
    navRig: true,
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
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mainBarVisible, setMainBarVisible] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [navRigOpen, setNavRigOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [navRigMinimized, setNavRigMinimized] = useState(false);
  const [sunBarVisible, setSunBarVisible] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [sunBarMinimized, setSunBarMinimized] = useState(false);
  const [mobileBarVisible, setMobileBarVisible] = useState(true);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(INITIAL_CONTEXT_MENU);
  const [cupSun, setCupSun] = useState({ az: 180, alt: 30 });
  const [impressumOpen, setImpressumOpen] = useState(false);

  const isCompactViewport = () =>
    typeof window !== 'undefined' && window.innerWidth < 768;

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next && isCompactViewport()) {
        setNavRigOpen(false);
        setSunBarVisible(false);
      }
      return next;
    });
  }, []);

  const toggleMainBar = useCallback(() => {
    setMainBarVisible((prev) => !prev);
  }, []);

  const toggleNavRig = useCallback(() => {
    setNavRigOpen((prev) => {
      const next = !prev;
      if (next) {
        engineRef.current?.setLayer('navRig', true);
        if (isCompactViewport()) {
          setDrawerOpen(false);
          setSunBarVisible(false);
        }
      }
      return next;
    });
  }, []);

  const toggleSunBar = useCallback(() => {
    setSunBarVisible((prev) => {
      const next = !prev;
      if (next && isCompactViewport()) {
        setDrawerOpen(false);
        setNavRigOpen(false);
      }
      return next;
    });
  }, []);

  const enterZenMode = useCallback(() => {
    setDrawerOpen(false);
    setMainBarVisible(false);
    setNavRigOpen(false);
    setSunBarVisible(false);
    setMobileBarVisible(false);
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
        onSelectEclipse={(eclipse) => engineRef.current?.goToEclipse(eclipse)}
        onJumpLunarPhase={(elongDeg, offsetDays, lookAtSky) =>
          engineRef.current?.jumpToLunarPhase(elongDeg, offsetDays, lookAtSky)
        }
        onSetMode={(m) => engineRef.current?.setMode(m)}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'navRig') setNavRigOpen(Boolean(val));
        }}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onOpenImpressum={() => setImpressumOpen(true)}
      />

      {/* Main-Window Inspection Mode Tabs, Projection/Camera, Go-To Selector, NPC Location & Ruler */}
      <MainInspectionBar
        snap={snap}
        visible={mainBarVisible}
        drawerOpen={drawerOpen}
        onShow={() => setMainBarVisible(true)}
        onHide={() => setMainBarVisible(false)}
        onSetMode={(m) => engineRef.current?.setMode(m)}
        onSelectPlace={(id) => engineRef.current?.goToPlace(id)}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onUndoRuler={() => engineRef.current?.undoRulerPoint()}
        onFinishRulerPlacing={() => engineRef.current?.setRulerActive(false)}
        onClearRuler={() => engineRef.current?.clearRuler()}
      />

      {/* Detailed LiDAR Bare-Earth Scenery & Findings Overlay */}
      {snap.mode === 'lidarXray' && (
        <LidarSiteOverlay
          obsLat={snap.obsLat}
          obsLon={snap.obsLon}
          eyeView={snap.eyeView}
          globeMode={snap.globeMode}
          navRigVisible={snap.layers.navRig && navRigOpen}
          onSelectSite={(id) => engineRef.current?.goToPlace(id)}
          onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        />
      )}

      {/* CERN Large Hadron Collider Magnetic Ring Mode Switcher */}
      {snap.cernActive && snap.mode !== 'lidarXray' && (
        <CernLhcCard
          cernMode={snap.cernMode}
          magneticFlowMode={snap.magneticFlowMode}
          polarityDir={snap.polarityDir}
          cernVortexTwist={snap.cernVortexTwist}
          cernNullKm={snap.cernNullKm}
          navRigVisible={snap.layers.navRig && navRigOpen}
          onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
          onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
          onToggleVortexTwist={(en) => engineRef.current?.setCernVortexTwist(en)}
          onReversePolarity={() => engineRef.current?.reversePolarity()}
          onHideCern={() => engineRef.current?.setCernActive(false)}
        />
      )}

      {/* Collapsible Multi-Fold Compass Navigator Rig (Exaggeration/Eye Height, Zoom, 360° Flip Disk, Disk Rotation, WASD Pad, Sun Bar Toggle) */}
      <NavigatorRig
        visible={snap.layers.navRig && navRigOpen}
        minimized={navRigMinimized}
        sunBarVisible={sunBarVisible}
        exaggeration={snap.exaggeration}
        agl={snap.agl}
        flipped={snap.flipped}
        flipDeg={snap.flipDeg}
        flipAxis={snap.flipAxis}
        globeMode={snap.globeMode}
        camDist={snap.camDist}
        camRotDeg={snap.camRotDeg}
        eyeView={snap.eyeView}
        onHidePanel={() => setNavRigOpen(false)}
        onShowPanel={() => {
          engineRef.current?.setLayer('navRig', true);
          setNavRigOpen(true);
        }}
        onToggleMinimize={() => setNavRigMinimized((p) => !p)}
        onToggleSunBar={toggleSunBar}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetDiskFlipDeg={(deg) => engineRef.current?.setDiskFlipDeg(deg)}
        onFlipStep={(delta) => engineRef.current?.flipByDeg(delta)}
        onSetFlipAxis={(axis) => engineRef.current?.setFlipAxis(axis)}
        onSetZoomDistance={(d) => engineRef.current?.setCameraZoomDistance(d)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onSetDiskRotationDeg={(deg) => engineRef.current?.setDiskRotationDeg(deg)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onResetTop={() => engineRef.current?.setCameraPresetView('top')}
        onVirtualKey={(code, down) => engineRef.current?.setVirtualKey(code, down)}
      />

      {/* Prominent Floating Sun Travel & Multi-Year Celestial Timeline Bar */}
      <SunTravelBar
        snap={snap}
        visible={sunBarVisible}
        minimized={sunBarMinimized}
        onToggleMinimize={() => setSunBarMinimized((p) => !p)}
        onShow={() => setSunBarVisible(true)}
        onHide={() => setSunBarVisible(false)}
        onStartRide={(m) => engineRef.current?.startRide(m)}
        onStopRide={() => engineRef.current?.stopRide()}
        onToggleSecondSun={(en) => engineRef.current?.setLayer('secondSunCusp', en)}
        onChangeSpeed={(v) => engineRef.current?.setSpeed(v)}
        onJumpHours={(h) => engineRef.current?.jumpHours(h)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onSetYearDate={(iso) => engineRef.current?.setSimYearDate(iso)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onNow={() => engineRef.current?.setNow()}
        onDayOfYear={(d) => engineRef.current?.setDayOfYear(d)}
        onSeason={(s) => engineRef.current?.setSeason(s)}
      />

      {/* Compass, Dynamic Legend & Cup Caustic */}
      <CompassAndLegend
        snap={snap}
        cupSun={cupSun}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
      />

      {/* Right-Click Spatial & Feature Context Menu */}
      <ContextMenu
        menu={contextMenu}
        snap={snap}
        drawerOpen={drawerOpen}
        sunBarVisible={sunBarVisible}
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
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetLayer={(k, val) => engineRef.current?.setLayer(k, val)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onNow={() => engineRef.current?.setNow()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleDrawer={toggleDrawer}
        onToggleSunBar={toggleSunBar}
      />

      {/* Mobile Bottom Dock & Fullscreen Recall Pill */}
      <MobileNavBar
        visible={mobileBarVisible}
        drawerOpen={drawerOpen}
        mainBarVisible={mainBarVisible}
        navRigOpen={snap.layers.navRig && navRigOpen}
        sunBarVisible={sunBarVisible}
        onToggleDrawer={toggleDrawer}
        onToggleMainBar={toggleMainBar}
        onToggleNavRig={toggleNavRig}
        onToggleSunBar={toggleSunBar}
        onOpenImpressum={() => setImpressumOpen(true)}
        onZenMode={enterZenMode}
        onRestoreMobileBar={() => setMobileBarVisible(true)}
      />

      {/* Impressum, Data Sources & Credentials Modal */}
      <ImpressumModal open={impressumOpen} onClose={() => setImpressumOpen(false)} />
    </div>
  );
}
