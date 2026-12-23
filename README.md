# AI Fitness Ultra (v3.0)

**Athletic Telemetry, Body Composition, Nutrition Logger & Training Split Platform**  
*Winner — HITAM First-Year Hackathon (Debutant Category). Rebuilt in v3 as a sharp Swiss/Braun-inspired training utility that runs natively on **Vercel** (zero-config static hosting) or locally with **FastAPI + SQLite**.*

## Screenshots

### 01 · Profile & Live Telemetry Strip
![AI Fitness Ultra Profile & Telemetry](docs/screenshots/assessment.png)

### 02 · Interactive Daily Meal Logger & Swaps
![AI Fitness Ultra Meal Logger](docs/screenshots/my-plan.png)

### 03 · Training Session, Set Logger & Rest Timer
![AI Fitness Ultra Training Session](docs/screenshots/training.png)

### 04 · Progress Log & Weight Trajectory
![AI Fitness Ultra Progress Log](docs/screenshots/progress-tracker.png)

## Why v3 Was Rebuilt (From Template to Utility)

v1/v2 used a soft cream + serif + muted sage palette with rounded card boxes and static lists. v3 replaces it with:
- **Swiss athletic telemetry aesthetic**: chalk white (`#FFFFFF`), concrete (`#F4F4F1`), carbon ink (`#111111`), signal orange (`#FF4D15`), 1px structural rules, and `Barlow Condensed` + `IBM Plex Mono` tabular numerals.
- **Zero fluff**: opens straight into a live biometric telemetry strip and horizontal WHO BMI cutoff bar instead of a marketing hero.
- **Real day-to-day functionality**: instant live recalculation, metric/imperial switch, US Navy body fat % + Waist-to-Height Ratio, interactive meal check-off/swapping/custom food logging, set-by-set workout tracking with load inputs and a **Web Audio rest timer**, adherence analytics, and JSON backup/restore.

## Features

- **Body Composition Engine**: BMI (**WHO Asian-Pacific** & **Global** cutoffs), healthy weight band, ponderal index, **US Navy Body Fat %** (when waist & neck tape measures are entered, else Deurenberg estimate), **Waist-to-Height Ratio (WHtR)**, Mifflin-St Jeor **BMR**, and **TDEE**.
- **Unit & Macro Controls**: Live `CM / KG` ↔ `FT-IN / LBS` conversion and 4 macro profiles (`Balanced`, `Hi-Protein`, `Low Carb`, `Perf Carb`).
- **Interactive Daily Meal Logger**: Check off eaten meals to update live kcal/macro progress bars, cycle curated Indian & global swap options (`Vegetarian`, `Eggetarian`, `Non-Veg`, `Vegan`), and add custom foods.
- **Training Split & Rest Timer**: 7-day plan adapted to experience and equipment (`Bodyweight`, `Dumbbells`, `Full Gym`), per-exercise load tracking, checkable set boxes, coping/adherence protocols, and a built-in countdown rest timer (`45s` / `60s` / `90s` / `2m` with audio beep).
- **Progress Log & Backup**: Log weight, waist, hydration, sleep, energy, and workouts with SVG trajectory chart, adherence stats, and one-click JSON export/import.
- **Diagnostic Coach Console**: Context-aware Q&A grounded in your live metrics and recent logs.

## Deploy on Vercel

This repository includes [`vercel.json`](vercel.json) configured with `outputDirectory: "frontend"` and zero build steps:

1. Import `vimalpandey2303-pixel/ai-fitness-ultra` in Vercel (or run `vercel --prod`).
2. Leave Build Command empty — Vercel serves `frontend/` immediately with zero cold starts and full `localStorage` persistence.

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
├── vercel.json              # Zero-config Vercel static deployment
├── frontend/
│   ├── index.html           # 5-tab Swiss athletic workspace
│   ├── styles.css           # High-contrast utility design system
│   ├── engine.js            # Standalone metabolic, meal, workout & coach engine
│   └── app.js               # Interactive state, rest timer, charts & persistence
├── backend/
│   ├── database.py          # SQLite persistence layer
│   ├── main.py              # FastAPI REST API + root static mount
│   └── nutrition_engine.py  # Python nutrition & workout modeling engine
├── tests/
│   └── test_engine.py       # Unit & persistence tests
└── docs/screenshots/        # UI screenshots embedded above
```

## Disclaimer

Educational fitness, body-composition, and nutrition modeling only. Consult a qualified physician or registered dietitian before making significant dietary or exercise changes.
