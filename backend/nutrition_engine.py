"""Health, BMI, nutrition, workout, and coaching engine for AI Fitness Ultra."""

from __future__ import annotations

import math
from typing import Any

ACTIVITY_MULTIPLIERS: dict[str, tuple[float, str]] = {
    "sedentary": (1.2, "Desk job, minimal structured exercise"),
    "light": (1.375, "Light activity or workouts 1–3 days/week"),
    "moderate": (1.55, "Moderate training 3–5 days/week"),
    "active": (1.725, "Hard training 6–7 days/week"),
    "athlete": (1.9, "Twice-daily training or physical labor"),
}

GOAL_CONFIG: dict[str, dict[str, Any]] = {
    "weight_loss": {
        "label": "Healthy Weight Loss",
        "calorie_delta": -500,
        "weekly_rate_kg": -0.5,
        "protein_g_per_kg": 1.8,
        "fat_pct": 0.25,
        "focus": "Sustainable calorie deficit with high satiety, fiber, and muscle retention.",
    },
    "fat_loss": {
        "label": "Targeted Fat Loss & Recomposition",
        "calorie_delta": -320,
        "weekly_rate_kg": -0.32,
        "protein_g_per_kg": 2.1,
        "fat_pct": 0.25,
        "focus": "High-protein moderate deficit paired with progressive resistance training.",
    },
    "weight_gain": {
        "label": "Healthy Weight Gain",
        "calorie_delta": 380,
        "weekly_rate_kg": 0.35,
        "protein_g_per_kg": 1.9,
        "fat_pct": 0.27,
        "focus": "Nutrient-dense surplus favoring lean mass gain without excessive fat spillover.",
    },
    "maintenance": {
        "label": "Performance & Maintenance",
        "calorie_delta": 0,
        "weekly_rate_kg": 0.0,
        "protein_g_per_kg": 1.6,
        "fat_pct": 0.28,
        "focus": "Energy balance to sustain strength, recovery, and metabolic health.",
    },
}

