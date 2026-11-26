# BayesCare – Intelligent Risk Analyzer

BayesCare is a full-stack probabilistic reasoning platform demonstrating **Bayesian Networks**, **Directed Acyclic Graphs (DAGs)**, **Conditional Probability Tables (CPTs)**, **Variable Elimination inference**, and **What-If Scenario Analysis** across two independent domains:

1. **Educational Health Risk Analyzer** (`HealthRisk` posterior inference over 8 nodes)
2. **Industry 4.0 Machine Failure Predictor** (`MachineFailure` posterior inference over 6 sensor & asset nodes)

> **Educational Disclaimer:** All Conditional Probability Distributions (CPDs) in the Health Risk model are illustrative educational assumptions designed to demonstrate Bayesian Network modeling and Variable Elimination. They are **not** clinically validated medical probabilities and must not be used for medical diagnosis.

---

## Project Structure

```
├── backend/
│   ├── app.py                     # Flask application factory & entry point
│   ├── config.py                  # Server, CORS, and storage configuration
│   ├── requirements.txt           # Python dependencies (Flask, pgmpy, numpy, pandas)
│   ├── data/
│   │   └── predictions.json       # Persistent JSON storage for prediction history
│   ├── models/
│   │   ├── health_network.py      # 8-node Health Risk pgmpy BayesianNetwork & CPDs
│   │   └── machine_network.py     # 6-node Machine Failure pgmpy BayesianNetwork & CPDs
│   ├── services/
│   │   ├── inference_service.py   # VariableElimination, CPT serialization, factor sensitivity
│   │   └── history_service.py     # Thread-safe JSON persistence & dashboard analytics
│   ├── routes/
│   │   ├── health_routes.py       # /api/health/* endpoints
│   │   ├── machine_routes.py      # /api/machine/* endpoints
│   │   ├── history_routes.py      # /api/history endpoint
│   │   └── dashboard_routes.py    # /api/dashboard/stats endpoint
│   └── tests/
│       └── test_api.py            # Pytest suite covering all endpoints & probability sums
├── src/
│   ├── components/                # Charts, Cytoscape DAG, Probability Gauge, Modals, Layout
│   ├── pages/                     # Dashboard, Health Analyzer, Machine Predictor, Network, CPT, History
│   ├── services/                  # API client + configurable Backend URL & Demo Mode fallback
│   ├── types/                     # TypeScript domain & API interfaces
│   └── utils/                     # Exact Variable Elimination fallback & PDF report generator
└── package.json
```

---

## Running Locally in VS Code

### 1. Start the Python Flask + `pgmpy` Backend

Requires **Python 3.10+**.

```bash
cd backend
python -m venv .venv

# Activate virtual environment:
# macOS / Linux:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
python app.py
```

The Flask API will listen on `http://localhost:5000`.

Verify the backend is running:
```bash
curl http://localhost:5000/api/health
```

Run backend automated tests:
```bash
pytest backend/tests/test_api.py -v
```

### 2. Start the React + TypeScript Frontend

In a second terminal at the project root:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

The frontend reads `VITE_BACKEND_URL` (defaulting to `http://localhost:5000`) and also provides an in-app **Backend Connection Settings** dialog in the top bar so you can configure the Flask API URL at runtime.

> **Preview Demo Mode:** When viewing the frontend without a running Python Flask process (e.g. in browser-only preview environments), BayesCare clearly displays a **Preview Demo Mode** indicator and executes exact local Variable Elimination over the same CPT matrices so all workflows remain verifiable without faking results. Once the Flask backend is reachable, switch to **Live Flask API** mode from the connection bar.

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check backend connectivity and model validation status |
| `POST` | `/api/health/predict` | Run Variable Elimination inference for `HealthRisk` & save to history |
| `POST` | `/api/health/what-if` | Compare original vs modified health evidence posteriors |
| `GET` | `/api/health/cpt` | Return all validated Health Bayesian Network CPDs |
| `GET` | `/api/health/network` | Return Health DAG nodes, edges, parents, and children |
| `POST` | `/api/machine/predict` | Run Variable Elimination inference for `MachineFailure` & save to history |
| `POST` | `/api/machine/what-if` | Compare original vs modified machine sensor posteriors |
| `GET` | `/api/machine/cpt` | Return all validated Machine Bayesian Network CPDs |
| `GET` | `/api/machine/network` | Return Machine DAG nodes, edges, parents, and children |
| `GET` | `/api/history` | Retrieve persistent JSON prediction history |
| `GET` | `/api/dashboard/stats` | Retrieve aggregated KPIs, risk distribution, and activity series |
