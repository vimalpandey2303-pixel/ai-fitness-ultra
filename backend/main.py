"""FastAPI application for AI Fitness Ultra."""

from __future__ import annotations

from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend import database, nutrition_engine

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(
    title="AI Fitness Ultra API",
    description="BMI-based personalized fitness, nutrition modeling, workout planner, and tracking platform.",
    version="2.0.0",
)


@app.on_event("startup")
def on_startup() -> None:
    database.init_db()


class ProfileRequest(BaseModel):
    name: str = Field(default="Vimal", min_length=1, max_length=60)
    age: int = Field(ge=13, le=95)
    sex: Literal["male", "female"]
    height_cm: float = Field(ge=120, le=235)
    weight_kg: float = Field(ge=30, le=260)
    target_weight_kg: float = Field(ge=30, le=260)
    activity_level: Literal["sedentary", "light", "moderate", "active", "athlete"]
    goal: Literal["weight_loss", "fat_loss", "weight_gain", "maintenance"]
    diet_type: Literal["veg", "eggetarian", "non_veg", "vegan"]
    experience_level: Literal["beginner", "intermediate", "advanced"]
    equipment: Literal["bodyweight", "dumbbells", "gym"]
    bmi_standard: Literal["asian_pacific", "global"] = "asian_pacific"


class CheckinRequest(BaseModel):
    log_date: Optional[str] = None
    weight_kg: float = Field(ge=30, le=260)
    water_liters: float = Field(default=0.0, ge=0, le=12)
    sleep_hours: float = Field(default=7.0, ge=0, le=20)
    energy_score: int = Field(default=3, ge=1, le=5)
    workout_done: bool = False
    calories_consumed: Optional[int] = Field(default=None, ge=0, le=10000)
    notes: str = Field(default="", max_length=400)


class CoachRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "ai-fitness-ultra"}


@app.post("/api/preview-plan")
def preview_plan(payload: ProfileRequest) -> dict:
    return nutrition_engine.build_fitness_plan(payload.model_dump())


@app.post("/api/profiles")
def create_profile(payload: ProfileRequest) -> dict:
    data = payload.model_dump()
    plan = nutrition_engine.build_fitness_plan(data)
    return database.save_profile(data, plan)


@app.get("/api/profiles")
def list_profiles() -> list[dict]:
    return database.list_profiles()


@app.get("/api/profiles/{profile_id}")
def get_profile(profile_id: int) -> dict:
    profile = database.get_profile(profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@app.delete("/api/profiles/{profile_id}")
def delete_profile(profile_id: int) -> dict[str, bool]:
    deleted = database.delete_profile(profile_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {"deleted": True}


@app.get("/api/profiles/{profile_id}/checkins")
def list_checkins(profile_id: int) -> list[dict]:
    if not database.get_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found")
    return database.list_checkins(profile_id)


@app.post("/api/profiles/{profile_id}/checkins")
def create_checkin(profile_id: int, payload: CheckinRequest) -> dict:
    profile = database.get_profile(profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    bmi = nutrition_engine.calculate_bmi(payload.weight_kg, profile["height_cm"])
    return database.add_checkin(profile_id, payload.model_dump(), bmi)


@app.delete("/api/checkins/{checkin_id}")
def delete_checkin(checkin_id: int) -> dict[str, bool]:
    deleted = database.delete_checkin(checkin_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Check-in not found")
    return {"deleted": True}


@app.get("/api/profiles/{profile_id}/coach")
def list_coach_messages(profile_id: int) -> list[dict]:
    if not database.get_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found")
    return database.list_coach_messages(profile_id)


@app.post("/api/profiles/{profile_id}/coach")
def ask_coach(profile_id: int, payload: CoachRequest) -> dict:
    profile = database.get_profile(profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    checkins = database.list_checkins(profile_id)
    database.add_coach_message(profile_id, "user", payload.question.strip())
    reply_text = nutrition_engine.answer_coach_question(payload.question, profile, checkins)
    reply_msg = database.add_coach_message(profile_id, "coach", reply_text)
    return {"reply": reply_msg, "messages": database.list_coach_messages(profile_id)}


app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/")
def serve_index() -> FileResponse:
    return FileResponse(str(FRONTEND_DIR / "index.html"))
