import type {
  ContributingFactor,
  CptResponse,
  CptRow,
  CptTable,
  InferenceResult,
  NetworkEdge,
  NetworkNode,
  NetworkResponse,
  WhatIfResult,
} from '../types/bayescare';

/**
 * Exact discrete Bayesian Network Variable Elimination engine.
 * Used exclusively in Preview Demo Mode when the local Python Flask + pgmpy
 * backend server is not reachable. Uses the exact same DAG topologies and
 * Conditional Probability Distributions as backend/models/health_network.py
 * and backend/models/machine_network.py.
 */

export const HEALTH_STATES: Record<string, string[]> = {
  Age: ['Below 30', '30-45', '46-60', 'Above 60'],
  Smoking: ['No', 'Yes'],
  Exercise: ['Regular', 'Moderate', 'Rarely'],
  BloodPressure: ['Normal', 'Elevated', 'High'],
  Cholesterol: ['Normal', 'High'],
  FamilyHistory: ['No', 'Yes'],
  ChestPain: ['No', 'Yes'],
  HealthRisk: ['Low', 'High'],
};

export const HEALTH_INPUT_VARS = [
  'Age',
  'Smoking',
  'Exercise',
  'BloodPressure',
  'Cholesterol',
  'FamilyHistory',
  'ChestPain',
] as const;

export const HEALTH_EDGES: NetworkEdge[] = [
  { source: 'Smoking', target: 'BloodPressure' },
  { source: 'Smoking', target: 'Cholesterol' },
  { source: 'Age', target: 'HealthRisk' },
  { source: 'BloodPressure', target: 'HealthRisk' },
  { source: 'Cholesterol', target: 'HealthRisk' },
  { source: 'Exercise', target: 'HealthRisk' },
  { source: 'FamilyHistory', target: 'HealthRisk' },
  { source: 'ChestPain', target: 'HealthRisk' },
];

export const MACHINE_STATES: Record<string, string[]> = {
  Temperature: ['Normal', 'Elevated', 'High'],
  Vibration: ['Normal', 'Moderate', 'High'],
  Pressure: ['Normal', 'Low', 'High'],
  MachineLoad: ['Low', 'Medium', 'High'],
  MachineAge: ['New', 'Moderate', 'Old'],
  MachineFailure: ['Low', 'High'],
};

export const MACHINE_INPUT_VARS = [
  'Temperature',
  'Vibration',
  'Pressure',
  'MachineLoad',
  'MachineAge',
] as const;

export const MACHINE_EDGES: NetworkEdge[] = [
  { source: 'MachineAge', target: 'Vibration' },
  { source: 'MachineLoad', target: 'Temperature' },
  { source: 'MachineLoad', target: 'Pressure' },
  { source: 'Temperature', target: 'MachineFailure' },
  { source: 'Vibration', target: 'MachineFailure' },
  { source: 'Pressure', target: 'MachineFailure' },
  { source: 'MachineLoad', target: 'MachineFailure' },
  { source: 'MachineAge', target: 'MachineFailure' },
];

const HEALTH_NODE_META: Record<
  string,
  { type: 'evidence' | 'intermediate' | 'target'; role: string; description: string }
> = {
  Age: {
    type: 'evidence',
    role: 'Root Evidence Node',
    description: 'Patient age bracket influencing baseline cardiovascular vulnerability.',
  },
  Smoking: {
    type: 'evidence',
    role: 'Upstream Evidence Node',
    description: 'Tobacco smoking status; directly influences BloodPressure and Cholesterol.',
  },
  Exercise: {
    type: 'evidence',
    role: 'Root Evidence Node',
    description: 'Weekly physical activity level acting as a protective or risk factor.',
  },
  BloodPressure: {
    type: 'intermediate',
    role: 'Intermediate Evidential Node',
    description: 'Systolic/diastolic arterial pressure category conditioned on Smoking.',
  },
  Cholesterol: {
    type: 'intermediate',
    role: 'Intermediate Evidential Node',
    description: 'Serum lipid profile category conditioned on Smoking.',
  },
  FamilyHistory: {
    type: 'evidence',
    role: 'Root Evidence Node',
    description: 'Presence of hereditary cardiovascular risk in immediate family.',
  },
  ChestPain: {
    type: 'evidence',
    role: 'Root Evidence Node',
    description: 'Reported angina or symptomatic chest discomfort.',
  },
  HealthRisk: {
    type: 'target',
    role: 'Target Query Variable',
    description: 'Posterior cardiovascular health risk classification inferred via Variable Elimination.',
  },
};

