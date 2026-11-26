from .health_routes import create_health_blueprint
from .machine_routes import create_machine_blueprint
from .history_routes import create_history_blueprint
from .dashboard_routes import create_dashboard_blueprint

__all__ = [
    "create_health_blueprint",
    "create_machine_blueprint",
    "create_history_blueprint",
    "create_dashboard_blueprint",
]
