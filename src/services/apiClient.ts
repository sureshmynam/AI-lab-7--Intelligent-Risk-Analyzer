import type {
  BackendHealthStatus,
  BackendMode,
  CptResponse,
  DashboardStats,
  InferenceResult,
  NetworkResponse,
  PredictionRecord,
  WhatIfResult,
} from '../types/bayescare';
import {
  getLocalHealthCpts,
  getLocalHealthNetwork,
  getLocalMachineCpts,
  getLocalMachineNetwork,
  runLocalHealthInference,
  runLocalHealthWhatIf,
  runLocalMachineInference,
  runLocalMachineWhatIf,
} from '../utils/bayesianEngine';

const BACKEND_URL_KEY = 'bayescare_backend_url';
const DEMO_HISTORY_KEY = 'bayescare_demo_history_v1';
const DEMO_SEEDED_KEY = 'bayescare_demo_seeded_v1';

export function getDefaultBackendUrl(): string {
  const stored = localStorage.getItem(BACKEND_URL_KEY);
  if (stored) return stored;
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_BACKEND_URL;
  return envUrl || 'http://localhost:5000';
}

export function saveBackendUrl(url: string): string {
  const normalized = url.trim().replace(/\/+$/, '');
  localStorage.setItem(BACKEND_URL_KEY, normalized);
  return normalized;
}

function generateId(prefix: 'HLT' | 'MCH'): string {
  const rand = Math.random().toString(16).slice(2, 10).toUpperCase();
  return `BC-${prefix}-${rand}`;
}

function buildSeedRecords(): PredictionRecord[] {
  const now = Date.now();
  const h1 = runLocalHealthInference({
    Age: 'Above 60',
    Smoking: 'Yes',
    Exercise: 'Rarely',
    BloodPressure: 'High',
    Cholesterol: 'High',
    FamilyHistory: 'Yes',
    ChestPain: 'Yes',
  });
  const m1 = runLocalMachineInference({
    Temperature: 'High',
    Vibration: 'High',
    Pressure: 'High',
    MachineLoad: 'High',
    MachineAge: 'Old',
  });
  const h2 = runLocalHealthInference({
    Age: '30-45',
    Smoking: 'No',
    Exercise: 'Regular',
    BloodPressure: 'Normal',
    Cholesterol: 'Normal',
    FamilyHistory: 'No',
    ChestPain: 'No',
  });
  const m2 = runLocalMachineInference({
    Temperature: 'Elevated',
    Vibration: 'Moderate',
    Pressure: 'Normal',
    MachineLoad: 'Medium',
    MachineAge: 'Moderate',
  });

  return [
    {
      id: 'BC-HLT-9A41C2E0',
      prediction_type: 'Health Risk',
      timestamp: new Date(now - 1000 * 60 * 35).toISOString(),
      evidence: h1.evidence,
      high_risk_probability: h1.high_risk_probability,
      low_risk_probability: h1.low_risk_probability,
      risk_classification: h1.risk_classification,
      query_variable: h1.query_variable,
      algorithm: h1.algorithm,
      explanation: h1.explanation,
      contributing_factors: h1.contributing_factors,
    },
    {
      id: 'BC-MCH-7B18D3F1',
      prediction_type: 'Machine Failure',
      timestamp: new Date(now - 1000 * 60 * 110).toISOString(),
      evidence: m1.evidence,
      high_risk_probability: m1.high_risk_probability,
      low_risk_probability: m1.low_risk_probability,
      risk_classification: m1.risk_classification,
      query_variable: m1.query_variable,
      algorithm: m1.algorithm,
      explanation: m1.explanation,
      contributing_factors: m1.contributing_factors,
      recommendations: m1.recommendations,
    },
    {
      id: 'BC-HLT-4E20B8A9',
      prediction_type: 'Health Risk',
      timestamp: new Date(now - 1000 * 60 * 60 * 22).toISOString(),
      evidence: h2.evidence,
      high_risk_probability: h2.high_risk_probability,
      low_risk_probability: h2.low_risk_probability,
      risk_classification: h2.risk_classification,
      query_variable: h2.query_variable,
      algorithm: h2.algorithm,
      explanation: h2.explanation,
      contributing_factors: h2.contributing_factors,
    },
    {
      id: 'BC-MCH-2C90F1D4',
      prediction_type: 'Machine Failure',
      timestamp: new Date(now - 1000 * 60 * 60 * 46).toISOString(),
      evidence: m2.evidence,
      high_risk_probability: m2.high_risk_probability,
      low_risk_probability: m2.low_risk_probability,
      risk_classification: m2.risk_classification,
      query_variable: m2.query_variable,
      algorithm: m2.algorithm,
      explanation: m2.explanation,
      contributing_factors: m2.contributing_factors,
      recommendations: m2.recommendations,
    },
  ];
}

