import { jsPDF } from 'jspdf';
import type { InferenceResult } from '../types/bayescare';

export function downloadPredictionPdfReport(
  result: InferenceResult,
  predictionId?: string,
  timestamp?: string
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const pid = predictionId || result.prediction_id || 'BC-SIM-LOCAL';
  const dateStr = new Date(timestamp || result.timestamp || Date.now()).toLocaleString();
  const isHealth = result.query_variable === 'HealthRisk';

  // Header Banner
  doc.setFillColor(20, 43, 74); // #142B4A
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('BayesCare – Intelligent Risk Analyzer', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(178, 199, 238);
  doc.text(
    isHealth
      ? 'Educational Health Risk Probabilistic Assessment Report'
      : 'Industry 4.0 Machine Failure Predictive Maintenance Report',
    margin,
    58
  );

  doc.setFontSize(9);
  doc.text(`Prediction ID: ${pid}`, pageWidth - margin, 38, { align: 'right' });
  doc.text(`Generated: ${dateStr}`, pageWidth - margin, 56, { align: 'right' });

  y = 114;

  // Risk Summary Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(245, 248, 252);
  doc.roundedRect(margin, y, contentWidth, 78, 8, 8, 'FD');

  doc.setTextColor(17, 28, 45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Classification: ${result.risk_classification}`, margin + 16, y + 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Query Variable: ${result.query_variable}   |   Algorithm: ${result.algorithm}   |   Model: ${result.model}`,
    margin + 16,
    y + 42
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(220, 38, 38);
  doc.text(
    `${isHealth ? 'High Risk' : 'Failure Risk'}: ${result.high_risk_probability.toFixed(2)}%`,
    margin + 16,
    y + 62
  );
  doc.setTextColor(22, 163, 74);
  doc.text(
    `${isHealth ? 'Low Risk' : 'Normal Operation'}: ${result.low_risk_probability.toFixed(2)}%`,
    margin + 210,
    y + 62
  );

  y += 102;

  // Submitted Evidence Table
  doc.setTextColor(20, 43, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Submitted Evidence Observations', margin, y);
  y += 14;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;

  doc.setFontSize(10);
  const entries = Object.entries(result.evidence);
  entries.forEach(([key, val], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(margin, y - 12, contentWidth, 18, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(key, margin + 8, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(37, 99, 235);
    doc.text(String(val), margin + 200, y);
    y += 20;
  });

  y += 12;

  // Contributing Factors
  if (result.contributing_factors?.length) {
    doc.setTextColor(20, 43, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Key Contributing Factors (Counterfactual Sensitivity)', margin, y);
    y += 16;

    doc.setFontSize(9.5);
    result.contributing_factors.slice(0, 6).forEach((factor) => {
      if (y > 730) {
        doc.addPage();
        y = 48;
      }
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 28, 45);
      const sign = factor.delta_pct > 0 ? '+' : '';
      doc.text(
        `${factor.variable} = ${factor.state} (${factor.impact}, ${sign}${factor.delta_pct}%)`,
        margin + 8,
        y
      );
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const wrapped = doc.splitTextToSize(factor.description, contentWidth - 16);
      doc.text(wrapped, margin + 8, y);
      y += wrapped.length * 12 + 6;
    });
  }

  // Recommendations (Machine Failure)
  if (result.recommendations?.length) {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    y += 8;
    doc.setTextColor(20, 43, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Predictive Maintenance Recommendations', margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    result.recommendations.forEach((rec, i) => {
      const lines = doc.splitTextToSize(`${i + 1}. ${rec}`, contentWidth - 12);
      doc.text(lines, margin + 8, y);
      y += lines.length * 13 + 4;
    });
  }

  // Inference Explanation
  if (y > 680) {
    doc.addPage();
    y = 48;
  }
  y += 10;
  doc.setTextColor(20, 43, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Bayesian Inference Explanation', margin, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const explLines = doc.splitTextToSize(result.explanation, contentWidth);
  doc.text(explLines, margin, y);
  y += explLines.length * 13 + 18;

  // Disclaimer Box
  if (y > 740) {
    doc.addPage();
    y = 48;
  }
  doc.setDrawColor(245, 158, 11);
  doc.setFillColor(255, 251, 235);
  const discLines = doc.splitTextToSize(result.disclaimer, contentWidth - 24);
  const boxHeight = discLines.length * 12 + 22;
  doc.roundedRect(margin, y, contentWidth, boxHeight, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  doc.text('DISCLAIMER', margin + 12, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.text(discLines, margin + 12, y + 28);

  doc.save(`BayesCare_Report_${pid}.pdf`);
}

export function downloadPredictionJsonReport(
  result: InferenceResult,
  predictionId?: string,
  timestamp?: string
): void {
  const pid = predictionId || result.prediction_id || 'BC-SIM-LOCAL';
  const payload = {
    application: 'BayesCare – Intelligent Risk Analyzer',
    prediction_id: pid,
    generated_at: timestamp || result.timestamp || new Date().toISOString(),
    ...result,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `BayesCare_Report_${pid}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
