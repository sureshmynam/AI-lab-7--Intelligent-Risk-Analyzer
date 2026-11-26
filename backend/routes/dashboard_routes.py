from flask import Blueprint, jsonify
from services.history_service import HistoryService


def create_dashboard_blueprint(history_service: HistoryService) -> Blueprint:
    bp = Blueprint("dashboard_routes", __name__)

    @bp.route("/api/dashboard/stats", methods=["GET"])
    def get_dashboard_stats():
        stats = history_service.get_dashboard_stats()
        return jsonify(stats), 200

    return bp
