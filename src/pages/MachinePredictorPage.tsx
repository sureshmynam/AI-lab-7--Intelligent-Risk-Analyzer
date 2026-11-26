import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  FileJson,
  Loader2,
  Play,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { PosteriorDoughnutChart } from '../components/Charts';
import { ProbabilityGauge } from '../components/ProbabilityGauge';
import { WhatIfPanel } from '../components/WhatIfPanel';
import { predictMachine } from '../services/apiClient';
import type { BackendMode, InferenceResult, MachineEvidence } from '../types/bayescare';
import { MACHINE_STATES } from '../utils/bayesianEngine';
import {
  downloadPredictionJsonReport,
  downloadPredictionPdfReport,
} from '../utils/reportGenerator';

interface MachinePredictorPageProps {
  mode: BackendMode;
  backendUrl: string;
  onPredictionSaved: () => void;
}

const INITIAL_MACHINE_FORM: MachineEvidence = {
  Temperature: '',
  Vibration: '',
  Pressure: '',
  MachineLoad: '',
  MachineAge: '',
};

const MACHINE_FIELDS: Array<{
  key: keyof MachineEvidence;
  label: string;
  helper: string;
  options: string[];
}> = [
  {
    key: 'Temperature',
    label: 'Thermal Sensor (Temperature)',
    helper: 'Operating temperature zone',
    options: MACHINE_STATES.Temperature,
  },
  {
    key: 'Vibration',
    label: 'Vibration Sensor (RMS)',
    helper: 'Spindle / bearing oscillation',
    options: MACHINE_STATES.Vibration,
  },
  {
    key: 'Pressure',
    label: 'Line Pressure',
    helper: 'Hydraulic / pneumatic bar',
    options: MACHINE_STATES.Pressure,
  },
  {
    key: 'MachineLoad',
    label: 'Machine Load',
    helper: 'Torque / duty utilization',
    options: MACHINE_STATES.MachineLoad,
  },
  {
    key: 'MachineAge',
    label: 'Machine Age',
    helper: 'Equipment lifecycle tier',
    options: MACHINE_STATES.MachineAge,
  },
];

