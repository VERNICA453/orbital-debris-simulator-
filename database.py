"""
database.py — sets up the SQLite database connection and tables.

SQLite stores everything in a single file (kessler.db) in this folder.
No separate database server needed — Python's built-in sqlite3 module
talks to that file directly.
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "kessler.db")


def get_connection():
    """Opens a connection to the database file. Call this whenever you need
    to run a query, then close it when you're done (see app.py for usage)."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # lets us access columns by name, e.g. row["mass1_kg"]
    return conn


def init_db():
    """Creates the tables if they don't already exist. Safe to run every time
    the app starts — CREATE TABLE IF NOT EXISTS won't wipe existing data."""
    conn = get_connection()
    cursor = conn.cursor()

    # Preset historical collision scenarios shown in the dropdown
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS scenarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            year INTEGER,
            description TEXT,
            mass1_kg REAL NOT NULL,
            mass2_kg REAL NOT NULL,
            altitude_km REAL NOT NULL,
            relative_velocity_km_s REAL NOT NULL
        )
    """)

    # Log of every simulation a user runs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS simulation_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mass1_kg REAL,
            mass2_kg REAL,
            altitude_km REAL,
            relative_velocity_km_s REAL,
            fragment_count INTEGER,
            kinetic_energy_joules REAL,
            is_catastrophic INTEGER,
            created_at TEXT DEFAULT (datetime('now'))
        )
    """)

    conn.commit()
    conn.close()