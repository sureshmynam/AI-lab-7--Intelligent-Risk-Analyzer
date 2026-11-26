import React from 'react';

interface ProbabilityGaugeProps {
  highRiskPct: number;
  classification: string;
  label?: string;
}

export const ProbabilityGauge: React.FC<ProbabilityGaugeProps> = ({
  highRiskPct,
  classification,
  label = 'Posterior Risk',
}) => {
  const clamped = Math.max(0, Math.min(100, highRiskPct));
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 65 ? '#DC2626' : clamped >= 35 ? '#F59E0B' : '#16A34A';
  const badgeClasses =
    clamped >= 65
      ? 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25'
      : clamped >= 35
      ? 'bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/30'
      : 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25';

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative h-[138px] w-[236px]">
        <svg viewBox="0 0 236 138" className="h-full w-full" aria-label={`${label}: ${clamped.toFixed(1)}%`}>
          {/* Track */}
          <path
            d="M 34 110 A 84 84 0 0 1 202 110"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Progress Arc */}
          <path
            d="M 34 110 A 84 84 0 0 1 202 110"
            fill="none"
            stroke={strokeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1), stroke 200ms ease' }}
          />
          {/* Scale Endpoints */}
          <text x="20" y="130" fontSize="10" fill="#64748B" className="font-mono-data">
            0%
          </text>
          <text x="196" y="130" fontSize="10" fill="#64748B" className="font-mono-data">
            100%
          </text>
        </svg>

        <div className="absolute inset-x-0 bottom-5 flex flex-col items-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
            {label}
          </span>
          <span className="font-mono-data text-3xl font-bold tracking-tight text-[#001632]">
            {clamped.toFixed(1)}%
          </span>
        </div>
      </div>

      <span
        className={`mt-1 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeClasses}`}
      >
        {classification}
      </span>
    </div>
  );
};
