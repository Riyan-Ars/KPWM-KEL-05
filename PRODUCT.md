# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users
Two audiences, both confirmed: the general public in areas exposed to forest/land fires and smoke haze, and fire-response officers/volunteers. Both check current fire and air conditions and decide what to do next.

## Product Purpose
FIREGUARD shows fire hotspots, air quality, weather, and alerts together in one view, in Indonesian, so people can judge fire and haze risk without switching between sources.

## Positioning
A single Indonesian-language view that combines hotspots, air quality, weather, and alerts. Other apps typically cover only one of these.

## Operating Context
Runs as an Expo (React Native, TypeScript) app on Android, iOS, and web. A Express/TypeScript API gateway in `backend/` serves it. Data sources: NASA FIRMS (hotspots) and Open-Meteo (air quality, weather). Web and API deploy together, e.g. on Vercel.

## Capabilities and Constraints
- Hotspots, air quality, weather, alerts, and recommendations (see `backend/src/routes`).
- UI language: Indonesian.
- Hotspot data requires a `NASA_FIRMS_MAP_KEY`.
- Undecided: distinct vs. shared design language for the public and officer audiences.

## Brand Commitments
Name: FIREGUARD. Existing assets in `mobile/assets` (logo, icons, splash).

## Evidence on Hand
Live data from NASA FIRMS and Open-Meteo through the backend. No testimonials, customer lists, or usage metrics exist; do not invent any.

## Product Principles
- Combine all fire-risk signals in one view.
- Speak plainly in Indonesian.
- Show data source and freshness; never imply certainty the data lacks.
- Serve both the public and officers without burying either one's primary task.
