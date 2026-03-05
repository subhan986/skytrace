
import { NextResponse } from 'next/server';

const OPENSKY_URL = 'https://opensky-network.org/api/states/all';

export async function GET() {
  try {
    const response = await fetch(OPENSKY_URL, {
      next: { revalidate: 10 }, // Basic rate limit cache
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch flight data' }, { status: response.status });
    }

    const data = await response.json();
    
    // Map the array-based response to object-based for easier handling
    const flights = data.states?.map((state: any[]) => ({
      icao24: state[0],
      callsign: state[1]?.trim() || 'N/A',
      originCountry: state[2],
      timePosition: state[3],
      lastContact: state[4],
      longitude: state[5],
      latitude: state[6],
      baroAltitude: state[7],
      onGround: state[8],
      velocity: state[9],
      trueTrack: state[10],
      verticalRate: state[11],
      sensors: state[12],
      geoAltitude: state[13],
      squawk: state[14],
      spi: state[15],
      positionSource: state[16],
    })).filter((f: any) => f.latitude !== null && f.longitude !== null);

    return NextResponse.json({ flights });
  } catch (error) {
    console.error('OpenSky Proxy Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
