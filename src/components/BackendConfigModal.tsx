import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Server, Terminal, X, RefreshCw } from 'lucide-react';
import { checkBackendHealth, saveBackendUrl } from '../services/apiClient';
import type { BackendMode } from '../types/bayescare';

interface BackendConfigModalProps {
  open: boolean;
  mode: BackendMode;
  backendUrl: string;
  onClose: () => void;
  onApplyConfig: (newUrl: string, newMode: BackendMode) => void;
}

export const BackendConfigModal: React.FC<BackendConfigModalProps> = ({
  open,
  mode,
  backendUrl,
  onClose,
  onApplyConfig,
}) => {
  const [urlInput, setUrlInput] = useState(backendUrl);
  const [selectedMode, setSelectedMode] = useState<BackendMode>(mode);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!open) return null;

  const handleTestConnection = async () => {
    const cleanUrl = urlInput.trim().replace(/\/+$/, '');
    setTesting(true);
    setTestResult(null);
    try {
      const health = await checkBackendHealth(cleanUrl);
      setTestResult({
        ok: true,
        message: `Connected to ${health.service}. Health DAG: ${
          health.models_validated.health_network ? 'Validated' : 'Invalid'
        }, Machine DAG: ${
          health.models_validated.machine_network ? 'Validated' : 'Invalid'
        }.`,
      });
      setSelectedMode('live');
    } catch (err) {
      setTestResult({
        ok: false,
        message: `Could not reach ${cleanUrl}/api/health (${
          (err as Error).message
        }). Start Flask locally or use Preview Demo Mode.`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveBackendUrl(urlInput);
    onApplyConfig(saved, selectedMode);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001632]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backend-config-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0F3FF] text-[#2563EB]">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 id="backend-config-title" className="font-display text-base font-semibold text-[#001632]">
                Backend Connection & Inference Mode
              </h2>
              <p className="text-xs text-[#64748B]">
                Configure your Python Flask + pgmpy REST API endpoint
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backend configuration"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111C2D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="backend-url-input"
              className="block text-xs font-semibold uppercase tracking-[0.03em] text-[#44474E]"
            >
              Flask Backend Base URL
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="backend-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://localhost:5000"
                required
                className="font-mono-data h-10 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                <span>{testing ? 'Testing...' : 'Test /api/health'}</span>
              </button>
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                testResult.ok
                  ? 'border-[#16A34A]/30 bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#F59E0B]/40 bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold uppercase tracking-[0.03em] text-[#44474E]">
              Execution Mode
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedMode('live')}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  selectedMode === 'live'
                    ? 'border-[#2563EB] bg-[#F0F3FF] ring-2 ring-[#2563EB]/15'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="text-xs font-bold text-[#001632]">Live Flask + pgmpy API</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Calls Flask REST endpoints directly and persists history to backend/data/predictions.json.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('demo')}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  selectedMode === 'demo'
                    ? 'border-[#06B6D4] bg-[#ECFEFF] ring-2 ring-[#06B6D4]/20'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="text-xs font-bold text-[#001632]">Preview Demo Mode</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Runs exact local Variable Elimination over identical CPTs when Flask is offline.
                </p>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F8FC] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#142B4A]">
              <Terminal className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Run Python Flask Backend Locally</span>
            </div>
            <pre className="font-mono-data mt-2 overflow-x-auto text-[11px] leading-relaxed text-[#334155]">
              {`cd backend\npip install -r requirements.txt\npython app.py`}
            </pre>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#F1F5F9] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#142B4A] px-5 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
            >
              Apply Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
