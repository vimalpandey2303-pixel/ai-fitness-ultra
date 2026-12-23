/**
 * AI Fitness Ultra — Client-side Metabolic, Nutrition, Workout & Coaching Engine.
 * Works natively on Vercel static hosting with zero server latency and mirrors
 * the Python backend formulas (Mifflin-St Jeor, Deurenberg / US Navy BF%, WHtR, WHO cutoffs).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FitnessEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ACTIVITY_MULTIPLIERS = {
    sedentary: [1.2, "Desk work, minimal structured exercise"],
    light: [1.375, "Light activity or training 1–3 days/wk"],
    moderate: [1.55, "Moderate training 3–5 days/wk"],
    active: [1.725, "Hard training 6–7 days/wk"],
    athlete: [1.9, "Twice-daily training or physical labor"],
  };

  const GOAL_CONFIG = {
    weight_loss: {
      label: "Weight Loss",
      delta: -500,
      weeklyRateKg: -0.5,
      proteinPerKg: 1.85,
      fatPct: 0.25,
      steps: 10000,
      focus: "Sustainable deficit prioritizing fiber, satiety, and lean mass retention.",
    },
    fat_loss: {
      label: "Fat Loss / Recomp",
      delta: -320,
      weeklyRateKg: -0.32,
      proteinPerKg: 2.1,
      fatPct: 0.25,
      steps: 9000,
      focus: "High-protein moderate deficit paired with progressive overload.",
    },
    weight_gain: {
      label: "Lean Gain",
      delta: 350,
      weeklyRateKg: 0.32,
      proteinPerKg: 1.9,
      fatPct: 0.27,
      steps: 6500,
      focus: "Controlled surplus supporting strength progression with minimal fat gain.",
    },
    maintenance: {
      label: "Maintain / Perform",
      delta: 0,
      weeklyRateKg: 0,
      proteinPerKg: 1.65,
      fatPct: 0.28,
      steps: 8000,
      focus: "Energy balance to sustain recovery, work capacity, and body composition.",
    },
  };

  const MACRO_PROFILES = {
    balanced: { label: "Balanced", proteinScale: 1.0, fatPctAdjust: 0 },
    high_protein: { label: "High-Protein Cut", proteinScale: 1.15, fatPctAdjust: -0.02 },
    lower_carb: { label: "Lower Carb", proteinScale: 1.1, fatPctAdjust: 0.08 },
    performance: { label: "Performance Carb", proteinScale: 0.95, fatPctAdjust: -0.05 },
  };

  const MEAL_LIBRARY = {
    veg: {
      Breakfast: [
        { name: "Paneer & Spinach Besan Chilla + Mint Chutney", share: 0.24, pPct: 0.28, note: "2 chillas · 80g low-fat paneer" },
        { name: "Masala Oats, Skim Milk, Chia & Roasted Almonds", share: 0.24, pPct: 0.22, note: "60g oats · 250ml milk · 10g chia" },
        { name: "Moong Dal Pesarattu + Ginger Coconut Chutney", share: 0.24, pPct: 0.24, note: "2 crepes · fermented batter" },
      ],
      "Mid-Morning": [
        { name: "Hung Curd Bowl + Seasonal Fruit & Flaxseed", share: 0.11, pPct: 0.30, note: "180g curd · 100g fruit" },
        { name: "Roasted Makhana + 12 Soaked Almonds", share: 0.11, pPct: 0.18, note: "30g makhana · pinch black salt" },
        { name: "Buttermilk (Chaas) + Roasted Chana", share: 0.11, pPct: 0.25, note: "300ml chaas · 40g chana" },
      ],
      Lunch: [
        { name: "2 Multigrain Rotis, Palak Paneer, Dal Tadka & Salad", share: 0.30, pPct: 0.27, note: "High iron & calcium" },
        { name: "Brown Rice, Rajma Masala, Curd & Stir-Fried Beans", share: 0.30, pPct: 0.23, note: "Complete amino acid pairing" },
        { name: "Quinoa Veg Pulao + Soya Chunk Curry", share: 0.30, pPct: 0.32, note: "50g dry soya chunks" },
      ],
      "Pre / Evening": [
        { name: "Sprouted Moong Chaat + Lemon & Pomegranate", share: 0.11, pPct: 0.25, note: "120g sprouts" },
        { name: "Peanut Butter Whole-Wheat Toast + Black Coffee", share: 0.11, pPct: 0.18, note: "Pre-workout fuel" },
        { name: "Whey/Plant Shake + 1 Banana", share: 0.11, pPct: 0.45, note: "Fast digesting" },
      ],
      Dinner: [
        { name: "Tofu & Broccoli Stir-Fry + Foxtail Millet", share: 0.24, pPct: 0.28, note: "150g firm tofu · light dinner" },
        { name: "Grilled Paneer Tikka Bowl + Sautéed Zucchini & Dal Soup", share: 0.24, pPct: 0.32, note: "Lower carb recovery" },
        { name: "Soya Bhurji + 2 Jowar Rotis + Cucumber Raita", share: 0.24, pPct: 0.34, note: "High satiety" },
      ],
    },
    eggetarian: {
      Breakfast: [
        { name: "3-Egg Veg Omelette + 2 Multigrain Toasts", share: 0.24, pPct: 0.30, note: "Whole eggs + spinach & peppers" },
        { name: "Boiled Egg Whites + Paneer Bhurji + Fruit", share: 0.24, pPct: 0.36, note: "Lean high-protein start" },
      ],
      "Mid-Morning": [
        { name: "Greek Yogurt + Banana & Pumpkin Seeds", share: 0.11, pPct: 0.28, note: "Potassium & magnesium" },
        { name: "2 Boiled Eggs + Cucumber Sticks & Pepper", share: 0.11, pPct: 0.38, note: "Portable snack" },
      ],
      Lunch: [
        { name: "Egg Curry (2 Whole + 2 Whites), Brown Rice & Slaw", share: 0.30, pPct: 0.30, note: "Balanced lunch" },
        { name: "2 Jowar Rotis, Dal Fry, 2 Egg Whites & Mixed Veg", share: 0.30, pPct: 0.28, note: "High fiber" },
      ],
      "Pre / Evening": [
        { name: "Roasted Chana + Unsweetened Cold Coffee", share: 0.11, pPct: 0.22, note: "45g roasted chana" },
        { name: "Egg White & Avocado Whole-Wheat Wrap", share: 0.11, pPct: 0.32, note: "Steady energy" },
      ],
      Dinner: [
        { name: "Bell Pepper Paneer Salad + Poached Egg & Lentil Soup", share: 0.24, pPct: 0.33, note: "Light recovery" },
        { name: "Mushroom Egg Fried Millet Bowl + Garlic Greens", share: 0.24, pPct: 0.28, note: "Gut friendly" },
      ],
    },
    non_veg: {
      Breakfast: [
        { name: "Scrambled Eggs + Spinach + Whole-Grain Toast", share: 0.24, pPct: 0.32, note: "3 eggs · olive oil spray" },
        { name: "Oats Protein Porridge + Berries & Peanut Butter", share: 0.24, pPct: 0.28, note: "Complex carbs + protein" },
      ],
      "Mid-Morning": [
        { name: "Apple Slices + Peanut Butter + 1 Boiled Egg", share: 0.11, pPct: 0.24, note: "Balanced snack" },
        { name: "Curd Bowl + Roasted Seeds & Pomegranate", share: 0.11, pPct: 0.26, note: "Probiotic support" },
      ],
      Lunch: [
        { name: "Grilled Chicken Breast, Brown Rice & Green Salad", share: 0.30, pPct: 0.38, note: "160g chicken · lemon herb" },
        { name: "South Indian Fish Curry, Red Rice & Thoran", share: 0.30, pPct: 0.32, note: "Omega-3 rich" },
        { name: "Lean Chicken & Chickpea Bowl + Mint Yogurt", share: 0.30, pPct: 0.36, note: "High satiety" },
      ],
      "Pre / Evening": [
        { name: "Grilled Chicken Salad Mini-Wrap", share: 0.11, pPct: 0.38, note: "Pre/post training" },
        { name: "Almonds, Walnuts & Unsweetened Green Tea", share: 0.11, pPct: 0.14, note: "Anti-inflammatory fats" },
      ],
      Dinner: [
        { name: "Tandoori Chicken / Baked Fish + Roasted Vegetables", share: 0.24, pPct: 0.42, note: "Lean overnight recovery" },
        { name: "Clear Chicken Veg Soup + 2 Ragi Rotis", share: 0.24, pPct: 0.34, note: "Sleep friendly" },
      ],
    },
    vegan: {
      Breakfast: [
        { name: "Turmeric Tofu Scramble + Spinach & Sourdough", share: 0.24, pPct: 0.28, note: "160g tofu · black salt" },
        { name: "Overnight Oats, Soy Milk, Hemp Seeds & Banana", share: 0.24, pPct: 0.24, note: "Omega-3 plant fuel" },
      ],
      "Mid-Morning": [
        { name: "Soy Yogurt + Chia Seeds & Berries", share: 0.11, pPct: 0.28, note: "Calcium fortified" },
        { name: "Roasted Chickpeas + Fresh Orange", share: 0.11, pPct: 0.20, note: "Iron + Vitamin C" },
      ],
      Lunch: [
        { name: "Red Lentil Dal, Brown Rice, Soya Chunks & Salad", share: 0.30, pPct: 0.30, note: "Complete protein" },
        { name: "Black Bean & Millet Bowl + Avocado Salsa", share: 0.30, pPct: 0.24, note: "High fiber" },
      ],
      "Pre / Evening": [
        { name: "Peanut Butter & Banana on Rice Cakes", share: 0.11, pPct: 0.16, note: "Fast pre-workout" },
        { name: "Edamame / Sprouted Chana + Lime", share: 0.11, pPct: 0.30, note: "Protein dense" },
      ],
      Dinner: [
        { name: "Tempeh / Tofu Thai Curry + Broccoli & Cauliflower Rice", share: 0.24, pPct: 0.30, note: "Low GI recovery" },
        { name: "Chickpea & Spinach Stew + 2 Jowar Rotis", share: 0.24, pPct: 0.24, note: "Warm gut support" },
      ],
    },
  };

  const COPING_PROTOCOLS = {
    weight_loss: [
      { code: "CRV-01", title: "10-Minute Craving Delay", trigger: "Late-night sugar urges", action: "Drink 300ml cold water, leave the kitchen, set a 10:00 timer. Hedonic cravings crest and fade within 8–12 minutes." },
      { code: "SEQ-02", title: "Fiber-First Plate Order", trigger: "Overeating refined carbs", action: "Eat salad/veg first, protein second, rice/roti last to blunt post-meal glucose spikes and extend satiety." },
      { code: "PAC-03", title: "80% Satiety Checkpoint", trigger: "Eating past fullness", action: "Pause mid-meal for 90 seconds. Leptin fullness signaling lags roughly 20 minutes behind stomach stretch." },
      { code: "STR-04", title: "Non-Food Stress Reset", trigger: "Exam/work stress eating", action: "Pick one replacement: 5-min brisk walk, 4-4-4-4 box breathing, cold face splash, or 20 air squats." },
    ],
    fat_loss: [
      { code: "PLT-01", title: "14-Day Plateau Audit", trigger: "Scale flat for 2 weeks", action: "Compare waist cm and gym strength logs before cutting calories. Add +2,000 steps/day for 10 days first." },
      { code: "SLP-02", title: "Cortisol Sleep Guard", trigger: "Midsection stall & fatigue", action: "Protect 7.5+ hrs sleep. Sleep debt raises ghrelin and shifts weight loss away from fat toward lean tissue." },
      { code: "LIQ-03", title: "Zero-Liquid-Calorie Rule", trigger: "Hidden calorie drift", action: "Swap sweet chai, juices, and cream coffees for black coffee, green tea, spiced chaas, or lime soda." },
      { code: "CMP-04", title: "Next-Meal Reset", trigger: "Guilt after social meals", action: "Never compensate with starvation or punishment cardio. Return directly to your normal next meal." },
    ],
    weight_gain: [
      { code: "LIQ-01", title: "Liquid Energy Bridge", trigger: "Low appetite early", action: "Blend oats + milk/soy milk + banana + peanut butter between meals to add kcal without heavy fullness." },
      { code: "ANC-02", title: "Fixed Meal Alarms", trigger: "Skipping meals unintentionally", action: "Anchor 4–5 moderate feedings at consistent clock times rather than forcing two huge plates." },
      { code: "OVL-03", title: "Log Every Top Set", trigger: "Worried surplus adds fat", action: "Target +1 rep or +1–2.5kg weekly on main lifts so extra energy partitions into muscle tissue." },
      { code: "PRE-04", title: "Pre-Sleep Protein Snack", trigger: "Long overnight fast", action: "Small bowl of curd/soy yogurt or warm milk 60 min before bed supports overnight recovery." },
    ],
    maintenance: [
      { code: "BND-01", title: "±1.5kg Drift Band", trigger: "Gradual weight creep", action: "Keep a flexible 3kg rolling band. Adjust intake slightly only when the 14-day average exits the band." },
      { code: "DLD-02", title: "6-Week Deload Protocol", trigger: "Joint ache or flat drive", action: "Cut working sets by 35–40% for one week while holding protein and step targets steady." },
      { code: "SOC-03", title: "Flexible Outing Buffer", trigger: "Travel & weekend meals", action: "Bank protein and water early in the day, eat socially with slow pacing, take a 15-min post-meal walk." },
    ],
  };

  function round(n, d = 1) {
    const f = Math.pow(10, d);
    return Math.round(n * f) / f;
  }

  function calculateBmi(weightKg, heightCm) {
    const hm = heightCm / 100;
    if (hm <= 0) throw new Error("Height must be positive.");
    return round(weightKg / (hm * hm), 2);
  }

  function classifyBmi(bmi, standard = "asian_pacific") {
    if (standard === "global") {
      if (bmi < 18.5) return { category: "Underweight", code: "info", range: [18.5, 24.9], cuts: [18.5, 25, 30] };
      if (bmi < 25) return { category: "Normal", code: "ok", range: [18.5, 24.9], cuts: [18.5, 25, 30] };
      if (bmi < 30) return { category: "Overweight", code: "warn", range: [18.5, 24.9], cuts: [18.5, 25, 30] };
      return { category: "Obese", code: "crit", range: [18.5, 24.9], cuts: [18.5, 25, 30] };
    }
    if (bmi < 18.5) return { category: "Underweight", code: "info", range: [18.5, 22.9], cuts: [18.5, 23, 25, 30] };
    if (bmi < 23) return { category: "Normal", code: "ok", range: [18.5, 22.9], cuts: [18.5, 23, 25, 30] };
    if (bmi < 25) return { category: "Overweight (At Risk)", code: "warn", range: [18.5, 22.9], cuts: [18.5, 23, 25, 30] };
    if (bmi < 30) return { category: "Obese I", code: "crit", range: [18.5, 22.9], cuts: [18.5, 23, 25, 30] };
    return { category: "Obese II", code: "crit", range: [18.5, 22.9], cuts: [18.5, 23, 25, 30] };
  }

  function estimateBodyFat({ bmi, age, sex, heightCm, waistCm, neckCm, hipCm }) {
    // Prefer US Navy circumference formula when waist & neck are provided.
    if (waistCm > 40 && neckCm > 20 && heightCm > 100) {
      if (sex === "male" && waistCm > neckCm) {
        const val = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
        if (Number.isFinite(val) && val > 3 && val < 60) {
          return { pct: round(val, 1), method: "US Navy" };
        }
      } else if (sex === "female" && hipCm > 50 && waistCm + hipCm > neckCm) {
        const val = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
        if (Number.isFinite(val) && val > 6 && val < 62) {
          return { pct: round(val, 1), method: "US Navy" };
        }
      }
    }
    const sexFactor = sex === "male" ? 1 : 0;
    const bf = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;
    return { pct: round(Math.max(4, Math.min(55, bf)), 1), method: "Deurenberg est." };
  }

  function calcWhtr(waistCm, heightCm) {
    if (!waistCm || waistCm < 40 || heightCm <= 0) return null;
    const r = round(waistCm / heightCm, 2);
    let label = "Healthy";
    let code = "ok";
    if (r < 0.4) { label = "Low / Lean"; code = "info"; }
    else if (r >= 0.6) { label = "High Risk"; code = "crit"; }
    else if (r >= 0.5) { label = "Elevated"; code = "warn"; }
    return { ratio: r, label, code };
  }

  function calculateBmr(weightKg, heightCm, age, sex) {
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return Math.round(base + (sex === "male" ? 5 : -161));
  }

  function generateWorkouts(goal, experience, equipment) {
    const sets = experience === "beginner" ? 3 : 4;
    const repMap = {
      weight_loss: "12–15",
      fat_loss: "10–12",
      weight_gain: "6–10",
      maintenance: "8–12",
    };
    const reps = repMap[goal] || "10–12";

    const eq = {
      bodyweight: {
        push: ["Decline / Standard Push-Ups", "Pike Shoulder Push-Ups", "Diamond Push-Ups", "Chair / Bench Dips"],
        pull: ["Inverted Table Rows", "Doorframe Isometric Rows", "Superman Lat Pulls", "Reverse Snow Angels"],
        legs: ["Tempo Bodyweight Squats", "Bulgarian Split Squats", "Single-Leg Glute Bridge", "Standing Calf Raises"],
        core: ["Forearm Plank (45s)", "Dead Bugs", "Hollow Hold (30s)", "Bicycle Crunches"],
      },
      dumbbells: {
        push: ["DB Floor / Bench Press", "Seated DB Shoulder Press", "DB Lateral Raises", "Overhead Tricep Ext."],
        pull: ["One-Arm DB Row", "Rear Delt Fly", "Hammer Curls", "DB Shrugs"],
        legs: ["Goblet Squats", "DB Romanian Deadlift", "Reverse Lunges", "Weighted Calf Raises"],
        core: ["DB Russian Twists", "Plank Pull-Through", "Weighted Dead Bugs", "Side Plank (35s)"],
      },
      gym: {
        push: ["Barbell Bench Press", "Incline DB Press", "Overhead Barbell Press", "Cable Tricep Pushdown"],
        pull: ["Weighted Pull-Ups / Lat Pulldown", "Seated Cable Row", "Face Pulls", "Incline DB Curls"],
        legs: ["Barbell Back Squat", "Romanian Deadlift", "Leg Press", "Standing Calf Raise"],
        core: ["Hanging Knee Raises", "Cable Woodchoppers", "Ab-Wheel Rollouts", "Plank Hold (60s)"],
      },
    };
    const m = eq[equipment] || eq.gym;
    const cardio = {
      weight_loss: "35m Zone 2 incline walk / cycling",
      fat_loss: "25m Zone 2 + 10m intervals (30s/90s)",
      weight_gain: "15m light incline walk (recovery)",
      maintenance: "25m sport / moderate cardio",
    }[goal] || "25m brisk walk";

    const block = (list, restSec) =>
      list.map((name) => ({
        name,
        sets,
        reps: /Plank|Hold/i.test(name) ? "30–60s" : reps,
        restSec,
      }));

    if (experience === "beginner") {
      return [
        { day: "MON", label: "Full Body A", min: 40, exercises: block([m.legs[0], m.push[0], m.pull[0], m.core[0]], 75) },
        { day: "TUE", label: "Zone 2 + Mobility", min: 35, exercises: [{ name: cardio, sets: 1, reps: "Cont.", restSec: 0 }, { name: "Hip & Thoracic Flow", sets: 2, reps: "8m", restSec: 30 }] },
        { day: "WED", label: "Full Body B", min: 40, exercises: block([m.legs[1], m.push[1], m.pull[1], m.core[1]], 75) },
        { day: "THU", label: "Active Recovery", min: 25, exercises: [{ name: "Outdoor Walk (8k–10k steps)", sets: 1, reps: "Daily", restSec: 0 }, { name: "Hamstring & Glute Stretch", sets: 2, reps: "5m", restSec: 0 }] },
        { day: "FRI", label: "Full Body C", min: 45, exercises: block([m.legs[2], m.push[2], m.pull[2], m.core[2]], 75) },
        { day: "SAT", label: "Conditioning", min: 35, exercises: [{ name: cardio, sets: 1, reps: "Steady", restSec: 0 }, { name: m.core[3], sets: 3, reps: "15", restSec: 45 }] },
        { day: "SUN", label: "Rest & Prep", min: 0, exercises: [{ name: "Sleep 8h, groceries & meal prep", sets: 1, reps: "Off", restSec: 0 }] },
      ];
    }

    return [
      { day: "MON", label: "Upper Push", min: 50, exercises: block(m.push, 90) },
      { day: "TUE", label: "Lower Strength", min: 55, exercises: block(m.legs, 120) },
      { day: "WED", label: "Cardio + Core", min: 45, exercises: [{ name: cardio, sets: 1, reps: "Cont.", restSec: 0 }, ...block(m.core.slice(0, 3), 45)] },
      { day: "THU", label: "Upper Pull", min: 50, exercises: block(m.pull, 90) },
      { day: "FRI", label: "Lower + Core", min: 50, exercises: block([m.legs[0], m.legs[1], m.core[0], m.core[3]], 90) },
      { day: "SAT", label: "MetCon / Sport", min: 35, exercises: [{ name: cardio, sets: 1, reps: "Mixed", restSec: 0 }, { name: "Full-Body Mobility", sets: 1, reps: "12m", restSec: 0 }] },
      { day: "SUN", label: "Rest & Reset", min: 0, exercises: [{ name: "Full recovery & hydration", sets: 1, reps: "Off", restSec: 0 }] },
    ];
  }

  function buildPlan(input) {
    const age = Number(input.age) || 20;
    const sex = input.sex === "female" ? "female" : "male";
    const heightCm = Number(input.height_cm) || 175;
    const weightKg = Number(input.weight_kg) || 76;
    const targetWeightKg = Number(input.target_weight_kg) || weightKg;
    const activityLevel = input.activity_level || "moderate";
    const goal = input.goal || "fat_loss";
    const dietType = input.diet_type || "veg";
    const experience = input.experience_level || "intermediate";
    const equipment = input.equipment || "gym";
    const bmiStandard = input.bmi_standard || "asian_pacific";
    const macroProfileKey = input.macro_profile || "balanced";
    const waistCm = input.waist_cm ? Number(input.waist_cm) : null;
    const neckCm = input.neck_cm ? Number(input.neck_cm) : null;
    const hipCm = input.hip_cm ? Number(input.hip_cm) : null;

    const bmi = calculateBmi(weightKg, heightCm);
    const cls = classifyBmi(bmi, bmiStandard);
    const hm = heightCm / 100;
    const healthyMin = round(cls.range[0] * hm * hm, 1);
    const healthyMax = round(cls.range[1] * hm * hm, 1);
    const bf = estimateBodyFat({ bmi, age, sex, heightCm, waistCm, neckCm, hipCm });
    const whtr = calcWhtr(waistCm, heightCm);

    const bmr = calculateBmr(weightKg, heightCm, age, sex);
    const [mult, actDesc] = ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.moderate;
    const tdee = Math.round(bmr * mult);

    const gCfg = GOAL_CONFIG[goal] || GOAL_CONFIG.maintenance;
    const mp = MACRO_PROFILES[macroProfileKey] || MACRO_PROFILES.balanced;
    const floor = sex === "male" ? 1500 : 1200;
    const calories = Math.max(floor, Math.round(tdee + gCfg.delta));

    const refW = goal === "weight_loss" || goal === "fat_loss" ? Math.min(weightKg, targetWeightKg) : weightKg;
    const proteinG = Math.round(Math.max(65, refW * gCfg.proteinPerKg * mp.proteinScale));
    const fatPct = Math.max(0.18, Math.min(0.42, gCfg.fatPct + mp.fatPctAdjust));
    const fatG = Math.round((calories * fatPct) / 9);
    const carbKcal = Math.max(200, calories - proteinG * 4 - fatG * 9);
    const carbsG = Math.round(carbKcal / 4);
    const fiberG = Math.round(Math.max(24, (calories / 1000) * 14));
    const waterL = round(Math.max(2.2, Math.min(5.0, weightKg * 0.035 + (activityLevel === "active" || activityLevel === "athlete" ? 0.45 : 0))), 1);

    const deltaKg = round(targetWeightKg - weightKg, 1);
    const weeks = gCfg.weeklyRateKg && Math.abs(deltaKg) > 0.2 ? Math.max(1, Math.ceil(Math.abs(deltaKg) / Math.abs(gCfg.weeklyRateKg))) : 0;

    const lib = MEAL_LIBRARY[dietType] || MEAL_LIBRARY.veg;
    const mealSlots = Object.entries(lib).map(([slot, options]) => {
      const kcal = Math.round(calories * options[0].share);
      return {
        slot,
        kcal,
        options: options.map((o) => {
          const p = Math.round((kcal * o.pPct) / 4);
          const f = Math.round((kcal * 0.25) / 9);
          const c = Math.max(5, Math.round((kcal - p * 4 - f * 9) / 4));
          return { name: o.name, note: o.note, kcal, protein_g: p, carbs_g: c, fat_g: f };
        }),
      };
    });

    return {
      metrics: {
        bmi,
        bmi_category: cls.category,
        bmi_code: cls.code,
        bmi_standard: bmiStandard,
        cuts: cls.cuts,
        healthy_min_kg: healthyMin,
        healthy_max_kg: healthyMax,
        body_fat_pct: bf.pct,
        body_fat_method: bf.method,
        whtr,
        bmr,
        tdee,
        activity_desc: actDesc,
        ponderal_index: round(weightKg / (hm * hm * hm), 2),
      },
      targets: {
        goal,
        goal_label: gCfg.label,
        goal_focus: gCfg.focus,
        macro_profile: macroProfileKey,
        macro_profile_label: mp.label,
        calories,
        calorie_delta: calories - tdee,
        protein_g: proteinG,
        carbs_g: carbsG,
        fat_g: fatG,
        fiber_g: fiberG,
        water_liters: waterL,
        steps_target: gCfg.steps,
        weight_delta_kg: deltaKg,
        estimated_weeks: weeks,
        sleep_hours: 7.5,
      },
      meal_slots: mealSlots,
      workouts: generateWorkouts(goal, experience, equipment),
      coping: COPING_PROTOCOLS[goal] || COPING_PROTOCOLS.maintenance,
    };
  }

  function answerCoach(question, profile, checkins) {
    const q = (question || "").toLowerCase();
    const { metrics: m, targets: t } = profile.plan;
    const list = checkins || [];
    const first = list[0];
    const last = list[list.length - 1];
    const startW = first ? first.weight_kg : profile.weight_kg;
    const nowW = last ? last.weight_kg : profile.weight_kg;
    const diff = round(nowW - startW, 1);
    const recent = list.slice(-5);
    const avgWater = recent.length ? round(recent.reduce((s, c) => s + Number(c.water_liters || 0), 0) / recent.length, 1) : 0;
    const avgSleep = recent.length ? round(recent.reduce((s, c) => s + Number(c.sleep_hours || 0), 0) / recent.length, 1) : 0;
    const doneWorkouts = recent.filter((c) => c.workout_done).length;

    if (/plateau|stuck|stall|not losing|not gaining/.test(q)) {
      if (t.goal === "weight_loss" || t.goal === "fat_loss") {
        return `DELTA: ${diff >= 0 ? "+" : ""}${diff} kg (${startW} → ${nowW} kg). Before cutting below ${t.calories} kcal:\n1. Sleep audit — recent avg is ${avgSleep}h (target 7.5h+).\n2. Hydration — recent avg is ${avgWater}L vs ${t.water_liters}L goal.\n3. Activity floor — add +2,000 steps/day for 10 days before dropping intake.\n4. Track waist cm alongside scale weight to spot recomposition.`;
      }
      return `DELTA: ${diff >= 0 ? "+" : ""}${diff} kg (${startW} → ${nowW} kg). To break a gain stall, add +200 kcal via one liquid shake (oats + milk/soy + banana + peanut butter) and add +1 rep per compound lift each week.`;
    }
    if (/protein|macro|diet|meal|food|eat/.test(q)) {
      const perMeal = Math.round(t.protein_g / 4);
      return `DAILY TARGET (${t.macro_profile_label}): ${t.calories} kcal — ${t.protein_g}g P / ${t.carbs_g}g C / ${t.fat_g}g F · ${t.fiber_g}g fiber.\nHit ~${perMeal}g protein per feeding (4 windows). Prioritize 30–40g within 2h after lifting for recovery.`;
    }
    if (/water|hydrat|sleep|stress|crav|tired|recover/.test(q)) {
      return `RECOVERY LOG (last ${recent.length || 0} entries): ${avgWater}L water (goal ${t.water_liters}L) · ${avgSleep}h sleep (goal 7.5h+).\nCraving protocol: drink 300ml water, wait 10 minutes, then check if hunger is physical or stress-driven.`;
    }
    if (/workout|lift|gym|cardio|belly|abs|overload|split/.test(q)) {
      const day0 = profile.plan.workouts[0];
      return `TRAINING STATUS: ${doneWorkouts}/${recent.length || 0} recent check-ins marked completed.\nNo spot reduction exists — belly fat moves with consistent ${t.calories} kcal deficit + ${t.steps_target.toLocaleString()} steps/day.\nNext anchor session: ${day0.day} ${day0.label} (${day0.min}m). Log reps & load to drive progressive overload.`;
    }
    return `SNAPSHOT · ${profile.name.toUpperCase()}\nBMI ${m.bmi} (${m.bmi_category}) · Est BF ${m.body_fat_pct}% (${m.body_fat_method})${m.whtr ? ` · WHtR ${m.whtr.ratio}` : ""}\nBMR ${m.bmr} · TDEE ${m.tdee} → Target ${t.calories} kcal (${t.protein_g}P / ${t.carbs_g}C / ${t.fat_g}F).\nTrend: ${diff >= 0 ? "+" : ""}${diff} kg. Ask about plateaus, macros, recovery, cravings, or progressive overload.`;
  }

  return {
    ACTIVITY_MULTIPLIERS,
    GOAL_CONFIG,
    MACRO_PROFILES,
    calculateBmi,
    classifyBmi,
    estimateBodyFat,
    calcWhtr,
    calculateBmr,
    buildPlan,
    answerCoach,
  };
});
