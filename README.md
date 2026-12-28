 **Status:** the sections below are being updated. 
Current method:
 A collision is catastrophic
 if (m_impactor × v²) ÷ (2 × m_target) ≥ 40 J/g.

 Fragments larger than 10 cm: 
 N = 0.1 × M^0.75 × Lc^-1.71 (NASA Standard Breakup Model relation).

The 20-year projection uses an assumed 6% yearly growth, reduced by the mitigation rate.

Limitations: it undercounts fragments vs real events, altitude does not affect the result yet, and no real orbit data is used.


See `physics.py` and `test_physics.py` for the up-to-date implementation.
