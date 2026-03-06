
"use client";

import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Flight, FlightTrail, TrailColorMode, TrailPoint } from '@/types/flight';
import { Plane } from 'lucide-react';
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
  updateKey: number;
}

const MapController = ({ center, zoom, followFlight, selectedFlight }: { center: [number, number], zoom: number, followFlight: boolean, selectedFlight: Flight | null }) => {
  const map = useMap();

  useEffect(() => {
    if (followFlight && selectedFlight && selectedFlight.latitude && selectedFlight.longitude) {
      map.setView([selectedFlight.latitude, selectedFlight.longitude], map.getZoom(), { animate: true });
    }
  }, [center, zoom, followFlight, selectedFlight, map]);

  return null;
};

const createAircraftIcon = (heading: number | null, isSelected: boolean) => {
  const color = '#FACC15'; 
  const scale = isSelected ? 1.4 : 1.0;
  const shadow = isSelected ? '0px 0px 10px rgba(250, 204, 21, 0.8)' : '0px 2px 4px rgba(0,0,0,0.6)';
  
  const iconHtml = renderToString(
    <div 
      className="aircraft-marker-container"
      style={{ 
        transform: `rotate(${heading || 0}deg) scale(${scale})`,
        color: color,
        filter: `drop-shadow(${shadow})`
      }}
    >
      <Plane size={22} fill={color} fillOpacity={isSelected ? 1 : 0.8} strokeWidth={isSelected ? 2 : 1.5} />
    </div>
  );

  return L.divIcon({
    html: iconHtml,
    className: 'custom-aircraft-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const getAltitudeColor = (altMeters: number) => {
  // Convert meters to feet
  const feet = altMeters * 3.28084;
  if (feet < 5000) return '#ef4444'; // Red (Low)
  if (feet < 15000) return '#f59e0b'; // Orange
  if (feet < 25000) return '#facc15'; // Yellow
  if (feet < 35000) return '#22c55e'; // Green
  return '#3b82f6'; // Blue (High)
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
  if (trail.points.length < 2) return null;

  if (mode === 'altitude') {
    // Render as multiple segments for altitude gradient
    return (
      <>
        {trail.points.slice(0, -1).map((p, i) => {
          const next = trail.points[i + 1];
          return (
            <Polyline
              key={`${trail.icao24}-seg-${i}`}
              positions={[[p.lat, p.lng], [next.lat, next.lng]]}
              color={getAltitudeColor(p.alt)}
              weight={isSelected ? 3 : 1.5}
              opacity={isSelected ? 0.9 : 0.6}
            >
              <Tooltip sticky>
                <div className="bg-black/80 text-[10px] font-code p-1 text-white border border-white/10 rounded">
                  ALT: {Math.round(p.alt * 3.28084).toLocaleString()} FT<br/>
                  TS: {new Date(p.ts).toLocaleTimeString()}
                </div>
              </Tooltip>
            </Polyline>
          );
        })}
      </>
    );
  }

  // Simplified solid trail for performance
  const color = mode === 'fade' ? '#3b82f6' : (isSelected ? '#FACC15' : '#3b82f6');
  const dashArray = isSelected ? "None" : "3, 6";

  return (
    <Polyline
      positions={trail.points.map(p => [p.lat, p.lng] as [number, number])}
      color={color}
      weight={isSelected ? 2.5 : 1.2}
      opacity={isSelected ? 0.8 : 0.4}
      dashArray={dashArray}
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
  updateKey
}: MapComponentProps) {
  
  const visibleTrails = useMemo(() => {
    const list: FlightTrail[] = [];
    if (showAllTrails) {
      // Limit trail rendering to performance threshold if needed, but preferCanvas handles quite a lot
      flights.forEach(f => {
        const trail = trails.get(f.icao24);
        if (trail) list.push(trail);
      });
    } else if (selectedFlight) {
      const trail = trails.get(selectedFlight.icao24);
      if (trail) list.push(trail);
    }
    return list;
  }, [flights, selectedFlight, showAllTrails, trails, updateKey]);

  return (
    <div className="relative w-full h-full bg-background">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        preferCanvas={true}
        className="w-full h-full z-0"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        <MapController center={center} zoom={zoom} followFlight={false} selectedFlight={selectedFlight} />

        {/* Render Trails */}
        {visibleTrails.map((trail) => (
          <TrailRenderer 
            key={`${trail.icao24}-trail-${updateKey}`} 
            trail={trail} 
            mode={trailColorMode} 
            isSelected={selectedFlight?.icao24 === trail.icao24}
          />
        ))}

        {/* Render Aircraft */}
        {flights.map((flight) => (
          <Marker
            key={flight.icao24}
            position={[flight.latitude!, flight.longitude!]}
            icon={createAircraftIcon(flight.trueTrack, selectedFlight?.icao24 === flight.icao24)}
            eventHandlers={{
              click: () => onSelectFlight(flight),
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}
