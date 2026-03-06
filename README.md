# SkyTrace | Real-Time Aviation Radar

A high-performance global flight tracking application built with Next.js, Leaflet, and a hybrid ADS-B data engine.

## Deployment Setup

To ensure stable data rates and higher API limits, you should provide your own OpenSky Network credentials.

### Environment Variables

Add the following variables to your deployment environment (e.g., Vercel, Firebase App Hosting, or a local `.env.local` file):

| Variable | Description | Source |
|----------|-------------|--------|
| `OPENSKY_USERNAME` | Your OpenSky Network username | [Register here](https://opensky-network.org/apiregistration) |
| `OPENSKY_PASSWORD` | Your OpenSky Network password | [Register here](https://opensky-network.org/apiregistration) |
| `GOOGLE_GENAI_API_KEY` | (Optional) For AI features | [Google AI Studio](https://aistudio.google.com/) |

### Features

- **Hybrid Data Engine**: Merges OpenSky and ADSB.fi for maximum global coverage.
- **Tactical Glassmorphism UI**: High-fidelity interface with real-time telemetry.
- **Advanced Filtering**: Filter targets by altitude, speed, and status.
- **Watchlist & Alerts**: Track specific aircraft and receive emergency squawk notifications.
- **Flight Analytics**: Live distribution charts for speed and altitude.

## Technical Stack

- **Framework**: Next.js 15 (App Router)
- **Mapping**: React-Leaflet / OpenStreetMap
- **Styling**: Tailwind CSS / ShadCN UI
- **AI**: Genkit (Ready for expansion)
