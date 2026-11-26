import React from 'react';
import { Menu, Server, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { AppTab, BackendMode } from '../types/bayescare';

interface TopHeaderProps {
  activeTab: AppTab;
  mode: BackendMode;
  backendUrl: string;
  onOpenMobileMenu: () => void;
  onOpenBackendConfig: () => void;
  onQuickNavigateHealth: () => void;
}

const TAB_TITLES: Record<AppTab, { title: string; breadcrumb: string }> = {
  dashboard: {
    title: 'Executive Risk Dashboard',
    breadcrumb: 'BayesCare / Overview & Telemetry',
  },
  health: {
    title: 'Educational Health Risk Analyzer',
    breadcrumb: 'BayesCare / Clinical Simulation / Variable Elimination',
  },
  machine: {
    title: 'Industry 4.0 Machine Failure Predictor',
    breadcrumb: 'BayesCare / Predictive Maintenance / Sensor Inference',
  },
  network: {
    title: 'Bayesian Network DAG Explorer',
    breadcrumb: 'BayesCare / Topology / Directed Acyclic Graphs',
  },
  cpt: {
    title: 'Conditional Probability Tables',
    breadcrumb: 'BayesCare / Model Parameters / CPD Matrices',
  },
  history: {
    title: 'Prediction History & Audit Log',
    breadcrumb: 'BayesCare / Storage / JSON Inference Archive',
  },
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  mode,
  backendUrl,
  onOpenMobileMenu,
  onOpenBackendConfig,
  onQuickNavigateHealth,
}) => {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F5F8FC] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="truncate text-[11px] font-medium text-[#64748B]">
            {meta.breadcrumb}
          </div>
          <h1 className="font-display truncate text-base font-semibold tracking-tight text-[#001632] sm:text-lg">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenBackendConfig}
          title={`Configured backend: ${backendUrl}`}
          className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            mode === 'live'
              ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] hover:bg-[#16A34A]/15'
              : 'border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#0E7490] hover:bg-[#06B6D4]/15'
          }`}
        >
          <Server className="h-3.5 w-3.5 shrink-0" />
          <span>{mode === 'live' ? 'Live Flask API' : 'Preview Demo Mode'}</span>
          <SlidersHorizontal className="h-3 w-3 opacity-75" />
        </button>

        {activeTab !== 'health' && (
          <button
            type="button"
            onClick={onQuickNavigateHealth}
            className="hidden sm:inline-flex h-10 items-center gap-2 rounded-lg bg-[#142B4A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E3A5F] whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#4CD7F6]" />
            <span>New Assessment</span>
          </button>
        )}
      </div>
    </header>
  );
};