const MACHINE_NODE_META: Record<
  string,
  { type: 'evidence' | 'intermediate' | 'target'; role: string; description: string }
> = {
  MachineAge: {
    type: 'evidence',
    role: 'Root Asset Node',
    description: 'Operational lifecycle age of the equipment; directly affects Vibration wear.',
  },
  MachineLoad: {
    type: 'evidence',
    role: 'Root Operational Node',
    description: 'Mechanical torque/capacity utilization; drives Temperature and Pressure.',
  },
  Temperature: {
    type: 'intermediate',
    role: 'Intermediate Sensor Node',
    description: 'Thermal operating zone conditioned on MachineLoad.',
  },
  Vibration: {
    type: 'intermediate',
    role: 'Intermediate Sensor Node',
    description: 'Bearing/spindle RMS vibration severity conditioned on MachineAge.',
  },
  Pressure: {
    type: 'intermediate',
    role: 'Intermediate Sensor Node',
    description: 'Hydraulic/pneumatic line pressure state conditioned on MachineLoad.',
  },
  MachineFailure: {
    type: 'target',
    role: 'Target Failure Variable',
    description: 'Posterior probability of imminent equipment failure inferred via Variable Elimination.',
  },
};

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function cartesianProduct(arrays: string[][]): string[][] {
  return arrays.reduce<string[][]>(
    (acc, curr) => acc.flatMap((prev) => curr.map((item) => [...prev, item])),
    [[]]
  );
}

function computeHealthRiskHighProb(
  age: string,
  bp: string,
  chol: string,
  exercise: string,
  familyHistory: string,
  chestPain: string
): number {
  let logit = -2.45;
  const ageW: Record<string, number> = {
    'Below 30': -0.75,
    '30-45': 0.0,
    '46-60': 0.7,
    'Above 60': 1.35,
  };
  const bpW: Record<string, number> = { Normal: -0.45, Elevated: 0.55, High: 1.45 };
  const cholW: Record<string, number> = { Normal: -0.35, High: 0.95 };
  const exW: Record<string, number> = { Regular: -0.65, Moderate: 0.0, Rarely: 0.75 };
  const fhW: Record<string, number> = { No: -0.25, Yes: 0.85 };
  const cpW: Record<string, number> = { No: -0.3, Yes: 1.65 };

  logit +=
    ageW[age] +
    bpW[bp] +
    cholW[chol] +
    exW[exercise] +
    fhW[familyHistory] +
    cpW[chestPain];

  if (bp === 'High' && chol === 'High') logit += 0.35;
  if (chestPain === 'Yes' && (age === '46-60' || age === 'Above 60')) logit += 0.3;

  return round4(Math.min(Math.max(sigmoid(logit), 0.01), 0.99));
}

function computeMachineFailureHighProb(
  temp: string,
  vib: string,
  pressure: string,
  load: string,
  age: string
): number {
  let logit = -2.6;
  const tempW: Record<string, number> = { Normal: -0.45, Elevated: 0.55, High: 1.55 };
  const vibW: Record<string, number> = { Normal: -0.5, Moderate: 0.65, High: 1.65 };
  const pressW: Record<string, number> = { Normal: -0.35, Low: 0.85, High: 1.15 };
  const loadW: Record<string, number> = { Low: -0.4, Medium: 0.25, High: 0.95 };
  const ageW: Record<string, number> = { New: -0.45, Moderate: 0.3, Old: 1.05 };

  logit += tempW[temp] + vibW[vib] + pressW[pressure] + loadW[load] + ageW[age];

  if (temp === 'High' && vib === 'High') logit += 0.5;
  if (load === 'High' && age === 'Old') logit += 0.35;

  return round4(Math.min(Math.max(sigmoid(logit), 0.01), 0.99));
}

// Factor representation for exact Variable Elimination
interface Factor {
  variables: string[];
  values: Map<string, number>;
}

function assignmentKey(vars: string[], assignment: Record<string, string>): string {
  return vars.map((v) => `${v}=${assignment[v]}`).join('|');
}

