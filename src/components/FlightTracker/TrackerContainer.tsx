
"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Flight, Airport, FlightTrail, TrailPoint, TrailColorMode } from '@/types/flight';
import TelemetryHUD from './TelemetryHUD';
import OverlayControls from './OverlayControls';
import { Progress } from '@/components/ui/progress';

const MapComponent = dynamic(() => import('./MapComponent.client'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-background flex items-center justify-center text-primary font-code uppercase text-xs tracking-widest">Initializing Tactical Core...</div>
});

// Helper for distance check (approximate 50m)
const hasMovedSignificantly = (p1: TrailPoint, lat: number, lng: number) => {
  if (!p1) return true;
  const R = 6371e3; // meters
  const φ1 = p1.lat * Math.PI/180;
  const φ2 = lat * Math.PI/180;
  const Δφ = (lat-p1.lat) * Math.PI/180;
  const Δλ = (lng-p1.lng) * Math.PI/180;
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const d = R * c;
  return d > 50; // 50 meters
};

export default function TrackerContainer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [mapView, setMapView] = useState<{center: [number, number], zoom: number}>({
    center: [51.5074, -0.1278],
    zoom: 6
  });
  
  // State for all flight trails
  const trailsRef = useRef<Map<string, FlightTrail>>(new Map());
  const [trailsUpdateKey, setTrailsUpdateKey] = useState(0); // Trigger re-render for trails
  
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [densityLimit, setDensityLimit] = useState(500);
  
  // UI Settings for trails
  const [showAllTrails, setShowAllTrails] = useState(false);
  const [trailColorMode, setTrailColorMode] = useState<TrailColorMode>('default');

  const fetchFlights = useCallback(async () => {
    try {
      const response = await fetch('/api/flights');
      const data = await response.json();
      if (data.flights) {
        const now = Date.now();
        const updatedFlights: Flight[] = data.flights;
        setFlights(updatedFlights);
        
        // Update Trails
        updatedFlights.forEach(f => {
          if (f.latitude === null || f.longitude === null) return;
          
          let trail = trailsRef.current.get(f.icao24);
          if (!trail) {
            trail = { icao24: f.icao24, points: [], lastSeen: now };
            trailsRef.current.set(f.icao24, trail);
          }
          
          trail.lastSeen = now;
          const lastPoint = trail.points[trail.points.length - 1];
          
          if (!lastPoint || hasMovedSignificantly(lastPoint, f.latitude, f.longitude)) {
            trail.points.push({
              lat: f.latitude,
              lng: f.longitude,
              alt: f.baroAltitude || 0,
              ts: now
            });
            
            // Keep points within limit (200-500)
            if (trail.points.length > 300) {
              trail.points.shift();
            }
          }
        });

        // Cleanup stale trails (> 2 minutes)
        for (const [icao, trail] of trailsRef.current.entries()) {
          if (now - trail.lastSeen > 120000) {
            trailsRef.current.delete(icao);
          }
        }
        
        setTrailsUpdateKey(prev => prev + 1);

        if (selectedFlight) {
          const updated = updatedFlights.find((f: Flight) => f.icao24 === selectedFlight.icao24);
          if (updated) setSelectedFlight(updated);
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
    // Throttled to every 12 seconds as per API availability and spec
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
        showAllTrails={showAllTrails}
        onToggleTrails={setShowAllTrails}
        trailColorMode={trailColorMode}
        onTrailColorModeChange={setTrailColorMode}
      />
      
      <MapComponent 
        flights={visibleFlights}
        selectedFlight={selectedFlight}
        onSelectFlight={handleSelectFlight}
        center={mapView.center}
        zoom={mapView.zoom}
        trails={trailsRef.current}
        showAllTrails={showAllTrails}
        trailColorMode={trailColorMode}
        updateKey={trailsUpdateKey}
      />

      {selectedFlight && (
        <TelemetryHUD 
          flight={selectedFlight} 
          onClose={() => {
            setSelectedFlight(null);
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
            <span className="font-bold text-primary">TRAILS</span>
            <span>{trailsRef.current.size.toLocaleString()} BUFFERED</span>
          </div>
        </div>
      </div>
    </div>
  );
}
