"""
Automated test suite covering all 10 required BayesCare Flask + pgmpy endpoints.
Run with: pytest backend/tests/test_api.py
"""

import math
import os
import sys
import tempfile

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app


@pytest.fixture()
def client():
    with tempfile.TemporaryDirectory() as tmpdir:
        history_path = os.path.join(tmpdir, "predictions.json")
        app = create_app(history_file=history_path)
        app.config["TESTING"] = True
        with app.test_client() as test_client:
            yield test_client


def test_1_backend_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["models_validated"]["health_network"] is True
    assert data["models_validated"]["machine_network"] is True


def test_2_health_prediction_and_probability_sum(client):
    payload = {
        "Age": "Above 60",
        "Smoking": "Yes",
        "Exercise": "Rarely",
        "BloodPressure": "High",
        "Cholesterol": "High",
        "FamilyHistory": "Yes",
        "ChestPain": "Yes",
    }
    res = client.post("/api/health/predict", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["query_variable"] == "HealthRisk"
    assert data["algorithm"] == "Variable Elimination"
    assert math.isclose(
        data["high_risk_probability"] + data["low_risk_probability"], 100.0, abs_tol=1e-2
    )
    assert data["high_risk_probability"] > 70.0


def test_3_machine_prediction_and_probability_sum(client):
    payload = {
        "Temperature": "High",
        "Vibration": "High",
        "Pressure": "High",
        "MachineLoad": "High",
        "MachineAge": "Old",
    }
    res = client.post("/api/machine/predict", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["query_variable"] == "MachineFailure"
    assert math.isclose(
        data["high_risk_probability"] + data["low_risk_probability"], 100.0, abs_tol=1e-2
    )
    assert data["high_risk_probability"] > 75.0
    assert len(data["recommendations"]) >= 1


def test_4_cpt_retrieval_and_normalization(client):
    for endpoint in ("/api/health/cpt", "/api/machine/cpt"):
        res = client.get(endpoint)
        assert res.status_code == 200
        data = res.get_json()
        assert data["validated"] is True
        for table in data["cpts"]:
            assert table["is_valid"] is True
            for row in table["rows"]:
                assert math.isclose(row["row_sum"], 1.0, abs_tol=1e-4)


def test_5_dag_retrieval(client):
    h_res = client.get("/api/health/network")
    assert h_res.status_code == 200
    h_data = h_res.get_json()
    assert h_data["is_valid_dag"] is True
    assert len(h_data["nodes"]) == 8
    assert len(h_data["edges"]) == 8

    m_res = client.get("/api/machine/network")
    assert m_res.status_code == 200
    m_data = m_res.get_json()
    assert m_data["is_valid_dag"] is True
    assert len(m_data["nodes"]) == 6
    assert len(m_data["edges"]) == 8


def test_6_what_if_inference(client):
    original = {
        "Age": "46-60",
        "Smoking": "Yes",
        "Exercise": "Rarely",
        "BloodPressure": "High",
        "Cholesterol": "High",
        "FamilyHistory": "No",
        "ChestPain": "No",
    }
    modified = {
        "Age": "46-60",
        "Smoking": "No",
        "Exercise": "Regular",
        "BloodPressure": "Normal",
        "Cholesterol": "Normal",
        "FamilyHistory": "No",
        "ChestPain": "No",
    }
    res = client.post(
        "/api/health/what-if",
        json={"original_evidence": original, "modified_evidence": modified},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["probability_difference"] < 0
    assert math.isclose(
        data["modified"]["high_risk_probability"] + data["modified"]["low_risk_probability"],
        100.0,
        abs_tol=1e-2,
    )


def test_7_history_storage_and_dashboard_stats(client):
    client.post(
        "/api/health/predict",
        json={
            "Age": "Below 30",
            "Smoking": "No",
            "Exercise": "Regular",
            "BloodPressure": "Normal",
            "Cholesterol": "Normal",
            "FamilyHistory": "No",
            "ChestPain": "No",
        },
    )
    client.post(
        "/api/machine/predict",
        json={
            "Temperature": "Normal",
            "Vibration": "Normal",
            "Pressure": "Normal",
            "MachineLoad": "Low",
            "MachineAge": "New",
        },
    )

    hist_res = client.get("/api/history")
    assert hist_res.status_code == 200
    hist = hist_res.get_json()
    assert hist["count"] == 2

    dash_res = client.get("/api/dashboard/stats")
    assert dash_res.status_code == 200
    stats = dash_res.get_json()
    assert stats["total_predictions"] == 2
    assert stats["health_count"] == 1
    assert stats["machine_count"] == 1


def test_8_invalid_input_handling(client):
    # Missing required field
    res_missing = client.post("/api/health/predict", json={"Age": "30-45"})
    assert res_missing.status_code == 400
    assert "error" in res_missing.get_json()

    # Invalid state value
    res_invalid = client.post(
        "/api/machine/predict",
        json={
            "Temperature": "Melting",
            "Vibration": "Normal",
            "Pressure": "Normal",
            "MachineLoad": "Low",
            "MachineAge": "New",
        },
    )
    assert res_invalid.status_code == 400
    assert "Invalid state" in res_invalid.get_json()["error"]