function buildFactorFromCpt(table: CptTable): Factor {
  const vars = [table.variable, ...table.parents];
  const values = new Map<string, number>();

  for (const row of table.rows) {
    for (const state of table.states) {
      const assign: Record<string, string> = {
        ...row.condition,
        [table.variable]: state,
      };
      values.set(assignmentKey(vars, assign), row.probabilities[state]);
    }
  }
  return { variables: vars, values };
}

function restrictFactor(
  factor: Factor,
  evidence: Record<string, string>,
  stateMap: Record<string, string[]>
): Factor {
  const remainingVars = factor.variables.filter((v) => !(v in evidence));
  const newValues = new Map<string, number>();

  const combos =
    remainingVars.length > 0
      ? cartesianProduct(remainingVars.map((v) => stateMap[v]))
      : [[]];

  for (const combo of combos) {
    const assign: Record<string, string> = { ...evidence };
    remainingVars.forEach((v, i) => {
      assign[v] = combo[i];
    });
    const prob = factor.values.get(assignmentKey(factor.variables, assign)) ?? 0;
    newValues.set(assignmentKey(remainingVars, assign), prob);
  }

  return { variables: remainingVars, values: newValues };
}

function multiplyFactors(
  f1: Factor,
  f2: Factor,
  stateMap: Record<string, string[]>
): Factor {
  const vars = Array.from(new Set([...f1.variables, ...f2.variables]));
  const values = new Map<string, number>();
  const combos = vars.length > 0 ? cartesianProduct(vars.map((v) => stateMap[v])) : [[]];

  for (const combo of combos) {
    const assign: Record<string, string> = {};
    vars.forEach((v, i) => {
      assign[v] = combo[i];
    });
    const v1 = f1.values.get(assignmentKey(f1.variables, assign)) ?? 0;
    const v2 = f2.values.get(assignmentKey(f2.variables, assign)) ?? 0;
    values.set(assignmentKey(vars, assign), v1 * v2);
  }

  return { variables: vars, values };
}

function sumOutVariable(
  factor: Factor,
  variableToEliminate: string,
  stateMap: Record<string, string[]>
): Factor {
  if (!factor.variables.includes(variableToEliminate)) return factor;
  const remainingVars = factor.variables.filter((v) => v !== variableToEliminate);
  const values = new Map<string, number>();
  const combos =
    remainingVars.length > 0
      ? cartesianProduct(remainingVars.map((v) => stateMap[v]))
      : [[]];

  for (const combo of combos) {
    const assign: Record<string, string> = {};
    remainingVars.forEach((v, i) => {
      assign[v] = combo[i];
    });
    let total = 0;
    for (const s of stateMap[variableToEliminate]) {
      assign[variableToEliminate] = s;
      total += factor.values.get(assignmentKey(factor.variables, assign)) ?? 0;
    }
    values.set(assignmentKey(remainingVars, assign), total);
  }

  return { variables: remainingVars, values };
}

function runVariableElimination(
  cpts: CptTable[],
  stateMap: Record<string, string[]>,
  target: string,
  evidence: Record<string, string>
): { lowPct: number; highPct: number } {
  let factors = cpts.map(buildFactorFromCpt).map((f) => restrictFactor(f, evidence, stateMap));

  const hiddenVars = Object.keys(stateMap).filter(
    (v) => v !== target && !(v in evidence)
  );

  for (const hv of hiddenVars) {
    const relevant = factors.filter((f) => f.variables.includes(hv));
    const others = factors.filter((f) => !f.variables.includes(hv));
    if (relevant.length === 0) continue;

    let product = relevant[0];
    for (let i = 1; i < relevant.length; i++) {
      product = multiplyFactors(product, relevant[i], stateMap);
    }
    const summed = sumOutVariable(product, hv, stateMap);
    factors = [...others, summed];
  }

  let finalFactor = factors[0];
  for (let i = 1; i < factors.length; i++) {
    finalFactor = multiplyFactors(finalFactor, factors[i], stateMap);
  }

  const pLowRaw = finalFactor.values.get(`${target}=Low`) ?? 0;
  const pHighRaw = finalFactor.values.get(`${target}=High`) ?? 0;
  const norm = pLowRaw + pHighRaw;
  if (norm <= 0) {
    throw new Error(`Zero-probability evidence configuration for ${target}.`);
  }

  const highPct = round2((pHighRaw / norm) * 100);
  const lowPct = round2(100 - highPct);
  return { lowPct, highPct };
}

