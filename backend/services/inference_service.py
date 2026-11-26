"""
Bayesian Inference Service powered by pgmpy VariableElimination.
"""

from itertools import product
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
from pgmpy.inference import VariableElimination

from models.health_network import (
    HEALTH_EDGES,
    HEALTH_NODE_META,
    HEALTH_STATES,
    build_health_network,
)
from models.machine_network import (
    MACHINE_EDGES,
    MACHINE_NODE_META,
    MACHINE_STATES,
    build_machine_network,
)


HEALTH_INPUT_VARS = [
    "Age",
    "Smoking",
    "Exercise",
    "BloodPressure",
    "Cholesterol",
    "FamilyHistory",
    "ChestPain",
]

MACHINE_INPUT_VARS = [
    "Temperature",
    "Vibration",
    "Pressure",
    "MachineLoad",
    "MachineAge",
]


def _classify_risk(high_pct: float) -> str:
    if high_pct >= 65.0:
        return "High Risk"
    if high_pct >= 35.0:
        return "Moderate Risk"
    return "Low Risk"


def _classify_machine_risk(high_pct: float) -> str:
    if high_pct >= 65.0:
        return "Critical Failure Risk"
    if high_pct >= 35.0:
        return "Elevated Warning"
    return "Nominal Operation"


class InferenceService:
    def __init__(self) -> None:
        self.health_model = build_health_network()
        self.health_infer = VariableElimination(self.health_model)

        self.machine_model = build_machine_network()
        self.machine_infer = VariableElimination(self.machine_model)

    def _validate_evidence(
        self,
        evidence: Any,
        allowed_vars: List[str],
        state_map: Dict[str, List[str]],
        require_all: bool = True,
    ) -> Dict[str, str]:
        if not isinstance(evidence, dict):
            raise ValueError("Evidence payload must be a JSON object.")

        cleaned: Dict[str, str] = {}
        unknown_keys = [k for k in evidence.keys() if k not in allowed_vars]
        if unknown_keys:
            raise ValueError(f"Unknown evidence variables: {', '.join(unknown_keys)}")

        if require_all:
            missing = [v for v in allowed_vars if v not in evidence or evidence[v] in (None, "")]
            if missing:
                raise ValueError(f"Missing required evidence variables: {', '.join(missing)}")

        for key, val in evidence.items():
            if val in (None, ""):
                continue
            if not isinstance(val, str) or val not in state_map[key]:
                raise ValueError(
                    f"Invalid state '{val}' for variable '{key}'. Expected one of: {state_map[key]}"
                )
            cleaned[key] = val

        if not cleaned:
            raise ValueError("At least one valid evidence variable must be provided.")

        return cleaned

    def _query_posterior(
        self,
        infer_engine: VariableElimination,
        target: str,
        evidence: Dict[str, str],
    ) -> Tuple[float, float]:
        result = infer_engine.query(variables=[target], evidence=evidence, show_progress=False)
        states = list(result.state_names[target])
        values = [float(v) for v in result.values]

        total = sum(values)
        if not np.isclose(total, 1.0, atol=1e-4):
            raise RuntimeError(f"Posterior distribution for {target} sums to {total}, expected 1.0")

        low_idx = states.index("Low")
        high_idx = states.index("High")

        low_prob = values[low_idx] / total
        high_prob = values[high_idx] / total

        high_pct = round(high_prob * 100.0, 2)
        low_pct = round(100.0 - high_pct, 2)
        return low_pct, high_pct

    def _compute_health_factors(
        self, evidence: Dict[str, str], current_high_pct: float
    ) -> List[Dict[str, Any]]:
        baseline_states = {
            "Age": "30-45",
            "Smoking": "No",
            "Exercise": "Moderate",
            "BloodPressure": "Normal",
            "Cholesterol": "Normal",
            "FamilyHistory": "No",
            "ChestPain": "No",
        }
        factors = []
        for var, val in evidence.items():
            # Evaluate counterfactual impact when resetting variable to baseline
            alt_evidence = dict(evidence)
            alt_evidence[var] = baseline_states[var]
            _, alt_high = self._query_posterior(self.health_infer, "HealthRisk", alt_evidence)
            delta = round(current_high_pct - alt_high, 2)

            if var == "Smoking" and "BloodPressure" in evidence and "Cholesterol" in evidence:
                # Explain Markov blanket property when intermediate nodes are observed
                impact = "Neutral (D-Separated)"
                note = "Smoking influences BP & Cholesterol; when both are directly observed, HealthRisk is conditionally independent of Smoking."
            elif delta >= 8.0:
                impact = "High Risk Driver"
                note = f"{var}={val} increases posterior High Risk by +{delta}% compared to {baseline_states[var]}."
            elif delta > 0.5:
                impact = "Moderate Risk Driver"
                note = f"{var}={val} increases posterior High Risk by +{delta}% compared to {baseline_states[var]}."
            elif delta <= -2.0:
                impact = "Protective Factor"
                note = f"{var}={val} reduces posterior High Risk by {abs(delta)}% compared to {baseline_states[var]}."
            else:
                impact = "Baseline"
                note = f"{var}={val} is near baseline reference risk."

            factors.append(
                {
                    "variable": var,
                    "state": val,
                    "impact": impact,
                    "delta_pct": delta,
                    "description": note,
                }
            )

        factors.sort(key=lambda item: abs(item["delta_pct"]), reverse=True)
        return factors

    def _compute_machine_factors(
        self, evidence: Dict[str, str], current_high_pct: float
    ) -> List[Dict[str, Any]]:
        baseline_states = {
            "Temperature": "Normal",
            "Vibration": "Normal",
            "Pressure": "Normal",
            "MachineLoad": "Low",
            "MachineAge": "New",
        }
        factors = []
        for var, val in evidence.items():
            alt_evidence = dict(evidence)
            alt_evidence[var] = baseline_states[var]
            _, alt_high = self._query_posterior(self.machine_infer, "MachineFailure", alt_evidence)
            delta = round(current_high_pct - alt_high, 2)

            if delta >= 10.0:
                impact = "Critical Stress Factor"
                note = f"{var}={val} elevates failure risk by +{delta}% relative to {baseline_states[var]}."
            elif delta > 0.5:
                impact = "Elevated Stress"
                note = f"{var}={val} adds +{delta}% failure likelihood relative to {baseline_states[var]}."
            else:
                impact = "Nominal"
                note = f"{var}={val} operates within nominal reliability margins."

            factors.append(
                {
                    "variable": var,
                    "state": val,
                    "impact": impact,
                    "delta_pct": delta,
                    "description": note,
                }
            )

        factors.sort(key=lambda item: abs(item["delta_pct"]), reverse=True)
        return factors

    def _machine_recommendations(
        self, evidence: Dict[str, str], high_pct: float
    ) -> List[str]:
        recs: List[str] = []
        if evidence.get("Vibration") in ("Moderate", "High"):
            recs.append(
                "Perform laser shaft alignment and inspect spindle/motor bearings for wear."
            )
        if evidence.get("Temperature") in ("Elevated", "High"):
            recs.append(
                "Inspect coolant circulation, heat exchanger fins, and thermal lubrication viscosity."
            )
        if evidence.get("Pressure") in ("Low", "High"):
            recs.append(
                "Check hydraulic relief valves, seals, and line pressure transducers for drift."
            )
        if evidence.get("MachineLoad") == "High":
            recs.append(
                "Throttle duty cycle or redistribute batch load to prevent sustained torque overload."
            )
        if evidence.get("MachineAge") == "Old" and high_pct >= 35.0:
            recs.append(
                "Schedule preventive overhaul window and shorten vibration/thermal telemetry polling interval."
            )
        if not recs:
            recs.append(
                "Continue routine predictive maintenance schedule; sensor profile remains within nominal operating bounds."
            )
        return recs

    def predict_health(
        self, evidence: Dict[str, str], require_all: bool = True
    ) -> Dict[str, Any]:
        cleaned = self._validate_evidence(
            evidence, HEALTH_INPUT_VARS, HEALTH_STATES, require_all=require_all
        )
        low_pct, high_pct = self._query_posterior(self.health_infer, "HealthRisk", cleaned)
        classification = _classify_risk(high_pct)
        factors = self._compute_health_factors(cleaned, high_pct)

        observed_bp_chol = "BloodPressure" in cleaned and "Cholesterol" in cleaned
        explanation = (
            f"Exact posterior inference over the 8-node Health Bayesian Network computed P(HealthRisk='High' | evidence) = {high_pct:.2f}% "
            f"and P(HealthRisk='Low' | evidence) = {low_pct:.2f}% using pgmpy Variable Elimination. "
            + (
                "Because BloodPressure and Cholesterol are directly observed, HealthRisk is conditionally independent (d-separated) from Smoking in this DAG."
                if observed_bp_chol
                else "Unobserved intermediate variables (BloodPressure/Cholesterol) propagate upstream Smoking evidence via marginalization."
            )
        )

        return {
            "query_variable": "HealthRisk",
            "algorithm": "Variable Elimination",
            "model": "Bayesian Network (pgmpy)",
            "evidence": cleaned,
            "high_risk_probability": high_pct,
            "low_risk_probability": low_pct,
            "risk_classification": classification,
            "contributing_factors": factors,
            "explanation": explanation,
            "disclaimer": "Educational Simulation Only: Probabilities are derived from illustrative Conditional Probability Tables and do not constitute medical diagnosis or clinical advice.",
        }

    def what_if_health(
        self, original_evidence: Dict[str, str], modified_evidence: Dict[str, str]
    ) -> Dict[str, Any]:
        orig = self.predict_health(original_evidence, require_all=False)
        mod = self.predict_health(modified_evidence, require_all=False)
        diff = round(mod["high_risk_probability"] - orig["high_risk_probability"], 2)

        return {
            "original": orig,
            "modified": mod,
            "probability_difference": diff,
            "low_risk_difference": round(
                mod["low_risk_probability"] - orig["low_risk_probability"], 2
            ),
            "changed_variables": [
                {
                    "variable": k,
                    "from": orig["evidence"].get(k, "Unobserved"),
                    "to": mod["evidence"].get(k, "Unobserved"),
                }
                for k in HEALTH_INPUT_VARS
                if orig["evidence"].get(k) != mod["evidence"].get(k)
            ],
        }

    def predict_machine(
        self, evidence: Dict[str, str], require_all: bool = True
    ) -> Dict[str, Any]:
        cleaned = self._validate_evidence(
            evidence, MACHINE_INPUT_VARS, MACHINE_STATES, require_all=require_all
        )
        low_pct, high_pct = self._query_posterior(self.machine_infer, "MachineFailure", cleaned)
        classification = _classify_machine_risk(high_pct)
        factors = self._compute_machine_factors(cleaned, high_pct)
        recommendations = self._machine_recommendations(cleaned, high_pct)

        explanation = (
            f"Exact posterior inference over the 6-node Industry 4.0 Machine Bayesian Network computed "
            f"P(MachineFailure='High' | sensors) = {high_pct:.2f}% and P(MachineFailure='Low' | sensors) = {low_pct:.2f}% "
            f"via pgmpy Variable Elimination."
        )

        return {
            "query_variable": "MachineFailure",
            "algorithm": "Variable Elimination",
            "model": "Bayesian Network (pgmpy)",
            "evidence": cleaned,
            "high_risk_probability": high_pct,
            "low_risk_probability": low_pct,
            "risk_classification": classification,
            "contributing_factors": factors,
            "recommendations": recommendations,
            "explanation": explanation,
            "disclaimer": "Reliability Simulation: Conditional probabilities represent illustrative Industry 4.0 predictive maintenance priors.",
        }

    def what_if_machine(
        self, original_evidence: Dict[str, str], modified_evidence: Dict[str, str]
    ) -> Dict[str, Any]:
        orig = self.predict_machine(original_evidence, require_all=False)
        mod = self.predict_machine(modified_evidence, require_all=False)
        diff = round(mod["high_risk_probability"] - orig["high_risk_probability"], 2)

        return {
            "original": orig,
            "modified": mod,
            "probability_difference": diff,
            "low_risk_difference": round(
                mod["low_risk_probability"] - orig["low_risk_probability"], 2
            ),
            "changed_variables": [
                {
                    "variable": k,
                    "from": orig["evidence"].get(k, "Unobserved"),
                    "to": mod["evidence"].get(k, "Unobserved"),
                }
                for k in MACHINE_INPUT_VARS
                if orig["evidence"].get(k) != mod["evidence"].get(k)
            ],
        }

    def _serialize_cpts(self, model: Any, state_map: Dict[str, List[str]]) -> List[Dict[str, Any]]:
        tables = []
        for cpd in model.get_cpds():
            var = cpd.variable
            parents = list(cpd.get_evidence())
            var_states = list(cpd.state_names[var])
            values = cpd.get_values()  # shape: (card(var), prod(card(parents)))

            col_sums = np.sum(values, axis=0)
            is_valid = bool(np.allclose(col_sums, 1.0, atol=1e-6))

            parent_combos = (
                list(product(*(state_map[p] for p in parents))) if parents else [()]
            )

            rows = []
            for col_idx, combo in enumerate(parent_combos):
                condition = {p: combo[i] for i, p in enumerate(parents)}
                probs = {
                    var_states[row_idx]: round(float(values[row_idx, col_idx]), 4)
                    for row_idx in range(len(var_states))
                }
                rows.append(
                    {
                        "condition": condition,
                        "probabilities": probs,
                        "row_sum": round(float(col_sums[col_idx]), 4),
                    }
                )

            tables.append(
                {
                    "variable": var,
                    "parents": parents,
                    "states": var_states,
                    "row_count": len(rows),
                    "is_valid": is_valid,
                    "rows": rows,
                }
            )
        return tables

    def _serialize_network(
        self,
        model: Any,
        edges: List[Tuple[str, str]],
        state_map: Dict[str, List[str]],
        meta_map: Dict[str, Dict[str, str]],
    ) -> Dict[str, Any]:
        nodes = []
        for node in model.nodes():
            cpd = model.get_cpds(node)
            parents = list(model.get_parents(node))
            children = list(model.get_children(node))
            nodes.append(
                {
                    "id": node,
                    "label": node,
                    "type": meta_map[node]["type"],
                    "role": meta_map[node]["role"],
                    "description": meta_map[node]["description"],
                    "states": state_map[node],
                    "parents": parents,
                    "children": children,
                    "cpd_columns": int(cpd.get_values().shape[1]),
                }
            )
        return {
            "nodes": nodes,
            "edges": [{"source": u, "target": v} for u, v in edges],
            "is_valid_dag": bool(model.check_model()),
        }

    def get_health_cpts(self) -> Dict[str, Any]:
        return {
            "model": "Educational Health Risk Bayesian Network",
            "validated": bool(self.health_model.check_model()),
            "cpts": self._serialize_cpts(self.health_model, HEALTH_STATES),
        }

    def get_machine_cpts(self) -> Dict[str, Any]:
        return {
            "model": "Industry 4.0 Machine Failure Bayesian Network",
            "validated": bool(self.machine_model.check_model()),
            "cpts": self._serialize_cpts(self.machine_model, MACHINE_STATES),
        }

    def get_health_network(self) -> Dict[str, Any]:
        return self._serialize_network(
            self.health_model, HEALTH_EDGES, HEALTH_STATES, HEALTH_NODE_META
        )

    def get_machine_network(self) -> Dict[str, Any]:
        return self._serialize_network(
            self.machine_model, MACHINE_EDGES, MACHINE_STATES, MACHINE_NODE_META
        )
