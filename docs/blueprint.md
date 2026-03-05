# **App Name**: SkyTrace

## Core Features:

- Global Live Flight Tracking: Visualize real-time ADS-B transponder data for thousands of aircraft on an interactive global map via the OpenSky Network API.
- High-Performance Map Rendering: Utilize GPU-accelerated canvas mapping (Leaflet with preferCanvas) for smooth handling of over 2,500 concurrent aircraft contacts without lag, featuring dynamic SVG rotation for aircraft heading.
- Detailed Telemetry Display: Access and display raw transponder data including Barometric Altitude, Ground Speed, Vertical Rate (FPM), and Squawk codes in a dedicated Telemetry HUD upon aircraft selection.
- Airport Search & Navigation: Quickly search and warp the map to major global airports using IATA/ICAO codes (e.g., JFK, LHR).
- Live History Trails: Visualize the actual flight path of any selected aircraft, showing its recent movements.
- Adaptive Data Management: Employ an adaptive link system and polling hook to manage API rate limits, ensure auto-recovery from network issues, and dynamically adjust data refresh intervals.
- Map Layer Control: Allow users to switch between Standard, Satellite, and Terrain map views for customizable context.

## Style Guidelines:

- Color Palette Rationale: A modern, technical, and high-visibility aesthetic suitable for aviation and data visualization. A light scheme ensures clarity for detailed map information.
- Primary color (actions, highlights): Deep Indigo (#3E328A). This dark, sophisticated blue offers strong contrast against a light background, conveying professionalism and technology without being overtly vibrant. (HSL: 240, 60%, 40%)
- Background color (main canvas, subtle tones): Very Light Indigo (#F1F2F6). A desaturated and bright variant of the primary hue for a clean and spacious feel, enhancing readability. (HSL: 240, 15%, 95%)
- Accent color (interactive elements, alerts): Bright Cyan-Blue (#4BCFFA). An analogous hue, this vibrant and lighter shade provides excellent visual distinction for interactive elements and call-to-actions, ensuring high visibility. (HSL: 210, 80%, 60%)
- Headline and Body text font: 'Inter' (grotesque-style sans-serif) for its modern, clear, and objective readability across various UI components.
- Data and Telemetry display font: 'Source Code Pro' (monospace sans-serif) to ensure precise alignment and clear readability of numerical and technical data like squawk codes and coordinates. Note: currently only Google Fonts are supported.
- Utilize 'Lucide-React' icons, known for their clean lines and modern design, to represent map controls, search functionalities, and aircraft-specific actions.
- Prioritize a full-screen, interactive map as the central visual element. Integrate search (top-left) and map layer controls (top-right) in a non-intrusive manner. Implement a dynamic 'Telemetry HUD' that overlays contextual information upon aircraft selection.
- Incorporate subtle animations for smooth map transitions, dynamic rotation of aircraft SVG icons based on heading, and seamless updates of live data points, ensuring a fluid and high-performance user experience.