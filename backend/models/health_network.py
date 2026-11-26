"""
Educational Health Risk Bayesian Network built with pgmpy.

DISCLAIMER: All Conditional Probability Distributions (CPDs) in this module
are illustrative educational assumptions constructed to demonstrate Bayesian
Networks, DAG topology, Markov blankets, and Variable Elimination inference.
They are NOT clinically validated medical probabilities.
"""

from itertools import product
import math
import numpy as np

try:
    from pgmpy.models import DiscreteBayesianNetwork as BayesianNetwork
except ImportError:
    from pgmpy.models import BayesianNetwork

from pgmpy.factors.discrete import TabularCPD

HEALTH_EDGES = [
    ("Smoking", "BloodPressure"),
    ("Smoking", "Cholesterol"),
    ("Age", "HealthRisk"),
    ("BloodPressure", "HealthRisk"),
    ("Cholesterol", "HealthRisk"),
    ("Exercise", "HealthRisk"),
    ("FamilyHistory", "HealthRisk"),
    ("ChestPain", "HealthRisk"),
]

HEALTH_STATES = {
    "Age": ["Below 30", "30-45", "46-60", "Above 60"],
    "Smoking": ["No", "Yes"],
    "Exercise": ["Regular", "Moderate", "Rarely"],
    "BloodPressure": ["Normal", "Elevated", "High"],
    "Cholesterol": ["Normal", "High"],
    "FamilyHistory": ["No", "Yes"],
    "ChestPain": ["No", "Yes"],
    "HealthRisk": ["Low", "High"],
}

HEALTH_NODE_META = {
    "Age": {
        "type": "evidence",
        "role": "Root Evidence Node",
        "description": "Patient age bracket influencing baseline cardiovascular vulnerability.",
    },
    "Smoking": {
        "type": "evidence",
        "role": "Upstream Evidence Node",
        "description": "Tobacco smoking status; directly influences BloodPressure and Cholesterol.",
    },
    "Exercise": {
        "type": "evidence",
        "role": "Root Evidence Node",
        "description": "Weekly physical activity level acting as a protective or risk factor.",
    },
    "BloodPressure": {
        "type": "intermediate",
        "role": "Intermediate Evidential Node",
        "description": "Systolic/diastolic arterial pressure category conditioned on Smoking.",
    },
    "Cholesterol": {
        "type": "intermediate",
        "role": "Intermediate Evidential Node",
        "description": "Serum lipid profile category conditioned on Smoking.",
    },
    "FamilyHistory": {
        "type": "evidence",
        "role": "Root Evidence Node",
        "description": "Presence of hereditary cardiovascular risk in immediate family.",
    },
    "ChestPain": {
        "type": "evidence",
        "role": "Root Evidence Node",
        "description": "Reported angina or symptomatic chest discomfort.",
    },
    "HealthRisk": {
        "type": "target",
        "role": "Target Query Variable",
        "description": "Posterior cardiovascular health risk classification inferred via Variable Elimination.",
    },
}


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-x))


def _compute_health_risk_high_prob(
    age: str,
    bp: str,
    chol: str,
    exercise: str,
    family_history: str,
    chest_pain: str,
) -> float:
    """
    Deterministic logistic parameterization generating illustrative educational
    conditional probabilities P(HealthRisk='High' | parents).
    """
    logit = -2.45

    age_weights = {
        "Below 30": -0.75,
        "30-45": 0.0,
        "46-60": 0.70,
        "Above 60": 1.35,
    }
    bp_weights = {
        "Normal": -0.45,
        "Elevated": 0.55,
        "High": 1.45,
    }
    chol_weights = {
        "Normal": -0.35,
        "High": 0.95,
    }
    exercise_weights = {
        "Regular": -0.65,
        "Moderate": 0.0,
        "Rarely": 0.75,
    }
    fh_weights = {
        "No": -0.25,
        "Yes": 0.85,
    }
    cp_weights = {
        "No": -0.30,
        "Yes": 1.65,
    }

    logit += (
        age_weights[age]
        + bp_weights[bp]
        + chol_weights[chol]
        + exercise_weights[exercise]
        + fh_weights[family_history]
        + cp_weights[chest_pain]
    )

    # Non-linear clinical interaction terms (educational modeling)
    if bp == "High" and chol == "High":
        logit += 0.35
    if chest_pain == "Yes" and age in ("46-60", "Above 60"):
        logit += 0.30

    p_high = round(min(max(_sigmoid(logit), 0.01), 0.99), 4)
    return p_high


