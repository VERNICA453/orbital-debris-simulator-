# Orbital Debris Collision Simulator

A web simulator that estimates the debris produced when two objects collide in low Earth orbit.
Stack: Python (Flask), SQLite, JavaScript, Three.js.

## Run
```
pip install -r requirements.txt
python seed.py
python app.py
```
Then open http://localhost:5000 (press Ctrl+C in the terminal to stop the server).

To run the unit tests:
```
python test_physics.py
```

## How it works
The browser sends masses and speed to a Flask API (/api/simulate). physics.py does the
calculation, the run is saved to SQLite, and the result is shown with a 3D view.

## Method (simplified, based on the NASA Standard Breakup Model)
The lighter object is the impactor and the heavier one is the target.
- Catastrophic if (m_impactor × v²) / (2 × m_target) ≥ 40,000 J/kg (= 40 J/g), with v in m/s
- Mass that breaks up, M: the total mass if catastrophic, otherwise m_impactor × v² (v in km/s)
- Fragments larger than 10 cm: N = 0.1 × M^0.75 × Lc^-1.71, with Lc = 0.1 m
- 20-year projection: N × (1 + 0.06 × (1 - mitigation))^20 (the 6% growth is my assumption)

## Model vs reality
| Event | Model (fragments > 10 cm) | Reported |
|---|---|---|
| Iridium 33 / Cosmos 2251 (2009) | about 1,211 | about 2,000+ |
| Fengyun-1C (2007) | about 1,142 | over 3,000 |

The model classes both as catastrophic but undercounts fragments. Event masses and
speeds are approximate reported values.

## Limitations
- Fragment counts are lower than reported for real events
- Altitude does not affect the result yet
- No real orbit data; the 3D debris is illustrative
- It cannot predict whether a Kessler cascade would occur
