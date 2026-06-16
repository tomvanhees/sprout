# 🌱 Sprout — Plant Watering Tracker

A React Native (Expo) app to track watering and care of your houseplants. Add
rooms and plants, get suggested watering amounts and schedules from each plant's
size, pot, light, soil and the season, and never lose track of what needs care
today, this week or this month.

## Features

- **Rooms & plants** — organize plants into rooms (or leave them Unsorted), each
  with a name and photo.
- **Smart watering estimates** — a suggested water amount (ml) and interval are
  derived from pot volume, plant size, water-need, light and soil, then adjusted
  for the **growing vs dormant season** (hemisphere-aware). Estimates are framed
  as a *starting point* — always check the soil.
- **Care task engine** — watering, fertilizing and repotting (plus optional
  misting/rotating/pruning) all run on one engine. Adding a care type is one
  definition.
- **Late-aware schedule** — the next due date is computed from the *actual* day
  you do a task, so being late simply shifts the schedule.
- **Adaptive tuning** — when you water, optionally report "bone dry / just right /
  still moist" and the interval gently learns this plant's rhythm (it ignores
  "dry" when you watered late).
- **Day / Week / Month overview** with "do all due" batch actions.
- **Repot reminders** and a **care log** with notes + progress photos.
- **Plant knowledge base** — pick from ~40 common houseplants to prefill care
  defaults and see care tips.
- **Local-first** — all data in on-device SQLite, with **export/import** backup
  (single JSON file, photos included). Optional local **reminders**.

## Tech

- Expo SDK 56, Expo Router, TypeScript
- `expo-sqlite` (persistence + schema migrations via `PRAGMA user_version`)
- `zustand` state, `expo-image-picker`, `expo-notifications`, `expo-file-system`
- Pure, unit-tested scheduling engine (`src/lib/careEngine.ts`)

## Project layout

```
app/                 Expo Router screens (tabs, plant/room modals, settings)
src/lib/             watering math, season, care engine, dates, notifications, photos
src/db/              SQLite schema, migrations, repositories
src/data/plants.ts   bundled plant knowledge base (CATALOG_VERSION)
src/store/           zustand store (thin layer over engine + repositories)
src/components/       reusable UI
```

## Develop

```bash
npm install
npm start          # then open in Expo Go / a simulator
npm test           # unit tests for the scheduling engine
npm run typecheck  # tsc --noEmit
```

## Versioning

Three independent versions are surfaced in Settings → About:

- **Data schema** (`SCHEMA_VERSION`, SQLite `user_version`) — bump + add a
  migration step for any data-model change.
- **Plant catalog** (`CATALOG_VERSION`) — stored on plants seeded from it.
- **App version** — `app.json` (semver + build numbers, `runtimeVersion`).

## Notes & future work

Estimates are heuristic (can be off 30–50% for any one plant) — the soil is the
real signal. Planned: cloud sync (the data model already carries `updatedAt` +
soft-delete tombstones for this), a smarter adaptive model, richer catalog via
Open Plantbook, and imperial units.
