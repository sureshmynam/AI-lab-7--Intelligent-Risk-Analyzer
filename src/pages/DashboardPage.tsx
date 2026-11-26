import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Eye,
  GitFork,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { ActivityChart, RiskDistributionChart } from '../components/Charts';
import { PredictionDetailModal } from '../components/PredictionDetailModal';
import { getDashboardStats } from '../services/apiClient';
import type {
  AppTab,
  BackendMode,
  DashboardStats,
  PredictionRecord,
} from '../types/bayescare';

interface DashboardPageProps {
  mode: BackendMode;
  backendUrl: string;
  refreshToken: number;
  onNavigate: (tab: AppTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  mode,
  backendUrl,
  refreshToken,
  onNavigate,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats(mode, backendUrl);
      setStats(data);
    } catch (err) {
      setError((err as Error).message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [mode, backendUrl, refreshToken]);

  if (loading && !stats) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-[#64748B]">
          <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
          <span>Loading probabilistic analytics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-surface p-6">
        <div className="flex items-start gap-3 text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">
            <h2 className="font-display text-base font-semibold">
              Unable to Load Dashboard Telemetry
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">{error}</p>
            <button
              type="button"
              onClick={loadStats}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const s = stats!;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              Total Predictions
            </span>
            <Layers className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div className="font-mono-data mt-2 text-3xl font-bold text-[#001632]">
            {s.total_predictions}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            <span className="font-mono-data font-medium text-[#1E293B]">{s.health_count}</span>{' '}
            Health ·{' '}
            <span className="font-mono-data font-medium text-[#1E293B]">{s.machine_count}</span>{' '}
            Machine
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              High Risk Predictions
            </span>
            <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
          </div>
          <div className="font-mono-data mt-2 text-3xl font-bold text-[#DC2626]">
            {s.high_risk_predictions}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Posterior probability {'≥'} 65%
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              Low Risk Predictions
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
          </div>
          <div className="font-mono-data mt-2 text-3xl font-bold text-[#16A34A]">
            {s.low_risk_predictions}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Posterior probability {'<'} 35%
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              Average Risk Prob.
            </span>
            <BarChart3 className="h-4 w-4 text-[#0891B2]" />
          </div>
          <div className="font-mono-data mt-2 text-3xl font-bold text-[#001632]">
            {s.average_risk_probability.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Mean posterior across stored runs
          </div>
        </div>
      </div>

      {/* Dual Module Launchpad */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card-surface card-surface-hover flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F3FF] text-[#2563EB]">
                <Activity className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-[#64748B]">
                8 Nodes · Variable Elimination
              </span>
            </div>
            <h2 className="font-display mt-4 text-lg font-semibold text-[#001632]">
              Educational Health Risk Analyzer
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#44474E]">
              Evaluate posterior cardiovascular risk over Age, Smoking, Exercise, Blood Pressure, Cholesterol, Family History, and Chest Pain with What-If counterfactuals.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('health')}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
            >
              <span>Open Health Analyzer</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('network')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <GitFork className="h-3.5 w-3.5" />
              <span>Inspect DAG</span>
            </button>
          </div>
        </div>

        <div className="card-surface card-surface-hover flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFEFF] text-[#0891B2]">
                <Cpu className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-[#64748B]">
                6 Nodes · Predictive Maintenance
              </span>
            </div>
            <h2 className="font-display mt-4 text-lg font-semibold text-[#001632]">
              Industry 4.0 Machine Failure Predictor
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#44474E]">
              Compute equipment failure likelihood from Temperature, Vibration, Line Pressure, Machine Load, and Asset Age with automated maintenance guidance.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('machine')}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <span>Open Machine Predictor</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cpt')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <span>View CPT Matrices</span>
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="font-display text-base font-semibold text-[#001632]">
              Risk Distribution
            </h3>
            <span className="text-xs text-[#64748B]">All stored inferences</span>
          </div>
          <div className="mt-4">
            {s.total_predictions > 0 ? (
              <RiskDistributionChart
                high={s.risk_distribution.High}
                moderate={s.risk_distribution.Moderate}
                low={s.risk_distribution.Low}
              />
            ) : (
              <div className="flex h-[230px] items-center justify-center text-xs text-[#64748B]">
                Run a Health or Machine prediction to populate distribution analytics.
              </div>
            )}
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="font-display text-base font-semibold text-[#001632]">
              Prediction Activity by Domain
            </h3>
            <span className="text-xs text-[#64748B]">Daily inference volume</span>
          </div>
          <div className="mt-4">
            {s.activity_series.length > 0 ? (
              <ActivityChart series={s.activity_series} />
            ) : (
              <div className="flex h-[230px] items-center justify-center text-xs text-[#64748B]">
                No prediction activity recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Predictions Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] px-6 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#001632]">
              Recent Predictions
            </h3>
            <p className="text-xs text-[#64748B]">
              Latest Variable Elimination evaluations persisted to history
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            View All History
          </button>
        </div>

        {s.recent_predictions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#1E293B]">
              No predictions recorded yet.
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Submit a Health Risk or Machine Failure evaluation to view real-time analytics here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('health')}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
            >
              <span>Run First Prediction</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                <tr>
                  <th className="px-6 py-3">Prediction ID</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3 text-right">High / Failure</th>
                  <th className="px-4 py-3 text-right">Low / Nominal</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {s.recent_predictions.map((rec) => {
                  const isHigh = rec.high_risk_probability >= 65;
                  const isMod =
                    rec.high_risk_probability >= 35 && rec.high_risk_probability < 65;
                  return (
                    <tr key={rec.id} className="hover:bg-[#F8FAFC]/80">
                      <td className="font-mono-data px-6 py-3.5 font-semibold text-[#001632]">
                        {rec.id}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#1E293B]">
                        {rec.prediction_type}
                      </td>
                      <td className="font-mono-data px-4 py-3.5 text-[#64748B]">
                        {new Date(rec.timestamp).toLocaleString()}
                      </td>
                      <td
                        className={`font-mono-data px-4 py-3.5 text-right font-semibold ${
                          isHigh
                            ? 'text-[#DC2626]'
                            : isMod
                            ? 'text-[#B45309]'
                            : 'text-[#16A34A]'
                        }`}
                      >
                        {rec.high_risk_probability.toFixed(2)}%
                      </td>
                      <td className="font-mono-data px-4 py-3.5 text-right font-medium text-[#15803D]">
                        {rec.low_risk_probability.toFixed(2)}%
                      </td>
                      <td className="px-4 py-3.5">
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
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          aria-label={`View details for ${rec.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB]"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