# Curated meal templates scaled dynamically to the user's daily calorie target.
MEAL_LIBRARY: dict[str, dict[str, list[dict[str, Any]]]] = {
    "veg": {
        "Breakfast": [
            {"name": "Paneer & Spinach Besan Chilla with Mint Chutney", "share": 0.24, "tags": ["high-protein", "low-GI"]},
            {"name": "Masala Oats with Skim Milk, Chia & Roasted Almonds", "share": 0.24, "tags": ["fiber-rich", "sustained-energy"]},
            {"name": "Moong Dal Pesarattu with Coconut Ginger Chutney", "share": 0.24, "tags": ["plant-protein", "light"]},
        ],
        "Mid-Morning": [
            {"name": "Greek Yogurt (Hung Curd) with Seasonal Fruit & Flaxseed", "share": 0.11, "tags": ["gut-health", "protein"]},
            {"name": "Roasted Makhana & 10 Soaked Almonds", "share": 0.11, "tags": ["crunchy", "low-calorie"]},
        ],
        "Lunch": [
            {"name": "2 Multigrain Rotis, Palak Paneer, Cucumber Salad & Dal Tadka", "share": 0.30, "tags": ["balanced", "iron-rich"]},
            {"name": "Brown Rice, Rajma Masala, Curd & Stir-Fried Beans", "share": 0.30, "tags": ["complete-protein", "satiating"]},
            {"name": "Quinoa Vegetable Pulao with Soya Chunk Curry", "share": 0.30, "tags": ["high-protein", "fiber"]},
        ],
        "Evening Snack": [
            {"name": "Sprouted Moong Chaat with Lemon & Pomegranate", "share": 0.11, "tags": ["micronutrients", "fresh"]},
            {"name": "Peanut Butter Toast on Whole Wheat with Black Coffee / Green Tea", "share": 0.11, "tags": ["pre-workout", "energy"]},
        ],
        "Dinner": [
            {"name": "Tofu & Broccoli Stir-Fry with Millets (Foxtail/Ragi)", "share": 0.24, "tags": ["light", "recovery"]},
            {"name": "Grilled Paneer Tikka Bowl with Sautéed Zucchini & Dal Soup", "share": 0.24, "tags": ["high-protein", "low-carb"]},
        ],
    },
    "eggetarian": {
        "Breakfast": [
            {"name": "3-Egg Vegetable Omelette with 2 Multigrain Toasts", "share": 0.24, "tags": ["high-protein", "choline"]},
            {"name": "Boiled Egg Whites + Scrambled Paneer Bhurji & Fruit", "share": 0.24, "tags": ["lean", "satiating"]},
        ],
        "Mid-Morning": [
            {"name": "Greek Yogurt Bowl with Banana & Pumpkin Seeds", "share": 0.11, "tags": ["potassium", "protein"]},
            {"name": "2 Boiled Eggs with Black Pepper & Cucumber Sticks", "share": 0.11, "tags": ["portable", "high-protein"]},
        ],
        "Lunch": [
            {"name": "Egg Curry with 1.5 Cups Brown Rice & Cabbage Slaw", "share": 0.30, "tags": ["balanced", "iron"]},
            {"name": "2 Jowar Rotis, Dal Fry, 2 Egg Whites & Mixed Veg", "share": 0.30, "tags": ["fiber", "lean"]},
        ],
        "Evening Snack": [
            {"name": "Roasted Chana & Unsweetened Cold Coffee", "share": 0.11, "tags": ["pre-workout", "craving-safe"]},
            {"name": "Egg White & Avocado Whole-Wheat Wrap", "share": 0.11, "tags": ["healthy-fats", "protein"]},
        ],
        "Dinner": [
            {"name": "Paneer & Bell Pepper Salad with Poached Egg & Lentil Soup", "share": 0.24, "tags": ["low-carb", "recovery"]},
            {"name": "Mushroom Egg Fried Millet Bowl with Garlic Greens", "share": 0.24, "tags": ["gut-friendly", "protein"]},
        ],
    },
    "non_veg": {
        "Breakfast": [
            {"name": "Scrambled Eggs with Spinach & Whole-Grain Toast", "share": 0.24, "tags": ["high-protein", "omega-3"]},
            {"name": "Oats Protein Porridge with Berries & Peanut Butter", "share": 0.24, "tags": ["complex-carbs", "energy"]},
        ],
        "Mid-Morning": [
            {"name": "Apple Slices with Natural Peanut Butter & 1 Boiled Egg", "share": 0.11, "tags": ["balanced", "sustained"]},
            {"name": "Curd Bowl with Roasted Seeds & Pomegranate", "share": 0.11, "tags": ["probiotic", "light"]},
        ],
        "Lunch": [
            {"name": "Grilled Chicken Breast, Quinoa/Brown Rice & Green Salad", "share": 0.30, "tags": ["lean-muscle", "high-protein"]},
            {"name": "South Indian Fish Curry, Steamed Red Rice & Thoran", "share": 0.30, "tags": ["omega-3", "balanced"]},
            {"name": "Lean Chicken & Chickpea Bowl with Mint Yogurt Dressing", "share": 0.30, "tags": ["satiating", "iron"]},
        ],
        "Evening Snack": [
            {"name": "Roasted Almonds, Walnuts & Unsweetened Green Tea", "share": 0.11, "tags": ["anti-inflammatory", "focus"]},
            {"name": "Grilled Chicken Salad Mini-Wrap", "share": 0.11, "tags": ["pre-workout", "protein"]},
        ],
        "Dinner": [
            {"name": "Baked Herb Fish / Tandoori Chicken with Roasted Vegetables", "share": 0.24, "tags": ["low-carb", "recovery"]},
            {"name": "Clear Chicken Vegetable Soup with 2 Ragi Rotis", "share": 0.24, "tags": ["light", "sleep-friendly"]},
        ],
    },
    "vegan": {
        "Breakfast": [
            {"name": "Tofu Scramble with Turmeric, Spinach & Sourdough", "share": 0.24, "tags": ["plant-protein", "iron"]},
            {"name": "Overnight Oats with Soy Milk, Hemp Seeds & Banana", "share": 0.24, "tags": ["omega-3", "fiber"]},
        ],
        "Mid-Morning": [
            {"name": "Soy Yogurt with Chia Seeds & Mixed Berries", "share": 0.11, "tags": ["calcium", "protein"]},
            {"name": "Roasted Chickpeas & Orange", "share": 0.11, "tags": ["vitamin-c", "crunch"]},
        ],
        "Lunch": [
            {"name": "Red Lentil Dal, Brown Rice, Soya Chunks & Kachumber Salad", "share": 0.30, "tags": ["complete-protein", "fiber"]},
            {"name": "Black Bean & Millet Burrito Bowl with Avocado Salsa", "share": 0.30, "tags": ["healthy-fats", "satiating"]},
        ],
        "Evening Snack": [
            {"name": "Peanut Butter & Banana on Rice Cakes", "share": 0.11, "tags": ["pre-workout", "quick-energy"]},
            {"name": "Edamame / Sprouted Chana with Sea Salt & Lime", "share": 0.11, "tags": ["high-protein", "light"]},
        ],
        "Dinner": [
            {"name": "Tempeh or Tofu Thai Curry with Broccoli & Cauliflower Rice", "share": 0.24, "tags": ["recovery", "low-GI"]},
            {"name": "Chickpea & Spinach Stew with 2 Jowar Rotis", "share": 0.24, "tags": ["warm", "gut-health"]},
        ],
    },
}

