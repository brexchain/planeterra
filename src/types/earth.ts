export type PlaceCategory =
  | 'Europe'
  | 'Asia'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Oceania'
  | 'Peaks'
  | 'Trenches';

export type LabelType = 'pk' | 'tr' | 'city' | 'geo' | 'mag';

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

export type TerrainMode = 'terrain' | 'infrared' | 'sight' | 'magneticOnly';

export type RideSpeedMode = 'real' | 'day' | 'ana' | null;

export interface PresetDefinition {
  id: string;
  label: string;
  subtitle: string;
  group: 'scenic' | 'phenomena';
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
  graticule: boolean;
  dayNight: boolean;
  sunMoon: boolean;
  peakLabels: boolean;
  cityLabels: boolean;
  trenchLabels: boolean;
  geoLabels: boolean;
  magLines: boolean;
  magRings: boolean;
  seasonalSnow: boolean;
  sunTrack: boolean;
  coffeeCup: boolean;
  altitudeSlice: boolean;
  faceted: boolean;
  wireframe: boolean;
}

export interface EngineSnapshot {
  loaded: boolean;
  loadingText: string;
  errorText: string | null;
  mode: TerrainMode;
  globeMode: boolean;
  flipped: boolean;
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
  obsLat: number;
  obsLon: number;
  obsAlt: number;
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
  activePresetLabel: string;
  layers: LayerToggles;
  ruler: RulerState;
}
