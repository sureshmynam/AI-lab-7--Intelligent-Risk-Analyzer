from flask import Blueprint, jsonify, request
from services.history_service import HistoryService
from services.inference_service import InferenceService


def create_machine_blueprint(
    inference_service: InferenceService,
    history_service: HistoryService,
) -> Blueprint:
    bp = Blueprint("machine_routes", __name__)

    @bp.route("/api/machine/predict", methods=["POST"])
    def predict_machine():
        payload = request.get_json(silent=True)
        if not payload:
            return jsonify({"error": "Request body must contain valid JSON."}), 400

        evidence = payload.get("evidence", payload)
        try:
            result = inference_service.predict_machine(evidence, require_all=True)
            saved = history_service.save_prediction("Machine Failure", result)
            return jsonify({**result, "prediction_id": saved["id"], "timestamp": saved["timestamp"]}), 200
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            return jsonify({"error": f"Inference failed: {str(exc)}"}), 500

    @bp.route("/api/machine/what-if", methods=["POST"])
    def what_if_machine():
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
            result = inference_service.what_if_machine(original, modified)
            return jsonify(result), 200
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            return jsonify({"error": f"What-If inference failed: {str(exc)}"}), 500

    @bp.route("/api/machine/cpt", methods=["GET"])
    def get_machine_cpt():
        try:
            return jsonify(inference_service.get_machine_cpts()), 200
        except Exception as exc:
            return jsonify({"error": f"Failed to retrieve machine CPTs: {str(exc)}"}), 500

    @bp.route("/api/machine/network", methods=["GET"])
    def get_machine_network():
        try:
            return jsonify(inference_service.get_machine_network()), 200
        except Exception as exc:
            return jsonify({"error": f"Failed to retrieve machine DAG: {str(exc)}"}), 500

    return bp
