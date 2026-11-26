import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { PosteriorDoughnutChart } from '../components/Charts';
import { ProbabilityGauge } from '../components/ProbabilityGauge';
import { WhatIfPanel } from '../components/WhatIfPanel';
import { predictHealth } from '../services/apiClient';
import type { BackendMode, HealthEvidence, InferenceResult } from '../types/bayescare';
import { HEALTH_STATES } from '../utils/bayesianEngine';
import {
  downloadPredictionJsonReport,
  downloadPredictionPdfReport,
} from '../utils/reportGenerator';

interface HealthAnalyzerPageProps {
  mode: BackendMode;
  backendUrl: string;
  onPredictionSaved: () => void;
}

const INITIAL_FORM: HealthEvidence = {
  Age: '',
  Smoking: '',
  Exercise: '',
  BloodPressure: '',
  Cholesterol: '',
  FamilyHistory: '',
  ChestPain: '',
};

const HEALTH_FIELDS: Array<{
  key: keyof HealthEvidence;
  label: string;
  helper: string;
  options: string[];
}> = [
  {
    key: 'Age',
    label: 'Age Group',
    helper: 'Patient age bracket',
    options: HEALTH_STATES.Age,
  },
  {
    key: 'Smoking',
    label: 'Smoking Status',
    helper: 'Influences BP & Cholesterol',
    options: HEALTH_STATES.Smoking,
  },
  {
    key: 'Exercise',
    label: 'Exercise Frequency',
    helper: 'Weekly physical activity',
    options: HEALTH_STATES.Exercise,
  },
  {
    key: 'BloodPressure',
    label: 'Blood Pressure',
    helper: 'Arterial pressure level',
    options: HEALTH_STATES.BloodPressure,
  },
  {
    key: 'Cholesterol',
    label: 'Cholesterol Level',
    helper: 'Serum lipid category',
    options: HEALTH_STATES.Cholesterol,
  },
  {
    key: 'FamilyHistory',
    label: 'Family History',
    helper: 'Hereditary cardiovascular risk',
    options: HEALTH_STATES.FamilyHistory,
  },
  {
    key: 'ChestPain',
    label: 'Chest Pain',
    helper: 'Symptomatic angina indicator',
    options: HEALTH_STATES.ChestPain,
  },
];

