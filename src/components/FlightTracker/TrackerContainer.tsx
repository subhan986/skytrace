"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Flight, Airport } from '@/types/flight';
import TelemetryHUD from './TelemetryHUD';
import OverlayControls from './OverlayControls';
import { Progress } from '@/components/ui/progress';

const MapComponent = dynamic(() => import('./MapComponent.client'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-background flex items-center justify-center text-primary font-code uppercase text-xs tracking-widest">Initializing Tactical Core...</div>
});

export default function TrackerContainer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [mapView, setMapView] = useState<{center: [number, number], zoom: number}>({
    center: [51.5074, -0.1278],
    zoom: 6
  });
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
        
        if (selectedFlight) {
          const updated = data.flights.find((f: Flight) => f.icao24 === selectedFlight.icao24);
          if (updated) {
            setSelectedFlight(updated);
            setHistoryTrail(prev => {
              const last = prev[prev.length - 1];
              if (last && last[0] === updated.latitude && last[1] === updated.longitude) return prev;
              const nextTrail = [...prev, [updated.latitude!, updated.longitude!] as [number, number]];
              return nextTrail.slice(-100);
            });
          }
        }
      }
    } catch (error) {
      console.error('Radar sync error:', error);
    } finally {
      setIsInitializing(false);
    }
  }, [selectedFlight]);

  useEffect(() => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 25;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
      }
      setLoadingProgress(progress);
    }, 150);
    
    fetchFlights();
    const poll = setInterval(fetchFlights, 12000);
    
    return () => {
      clearInterval(interval);
      clearInterval(poll);
    };
  }, [fetchFlights]);

  const visibleFlights = useMemo(() => {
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
            <h1 className="text-3xl font-black text-primary tracking-tighter">SKYTRACE</h1>
            <p className="text-[10px] font-bold text-muted-foreground tracking-[0.4em] uppercase mt-1">Establishing ADS-B Uplink</p>
          </div>
          <Progress value={loadingProgress} className="h-1 bg-white/5" />
          <div className="flex justify-between font-code text-[9px] text-muted-foreground uppercase tracking-widest">
            <span>SIGINT Processor</span>
            <span>{Math.round(loadingProgress)}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-background">
      <OverlayControls 
        onSearchAirport={handleSearchAirport} 
        densityLimit={densityLimit}
        onDensityChange={setDensityLimit}
      />
      
      <MapComponent 
        flights={visibleFlights}
        selectedFlight={selectedFlight}
        onSelectFlight={handleSelectFlight}
        center={mapView.center}
        zoom={mapView.zoom}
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

      {/* Tactical Stats Overlay */}
      <div className="fixed bottom-6 left-6 z-40 bg-card/90 backdrop-blur-md p-3 rounded border border-white/5 shadow-2xl pointer-events-none">
        <div className="flex items-center gap-5 text-[9px] font-code text-muted-foreground uppercase tracking-wider">
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">CONTACTS</span>
            <span>{visibleFlights.length.toLocaleString()} / {flights.length.toLocaleString()} ACTIVE</span>
          </div>
          <div className="w-[1px] h-6 bg-white/10" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">LINK</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.6)] animate-pulse" />
              STABLE
            </span>
          </div>
          <div className="w-[1px] h-6 bg-white/10" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">MAP</span>
            <span>TACTICAL GREY</span>
          </div>
        </div>
      </div>
    </div>
  );
}
