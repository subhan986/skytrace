
"use client";

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  Search, 
  Layers, 
  Settings2, 
  Radar, 
  Activity, 
  Globe, 
  Cloud,
  Circle,
  Compass,
  Star
} from 'lucide-react';
import { Airport, TrailColorMode, MapLayer, RadarSettings, Units } from '@/types/flight';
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
import { Separator } from '@/components/ui/separator';

const MAJOR_AIRPORTS: Airport[] = [
  { name: 'John F. Kennedy', iata: 'JFK', icao: 'KJFK', city: 'New York', country: 'USA', lat: 40.6413, lng: -73.7781, altitude: 13 },
  { name: 'London Heathrow', iata: 'LHR', icao: 'EGLL', city: 'London', country: 'UK', lat: 51.4700, lng: -0.4543, altitude: 25 },
  { name: 'Singapore Changi', iata: 'SIN', icao: 'WSSS', city: 'Singapore', country: 'Singapore', lat: 1.3644, lng: 103.9915, altitude: 7 },
  { name: 'Tokyo Haneda', iata: 'HND', icao: 'RJTT', city: 'Tokyo', country: 'Japan', lat: 35.5494, lng: 139.7798, altitude: 6 },
  { name: 'Dubai International', iata: 'DXB', icao: 'OMDB', city: 'Dubai', country: 'UAE', lat: 25.2532, lng: 55.3657, altitude: 19 },
];

interface OverlayControlsProps {
  onSearchAirport: (airport: Airport) => void;
  onSearchFlight: (callsign: string) => void;
  densityLimit: number;
  onDensityChange: (value: number) => void;
  showAllTrails: boolean;
  onToggleTrails: (show: boolean) => void;
  trailColorMode: TrailColorMode;
  onTrailColorModeChange: (mode: TrailColorMode) => void;
  mapLayer: MapLayer;
  onMapLayerChange: (layer: MapLayer) => void;
  settings: RadarSettings;
  onSettingsChange: (settings: Partial<RadarSettings>) => void;
}

