from flask import Blueprint, jsonify
from services.history_service import HistoryService


def create_history_blueprint(history_service: HistoryService) -> Blueprint:
    bp = Blueprint("history_routes", __name__)

    @bp.route("/api/history", methods=["GET"])
    def get_history():
        records = history_service.get_history()
        return jsonify({"predictions": records, "count": len(records)}), 200

    return bp
