
"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Flight, Airport, FlightTrail, TrailPoint, TrailColorMode, MapLayer, RadarSettings } from '@/types/flight';
import TelemetryHUD from './TelemetryHUD';
import OverlayControls from './OverlayControls';
import FlightList from './FlightList';
import { Progress } from '@/components/ui/progress';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Bar, BarChart, XAxis, YAxis, ResponsiveContainer, Line, LineChart } from 'recharts';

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
    autoFollow: true,
    altitudeFilter: [0, 50000],
    speedFilter: [0, 1000],
    showWeather: false,
    showRangeRings: false,
    showCompass: true,
    watchlist: []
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
          if (updated) {
            setSelectedFlight(updated);
            if (settings.autoFollow && updated.latitude && updated.longitude) {
              setMapView(prev => ({
                ...prev,
                center: [updated.latitude!, updated.longitude!]
              }));
            }
          }
        }
      }
    } catch (error) {
      console.error('Radar sync error:', error);
    } finally {
      setIsInitializing(false);
    }
  }, [selectedFlight, settings.autoFollow]);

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

  // Analytics Data: Altitude Distribution
  const altitudeChartData = useMemo(() => {
    const bins = [0, 10000, 20000, 30000, 40000, 50000];
    const labels = ['0-10k', '10-20k', '20-30k', '30-40k', '40k+'];
    const counts = [0, 0, 0, 0, 0];
    
    visibleFlights.forEach(f => {
      const alt = (f.baroAltitude || 0) * 3.28084;
      for (let i = 0; i < bins.length - 1; i++) {
        if (alt >= bins[i] && alt < bins[i+1]) {
          counts[i]++;
          break;
        }
      }
      if (alt >= bins[bins.length-1]) counts[counts.length-1]++;
    });

    return labels.map((label, i) => ({ label, count: counts[i] }));
  }, [visibleFlights]);

  const speedChartData = useMemo(() => {
    const bins = [0, 100, 250, 400, 550, 700];
    const labels = ['Lo', 'Tax', 'App', 'Crz', 'Hi'];
    const counts = [0, 0, 0, 0, 0];
    
    visibleFlights.forEach(f => {
      const speed = (f.velocity || 0) * 1.94384;
      for (let i = 0; i < bins.length - 1; i++) {
        if (speed >= bins[i] && speed < bins[i+1]) {
          counts[i]++;
          break;
        }
      }
      if (speed >= bins[bins.length-1]) counts[counts.length-1]++;
    });

    return labels.map((label, i) => ({ label, count: counts[i] }));
  }, [visibleFlights]);

  const handleSelectFlight = (flight: Flight) => {
    setSelectedFlight(flight);
    if (flight.latitude && flight.longitude) {
      setMapView({
        center: [flight.latitude, flight.longitude],
        zoom: 10
      });
    }
  };

  const handleSearch = (query: string) => {
    const flight = flights.find(f => f.callsign.toLowerCase() === query.toLowerCase() || f.icao24.toLowerCase() === query.toLowerCase());
    if (flight) {
      handleSelectFlight(flight);
    }
  };

  const updateSettings = (newSettings: Partial<RadarSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const toggleWatchlist = (icao: string) => {
    setSettings(prev => {
      const isWatched = prev.watchlist.includes(icao);
      return {
        ...prev,
        watchlist: isWatched 
          ? prev.watchlist.filter(id => id !== icao)
          : [...prev.watchlist, icao]
      };
    });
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
        onSearchAirport={(a) => setMapView({ center: [a.lat, a.lng], zoom: 12 })} 
        onSearchFlight={handleSearch}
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
      
      <FlightList 
        flights={visibleFlights} 
        onSelect={handleSelectFlight} 
        selectedId={selectedFlight?.icao24} 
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
          autoFollow={settings.autoFollow}
          onToggleFollow={(v) => updateSettings({ autoFollow: v })}
          isWatched={settings.watchlist.includes(selectedFlight.icao24)}
          onToggleWatchlist={() => toggleWatchlist(selectedFlight.icao24)}
        />
      )}

      {/* Stats & Analytics Overlay */}
      <div className="fixed bottom-6 left-6 z-40 flex flex-col gap-4">
        <div className="bg-card/90 backdrop-blur-md p-4 rounded-lg border border-white/5 shadow-2xl pointer-events-none w-72">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Aviation Telemetry</span>
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[8px] text-muted-foreground uppercase font-bold">Alt Density</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={altitudeChartData}>
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[1, 1, 0, 0]} />
                    <XAxis dataKey="label" hide />
                    <YAxis hide />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[8px] text-muted-foreground uppercase font-bold">Speed Profile</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={speedChartData}>
                    <Bar dataKey="count" fill="hsl(var(--accent))" radius={[1, 1, 0, 0]} />
                    <XAxis dataKey="label" hide />
                    <YAxis hide />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-[9px] font-code text-muted-foreground uppercase tracking-wider">
            <div className="flex flex-col gap-0.5">
              <span className="font-bold text-primary">Live Feeds</span>
              <span className="text-white">{visibleFlights.length.toLocaleString()} DETECTED</span>
            </div>
            <div className="w-[1px] h-6 bg-white/10" />
            <div className="flex flex-col gap-0.5 text-right">
              <span className="font-bold text-primary">Watchlist</span>
              <span className="text-white">{settings.watchlist.length} TARGETS</span>
            </div>
          </div>
        </div>

        {/* Squawk Emergency Alerts */}
        {visibleFlights.some(f => f.squawk === '7700' || f.squawk === '7600' || f.squawk === '7500') && (
          <div className="bg-destructive/20 backdrop-blur-md p-3 rounded-lg border border-destructive/50 shadow-2xl w-72 animate-pulse">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-destructive" />
              <span className="text-[10px] font-black text-destructive uppercase tracking-widest">Priority Squawk Alert</span>
            </div>
            {visibleFlights.filter(f => ['7700', '7600', '7500'].includes(f.squawk || '')).map(f => (
              <div key={f.icao24} className="flex justify-between items-center text-[10px] font-code py-1">
                <span className="text-white font-bold">{f.callsign || f.icao24}</span>
                <span className="text-destructive font-black">SQ {f.squawk}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
