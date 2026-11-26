import { useCallback, useEffect, useState } from 'react';
import { Info, SlidersHorizontal } from 'lucide-react';
import { BackendConfigModal } from './components/BackendConfigModal';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { CptPage } from './pages/CptPage';
import { DashboardPage } from './pages/DashboardPage';
import { HealthAnalyzerPage } from './pages/HealthAnalyzerPage';
import { HistoryPage } from './pages/HistoryPage';
import { MachinePredictorPage } from './pages/MachinePredictorPage';
import { NetworkPage } from './pages/NetworkPage';
import { checkBackendHealth, getDefaultBackendUrl } from './services/apiClient';
import type { AppTab, BackendMode } from './types/bayescare';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backendUrl, setBackendUrl] = useState<string>(() => getDefaultBackendUrl());
  const [mode, setMode] = useState<BackendMode>('demo');
  const [configOpen, setConfigOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  // Probe Flask backend on initial load; switch to Live Flask API automatically if reachable
  useEffect(() => {
    let active = true;
    checkBackendHealth(backendUrl)
      .then(() => {
        if (active) setMode('live');
      })
      .catch(() => {
        if (active) setMode('demo');
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePredictionSaved = useCallback(() => {
    setRefreshToken((t) => t + 1);
  }, []);

  const handleApplyConfig = (newUrl: string, newMode: BackendMode) => {
    setBackendUrl(newUrl);
    setMode(newMode);
    setRefreshToken((t) => t + 1);
  };

  return (
    <div className="flex min-h-screen bg-[#F5F8FC] text-[#111C2D]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        mode={mode}
        onOpenConfig={() => setConfigOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          activeTab={activeTab}
          mode={mode}
          backendUrl={backendUrl}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenBackendConfig={() => setConfigOpen(true)}
          onQuickNavigateHealth={() => setActiveTab('health')}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* Clearly labeled Preview Demo Mode banner when Flask backend is not connected */}
          {mode === 'demo' && (
            <div className="mb-6 flex flex-col gap-2.5 rounded-xl border border-[#06B6D4]/30 bg-[#ECFEFF]/70 px-4 py-2.5 text-xs text-[#0E7490] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-[#0891B2]" />
                <span className="truncate sm:whitespace-normal">
                  <strong className="font-semibold text-[#001632]">Preview Demo Mode:</strong>{' '}
                  Flask backend ({backendUrl}) offline — running exact local Variable Elimination over identical CPTs.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setConfigOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#0891B2]/30 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0E7490] hover:bg-[#F0FDFA] sm:self-auto whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Connect Flask API</span>
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              mode={mode}
              backendUrl={backendUrl}
              refreshToken={refreshToken}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'health' && (
            <HealthAnalyzerPage
              mode={mode}
              backendUrl={backendUrl}
              onPredictionSaved={handlePredictionSaved}
            />
          )}

          {activeTab === 'machine' && (
            <MachinePredictorPage
              mode={mode}
              backendUrl={backendUrl}
              onPredictionSaved={handlePredictionSaved}
            />
          )}

          {activeTab === 'network' && (
            <NetworkPage mode={mode} backendUrl={backendUrl} />
          )}

          {activeTab === 'cpt' && (
            <CptPage mode={mode} backendUrl={backendUrl} />
          )}

          {activeTab === 'history' && (
            <HistoryPage
              mode={mode}
              backendUrl={backendUrl}
              refreshToken={refreshToken}
              onHistoryChanged={handlePredictionSaved}
              onNavigate={setActiveTab}
            />
          )}
        </main>
      </div>

      <BackendConfigModal
        open={configOpen}
        mode={mode}
        backendUrl={backendUrl}
        onClose={() => setConfigOpen(false)}
        onApplyConfig={handleApplyConfig}
      />
    </div>
  );
}