export const HealthAnalyzerPage: React.FC<HealthAnalyzerPageProps> = ({
  mode,
  backendUrl,
  onPredictionSaved,
}) => {
  const [form, setForm] = useState<HealthEvidence>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof HealthEvidence, string>>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<InferenceResult | null>(null);

  const handleSelect = (field: keyof HealthEvidence, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const applyPreset = (preset: 'high' | 'low') => {
    setApiError(null);
    setFieldErrors({});
    if (preset === 'high') {
      setForm({
        Age: 'Above 60',
        Smoking: 'Yes',
        Exercise: 'Rarely',
        BloodPressure: 'High',
        Cholesterol: 'High',
        FamilyHistory: 'Yes',
        ChestPain: 'Yes',
      });
    } else {
      setForm({
        Age: '30-45',
        Smoking: 'No',
        Exercise: 'Regular',
        BloodPressure: 'Normal',
        Cholesterol: 'Normal',
        FamilyHistory: 'No',
        ChestPain: 'No',
      });
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setApiError(null);
    setResult(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Partial<Record<keyof HealthEvidence, string>> = {};
    for (const f of HEALTH_FIELDS) {
      if (!form[f.key]) {
        errors[f.key] = `Please select ${f.label}.`;
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setApiError('All seven clinical evidence variables are required before running inference.');
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const payload: Record<string, string> = { ...form };
      const res = await predictHealth(payload, mode, backendUrl);
      setResult(res);
      onPredictionSaved();
    } catch (err) {
      setApiError((err as Error).message || 'Health Bayesian inference request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 7-Variable Assessment Form */}
        <section className="card-surface p-6 lg:col-span-5" aria-labelledby="health-form-heading">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div>
              <h2 id="health-form-heading" className="font-display text-lg font-semibold text-[#001632]">
                Clinical Evidence Input
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Supply all 7 patient observation nodes for Variable Elimination.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('low')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#15803D] hover:border-[#16A34A]/40"
              >
                Low Risk Preset
              </button>
              <button
                type="button"
                onClick={() => applyPreset('high')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#B91C1C] hover:border-[#DC2626]/40"
              >
                High Risk Preset
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {HEALTH_FIELDS.map((field) => {
              const value = form[field.key];
              const errMsg = fieldErrors[field.key];
              return (
                <div key={field.key}>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`health-${field.key}`}
                      className="text-xs font-semibold text-[#111C2D]"
                    >
                      {field.label}
                    </label>
                    <span className="text-[11px] text-[#64748B]">{field.helper}</span>
                  </div>

                  {field.options.length <= 3 ? (
                    <div
                      id={`health-${field.key}`}
                      role="group"
                      aria-label={field.label}
                      className={`mt-1.5 grid gap-2 ${
                        field.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                      }`}
                    >
                      {field.options.map((opt) => {
                        const selected = value === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelect(field.key, opt)}
                            aria-pressed={selected}
                            className={`h-9 rounded-lg border px-2 text-xs font-semibold transition-all ${
                              selected
                                ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                                : errMsg
                                ? 'border-[#DC2626]/50 bg-white text-[#1E293B] hover:bg-[#F5F8FC]'
                                : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#2563EB]/40 hover:bg-[#F5F8FC]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <select
                      id={`health-${field.key}`}
                      value={value}
                      onChange={(e) => handleSelect(field.key, e.target.value)}
                      className={`mt-1.5 h-10 w-full rounded-lg border bg-white px-3 text-xs font-semibold text-[#111C2D] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 ${
                        errMsg
                          ? 'border-[#DC2626]'
                          : 'border-[#E2E8F0] focus:border-[#2563EB]'
                      }`}
                    >
                      <option value="">Select {field.label}...</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}

                  {errMsg && (
                    <p className="mt-1 text-[11px] font-medium text-[#DC2626]">{errMsg}</p>
                  )}
                </div>
              );
            })}

            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <div className="flex items-center gap-3 border-t border-[#F1F5F9] pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#142B4A] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1E3A5F] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#4CD7F6]" />
                    <span>Running Variable Elimination...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#4CD7F6]" />
                    <span>Run Health Risk Inference</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right: Posterior Results Panel */}
        <section className="space-y-6 lg:col-span-7" aria-live="polite">
          {!result && !loading && (
            <div className="card-surface flex min-h-[520px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F3FF] text-[#2563EB]">
                <Activity className="h-7 w-7" />
              </div>
              <h3 className="font-display mt-4 text-lg font-semibold text-[#001632]">
                Ready for Probabilistic Inference
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
                Select values for all 7 health variables on the left (or choose a quick preset) and click <span className="font-semibold text-[#1E293B]">Run Health Risk Inference</span> to compute exact posterior probabilities via Variable Elimination.
              </p>
              <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 text-left">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[11px] font-semibold text-[#64748B]">Query</div>
                  <div className="font-mono-data mt-0.5 text-xs font-semibold text-[#001632]">
                    HealthRisk
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[11px] font-semibold text-[#64748B]">Algorithm</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#001632]">
                    Var. Elimination
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[11px] font-semibold text-[#64748B]">Model</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#001632]">
                    8-Node DAG
                  </div>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="card-surface flex min-h-[520px] flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-10 w-10 animate-spin text-[#2563EB]" />
              <h3 className="font-display mt-4 text-base font-semibold text-[#001632]">
                Computing Posterior Distribution...
              </h3>
              <p className="mt-1 text-xs text-[#64748B]">
                Multiplying CPD factors and marginalizing hidden nodes via Variable Elimination.
              </p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Posterior Summary & Charts */}
              <div className="card-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-mono-data font-semibold text-[#2563EB]">
                        {result.prediction_id || 'INFERENCE-RESULT'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{result.algorithm}</span>
                    </div>
                    <h2 className="font-display mt-0.5 text-lg font-semibold text-[#001632]">
                      Posterior HealthRisk Distribution
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadPredictionJsonReport(result)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
                    >
                      <FileJson className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPredictionPdfReport(result)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PDF Report</span>
                    </button>
                  </div>
                </div>

                {/* Probability KPIs */}
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2]/60 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#991B1B]">
                      High Risk Probability
                    </div>
                    <div className="font-mono-data mt-1 text-3xl font-bold text-[#DC2626]">
                      {result.high_risk_probability.toFixed(2)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#16A34A]/20 bg-[#F0FDF4]/70 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#166534]">
                      Low Risk Probability
                    </div>
                    <div className="font-mono-data mt-1 text-3xl font-bold text-[#16A34A]">
                      {result.low_risk_probability.toFixed(2)}%
                    </div>
                  </div>
                </div>

                {/* Gauge + Doughnut */}
                <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                  <div className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-4">
                    <ProbabilityGauge
                      highRiskPct={result.high_risk_probability}
                      classification={result.risk_classification}
                      label="High Risk Posterior"
                    />
                  </div>
                  <div className="rounded-xl border border-[#F1F5F9] bg-white p-4">
                    <PosteriorDoughnutChart
                      highPct={result.high_risk_probability}
                      lowPct={result.low_risk_probability}
                      highLabel="High Risk"
                      lowLabel="Low Risk"
                    />
                  </div>
                </div>

                {/* Inference Metadata */}
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F5F8FC] p-4 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B]">Query Variable</div>
                    <div className="font-mono-data mt-0.5 text-xs font-semibold text-[#001632]">
                      {result.query_variable}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B]">Algorithm</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#001632]">
                      {result.algorithm}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B]">Model</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#001632]">
                      Bayesian Network
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B]">Total Check</div>
                    <div className="font-mono-data mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {(result.high_risk_probability + result.low_risk_probability).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Evidence Summary & Explanation */}
                <div className="mt-5 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Evidence Summary (7 Observed Variables)
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Object.entries(result.evidence).map(([k, v]) => (
                        <div
                          key={k}
                          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
                        >
                          <span className="text-[#64748B]">{k}: </span>
                          <span className="font-semibold text-[#001632]">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Inference Explanation
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
                      {result.explanation}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Contributing Factors (Counterfactual Sensitivity)
                    </h3>
                    <div className="mt-2 space-y-2">
                      {result.contributing_factors.map((f) => (
                        <div
                          key={f.variable}
                          className="flex flex-col justify-between gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#001632]">
                              {f.variable} = {f.state}{' '}
                              <span className="ml-1.5 text-[11px] font-medium text-[#2563EB]">
                                ({f.impact})
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">{f.description}</p>
                          </div>
                          <span
                            className={`font-mono-data shrink-0 text-xs font-bold ${
                              f.delta_pct > 0
                                ? 'text-[#DC2626]'
                                : f.delta_pct < 0
                                ? 'text-[#16A34A]'
                                : 'text-[#64748B]'
                            }`}
                          >
                            {f.delta_pct > 0 ? '+' : ''}
                            {f.delta_pct.toFixed(2)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Educational Disclaimer */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <span>{result.disclaimer}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* What-If Scenario Analysis (Visible once a baseline prediction exists) */}
      {result && (
        <WhatIfPanel
          domain="health"
          baselineResult={result}
          variableStates={HEALTH_STATES}
          mode={mode}
          backendUrl={backendUrl}
        />
      )}
    </div>
  );
};
