import React from 'react';
import {
  Activity,
  Cpu,
  GitFork,
  History,
  LayoutDashboard,
  ShieldAlert,
  Table2,
  X,
} from 'lucide-react';
import type { AppTab, BackendMode } from '../types/bayescare';

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  mode: BackendMode;
  onOpenConfig: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Analytics Overview',
    icon: LayoutDashboard,
  },
  {
    id: 'health',
    label: 'Health Risk Analyzer',
    subtitle: '8-Node Clinical DAG',
    icon: Activity,
  },
  {
    id: 'machine',
    label: 'Machine Failure Predictor',
    subtitle: 'Industry 4.0 Telemetry',
    icon: Cpu,
  },
  {
    id: 'network',
    label: 'Bayesian Network DAG',
    subtitle: 'Interactive Topology',
    icon: GitFork,
  },
  {
    id: 'cpt',
    label: 'Conditional Probability Tables',
    subtitle: 'CPD Matrix Inspector',
    icon: Table2,
  },
  {
    id: 'history',
    label: 'Prediction History',
    subtitle: 'Persisted Inference Log',
    icon: History,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  mode,
  onOpenConfig,
}) => {
  const handleSelect = (id: AppTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#001632]/40 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-[#E2E8F0] bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary Sidebar"
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#F1F5F9] px-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#142B4A] text-white shadow-sm">
              <GitFork className="h-4 w-4 text-[#4CD7F6]" />
            </div>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-[#001632] whitespace-nowrap">
                BayesCare
              </span>
              <span className="block text-[11px] font-medium text-[#64748B] whitespace-nowrap">
                Intelligent Risk Analyzer
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111C2D] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
            Inference Modules
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isActive
                    ? 'bg-[#142B4A] text-white shadow-sm'
                    : 'text-[#1E293B] hover:bg-[#F0F3FF] hover:text-[#001632]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-[#4CD7F6]'
                      : 'text-[#64748B] group-hover:text-[#2563EB]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold leading-tight">
                    {item.label}
                  </div>
                  <div
                    className={`truncate text-[11px] leading-tight mt-0.5 ${
                      isActive ? 'text-[#B2C7EE]' : 'text-[#64748B]'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Footer Info & Engine Mode */}
        <div className="border-t border-[#F1F5F9] p-4 space-y-3">
          <button
            type="button"
            onClick={onOpenConfig}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F5F8FC] px-3 py-2.5 text-left transition-colors hover:border-[#2563EB]/40 hover:bg-[#F0F3FF]"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
              <span>Inference Engine</span>
              <span className="text-[#2563EB]">Configure</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-[#111C2D]">
              {mode === 'live'
                ? 'Live Flask + pgmpy API'
                : 'Preview Demo Mode (Local BN)'}
            </div>
          </button>

          <div className="flex items-start gap-2 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2.5 text-[11px] leading-relaxed text-[#92400E]">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>
              Educational probabilistic simulation only. Not a clinical medical diagnosis.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