COPING_STRATEGIES: dict[str, list[dict[str, str]]] = {
    "weight_loss": [
        {
            "title": "The 10-Minute Craving Pause",
            "trigger": "Sudden late-night or sugar cravings",
            "action": "Drink 300 ml of water, step away from the kitchen, and wait 10 minutes. Most hedonic cravings peak and subside inside 8–12 minutes.",
        },
        {
            "title": "Protein-First Plate Sequencing",
            "trigger": "Overeating refined carbohydrates at meals",
            "action": "Eat vegetables and salad first, protein second, and rice or roti last to blunt glucose spikes and keep hunger hormones quiet longer.",
        },
        {
            "title": "The 80% Hara Hachi Bu Rule",
            "trigger": "Mindless fast eating",
            "action": "Put utensils down between bites and pause at 80% fullness; leptin satiety signals take roughly 20 minutes to reach the brain.",
        },
        {
            "title": "Stress-Eat Replacement Menu",
            "trigger": "Exam, work, or emotional stress",
            "action": "Keep a non-food reset list ready: 5-minute walk, cold water face splash, box breathing (4-4-4-4), or calling a friend.",
        },
    ],
    "fat_loss": [
        {
            "title": "Plateau Breaker Audit",
            "trigger": "Scale weight flat for 14+ days",
            "action": "Track waist circumference and strength progression before cutting calories further. Add 2,000 daily steps or 1 weekly refeed day at maintenance.",
        },
        {
            "title": "Sleep-Cortisol Guardrail",
            "trigger": "Stubborn midsection fat & low energy",
            "action": "Target 7.5+ hours of sleep; sleep deprivation elevates ghrelin and cortisol, skewing weight loss toward muscle instead of fat.",
        },
        {
            "title": "Liquid Calorie Swap",
            "trigger": "Hidden calorie creep",
            "action": "Replace sweetened teas, packaged juices, and heavy coffees with black coffee, green tea, spiced buttermilk, or sparkling lime water.",
        },
        {
            "title": "Weekly Compliance Over Daily Perfection",
            "trigger": "Guilt after one celebratory meal",
            "action": "Return cleanly to your very next meal without extreme restriction or punishment cardio. One off-plan meal rarely moves weekly fat trends.",
        },
    ],
    "weight_gain": [
        {
            "title": "Liquid Energy Bridges",
            "trigger": "Low appetite or feeling stuffed early",
            "action": "Blend oats, banana, milk/soy milk, peanut butter, and cocoa between meals. Liquid calories digest faster without suppressing meal hunger.",
        },
        {
            "title": "Consistent Meal Anchors",
            "trigger": "Accidentally skipping breakfast or snacks",
            "action": "Set fixed phone alarms for 4–5 moderate meals rather than forcing two huge uncomfortable plates.",
        },
        {
            "title": "Progressive Overload Focus",
            "trigger": "Fear of gaining fat instead of muscle",
            "action": "Log every lift and aim to add 1 rep or 1–2.5 kg gradually. Pair the surplus with mechanical tension so calories build lean tissue.",
        },
        {
            "title": "Easy-Digest Pre-Bed Snack",
            "trigger": "Long overnight fasting window",
            "action": "A small bowl of curd/yogurt with honey or warm milk 60 minutes before sleep supports overnight amino acid balance.",
        },
    ],
    "maintenance": [
        {
            "title": "Monthly Range Check-In",
            "trigger": "Gradual drift in habits",
            "action": "Keep a comfortable +/- 1.5 kg maintenance band. Adjust slightly only if your 2-week rolling average crosses the boundary.",
        },
        {
            "title": "Deload & Recovery Weeks",
            "trigger": "Nagging joint fatigue or burnout",
            "action": "Every 6–8 weeks, reduce workout volume by 35–40% for one week while keeping movement joyful and protein steady.",
        },
        {
            "title": "Mindful Social Eating",
            "trigger": "Weekend outings and travel",
            "action": "Prioritize protein and hydration earlier in the day, enjoy your social meal slowly, and stay active with a post-meal walk.",
        },
    ],
}


