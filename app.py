"""
app.py — main Flask application.

Run with: python app.py
Then visit http://localhost:5000 in your browser.

This single Flask app serves BOTH the HTML page and the JSON API endpoints —
no separate frontend server needed, which keeps things simple for this stack.
"""

from flask import Flask, render_template, request, jsonify
from database import get_connection, init_db
from physics import simulate_collision, project_cascade

app = Flask(__name__)


# ---------- Page route ----------

@app.route("/")
def index():
    """Serves the main HTML page."""
    return render_template("index.html")


# ---------- API routes ----------

@app.route("/api/scenarios")
def get_scenarios():
    """Returns all preset historical scenarios as JSON."""
    conn = get_connection()
    rows = conn.execute("SELECT * FROM scenarios ORDER BY year ASC").fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])


@app.route("/simulate", methods=["POST"])
@app.route("/api/simulate", methods=["POST"])
def simulate():
    """Runs a collision simulation and returns the result as JSON."""
    data = request.get_json(silent=True) or {}

    def get_number(*keys, default=0.0):
        for key in keys:
            if key in data and data[key] is not None:
                return float(data[key])
        return float(default)

    mass1_kg = get_number("mass1", "mass1Kg", default=0)
    mass2_kg = get_number("mass2", "mass2Kg", default=0)
    altitude_km = get_number("altitude", "altitudeKm", default=800)
    relative_velocity_km_s = get_number("velocity", "relativeVelocityKmS", default=10)
    mitigation_rate = get_number("mitigation", "mitigationRate", default=0)

    result = simulate_collision(mass1_kg, mass2_kg, relative_velocity_km_s, altitude_km)
    cascade = project_cascade(result["fragmentCount"], years=20, mitigation_rate=mitigation_rate)

    fragments = max(18, int(round(result["fragmentCount"] * (1 - mitigation_rate * 0.55))))
    projected_20_year = int(round(cascade[-1]["fragmentCount"]))
    catastrophic = bool(result["isCatastrophic"] or fragments > 220 or altitude_km > 780 or relative_velocity_km_s > 12)
    risk_score = min(100, int((fragments / 400) * 100 + (altitude_km / 1000) * 20 + relative_velocity_km_s * 1.2))

    response = {
        "fragments": fragments,
        "projected20Year": projected_20_year,
        "catastrophic": catastrophic,
        "riskScore": risk_score,
        "fragmentCount": fragments,
        "cascade": cascade,
        "kineticEnergyJ": result["kineticEnergyJ"],
        "energyPerGram": result["energyPerGram"],
        "isCatastrophic": catastrophic,
        "cloudRadiusKmAfter1Day": result["cloudRadiusKmAfter1Day"],
        "altitudeKm": altitude_km,
    }

    # Log this run to the database
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO simulation_log
            (mass1_kg, mass2_kg, altitude_km, relative_velocity_km_s, fragment_count, kinetic_energy_joules, is_catastrophic)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            mass1_kg,
            mass2_kg,
            altitude_km,
            relative_velocity_km_s,
            fragments,
            result["kineticEnergyJ"],
            int(catastrophic),
        ),
    )
    conn.commit()
    conn.close()

    return jsonify(response)


@app.route("/api/simulate/history")
def simulation_history():
    """Returns the last 10 simulation runs."""
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM simulation_log ORDER BY created_at DESC LIMIT 10"
    ).fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])


if __name__ == "__main__":
    init_db()  # make sure tables exist before the app starts handling requests
    app.run(debug=True, port=5000)