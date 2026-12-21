# BeastMode Tracker

A mobile-first tracker for workouts, nutrition, supplements and daily habits. It installs on your phone like an app, works offline, and keeps all data on your device.

**Live:** https://raghuvardhan.github.io/BeastMode/

## Features

- **Today:** progress rings for checklist, protein and water; habits and supplements with times; water quick-add; screen time; body weight, waist and sleep.
- **Workout:** weekly plan with per-set weight and reps, hints from your last session, progression tips (double progression), a rest timer that starts when you tick a set, and an interval timer for HIIT.
- **Food:** protein log with one-tap re-adding of recent meals and "copy yesterday".
- **Progress:** current and best streak, 7/30/90-day adherence, a 13-week heatmap, weekly adherence, strength charts per exercise and a body-weight trend.
- **Settings:** goals, editable habits, supplements and workout plan, reminders, light/dark theme, backup export/import.
- **Reminders:** in-app notifications while the app is open, plus a calendar file (.ics) so your phone's calendar can deliver them reliably.
- **Installable and offline:** service worker with an "Update available" prompt.

### How the numbers work

- Days follow your **local** calendar and roll over at midnight.
- Each day stores a snapshot of that day's habits and supplements, so editing the list never rewrites history.
- Adherence averages every day since you started; days you didn't open the app count as 0%.
- A day joins your streak once 80% of its checklist is done.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (dates, adherence, streaks, progression, calendar export)
```

Source lives in `app/`. Data is stored in IndexedDB (`idb-keyval`).

## Deploy

GitHub Pages serves this repository from the root of `main`. `npm run build` type-checks, builds into `dist/`, and copies the result into the repo root (`scripts/publish.mjs`). Commit those files with your change; CI fails if they're out of date.

## Privacy

Nothing leaves your device. Use **Settings → Backup → Export** before clearing browser data or switching phones.