def calculate_bmi(weight_kg: float, height_cm: float) -> float:
    height_m = height_cm / 100.0
    if height_m <= 0:
        raise ValueError("Height must be positive")
    return round(weight_kg / (height_m ** 2), 2)


def classify_bmi(bmi: float, standard: str = "asian_pacific") -> dict[str, Any]:
    """Classify BMI using WHO Asian-Pacific (default for Indian context) or WHO Global cutoffs."""
    if standard == "global":
        if bmi < 18.5:
            return {"category": "Underweight", "tone": "info", "healthy_range": (18.5, 24.9)}
        if bmi < 25.0:
            return {"category": "Normal Weight", "tone": "healthy", "healthy_range": (18.5, 24.9)}
        if bmi < 30.0:
            return {"category": "Overweight", "tone": "caution", "healthy_range": (18.5, 24.9)}
        return {"category": "Obese", "tone": "alert", "healthy_range": (18.5, 24.9)}

    # WHO Asian-Pacific thresholds (reflects higher metabolic risk at lower BMI).
    if bmi < 18.5:
        return {"category": "Underweight", "tone": "info", "healthy_range": (18.5, 22.9)}
    if bmi < 23.0:
        return {"category": "Normal Weight", "tone": "healthy", "healthy_range": (18.5, 22.9)}
    if bmi < 25.0:
        return {"category": "Overweight (At Risk)", "tone": "caution", "healthy_range": (18.5, 22.9)}
    if bmi < 30.0:
        return {"category": "Obese Class I", "tone": "alert", "healthy_range": (18.5, 22.9)}
    return {"category": "Obese Class II", "tone": "alert", "healthy_range": (18.5, 22.9)}


def estimate_body_fat_pct(bmi: float, age: int, sex: str) -> float:
    """Deurenberg adult body fat percentage estimation."""
    sex_factor = 1.0 if sex == "male" else 0.0
    bf = (1.20 * bmi) + (0.23 * age) - (10.8 * sex_factor) - 5.4
    return round(max(4.0, min(55.0, bf)), 1)


def calculate_bmr(weight_kg: float, height_cm: float, age: int, sex: str) -> float:
    """Mifflin-St Jeor equation for Basal Metabolic Rate (kcal/day)."""
    base = (10.0 * weight_kg) + (6.25 * height_cm) - (5.0 * age)
    return round(base + (5.0 if sex == "male" else -161.0), 0)


