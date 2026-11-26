import React from 'react';
import { Download, FileJson, X } from 'lucide-react';
import type { InferenceResult, PredictionRecord } from '../types/bayescare';
import {
  downloadPredictionJsonReport,
  downloadPredictionPdfReport,
} from '../utils/reportGenerator';

interface PredictionDetailModalProps {
  record: PredictionRecord | null;
  onClose: () => void;
}

export const PredictionDetailModal: React.FC<PredictionDetailModalProps> = ({
  record,
  onClose,
}) => {
  if (!record) return null;

  const resultPayload: InferenceResult = {
    prediction_id: record.id,
    timestamp: record.timestamp,
    query_variable: record.query_variable,
    algorithm: record.algorithm,
    model: 'Bayesian Network',
    evidence: record.evidence,
    high_risk_probability: record.high_risk_probability,
    low_risk_probability: record.low_risk_probability,
    risk_classification: record.risk_classification,
    contributing_factors: record.contributing_factors || [],
    recommendations: record.recommendations,
    explanation: record.explanation,
    disclaimer:
      record.prediction_type === 'Health Risk'
        ? 'Educational Simulation Only: Probabilities are illustrative assumptions, not a medical diagnosis.'
        : 'Reliability Simulation: Illustrative Industry 4.0 predictive maintenance model.',
  };

  const isHigh = record.high_risk_probability >= 65;
  const isMod = record.high_risk_probability >= 35 && record.high_risk_probability < 65;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001632]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#F1F5F9] bg-white px-6 py-4">
          <div>
            <div className="font-mono-data text-xs font-semibold text-[#2563EB]">
              {record.id}
            </div>
            <h2 id="detail-modal-title" className="font-display text-lg font-semibold text-[#001632]">
              {record.prediction_type} Inference Record
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prediction details"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111C2D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                High / Failure Risk
              </div>
              <div
                className={`font-mono-data mt-1 text-2xl font-bold ${
                  isHigh ? 'text-[#DC2626]' : isMod ? 'text-[#D97706]' : 'text-[#16A34A]'
                }`}
              >
                {record.high_risk_probability.toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                Low / Nominal Prob.
              </div>
              <div className="font-mono-data mt-1 text-2xl font-bold text-[#16A34A]">
                {record.low_risk_probability.toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                Classification
              </div>
              <div className="mt-1.5 text-sm font-bold text-[#001632]">
                {record.risk_classification}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B]">
                {new Date(record.timestamp).toLocaleString()}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              Submitted Evidence ({record.query_variable} via {record.algorithm})
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(record.evidence).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                >
                  <div className="text-[11px] text-[#64748B]">{k}</div>
                  <div className="text-xs font-semibold text-[#111C2D]">{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              Inference Explanation
            </h3>
            <p className="mt-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F8FC] p-3.5 text-xs leading-relaxed text-[#334155]">
              {record.explanation}
            </p>
          </div>

          {record.recommendations && record.recommendations.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                Maintenance Recommendations
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#1E293B]">
                {record.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#F1F5F9] pt-4">
            <button
              type="button"
              onClick={() =>
                downloadPredictionJsonReport(resultPayload, record.id, record.timestamp)
              }
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
            >
              <FileJson className="h-4 w-4 text-[#2563EB]" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPredictionPdfReport(resultPayload, record.id, record.timestamp)
              }
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
            >
              <Download className="h-4 w-4 text-[#4CD7F6]" />
              <span>Download PDF Report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
