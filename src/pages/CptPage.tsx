import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Search } from 'lucide-react';
import { getHealthCpts, getMachineCpts } from '../services/apiClient';
import type { BackendMode, CptResponse, NetworkDomain } from '../types/bayescare';

interface CptPageProps {
  mode: BackendMode;
  backendUrl: string;
}

export const CptPage: React.FC<CptPageProps> = ({ mode, backendUrl }) => {
  const [domain, setDomain] = useState<NetworkDomain>('health');
  const [cptData, setCptData] = useState<CptResponse | null>(null);
  const [selectedVar, setSelectedVar] = useState<string>('HealthRisk');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res =
          domain === 'health'
            ? await getHealthCpts(mode, backendUrl)
            : await getMachineCpts(mode, backendUrl);
        if (!active) return;
        setCptData(res);
        setSelectedVar(domain === 'health' ? 'HealthRisk' : 'MachineFailure');
        setSearchQuery('');
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Failed to load Conditional Probability Tables.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [domain, mode, backendUrl]);

  const activeTable = useMemo(() => {
    if (!cptData) return null;
    return cptData.cpts.find((t) => t.variable === selectedVar) || cptData.cpts[0];
  }, [cptData, selectedVar]);

  const filteredRows = useMemo(() => {
    if (!activeTable) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeTable.rows;
    return activeTable.rows.filter((row) => {
      const condText = Object.entries(row.condition)
        .map(([k, v]) => `${k}=${v} ${v}`)
        .join(' ')
        .toLowerCase();
      return condText.includes(q);
    });
  }, [activeTable, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#001632]">
            Conditional Probability Tables (CPTs)
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Inspect the exact pgmpy / Variable Elimination parameter matrices with row-sum normalization checks.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#F0F3FF] p-1">
          <button
            type="button"
            onClick={() => setDomain('health')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              domain === 'health'
                ? 'bg-[#142B4A] text-white shadow-sm'
                : 'text-[#44474E] hover:text-[#001632]'
            }`}
          >
            Health Risk CPTs
          </button>
          <button
            type="button"
            onClick={() => setDomain('machine')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              domain === 'machine'
                ? 'bg-[#142B4A] text-white shadow-sm'
                : 'text-[#44474E] hover:text-[#001632]'
            }`}
          >
            Machine Failure CPTs
          </button>
        </div>
      </div>

      {loading && (
        <div className="card-surface flex min-h-[380px] items-center justify-center">
          <div className="flex items-center gap-3 text-sm font-medium text-[#64748B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
            <span>Loading CPT matrices...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="card-surface flex items-start gap-3 p-6 text-xs text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && cptData && activeTable && (
        <div className="card-surface overflow-hidden">
          {/* Variable Selector & Search */}
          <div className="flex flex-col gap-4 border-b border-[#F1F5F9] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="cpt-var-select" className="sr-only">
                Select Variable
              </label>
              <select
                id="cpt-var-select"
                value={activeTable.variable}
                onChange={(e) => {
                  setSelectedVar(e.target.value);
                  setSearchQuery('');
                }}
                className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#001632] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 sm:hidden"
              >
                {cptData.cpts.map((t) => (
                  <option key={t.variable} value={t.variable}>
                    {t.variable} ({t.row_count} rows)
                  </option>
                ))}
              </select>

              <div className="hidden flex-wrap gap-1.5 sm:flex">
                {cptData.cpts.map((t) => (
                  <button
                    key={t.variable}
                    type="button"
                    onClick={() => {
                      setSelectedVar(t.variable);
                      setSearchQuery('');
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTable.variable === t.variable
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] hover:border-[#2563EB]/40'
                    }`}
                  >
                    {t.variable}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter parent states (e.g. High, Yes)..."
                  aria-label="Filter conditional probability rows"
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white pl-8 pr-3 text-xs text-[#111C2D] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-3 py-1 text-[11px] font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {activeTable.is_valid ? 'Validated: All Rows Sum to 1.000' : 'Invalid Sum'}
                </span>
              </div>
            </div>
          </div>

          {/* Metadata Strip */}
          <div className="flex flex-wrap items-center gap-4 border-b border-[#F1F5F9] bg-[#F8FAFC] px-5 py-3 text-xs text-[#44474E]">
            <div>
              <span className="font-semibold text-[#001632]">Variable:</span>{' '}
              <span className="font-mono-data">{activeTable.variable}</span>
            </div>
            <span aria-hidden="true">·</span>
            <div>
              <span className="font-semibold text-[#001632]">Parents:</span>{' '}
              {activeTable.parents.length > 0 ? (
                <span className="font-mono-data">{activeTable.parents.join(', ')}</span>
              ) : (
                'None (Marginal Prior)'
              )}
            </div>
            <span aria-hidden="true">·</span>
            <div>
              <span className="font-semibold text-[#001632]">Showing:</span>{' '}
              <span className="font-mono-data">
                {filteredRows.length} / {activeTable.row_count}
              </span>{' '}
              rows
            </div>
          </div>

          {/* Scrollable CPT Table */}
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B] shadow-[0_1px_0_0_#E2E8F0]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  {activeTable.parents.map((p) => (
                    <th key={p} className="px-4 py-3 whitespace-nowrap">
                      {p}
                    </th>
                  ))}
                  {activeTable.states.map((s) => (
                    <th key={s} className="px-4 py-3 text-right whitespace-nowrap">
                      P({activeTable.variable}={s})
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right whitespace-nowrap">Row Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F5F8FC]/80">
                    <td className="font-mono-data px-4 py-2.5 text-[#94A3B8]">{idx + 1}</td>
                    {activeTable.parents.map((p) => (
                      <td key={p} className="px-4 py-2.5 font-medium text-[#1E293B] whitespace-nowrap">
                        {row.condition[p]}
                      </td>
                    ))}
                    {activeTable.states.map((s) => {
                      const prob = row.probabilities[s];
                      const pct = Math.round(prob * 100);
                      const isHighCol = s === 'High';
                      return (
                        <td key={s} className="px-4 py-2.5 text-right">
                          <div className="relative inline-flex min-w-[84px] items-center justify-end overflow-hidden rounded px-2 py-0.5">
                            <div
                              className={`absolute inset-y-0 left-0 rounded ${
                                isHighCol ? 'bg-[#DC2626]/12' : 'bg-[#2563EB]/12'
                              }`}
                              style={{ width: `${pct}%` }}
                              aria-hidden="true"
                            />
                            <span className="font-mono-data relative z-10 font-semibold text-[#001632]">
                              {prob.toFixed(4)}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                    <td className="font-mono-data px-4 py-2.5 text-right font-semibold text-[#15803D]">
                      {row.row_sum.toFixed(4)}
                    </td>
                  </tr>
                ))}

                {filteredRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={activeTable.parents.length + activeTable.states.length + 2}
                      className="px-6 py-10 text-center text-xs text-[#64748B]"
                    >
                      No CPT rows matched "{searchQuery}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
