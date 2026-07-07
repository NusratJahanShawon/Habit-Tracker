# Habit Tracker

A dashboard-style habit tracker inspired by the "Habit Game" spreadsheet template — daily checkbox grid, progress charts, per-habit analysis, and a top-habits leaderboard. Built as a single-page app with plain HTML/CSS/JS (no build step, no dependencies besides Chart.js via CDN).

## Features (v1 — single user, local)

- Add/edit/delete habits with an emoji icon (pick from a categorized, searchable emoji picker)
- Monthly checkbox grid — one row per habit, one column per day, with weekday labels
- Month navigation (prev/next)
- Daily Progress chart — % of habits completed per day
- Weekly Progress chart — % of habits completed per week
- Overall Stats donut — total completion % for the month
- Goal / Completed / Left KPI tiles
- Per-habit Analysis table (Goal / Actual / Left / Progress bar / %)
- Top Habits leaderboard, ranked by completion %
- All data persisted locally in the browser via `localStorage` — nothing leaves your machine

## Run locally

No build step — just open `index.html` in a browser, or serve the folder statically:

```bash
# any static server works, e.g.:
npx serve .
# or
python -m http.server 8000
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repo.
2. In the repo settings, go to **Pages** → set source to the `main` branch (root).
3. GitHub will publish it at `https://<username>.github.io/<repo>/`.

No environment variables or backend needed for v1.

## Roadmap — v2 (multi-user)

The plan is to add accounts so multiple people can track their own habits privately. That will require:

- A backend (Node/Express or similar) + database (Postgres) for auth and per-user data
- Migrating from `localStorage` to API calls
- Deploying to Railway (frontend + backend + Postgres all supported there), since it's no longer a static site

v1 stays as the local, no-login version; v2 will be a separate build on top of it.
