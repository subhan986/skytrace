
"use client";

import React from 'react';
import { Flight } from '@/types/flight';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Plane, Navigation, Wind, ArrowUpRight, ArrowDownRight, Globe, Info, X } from 'lucide-react';

interface TelemetryHUDProps {
  flight: Flight | null;
  onClose: () => void;
}

export default function TelemetryHUD({ flight, onClose }: TelemetryHUDProps) {
  if (!flight) return null;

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
        <button 
          onClick={onClose}
          className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-muted-foreground"
        >
          <X size={16} />
        </button>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 space-y-4">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
          <Globe size={10} className="text-primary" />
          <span>Origin: {flight.originCountry}</span>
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