export const MachinePredictorPage: React.FC<MachinePredictorPageProps> = ({
  mode,
  backendUrl,
  onPredictionSaved,
}) => {
  const [form, setForm] = useState<MachineEvidence>(INITIAL_MACHINE_FORM);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof MachineEvidence, string>>
  >({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<InferenceResult | null>(null);

  const handleSelect = (field: keyof MachineEvidence, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const applyPreset = (preset: 'nominal' | 'critical') => {
    setApiError(null);
    setFieldErrors({});
    if (preset === 'critical') {
      setForm({
        Temperature: 'High',
        Vibration: 'High',
        Pressure: 'High',
        MachineLoad: 'High',
        MachineAge: 'Old',
      });
    } else {
      setForm({
        Temperature: 'Normal',
        Vibration: 'Normal',
        Pressure: 'Normal',
        MachineLoad: 'Low',
        MachineAge: 'New',
      });
    }
  };

  const handleReset = () => {
    setForm(INITIAL_MACHINE_FORM);
    setFieldErrors({});
    setApiError(null);
    setResult(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Partial<Record<keyof MachineEvidence, string>> = {};
    for (const f of MACHINE_FIELDS) {
      if (!form[f.key]) {
        errors[f.key] = `Please select ${f.label}.`;
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setApiError('All five sensor and asset telemetry inputs are required.');
      return;
    }

    setLoading(true);
    setApiError(null);
    try {
      const res = await predictMachine({ ...form }, mode, backendUrl);
      setResult(res);
      onPredictionSaved();
    } catch (err) {
      setApiError((err as Error).message || 'Machine failure Bayesian inference failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sensor Input Form */}
        <section className="card-surface p-6 lg:col-span-5" aria-labelledby="machine-form-heading">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div>
              <h2 id="machine-form-heading" className="font-display text-lg font-semibold text-[#001632]">
                Sensor & Asset Telemetry
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Independent 6-node Industry 4.0 predictive maintenance network.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('nominal')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#15803D] hover:border-[#16A34A]/40"
              >
                Nominal Load
              </button>
              <button
                type="button"
                onClick={() => applyPreset('critical')}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#B91C1C] hover:border-[#DC2626]/40"
              >
                Fault Profile
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {MACHINE_FIELDS.map((field) => {
              const value = form[field.key];
              const errMsg = fieldErrors[field.key];
              return (
                <div key={field.key}>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`machine-${field.key}`}
                      className="text-xs font-semibold text-[#111C2D]"
                    >
                      {field.label}
                    </label>
                    <span className="text-[11px] text-[#64748B]">{field.helper}</span>
                  </div>

                  <div
                    id={`machine-${field.key}`}
                    role="group"
                    aria-label={field.label}
                    className="mt-1.5 grid grid-cols-3 gap-2"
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
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Computing Failure Risk...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Predict Machine Failure</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Results Panel */}
        <section className="space-y-6 lg:col-span-7" aria-live="polite">
          {!result && !loading && (
            <div className="card-surface flex min-h-[480px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFEFF] text-[#0891B2]">
                <Cpu className="h-7 w-7" />
              </div>
              <h3 className="font-display mt-4 text-lg font-semibold text-[#001632]">
                Industry 4.0 Predictive Diagnostics
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
                Configure sensor readings for Temperature, Vibration, Pressure, Machine Load, and Asset Age to calculate exact failure probability and actionable maintenance steps.
              </p>
            </div>
          )}

          {loading && (
            <div className="card-surface flex min-h-[480px] flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-10 w-10 animate-spin text-[#2563EB]" />
              <h3 className="font-display mt-4 text-base font-semibold text-[#001632]">
                Running Machine Failure Inference...
              </h3>
              <p className="mt-1 text-xs text-[#64748B]">
                Evaluating posterior distribution over MachineFailure via Variable Elimination.
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono-data font-semibold text-[#2563EB]">
                      {result.prediction_id || 'MCH-INFERENCE'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{result.algorithm}</span>
                  </div>
                  <h2 className="font-display mt-0.5 text-lg font-semibold text-[#001632]">
                    MachineFailure Posterior Diagnostics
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
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#142B4A] px-3.5 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#4CD7F6]" />
                    <span>Download PDF Report</span>
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2]/60 p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#991B1B]">
                    Failure Probability
                  </div>
                  <div className="font-mono-data mt-1 text-3xl font-bold text-[#DC2626]">
                    {result.high_risk_probability.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#16A34A]/20 bg-[#F0FDF4]/70 p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#166534]">
                    Normal Operation Probability
                  </div>
                  <div className="font-mono-data mt-1 text-3xl font-bold text-[#16A34A]">
                    {result.low_risk_probability.toFixed(2)}%
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-4">
                  <ProbabilityGauge
                    highRiskPct={result.high_risk_probability}
                    classification={result.risk_classification}
                    label="Failure Likelihood"
                  />
                </div>
                <div className="rounded-xl border border-[#F1F5F9] bg-white p-4">
                  <PosteriorDoughnutChart
                    highPct={result.high_risk_probability}
                    lowPct={result.low_risk_probability}
                    highLabel="Failure Risk"
                    lowLabel="Normal Operation"
                  />
                </div>
              </div>

              {/* Sensor Evidence Summary */}
              <div className="mt-5 space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Sensor Evidence Summary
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

                {/* Contributing Factors */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Contributing Stress Factors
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
                            f.delta_pct > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                          }`}
                        >
                          {f.delta_pct > 0 ? '+' : ''}
                          {f.delta_pct.toFixed(2)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Maintenance Recommendations */}
                {result.recommendations && result.recommendations.length > 0 && (
                  <div className="rounded-xl border border-[#06B6D4]/30 bg-[#ECFEFF]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.04em] text-[#0E7490]">
                      <Wrench className="h-4 w-4" />
                      <span>Maintenance Recommendations</span>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#111C2D]">
                      {result.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {result && (
        <WhatIfPanel
          domain="machine"
          baselineResult={result}
          variableStates={MACHINE_STATES}
          mode={mode}
          backendUrl={backendUrl}
        />
      )}
    </div>
  );
};
