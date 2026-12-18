"""
physics.py - collision and debris-growth calculations.

Fragment count uses the fragment-number relation of the NASA Standard
Breakup Model (Johnson et al., 2001): N(>Lc) = 0.1 * M^0.75 * Lc^-1.71
It does NOT model fragment velocities or real orbits.
"""

# 40 J/g = 40,000 J/kg
CATASTROPHIC_THRESHOLD_J_PER_KG = 40_000

# Smallest fragment counted, in metres (0.1 m = 10 cm)
MIN_FRAGMENT_SIZE_M = 0.1

# ASSUMPTION (not from NASA): yearly debris growth with no cleanup
ANNUAL_GROWTH_RATE = 0.06


def simulate_collision(mass1_kg, mass2_kg, relative_velocity_km_s,
                       min_fragment_size_m=MIN_FRAGMENT_SIZE_M):
    """Returns the outcome of a collision between two orbiting objects."""
    impactor_kg = min(mass1_kg, mass2_kg)   # lighter object
    target_kg = max(mass1_kg, mass2_kg)     # heavier object

    velocity_m_s = relative_velocity_km_s * 1000

    impactor_energy_j = 0.5 * impactor_kg * velocity_m_s ** 2
    energy_per_kg = impactor_energy_j / target_kg
    is_catastrophic = energy_per_kg >= CATASTROPHIC_THRESHOLD_J_PER_KG

    if is_catastrophic:
        breakup_mass = impactor_kg + target_kg
    else:
        breakup_mass = impactor_kg * relative_velocity_km_s ** 2

    fragment_count = round(
        0.1 * breakup_mass ** 0.75 * min_fragment_size_m ** -1.71
    )

    return {
        "impactorEnergyJ": impactor_energy_j,
        "energyPerGram": energy_per_kg / 1000,
        "isCatastrophic": is_catastrophic,
        "breakupMassKg": breakup_mass,
        "fragmentCount": fragment_count,
    }


def project_cascade(starting_fragments, years=20, mitigation_rate=0.0):
    """Projects debris growth. mitigation_rate (0-1) is the fraction of the
    yearly growth offset by debris removal. It slows future growth only; it
    does not remove fragments that already exist."""
    net_rate = ANNUAL_GROWTH_RATE * (1 - mitigation_rate)

    projection = []
    count = starting_fragments
    for year in range(years + 1):
        projection.append({"year": year, "fragmentCount": round(count)})
        count = count * (1 + net_rate)

    return projection