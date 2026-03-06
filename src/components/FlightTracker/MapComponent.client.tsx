"use client";

import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Flight } from '@/types/flight';
import { Plane } from 'lucide-react';
import { renderToString } from 'react-dom/server';

interface MapComponentProps {
  flights: Flight[];
  selectedFlight: Flight | null;
  onSelectFlight: (flight: Flight) => void;
  center: [number, number];
  zoom: number;
  historyTrail: [number, number][];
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

export default function MapComponent({ 
  flights, 
  selectedFlight, 
  onSelectFlight, 
  center, 
  zoom, 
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
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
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

        {selectedFlight && historyTrail.length > 1 && (
          <Polyline 
            positions={historyTrail} 
            color="#FACC15" 
            weight={1.5} 
            opacity={0.6}
            dashArray="4, 8"
          />
        )}
      </MapContainer>
    </div>
  );
}