function readDemoHistory(): PredictionRecord[] {
  const alreadySeeded = localStorage.getItem(DEMO_SEEDED_KEY);
  const raw = localStorage.getItem(DEMO_HISTORY_KEY);
  if (!alreadySeeded && !raw) {
    const seeded = buildSeedRecords();
    localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify(seeded));
    localStorage.setItem(DEMO_SEEDED_KEY, '1');
    return seeded;
  }
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDemoRecord(
  type: 'Health Risk' | 'Machine Failure',
  result: InferenceResult
): PredictionRecord {
  const records = readDemoHistory();
  const prefix = type === 'Health Risk' ? 'HLT' : 'MCH';
  const record: PredictionRecord = {
    id: generateId(prefix),
    prediction_type: type,
    timestamp: new Date().toISOString(),
    evidence: result.evidence,
    high_risk_probability: result.high_risk_probability,
    low_risk_probability: result.low_risk_probability,
    risk_classification: result.risk_classification,
    query_variable: result.query_variable,
    algorithm: result.algorithm,
    explanation: result.explanation,
    contributing_factors: result.contributing_factors,
    recommendations: result.recommendations,
  };
  const next = [record, ...records];
  localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify(next));
  localStorage.setItem(DEMO_SEEDED_KEY, '1');
  return record;
}

export function clearDemoHistory(): void {
  localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify([]));
  localStorage.setItem(DEMO_SEEDED_KEY, '1');
}

export function seedDemoHistory(): void {
  const seeded = buildSeedRecords();
  localStorage.setItem(DEMO_HISTORY_KEY, JSON.stringify(seeded));
  localStorage.setItem(DEMO_SEEDED_KEY, '1');
}

