import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import type { ActivityPoint } from '../types/bayescare';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
);

interface PosteriorDoughnutProps {
  highPct: number;
  lowPct: number;
  highLabel: string;
  lowLabel: string;
}

export const PosteriorDoughnutChart: React.FC<PosteriorDoughnutProps> = ({
  highPct,
  lowPct,
  highLabel,
  lowLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels: [highLabel, lowLabel],
        datasets: [
          {
            data: [highPct, lowPct],
            backgroundColor: ['#DC2626', '#16A34A'],
            borderColor: '#FFFFFF',
            borderWidth: 3,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 200 },
        cutout: '68%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 16,
              color: '#1E293B',
              font: { family: 'Inter', size: 12, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${Number(ctx.raw).toFixed(2)}%`,
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [highPct, lowPct, highLabel, lowLabel]);

  return (
    <div className="h-[220px] w-full">
      <canvas ref={canvasRef} aria-label="Posterior Probability Doughnut Chart" />
    </div>
  );
};

interface BeforeAfterChartProps {
  originalHigh: number;
  originalLow: number;
  updatedHigh: number;
  updatedLow: number;
  highLabel: string;
  lowLabel: string;
}

export const BeforeAfterBarChart: React.FC<BeforeAfterChartProps> = ({
  originalHigh,
  originalLow,
  updatedHigh,
  updatedLow,
  highLabel,
  lowLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: [highLabel, lowLabel],
        datasets: [
          {
            label: 'Original Scenario',
            data: [originalHigh, originalLow],
            backgroundColor: '#94A3B8',
            borderRadius: 6,
            barPercentage: 0.55,
          },
          {
            label: 'Modified What-If',
            data: [updatedHigh, updatedLow],
            backgroundColor: '#2563EB',
            borderRadius: 6,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              callback: (v) => `${v}%`,
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
            },
            grid: { color: '#F1F5F9' },
          },
          x: {
            ticks: {
              color: '#1E293B',
              font: { family: 'Inter', size: 12, weight: 600 },
            },
            grid: { display: false },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 16,
              color: '#1E293B',
              font: { family: 'Inter', size: 12, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.raw).toFixed(2)}%`,
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [originalHigh, originalLow, updatedHigh, updatedLow, highLabel, lowLabel]);

  return (
    <div className="h-[240px] w-full">
      <canvas ref={canvasRef} aria-label="What-If Before and After Probability Comparison" />
    </div>
  );
};

export const RiskDistributionChart: React.FC<{
  high: number;
  moderate: number;
  low: number;
}> = ({ high, moderate, low }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels: ['High / Critical', 'Moderate / Warning', 'Low / Nominal'],
        datasets: [
          {
            data: [high, moderate, low],
            backgroundColor: ['#DC2626', '#F59E0B', '#16A34A'],
            borderColor: '#FFFFFF',
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 14,
              color: '#1E293B',
              font: { family: 'Inter', size: 12, weight: 500 },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [high, moderate, low]);

  return (
    <div className="h-[230px] w-full">
      <canvas ref={canvasRef} aria-label="Risk Classification Distribution Chart" />
    </div>
  );
};

export const ActivityChart: React.FC<{ series: ActivityPoint[] }> = ({ series }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: series.map((s) => s.date),
        datasets: [
          {
            label: 'Health Risk',
            data: series.map((s) => s.health),
            backgroundColor: '#2563EB',
            borderRadius: 5,
          },
          {
            label: 'Machine Failure',
            data: series.map((s) => s.machine),
            backgroundColor: '#06B6D4',
            borderRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
            },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
            },
            grid: { color: '#F1F5F9' },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 14,
              color: '#1E293B',
              font: { family: 'Inter', size: 12, weight: 500 },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [series]);

  return (
    <div className="h-[230px] w-full">
      <canvas ref={canvasRef} aria-label="Prediction Activity Chart" />
    </div>
  );
};
