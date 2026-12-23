"""Unit and persistence tests for AI Fitness Ultra."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from backend import database, nutrition_engine


SAMPLE_PROFILE = {
    "name": "Vimal",
    "age": 20,
    "sex": "male",
    "height_cm": 175.0,
    "weight_kg": 76.0,
    "target_weight_kg": 70.0,
    "activity_level": "moderate",
    "goal": "fat_loss",
    "diet_type": "veg",
    "experience_level": "intermediate",
    "equipment": "gym",
    "bmi_standard": "asian_pacific",
}


class TestNutritionEngine(unittest.TestCase):
    def test_bmi_calculation_and_standards(self) -> None:
        bmi = nutrition_engine.calculate_bmi(76.0, 175.0)
        self.assertAlmostEqual(bmi, 24.82, places=2)

        ap = nutrition_engine.classify_bmi(bmi, standard="asian_pacific")
        gl = nutrition_engine.classify_bmi(bmi, standard="global")
        self.assertEqual(ap["category"], "Overweight (At Risk)")
        self.assertEqual(gl["category"], "Normal Weight")

    def test_invalid_height_raises(self) -> None:
        with self.assertRaises(ValueError):
            nutrition_engine.calculate_bmi(70.0, 0.0)

    def test_plan_generation_macros_and_workouts(self) -> None:
        plan = nutrition_engine.build_fitness_plan(SAMPLE_PROFILE)
        self.assertIn("metrics", plan)
        self.assertIn("targets", plan)
        self.assertEqual(len(plan["meal_plan"]), 5)
        self.assertEqual(len(plan["workout_plan"]), 7)
        self.assertGreaterEqual(len(plan["coping_techniques"]), 3)

        t = plan["targets"]
        self.assertGreaterEqual(t["calories"], 1500)
        macro_kcal = t["protein_g"] * 4 + t["carbs_g"] * 4 + t["fat_g"] * 9
        self.assertAlmostEqual(macro_kcal, t["calories"], delta=60)

    def test_weight_gain_sets_surplus(self) -> None:
        gain = dict(SAMPLE_PROFILE, goal="weight_gain", weight_kg=58.0, target_weight_kg=64.0)
        plan = nutrition_engine.build_fitness_plan(gain)
        self.assertGreater(plan["targets"]["calories"], plan["metrics"]["tdee"])

    def test_safe_calorie_floor_female(self) -> None:
        small = dict(
            SAMPLE_PROFILE,
            sex="female",
            age=45,
            height_cm=150.0,
            weight_kg=48.0,
            target_weight_kg=45.0,
            activity_level="sedentary",
            goal="weight_loss",
        )
        plan = nutrition_engine.build_fitness_plan(small)
        self.assertGreaterEqual(plan["targets"]["calories"], 1200)


class TestPersistenceAndCoach(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "test_fitness.db"
        database.init_db(self.db_path)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_profile_checkin_and_coach_flow(self) -> None:
        plan = nutrition_engine.build_fitness_plan(SAMPLE_PROFILE)
        saved = database.save_profile(SAMPLE_PROFILE, plan, db_path=self.db_path)
        self.assertEqual(saved["name"], "Vimal")

        # Baseline check-in created automatically
        checkins = database.list_checkins(saved["id"], db_path=self.db_path)
        self.assertEqual(len(checkins), 1)

        # Add follow-up check-in
        new_bmi = nutrition_engine.calculate_bmi(74.8, 175.0)
        ci = database.add_checkin(
            saved["id"],
            {
                "log_date": "2026-12-23",
                "weight_kg": 74.8,
                "water_liters": 3.0,
                "sleep_hours": 8.0,
                "energy_score": 5,
                "workout_done": True,
                "notes": "Great session",
            },
            new_bmi,
            db_path=self.db_path,
        )
        self.assertAlmostEqual(ci["weight_kg"], 74.8)

        all_ci = database.list_checkins(saved["id"], db_path=self.db_path)
        self.assertEqual(len(all_ci), 2)

        reply = nutrition_engine.answer_coach_question("I hit a weight plateau", saved, all_ci)
        self.assertIn("Vimal", reply)
        self.assertIn("steps", reply.lower())
        self.assertIn("74.8", reply)

        self.assertTrue(database.delete_checkin(ci["id"], db_path=self.db_path))
        self.assertTrue(database.delete_profile(saved["id"], db_path=self.db_path))
        self.assertIsNone(database.get_profile(saved["id"], db_path=self.db_path))


if __name__ == "__main__":
    unittest.main()
