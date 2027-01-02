# Orbital Debris Collision Simulator

A web simulator that estimates the debris produced when two objects collide in low Earth orbit.
Stack: Python (Flask), SQLite, JavaScript, Three.js.

## Run
pip install -r requirements.txt
python seed.py
python app.py        # then open http://localhost:5000
python test_physics.py   # run the unit tests

## How it works
The browser sends masses and speed to a Flask API (/api/simulate). physics.py does the
calculation, the run is saved to SQLite, and the result is shown with a 3D view.

## Method (simplified, based on the NASA Standard Breakup Model)
- Catastrophic if (m_impactor x v^2) / (2 x m_target) >= 40 J/g
- Fragments larger than 10 cm: N = 0.1 x M^0.75 x Lc^-1.71
  (M = total mass if catastrophic, Lc = 0.1 m)
- 20-year projection: N x (1 + 0.06 x (1 - mitigation))^20 (the 6% growth is my assumption)

## Model vs reality
| Event | Model (fragments > 10 cm) | Reported |
|---|---|---|
| Iridium 33 / Cosmos 2251 (2009) | about 1,211 | about 2,000+ |
| Fengyun-1C (2007) | about 1,142 | over 3,000 |

It classes both as catastrophic, but undercounts fragments.

## Limitations
- Fragment counts are lower than reported for real events
- Altitude does not affect the result yet
- No real orbit data; the 3D debris is illustrative
- It cannot predict whether a Kessler cascade would occur