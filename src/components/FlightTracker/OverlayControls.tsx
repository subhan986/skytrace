
"use client";

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Map as MapIcon, Layers, Satellite, Crosshair, Radar, Activity, Route, Palette } from 'lucide-react';
import { MapLayer, Airport, TrailColorMode } from '@/types/flight';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MAJOR_AIRPORTS: Airport[] = [
  { name: 'John F. Kennedy', iata: 'JFK', icao: 'KJFK', city: 'New York', country: 'USA', lat: 40.6413, lng: -73.7781, altitude: 13 },
  { name: 'London Heathrow', iata: 'LHR', icao: 'EGLL', city: 'London', country: 'UK', lat: 51.4700, lng: -0.4543, altitude: 25 },
  { name: 'Singapore Changi', iata: 'SIN', icao: 'WSSS', city: 'Singapore', country: 'Singapore', lat: 1.3644, lng: 103.9915, altitude: 7 },
  { name: 'Tokyo Haneda', iata: 'HND', icao: 'RJTT', city: 'Tokyo', country: 'Japan', lat: 35.5494, lng: 139.7798, altitude: 6 },
  { name: 'Dubai International', iata: 'DXB', icao: 'OMDB', city: 'Dubai', country: 'UAE', lat: 25.2532, lng: 55.3657, altitude: 19 },
];

interface OverlayControlsProps {
  onSearchAirport: (airport: Airport) => void;
  densityLimit: number;
  onDensityChange: (value: number) => void;
  showAllTrails: boolean;
  onToggleTrails: (show: boolean) => void;
  trailColorMode: TrailColorMode;
  onTrailColorModeChange: (mode: TrailColorMode) => void;
}

export default function OverlayControls({ 
  onSearchAirport, 
  densityLimit,
  onDensityChange,
  showAllTrails,
  onToggleTrails,
  trailColorMode,
  onTrailColorModeChange
}: OverlayControlsProps) {
  const [searchValue, setSearchValue] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const airport = MAJOR_AIRPORTS.find(
      a => a.iata.toLowerCase() === searchValue.toLowerCase() || a.icao.toLowerCase() === searchValue.toLowerCase()
    );
    if (airport) {
      onSearchAirport(airport);
      setSearchValue('');
    }
  };

  return (
    <>
      <div className="fixed top-6 left-6 z-50 flex flex-col gap-4">
        <div className="flex items-center gap-3 p-3 bg-card/90 backdrop-blur-md rounded-lg shadow-2xl border border-white/5">
          <div className="p-2 bg-primary text-black rounded shadow-inner">
            <Radar size={22} strokeWidth={2.5} />
          </div>
          <div className="pr-4">
            <h1 className="text-lg font-black text-primary tracking-tighter leading-none">SKYTRACE</h1>
            <p className="text-[9px] font-bold text-muted-foreground tracking-[0.3em] uppercase">Tactical System</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex items-center w-80 gap-2 p-1.5 bg-card/90 backdrop-blur-md rounded-lg shadow-2xl border border-white/5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="ICAO / IATA Search..." 
              className="pl-9 h-9 border-none bg-transparent focus-visible:ring-0 text-xs font-code uppercase"
            />
          </div>
          <Button type="submit" size="sm" className="rounded h-8 bg-primary text-black hover:bg-primary/80 text-[10px] font-bold">
            SCAN
          </Button>
        </form>
      </div>

      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3">
        <Popover>
          <PopoverTrigger asChild>
            <Button size="icon" className="h-11 w-11 rounded-lg shadow-2xl bg-card/90 backdrop-blur-md text-primary hover:bg-white/5 border border-white/5">
              <Activity size={20} />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="left" className="w-64 p-4 rounded-lg shadow-2xl border-white/10 bg-card/95">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Radar Sensitivity</Label>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-code text-primary">
                    {densityLimit >= 5000 ? 'UNLIMITED' : `${densityLimit} CONTACTS`}
                  </span>
                  <span className="text-[10px] font-code text-muted-foreground">ADAPTIVE</span>
                </div>
                <Slider 
                  value={[densityLimit]} 
                  onValueChange={(vals) => onDensityChange(vals[0])}
                  min={100} 
                  max={5000} 
                  step={100}
                  className="py-4"
                />
              </div>
              
              <div className="flex items-center justify-between py-2 border-t border-white/5">
                <div className="flex flex-col gap-0.5">
                  <Label className="text-[10px] font-bold uppercase tracking-[0.1em]">Flight Trails</Label>
                  <span className="text-[8px] text-muted-foreground uppercase">Toggle ADS-B History</span>
                </div>
                <Switch checked={showAllTrails} onCheckedChange={onToggleTrails} />
              </div>

              {showAllTrails && (
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <Label className="text-[10px] font-bold uppercase tracking-[0.1em]">Visual Mode</Label>
                  <Select value={trailColorMode} onValueChange={(v) => onTrailColorModeChange(v as TrailColorMode)}>
                    <SelectTrigger className="h-8 text-[10px] bg-background border-white/5 font-code">
                      <SelectValue placeholder="Select Trail Mode" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-white/10">
                      <SelectItem value="default" className="text-[10px] font-code">SOLID BLUE</SelectItem>
                      <SelectItem value="altitude" className="text-[10px] font-code">ALTITUDE GRADIENT</SelectItem>
                      <SelectItem value="fade" className="text-[10px] font-code">TEMPORAL FADE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <p className="text-[10px] text-muted-foreground/60 leading-tight">
                Increasing contact density and active trails may impact system telemetry updates.
              </p>
            </div>
          </PopoverContent>
        </Popover>

        <Button size="icon" className="h-11 w-11 rounded-lg shadow-2xl bg-card/90 backdrop-blur-md text-muted-foreground hover:bg-white/5 border border-white/5">
          <Crosshair size={20} />
        </Button>
      </div>
    </>
  );
}
