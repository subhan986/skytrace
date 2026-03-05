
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
  // Using a bright yellow for default and a bright cyan for selected
  const color = isSelected ? '#4BCFFA' : '#FACC15'; 
  const scale = isSelected ? 1.4 : 1.0;
  
  const iconHtml = renderToString(
    <div 
      className="aircraft-marker-container"
      style={{ 
        transform: `rotate(${heading || 0}deg) scale(${scale})`,
        color: color,
        filter: 'drop-shadow(0px 2px 2px rgba(0,0,0,0.5))'
      }}
    >
      <Plane size={24} fill={color} fillOpacity={0.9} />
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
          url={LAYER_URLS[activeLayer]}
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
            color="#4BCFFA" 
            weight={3} 
            opacity={0.8}
            dashArray="10, 10"
          />
        )}
      </MapContainer>
    </div>
  );
}
