"""
physics.py — simplified, illustrative orbital-collision physics.

This is NOT the real NASA Standard Breakup Model (that requires classified
test data and much more detail). It's a physically-reasonable approximation
that scales sensibly with mass/velocity — good for teaching and visualization,
not for mission planning.
"""


def simulate_collision(mass1_kg, mass2_kg, relative_velocity_km_s, altitude_km):
    """Calculates the outcome of a collision between two orbiting objects."""
    velocity_ms = relative_velocity_km_s * 1000

    # Reduced mass — the standard way to represent a two-body collision's effective mass
    reduced_mass = (mass1_kg * mass2_kg) / (mass1_kg + mass2_kg)

    # Kinetic energy of the collision (Joules)
    kinetic_energy_j = 0.5 * reduced_mass * velocity_ms ** 2

    # Catastrophic collision threshold: if energy-per-gram of the TARGET exceeds
    # ~40 J/g, the collision is "catastrophic" (shatters completely) rather than
    # leaving a crater. This threshold is a real concept from breakup modeling.
    target_mass_g = mass2_kg * 1000
    energy_per_gram = kinetic_energy_j / target_mass_g
    is_catastrophic = energy_per_gram > 40

    # Fragment count estimate — simplified power-law scaling with total mass/velocity.
    # Real breakup models predict thousands for catastrophic LEO collisions; this
    # scales toward that order of magnitude without claiming exact accuracy.
    total_mass_kg = mass1_kg + mass2_kg
    scale_factor = 0.6 if is_catastrophic else 0.08
    fragment_count = round(
        scale_factor * (total_mass_kg ** 0.75) * (relative_velocity_km_s ** 1.2)
    )

    # Debris cloud expansion after 1 day (simplified ballistic spread estimate)
    cloud_radius_km_after_1_day = round(0.15 * relative_velocity_km_s * 24, 1)

    return {
        "kineticEnergyJ": kinetic_energy_j,
        "energyPerGram": energy_per_gram,
        "isCatastrophic": is_catastrophic,
        "fragmentCount": fragment_count,
        "cloudRadiusKmAfter1Day": cloud_radius_km_after_1_day,
        "altitudeKm": altitude_km,
    }


def project_cascade(starting_fragments, years=20, mitigation_rate=0.0):
    """Rough Kessler cascade projection: given a starting fragment count in a
    shell, project debris growth over N years. mitigation_rate (0-1) represents
    the fraction of growth offset by active debris removal / deorbit compliance."""
    annual_growth_rate = 0.06  # ~6%/yr uncontrolled growth, illustrative
    net_rate = annual_growth_rate * (1 - mitigation_rate)

    projection = []
    count = starting_fragments
    for year in range(years + 1):
        projection.append({"year": year, "fragmentCount": round(count)})
        count = count * (1 + net_rate)

    return projection