from physics import simulate_collision, project_cascade


def test_catastrophic_case():
    r = simulate_collision(500, 500, 8)
    assert r["isCatastrophic"] is True
    assert r["breakupMassKg"] == 1000
    assert r["fragmentCount"] == 912


def test_non_catastrophic_case():
    r = simulate_collision(5, 1000, 3)
    assert r["isCatastrophic"] is False
    assert r["breakupMassKg"] == 45
    assert r["fragmentCount"] == 89


def test_same_result_if_objects_swapped():
    assert simulate_collision(5, 1000, 6) == simulate_collision(1000, 5, 6)


def test_threshold_at_6_km_s_is_catastrophic():
    assert simulate_collision(5, 1000, 6)["isCatastrophic"] is True


def test_projection_with_mitigation():
    start = simulate_collision(500, 500, 8)["fragmentCount"]
    assert project_cascade(start, 20, 0.5)[-1]["fragmentCount"] == 1647


def test_threshold_multiple():
    assert round(simulate_collision(500, 500, 8)["thresholdMultiple"]) == 800


def test_full_mitigation_keeps_count_flat():
    assert project_cascade(912, 20, 1.0)[-1]["fragmentCount"] == 912


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("passed:", name)