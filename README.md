# ResQRoute

Emergency response and hospital coordination prototype built with Next.js, PostgreSQL, Drizzle ORM, Leaflet, and OSRM.

The goal is to coordinate multi-patient emergency incidents across dispatchers, hospitals, ambulance crews, and families using verified hospital readiness and live road routing.

## Dashboards

- `/` — Portal entry and live Andheri, Mumbai demo map
- `/dispatcher` — Control center, multi-patient incident management, hospital matching, and fleet tracking
- `/hospital` — Live ICU/ER/ventilator readiness updates and incoming pre-alert queue (accept or reject with reason)
- `/ambulance` — Mobile-first crew view with OSRM routing, GPS simulation, and 1-tap Golden Hour status updates
- `/track/[token]` — Read-only family tracking view (demo token: `TRK-ANDHERI-P1`)

## Tech Stack

- Next.js (App Router, TypeScript)
- Tailwind CSS & Lucide Icons
- PostgreSQL + Drizzle ORM + Zod
- Leaflet + OpenStreetMap + OSRM (`router.project-osrm.org`)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add your PostgreSQL connection string:
   ```bash
   cp .env.example .env
   ```

3. Push the schema and seed the synthetic Mumbai dataset:
   ```bash
   npm run db:push
   npm run db:seed
   ```

4. Start the dev server:
   ```bash
   npm run dev
   ```

## Notes

- All hospital, ambulance, and patient records in the seed script are synthetic Mumbai data for demo purposes.
- Stale (>30 mins) or unknown hospital resources are never treated as available during matching.
