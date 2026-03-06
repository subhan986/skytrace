import { NextResponse } from 'next/server';

const OPENSKY_URL = 'https://opensky-network.org/api/states/all';
const ADSB_FI_URL = 'https://api.adsb.fi/v1/snapshot';

export async function GET() {
  try {
    const openSkyHeaders: HeadersInit = {};
    
    // Support for OpenSky Authentication if provided in environment variables
    if (process.env.OPENSKY_USERNAME && process.env.OPENSKY_PASSWORD) {
      const auth = Buffer.from(`${process.env.OPENSKY_USERNAME}:${process.env.OPENSKY_PASSWORD}`).toString('base64');
      openSkyHeaders['Authorization'] = `Basic ${auth}`;
    }

    // Initiate both fetches in parallel for speed and coverage
    const [openSkyRes, adsbFiRes] = await Promise.allSettled([
      fetch(OPENSKY_URL, { 
        headers: openSkyHeaders,
        next: { revalidate: 10 } 
      }),
      fetch(ADSB_FI_URL, { next: { revalidate: 10 } })
    ]);

    const flightMap = new Map();

    // Process ADSB.fi Data (High density, often includes ground traffic)
    if (adsbFiRes.status === 'fulfilled' && adsbFiRes.value.ok) {
      try {
        const adsbData = await adsbFiRes.value.json();
        if (adsbData.aircraft) {
          adsbData.aircraft.forEach((ac: any) => {
            if (ac.lat && ac.lon && ac.hex) {
              const icao = ac.hex.toLowerCase();
              flightMap.set(icao, {
                icao24: icao,
                callsign: ac.flight?.trim() || 'N/A',
                originCountry: 'UNKNOWN',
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
      } catch (e) {
        // Silently fail for individual source errors to maintain uptime
      }
    }

    // Process OpenSky Data and Merge/Overlay (Reliable global coverage)
    if (openSkyRes.status === 'fulfilled' && openSkyRes.value.ok) {
      try {
        const data = await openSkyRes.value.json();
        data.states?.forEach((state: any[]) => {
          const icao = state[0]?.toLowerCase();
          if (!icao) return;
          
          const lat = state[6];
          const lon = state[5];

          if (lat !== null && lon !== null) {
            const existing = flightMap.get(icao);
            
            // Merge logic: Prefer ADSB.fi for metadata, but use OpenSky for global tracking
            flightMap.set(icao, {
              icao24: icao,
              callsign: state[1]?.trim() || (existing?.callsign && existing.callsign !== 'N/A' ? existing.callsign : 'N/A'),
              originCountry: state[2] || existing?.originCountry || 'UNKNOWN',
              timePosition: state[3] || existing?.timePosition || null,
              lastContact: state[4] || existing?.lastContact || Math.floor(Date.now() / 1000),
              longitude: lon,
              latitude: lat,
              baroAltitude: state[7] !== undefined && state[7] !== null ? state[7] : existing?.baroAltitude,
              onGround: state[8] !== undefined && state[8] !== null ? state[8] : existing?.onGround,
              velocity: state[9] !== undefined && state[9] !== null ? state[9] : existing?.velocity,
              trueTrack: state[10] !== undefined && state[10] !== null ? state[10] : existing?.trueTrack,
              verticalRate: state[11] !== undefined && state[11] !== null ? state[11] : existing?.verticalRate,
              sensors: state[12] || existing?.sensors,
              geoAltitude: state[13] !== undefined && state[13] !== null ? state[13] : existing?.geoAltitude,
              squawk: state[14] || existing?.squawk,
              spi: state[15] !== undefined && state[15] !== null ? state[15] : existing?.spi,
              positionSource: state[16] !== undefined && state[16] !== null ? state[16] : existing?.positionSource,
            });
          }
        });
      } catch (e) {
        // Silently fail for individual source errors
      }
    }

    const flights = Array.from(flightMap.values());

    return NextResponse.json({ 
      flights,
      meta: {
        count: flights.length,
        timestamp: Date.now(),
        sources: ['OpenSky', 'ADSB.fi'],
        authenticated: !!(process.env.OPENSKY_USERNAME)
      }
    });
  } catch (error) {
    console.error('Hybrid Radar Proxy Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}