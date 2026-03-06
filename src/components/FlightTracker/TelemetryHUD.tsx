
"use client";

import React, { useMemo } from 'react';
import { Flight } from '@/types/flight';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Plane, 
  Navigation, 
  Wind, 
  Activity, 
  Info, 
  X, 
  MapPin, 
  Crosshair, 
  Star,
  History
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TelemetryHUDProps {
  flight: Flight | null;
  onClose: () => void;
  autoFollow: boolean;
  onToggleFollow: (v: boolean) => void;
  isWatched: boolean;
  onToggleWatchlist: () => void;
}

const MAJOR_AIRPORTS = [
  { name: 'JFK', lat: 40.6413, lng: -73.7781 },
  { name: 'LHR', lat: 51.4700, lng: -0.4543 },
  { name: 'SIN', lat: 1.3644, lng: 103.9915 },
  { name: 'DXB', lat: 25.2532, lng: 55.3657 },
  { name: 'HND', lat: 35.5494, lng: 139.7798 },
];

const getCountryFlag = (country: string) => {
  const flags: Record<string, string> = {
    'United States': '🇺🇸',
    'United Kingdom': '🇬🇧',
    'Germany': '🇩🇪',
    'France': '🇫🇷',
    'Japan': '🇯🇵',
    'China': '🇨🇳',
    'Brazil': '🇧🇷',
    'Canada': '🇨🇦',
    'United Arab Emirates': '🇦🇪',
    'Singapore': '🇸🇬',
    'Australia': '🇦🇺',
    'Switzerland': '🇨🇭',
    'Ireland': '🇮🇪'
  };
  return flags[country] || '🌐';
};

export default function TelemetryHUD({ 
  flight, 
  onClose, 
  autoFollow, 
  onToggleFollow,
  isWatched,
  onToggleWatchlist
}: TelemetryHUDProps) {
  if (!flight) return null;

  const nearestAirport = useMemo(() => {
    if (!flight.latitude || !flight.longitude) return null;
    let minDistance = Infinity;
    let closest = null;

    MAJOR_AIRPORTS.forEach(ap => {
      const d = Math.sqrt(Math.pow(ap.lat - flight.latitude!, 2) + Math.pow(ap.lng - flight.longitude!, 2));
      if (d < minDistance) {
        minDistance = d;
        closest = ap;
      }
    });

    const nm = Math.round(minDistance * 60);
    return { name: closest?.name, distance: nm };
  }, [flight.latitude, flight.longitude]);

  const formatAltitude = (meters: number | null) => {
    if (meters === null) return '---';
    const feet = Math.round(meters * 3.28084);
    return `${feet.toLocaleString()} FT`;
  };

  const formatSpeed = (ms: number | null) => {
    if (ms === null) return '---';
    const knots = Math.round(ms * 1.94384);
    return `${knots} KTS`;
  };

  const formatVerticalRate = (ms: number | null) => {
    if (ms === null) return '0 FPM';
    const fpm = Math.round(ms * 196.85);
    return `${fpm > 0 ? '+' : ''}${fpm} FPM`;
  };

  const aircraftType = useMemo(() => {
    const alt = (flight.baroAltitude || 0) * 3.28084;
    const speed = (flight.velocity || 0) * 1.94384;
    if (alt > 25000 && speed > 400) return 'HEAVY JET';
    if (alt > 15000 && speed > 250) return 'MEDIUM TRANSPORT';
    if (flight.onGround) return 'GROUND VEHICLE';
    return 'LIGHT CRAFT';
  }, [flight]);

  return (
    <Card className="fixed bottom-6 right-6 w-80 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] border-white/10 bg-black/40 backdrop-blur-2xl z-50 animate-in slide-in-from-right-10 rounded-xl overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary opacity-50" />
      
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className={`font-code ${flight.squawk === '7700' ? 'text-destructive border-destructive animate-pulse' : 'text-primary border-primary/20'} bg-primary/5 rounded-lg`}>
            {flight.icao24.toUpperCase()}
          </Badge>
          <div className="flex flex-col">
            <CardTitle className="text-lg font-bold tracking-tight text-white leading-none">
              {flight.callsign}
            </CardTitle>
            <span className="text-[8px] font-code text-muted-foreground uppercase tracking-widest mt-1">
              {aircraftType}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className={`h-8 w-8 rounded-full ${isWatched ? 'text-accent' : 'text-muted-foreground'}`}
            onClick={onToggleWatchlist}
          >
            <Star size={14} fill={isWatched ? "currentColor" : "none"} />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className={`h-8 w-8 rounded-full ${autoFollow ? 'text-primary' : 'text-muted-foreground'}`}
            onClick={() => onToggleFollow(!autoFollow)}
          >
            <Crosshair size={14} />
          </Button>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-muted-foreground"
          >
            <X size={16} />
          </button>
        </div>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
            <span className="text-lg">{getCountryFlag(flight.originCountry)}</span>
            <span>{flight.originCountry}</span>
          </div>
          {nearestAirport && (
            <div className="flex items-center gap-1.5 text-[9px] font-code text-accent uppercase">
              <MapPin size={10} />
              <span>{nearestAirport.distance} NM TO {nearestAirport.name}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/5 p-3 rounded-lg space-y-1 border border-white/5">
            <label className="text-[8px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
              <Navigation size={8} className="text-primary" /> Altitude
            </label>
            <div className="font-code text-base font-semibold text-primary">
              {formatAltitude(flight.baroAltitude)}
            </div>
          </div>
          <div className="bg-white/5 p-3 rounded-lg space-y-1 border border-white/5">
            <label className="text-[8px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
              <Wind size={8} className="text-primary" /> Speed
            </label>
            <div className="font-code text-base font-semibold text-primary">
              {formatSpeed(flight.velocity)}
            </div>
          </div>
          <div className="bg-white/5 p-3 rounded-lg space-y-1 border border-white/5">
            <label className="text-[8px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
              <Activity size={8} className="text-accent" /> Vert Rate
            </label>
            <div className={`font-code text-sm font-semibold ${flight.verticalRate && flight.verticalRate !== 0 ? 'text-accent' : 'text-primary'}`}>
              {formatVerticalRate(flight.verticalRate)}
            </div>
          </div>
          <div className="bg-white/5 p-3 rounded-lg space-y-1 border border-white/5">
            <label className="text-[8px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
              <Info size={8} className="text-primary" /> Squawk
            </label>
            <div className={`font-code text-sm font-semibold ${['7700','7600','7500'].includes(flight.squawk || '') ? 'text-destructive' : 'text-primary'}`}>
              {flight.squawk || '7000'}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[8px] font-bold text-muted-foreground uppercase">Heading Vector</span>
            <span className="text-[8px] font-code text-white">{Math.round(flight.trueTrack || 0)}°</span>
          </div>
          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-500 shadow-[0_0_8px_rgba(24acc15,0.5)]" 
              style={{ width: `${((flight.trueTrack || 0) / 360) * 100}%` }} 
            />
          </div>
        </div>

        <div className="flex justify-between items-center text-[9px] font-code text-muted-foreground pt-2 border-t border-white/10">
          <div className="flex flex-col gap-0.5">
            <span>POS: {flight.latitude?.toFixed(4)}, {flight.longitude?.toFixed(4)}</span>
          </div>
          <div className="text-right flex items-center gap-1">
            <History size={10} />
            <span>LAST: {Math.round((Date.now() / 1000 - (flight.lastContact || 0)))}s AGO</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