function validateInferenceResponse(data: InferenceResult): InferenceResult {
  if (
    typeof data.high_risk_probability !== 'number' ||
    typeof data.low_risk_probability !== 'number'
  ) {
    throw new Error('Malformed inference response: missing probability values.');
  }
  const sum = data.high_risk_probability + data.low_risk_probability;
  if (Math.abs(sum - 100) > 0.2) {
    throw new Error(`Probability normalization check failed: sum=${sum.toFixed(2)}%`);
  }
  return data;
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`Invalid JSON response from server (HTTP ${res.status}).`);
    }
    if (!res.ok) {
      const errMsg =
        (data as { error?: string } | null)?.error ||
        `Request failed with HTTP ${res.status}`;
      throw new Error(errMsg);
    }
    return data as T;
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error(`Backend request timed out after ${timeoutMs}ms.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(baseUrl: string): Promise<BackendHealthStatus> {
  return fetchJson<BackendHealthStatus>(`${baseUrl}/api/health`, { method: 'GET' }, 2500);
}

export async function predictHealth(
  evidence: Record<string, string>,
  mode: BackendMode,
  baseUrl: string
): Promise<InferenceResult> {
  if (mode === 'live') {
    const data = await fetchJson<InferenceResult>(`${baseUrl}/api/health/predict`, {
      method: 'POST',
      body: JSON.stringify({ evidence }),
    });
    return validateInferenceResponse(data);
  }

  // Simulated short async boundary for consistent loading state UX
  await new Promise((r) => setTimeout(r, 220));
  const result = runLocalHealthInference(evidence, true);
  const saved = saveDemoRecord('Health Risk', result);
  return validateInferenceResponse({
    ...result,
    prediction_id: saved.id,
    timestamp: saved.timestamp,
  });
}

export async function whatIfHealth(
  originalEvidence: Record<string, string>,
  modifiedEvidence: Record<string, string>,
  mode: BackendMode,
  baseUrl: string
): Promise<WhatIfResult> {
  if (mode === 'live') {
    return fetchJson<WhatIfResult>(`${baseUrl}/api/health/what-if`, {
      method: 'POST',
      body: JSON.stringify({
        original_evidence: originalEvidence,
        modified_evidence: modifiedEvidence,
      }),
    });
  }
  await new Promise((r) => setTimeout(r, 150));
  return runLocalHealthWhatIf(originalEvidence, modifiedEvidence);
}

export async function getHealthCpts(
  mode: BackendMode,
  baseUrl: string
): Promise<CptResponse> {
  if (mode === 'live') {
    return fetchJson<CptResponse>(`${baseUrl}/api/health/cpt`);
  }
  return getLocalHealthCpts();
}

export async function getHealthNetwork(
  mode: BackendMode,
  baseUrl: string
): Promise<NetworkResponse> {
  if (mode === 'live') {
    return fetchJson<NetworkResponse>(`${baseUrl}/api/health/network`);
  }
  return getLocalHealthNetwork();
}

export async function predictMachine(
  evidence: Record<string, string>,
  mode: BackendMode,
  baseUrl: string
): Promise<InferenceResult> {
  if (mode === 'live') {
    const data = await fetchJson<InferenceResult>(`${baseUrl}/api/machine/predict`, {
      method: 'POST',
      body: JSON.stringify({ evidence }),
    });
    return validateInferenceResponse(data);
  }

  await new Promise((r) => setTimeout(r, 220));
  const result = runLocalMachineInference(evidence, true);
  const saved = saveDemoRecord('Machine Failure', result);
  return validateInferenceResponse({
    ...result,
    prediction_id: saved.id,
    timestamp: saved.timestamp,
  });
}

export async function whatIfMachine(
  originalEvidence: Record<string, string>,
  modifiedEvidence: Record<string, string>,
  mode: BackendMode,
  baseUrl: string
): Promise<WhatIfResult> {
  if (mode === 'live') {
    return fetchJson<WhatIfResult>(`${baseUrl}/api/machine/what-if`, {
      method: 'POST',
      body: JSON.stringify({
        original_evidence: originalEvidence,
        modified_evidence: modifiedEvidence,
      }),
    });
  }
  await new Promise((r) => setTimeout(r, 150));
  return runLocalMachineWhatIf(originalEvidence, modifiedEvidence);
}

export async function getMachineCpts(
  mode: BackendMode,
  baseUrl: string
): Promise<CptResponse> {
  if (mode === 'live') {
    return fetchJson<CptResponse>(`${baseUrl}/api/machine/cpt`);
  }
  return getLocalMachineCpts();
}

export async function getMachineNetwork(
  mode: BackendMode,
  baseUrl: string
): Promise<NetworkResponse> {
  if (mode === 'live') {
    return fetchJson<NetworkResponse>(`${baseUrl}/api/machine/network`);
  }
  return getLocalMachineNetwork();
}

export async function getHistory(
  mode: BackendMode,
  baseUrl: string
): Promise<PredictionRecord[]> {
  if (mode === 'live') {
    const res = await fetchJson<{ predictions: PredictionRecord[] }>(`${baseUrl}/api/history`);
    return res.predictions;
  }
  return readDemoHistory();
}

export async function getDashboardStats(
  mode: BackendMode,
  baseUrl: string
): Promise<DashboardStats> {
  if (mode === 'live') {
    return fetchJson<DashboardStats>(`${baseUrl}/api/dashboard/stats`);
  }

  const records = readDemoHistory();
  const total = records.length;
  if (total === 0) {
    return {
      total_predictions: 0,
      high_risk_predictions: 0,
      moderate_risk_predictions: 0,
      low_risk_predictions: 0,
      average_risk_probability: 0,
      health_count: 0,
      machine_count: 0,
      recent_predictions: [],
      risk_distribution: { High: 0, Moderate: 0, Low: 0 },
      activity_series: [],
    };
  }

  const high = records.filter((r) => r.high_risk_probability >= 65).length;
  const moderate = records.filter(
    (r) => r.high_risk_probability >= 35 && r.high_risk_probability < 65
  ).length;
  const low = records.filter((r) => r.high_risk_probability < 35).length;
  const avg =
    Math.round(
      (records.reduce((acc, r) => acc + r.high_risk_probability, 0) / total) * 100
    ) / 100;

  const byDay = new Map<
    string,
    { date: string; health: number; machine: number; total: number }
  >();
  [...records].reverse().forEach((r) => {
    const day = r.timestamp.slice(0, 10);
    const entry = byDay.get(day) || { date: day, health: 0, machine: 0, total: 0 };
    if (r.prediction_type === 'Health Risk') entry.health += 1;
    else entry.machine += 1;
    entry.total += 1;
    byDay.set(day, entry);
  });

  return {
    total_predictions: total,
    high_risk_predictions: high,
    moderate_risk_predictions: moderate,
    low_risk_predictions: low,
    average_risk_probability: avg,
    health_count: records.filter((r) => r.prediction_type === 'Health Risk').length,
    machine_count: records.filter((r) => r.prediction_type === 'Machine Failure').length,
    recent_predictions: records.slice(0, 6),
    risk_distribution: { High: high, Moderate: moderate, Low: low },
    activity_series: Array.from(byDay.values()).slice(-10),
  };
}
