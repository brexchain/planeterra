import { useCallback, useEffect, useRef, useState } from 'react';
import { CernLhcCard } from './components/CernLhcCard';
import { CompassAndLegend } from './components/CompassAndLegend';
import { ContextMenu } from './components/ContextMenu';
import { ControlDrawer } from './components/ControlDrawer';
import { DisasterDetailCard } from './components/DisasterDetailCard';
import { FlightCockpitCard } from './components/FlightCockpitCard';
import { ImpressumModal } from './components/ImpressumModal';
import { IssCockpitCard } from './components/IssCockpitCard';
import { LidarSiteOverlay } from './components/LidarSiteOverlay';
import { LocalGroundHud } from './components/LocalGroundHud';
import { MainInspectionBar } from './components/MainInspectionBar';
import { MobileThumbPad } from './components/MobileThumbPad';
import { NavigatorRig } from './components/NavigatorRig';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SideWorkspaceDock } from './components/SideWorkspaceDock';
import { SunTravelBar } from './components/SunTravelBar';
import { VehicleFrameOverlay } from './components/VehicleFrameOverlay';
import { WeatherPanel } from './components/WeatherPanel';
import { YachtJourneyCard } from './components/YachtJourneyCard';
import { EarthEngine } from './engine/EarthEngine';
import { DEFAULT_WIREFRAME_COLOR } from './engine/astronomy';
import { ContextMenuState, EngineSnapshot, EyeAltitudePreset, LayerToggles, TerrainMode } from './types/earth';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  loaded: false,
  loadingText: 'Loading global elevation + bathymetry tiles…',
  errorText: null,
  mode: 'terrain',
  magneticPreset: 'twoRing',
  magneticFlowMode: 'dc',
  magnetismEnabled: true,
  magDotScale: 1.0,
  magLineWidth: 1.0,
  auroraIntensity: 1.0,
  auroraMinLatDeg: 62,
  auroraMaxLatDeg: 74,
  historyMapId: 'gleason1892',
  historyMapOpacity: 0.78,
  cernActive: false,
  cernMode: 'oneRing',
  cernVortexTwist: true,
  cernNullKm: 1920,
  globeMode: false,
  flipped: false,
  flipDeg: 0,
  flipAxis: 'x',
  eyeView: false,
  wasdTarget: 'lighthouse',
  ride: null,
  speedValue: '1',
  timeSpeed: 1,
  timeSpeedMag: 1,
  timeDir: 1,
  simTimeMs: Date.now(),
  dayOfYear: 1,
  exaggeration: 101,
  wireframeColor: DEFAULT_WIREFRAME_COLOR,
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
  obsWeather: {
    status: 'idle',
    placeName: 'Mont Blanc',
    lat: 45.833,
    lon: 6.865,
    tempC: null,
    humidityPct: null,
    pressureHpa: null,
    windKmh: null,
    windDirDeg: null,
    cloudTotalPct: null,
    wmoCode: null,
    wmoLabel: 'Loading weather…',
    precipKind: 'none',
  },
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
    magLines: false,
    magDots: true,
    magRings: true,
    seaDots: true,
    seaLines: false,
    flightRoutes: false,
    yachtRoutes: false,
    weatherClouds: false,
    disasters: false,
    subseaCables: false,
    issOrbit: false,
    historyMap: false,
    aurora: true,
    legend: true,
    seasonalSnow: true,
    sunTrack: true,
    coffeeCup: false,
    secondSunCusp: false,
    altitudeSlice: true,
    faceted: false,
    wireframe: true,
    navRig: true,
  },
  ruler: {
    active: false,
    points: [],
    segmentsKm: [],
    totalKm: 0,
  },
  flight: {
    activeRouteId: 'nz-europe-dxb',
    playing: true,
    speedMult: 250,
    progress: 0,
    cockpitView: false,
    exaggeratedAlt: true,
    curLat: -37.01,
    curLon: 174.79,
    curAltM: 11300,
    curSpeedKmh: 910,
    headingDeg: 315,
    legIndex: 0,
    legLabel: 'AKL → SIN',
    totalKm: 20450,
    flownKm: 0,
  },
  yacht: {
    activeRouteId: 'jules-verne',
    playing: true,
    speedMult: 1500,
    progress: 0,
    bowView: false,
    curLat: 48.46,
    curLon: -5.2,
    curKnots: 26.8,
    headingDeg: 198,
    legIndex: 0,
    legLabel: 'USH → CAN',
    totalNm: 26412,
    sailedNm: 0,
  },
  weather: {
    status: 'idle',
    lastUpdatedIso: null,
    errorText: null,
    playing: true,
    speedMult: 180,
    realAltMode: false,
    showLowClouds: true,
    showMidClouds: true,
    showHighClouds: true,
    showPrecip: true,
    selectedStationId: 'wx-zurich',
    stations: [],
  },
  disasters: {
    status: 'idle',
    lastUpdatedIso: null,
    errorText: null,
    showRingOfFire: true,
    showEarthquakes: true,
    showVolcanoes: true,
    selectedId: null,
    earthquakes: [],
    volcanoes: [],
  },
  localGround: {
    active: false,
    status: 'idle',
    dataSource: 'hd-live',
    areaLabel: 'Mont Blanc',
    centerLat: 45.833,
    centerLon: 6.865,
    radiusKm: 9,
    resolutionM: 28,
    minAltM: 0,
    maxAltM: 4808,
    eyeAglM: 28,
    reliefScale: 1.35,
    wireframe: false,
    showRivers: true,
    showLabels: true,
    filter: 'all',
    pinnedOffline: false,
    features: [],
    waterwaysCount: 0,
    savedAreas: [],
    errorText: null,
  },
  cables: {
    enabled: false,
    showPulses: false,
    showStations: true,
    showTransatlantic: true,
    showTranspacific: true,
    showEurasiaAfrica: true,
    showAmericasPolar: true,
    seabedMode: true,
    selectedCableId: null,
    activeCount: 22,
  },
  iss: {
    active: false,
    playing: true,
    cockpitView: false,
    speedMult: 180,
    trailEnabled: true,
    trailColor: '#22d3ee',
    trailThickness: 2.6,
    showFutureArc: true,
    curLat: 39.2,
    curLon: 18.0,
    altKm: 408,
    speedKmh: 27580,
    headingDeg: 52,
    orbitCount: 1,
    trailPoints: 1,
    isDaylit: true,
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
  const snapRef = useRef<EngineSnapshot>(snap);
  snapRef.current = snap;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mainBarVisible, setMainBarVisible] = useState(true);
  const [rightDockOpen, setRightDockOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [navRigOpen, setNavRigOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );
  const [navRigMinimized, setNavRigMinimized] = useState(false);
  const [sunBarVisible, setSunBarVisible] = useState(false);
  const [sunBarMinimized, setSunBarMinimized] = useState(false);
  const [flightHudOpen, setFlightHudOpen] = useState(false);
  const [yachtHudOpen, setYachtHudOpen] = useState(false);
  const [weatherPanelOpen, setWeatherPanelOpen] = useState(false);
  const [issHudOpen, setIssHudOpen] = useState(false);
  const [mobilePadOpen, setMobilePadOpen] = useState(false);
  const [lidarCardOpen, setLidarCardOpen] = useState(true);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(INITIAL_CONTEXT_MENU);
  const [cupSun, setCupSun] = useState({ az: 180, alt: 30 });
  const [impressumOpen, setImpressumOpen] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const isCompactViewport = () =>
    typeof window !== 'undefined' && window.innerWidth < 768;

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next && isCompactViewport()) {
        setRightDockOpen(false);
        setNavRigOpen(false);
        setSunBarVisible(false);
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        setIssHudOpen(false);
        setMobilePadOpen(false);
      }
      return next;
    });
  }, []);

  const toggleRightDock = useCallback(() => {
    setRightDockOpen((prev) => {
      const next = !prev;
      if (next && isCompactViewport()) {
        setDrawerOpen(false);
        setNavRigOpen(false);
        setSunBarVisible(false);
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        setIssHudOpen(false);
        setMobilePadOpen(false);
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
          setRightDockOpen(false);
          setSunBarVisible(false);
          setFlightHudOpen(false);
          setYachtHudOpen(false);
          setWeatherPanelOpen(false);
          setIssHudOpen(false);
          setMobilePadOpen(false);
        }
      }
      return next;
    });
  }, []);

  const toggleSunBar = useCallback(() => {
    setSunBarVisible((prev) => {
      const next = !prev;
      if (next) {
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        setIssHudOpen(false);
        if (isCompactViewport()) {
          setDrawerOpen(false);
          setRightDockOpen(false);
          setNavRigOpen(false);
          setMobilePadOpen(false);
        }
      }
      return next;
    });
  }, []);

  const toggleFlightHud = useCallback(() => {
    setFlightHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setLayer('flightRoutes', next);
      if (next) {
        setYachtHudOpen(false);
        setIssHudOpen(false);
        setSunBarVisible(false);
        if (isCompactViewport()) {
          setRightDockOpen(false);
          setWeatherPanelOpen(false);
          setDrawerOpen(false);
          setNavRigOpen(false);
          setMobilePadOpen(false);
        }
      }
      return next;
    });
  }, []);

  const toggleYachtHud = useCallback(() => {
    setYachtHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setLayer('yachtRoutes', next);
      if (next) {
        setFlightHudOpen(false);
        setIssHudOpen(false);
        setSunBarVisible(false);
        if (isCompactViewport()) {
          setRightDockOpen(false);
          setWeatherPanelOpen(false);
          setDrawerOpen(false);
          setNavRigOpen(false);
          setMobilePadOpen(false);
        }
      }
      return next;
    });
  }, []);

  const toggleWeatherPanel = useCallback(() => {
    setWeatherPanelOpen((prev) => {
      const next = !prev;
      if (next) {
        engineRef.current?.refreshWeather();
        setIssHudOpen(false);
        setSunBarVisible(false);
        if (isCompactViewport()) {
          setRightDockOpen(false);
          setFlightHudOpen(false);
          setYachtHudOpen(false);
          setDrawerOpen(false);
          setNavRigOpen(false);
          setMobilePadOpen(false);
        }
      } else {
        engineRef.current?.setLayer('weatherClouds', false);
        if (snapRef.current.mode === 'weather') {
          engineRef.current?.setMode('terrain');
        }
      }
      return next;
    });
  }, []);

  const toggleIssHud = useCallback(() => {
    setIssHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setIssActive(next);
      if (next) {
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        setSunBarVisible(false);
        if (isCompactViewport()) {
          setRightDockOpen(false);
          setDrawerOpen(false);
          setNavRigOpen(false);
          setMobilePadOpen(false);
        }
      }
      return next;
    });
  }, []);

  const toggleMobilePad = useCallback(() => {
    setMobilePadOpen((prev) => {
      const next = !prev;
      if (next && isCompactViewport()) {
        setRightDockOpen(false);
        setDrawerOpen(false);
        setNavRigOpen(false);
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        setIssHudOpen(false);
        setSunBarVisible(false);
      }
      return next;
    });
  }, []);

  const launchYachtRecord = useCallback((routeId: string, bowView = false) => {
    engineRef.current?.setLayer('yachtRoutes', true);
    engineRef.current?.selectYachtRoute(routeId);
    engineRef.current?.setYachtPlaying(true);
    if (bowView) {
      engineRef.current?.toggleYachtBowView(true);
    }
    setYachtHudOpen(true);
    setFlightHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    setSunBarVisible(false);
    if (isCompactViewport()) {
      setRightDockOpen(false);
      setDrawerOpen(false);
      setNavRigOpen(false);
      setMobilePadOpen(false);
    }
  }, []);

  const launchFlightRecord = useCallback((routeId: string, cockpitView = false) => {
    engineRef.current?.setLayer('flightRoutes', true);
    engineRef.current?.selectFlightRoute(routeId);
    engineRef.current?.setFlightPlaying(true);
    if (cockpitView) {
      engineRef.current?.toggleFlightCockpitView(true);
    }
    setFlightHudOpen(true);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    setSunBarVisible(false);
    if (isCompactViewport()) {
      setRightDockOpen(false);
      setDrawerOpen(false);
      setNavRigOpen(false);
      setMobilePadOpen(false);
    }
  }, []);

  const collapseSecondaryPanelsOnMobile = useCallback(() => {
    if (!isCompactViewport()) return;
    setRightDockOpen(false);
    setDrawerOpen(false);
    setNavRigOpen(false);
    setSunBarVisible(false);
    setFlightHudOpen(false);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
  }, []);

  const handleToggleMode = useCallback((m: TerrainMode) => {
    const cur = snapRef.current;
    const nextMode: TerrainMode = cur.mode === m && m !== 'terrain' ? 'terrain' : m;
    if (nextMode === 'lidarXray') setLidarCardOpen(true);
    if (nextMode === 'weather') {
      setWeatherPanelOpen(true);
      setFlightHudOpen(false);
      setYachtHudOpen(false);
      setIssHudOpen(false);
      setSunBarVisible(false);
      if (isCompactViewport()) setRightDockOpen(false);
    } else if (cur.mode === 'weather' && nextMode === 'terrain') {
      setWeatherPanelOpen(false);
      engineRef.current?.setLayer('weatherClouds', false);
    }
    engineRef.current?.setMode(nextMode);
  }, []);

  const handleToggleEyeAltitudePreset = useCallback(
    (p: EyeAltitudePreset) => {
      const cur = snapRef.current;
      const presetAgl =
        p === 'localDetail'
          ? 28
          : p === 'ground'
            ? 0
            : p === 'lighthouse'
              ? 1000
              : p === 'airliner'
                ? 10000
                : 400000;
      const isActive =
        p === 'localDetail'
          ? cur.localGround.active
          : !cur.localGround.active &&
            cur.eyeView &&
            Math.abs(cur.agl - presetAgl) < (presetAgl >= 10000 ? 1500 : 120);

      if (isActive) {
        if (p === 'localDetail') engineRef.current?.exitLocalGroundExplorer();
        else engineRef.current?.toggleEyeView(false);
        return;
      }

      if (p === 'localDetail') collapseSecondaryPanelsOnMobile();
      engineRef.current?.setEyeAltitudePreset(p);
    },
    [collapseSecondaryPanelsOnMobile]
  );

  const handleToggleFlightCockpitView = useCallback(() => {
    const next = !snapRef.current.flight.cockpitView;
    if (next) {
      engineRef.current?.setLayer('flightRoutes', true);
      engineRef.current?.setFlightPlaying(true);
      setFlightHudOpen(true);
      setYachtHudOpen(false);
      setIssHudOpen(false);
      setSunBarVisible(false);
    }
    engineRef.current?.toggleFlightCockpitView(next);
  }, []);

  const handleToggleYachtBowView = useCallback(() => {
    const next = !snapRef.current.yacht.bowView;
    if (next) {
      engineRef.current?.setLayer('yachtRoutes', true);
      engineRef.current?.setYachtPlaying(true);
      setYachtHudOpen(true);
      setFlightHudOpen(false);
      setIssHudOpen(false);
      setSunBarVisible(false);
    }
    engineRef.current?.toggleYachtBowView(next);
  }, []);

  const handleToggleIssCupola = useCallback(() => {
    const next = !snapRef.current.iss.cockpitView;
    if (next) {
      engineRef.current?.setIssActive(true);
      setIssHudOpen(true);
      setFlightHudOpen(false);
      setYachtHudOpen(false);
      setWeatherPanelOpen(false);
      setSunBarVisible(false);
    }
    engineRef.current?.toggleIssCockpitView(next);
  }, []);

  const handleUseMyGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS geolocation is unavailable in this browser. Pick a city or tap anywhere on the map.');
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false);
        setGpsError(null);
        collapseSecondaryPanelsOnMobile();
        void engineRef.current?.enterLocalGroundExplorer(
          pos.coords.latitude,
          pos.coords.longitude,
          'My GPS Area'
        );
      },
      (err) => {
        setGpsBusy(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow GPS access or select any place to inspect its HD ground terrain.'
            : 'Unable to determine GPS position right now.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [collapseSecondaryPanelsOnMobile]);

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

      {/* Cockpit Windshield Struts / Yacht Bow Frame / Circular ISS Cupola Overlay */}
      <VehicleFrameOverlay
        flight={snap.flight}
        yacht={snap.yacht}
        iss={snap.iss}
        globeMode={snap.globeMode}
      />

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
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        onToggleFlightHud={toggleFlightHud}
        onToggleYachtHud={toggleYachtHud}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleIssCupola={handleToggleIssCupola}
        onSetIssPlaying={(pl) => engineRef.current?.setIssPlaying(pl)}
        onSetIssSpeed={(sp) => engineRef.current?.setIssSpeed(sp)}
        onSetIssTrailEnabled={(en) => engineRef.current?.setIssTrailEnabled(en)}
        onSetIssTrailColor={(hex) => engineRef.current?.setIssTrailColor(hex)}
        onSetIssTrailThickness={(px) => engineRef.current?.setIssTrailThickness(px)}
        onSetIssShowFutureArc={(sh) => engineRef.current?.setIssShowFutureArc(sh)}
        onClearIssTrail={() => engineRef.current?.clearIssTrail()}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onFocusSubseaCable={(id) => engineRef.current?.focusSubseaCable(id)}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
        onTraceCableOnRuler={(id) => engineRef.current?.traceCableOnRuler(id)}
        onLaunchYachtRecord={launchYachtRecord}
        onLaunchFlightRecord={launchFlightRecord}
        onSelectPlace={(id) => {
          setLidarCardOpen(true);
          engineRef.current?.goToPlace(id);
        }}
        onApplyPreset={(id) => {
          if (id === 'localGroundHd') collapseSecondaryPanelsOnMobile();
          engineRef.current?.applyPreset(id);
        }}
        onSelectEclipse={(eclipse) => engineRef.current?.goToEclipse(eclipse)}
        onJumpLunarPhase={(elongDeg, offsetDays, lookAtSky) =>
          engineRef.current?.jumpToLunarPhase(elongDeg, offsetDays, lookAtSky)
        }
        onSetMode={handleToggleMode}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetHistoryMap={(id) => engineRef.current?.setHistoryMap(id)}
        onSetHistoryMapOpacity={(op) => engineRef.current?.setHistoryMapOpacity(op)}
        onFocusHistoryLandmark={(lat, lon, lbl) =>
          engineRef.current?.focusHistoryLandmark(lat, lon, lbl)
        }
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'navRig') setNavRigOpen(Boolean(val));
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onOpenImpressum={() => setImpressumOpen(true)}
        onRefreshDisasters={() => engineRef.current?.refreshDisasters()}
        onSetDisasterFilters={(opts) => engineRef.current?.setDisasterFilters(opts)}
        onSelectDisaster={(id) => engineRef.current?.selectDisaster(id)}
        onFocusRingOfFire={() => engineRef.current?.focusRingOfFire()}
        onUseMyGps={handleUseMyGps}
        gpsBusy={gpsBusy}
      />

      {/* Main Observatory Top Bar: Jump, Prominent Lighthouse NPC Position, Live Weather & Fast View/Inspect Strip */}
      <MainInspectionBar
        snap={snap}
        visible={mainBarVisible}
        onShow={() => setMainBarVisible(true)}
        onHide={() => setMainBarVisible(false)}
        onSelectPlace={(id) => {
          setLidarCardOpen(true);
          engineRef.current?.goToPlace(id);
        }}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onToggleMode={handleToggleMode}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onUseMyGps={handleUseMyGps}
        gpsBusy={gpsBusy}
        onUndoRuler={() => engineRef.current?.undoRulerPoint()}
        onFinishRulerPlacing={() => engineRef.current?.setRulerActive(false)}
        onClearRuler={() => engineRef.current?.clearRuler()}
      />

      {/* Side-Docked, Collapsible & Draggable Workspace Boxes (Inspect, Viewpoint + Lighthouse, Craft/Layers) */}
      <SideWorkspaceDock
        visible={rightDockOpen}
        onShow={toggleRightDock}
        onHide={() => setRightDockOpen(false)}
        snap={snap}
        drawerOpen={drawerOpen}
        navRigOpen={navRigOpen}
        sunBarVisible={sunBarVisible}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        mobilePadOpen={mobilePadOpen}
        onToggleMode={handleToggleMode}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'navRig') setNavRigOpen(Boolean(val));
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onToggleFlightHud={toggleFlightHud}
        onToggleYachtHud={toggleYachtHud}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleCockpitView={handleToggleFlightCockpitView}
        onToggleBowView={handleToggleYachtBowView}
        onToggleIssCupola={handleToggleIssCupola}
        onToggleSunBar={toggleSunBar}
        onToggleDrawer={toggleDrawer}
        onToggleNavRig={toggleNavRig}
        onToggleMobilePad={toggleMobilePad}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
      />

      {/* Commercial Long-Haul Flight Corridors & Cockpit View Card */}
      {flightHudOpen && (
        <FlightCockpitCard
          flight={snap.flight}
          globeMode={snap.globeMode}
          rightDockOpen={rightDockOpen}
          onClose={() => {
            engineRef.current?.setLayer('flightRoutes', false);
            setFlightHudOpen(false);
          }}
          onSelectRoute={(id) => engineRef.current?.selectFlightRoute(id)}
          onSetPlaying={(pl) => engineRef.current?.setFlightPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setFlightSpeed(sp)}
          onSetProgress={(p) => engineRef.current?.setFlightProgress(p)}
          onSetAltitudeMode={(ex) => engineRef.current?.setFlightAltitudeMode(ex)}
          onToggleCockpitView={handleToggleFlightCockpitView}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* World-Record Yacht Voyages & Front-of-Boat Bow View Card */}
      {yachtHudOpen && !flightHudOpen && (
        <YachtJourneyCard
          yacht={snap.yacht}
          globeMode={snap.globeMode}
          rightDockOpen={rightDockOpen}
          onClose={() => {
            engineRef.current?.setLayer('yachtRoutes', false);
            setYachtHudOpen(false);
          }}
          onSelectRoute={(id) => engineRef.current?.selectYachtRoute(id)}
          onSetPlaying={(pl) => engineRef.current?.setYachtPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setYachtSpeed(sp)}
          onSetProgress={(p) => engineRef.current?.setYachtProgress(p)}
          onToggleBowView={handleToggleYachtBowView}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* ISS Orbital Ride, Persistent Ground-Track Trail & Circular Cupola Deck */}
      {issHudOpen && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && (
        <IssCockpitCard
          iss={snap.iss}
          globeMode={snap.globeMode}
          rightDockOpen={rightDockOpen}
          onClose={() => {
            engineRef.current?.setIssActive(false);
            setIssHudOpen(false);
          }}
          onSetPlaying={(pl) => engineRef.current?.setIssPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setIssSpeed(sp)}
          onSetTrailEnabled={(en) => engineRef.current?.setIssTrailEnabled(en)}
          onSetTrailColor={(hex) => engineRef.current?.setIssTrailColor(hex)}
          onSetTrailThickness={(px) => engineRef.current?.setIssTrailThickness(px)}
          onSetShowFutureArc={(sh) => engineRef.current?.setIssShowFutureArc(sh)}
          onClearTrail={() => engineRef.current?.clearIssTrail()}
          onToggleCockpitView={handleToggleIssCupola}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* Live Global Weather, 3D Cloud Forms & Precipitation Navigation Panel */}
      {weatherPanelOpen && (
        <WeatherPanel
          weather={snap.weather}
          globeMode={snap.globeMode}
          rightDockOpen={rightDockOpen}
          flightHudOpen={flightHudOpen || yachtHudOpen || issHudOpen}
          onClose={() => {
            engineRef.current?.setLayer('weatherClouds', false);
            setWeatherPanelOpen(false);
          }}
          onRefresh={() => engineRef.current?.refreshWeather()}
          onSetPlaying={(pl) => engineRef.current?.setWeatherPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setWeatherSpeed(sp)}
          onSetRealAlt={(ra) => engineRef.current?.setWeatherRealAlt(ra)}
          onSetFilters={(f) => engineRef.current?.setWeatherFilters(f)}
          onSelectStation={(id) => engineRef.current?.selectWeatherStation(id)}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* Selected Earthquake or Volcano Detail Card */}
      {(() => {
        if (
          !snap.layers.disasters ||
          !snap.disasters.selectedId ||
          flightHudOpen ||
          yachtHudOpen ||
          weatherPanelOpen ||
          issHudOpen
        ) {
          return null;
        }
        const selectedDisaster =
          snap.disasters.earthquakes.find((e) => e.id === snap.disasters.selectedId) ??
          snap.disasters.volcanoes.find((v) => v.id === snap.disasters.selectedId) ??
          null;
        if (!selectedDisaster) return null;
        return (
          <DisasterDetailCard
            event={selectedDisaster}
            globeMode={snap.globeMode}
            rightDockOpen={rightDockOpen}
            onClose={() => engineRef.current?.selectDisaster(null, false)}
            onFocusEvent={(id) => engineRef.current?.selectDisaster(id, true)}
            onToggleGlobe={() => engineRef.current?.toggleGlobe()}
          />
        );
      })()}

      {/* Detailed LiDAR Bare-Earth Scenery & Findings Overlay */}
      {snap.mode === 'lidarXray' && lidarCardOpen && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && !issHudOpen && (
        <LidarSiteOverlay
          obsLat={snap.obsLat}
          obsLon={snap.obsLon}
          eyeView={snap.eyeView}
          globeMode={snap.globeMode}
          rightDockOpen={rightDockOpen}
          onSelectSite={(id) => engineRef.current?.goToPlace(id)}
          onToggleEyeView={() => engineRef.current?.toggleEyeView()}
          onClose={() => setLidarCardOpen(false)}
        />
      )}

      {/* CERN Large Hadron Collider Magnetic Ring Mode Switcher */}
      {snap.cernActive && snap.mode !== 'lidarXray' && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && !issHudOpen && (
        <CernLhcCard
          cernMode={snap.cernMode}
          magneticFlowMode={snap.magneticFlowMode}
          polarityDir={snap.polarityDir}
          cernVortexTwist={snap.cernVortexTwist}
          cernNullKm={snap.cernNullKm}
          rightDockOpen={rightDockOpen}
          onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
          onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
          onToggleVortexTwist={(en) => engineRef.current?.setCernVortexTwist(en)}
          onReversePolarity={() => engineRef.current?.reversePolarity()}
          onHideCern={() => engineRef.current?.setCernActive(false)}
        />
      )}

      {/* Collapsible Left-Docked Draggable Compass Navigator Rig */}
      <NavigatorRig
        visible={snap.layers.navRig && navRigOpen}
        minimized={navRigMinimized}
        drawerOpen={drawerOpen}
        sunBarVisible={sunBarVisible}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        wasdTarget={snap.wasdTarget}
        exaggeration={snap.exaggeration}
        agl={snap.agl}
        flipped={snap.flipped}
        flipDeg={snap.flipDeg}
        flipAxis={snap.flipAxis}
        globeMode={snap.globeMode}
        camDist={snap.camDist}
        camRotDeg={snap.camRotDeg}
        eyeView={snap.eyeView}
        mode={snap.mode}
        magnetismEnabled={snap.magnetismEnabled}
        magneticPreset={snap.magneticPreset}
        magneticFlowMode={snap.magneticFlowMode}
        polarityDir={snap.polarityDir}
        magDotScale={snap.magDotScale}
        magLineWidth={snap.magLineWidth}
        auroraIntensity={snap.auroraIntensity}
        cernActive={snap.cernActive}
        wireframeColor={snap.wireframeColor}
        layers={snap.layers}
        onHidePanel={() => setNavRigOpen(false)}
        onShowPanel={() => {
          engineRef.current?.setLayer('navRig', true);
          setNavRigOpen(true);
        }}
        onToggleMinimize={() => setNavRigMinimized((p) => !p)}
        onToggleSunBar={toggleSunBar}
        onToggleFlightHud={toggleFlightHud}
        onToggleYachtHud={toggleYachtHud}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onNudgeWasd={(code, fast) => engineRef.current?.nudgeWasd(code, fast)}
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
        onSetMode={handleToggleMode}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'navRig') setNavRigOpen(Boolean(val));
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
      />

      {/* Right-Side Collapsible & Draggable Sun Travel & Timeline Card */}
      <SunTravelBar
        snap={snap}
        visible={sunBarVisible}
        minimized={sunBarMinimized}
        rightDockOpen={rightDockOpen}
        onToggleMinimize={() => setSunBarMinimized((p) => !p)}
        onShow={toggleSunBar}
        onHide={() => setSunBarVisible(false)}
        onStartRide={(m) => engineRef.current?.startRide(m)}
        onStopRide={() => engineRef.current?.stopRide()}
        onToggleSunMoon={(en) => engineRef.current?.setLayer('sunMoon', en)}
        onToggleSecondSun={(en) => engineRef.current?.setLayer('secondSunCusp', en)}
        onChangeSpeed={(v) => engineRef.current?.setSpeed(v)}
        onSetTimeWarpSpeed={(mag, dir) => engineRef.current?.setTimeWarpSpeed(mag, dir)}
        onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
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
        rightDockOpen={rightDockOpen}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
        onCloseCoffeeCup={() => engineRef.current?.setLayer('coffeeCup', false)}
        onCloseLegend={() => engineRef.current?.setLayer('legend', false)}
      />

      {/* Right-Click Spatial & Side-Expanding Context Menu */}
      <ContextMenu
        menu={contextMenu}
        snap={snap}
        drawerOpen={drawerOpen}
        mainBarVisible={mainBarVisible}
        rightDockOpen={rightDockOpen}
        sunBarVisible={sunBarVisible}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        mobilePadOpen={mobilePadOpen}
        onClose={closeMenu}
        onMoveLighthouse={(u, v) => engineRef.current?.setObserverFromUV(u, v)}
        onStartRuler={(lat, lon, alt) => engineRef.current?.startRulerAt(lat, lon, alt)}
        onMeasureFromLighthouse={(lat, lon, alt) =>
          engineRef.current?.measureFromLighthouseTo(lat, lon, alt)
        }
        onAddWaypoint={(lat, lon, alt) => engineRef.current?.addRulerWaypoint(lat, lon, alt)}
        onUndoWaypoint={() => engineRef.current?.undoRulerPoint()}
        onClearRuler={() => engineRef.current?.clearRuler()}
        onToggleMode={handleToggleMode}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetHistoryMap={(id) => engineRef.current?.setHistoryMap(id)}
        onSetHistoryMapOpacity={(op) => engineRef.current?.setHistoryMapOpacity(op)}
        onSetLayer={(k, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'navRig') setNavRigOpen(Boolean(val));
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetFlipAxis={(ax) => engineRef.current?.setFlipAxis(ax)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
        onSetTimeWarpSpeed={(mag) => engineRef.current?.setTimeWarpSpeed(mag)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onNow={() => engineRef.current?.setNow()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleMainBar={toggleMainBar}
        onToggleRightDock={toggleRightDock}
        onToggleDrawer={toggleDrawer}
        onToggleSunBar={toggleSunBar}
        onToggleFlightHud={toggleFlightHud}
        onToggleCockpitView={handleToggleFlightCockpitView}
        onToggleYachtHud={toggleYachtHud}
        onToggleBowView={handleToggleYachtBowView}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleIssCupola={handleToggleIssCupola}
        onToggleMobilePad={toggleMobilePad}
        onOpenImpressum={() => setImpressumOpen(true)}
        onFocusRingOfFire={() => engineRef.current?.focusRingOfFire()}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
      />

      {/* Draggable Touch Thumb D-Pad for Lighthouse NPC & Map Pan */}
      <MobileThumbPad
        open={mobilePadOpen}
        wasdTarget={snap.wasdTarget}
        onClose={() => setMobilePadOpen(false)}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onVirtualKey={(code, down) => engineRef.current?.setVirtualKey(code, down)}
        onNudgeWasd={(code, fast) => engineRef.current?.nudgeWasd(code, fast)}
        onResetTop={() => engineRef.current?.setCameraPresetView('top')}
      />

      {/* Detailed Local Ground Explorer HUD (18×18 km HD Terrain, Rivers, Peaks & Offline Packs) */}
      <LocalGroundHud
        local={snap.localGround}
        onExit={() => engineRef.current?.exitLocalGroundExplorer()}
        onUseMyGps={handleUseMyGps}
        gpsBusy={gpsBusy}
        gpsError={gpsError}
        onSaveOffline={() => engineRef.current?.saveCurrentLocalAreaOffline()}
        onLoadSavedArea={(lat, lon, label) =>
          engineRef.current?.loadSavedLocalArea(lat, lon, label)
        }
        onDeleteSavedArea={(key) => void engineRef.current?.deleteSavedLocalArea(key)}
        onFocusFeature={(lat, lon) => engineRef.current?.focusLocalFeature(lat, lon)}
        onUpdateOptions={(opts) => engineRef.current?.setLocalGroundOptions(opts)}
      />

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Impressum, Data Sources & Credentials Modal */}
      <ImpressumModal open={impressumOpen} onClose={() => setImpressumOpen(false)} />
    </div>
  );
}