function buildSimpleTable(
  variable: string,
  parents: string[],
  stateMap: Record<string, string[]>,
  columns: Record<string, number[]>
): CptTable {
  const states = stateMap[variable];
  const parentCombos =
    parents.length > 0 ? cartesianProduct(parents.map((p) => stateMap[p])) : [[]];
  const rows: CptRow[] = parentCombos.map((combo, idx) => {
    const condition: Record<string, string> = {};
    parents.forEach((p, i) => {
      condition[p] = combo[i];
    });
    const probs: Record<string, number> = {};
    let sum = 0;
    states.forEach((state, sIdx) => {
      const val = round4(columns[state][idx]);
      probs[state] = val;
      sum += val;
    });
    return {
      condition,
      probabilities: probs,
      row_sum: round4(sum),
    };
  });

  const isValid = rows.every((r) => Math.abs(r.row_sum - 1) <= 1e-4);
  return {
    variable,
    parents,
    states,
    row_count: rows.length,
    is_valid: isValid,
    rows,
  };
}

let cachedHealthCpts: CptTable[] | null = null;
let cachedMachineCpts: CptTable[] | null = null;

export function getLocalHealthCpts(): CptResponse {
  if (!cachedHealthCpts) {
    const hrParents = [
      'Age',
      'BloodPressure',
      'Cholesterol',
      'Exercise',
      'FamilyHistory',
      'ChestPain',
    ];
    const combos = cartesianProduct(hrParents.map((p) => HEALTH_STATES[p]));
    const lowArr: number[] = [];
    const highArr: number[] = [];
    for (const [age, bp, chol, ex, fh, cp] of combos) {
      const pHigh = computeHealthRiskHighProb(age, bp, chol, ex, fh, cp);
      highArr.push(pHigh);
      lowArr.push(round4(1 - pHigh));
    }

    cachedHealthCpts = [
      buildSimpleTable('Age', [], HEALTH_STATES, {
        'Below 30': [0.25],
        '30-45': [0.3],
        '46-60': [0.25],
        'Above 60': [0.2],
      }),
      buildSimpleTable('Smoking', [], HEALTH_STATES, {
        No: [0.75],
        Yes: [0.25],
      }),
      buildSimpleTable('Exercise', [], HEALTH_STATES, {
        Regular: [0.35],
        Moderate: [0.4],
        Rarely: [0.25],
      }),
      buildSimpleTable('FamilyHistory', [], HEALTH_STATES, {
        No: [0.7],
        Yes: [0.3],
      }),
      buildSimpleTable('ChestPain', [], HEALTH_STATES, {
        No: [0.85],
        Yes: [0.15],
      }),
      buildSimpleTable('BloodPressure', ['Smoking'], HEALTH_STATES, {
        Normal: [0.65, 0.25],
        Elevated: [0.25, 0.35],
        High: [0.1, 0.4],
      }),
      buildSimpleTable('Cholesterol', ['Smoking'], HEALTH_STATES, {
        Normal: [0.72, 0.38],
        High: [0.28, 0.62],
      }),
      buildSimpleTable('HealthRisk', hrParents, HEALTH_STATES, {
        Low: lowArr,
        High: highArr,
      }),
    ];
  }

  return {
    model: 'Educational Health Risk Bayesian Network',
    validated: cachedHealthCpts.every((t) => t.is_valid),
    cpts: cachedHealthCpts,
  };
}

