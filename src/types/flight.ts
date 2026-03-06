
export interface Flight {
  icao24: string;
  callsign: string;
  originCountry: string;
  timePosition: number | null;
  lastContact: number;
  longitude: number | null;
  latitude: number | null;
  baroAltitude: number | null;
  onGround: boolean;
  velocity: number | null;
  trueTrack: number | null;
  verticalRate: number | null;
  sensors: number[] | null;
  geoAltitude: number | null;
  squawk: string | null;
  spi: boolean;
  positionSource: number;
}

export interface TrailPoint {
  lat: number;
  lng: number;
  alt: number;
  ts: number;
}

export interface FlightTrail {
  icao24: string;
  points: TrailPoint[];
  lastSeen: number;
}

export interface Airport {
  name: string;
  city: string;
  country: string;
  iata: string;
  icao: string;
  lat: number;
  lng: number;
  altitude: number;
}

export interface MapView {
  center: [number, number];
  zoom: number;
}

export type TrailColorMode = 'default' | 'altitude' | 'fade';
export type MapLayer = 'dark' | 'light' | 'satellite' | 'terrain' | 'minimal';
export type Units = 'aviation' | 'metric';

export interface RadarSettings {
  showGroundTraffic: boolean;
  showLabels: boolean;
  showAirports: boolean;
  units: Units;
  globeMode: boolean;
  autoFollow: boolean;
  altitudeFilter: [number, number];
  speedFilter: [number, number];
  showWeather: boolean;
  showRangeRings: boolean;
  showCompass: boolean;
  watchlist: string[];
}
