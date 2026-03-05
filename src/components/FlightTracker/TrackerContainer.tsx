
"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Flight, MapLayer, Airport } from '@/types/flight';
import TelemetryHUD from './TelemetryHUD';
import OverlayControls from './OverlayControls';
import { Progress } from '@/components/ui/progress';

const MapComponent = dynamic(() => import('./MapComponent.client'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-muted flex items-center justify-center">Loading Radar Engine...</div>
});

export default function TrackerContainer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [mapView, setMapView] = useState<{center: [number, number], zoom: number}>({
    center: [51.5074, -0.1278],
    zoom: 6
  });
  const [activeLayer, setActiveLayer] = useState<MapLayer>('standard');
  const [historyTrail, setHistoryTrail] = useState<[number, number][]>([]);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [densityLimit, setDensityLimit] = useState(500);

  const fetchFlights = useCallback(async () => {
    try {
      const response = await fetch('/api/flights');
      const data = await response.json();
      if (data.flights) {
        setFlights(data.flights);
        
        // Update selected flight telemetry if it's in the new batch
        if (selectedFlight) {
          const updated = data.flights.find((f: Flight) => f.icao24 === selectedFlight.icao24);
          if (updated) {
            setSelectedFlight(updated);
            setHistoryTrail(prev => {
              const last = prev[prev.length - 1];
              if (last && last[0] === updated.latitude && last[1] === updated.longitude) return prev;
              const nextTrail = [...prev, [updated.latitude!, updated.longitude!] as [number, number]];
              return nextTrail.slice(-100); // Keep last 100 points
            });
          }
        }
      }
    } catch (error) {
      console.error('Failed to update flights:', error);
    } finally {
      setIsInitializing(false);
    }
  }, [selectedFlight]);

  // Initial load simulation for UX
  useEffect(() => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
      }
      setLoadingProgress(progress);
    }, 200);
    
    fetchFlights();

    // Polling every 15 seconds (Adaptive link management)
    const poll = setInterval(fetchFlights, 15000);
    
    return () => {
      clearInterval(interval);
      clearInterval(poll);
    };
  }, [fetchFlights]);

  const visibleFlights = useMemo(() => {
    // 5000 is our "Unlimited" threshold for the slider UI
    if (densityLimit >= 5000) return flights;

    const filtered = flights.slice(0, densityLimit);
    if (selectedFlight && !filtered.find(f => f.icao24 === selectedFlight.icao24)) {
      filtered.push(selectedFlight);
    }
    return filtered;
  }, [flights, densityLimit, selectedFlight]);

  const handleSelectFlight = (flight: Flight) => {
    setSelectedFlight(flight);
    setHistoryTrail([[flight.latitude!, flight.longitude!]]);
  };

  const handleSearchAirport = (airport: Airport) => {
    setMapView({
      center: [airport.lat, airport.lng],
      zoom: 12
    });
  };

  if (isInitializing && loadingProgress < 100) {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center p-6 z-[100]">
        <div className="w-full max-w-xs space-y-6">
          <div className="text-center">
            <h1 className="text-4xl font-black text-primary tracking-tighter">SKYTRACE</h1>
            <p className="text-sm font-bold text-accent tracking-[0.3em] uppercase mt-1">Establishing Radar Link</p>
          </div>
          <Progress value={loadingProgress} className="h-2" />
          <div className="flex justify-between font-code text-[10px] text-muted-foreground uppercase">
            <span>ADS-B Transponder Search</span>
            <span>{Math.round(loadingProgress)}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      <OverlayControls 
        onSearchAirport={handleSearchAirport} 
        onLayerChange={setActiveLayer}
        activeLayer={activeLayer}
        densityLimit={densityLimit}
        onDensityChange={setDensityLimit}
      />
      
      <MapComponent 
        flights={visibleFlights}
        selectedFlight={selectedFlight}
        onSelectFlight={handleSelectFlight}
        center={mapView.center}
        zoom={mapView.zoom}
        activeLayer={activeLayer}
        historyTrail={historyTrail}
      />

      {selectedFlight && (
        <TelemetryHUD 
          flight={selectedFlight} 
          onClose={() => {
            setSelectedFlight(null);
            setHistoryTrail([]);
          }} 
        />
      )}

      {/* Stats Overlay Bottom Left */}
      <div className="fixed bottom-6 left-6 z-40 bg-background/80 backdrop-blur-md p-3 rounded-lg border border-primary/10 shadow-lg pointer-events-none">
        <div className="flex items-center gap-4 text-[10px] font-code text-muted-foreground">
          <div className="flex flex-col">
            <span className="font-bold text-primary">CONTACTS</span>
            <span>{visibleFlights.length.toLocaleString()} / {flights.length.toLocaleString()} ACTIVE</span>
          </div>
          <div className="w-px h-6 bg-border" />
          <div className="flex flex-col">
            <span className="font-bold text-primary">STATUS</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              LIVE FEED
            </span>
          </div>
          <div className="w-px h-6 bg-border" />
          <div className="flex flex-col">
            <span className="font-bold text-primary">SOURCE</span>
            <span>OPENSKY-ADS-B</span>
          </div>
        </div>
      </div>
    </div>
  );
}
