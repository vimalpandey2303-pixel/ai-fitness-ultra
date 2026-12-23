"""Database layer for AI Fitness Ultra using SQLite."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "ai_fitness_ultra.db"


def get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    target = Path(db_path) if db_path else DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(db_path: Optional[Path] = None) -> None:
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                age INTEGER NOT NULL,
                sex TEXT NOT NULL,
                height_cm REAL NOT NULL,
                weight_kg REAL NOT NULL,
                target_weight_kg REAL NOT NULL,
                activity_level TEXT NOT NULL,
                goal TEXT NOT NULL,
                diet_type TEXT NOT NULL,
                experience_level TEXT NOT NULL,
                equipment TEXT NOT NULL,
                bmi_standard TEXT NOT NULL DEFAULT 'asian_pacific',
                plan_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS checkins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                profile_id INTEGER NOT NULL,
                log_date TEXT NOT NULL,
                weight_kg REAL NOT NULL,
                bmi REAL NOT NULL,
                water_liters REAL NOT NULL DEFAULT 0,
                sleep_hours REAL NOT NULL DEFAULT 7,
                energy_score INTEGER NOT NULL DEFAULT 3,
                workout_done INTEGER NOT NULL DEFAULT 0,
                calories_consumed INTEGER,
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS coach_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                profile_id INTEGER NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
            );
            """
        )


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def save_profile(data: dict[str, Any], plan: dict[str, Any], db_path: Optional[Path] = None) -> dict[str, Any]:
    now = _now_iso()
    with get_connection(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO profiles (
                name, age, sex, height_cm, weight_kg, target_weight_kg,
                activity_level, goal, diet_type, experience_level, equipment,
                bmi_standard, plan_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                data["name"].strip() or "Athlete",
                int(data["age"]),
                data["sex"],
                float(data["height_cm"]),
                float(data["weight_kg"]),
                float(data["target_weight_kg"]),
                data["activity_level"],
                data["goal"],
                data["diet_type"],
                data["experience_level"],
                data["equipment"],
                data.get("bmi_standard", "asian_pacific"),
                json.dumps(plan),
                now,
                now,
            ),
        )
        profile_id = cur.lastrowid

        # Record initial baseline check-in so progress trends start cleanly.
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        conn.execute(
            """
            INSERT INTO checkins (
                profile_id, log_date, weight_kg, bmi, water_liters,
                sleep_hours, energy_score, workout_done, calories_consumed, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                profile_id,
                today,
                float(data["weight_kg"]),
                float(plan["metrics"]["bmi"]),
                0.0,
                7.0,
                3,
                0,
                None,
                "Initial assessment baseline",
                now,
            ),
        )
    return get_profile(profile_id, db_path=db_path)  # type: ignore[return-value]


def list_profiles(db_path: Optional[Path] = None) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM profiles ORDER BY updated_at DESC, id DESC"
        ).fetchall()
    return [_deserialize_profile(r) for r in rows]


def get_profile(profile_id: int, db_path: Optional[Path] = None) -> Optional[dict[str, Any]]:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone()
    return _deserialize_profile(row) if row else None


def delete_profile(profile_id: int, db_path: Optional[Path] = None) -> bool:
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
    return cur.rowcount > 0


def add_checkin(profile_id: int, payload: dict[str, Any], bmi: float, db_path: Optional[Path] = None) -> dict[str, Any]:
    now = _now_iso()
    log_date = payload.get("log_date") or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with get_connection(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO checkins (
                profile_id, log_date, weight_kg, bmi, water_liters,
                sleep_hours, energy_score, workout_done, calories_consumed, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                profile_id,
                log_date,
                float(payload["weight_kg"]),
                round(float(bmi), 2),
                float(payload.get("water_liters", 0)),
                float(payload.get("sleep_hours", 7)),
                int(payload.get("energy_score", 3)),
                1 if payload.get("workout_done") else 0,
                int(payload["calories_consumed"]) if payload.get("calories_consumed") is not None else None,
                str(payload.get("notes", "")).strip(),
                now,
            ),
        )
        conn.execute(
            "UPDATE profiles SET weight_kg = ?, updated_at = ? WHERE id = ?",
            (float(payload["weight_kg"]), now, profile_id),
        )
        row = conn.execute("SELECT * FROM checkins WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


def list_checkins(profile_id: int, db_path: Optional[Path] = None) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM checkins WHERE profile_id = ? ORDER BY log_date ASC, id ASC",
            (profile_id,),
        ).fetchall()
    return [dict(r) for r in rows]


def delete_checkin(checkin_id: int, db_path: Optional[Path] = None) -> bool:
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM checkins WHERE id = ?", (checkin_id,))
    return cur.rowcount > 0


def add_coach_message(profile_id: int, role: str, content: str, db_path: Optional[Path] = None) -> dict[str, Any]:
    now = _now_iso()
    with get_connection(db_path) as conn:
        cur = conn.execute(
            "INSERT INTO coach_messages (profile_id, role, content, created_at) VALUES (?, ?, ?, ?)",
            (profile_id, role, content, now),
        )
        row = conn.execute("SELECT * FROM coach_messages WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


def list_coach_messages(profile_id: int, db_path: Optional[Path] = None) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM coach_messages WHERE profile_id = ? ORDER BY id ASC",
            (profile_id,),
        ).fetchall()
    return [dict(r) for r in rows]


def _deserialize_profile(row: sqlite3.Row) -> dict[str, Any]:
    item = dict(row)
    item["plan"] = json.loads(item.pop("plan_json"))
    return item