def build_health_network() -> BayesianNetwork:
    """Construct and validate the Educational Health Risk Bayesian Network."""
    model = BayesianNetwork(HEALTH_EDGES)

    cpd_age = TabularCPD(
        variable="Age",
        variable_card=4,
        values=[[0.25], [0.30], [0.25], [0.20]],
        state_names={"Age": HEALTH_STATES["Age"]},
    )

    cpd_smoking = TabularCPD(
        variable="Smoking",
        variable_card=2,
        values=[[0.75], [0.25]],
        state_names={"Smoking": HEALTH_STATES["Smoking"]},
    )

    cpd_exercise = TabularCPD(
        variable="Exercise",
        variable_card=3,
        values=[[0.35], [0.40], [0.25]],
        state_names={"Exercise": HEALTH_STATES["Exercise"]},
    )

    cpd_family_history = TabularCPD(
        variable="FamilyHistory",
        variable_card=2,
        values=[[0.70], [0.30]],
        state_names={"FamilyHistory": HEALTH_STATES["FamilyHistory"]},
    )

    cpd_chest_pain = TabularCPD(
        variable="ChestPain",
        variable_card=2,
        values=[[0.85], [0.15]],
        state_names={"ChestPain": HEALTH_STATES["ChestPain"]},
    )

    # BloodPressure | Smoking (columns: Smoking=No, Smoking=Yes)
    cpd_bp = TabularCPD(
        variable="BloodPressure",
        variable_card=3,
        values=[
            [0.65, 0.25],  # Normal
            [0.25, 0.35],  # Elevated
            [0.10, 0.40],  # High
        ],
        evidence=["Smoking"],
        evidence_card=[2],
        state_names={
            "BloodPressure": HEALTH_STATES["BloodPressure"],
            "Smoking": HEALTH_STATES["Smoking"],
        },
    )

    # Cholesterol | Smoking (columns: Smoking=No, Smoking=Yes)
    cpd_chol = TabularCPD(
        variable="Cholesterol",
        variable_card=2,
        values=[
            [0.72, 0.38],  # Normal
            [0.28, 0.62],  # High
        ],
        evidence=["Smoking"],
        evidence_card=[2],
        state_names={
            "Cholesterol": HEALTH_STATES["Cholesterol"],
            "Smoking": HEALTH_STATES["Smoking"],
        },
    )

    hr_parents = [
        "Age",
        "BloodPressure",
        "Cholesterol",
        "Exercise",
        "FamilyHistory",
        "ChestPain",
    ]
    low_probs = []
    high_probs = []

    for combo in product(*(HEALTH_STATES[p] for p in hr_parents)):
        p_high = _compute_health_risk_high_prob(*combo)
        p_low = round(1.0 - p_high, 4)
        low_probs.append(p_low)
        high_probs.append(p_high)

    cpd_health_risk = TabularCPD(
        variable="HealthRisk",
        variable_card=2,
        values=[low_probs, high_probs],
        evidence=hr_parents,
        evidence_card=[len(HEALTH_STATES[p]) for p in hr_parents],
        state_names={
            "HealthRisk": HEALTH_STATES["HealthRisk"],
            **{p: HEALTH_STATES[p] for p in hr_parents},
        },
    )

    model.add_cpds(
        cpd_age,
        cpd_smoking,
        cpd_exercise,
        cpd_family_history,
        cpd_chest_pain,
        cpd_bp,
        cpd_chol,
        cpd_health_risk,
    )

    # Validate DAG structure and all CPD column sums == 1
    assert model.check_model(), "Health Bayesian Network failed validation."
    for cpd in model.get_cpds():
        col_sums = np.sum(cpd.get_values(), axis=0)
        assert np.allclose(col_sums, 1.0, atol=1e-6), f"CPD {cpd.variable} does not sum to 1"

    return model