def generate_workout_plan(goal: str, experience: str, equipment: str) -> list[dict[str, Any]]:
    """Build a practical weekly workout schedule tailored to goal, experience, and equipment."""
    sets_base = {"beginner": 3, "intermediate": 4, "advanced": 4}.get(experience, 3)
    rep_focus = {
        "weight_loss": "12–15 reps",
        "fat_loss": "10–12 reps",
        "weight_gain": "8–10 reps",
        "maintenance": "8–12 reps",
    }.get(goal, "10–12 reps")

    eq_map = {
        "bodyweight": {
            "push": ["Push-Ups (or Incline Push-Ups)", "Pike Push-Ups", "Diamond Push-Ups", "Bench/Chair Dips"],
            "pull": ["Inverted Table/Door Rows", "Superman Pulls", "Towel Isometric Rows", "Reverse Snow Angels"],
            "legs": ["Bodyweight Squats", "Walking Lunges", "Glute Bridges", "Single-Leg Calf Raises"],
            "core": ["Forearm Plank (45s)", "Dead Bugs", "Hollow Body Hold (30s)", "Bicycle Crunches"],
        },
        "dumbbells": {
            "push": ["Dumbbell Floor/Bench Press", "Seated Shoulder Press", "Lateral Raises", "Overhead Tricep Extension"],
            "pull": ["One-Arm Dumbbell Row", "Bent-Over Rear Delt Fly", "Hammer Curls", "Dumbbell Shrugs"],
            "legs": ["Goblet Squats", "Dumbbell Romanian Deadlift", "Reverse Lunges", "Weighted Calf Raises"],
            "core": ["Dumbbell Russian Twists", "Plank Pull-Throughs", "Weighted Dead Bugs", "Side Plank (35s)"],
        },
        "gym": {
            "push": ["Barbell Bench Press", "Incline Dumbbell Press", "Overhead Barbell Press", "Cable Tricep Pushdowns"],
            "pull": ["Lat Pulldowns / Pull-Ups", "Seated Cable Row", "Face Pulls", "Incline Dumbbell Curls"],
            "legs": ["Barbell Back Squat", "Romanian Deadlift", "Leg Press", "Standing Calf Raises"],
            "core": ["Hanging Knee Raises", "Cable Woodchoppers", "Ab-Wheel Rollouts", "Plank Hold (60s)"],
        },
    }
    moves = eq_map.get(equipment, eq_map["bodyweight"])

    cardio_prescription = {
        "weight_loss": "35 min brisk incline walk or cycling (Zone 2 heart rate)",
        "fat_loss": "25 min Zone 2 cardio + 10 min intervals (30s fast / 90s easy)",
        "weight_gain": "15–20 min light mobility & recovery walk (save energy for lifts)",
        "maintenance": "25 min moderate cardio of choice (jog, swim, sports)",
    }.get(goal, "25 min brisk walk")

    def ex_block(names: list[str], rest: str) -> list[dict[str, Any]]:
        return [
            {"name": n, "sets": sets_base, "reps": rep_focus if "Plank" not in n and "Hold" not in n else "30–60s", "rest": rest}
            for n in names
        ]

    if experience == "beginner":
        return [
            {"day": "Monday", "title": "Full Body Foundation A", "duration_min": 40, "exercises": ex_block([moves["legs"][0], moves["push"][0], moves["pull"][0], moves["core"][0]], "60–90s")},
            {"day": "Tuesday", "title": "Cardio & Mobility Flow", "duration_min": 35, "exercises": [{"name": cardio_prescription, "sets": 1, "reps": "Continuous", "rest": "—"}, {"name": "Hip & Thoracic Mobility Stretch", "sets": 2, "reps": "8 min flow", "rest": "30s"}]},
            {"day": "Wednesday", "title": "Full Body Foundation B", "duration_min": 40, "exercises": ex_block([moves["legs"][1], moves["push"][1], moves["pull"][1], moves["core"][1]], "60–90s")},
            {"day": "Thursday", "title": "Active Recovery", "duration_min": 25, "exercises": [{"name": "Easy outdoor walk (7,500–10,000 steps)", "sets": 1, "reps": "All day", "rest": "—"}, {"name": "Foam roll / gentle hamstring stretch", "sets": 2, "reps": "5 min", "rest": "—"}]},
            {"day": "Friday", "title": "Full Body Strength C", "duration_min": 45, "exercises": ex_block([moves["legs"][2], moves["push"][2], moves["pull"][2], moves["core"][2]], "60–90s")},
            {"day": "Saturday", "title": "Conditioning & Fun Sport", "duration_min": 40, "exercises": [{"name": cardio_prescription, "sets": 1, "reps": "Continuous", "rest": "—"}, {"name": moves["core"][3], "sets": 3, "reps": "15 reps", "rest": "45s"}]},
            {"day": "Sunday", "title": "Rest & Weekly Reset", "duration_min": 0, "exercises": [{"name": "Full rest, meal prep & sleep focus (8 hours)", "sets": 1, "reps": "Recovery", "rest": "—"}]},
        ]

    return [
        {"day": "Monday", "title": "Upper Body Push", "duration_min": 50, "exercises": ex_block(moves["push"], "75–90s")},
        {"day": "Tuesday", "title": "Lower Body Strength", "duration_min": 55, "exercises": ex_block(moves["legs"], "90–120s")},
        {"day": "Wednesday", "title": "Zone 2 Cardio & Core", "duration_min": 45, "exercises": [{"name": cardio_prescription, "sets": 1, "reps": "Continuous", "rest": "—"}] + ex_block(moves["core"][:3], "45s")},
        {"day": "Thursday", "title": "Upper Body Pull", "duration_min": 50, "exercises": ex_block(moves["pull"], "75–90s")},
        {"day": "Friday", "title": "Athletic Lower & Core", "duration_min": 50, "exercises": ex_block([moves["legs"][0], moves["legs"][1], moves["core"][0], moves["core"][3]], "75s")},
        {"day": "Saturday", "title": "Metabolic Conditioning", "duration_min": 35, "exercises": [{"name": cardio_prescription, "sets": 1, "reps": "Interval / Steady", "rest": "—"}, {"name": "Full-Body Mobility Reset", "sets": 1, "reps": "12 min", "rest": "—"}]},
        {"day": "Sunday", "title": "Rest & Supercompensation", "duration_min": 0, "exercises": [{"name": "Complete rest, hydration, and light walking", "sets": 1, "reps": "Recovery", "rest": "—"}]},
    ]


