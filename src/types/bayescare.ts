export type AppTab =
  | 'dashboard'
  | 'health'
  | 'machine'
  | 'network'
  | 'cpt'
  | 'history';

export type BackendMode = 'live' | 'demo';

export type NetworkDomain = 'health' | 'machine';

export interface HealthEvidence {
  Age: 'Below 30' | '30-45' | '46-60' | 'Above 60' | '';
  Smoking: 'No' | 'Yes' | '';
  Exercise: 'Regular' | 'Moderate' | 'Rarely' | '';
  BloodPressure: 'Normal' | 'Elevated' | 'High' | '';
  Cholesterol: 'Normal' | 'High' | '';
  FamilyHistory: 'No' | 'Yes' | '';
  ChestPain: 'No' | 'Yes' | '';
}

export interface MachineEvidence {
  Temperature: 'Normal' | 'Elevated' | 'High' | '';
  Vibration: 'Normal' | 'Moderate' | 'High' | '';
  Pressure: 'Normal' | 'Low' | 'High' | '';
  MachineLoad: 'Low' | 'Medium' | 'High' | '';
  MachineAge: 'New' | 'Moderate' | 'Old' | '';
}

export interface ContributingFactor {
  variable: string;
  state: string;
  impact: string;
  delta_pct: number;
  description: string;
}

export interface InferenceResult {
  prediction_id?: string;
  timestamp?: string;
  query_variable: 'HealthRisk' | 'MachineFailure';
  algorithm: string;
  model: string;
  evidence: Record<string, string>;
  high_risk_probability: number;
  low_risk_probability: number;
  risk_classification: string;
  contributing_factors: ContributingFactor[];
  recommendations?: string[];
  explanation: string;
  disclaimer: string;
}

export interface WhatIfChange {
  variable: string;
  from: string;
  to: string;
}

export interface WhatIfResult {
  original: InferenceResult;
  modified: InferenceResult;
  probability_difference: number;
  low_risk_difference: number;
  changed_variables: WhatIfChange[];
}

export interface CptRow {
  condition: Record<string, string>;
  probabilities: Record<string, number>;
  row_sum: number;
}

export interface CptTable {
  variable: string;
  parents: string[];
  states: string[];
  row_count: number;
  is_valid: boolean;
  rows: CptRow[];
}

export interface CptResponse {
  model: string;
  validated: boolean;
  cpts: CptTable[];
}

export interface NetworkNode {
  id: string;
  label: string;
  type: 'evidence' | 'intermediate' | 'target';
  role: string;
  description: string;
  states: string[];
  parents: string[];
  children: string[];
  cpd_columns: number;
}

export interface NetworkEdge {
  source: string;
  target: string;
}

export interface NetworkResponse {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  is_valid_dag: boolean;
}

export interface PredictionRecord {
  id: string;
  prediction_type: 'Health Risk' | 'Machine Failure';
  timestamp: string;
  evidence: Record<string, string>;
  high_risk_probability: number;
  low_risk_probability: number;
  risk_classification: string;
  query_variable: 'HealthRisk' | 'MachineFailure';
  algorithm: string;
  explanation: string;
  contributing_factors: ContributingFactor[];
  recommendations?: string[];
}

export interface ActivityPoint {
  date: string;
  health: number;
  machine: number;
  total: number;
}

export interface DashboardStats {
  total_predictions: number;
  high_risk_predictions: number;
  moderate_risk_predictions: number;
  low_risk_predictions: number;
  average_risk_probability: number;
  health_count: number;
  machine_count: number;
  recent_predictions: PredictionRecord[];
  risk_distribution: {
    High: number;
    Moderate: number;
    Low: number;
  };
  activity_series: ActivityPoint[];
}

export interface BackendHealthStatus {
  status: string;
  service: string;
  models_validated: {
    health_network: boolean;
    machine_network: boolean;
  };
}