export function getLocalMachineCpts(): CptResponse {
  if (!cachedMachineCpts) {
    const mfParents = [
      'Temperature',
      'Vibration',
      'Pressure',
      'MachineLoad',
      'MachineAge',
    ];
    const combos = cartesianProduct(mfParents.map((p) => MACHINE_STATES[p]));
    const lowArr: number[] = [];
    const highArr: number[] = [];
    for (const [temp, vib, press, load, age] of combos) {
      const pHigh = computeMachineFailureHighProb(temp, vib, press, load, age);
      highArr.push(pHigh);
      lowArr.push(round4(1 - pHigh));
    }

    cachedMachineCpts = [
      buildSimpleTable('MachineAge', [], MACHINE_STATES, {
        New: [0.3],
        Moderate: [0.45],
        Old: [0.25],
      }),
      buildSimpleTable('MachineLoad', [], MACHINE_STATES, {
        Low: [0.25],
        Medium: [0.5],
        High: [0.25],
      }),
      buildSimpleTable('Vibration', ['MachineAge'], MACHINE_STATES, {
        Normal: [0.75, 0.5, 0.22],
        Moderate: [0.2, 0.35, 0.38],
        High: [0.05, 0.15, 0.4],
      }),
      buildSimpleTable('Temperature', ['MachineLoad'], MACHINE_STATES, {
        Normal: [0.78, 0.52, 0.2],
        Elevated: [0.18, 0.35, 0.42],
        High: [0.04, 0.13, 0.38],
      }),
      buildSimpleTable('Pressure', ['MachineLoad'], MACHINE_STATES, {
        Normal: [0.76, 0.58, 0.28],
        Low: [0.16, 0.2, 0.24],
        High: [0.08, 0.22, 0.48],
      }),
      buildSimpleTable('MachineFailure', mfParents, MACHINE_STATES, {
        Low: lowArr,
        High: highArr,
      }),
    ];
  }

  return {
    model: 'Industry 4.0 Machine Failure Bayesian Network',
    validated: cachedMachineCpts.every((t) => t.is_valid),
    cpts: cachedMachineCpts,
  };
}

export function getLocalHealthNetwork(): NetworkResponse {
  const cpts = getLocalHealthCpts().cpts;
  const nodes: NetworkNode[] = Object.keys(HEALTH_STATES).map((id) => {
    const cpd = cpts.find((c) => c.variable === id);
    return {
      id,
      label: id,
      type: HEALTH_NODE_META[id].type,
      role: HEALTH_NODE_META[id].role,
      description: HEALTH_NODE_META[id].description,
      states: HEALTH_STATES[id],
      parents: HEALTH_EDGES.filter((e) => e.target === id).map((e) => e.source),
      children: HEALTH_EDGES.filter((e) => e.source === id).map((e) => e.target),
      cpd_columns: cpd ? cpd.row_count : 1,
    };
  });
  return { nodes, edges: HEALTH_EDGES, is_valid_dag: true };
}

export function getLocalMachineNetwork(): NetworkResponse {
  const cpts = getLocalMachineCpts().cpts;
  const nodes: NetworkNode[] = Object.keys(MACHINE_STATES).map((id) => {
    const cpd = cpts.find((c) => c.variable === id);
    return {
      id,
      label: id,
      type: MACHINE_NODE_META[id].type,
      role: MACHINE_NODE_META[id].role,
      description: MACHINE_NODE_META[id].description,
      states: MACHINE_STATES[id],
      parents: MACHINE_EDGES.filter((e) => e.target === id).map((e) => e.source),
      children: MACHINE_EDGES.filter((e) => e.source === id).map((e) => e.target),
      cpd_columns: cpd ? cpd.row_count : 1,
    };
  });
  return { nodes, edges: MACHINE_EDGES, is_valid_dag: true };
}

export function validateEvidence(
  evidence: Record<string, string | undefined>,
  allowedVars: readonly string[],
  stateMap: Record<string, string[]>,
  requireAll: boolean
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const key of Object.keys(evidence)) {
    if (!allowedVars.includes(key)) {
      throw new Error(`Unknown evidence variable: ${key}`);
    }
  }
  if (requireAll) {
    const missing = allowedVars.filter((v) => !evidence[v]);
    if (missing.length > 0) {
      throw new Error(`Missing required evidence variables: ${missing.join(', ')}`);
    }
  }
  for (const v of allowedVars) {
    const val = evidence[v];
    if (!val) continue;
    if (!stateMap[v].includes(val)) {
      throw new Error(`Invalid state '${val}' for variable '${v}'.`);
    }
    cleaned[v] = val;
  }
  if (Object.keys(cleaned).length === 0) {
    throw new Error('At least one valid evidence variable must be provided.');
  }
  return cleaned;
}

