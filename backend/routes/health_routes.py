from flask import Blueprint, jsonify, request
from services.history_service import HistoryService
from services.inference_service import InferenceService


def create_health_blueprint(
    inference_service: InferenceService,
    history_service: HistoryService,
) -> Blueprint:
    bp = Blueprint("health_routes", __name__)

    @bp.route("/api/health", methods=["GET"])
    def health_check():
        return (
            jsonify(
                {
                    "status": "ok",
                    "service": "BayesCare Flask + pgmpy Inference API",
                    "models_validated": {
                        "health_network": bool(inference_service.health_model.check_model()),
                        "machine_network": bool(inference_service.machine_model.check_model()),
                    },
                }
            ),
            200,
        )

    @bp.route("/api/health/predict", methods=["POST"])
    def predict_health():
        payload = request.get_json(silent=True)
        if not payload:
            return jsonify({"error": "Request body must contain valid JSON."}), 400

        evidence = payload.get("evidence", payload)
        try:
            result = inference_service.predict_health(evidence, require_all=True)
            saved = history_service.save_prediction("Health Risk", result)
            return jsonify({**result, "prediction_id": saved["id"], "timestamp": saved["timestamp"]}), 200
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            return jsonify({"error": f"Inference failed: {str(exc)}"}), 500

    @bp.route("/api/health/what-if", methods=["POST"])
    def what_if_health():
        payload = request.get_json(silent=True)
        if not payload:
            return jsonify({"error": "Request body must contain valid JSON."}), 400

        original = payload.get("original_evidence")
        modified = payload.get("modified_evidence")
        if original is None or modified is None:
            return (
                jsonify(
                    {
                        "error": "Both 'original_evidence' and 'modified_evidence' objects are required."
                    }
                ),
                400,
            )

        try:
            result = inference_service.what_if_health(original, modified)
            return jsonify(result), 200
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            return jsonify({"error": f"What-If inference failed: {str(exc)}"}), 500

    @bp.route("/api/health/cpt", methods=["GET"])
    def get_health_cpt():
        try:
            return jsonify(inference_service.get_health_cpts()), 200
        except Exception as exc:
            return jsonify({"error": f"Failed to retrieve CPTs: {str(exc)}"}), 500

    @bp.route("/api/health/network", methods=["GET"])
    def get_health_network():
        try:
            return jsonify(inference_service.get_health_network()), 200
        except Exception as exc:
            return jsonify({"error": f"Failed to retrieve DAG network: {str(exc)}"}), 500

    return bp
