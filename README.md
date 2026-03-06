# SkyTrace | Real-Time Aviation Radar

A high-performance global flight tracking application built with Next.js, Leaflet, and a hybrid ADS-B data engine.

## Quick Start Deployment

**No API keys are required to start.** You can deploy this app directly to Vercel or Firebase App Hosting, and it will function immediately using public, anonymous data streams.

## Optional: Enhanced Performance

To bypass public rate limits and ensure the highest data refresh frequency, you can optionally provide your own OpenSky Network credentials.

### Environment Variables (Optional)

Add the following variables to your deployment environment (e.g., Vercel Dashboard or a local `.env.local` file) for professional-grade performance:

| Variable | Description | Source |
|----------|-------------|--------|
| `OPENSKY_USERNAME` | Your OpenSky Network username | [Register here](https://opensky-network.org/apiregistration) |
| `OPENSKY_PASSWORD` | Your OpenSky Network password | [Register here](https://opensky-network.org/apiregistration) |
| `GOOGLE_GENAI_API_KEY` | (Optional) For AI features | [Google AI Studio](https://aistudio.google.com/) |

### Features

- **Zero-Config Deployment**: Works out of the box without complex setup.
- **Hybrid Data Engine**: Merges OpenSky and ADSB.fi for maximum global coverage.
- **Glassmorphism UI**: High-fidelity, translucent interface with real-time telemetry.
- **Advanced Filtering**: Filter targets by altitude and status in real-time.
- **Flight Analytics**: Live distribution charts for speed and altitude.

## Technical Stack

- **Framework**: Next.js 15 (App Router)
- **Mapping**: React-Leaflet / OpenStreetMap
- **Styling**: Tailwind CSS / ShadCN UI
- **AI**: Genkit (Ready for expansion)