export function runLocalHealthInference(
  rawEvidence: Record<string, string | undefined>,
  requireAll = true
): InferenceResult {
  const evidence = validateEvidence(rawEvidence, HEALTH_INPUT_VARS, HEALTH_STATES, requireAll);
  const cpts = getLocalHealthCpts().cpts;
  const { lowPct, highPct } = runVariableElimination(cpts, HEALTH_STATES, 'HealthRisk', evidence);

  const classification =
    highPct >= 65 ? 'High Risk' : highPct >= 35 ? 'Moderate Risk' : 'Low Risk';

  const baseline: Record<string, string> = {
    Age: '30-45',
    Smoking: 'No',
    Exercise: 'Moderate',
    BloodPressure: 'Normal',
    Cholesterol: 'Normal',
    FamilyHistory: 'No',
    ChestPain: 'No',
  };

  const factors: ContributingFactor[] = Object.entries(evidence).map(([variable, state]) => {
    const alt = { ...evidence, [variable]: baseline[variable] };
    const { highPct: altHigh } = runVariableElimination(cpts, HEALTH_STATES, 'HealthRisk', alt);
    const delta = round2(highPct - altHigh);

    let impact = 'Baseline';
    let description = `${variable}=${state} is near baseline reference risk.`;
    if (variable === 'Smoking' && 'BloodPressure' in evidence && 'Cholesterol' in evidence) {
      impact = 'Neutral (D-Separated)';
      description =
        'Smoking influences BloodPressure & Cholesterol; when both are observed, HealthRisk is conditionally independent of Smoking.';
    } else if (delta >= 8) {
      impact = 'High Risk Driver';
      description = `${variable}=${state} increases posterior High Risk by +${delta}% compared to ${baseline[variable]}.`;
    } else if (delta > 0.5) {
      impact = 'Moderate Risk Driver';
      description = `${variable}=${state} increases posterior High Risk by +${delta}% compared to ${baseline[variable]}.`;
    } else if (delta <= -2) {
      impact = 'Protective Factor';
      description = `${variable}=${state} reduces posterior High Risk by ${Math.abs(delta)}% compared to ${baseline[variable]}.`;
    }
    return { variable, state, impact, delta_pct: delta, description };
  });

  factors.sort((a, b) => Math.abs(b.delta_pct) - Math.abs(a.delta_pct));

  const observedBpChol = 'BloodPressure' in evidence && 'Cholesterol' in evidence;
  const explanation =
    `Exact posterior inference over the 8-node Health Bayesian Network computed P(HealthRisk='High' | evidence) = ${highPct.toFixed(2)}% ` +
    `and P(HealthRisk='Low' | evidence) = ${lowPct.toFixed(2)}% using Variable Elimination. ` +
    (observedBpChol
      ? 'Because BloodPressure and Cholesterol are directly observed, HealthRisk is conditionally independent (d-separated) from Smoking in this DAG.'
      : 'Unobserved intermediate variables (BloodPressure/Cholesterol) propagate upstream Smoking evidence via marginalization.');

  return {
    query_variable: 'HealthRisk',
    algorithm: 'Variable Elimination',
    model: 'Bayesian Network (Preview Simulation)',
    evidence,
    high_risk_probability: highPct,
    low_risk_probability: lowPct,
    risk_classification: classification,
    contributing_factors: factors,
    explanation,
    disclaimer:
      'Educational Simulation Only: Probabilities are derived from illustrative Conditional Probability Tables and do not constitute medical diagnosis or clinical advice.',
  };
}

export function runLocalHealthWhatIf(
  originalEvidence: Record<string, string | undefined>,
  modifiedEvidence: Record<string, string | undefined>
): WhatIfResult {
  const original = runLocalHealthInference(originalEvidence, false);
  const modified = runLocalHealthInference(modifiedEvidence, false);
  const diff = round2(modified.high_risk_probability - original.high_risk_probability);
  const lowDiff = round2(modified.low_risk_probability - original.low_risk_probability);

  const changedVariables = HEALTH_INPUT_VARS.filter(
    (k) => (original.evidence[k] ?? 'Unobserved') !== (modified.evidence[k] ?? 'Unobserved')
  ).map((k) => ({
    variable: k,
    from: original.evidence[k] ?? 'Unobserved',
    to: modified.evidence[k] ?? 'Unobserved',
  }));

  return {
    original,
    modified,
    probability_difference: diff,
    low_risk_difference: lowDiff,
    changed_variables: changedVariables,
  };
}

