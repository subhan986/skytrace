
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Flight, MapLayer } from '@/types/flight';
import { Plane } from 'lucide-react';
import { renderToString } from 'react-dom/server';

interface MapComponentProps {
  flights: Flight[];
  selectedFlight: Flight | null;
  onSelectFlight: (flight: Flight) => void;
  center: [number, number];
  zoom: number;
  activeLayer: MapLayer;
  historyTrail: [number, number][];
}

const LAYER_URLS: Record<MapLayer, string> = {
  standard: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
};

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
  // All aircraft are yellow (#FACC15). Selected is larger and brighter.
  const color = '#FACC15'; 
  const scale = isSelected ? 1.5 : 1.0;
  const shadow = isSelected ? '0px 0px 8px rgba(250, 204, 21, 0.8)' : '0px 2px 2px rgba(0,0,0,0.5)';
  
  const iconHtml = renderToString(
    <div 
      className="aircraft-marker-container"
      style={{ 
        transform: `rotate(${heading || 0}deg) scale(${scale})`,
        color: color,
        filter: `drop-shadow(${shadow})`
      }}
    >
      <Plane size={24} fill={color} fillOpacity={isSelected ? 1 : 0.8} strokeWidth={isSelected ? 2.5 : 2} />
    </div>
  );

  return L.divIcon({
    html: iconHtml,
    className: 'custom-aircraft-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

export default function MapComponent({ 
  flights, 
  selectedFlight, 
  onSelectFlight, 
  center, 
  zoom, 
  activeLayer,
  historyTrail 
}: MapComponentProps) {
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
          attribution='&copy; OpenStreetMap contributors'
          url={LAYER_URLS.standard}
        />
        
        <MapController center={center} zoom={zoom} followFlight={false} selectedFlight={selectedFlight} />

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

        {selectedFlight && historyTrail.length > 0 && (
          <Polyline 
            positions={historyTrail} 
            color="#FACC15" 
            weight={3} 
            opacity={0.8}
            dashArray="10, 10"
          />
        )}
      </MapContainer>
    </div>
  );
}
