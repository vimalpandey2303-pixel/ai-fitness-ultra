# AI Fitness Ultra

**BMI-Based Fitness, Nutrition Modeling & Progress Tracking Platform**  
*Winner — HITAM First-Year Hackathon (Debutant Category), expanded in 2nd year with progress tracking, adaptive programming, and coaching tools.*

## Screenshots

### Assessment & Live Metabolic Snapshot
![AI Fitness Ultra Assessment & BMI Gauge](docs/screenshots/assessment.png)

### Personalized Blueprint (Meals, Coping Toolkit & Weekly Workout Split)
![AI Fitness Ultra Personalized Plan](docs/screenshots/my-plan.png)

### Progress & Habit Tracker
![AI Fitness Ultra Progress Tracker](docs/screenshots/progress-tracker.png)

## Features

- **BMI & Metabolic Engine**: Computes BMI (WHO **Asian-Pacific** & **Global** cutoffs), healthy weight range, ponderal index, Deurenberg estimated body fat %, Mifflin-St Jeor **BMR**, and **TDEE**.
- **Goal-Adaptive Nutrition Modeling**: Personalized calorie budgets, protein/carb/fat macro splits, fiber, and hydration targets for **Fat Loss / Recomposition**, **Weight Loss**, **Healthy Weight Gain**, and **Maintenance**.
- **Indian & Global Meal Planner**: Dynamic calorie-scaled meal plans across **Vegetarian**, **Eggetarian**, **Non-Vegetarian**, and **Vegan** diets with swap alternatives.
- **Weekly Workout Split Generator**: Adapts volume and exercises for experience level (`beginner`, `intermediate`, `advanced`) and equipment (`bodyweight`, `dumbbells`, `gym`).
- **Coping & Adherence Toolkit**: Practical behavioral techniques for craving management, plateaus, sleep, and sustainable habits.
- **Persistent Progress Tracker (SQLite)**: Log daily weight, BMI trend chart (SVG), hydration, sleep, energy, calories, and workout completion.
- **Context-Aware AI Coach**: Answers questions about plateaus, macros, hydration, sleep, and training using the user's live profile and check-in history.
- **Printable Blueprint**: Clean print stylesheet for saving/exporting a personalized plan as PDF.

## Tech Stack

- **Backend**: Python 3.12, FastAPI, Pydantic, SQLite (stdlib `sqlite3`)
- **Frontend**: Semantic HTML5, Vanilla CSS, Vanilla JavaScript, inline SVG charts & BMI gauge

## Project Structure

```text
ai-fitness-ultra/
├── backend/
│   ├── __init__.py
│   ├── database.py          # SQLite persistence layer
│   ├── main.py              # FastAPI REST API + static server
│   └── nutrition_engine.py  # BMI, BMR/TDEE, macro, meal, workout & coach engine
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── tests/
│   └── test_engine.py       # Unit & integration tests
├── requirements.txt
└── README.md
```

## Quick Start

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000` in your browser. Interactive API docs are available at `http://127.0.0.1:8000/docs`.

## Running Tests

```bash
python3 -m unittest discover -s tests -v
```

## Disclaimer

Educational health and fitness modeling tool only. Consult a qualified physician or registered dietitian before making significant dietary or exercise changes.