export function runLocalMachineInference(
  rawEvidence: Record<string, string | undefined>,
  requireAll = true
): InferenceResult {
  const evidence = validateEvidence(rawEvidence, MACHINE_INPUT_VARS, MACHINE_STATES, requireAll);
  const cpts = getLocalMachineCpts().cpts;
  const { lowPct, highPct } = runVariableElimination(
    cpts,
    MACHINE_STATES,
    'MachineFailure',
    evidence
  );

  const classification =
    highPct >= 65
      ? 'Critical Failure Risk'
      : highPct >= 35
      ? 'Elevated Warning'
      : 'Nominal Operation';

  const baseline: Record<string, string> = {
    Temperature: 'Normal',
    Vibration: 'Normal',
    Pressure: 'Normal',
    MachineLoad: 'Low',
    MachineAge: 'New',
  };

  const factors: ContributingFactor[] = Object.entries(evidence).map(([variable, state]) => {
    const alt = { ...evidence, [variable]: baseline[variable] };
    const { highPct: altHigh } = runVariableElimination(
      cpts,
      MACHINE_STATES,
      'MachineFailure',
      alt
    );
    const delta = round2(highPct - altHigh);

    let impact = 'Nominal';
    let description = `${variable}=${state} operates within nominal reliability margins.`;
    if (delta >= 10) {
      impact = 'Critical Stress Factor';
      description = `${variable}=${state} elevates failure risk by +${delta}% relative to ${baseline[variable]}.`;
    } else if (delta > 0.5) {
      impact = 'Elevated Stress';
      description = `${variable}=${state} adds +${delta}% failure likelihood relative to ${baseline[variable]}.`;
    }
    return { variable, state, impact, delta_pct: delta, description };
  });
  factors.sort((a, b) => Math.abs(b.delta_pct) - Math.abs(a.delta_pct));

  const recommendations: string[] = [];
  if (evidence.Vibration === 'Moderate' || evidence.Vibration === 'High') {
    recommendations.push(
      'Perform laser shaft alignment and inspect spindle/motor bearings for wear.'
    );
  }
  if (evidence.Temperature === 'Elevated' || evidence.Temperature === 'High') {
    recommendations.push(
      'Inspect coolant circulation, heat exchanger fins, and thermal lubrication viscosity.'
    );
  }
  if (evidence.Pressure === 'Low' || evidence.Pressure === 'High') {
    recommendations.push(
      'Check hydraulic relief valves, seals, and line pressure transducers for drift.'
    );
  }
  if (evidence.MachineLoad === 'High') {
    recommendations.push(
      'Throttle duty cycle or redistribute batch load to prevent sustained torque overload.'
    );
  }
  if (evidence.MachineAge === 'Old' && highPct >= 35) {
    recommendations.push(
      'Schedule preventive overhaul window and shorten vibration/thermal telemetry polling interval.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Continue routine predictive maintenance schedule; sensor profile remains within nominal operating bounds.'
    );
  }

  return {
    query_variable: 'MachineFailure',
    algorithm: 'Variable Elimination',
    model: 'Bayesian Network (Preview Simulation)',
    evidence,
    high_risk_probability: highPct,
    low_risk_probability: lowPct,
    risk_classification: classification,
    contributing_factors: factors,
    recommendations,
    explanation: `Exact posterior inference over the 6-node Industry 4.0 Machine Bayesian Network computed P(MachineFailure='High' | sensors) = ${highPct.toFixed(2)}% and P(MachineFailure='Low' | sensors) = ${lowPct.toFixed(2)}% via Variable Elimination.`,
    disclaimer:
      'Reliability Simulation: Conditional probabilities represent illustrative Industry 4.0 predictive maintenance priors.',
  };
}

export function runLocalMachineWhatIf(
  originalEvidence: Record<string, string | undefined>,
  modifiedEvidence: Record<string, string | undefined>
): WhatIfResult {
  const original = runLocalMachineInference(originalEvidence, false);
  const modified = runLocalMachineInference(modifiedEvidence, false);
  const diff = round2(modified.high_risk_probability - original.high_risk_probability);
  const lowDiff = round2(modified.low_risk_probability - original.low_risk_probability);

  const changedVariables = MACHINE_INPUT_VARS.filter(
    (k) => (original.evidence[k] ?? 'Unobserved') !== (modified.evidence[k] ?? 'Unobserved')
  ).map((k) => ({
    variable: k,
    from: original.evidence[k] ?? 'Unobserved',
    to: modified.evidence[k] ?? 'Unobserved',
  }));

  return {
    original,
    modified,
    probability_difference: diff,
    low_risk_difference: lowDiff,
    changed_variables: changedVariables,
  };
}
