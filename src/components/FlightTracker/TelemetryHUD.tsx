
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
    <Card className="fixed bottom-6 right-6 w-80 shadow-2xl border-primary/20 bg-background/95 backdrop-blur-sm z-50 animate-in slide-in-from-right-10">
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-code text-primary bg-primary/5">
            {flight.icao24.toUpperCase()}
          </Badge>
          <CardTitle className="text-xl font-bold tracking-tight">
            {flight.callsign}
          </CardTitle>
        </div>
        <button 
          onClick={onClose}
          className="p-1 hover:bg-muted rounded-full transition-colors"
        >
          <X size={18} />
        </button>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 space-y-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Globe size={12} />
          <span>Origin: {flight.originCountry}</span>
        </div>

        <Separator />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              <Navigation size={10} /> Altitude
            </label>
            <div className="font-code text-lg font-semibold text-primary">
              {formatAltitude(flight.baroAltitude)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              <Wind size={10} /> Ground Speed
            </label>
            <div className="font-code text-lg font-semibold text-primary">
              {formatSpeed(flight.velocity)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              {flight.verticalRate && flight.verticalRate > 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
              Vertical Rate
            </label>
            <div className={`font-code text-lg font-semibold ${flight.verticalRate && flight.verticalRate !== 0 ? 'text-accent' : 'text-primary'}`}>
              {formatVerticalRate(flight.verticalRate)}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              <Info size={10} /> Squawk
            </label>
            <div className="font-code text-lg font-semibold text-primary">
              {flight.squawk || '7000'}
            </div>
          </div>
        </div>

        <Separator />

        <div className="flex justify-between items-center text-[10px] font-code text-muted-foreground">
          <div className="flex flex-col">
            <span>LAT: {flight.latitude?.toFixed(4)}</span>
            <span>LNG: {flight.longitude?.toFixed(4)}</span>
          </div>
          <div className="text-right">
            <span>HEADING: {Math.round(flight.trueTrack || 0)}°</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
