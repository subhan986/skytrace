
import { NextResponse } from 'next/server';

const OPENSKY_URL = 'https://opensky-network.org/api/states/all';
const ADSB_FI_URL = 'https://api.adsb.fi/v1/snapshot';

export async function GET() {
  try {
    // Initiate both fetches in parallel
    const [openSkyRes, adsbFiRes] = await Promise.allSettled([
      fetch(OPENSKY_URL, { next: { revalidate: 10 } }),
      fetch(ADSB_FI_URL, { next: { revalidate: 10 } })
    ]);

    const flightMap = new Map();

    // Process ADSB.fi Data (Often higher frequency for enthusiasts)
    if (adsbFiRes.status === 'fulfilled' && adsbFiRes.value.ok) {
      const adsbData = await adsbFiRes.value.json();
      if (adsbData.aircraft) {
        adsbData.aircraft.forEach((ac: any) => {
          if (ac.lat && ac.lon && ac.hex) {
            flightMap.set(ac.hex.toLowerCase(), {
              icao24: ac.hex.toLowerCase(),
              callsign: ac.flight?.trim() || 'N/A',
              originCountry: 'UNKNOWN', // ADSB.fi doesn't always provide registration country
              timePosition: Math.floor(Date.now() / 1000),
              lastContact: Math.floor(Date.now() / 1000),
              longitude: ac.lon,
              latitude: ac.lat,
              baroAltitude: ac.alt_baro === 'ground' ? 0 : (typeof ac.alt_baro === 'number' ? ac.alt_baro / 3.28084 : null),
              onGround: ac.alt_baro === 'ground',
              velocity: ac.gs ? ac.gs / 1.94384 : null,
              trueTrack: ac.track || null,
              verticalRate: ac.baro_rate ? ac.baro_rate / 196.85 : null,
              sensors: null,
              geoAltitude: ac.alt_geom ? ac.alt_geom / 3.28084 : null,
              squawk: ac.squawk || null,
              spi: false,
              positionSource: 0,
            });
          }
        });
      }
    }

    // Process OpenSky Data (Excellent global baseline)
    if (openSkyRes.status === 'fulfilled' && openSkyRes.value.ok) {
      const data = await openSkyRes.value.json();
      data.states?.forEach((state: any[]) => {
        const icao = state[0].toLowerCase();
        const lat = state[6];
        const lon = state[5];

        if (lat !== null && lon !== null) {
          // Only add if not already in map from ADSB.fi, or merge fields
          const existing = flightMap.get(icao);
          
          flightMap.set(icao, {
            icao24: icao,
            callsign: state[1]?.trim() || (existing?.callsign !== 'N/A' ? existing?.callsign : 'N/A'),
            originCountry: state[2] || existing?.originCountry || 'UNKNOWN',
            timePosition: state[3] || existing?.timePosition,
            lastContact: state[4] || existing?.lastContact,
            longitude: lon,
            latitude: lat,
            baroAltitude: state[7] || existing?.baroAltitude,
            onGround: state[8] || existing?.onGround,
            velocity: state[9] || existing?.velocity,
            trueTrack: state[10] || existing?.trueTrack,
            verticalRate: state[11] || existing?.verticalRate,
            sensors: state[12],
            geoAltitude: state[13] || existing?.geoAltitude,
            squawk: state[14] || existing?.squawk,
            spi: state[15],
            positionSource: state[16],
          });
        }
      });
    }

    const flights = Array.from(flightMap.values());

    return NextResponse.json({ 
      flights,
      meta: {
        count: flights.length,
        timestamp: Date.now(),
        sources: ['OpenSky', 'ADSB.fi']
      }
    });
  } catch (error) {
    console.error('Multi-Source Radar Proxy Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
