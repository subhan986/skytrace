"use client";

import React, { useState } from 'react';
import { Flight } from '@/types/flight';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Plane, ChevronRight, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface FlightListProps {
  flights: Flight[];
  onSelect: (flight: Flight) => void;
  selectedId?: string;
}

export default function FlightList({ flights, onSelect, selectedId }: FlightListProps) {
  const [filter, setFilter] = useState('');

  const filtered = flights.filter(f => {
    // Robust safety checks for search filtering
    const callsign = (f.callsign || '').toLowerCase();
    const icao = (f.icao24 || '').toLowerCase();
    const search = filter.toLowerCase();
    return callsign.includes(search) || icao.includes(search);
  });

  return (
    <div className="fixed top-32 left-6 bottom-[360px] w-64 z-40 flex flex-col gap-3 group">
      <div className="flex-1 flex flex-col p-2 bg-card/90 backdrop-blur-md rounded-lg border border-white/5 shadow-2xl transition-all duration-300 group-hover:border-primary/20 overflow-hidden">
        <div className="relative mb-2">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" size={12} />
          <Input 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="FILTER TRACKS..."
            className="h-7 pl-7 text-[10px] font-code bg-white/5 border-none focus-visible:ring-1 focus-visible:ring-primary/30 uppercase"
          />
        </div>
        
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-1 pr-3">
            {filtered.map((flight) => (
              <button
                key={flight.icao24}
                onClick={() => onSelect(flight)}
                className={`flex items-center justify-between p-2 rounded-md transition-all text-left ${
                  selectedId === flight.icao24 
                    ? 'bg-primary text-black' 
                    : 'hover:bg-white/5 text-muted-foreground hover:text-white'
                }`}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold tracking-tight">
                    {flight.callsign || 'UNKNOWN'}
                  </span>
                  <div className="flex items-center gap-1.5 text-[8px] font-code opacity-70">
                    <Plane size={8} />
                    <span>{Math.round((flight.baroAltitude || 0) * 3.28084).toLocaleString()} FT</span>
                  </div>
                </div>
                {selectedId === flight.icao24 && <ChevronRight size={12} />}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="p-4 text-center text-[9px] text-muted-foreground uppercase tracking-widest italic">
                No Tracks Found
              </div>
            )}
          </div>
        </ScrollArea>
        
        <div className="mt-2 pt-2 border-t border-white/5 flex justify-between items-center px-1 shrink-0">
          <span className="text-[9px] font-bold text-muted-foreground uppercase">Active Signals</span>
          <Badge variant="outline" className="h-4 px-1 text-[8px] border-primary/20 text-primary">
            {filtered.length}
          </Badge>
        </div>
      </div>
    </div>
  );
}