def build_meal_plan(target_calories: int, diet_type: str, protein_g: int, carbs_g: int, fat_g: int) -> list[dict[str, Any]]:
    library = MEAL_LIBRARY.get(diet_type, MEAL_LIBRARY["veg"])
    meals = []
    for slot, options in library.items():
        primary = options[0]
        share = primary["share"]
        slot_kcal = round(target_calories * share)
        meals.append(
            {
                "slot": slot,
                "name": primary["name"],
                "alternatives": [opt["name"] for opt in options[1:]],
                "tags": primary["tags"],
                "calories": slot_kcal,
                "protein_g": round(protein_g * share),
                "carbs_g": round(carbs_g * share),
                "fat_g": round(fat_g * share),
            }
        )
    return meals


def build_fitness_plan(payload: dict[str, Any]) -> dict[str, Any]:
    age = int(payload["age"])
    sex = payload["sex"]
    height_cm = float(payload["height_cm"])
    weight_kg = float(payload["weight_kg"])
    target_weight_kg = float(payload["target_weight_kg"])
    activity_level = payload["activity_level"]
    goal = payload["goal"]
    diet_type = payload["diet_type"]
    experience = payload["experience_level"]
    equipment = payload["equipment"]
    bmi_standard = payload.get("bmi_standard", "asian_pacific")

    bmi = calculate_bmi(weight_kg, height_cm)
    bmi_info = classify_bmi(bmi, standard=bmi_standard)
    height_m = height_cm / 100.0
    healthy_min_kg = round(bmi_info["healthy_range"][0] * (height_m ** 2), 1)
    healthy_max_kg = round(bmi_info["healthy_range"][1] * (height_m ** 2), 1)

    bmr = calculate_bmr(weight_kg, height_cm, age, sex)
    multiplier, activity_desc = ACTIVITY_MULTIPLIERS.get(activity_level, ACTIVITY_MULTIPLIERS["moderate"])
    tdee = round(bmr * multiplier)

    goal_cfg = GOAL_CONFIG.get(goal, GOAL_CONFIG["maintenance"])
    min_safe_kcal = 1500 if sex == "male" else 1200
    target_calories = max(min_safe_kcal, round(tdee + goal_cfg["calorie_delta"]))

    # Macro modeling grounded in lean/body-weight targets.
    ref_weight = min(weight_kg, target_weight_kg) if goal in ("weight_loss", "fat_loss") else weight_kg
    protein_g = round(max(65.0, ref_weight * goal_cfg["protein_g_per_kg"]))
    fat_kcal = target_calories * goal_cfg["fat_pct"]
    fat_g = round(fat_kcal / 9.0)
    remaining_carb_kcal = max(240.0, target_calories - (protein_g * 4.0) - (fat_g * 9.0))
    carbs_g = round(remaining_carb_kcal / 4.0)
    fiber_g = round(max(24.0, (target_calories / 1000.0) * 14.0))
    water_liters = round(max(2.2, min(5.0, weight_kg * 0.035 + (0.4 if activity_level in ("active", "athlete") else 0.0))), 1)

    est_body_fat = estimate_body_fat_pct(bmi, age, sex)
    delta_kg = round(target_weight_kg - weight_kg, 1)
    weekly_rate = abs(goal_cfg["weekly_rate_kg"])
    if weekly_rate > 0 and abs(delta_kg) > 0.2:
        eta_weeks = max(1, math.ceil(abs(delta_kg) / weekly_rate))
    else:
        eta_weeks = 0

    meals = build_meal_plan(target_calories, diet_type, protein_g, carbs_g, fat_g)
    workouts = generate_workout_plan(goal, experience, equipment)
    coping = COPING_STRATEGIES.get(goal, COPING_STRATEGIES["maintenance"])

    steps_target = {
        "weight_loss": 10000,
        "fat_loss": 9000,
        "weight_gain": 6500,
        "maintenance": 8000,
    }.get(goal, 8000)

    return {
        "metrics": {
            "bmi": bmi,
            "bmi_category": bmi_info["category"],
            "bmi_tone": bmi_info["tone"],
            "bmi_standard": bmi_standard,
            "healthy_weight_min_kg": healthy_min_kg,
            "healthy_weight_max_kg": healthy_max_kg,
            "estimated_body_fat_pct": est_body_fat,
            "bmr": int(bmr),
            "tdee": int(tdee),
            "activity_description": activity_desc,
            "ponderal_index": round(weight_kg / (height_m ** 3), 2),
        },
        "targets": {
            "goal": goal,
            "goal_label": goal_cfg["label"],
            "goal_focus": goal_cfg["focus"],
            "calories": int(target_calories),
            "calorie_delta": int(target_calories - tdee),
            "protein_g": int(protein_g),
            "carbs_g": int(carbs_g),
            "fat_g": int(fat_g),
            "fiber_g": int(fiber_g),
            "water_liters": water_liters,
            "steps_target": steps_target,
            "weight_delta_kg": delta_kg,
            "estimated_weeks": eta_weeks,
            "sleep_hours": 7.5,
        },
        "meal_plan": meals,
        "workout_plan": workouts,
        "coping_techniques": coping,
        "disclaimer": (
            "Educational health and fitness modeling only. Always consult a qualified physician "
            "or registered dietitian before starting aggressive dietary changes or intense training."
        ),
    }


