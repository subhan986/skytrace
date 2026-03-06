
"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Flight, Airport, FlightTrail, TrailPoint, TrailColorMode, MapLayer, RadarSettings } from '@/types/flight';
import TelemetryHUD from './TelemetryHUD';
import OverlayControls from './OverlayControls';
import { Progress } from '@/components/ui/progress';

const MapComponent = dynamic(() => import('./MapComponent.client'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-background flex items-center justify-center text-primary font-code uppercase text-xs tracking-widest">Waking Tactical Core...</div>
});

const hasMovedSignificantly = (p1: TrailPoint, lat: number, lng: number) => {
  if (!p1) return true;
  const R = 6371e3;
  const φ1 = p1.lat * Math.PI/180;
  const φ2 = lat * Math.PI/180;
  const Δφ = (lat-p1.lat) * Math.PI/180;
  const Δλ = (lng-p1.lng) * Math.PI/180;
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const d = R * c;
  return d > 50; 
};

export default function TrackerContainer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [mapView, setMapView] = useState<{center: [number, number], zoom: number}>({
    center: [51.5074, -0.1278],
    zoom: 6
  });
  
  const trailsRef = useRef<Map<string, FlightTrail>>(new Map());
  const [trailsUpdateKey, setTrailsUpdateKey] = useState(0); 
  
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [densityLimit, setDensityLimit] = useState(500);
  const [mapLayer, setMapLayer] = useState<MapLayer>('dark');
  
  const [showAllTrails, setShowAllTrails] = useState(true);
  const [trailColorMode, setTrailColorMode] = useState<TrailColorMode>('altitude');
  
  const [settings, setSettings] = useState<RadarSettings>({
    showGroundTraffic: false,
    showLabels: true,
    showAirports: true,
    units: 'aviation',
    globeMode: false,
    altitudeFilter: [0, 50000],
    speedFilter: [0, 1000]
  });

  const fetchFlights = useCallback(async () => {
    try {
      const response = await fetch('/api/flights');
      const data = await response.json();
      if (data.flights) {
        const now = Date.now();
        const updatedFlights: Flight[] = data.flights;
        setFlights(updatedFlights);
        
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
            if (trail.points.length > 200) trail.points.shift();
          }
        });

        for (const [icao, trail] of trailsRef.current.entries()) {
          if (now - trail.lastSeen > 120000) trailsRef.current.delete(icao);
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
    }, 100);
    
    fetchFlights();
    const poll = setInterval(fetchFlights, 12000);
    
    return () => {
      clearInterval(interval);
      clearInterval(poll);
    };
  }, [fetchFlights]);

  const filteredFlights = useMemo(() => {
    return flights.filter(f => {
      if (!settings.showGroundTraffic && f.onGround) return false;
      const alt = (f.baroAltitude || 0) * 3.28084;
      if (alt < settings.altitudeFilter[0] || alt > settings.altitudeFilter[1]) return false;
      return true;
    });
  }, [flights, settings]);

  const visibleFlights = useMemo(() => {
    if (densityLimit >= 5000) return filteredFlights;
    const filtered = filteredFlights.slice(0, densityLimit);
    if (selectedFlight && !filtered.find(f => f.icao24 === selectedFlight.icao24)) {
      filtered.push(selectedFlight);
    }
    return filtered;
  }, [filteredFlights, densityLimit, selectedFlight]);

  const handleSelectFlight = (flight: Flight) => {
    setSelectedFlight(flight);
  };

  const handleSearchAirport = (airport: Airport) => {
    setMapView({
      center: [airport.lat, airport.lng],
      zoom: 12
    });
  };

  const updateSettings = (newSettings: Partial<RadarSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  if (isInitializing && loadingProgress < 100) {
    return (
      <div className="fixed inset-0 bg-[#0a0b0d] flex flex-col items-center justify-center p-6 z-[100]">
        <div className="w-full max-w-xs space-y-6">
          <div className="text-center">
            <h1 className="text-4xl font-black text-primary tracking-tighter italic">SKYTRACE</h1>
            <p className="text-[10px] font-bold text-muted-foreground tracking-[0.4em] uppercase mt-2">Initializing Orbital Link</p>
          </div>
          <Progress value={loadingProgress} className="h-1 bg-white/5" />
          <div className="flex justify-between font-code text-[9px] text-muted-foreground uppercase tracking-widest">
            <span>SIGINT Stream</span>
            <span className="text-primary">{Math.round(loadingProgress)}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-screen h-screen overflow-hidden transition-all duration-1000 ${settings.globeMode ? 'bg-[#050607]' : 'bg-background'}`}>
      <OverlayControls 
        onSearchAirport={handleSearchAirport} 
        densityLimit={densityLimit}
        onDensityChange={setDensityLimit}
        showAllTrails={showAllTrails}
        onToggleTrails={setShowAllTrails}
        trailColorMode={trailColorMode}
        onTrailColorModeChange={setTrailColorMode}
        mapLayer={mapLayer}
        onMapLayerChange={setMapLayer}
        settings={settings}
        onSettingsChange={updateSettings}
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
        mapLayer={mapLayer}
        settings={settings}
        updateKey={trailsUpdateKey}
      />

      {selectedFlight && (
        <TelemetryHUD 
          flight={selectedFlight} 
          onClose={() => setSelectedFlight(null)} 
        />
      )}

      {/* Stats Overlay */}
      <div className="fixed bottom-6 left-6 z-40 bg-card/90 backdrop-blur-md p-3 rounded-lg border border-white/5 shadow-2xl pointer-events-none">
        <div className="flex items-center gap-6 text-[9px] font-code text-muted-foreground uppercase tracking-wider">
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">Status</span>
            <span className="text-white flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" />
              LIVE FEED
            </span>
          </div>
          <div className="w-[1px] h-6 bg-white/10" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">Tracks</span>
            <span className="text-white">{visibleFlights.length.toLocaleString()} DETECTED</span>
          </div>
          <div className="w-[1px] h-6 bg-white/10" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-primary">Environment</span>
            <span className="text-white">{mapLayer.toUpperCase()} / {settings.globeMode ? '3D GLOBE' : '2D RADAR'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
