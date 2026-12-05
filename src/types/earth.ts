export type PlaceCategory =
  | 'Europe'
  | 'Asia'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Oceania'
  | 'Antarctica'
  | 'Archaeological (LiDAR)'
  | 'Peaks'
  | 'Trenches';

export type LabelType = 'pk' | 'tr' | 'city' | 'geo' | 'mag' | 'lidar';

export interface PlaceEntry {
  id: string;
  type: LabelType;
  category: PlaceCategory | 'Geographic' | 'Magnetic';
  name: string;
  lon: number;
  lat: number;
  realAlt: number | null;
  labelText: string;
}

export type TerrainMode =
  | 'terrain'
  | 'lidarXray'
  | 'bathymetry'
  | 'reliefSlope'
  | 'infrared'
  | 'sight'
  | 'magneticOnly';

export type MagneticPresetId = 'twoRing' | 'equatorRing' | 'fourPoleDielectric';

export type MagneticFlowMode = 'dc' | 'ac';

export type FlipAxis = 'x' | 'z';

export type CernMagneticMode = 'oneRing' | 'twoNested' | 'fourPole';

export type RideSpeedMode = 'real' | 'day' | 'ana' | null;

export interface PresetDefinition {
  id: string;
  label: string;
  subtitle: string;
  group: 'scenic' | 'antarctica' | 'phenomena' | 'eclipse';
}

export interface EclipseEntry {
  id: string;
  kind: 'solar' | 'lunar';
  era: 'historical' | 'future';
  title: string;
  dateLabel: string;
  utcIso: string;
  lat: number;
  lon: number;
  region: string;
  duration: string;
  summary: string;
}

export interface RulerPoint {
  id: string;
  lat: number;
  lon: number;
  alt: number;
}

export interface RulerState {
  active: boolean;
  points: RulerPoint[];
  segmentsKm: number[];
  totalKm: number;
}

export interface ContextMenuState {
  open: boolean;
  x: number;
  y: number;
  hitValid: boolean;
  lat: number;
  lon: number;
  alt: number;
  u: number;
  v: number;
}

export interface LayerToggles {
  water: boolean;
  flatOceans: boolean;
  graticule: boolean;
  dayNight: boolean;
  sunMoon: boolean;
  peakLabels: boolean;
  cityLabels: boolean;
  trenchLabels: boolean;
  lidarLabels: boolean;
  geoLabels: boolean;
  magLines: boolean;
  magDots: boolean;
  magRings: boolean;
  seasonalSnow: boolean;
  sunTrack: boolean;
  coffeeCup: boolean;
  secondSunCusp: boolean;
  altitudeSlice: boolean;
  faceted: boolean;
  wireframe: boolean;
  navRig: boolean;
}

export interface EngineSnapshot {
  loaded: boolean;
  loadingText: string;
  errorText: string | null;
  mode: TerrainMode;
  magneticPreset: MagneticPresetId;
  magneticFlowMode: MagneticFlowMode;
  magnetismEnabled: boolean;
  cernActive: boolean;
  cernMode: CernMagneticMode;
  cernVortexTwist: boolean;
  cernNullKm: number;
  globeMode: boolean;
  flipped: boolean;
  flipDeg: number;
  flipAxis: FlipAxis;
  eyeView: boolean;
  ride: RideSpeedMode;
  speedValue: string;
  simTimeMs: number;
  dayOfYear: number;
  exaggeration: number;
  bandStep: number;
  agl: number;
  meshDetail: number;
  polarityDir: 1 | -1;
  sunLat: number;
  sunLon: number;
  moonLat: number;
  moonLon: number;
  moonPhaseName: string;
  moonIllumPct: number;
  lunarAgeDays: number;
  lunarElongDeg: number;
  sunMoonSepDeg: number;
  obsLat: number;
  obsLon: number;
  obsGroundAlt: number;
  obsAlt: number;
  obsLocationLabel: string;
  obsSunAlt: number;
  obsSunAz: number;
  obsSunDayMin: number;
  obsSunDayMax: number;
  obsMoonAlt: number;
  obsMoonAz: number;
  dataMin: number;
  dataMax: number;
  compassDeg: number;
  compassHeading: string;
  compassEastLabel: string;
  compassWestLabel: string;
  camDist: number;
  camRotDeg: number;
  activePresetLabel: string;
  activeEclipseId: string | null;
  layers: LayerToggles;
  ruler: RulerState;
}
