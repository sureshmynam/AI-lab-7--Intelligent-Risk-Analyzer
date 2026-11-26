import React, { useEffect, useState } from 'react';
import { ArrowRight, GitCompare, Loader2, RotateCcw } from 'lucide-react';
import { whatIfHealth, whatIfMachine } from '../services/apiClient';
import type { BackendMode, InferenceResult, WhatIfResult } from '../types/bayescare';
import { BeforeAfterBarChart } from './Charts';

interface WhatIfPanelProps {
  domain: 'health' | 'machine';
  baselineResult: InferenceResult;
  variableStates: Record<string, string[]>;
  mode: BackendMode;
  backendUrl: string;
}

export const WhatIfPanel: React.FC<WhatIfPanelProps> = ({
  domain,
  baselineResult,
  variableStates,
  mode,
  backendUrl,
}) => {
  const [modifiedEvidence, setModifiedEvidence] = useState<Record<string, string>>(
    baselineResult.evidence
  );
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setModifiedEvidence(baselineResult.evidence);
    setWhatIfResult(null);
    setError(null);
  }, [baselineResult]);

  const inputKeys = Object.keys(variableStates).filter(
    (k) => k !== 'HealthRisk' && k !== 'MachineFailure'
  );

  const handleStateChange = (variable: string, value: string) => {
    setModifiedEvidence((prev) => {
      const next = { ...prev };
      if (value === '') {
        delete next[variable];
      } else {
        next[variable] = value;
      }
      return next;
    });
  };

  const handleRunWhatIf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.keys(modifiedEvidence).length === 0) {
      setError('Select at least one evidence variable to run What-If inference.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res =
        domain === 'health'
          ? await whatIfHealth(baselineResult.evidence, modifiedEvidence, mode, backendUrl)
          : await whatIfMachine(baselineResult.evidence, modifiedEvidence, mode, backendUrl);
      setWhatIfResult(res);
    } catch (err) {
      setError((err as Error).message || 'What-If inference failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setModifiedEvidence(baselineResult.evidence);
    setWhatIfResult(null);
    setError(null);
  };

  const highLabel = domain === 'health' ? 'High Risk' : 'Failure Risk';
  const lowLabel = domain === 'health' ? 'Low Risk' : 'Normal Operation';

  return (
    <section className="card-surface p-6" aria-labelledby="what-if-heading">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-[#2563EB]" />
            <h3 id="what-if-heading" className="font-display text-lg font-semibold text-[#001632]">
              What-If Counterfactual Scenario Analysis
            </h3>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Modify any evidence state (or set intermediate nodes to Unobserved to watch upstream propagation) and re-run Variable Elimination.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] hover:bg-[#F5F8FC]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset to Original</span>
        </button>
      </div>

      <form onSubmit={handleRunWhatIf} className="mt-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {inputKeys.map((variable) => {
            const origVal = baselineResult.evidence[variable] ?? '';
            const curVal = modifiedEvidence[variable] ?? '';
            const changed = origVal !== curVal;
            const isIntermediate =
              (domain === 'health' &&
                (variable === 'BloodPressure' || variable === 'Cholesterol')) ||
              (domain === 'machine' &&
                (variable === 'Temperature' ||
                  variable === 'Vibration' ||
                  variable === 'Pressure'));

            return (
              <div
                key={variable}
                className={`rounded-xl border p-3 transition-colors ${
                  changed
                    ? 'border-[#2563EB] bg-[#F0F3FF]/60'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`whatif-${variable}`}
                    className="text-xs font-semibold text-[#111C2D]"
                  >
                    {variable}
                  </label>
                  {changed && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">
                      Modified
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B]">
                  Original: <span className="font-medium text-[#1E293B]">{origVal || 'Unobserved'}</span>
                </div>
                <select
                  id={`whatif-${variable}`}
                  value={curVal}
                  onChange={(e) => handleStateChange(variable, e.target.value)}
                  className="mt-2 h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#111C2D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                >
                  {isIntermediate && <option value="">Unobserved (Marginalize)</option>}
                  {variableStates[variable].map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Recomputing Posterior...</span>
              </>
            ) : (
              <>
                <GitCompare className="h-4 w-4" />
                <span>Run What-If Inference</span>
              </>
            )}
          </button>
        </div>
      </form>

      {whatIfResult && (
        <div className="mt-6 border-t border-[#F1F5F9] pt-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Original {highLabel}
                  </div>
                  <div className="font-mono-data mt-1 text-2xl font-bold text-[#1E293B]">
                    {whatIfResult.original.high_risk_probability.toFixed(2)}%
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">
                    {lowLabel}:{' '}
                    <span className="font-mono-data font-semibold">
                      {whatIfResult.original.low_risk_probability.toFixed(2)}%
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#2563EB]/30 bg-[#F0F3FF]/50 p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#2563EB]">
                    Updated {highLabel}
                  </div>
                  <div className="font-mono-data mt-1 text-2xl font-bold text-[#001632]">
                    {whatIfResult.modified.high_risk_probability.toFixed(2)}%
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">
                    {lowLabel}:{' '}
                    <span className="font-mono-data font-semibold">
                      {whatIfResult.modified.low_risk_probability.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="text-xs font-semibold text-[#64748B]">
                  Probability Difference ({highLabel})
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span
                    className={`font-mono-data text-2xl font-bold ${
                      whatIfResult.probability_difference < 0
                        ? 'text-[#16A34A]'
                        : whatIfResult.probability_difference > 0
                        ? 'text-[#DC2626]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {whatIfResult.probability_difference > 0 ? '+' : ''}
                    {whatIfResult.probability_difference.toFixed(2)}%
                  </span>
                  <span className="text-xs text-[#64748B]">
                    ({whatIfResult.modified.risk_classification})
                  </span>
                </div>

                {whatIfResult.changed_variables.length > 0 ? (
                  <div className="mt-3 space-y-1.5 border-t border-[#F1F5F9] pt-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Changed Evidence
                    </div>
                    {whatIfResult.changed_variables.map((chg) => (
                      <div
                        key={chg.variable}
                        className="flex items-center justify-between text-xs text-[#1E293B]"
                      >
                        <span className="font-medium">{chg.variable}</span>
                        <span className="inline-flex items-center gap-1.5 font-mono-data">
                          <span className="text-[#64748B]">{chg.from}</span>
                          <ArrowRight className="h-3 w-3 text-[#2563EB]" />
                          <span className="font-semibold text-[#2563EB]">{chg.to}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#64748B]">
                    No evidence variables were modified from the baseline scenario.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 lg:col-span-7">
              <div className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                Before & After Posterior Distribution
              </div>
              <BeforeAfterBarChart
                originalHigh={whatIfResult.original.high_risk_probability}
                originalLow={whatIfResult.original.low_risk_probability}
                updatedHigh={whatIfResult.modified.high_risk_probability}
                updatedLow={whatIfResult.modified.low_risk_probability}
                highLabel={highLabel}
                lowLabel={lowLabel}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