export default function OverlayControls({ 
  onSearchAirport, 
  onSearchFlight,
  densityLimit,
  onDensityChange,
  showAllTrails,
  onToggleTrails,
  trailColorMode,
  onTrailColorModeChange,
  mapLayer,
  onMapLayerChange,
  settings,
  onSettingsChange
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
    } else {
      onSearchFlight(searchValue);
    }
  };

  return (
    <>
      <div className="fixed top-6 left-6 z-50">
        <div className="flex items-center gap-3 p-3 bg-card/90 backdrop-blur-md rounded-lg shadow-2xl border border-white/5">
          <div className="p-2 bg-primary text-black rounded shadow-inner">
            <Radar size={22} strokeWidth={2.5} />
          </div>
          <div className="pr-4 hidden sm:block">
            <h1 className="text-lg font-black text-primary tracking-tighter leading-none uppercase">SkyTrace</h1>
            <p className="text-[9px] font-bold text-muted-foreground tracking-[0.3em] uppercase">Tactical Radar V4</p>
          </div>
        </div>
      </div>

      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
        <form onSubmit={handleSearch} className="flex items-center w-64 sm:w-80 gap-2 p-1.5 bg-card/90 backdrop-blur-md rounded-lg shadow-2xl border border-white/5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input 
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="ICAO / CALLSIGN..." 
              className="pl-9 h-9 border-none bg-transparent focus-visible:ring-0 text-xs font-code uppercase"
            />
          </div>
          <Button type="submit" size="sm" className="rounded h-8 bg-primary text-black hover:bg-primary/80 text-[10px] font-bold shrink-0">
            SCAN
          </Button>
        </form>
      </div>

      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3">
        {/* Analytics & Performance */}
        <Popover>
          <PopoverTrigger asChild>
            <Button size="icon" className="h-11 w-11 rounded-lg shadow-2xl bg-card/90 backdrop-blur-md text-primary hover:bg-white/5 border border-white/5">
              <Activity size={20} />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="bottom" align="end" className="w-64 p-4 rounded-lg shadow-2xl border-white/10 bg-card/95">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Target Density</Label>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-code text-primary">
                    {densityLimit >= 5000 ? 'UNLIMITED' : `${densityLimit} TARGETS`}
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
                  <Label className="text-[10px] font-bold uppercase tracking-[0.1em]">Target Trails</Label>
                  <span className="text-[8px] text-muted-foreground uppercase">Flight History</span>
                </div>
                <Switch checked={showAllTrails} onCheckedChange={onToggleTrails} />
              </div>

              {showAllTrails && (
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <Label className="text-[10px] font-bold uppercase tracking-[0.1em]">Visualization Mode</Label>
                  <Select value={trailColorMode} onValueChange={(v) => onTrailColorModeChange(v as TrailColorMode)}>
                    <SelectTrigger className="h-8 text-[10px] bg-background border-white/5 font-code">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-white/10">
                      <SelectItem value="default" className="text-[10px] font-code">SOLID RADAR</SelectItem>
                      <SelectItem value="altitude" className="text-[10px] font-code">ALTITUDE HEATMAP</SelectItem>
                      <SelectItem value="fade" className="text-[10px] font-code">TEMPORAL DECAY</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Tactical Overlays */}
        <Popover>
          <PopoverTrigger asChild>
            <Button size="icon" className="h-11 w-11 rounded-lg shadow-2xl bg-card/90 backdrop-blur-md text-white hover:bg-white/5 border border-white/5">
              <Layers size={20} />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="bottom" align="end" className="w-64 p-4 rounded-lg shadow-2xl border-white/10 bg-card/95">
            <div className="space-y-4">
              <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Tactical Overlays</Label>
              
              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <Cloud size={14} className="text-muted-foreground" />
                  <Label className="text-[10px] font-bold uppercase">Meteo Radar</Label>
                </div>
                <Switch checked={settings.showWeather} onCheckedChange={(v) => onSettingsChange({ showWeather: v })} />
              </div>

              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <Circle size={14} className="text-muted-foreground" />
                  <Label className="text-[10px] font-bold uppercase">Range Rings</Label>
                </div>
                <Switch checked={settings.showRangeRings} onCheckedChange={(v) => onSettingsChange({ showRangeRings: v })} />
              </div>

              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <Compass size={14} className="text-muted-foreground" />
                  <Label className="text-[10px] font-bold uppercase">Compass Rose</Label>
                </div>
                <Switch checked={settings.showCompass} onCheckedChange={(v) => onSettingsChange({ showCompass: v })} />
              </div>

              <Separator className="bg-white/5" />

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Watchlist Alerts</Label>
                <div className="p-2 bg-background/50 rounded border border-white/5 flex flex-col gap-1">
                  {settings.watchlist.length === 0 ? (
                    <span className="text-[8px] italic text-muted-foreground uppercase text-center py-2">No Active Watchlist</span>
                  ) : (
                    settings.watchlist.map(icao => (
                      <div key={icao} className="flex justify-between items-center px-1">
                        <span className="text-[9px] font-code text-primary">{icao}</span>
                        <Star size={8} fill="currentColor" className="text-accent" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* System Settings */}
        <Popover>
          <PopoverTrigger asChild>
            <Button size="icon" className="h-11 w-11 rounded-lg shadow-2xl bg-card/90 backdrop-blur-md text-white hover:bg-white/5 border border-white/5">
              <Settings2 size={20} />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="bottom" align="end" className="w-72 p-4 rounded-lg shadow-2xl border-white/10 bg-card/95">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Map Environment</Label>
                <Select value={mapLayer} onValueChange={(v) => onMapLayerChange(v as MapLayer)}>
                  <SelectTrigger className="h-9 text-[10px] bg-background border-white/5 font-code">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-white/10">
                    <SelectItem value="dark" className="text-[10px] font-code">TACTICAL DARK</SelectItem>
                    <SelectItem value="minimal" className="text-[10px] font-code">MINIMAL GREY</SelectItem>
                    <SelectItem value="satellite" className="text-[10px] font-code">SATELLITE IMAGERY</SelectItem>
                    <SelectItem value="light" className="text-[10px] font-code">STANDARD LIGHT</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator className="bg-white/5" />

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-[9px] uppercase font-bold">Ground</Label>
                    <Switch 
                      checked={settings.showGroundTraffic} 
                      onCheckedChange={(v) => onSettingsChange({ showGroundTraffic: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-[9px] uppercase font-bold">Labels</Label>
                    <Switch 
                      checked={settings.showLabels} 
                      onCheckedChange={(v) => onSettingsChange({ showLabels: v })}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-[9px] uppercase font-bold text-primary">Lock Cam</Label>
                    <Switch 
                      checked={settings.autoFollow} 
                      onCheckedChange={(v) => onSettingsChange({ autoFollow: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-[9px] uppercase font-bold text-primary">Globe Mode</Label>
                    <Switch 
                      checked={settings.globeMode} 
                      onCheckedChange={(v) => onSettingsChange({ globeMode: v })}
                    />
                  </div>
                </div>
              </div>

              <Separator className="bg-white/5" />

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Units of Measure</Label>
                <Select value={settings.units} onValueChange={(v) => onSettingsChange({ units: v as Units })}>
                  <SelectTrigger className="h-8 text-[10px] bg-background border-white/5 font-code">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-white/10">
                    <SelectItem value="aviation" className="text-[10px] font-code">AVIATION (FT/KTS)</SelectItem>
                    <SelectItem value="metric" className="text-[10px] font-code">METRIC (M/KMH)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-[9px] font-bold uppercase">
                    <span>Altitude Floor</span>
                    <span className="text-primary">{settings.altitudeFilter[1] === 50000 ? 'FL500+' : `${Math.round(settings.altitudeFilter[1])} FT`}</span>
                  </div>
                  <Slider 
                    value={settings.altitudeFilter} 
                    onValueChange={(v) => onSettingsChange({ altitudeFilter: v as [number, number] })}
                    max={50000}
                    step={1000}
                  />
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Button 
          onClick={() => onSettingsChange({ globeMode: !settings.globeMode })}
          size="icon" 
          className={`h-11 w-11 rounded-lg shadow-2xl transition-all duration-500 border border-white/5 ${settings.globeMode ? 'bg-primary text-black' : 'bg-card/90 backdrop-blur-md text-white hover:bg-white/5'}`}
        >
          <Globe size={20} className={settings.globeMode ? 'animate-spin-slow' : ''} />
        </Button>
      </div>
    </>
  );
}
