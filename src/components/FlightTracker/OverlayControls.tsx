"use client";

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Map as MapIcon, Layers, Satellite, Mountain, Crosshair, Radar, Activity } from 'lucide-react';
import { MapLayer, Airport } from '@/types/flight';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

const MAJOR_AIRPORTS: Airport[] = [
  { name: 'John F. Kennedy', iata: 'JFK', icao: 'KJFK', city: 'New York', country: 'USA', lat: 40.6413, lng: -73.7781, altitude: 13 },
  { name: 'London Heathrow', iata: 'LHR', icao: 'EGLL', city: 'London', country: 'UK', lat: 51.4700, lng: -0.4543, altitude: 25 },
  { name: 'Singapore Changi', iata: 'SIN', icao: 'WSSS', city: 'Singapore', country: 'Singapore', lat: 1.3644, lng: 103.9915, altitude: 7 },
  { name: 'Tokyo Haneda', iata: 'HND', icao: 'RJTT', city: 'Tokyo', country: 'Japan', lat: 35.5494, lng: 139.7798, altitude: 6 },
  { name: 'Dubai International', iata: 'DXB', icao: 'OMDB', city: 'Dubai', country: 'UAE', lat: 25.2532, lng: 55.3657, altitude: 19 },
];

interface OverlayControlsProps {
  onSearchAirport: (airport: Airport) => void;
  onLayerChange: (layer: MapLayer) => void;
  activeLayer: MapLayer;
  densityLimit: number;
  onDensityChange: (value: number) => void;
}

export default function OverlayControls({ 
  onSearchAirport, 
  onLayerChange, 
  activeLayer,
  densityLimit,
  onDensityChange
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
        <div className="flex items-center gap-2 p-2 bg-background/95 backdrop-blur-sm rounded-xl shadow-xl border border-primary/10">
          <div className="p-2 bg-primary text-primary-foreground rounded-lg shadow-inner">
            <Radar size={24} />
          </div>
          <div className="pr-4">
            <h1 className="text-xl font-black text-primary leading-none">SKYTRACE</h1>
            <p className="text-[10px] font-bold text-accent tracking-[0.2em]">RADAR LIVE</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex items-center w-80 gap-2 p-1.5 bg-background/95 backdrop-blur-sm rounded-xl shadow-xl border border-primary/10">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <Input 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search Airport (JFK, LHR...)" 
              className="pl-10 h-10 border-none bg-transparent focus-visible:ring-0 text-sm"
            />
          </div>
          <Button type="submit" size="sm" className="rounded-lg h-9 bg-primary hover:bg-primary/90">
            Warp
          </Button>
        </form>
      </div>

      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="h-12 w-12 rounded-xl shadow-xl bg-background/95 backdrop-blur-sm text-primary hover:bg-muted border border-primary/10">
              {activeLayer === 'standard' && <MapIcon size={24} />}
              {activeLayer === 'satellite' && <Satellite size={24} />}
              {activeLayer === 'terrain' && <Mountain size={24} />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 p-1 rounded-xl shadow-2xl border-primary/10">
            <DropdownMenuItem onClick={() => onLayerChange('standard')} className="flex items-center gap-3 p-3 cursor-pointer">
              <MapIcon size={18} /> <span>Standard</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayerChange('satellite')} className="flex items-center gap-3 p-3 cursor-pointer">
              <Satellite size={18} /> <span>Satellite</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onLayerChange('terrain')} className="flex items-center gap-3 p-3 cursor-pointer">
              <Mountain size={18} /> <span>Terrain</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Popover>
          <PopoverTrigger asChild>
            <Button size="icon" className="h-12 w-12 rounded-xl shadow-xl bg-background/95 backdrop-blur-sm text-primary hover:bg-muted border border-primary/10">
              <Activity size={24} />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="left" className="w-64 p-4 rounded-xl shadow-2xl border-primary/10">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Flight Density</Label>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-code text-primary">{densityLimit} Aircraft</span>
                  <span className="text-[10px] font-code text-muted-foreground">MAX: 3000</span>
                </div>
                <Slider 
                  value={[densityLimit]} 
                  onValueChange={(vals) => onDensityChange(vals[0])}
                  min={100} 
                  max={3000} 
                  step={100}
                  className="py-4"
                />
              </div>
              <p className="text-[10px] text-muted-foreground leading-tight italic">
                Higher density may impact radar smoothness on some devices.
              </p>
            </div>
          </PopoverContent>
        </Popover>

        <Button size="icon" className="h-12 w-12 rounded-xl shadow-xl bg-background/95 backdrop-blur-sm text-primary hover:bg-muted border border-primary/10">
          <Layers size={24} />
        </Button>
        
        <Button size="icon" className="h-12 w-12 rounded-xl shadow-xl bg-background/95 backdrop-blur-sm text-primary hover:bg-muted border border-primary/10">
          <Crosshair size={24} />
        </Button>
      </div>
    </>
  );
}
