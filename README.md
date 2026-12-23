# AI Fitness Ultra (v3.0)

**Live Demo:** **[https://vimalpandey2303-pixel.github.io/ai-fitness-ultra/](https://vimalpandey2303-pixel.github.io/ai-fitness-ultra/)**  
**Source:** [github.com/vimalpandey2303-pixel/ai-fitness-ultra](https://github.com/vimalpandey2303-pixel/ai-fitness-ultra) · **Vercel-ready:** [`vercel.json`](vercel.json) (zero-config static deployment)

**Athletic Telemetry, Body Composition, Nutrition Logger & Training Split Platform**  
*Winner — HITAM First-Year Hackathon (Debutant Category). Rebuilt in v3 as a sharp Swiss/Braun-inspired training utility with zero SaaS-template clutter.*

---

## Screenshots

### 01 · Profile & Live Telemetry Strip (WHO Asian-Pacific · Metric · US Navy BF%)
![Profile & Live Telemetry](docs/screenshots/01-profile.png)

### 02 · Interactive Daily Meal Logger, Swaps & Custom Food Entry
![Daily Meal Logger](docs/screenshots/02-meals.png)

### 03 · Training Session, Set Logger, Coping Protocols & Live Rest Timer
![Training Session & Rest Timer](docs/screenshots/03-train.png)

### 04 · Progress Log, Adherence Metrics & SVG Weight Trajectory
![Progress Log & Trajectory](docs/screenshots/04-log.png)

### 05 · Diagnostic Coach Console
![Coach Console](docs/screenshots/05-coach.png)

### 06 · Live Unit & Cutoff Switching (FT-IN / LBS · WHO Global · Lean Gain · Hi-Protein)
![Imperial & WHO Global Mode](docs/screenshots/06-imperial-global.png)

### 07 · Mobile Responsive Layout (`390×844`)
<img src="docs/screenshots/07-mobile.png" alt="Mobile Responsive View" width="320" />

---

## Features

- **Body Composition Engine**: BMI (**WHO Asian-Pacific** & **Global** cutoffs with mathematically aligned scale bar), healthy weight band, ponderal index, **US Navy Body Fat %** (when waist & neck tape measures are entered, else Deurenberg estimate), **Waist-to-Height Ratio (WHtR)**, Mifflin-St Jeor **BMR**, and **TDEE**.
- **Unit & Macro Controls**: Live `CM / KG` ↔ `FT-IN / LBS` conversion and 4 macro profiles (`Balanced`, `Hi-Protein`, `Low Carb`, `Perf Carb`).
- **Interactive Daily Meal Logger**: Check off eaten meals to update live kcal/macro progress bars, cycle curated Indian & global swap options (`Vegetarian`, `Eggetarian`, `Non-Veg`, `Vegan`), and log custom foods.
- **Training Split & Rest Timer**: 7-day plan adapted to experience and equipment (`Bodyweight`, `Dumbbells`, `Full Gym`), per-exercise load tracking, checkable set boxes, coping/adherence protocols, and a built-in countdown rest timer (`45s` / `60s` / `90s` / `2m` with Web Audio beep).
- **Progress Log & Backup**: Log weight, waist, hydration, sleep, energy, and workouts with SVG trajectory chart, adherence stats, and one-click JSON export/import.
- **Diagnostic Coach Console**: Context-aware Q&A grounded in your live metrics and recent check-ins.

## Deploy on Vercel

This repository includes [`vercel.json`](vercel.json) configured with `outputDirectory: "frontend"` and zero build steps:

1. Import `vimalpandey2303-pixel/ai-fitness-ultra` at [vercel.com/new](https://vercel.com/new) (or run `vercel --prod`).
2. Leave Build Command empty — Vercel serves `frontend/` instantly with full `localStorage` persistence.

## Run Locally (FastAPI + SQLite)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000` (API docs at `/docs`).

## Tests

```bash
python3 -m unittest discover -s tests -v
node --check frontend/engine.js && node --check frontend/app.js
```

## Project Structure

```text
ai-fitness-ultra/
├── .github/workflows/pages.yml  # Auto-deploys frontend/ to GitHub Pages
├── vercel.json                  # Zero-config Vercel static deployment
├── frontend/
│   ├── index.html               # 5-tab Swiss athletic workspace
│   ├── styles.css               # High-contrast utility design system
│   ├── engine.js                # Standalone metabolic, meal, workout & coach engine
│   └── app.js                   # Interactive state, rest timer, charts & persistence
├── backend/
│   ├── database.py              # SQLite persistence layer
│   ├── main.py                  # FastAPI REST API + root static mount
│   └── nutrition_engine.py      # Python nutrition & workout modeling engine
├── tests/
│   └── test_engine.py           # Unit & persistence tests
└── docs/screenshots/            # 7 fresh v3 UI screenshots (desktop + mobile)
```

## Disclaimer

Educational fitness, body-composition, and nutrition modeling only. Consult a qualified physician or registered dietitian before making significant dietary or exercise changes.