def answer_coach_question(question: str, profile: dict[str, Any], checkins: list[dict[str, Any]]) -> str:
    """Context-aware AI Fitness Coach response grounded in the user's saved profile and logs."""
    q = question.lower().strip()
    plan = profile["plan"]
    metrics = plan["metrics"]
    targets = plan["targets"]
    name = profile["name"]

    latest_weight = checkins[-1]["weight_kg"] if checkins else profile["weight_kg"]
    start_weight = checkins[0]["weight_kg"] if checkins else profile["weight_kg"]
    trend_kg = round(latest_weight - start_weight, 2)
    avg_water = round(sum(c["water_liters"] for c in checkins[-5:]) / max(1, len(checkins[-5:])), 1)
    avg_sleep = round(sum(c["sleep_hours"] for c in checkins[-5:]) / max(1, len(checkins[-5:])), 1)

    if any(k in q for k in ("plateau", "stuck", "not losing", "not gaining", "stall")):
        if targets["goal"] in ("weight_loss", "fat_loss"):
            return (
                f"{name}, you've moved {trend_kg:+.1f} kg from your baseline ({start_weight} → {latest_weight} kg). "
                f"Before cutting below {targets['calories']} kcal, audit three silent blockers: "
                f"(1) average sleep is {avg_sleep} h (aim for 7.5+ h), "
                f"(2) hydration is {avg_water} L vs your {targets['water_liters']} L target, and "
                f"(3) hidden liquid/oil calories. Add 2,000 steps/day for 10 days and re-check your 7-day average."
            )
        return (
            f"{name}, to push past a weight-gain plateau, add +180–250 kcal via one liquid shake "
            f"(milk/soy milk + oats + banana + peanut butter) rather than forcing larger plates. "
            f"Keep lifting progressively and aim for {targets['protein_g']} g protein daily."
        )

    if any(k in q for k in ("protein", "macro", "diet", "eat", "food", "meal")):
        return (
            f"At {targets['calories']} kcal/day for {targets['goal_label']}, your daily split is "
            f"{targets['protein_g']} g protein, {targets['carbs_g']} g carbs, {targets['fat_g']} g fat, "
            f"and {targets['fiber_g']} g fiber. Distribute protein across 3–4 meals (~{round(targets['protein_g']/4)} g each) "
            f"for optimal muscle protein synthesis."
        )

    if any(k in q for k in ("water", "hydrat", "sleep", "stress", "craving", "tired")):
        return (
            f"Your recent average is {avg_water} L water and {avg_sleep} h sleep. "
            f"For a {latest_weight} kg body weight, target {targets['water_liters']} L/day. "
            f"When cravings hit, try the 10-minute craving pause: drink 300 ml water, breathe 4-4-4-4 for two minutes, "
            f"and keep a high-protein snack ready."
        )

    if any(k in q for k in ("workout", "exercise", "gym", "train", "cardio", "belly", "fat")):
        first_day = plan["workout_plan"][0]
        return (
            f"Spot reduction isn't physiologically possible, so focus on overall fat loss via your "
            f"{targets['calories']} kcal target + {targets['steps_target']:,} daily steps. "
            f"Your current plan starts with **{first_day['title']}** ({first_day['duration_min']} min). "
            f"Log one extra rep or clean set quality each week to preserve lean muscle."
        )

    return (
        f"Here is your live snapshot, {name}: BMI **{metrics['bmi']}** ({metrics['bmi_category']}), "
        f"maintenance ~{metrics['tdee']} kcal, daily goal **{targets['calories']} kcal** "
        f"({targets['protein_g']}g P / {targets['carbs_g']}g C / {targets['fat_g']}g F). "
        f"Current trend: {trend_kg:+.1f} kg ({start_weight} → {latest_weight} kg). "
        f"Ask me about plateaus, macros, hydration, sleep, cravings, or workout progression!"
    )
