
"use client";

import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, Circle, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import { Flight, FlightTrail, TrailColorMode, MapLayer, RadarSettings } from '@/types/flight';
import { Plane, Compass } from 'lucide-react';
import { renderToString } from 'react-dom/server';

interface MapComponentProps {
  flights: Flight[];
  selectedFlight: Flight | null;
  onSelectFlight: (flight: Flight) => void;
  center: [number, number];
  zoom: number;
  trails: Map<string, FlightTrail>;
  showAllTrails: boolean;
  trailColorMode: TrailColorMode;
  mapLayer: MapLayer;
  settings: RadarSettings;
  updateKey: number;
}

const MAP_TILES: Record<MapLayer, string> = {
  dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  minimal: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  light: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
};

const MapController = ({ center, zoom }: { center: [number, number], zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
};

const RangeRings = ({ center, show }: { center: [number, number], show: boolean }) => {
  if (!show) return null;
  return (
    <>
      <Circle center={center} radius={185200} pathOptions={{ color: '#FACC15', weight: 0.5, opacity: 0.2, dashArray: '5, 10', fill: false }} />
      <Circle center={center} radius={370400} pathOptions={{ color: '#FACC15', weight: 0.5, opacity: 0.15, dashArray: '5, 10', fill: false }} />
      <Circle center={center} radius={555600} pathOptions={{ color: '#FACC15', weight: 0.5, opacity: 0.1, dashArray: '5, 10', fill: false }} />
    </>
  );
};

const WeatherRadar = ({ show }: { show: boolean }) => {
  if (!show) return null;
  // Simulated weather clusters
  const clusters = [
    { pos: [52.5, 13.4] as [number, number], r: 100000, color: '#22c55e' },
    { pos: [48.8, 2.3] as [number, number], r: 150000, color: '#f59e0b' },
    { pos: [40.7, -74.0] as [number, number], r: 120000, color: '#ef4444' },
    { pos: [35.6, 139.7] as [number, number], r: 80000, color: '#3b82f6' },
  ];
  return (
    <>
      {clusters.map((c, i) => (
        <CircleMarker 
          key={`wx-${i}`} 
          center={c.pos} 
          radius={20} 
          pathOptions={{ color: 'transparent', fillColor: c.color, fillOpacity: 0.2 }} 
        />
      ))}
    </>
  );
};

const createAircraftIcon = (heading: number | null, isSelected: boolean, showLabels: boolean, callsign: string, isWatched: boolean, squawk: string | null) => {
  const isEmergency = squawk === '7700' || squawk === '7600' || squawk === '7500';
  const color = isEmergency ? '#ef4444' : (isWatched ? '#fbbf24' : '#FACC15'); 
  const scale = isSelected ? 1.4 : 1.0;
  const shadow = isSelected ? `0px 0px 12px ${color}` : '0px 2px 5px rgba(0,0,0,0.8)';
  
  const iconHtml = renderToString(
    <div className="relative flex flex-col items-center">
      <div 
        className={`aircraft-marker-container ${isEmergency ? 'animate-pulse' : ''}`}
        style={{ 
          transform: `rotate(${heading || 0}deg) scale(${scale})`,
          color: color,
          filter: `drop-shadow(${shadow})`
        }}
      >
        <Plane size={22} fill={color} fillOpacity={isSelected ? 1 : 0.8} strokeWidth={isSelected ? 2.5 : 1.5} />
      </div>
      {(showLabels || isSelected) && (
        <div className={`absolute top-7 px-1.5 py-0.5 border rounded text-[9px] font-code whitespace-nowrap backdrop-blur-sm shadow-xl pointer-events-none transition-all duration-300 ${
          isEmergency ? 'bg-destructive/90 border-destructive text-white' : 
          isSelected ? 'bg-primary/90 border-primary text-black' : 'bg-black/80 border-white/10 text-white'
        }`}>
          {callsign}
          {isEmergency && <span className="ml-1 font-black underline">SQ {squawk}</span>}
        </div>
      )}
    </div>
  );

  return L.divIcon({
    html: iconHtml,
    className: 'custom-aircraft-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

const getAltitudeColor = (altMeters: number) => {
  const feet = altMeters * 3.28084;
  if (feet < 5000) return '#ef4444'; // Red
  if (feet < 15000) return '#f59e0b'; // Orange
  if (feet < 25000) return '#facc15'; // Yellow
  if (feet < 35000) return '#22c55e'; // Green
  return '#3b82f6'; // Blue
};

const TrailRenderer = ({ 
  trail, 
  mode, 
  isSelected 
}: { 
  trail: FlightTrail; 
  mode: TrailColorMode; 
  isSelected: boolean 
}) => {
  if (!trail.points || trail.points.length < 2) return null;

  if (mode === 'altitude') {
    return (
      <>
        {trail.points.slice(0, -1).map((p, i) => {
          const next = trail.points[i + 1];
          return (
            <Polyline
              key={`${trail.icao24}-seg-${i}`}
              positions={[[p.lat, p.lng], [next.lat, next.lng]]}
              color={getAltitudeColor(p.alt)}
              weight={isSelected ? 4 : 1.5}
              opacity={isSelected ? 0.9 : 0.4}
              lineCap="round"
            />
          );
        })}
      </>
    );
  }

  const color = isSelected ? '#FACC15' : (mode === 'fade' ? '#6366f1' : '#3b82f6');
  const opacity = isSelected ? 0.8 : 0.4;
  const weight = isSelected ? 3 : 1.2;

  return (
    <Polyline
      positions={trail.points.map(p => [p.lat, p.lng] as [number, number])}
      color={color}
      weight={weight}
      opacity={opacity}
      dashArray={isSelected ? undefined : "3, 6"}
      lineCap="round"
    />
  );
};

export default function MapComponent({ 
  flights, 
  selectedFlight, 
  onSelectFlight, 
  center, 
  zoom, 
  trails,
  showAllTrails,
  trailColorMode,
  mapLayer,
  settings,
  updateKey
}: MapComponentProps) {
  
  const visibleTrails = useMemo(() => {
    const list: FlightTrail[] = [];
    if (showAllTrails) {
      flights.forEach(f => {
        const trail = trails.get(f.icao24);
        if (trail && trail.points.length >= 2) list.push(trail);
      });
    } else if (selectedFlight) {
      const trail = trails.get(selectedFlight.icao24);
      if (trail && trail.points.length >= 2) list.push(trail);
    }
    return list;
  }, [flights, selectedFlight, showAllTrails, trails, updateKey]);

  const mapStyle: React.CSSProperties = settings.globeMode ? {
    borderRadius: '100%',
    transform: 'perspective(1000px) rotateX(15deg) scale(1.1)',
    boxShadow: '0 0 100px rgba(0,0,0,1) inset, 0 0 40px rgba(78, 156, 255, 0.2)',
    overflow: 'hidden',
    transition: 'all 1s cubic-bezier(0.4, 0, 0.2, 1)'
  } : {
    transition: 'all 1s cubic-bezier(0.4, 0, 0.2, 1)'
  };

  return (
    <div className={`relative w-full h-full bg-background flex items-center justify-center transition-colors duration-1000 ${settings.globeMode ? 'bg-[#0a0b0d]' : ''}`}>
      <div 
        className={`${settings.globeMode ? 'w-[90vh] h-[90vh] rounded-full' : 'w-full h-full'}`}
        style={mapStyle}
      >
        <MapContainer
          center={center}
          zoom={zoom}
          scrollWheelZoom={true}
          preferCanvas={true}
          className="w-full h-full z-0"
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer url={MAP_TILES[mapLayer]} />
          
          <MapController center={center} zoom={zoom} />

          <RangeRings center={center} show={settings.showRangeRings} />
          <WeatherRadar show={settings.showWeather} />

          {visibleTrails.map((trail) => (
            <TrailRenderer 
              key={`${trail.icao24}-trail-${updateKey}`} 
              trail={trail} 
              mode={trailColorMode} 
              isSelected={selectedFlight?.icao24 === trail.icao24}
            />
          ))}

          {flights.map((flight) => (
            <Marker
              key={flight.icao24}
              position={[flight.latitude!, flight.longitude!]}
              icon={createAircraftIcon(
                flight.trueTrack, 
                selectedFlight?.icao24 === flight.icao24, 
                settings.showLabels, 
                flight.callsign, 
                settings.watchlist.includes(flight.icao24),
                flight.squawk
              )}
              eventHandlers={{
                click: () => onSelectFlight(flight),
              }}
            />
          ))}
        </MapContainer>
      </div>

      {settings.showCompass && !settings.globeMode && (
        <div className="absolute top-32 right-6 p-2 bg-card/80 backdrop-blur-md rounded-full border border-white/10 text-primary animate-in fade-in zoom-in">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <span className="absolute top-0 text-[8px] font-bold">N</span>
            <span className="absolute right-0 text-[8px] font-bold">E</span>
            <span className="absolute bottom-0 text-[8px] font-bold">S</span>
            <span className="absolute left-0 text-[8px] font-bold">W</span>
            <div 
              className="transition-transform duration-500" 
              style={{ transform: `rotate(${selectedFlight?.trueTrack || 0}deg)` }}
            >
              <div className="w-0.5 h-6 bg-primary rounded-full" />
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 border-t-2 border-l-2 border-primary rotate-45" />
            </div>
          </div>
        </div>
      )}

      {settings.globeMode && (
        <div className="absolute inset-0 pointer-events-none border-[40px] border-[#0a0b0d] rounded-full z-[1001]" />
      )}
    </div>
  );
}
