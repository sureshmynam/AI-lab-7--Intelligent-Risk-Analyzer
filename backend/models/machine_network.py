"""
Industry 4.0 Machine Failure Bayesian Network built with pgmpy.

DISCLAIMER: Conditional Probability Distributions (CPDs) are illustrative
reliability engineering assumptions designed for predictive maintenance modeling
and educational demonstration.
"""

from itertools import product
import math
import numpy as np

try:
    from pgmpy.models import DiscreteBayesianNetwork as BayesianNetwork
except ImportError:
    from pgmpy.models import BayesianNetwork

from pgmpy.factors.discrete import TabularCPD

MACHINE_EDGES = [
    ("MachineAge", "Vibration"),
    ("MachineLoad", "Temperature"),
    ("MachineLoad", "Pressure"),
    ("Temperature", "MachineFailure"),
    ("Vibration", "MachineFailure"),
    ("Pressure", "MachineFailure"),
    ("MachineLoad", "MachineFailure"),
    ("MachineAge", "MachineFailure"),
]

MACHINE_STATES = {
    "Temperature": ["Normal", "Elevated", "High"],
    "Vibration": ["Normal", "Moderate", "High"],
    "Pressure": ["Normal", "Low", "High"],
    "MachineLoad": ["Low", "Medium", "High"],
    "MachineAge": ["New", "Moderate", "Old"],
    "MachineFailure": ["Low", "High"],
}

MACHINE_NODE_META = {
    "MachineAge": {
        "type": "evidence",
        "role": "Root Asset Node",
        "description": "Operational lifecycle age of the equipment; directly affects Vibration wear.",
    },
    "MachineLoad": {
        "type": "evidence",
        "role": "Root Operational Node",
        "description": "Mechanical torque/capacity utilization; drives Temperature and Pressure.",
    },
    "Temperature": {
        "type": "intermediate",
        "role": "Intermediate Sensor Node",
        "description": "Thermal operating zone conditioned on MachineLoad.",
    },
    "Vibration": {
        "type": "intermediate",
        "role": "Intermediate Sensor Node",
        "description": "Bearing/spindle RMS vibration severity conditioned on MachineAge.",
    },
    "Pressure": {
        "type": "intermediate",
        "role": "Intermediate Sensor Node",
        "description": "Hydraulic/pneumatic line pressure state conditioned on MachineLoad.",
    },
    "MachineFailure": {
        "type": "target",
        "role": "Target Failure Variable",
        "description": "Posterior probability of imminent equipment failure inferred via Variable Elimination.",
    },
}


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-x))


def _compute_machine_failure_high_prob(
    temp: str,
    vib: str,
    pressure: str,
    load: str,
    age: str,
) -> float:
    """
    Deterministic logistic parameterization generating illustrative reliability
    probabilities P(MachineFailure='High' | parents).
    """
    logit = -2.60

    temp_w = {"Normal": -0.45, "Elevated": 0.55, "High": 1.55}
    vib_w = {"Normal": -0.50, "Moderate": 0.65, "High": 1.65}
    press_w = {"Normal": -0.35, "Low": 0.85, "High": 1.15}
    load_w = {"Low": -0.40, "Medium": 0.25, "High": 0.95}
    age_w = {"New": -0.45, "Moderate": 0.30, "Old": 1.05}

    logit += temp_w[temp] + vib_w[vib] + press_w[pressure] + load_w[load] + age_w[age]

    if temp == "High" and vib == "High":
        logit += 0.50
    if load == "High" and age == "Old":
        logit += 0.35

    p_high = round(min(max(_sigmoid(logit), 0.01), 0.99), 4)
    return p_high


def build_machine_network() -> BayesianNetwork:
    """Construct and validate the Industry 4.0 Machine Failure Bayesian Network."""
    model = BayesianNetwork(MACHINE_EDGES)

    cpd_age = TabularCPD(
        variable="MachineAge",
        variable_card=3,
        values=[[0.30], [0.45], [0.25]],
        state_names={"MachineAge": MACHINE_STATES["MachineAge"]},
    )

    cpd_load = TabularCPD(
        variable="MachineLoad",
        variable_card=3,
        values=[[0.25], [0.50], [0.25]],
        state_names={"MachineLoad": MACHINE_STATES["MachineLoad"]},
    )

    # Vibration | MachineAge (columns: New, Moderate, Old)
    cpd_vib = TabularCPD(
        variable="Vibration",
        variable_card=3,
        values=[
            [0.75, 0.50, 0.22],  # Normal
            [0.20, 0.35, 0.38],  # Moderate
            [0.05, 0.15, 0.40],  # High
        ],
        evidence=["MachineAge"],
        evidence_card=[3],
        state_names={
            "Vibration": MACHINE_STATES["Vibration"],
            "MachineAge": MACHINE_STATES["MachineAge"],
        },
    )

    # Temperature | MachineLoad (columns: Low, Medium, High)
    cpd_temp = TabularCPD(
        variable="Temperature",
        variable_card=3,
        values=[
            [0.78, 0.52, 0.20],  # Normal
            [0.18, 0.35, 0.42],  # Elevated
            [0.04, 0.13, 0.38],  # High
        ],
        evidence=["MachineLoad"],
        evidence_card=[3],
        state_names={
            "Temperature": MACHINE_STATES["Temperature"],
            "MachineLoad": MACHINE_STATES["MachineLoad"],
        },
    )

    # Pressure | MachineLoad (columns: Low, Medium, High)
    cpd_press = TabularCPD(
        variable="Pressure",
        variable_card=3,
        values=[
            [0.76, 0.58, 0.28],  # Normal
            [0.16, 0.20, 0.24],  # Low
            [0.08, 0.22, 0.48],  # High
        ],
        evidence=["MachineLoad"],
        evidence_card=[3],
        state_names={
            "Pressure": MACHINE_STATES["Pressure"],
            "MachineLoad": MACHINE_STATES["MachineLoad"],
        },
    )

    mf_parents = [
        "Temperature",
        "Vibration",
        "Pressure",
        "MachineLoad",
        "MachineAge",
    ]
    low_probs = []
    high_probs = []

    for combo in product(*(MACHINE_STATES[p] for p in mf_parents)):
        p_high = _compute_machine_failure_high_prob(*combo)
        p_low = round(1.0 - p_high, 4)
        low_probs.append(p_low)
        high_probs.append(p_high)

    cpd_failure = TabularCPD(
        variable="MachineFailure",
        variable_card=2,
        values=[low_probs, high_probs],
        evidence=mf_parents,
        evidence_card=[len(MACHINE_STATES[p]) for p in mf_parents],
        state_names={
            "MachineFailure": MACHINE_STATES["MachineFailure"],
            **{p: MACHINE_STATES[p] for p in mf_parents},
        },
    )

    model.add_cpds(
        cpd_age,
        cpd_load,
        cpd_vib,
        cpd_temp,
        cpd_press,
        cpd_failure,
    )

    assert model.check_model(), "Machine Failure Bayesian Network failed validation."
    for cpd in model.get_cpds():
        col_sums = np.sum(cpd.get_values(), axis=0)
        assert np.allclose(col_sums, 1.0, atol=1e-6), f"CPD {cpd.variable} does not sum to 1"

    return model
