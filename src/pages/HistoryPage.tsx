import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PredictionDetailModal } from '../components/PredictionDetailModal';
import {
  clearDemoHistory,
  getHistory,
  seedDemoHistory,
} from '../services/apiClient';
import type {
  AppTab,
  BackendMode,
  InferenceResult,
  PredictionRecord,
} from '../types/bayescare';
import { downloadPredictionPdfReport } from '../utils/reportGenerator';

interface HistoryPageProps {
  mode: BackendMode;
  backendUrl: string;
  refreshToken: number;
  onHistoryChanged: () => void;
  onNavigate: (tab: AppTab) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  mode,
  backendUrl,
  refreshToken,
  onHistoryChanged,
  onNavigate,
}) => {
  const [records, setRecords] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'Health Risk' | 'Machine Failure'>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'moderate' | 'low'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getHistory(mode, backendUrl);
      setRecords(list);
    } catch (err) {
      setError((err as Error).message || 'Failed to load prediction history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [mode, backendUrl, refreshToken]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((rec) => {
      if (typeFilter !== 'all' && rec.prediction_type !== typeFilter) return false;
      if (riskFilter === 'high' && rec.high_risk_probability < 65) return false;
      if (
        riskFilter === 'moderate' &&
        (rec.high_risk_probability < 35 || rec.high_risk_probability >= 65)
      ) {
        return false;
      }
      if (riskFilter === 'low' && rec.high_risk_probability >= 35) return false;

      if (q) {
        const evidenceText = Object.entries(rec.evidence)
          .map(([k, v]) => `${k} ${v}`)
          .join(' ')
          .toLowerCase();
        const hay = `${rec.id} ${rec.prediction_type} ${rec.risk_classification} ${evidenceText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'newest') return b.timestamp.localeCompare(a.timestamp);
      if (sortOrder === 'oldest') return a.timestamp.localeCompare(b.timestamp);
      if (sortOrder === 'highest') return b.high_risk_probability - a.high_risk_probability;
      return a.high_risk_probability - b.high_risk_probability;
    });
  }, [records, search, typeFilter, riskFilter, sortOrder]);

  const handleClearDemo = () => {
    clearDemoHistory();
    onHistoryChanged();
    loadHistory();
  };

  const handleSeedDemo = () => {
    seedDemoHistory();
    onHistoryChanged();
    loadHistory();
  };

  const handleDownloadPdf = (rec: PredictionRecord) => {
    const payload: InferenceResult = {
      prediction_id: rec.id,
      timestamp: rec.timestamp,
      query_variable: rec.query_variable,
      algorithm: rec.algorithm,
      model: 'Bayesian Network',
      evidence: rec.evidence,
      high_risk_probability: rec.high_risk_probability,
      low_risk_probability: rec.low_risk_probability,
      risk_classification: rec.risk_classification,
      contributing_factors: rec.contributing_factors || [],
      recommendations: rec.recommendations,
      explanation: rec.explanation,
      disclaimer:
        rec.prediction_type === 'Health Risk'
          ? 'Educational Simulation Only: Probabilities are illustrative assumptions, not a medical diagnosis.'
          : 'Reliability Simulation: Illustrative Industry 4.0 predictive maintenance model.',
    };
    downloadPredictionPdfReport(payload, rec.id, rec.timestamp);
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="card-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#001632]">
              Prediction History Archive
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {mode === 'live'
                ? 'Persisted to backend/data/predictions.json across server restarts.'
                : 'Preview Demo Mode persists assessments in browser storage across reloads.'}
            </p>
          </div>

          {mode === 'demo' && (
            <div className="flex items-center gap-2">
              {records.length === 0 ? (
                <button
                  type="button"
                  onClick={handleSeedDemo}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2563EB]/30 bg-[#F0F3FF] px-3 text-xs font-semibold text-[#2563EB] hover:bg-[#DBEAFE]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Load Sample Records</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClearDemo}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#64748B] hover:border-[#DC2626]/40 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Demo History</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, evidence, or risk..."
              aria-label="Search prediction history"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-8 pr-3 text-xs text-[#111C2D] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            aria-label="Filter by prediction module"
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="all">All Modules</option>
            <option value="Health Risk">Health Risk Only</option>
            <option value="Machine Failure">Machine Failure Only</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
            aria-label="Filter by risk level"
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="all">All Risk Levels</option>
            <option value="high">High Risk (≥ 65%)</option>
            <option value="moderate">Moderate Risk (35%–64%)</option>
            <option value="low">Low Risk (&lt; 35%)</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
            aria-label="Sort prediction history"
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="highest">Sort: Highest Risk %</option>
            <option value="lowest">Sort: Lowest Risk %</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="card-surface overflow-hidden">
        {loading && (
          <div className="flex min-h-[260px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#2563EB]" />
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 p-6 text-xs text-[#B91C1C]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && records.length === 0 && (
          <div className="p-12 text-center">
            <h3 className="font-display text-base font-semibold text-[#001632]">
              No Prediction History Yet
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              Run an assessment in the Health Risk Analyzer or Machine Failure Predictor to persist results here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('health')}
                className="inline-flex h-9 items-center rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
              >
                Run Health Assessment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('machine')}
                className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
              >
                Run Machine Prediction
              </button>
            </div>
          </div>
        )}

        {!loading && !error && records.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Prediction ID</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Date & Time</th>
                  <th className="px-3 py-3">Evidence Snapshot</th>
                  <th className="px-3 py-3 text-right">High Risk</th>
                  <th className="px-3 py-3 text-right">Low Risk</th>
                  <th className="px-3 py-3">Classification</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((rec) => {
                  const isHigh = rec.high_risk_probability >= 65;
                  const isMod =
                    rec.high_risk_probability >= 35 && rec.high_risk_probability < 65;
                  const evidencePreview = Object.entries(rec.evidence)
                    .slice(0, 3)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ');
                  const compactDate = new Date(rec.timestamp).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <tr key={rec.id} className="hover:bg-[#F8FAFC]/80">
                      <td className="font-mono-data px-4 py-3 font-semibold text-[#001632] whitespace-nowrap">
                        {rec.id}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#1E293B] whitespace-nowrap">
                        {rec.prediction_type}
                      </td>
                      <td className="font-mono-data px-3 py-3 text-[#64748B] whitespace-nowrap">
                        {compactDate}
                      </td>
                      <td
                        title={Object.entries(rec.evidence)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(', ')}
                        className="max-w-[170px] truncate px-3 py-3 text-[#44474E]"
                      >
                        {evidencePreview}
                      </td>
                      <td
                        className={`font-mono-data px-3 py-3 text-right font-semibold whitespace-nowrap ${
                          isHigh
                            ? 'text-[#DC2626]'
                            : isMod
                            ? 'text-[#B45309]'
                            : 'text-[#16A34A]'
                        }`}
                      >
                        {rec.high_risk_probability.toFixed(2)}%
                      </td>
                      <td className="font-mono-data px-3 py-3 text-right font-medium text-[#15803D] whitespace-nowrap">
                        {rec.low_risk_probability.toFixed(2)}%
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isHigh
                              ? 'bg-[#DC2626]/10 text-[#B91C1C]'
                              : isMod
                              ? 'bg-[#F59E0B]/15 text-[#B45309]'
                              : 'bg-[#16A34A]/10 text-[#15803D]'
                          }`}
                        >
                          {rec.risk_classification}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            aria-label={`View details for ${rec.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB]"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(rec)}
                            aria-label={`Download PDF report for ${rec.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1E293B] hover:border-[#142B4A] hover:text-[#142B4A]"
                          >
                            <Download className="h-3 w-3" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-xs text-[#64748B]">
                      No predictions match the active search or filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PredictionDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
};
