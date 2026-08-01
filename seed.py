"""
seed.py — populates the scenarios table with real historical debris-generating events.

Run this once with: python seed.py

Numbers are widely reported approximations (mass, altitude, closing velocity) —
good enough for an illustrative simulator, not mission-planning grade.
"""

from database import get_connection, init_db

SCENARIOS = [
    {
        "name": "2007 Chinese ASAT Test (Fengyun-1C)",
        "year": 2007,
        "description": (
            "China destroyed its own defunct weather satellite with a ground-launched "
            "kinetic kill vehicle, creating the largest single debris event in history "
            "at the time — over 3,000 trackable fragments."
        ),
        "mass1_kg": 750,
        "mass2_kg": 600,
        "altitude_km": 865,
        "relative_velocity_km_s": 8.0,
    },
    {
        "name": "2009 Iridium 33 / Kosmos 2251 Collision",
        "year": 2009,
        "description": (
            "The first accidental hypervelocity collision between two intact satellites "
            "— an active Iridium comms satellite and a defunct Russian military satellite "
            "— generating roughly 2,000+ trackable fragments."
        ),
        "mass1_kg": 560,
        "mass2_kg": 900,
        "altitude_km": 789,
        "relative_velocity_km_s": 11.7,
    },
    {
        "name": "Hypothetical Mega-Constellation Collision",
        "year": 2026,
        "description": (
            "An illustrative scenario: two large broadband-constellation satellites "
            "colliding in a crowded low-Earth-orbit shell, representative of growing "
            "collision risk as satellite counts increase."
        ),
        "mass1_kg": 260,
        "mass2_kg": 260,
        "altitude_km": 550,
        "relative_velocity_km_s": 10.5,
    },
]


def seed():
    init_db()
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("DELETE FROM scenarios")  # clear old rows so re-running doesn't duplicate
    for s in SCENARIOS:
        cursor.execute(
            """
            INSERT INTO scenarios (name, year, description, mass1_kg, mass2_kg, altitude_km, relative_velocity_km_s)
            VALUES (:name, :year, :description, :mass1_kg, :mass2_kg, :altitude_km, :relative_velocity_km_s)
            """,
            s,
        )

    conn.commit()
    conn.close()
    print(f"Seeded {len(SCENARIOS)} scenarios.")


if __name__ == "__main__":
    seed()