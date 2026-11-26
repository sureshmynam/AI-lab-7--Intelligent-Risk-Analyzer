"""
Local JSON Prediction History & Dashboard Analytics Service.
"""

from datetime import datetime, timezone
import json
import os
import threading
from typing import Any, Dict, List
import uuid


class HistoryService:
    def __init__(self, history_file: str) -> None:
        self.history_file = history_file
        self._lock = threading.Lock()
        self._ensure_file()

    def _ensure_file(self) -> None:
        os.makedirs(os.path.dirname(self.history_file), exist_ok=True)
        if not os.path.exists(self.history_file):
            with open(self.history_file, "w", encoding="utf-8") as f:
                json.dump([], f, indent=2)

    def _read_all(self) -> List[Dict[str, Any]]:
        self._ensure_file()
        try:
            with open(self.history_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data if isinstance(data, list) else []
        except (json.JSONDecodeError, OSError):
            return []

    def _write_all(self, records: List[Dict[str, Any]]) -> None:
        self._ensure_file()
        with open(self.history_file, "w", encoding="utf-8") as f:
            json.dump(records, f, indent=2)

    def save_prediction(
        self,
        prediction_type: str,
        inference_result: Dict[str, Any],
    ) -> Dict[str, Any]:
        prefix = "HLT" if prediction_type == "Health Risk" else "MCH"
        record = {
            "id": f"BC-{prefix}-{uuid.uuid4().hex[:8].upper()}",
            "prediction_type": prediction_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "evidence": inference_result["evidence"],
            "high_risk_probability": inference_result["high_risk_probability"],
            "low_risk_probability": inference_result["low_risk_probability"],
            "risk_classification": inference_result["risk_classification"],
            "query_variable": inference_result["query_variable"],
            "algorithm": inference_result["algorithm"],
            "explanation": inference_result["explanation"],
            "contributing_factors": inference_result.get("contributing_factors", []),
            "recommendations": inference_result.get("recommendations", []),
        }

        with self._lock:
            records = self._read_all()
            records.insert(0, record)
            self._write_all(records)

        return record

    def get_history(self) -> List[Dict[str, Any]]:
        with self._lock:
            return self._read_all()

    def get_dashboard_stats(self) -> Dict[str, Any]:
        records = self.get_history()
        total = len(records)
        if total == 0:
            return {
                "total_predictions": 0,
                "high_risk_predictions": 0,
                "moderate_risk_predictions": 0,
                "low_risk_predictions": 0,
                "average_risk_probability": 0.0,
                "health_count": 0,
                "machine_count": 0,
                "recent_predictions": [],
                "risk_distribution": {
                    "High": 0,
                    "Moderate": 0,
                    "Low": 0,
                },
                "activity_series": [],
            }

        high_count = sum(1 for r in records if r["high_risk_probability"] >= 65.0)
        mod_count = sum(1 for r in records if 35.0 <= r["high_risk_probability"] < 65.0)
        low_count = sum(1 for r in records if r["high_risk_probability"] < 35.0)
        avg_risk = round(
            sum(float(r["high_risk_probability"]) for r in records) / total, 2
        )
        health_count = sum(1 for r in records if r["prediction_type"] == "Health Risk")
        machine_count = sum(1 for r in records if r["prediction_type"] == "Machine Failure")

        # Group activity by date (last 7 distinct dates or chronological entries)
        by_day: Dict[str, Dict[str, int]] = {}
        for r in reversed(records):
            day = str(r["timestamp"])[:10]
            if day not in by_day:
                by_day[day] = {"date": day, "health": 0, "machine": 0, "total": 0}
            if r["prediction_type"] == "Health Risk":
                by_day[day]["health"] += 1
            else:
                by_day[day]["machine"] += 1
            by_day[day]["total"] += 1

        return {
            "total_predictions": total,
            "high_risk_predictions": high_count,
            "moderate_risk_predictions": mod_count,
            "low_risk_predictions": low_count,
            "average_risk_probability": avg_risk,
            "health_count": health_count,
            "machine_count": machine_count,
            "recent_predictions": records[:6],
            "risk_distribution": {
                "High": high_count,
                "Moderate": mod_count,
                "Low": low_count,
            },
            "activity_series": list(by_day.values())[-10:],
        }
