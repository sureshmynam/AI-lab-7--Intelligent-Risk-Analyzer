"""
BayesCare – Intelligent Risk Analyzer Flask Backend Entry Point.
"""

import os
import sys

# Ensure backend directory is on sys.path when invoked from project root
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from routes import (
    create_dashboard_blueprint,
    create_health_blueprint,
    create_history_blueprint,
    create_machine_blueprint,
)
from services.history_service import HistoryService
from services.inference_service import InferenceService


def create_app(history_file: str | None = None) -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}})

    inference_service = InferenceService()
    history_service = HistoryService(history_file or Config.HISTORY_FILE)

    app.register_blueprint(create_health_blueprint(inference_service, history_service))
    app.register_blueprint(create_machine_blueprint(inference_service, history_service))
    app.register_blueprint(create_history_blueprint(history_service))
    app.register_blueprint(create_dashboard_blueprint(history_service))

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed."}), 405

    return app


if __name__ == "__main__":
    application = create_app()
    application.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
