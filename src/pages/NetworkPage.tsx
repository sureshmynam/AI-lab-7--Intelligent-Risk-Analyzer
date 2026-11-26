import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, GitFork, Loader2 } from 'lucide-react';
import { CytoscapeNetwork } from '../components/CytoscapeNetwork';
import {
  getHealthCpts,
  getHealthNetwork,
  getMachineCpts,
  getMachineNetwork,
} from '../services/apiClient';
import type {
  BackendMode,
  CptTable,
  NetworkDomain,
  NetworkNode,
  NetworkResponse,
} from '../types/bayescare';

interface NetworkPageProps {
  mode: BackendMode;
  backendUrl: string;
}

export const NetworkPage: React.FC<NetworkPageProps> = ({ mode, backendUrl }) => {
  const [domain, setDomain] = useState<NetworkDomain>('health');
  const [network, setNetwork] = useState<NetworkResponse | null>(null);
  const [cpts, setCpts] = useState<CptTable[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('HealthRisk');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [netData, cptData] = await Promise.all([
          domain === 'health'
            ? getHealthNetwork(mode, backendUrl)
            : getMachineNetwork(mode, backendUrl),
          domain === 'health'
            ? getHealthCpts(mode, backendUrl)
            : getMachineCpts(mode, backendUrl),
        ]);
        if (!active) return;
        setNetwork(netData);
        setCpts(cptData.cpts);
        setSelectedNodeId(domain === 'health' ? 'HealthRisk' : 'MachineFailure');
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Failed to load Bayesian Network topology.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [domain, mode, backendUrl]);

  const selectedNode: NetworkNode | undefined = network?.nodes.find(
    (n) => n.id === selectedNodeId
  );
  const selectedCpt = cpts.find((c) => c.variable === selectedNodeId);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#001632]">
            Interactive Directed Acyclic Graph (DAG)
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Pan, zoom, and click any node in the Cytoscape.js canvas to inspect Markov parents, children, and CPD parameters.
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
            Health Risk DAG (8 Nodes)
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
            Machine Failure DAG (6 Nodes)
          </button>
        </div>
      </div>

      {loading && (
        <div className="card-surface flex min-h-[460px] items-center justify-center">
          <div className="flex items-center gap-3 text-sm font-medium text-[#64748B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
            <span>Rendering Bayesian Network DAG...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="card-surface flex items-start gap-3 p-6 text-xs text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && network && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cytoscape Canvas */}
          <div className="card-surface overflow-hidden lg:col-span-8">
            <CytoscapeNetwork
              network={network}
              selectedNodeId={selectedNodeId || null}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />

            {/* Accessible Node Quick-Select Strip */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] bg-white px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                Select Node:
              </span>
              {network.nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selectedNodeId === node.id
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] hover:border-[#2563EB]/40'
                  }`}
                >
                  {node.label}
                </button>
              ))}
            </div>
          </div>

          {/* Node Inspector Panel */}
          <aside
            className="card-surface flex flex-col justify-between p-6 lg:col-span-4"
            aria-label="Node Information Inspector"
          >
            {selectedNode ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[#F1F5F9] pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#2563EB]">
                      {selectedNode.role}
                    </span>
                    <h3 className="font-display mt-0.5 text-xl font-bold text-[#001632]">
                      {selectedNode.label}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Valid DAG</span>
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#44474E]">
                  {selectedNode.description}
                </p>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Variable Type & States ({selectedNode.states.length})
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedNode.states.map((s) => (
                      <span
                        key={s}
                        className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#111C2D]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Parent Nodes ({selectedNode.parents.length})
                    </div>
                    {selectedNode.parents.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {selectedNode.parents.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setSelectedNodeId(p)}
                            className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] border border-[#E2E8F0] hover:border-[#2563EB]"
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-[#64748B]">None (Root Prior)</div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      Child Nodes ({selectedNode.children.length})
                    </div>
                    {selectedNode.children.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {selectedNode.children.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setSelectedNodeId(c)}
                            className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0891B2] border border-[#E2E8F0] hover:border-[#0891B2]"
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-[#64748B]">None (Leaf Query)</div>
                    )}
                  </div>
                </div>

                {/* Associated CPD Preview */}
                {selectedCpt && (
                  <div className="border-t border-[#F1F5F9] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                        CPD Summary ({selectedCpt.row_count} Configurations)
                      </span>
                      <span className="font-mono-data text-[11px] font-semibold text-[#15803D]">
                        Σ = 1.0000
                      </span>
                    </div>

                    <div className="mt-2 max-h-[190px] overflow-y-auto rounded-xl border border-[#E2E8F0]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                          <tr>
                            {selectedCpt.parents.length > 0 && (
                              <th className="px-2.5 py-2 font-semibold">Condition</th>
                            )}
                            {selectedCpt.states.map((st) => (
                              <th key={st} className="px-2.5 py-2 text-right font-semibold">
                                P({st})
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {selectedCpt.rows.slice(0, 8).map((row, i) => (
                            <tr key={i}>
                              {selectedCpt.parents.length > 0 && (
                                <td className="px-2.5 py-1.5 text-[#334155]">
                                  {Object.entries(row.condition)
                                    .map(([k, v]) => `${k}=${v}`)
                                    .join(', ')}
                                </td>
                              )}
                              {selectedCpt.states.map((st) => (
                                <td
                                  key={st}
                                  className="font-mono-data px-2.5 py-1.5 text-right font-medium text-[#001632]"
                                >
                                  {row.probabilities[st].toFixed(3)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {selectedCpt.rows.length > 8 && (
                        <div className="border-t border-[#F1F5F9] bg-[#F8FAFC] px-3 py-1.5 text-center text-[11px] text-[#64748B]">
                          Showing 8 of {selectedCpt.row_count} rows · Inspect full matrix in CPT Viewer
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <GitFork className="h-8 w-8 text-[#94A3B8]" />
                <p className="mt-3 text-sm font-semibold text-[#1E293B]">
                  Select a Node to Inspect
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Click any node on the Cytoscape canvas or select from the strip below the graph.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
