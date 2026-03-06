
"use client";

import React, { useMemo } from 'react';
import { Flight } from '@/types/flight';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Plane, Navigation, Wind, ArrowUpRight, ArrowDownRight, Globe, Info, X, MapPin, Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TelemetryHUDProps {
  flight: Flight | null;
  onClose: () => void;
  autoFollow: boolean;
  onToggleFollow: (v: boolean) => void;
}

const MAJOR_AIRPORTS = [
  { name: 'JFK', lat: 40.6413, lng: -73.7781 },
  { name: 'LHR', lat: 51.4700, lng: -0.4543 },
  { name: 'SIN', lat: 1.3644, lng: 103.9915 },
  { name: 'DXB', lat: 25.2532, lng: 55.3657 },
  { name: 'HND', lat: 35.5494, lng: 139.7798 },
];

export default function TelemetryHUD({ flight, onClose, autoFollow, onToggleFollow }: TelemetryHUDProps) {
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

    // Approximate conversion to NM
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

  return (
    <Card className="fixed bottom-6 right-6 w-80 shadow-2xl border-white/10 bg-black/90 backdrop-blur-xl z-50 animate-in slide-in-from-right-10 rounded-lg">
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="font-code text-primary border-primary/20 bg-primary/5 rounded">
            {flight.icao24.toUpperCase()}
          </Badge>
          <CardTitle className="text-lg font-bold tracking-tight text-white">
            {flight.callsign}
          </CardTitle>
        </div>
        <div className="flex items-center gap-1">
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
            <Globe size={10} className="text-primary" />
            <span>Origin: {flight.originCountry}</span>
          </div>
          {nearestAirport && (
            <div className="flex items-center gap-1.5 text-[9px] font-code text-accent uppercase">
              <MapPin size={10} />
              <span>{nearestAirport.distance} NM TO {nearestAirport.name}</span>
            </div>
          )}
        </div>

        <Separator className="bg-white/5" />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1.5">
              <Navigation size={9} /> Altitude
            </label>
            <div className="font-code text-base font-semibold text-primary">
              {formatAltitude(flight.baroAltitude)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1.5">
              <Wind size={9} /> Ground Speed
            </label>
            <div className="font-code text-base font-semibold text-primary">
              {formatSpeed(flight.velocity)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1.5">
              {flight.verticalRate && flight.verticalRate > 0 ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
              Vertical Rate
            </label>
            <div className={`font-code text-base font-semibold ${flight.verticalRate && flight.verticalRate !== 0 ? 'text-accent' : 'text-primary'}`}>
              {formatVerticalRate(flight.verticalRate)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1.5">
              <Info size={9} /> Squawk
            </label>
            <div className="font-code text-base font-semibold text-primary">
              {flight.squawk || '7000'}
            </div>
          </div>
        </div>

        <Separator className="bg-white/5" />

        <div className="flex justify-between items-center text-[9px] font-code text-muted-foreground">
          <div className="flex flex-col gap-0.5">
            <span>POS: {flight.latitude?.toFixed(4)}, {flight.longitude?.toFixed(4)}</span>
          </div>
          <div className="text-right">
            <span>HDG: {Math.round(flight.trueTrack || 0)}°</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
