import React, { useEffect, useRef } from 'react';
import cytoscape, { Core } from 'cytoscape';
import { Maximize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { NetworkNode, NetworkResponse } from '../types/bayescare';

interface CytoscapeNetworkProps {
  network: NetworkResponse;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

// Deterministic layered coordinates for clean readable DAG hierarchy
const PRESET_POSITIONS: Record<string, { x: number; y: number }> = {
  // Health Risk 8-Node DAG
  Smoking: { x: 140, y: 90 },
  Age: { x: 320, y: 90 },
  Exercise: { x: 500, y: 90 },
  FamilyHistory: { x: 670, y: 90 },
  ChestPain: { x: 840, y: 90 },
  BloodPressure: { x: 90, y: 240 },
  Cholesterol: { x: 240, y: 240 },
  HealthRisk: { x: 480, y: 400 },

  // Machine Failure 6-Node DAG
  MachineAge: { x: 210, y: 90 },
  MachineLoad: { x: 590, y: 90 },
  Vibration: { x: 170, y: 245 },
  Temperature: { x: 470, y: 245 },
  Pressure: { x: 710, y: 245 },
  MachineFailure: { x: 450, y: 405 },
};

export const CytoscapeNetwork: React.FC<CytoscapeNetworkProps> = ({
  network,
  selectedNodeId,
  onSelectNode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    if (!containerRef.current) return;

    const elements = [
      ...network.nodes.map((node: NetworkNode) => ({
        data: {
          id: node.id,
          label: node.label,
          nodeType: node.type,
        },
        position: PRESET_POSITIONS[node.id] || { x: 300, y: 200 },
      })),
      ...network.edges.map((edge, idx) => ({
        data: {
          id: `e-${idx}-${edge.source}-${edge.target}`,
          source: edge.source,
          target: edge.target,
        },
      })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      layout: { name: 'preset' },
      minZoom: 0.45,
      maxZoom: 2.2,
      wheelSensitivity: 0.2,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-family': 'Plus Jakarta Sans, Inter, sans-serif',
            'font-size': '13px',
            'font-weight': 600,
            color: '#FFFFFF',
            width: 140,
            height: 48,
            shape: 'round-rectangle',
            'border-width': 2,
            'border-color': '#FFFFFF',
            'background-color': '#2563EB',
            'text-wrap': 'wrap',
            'text-max-width': '125px',
          },
        },
        {
          selector: 'node[nodeType = "evidence"]',
          style: {
            'background-color': '#2563EB',
            'border-color': '#DBEAFE',
          },
        },
        {
          selector: 'node[nodeType = "intermediate"]',
          style: {
            'background-color': '#0891B2',
            'border-color': '#CFFAFE',
          },
        },
        {
          selector: 'node[nodeType = "target"]',
          style: {
            'background-color': '#142B4A',
            'border-color': '#4CD7F6',
            'border-width': 3,
            width: 162,
            height: 54,
            'font-size': '14px',
          },
        },
        {
          selector: 'edge',
          style: {
            width: 2.5,
            'line-color': '#94A3B8',
            'target-arrow-color': '#94A3B8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 1.2,
          },
        },
        {
          selector: 'node.highlighted',
          style: {
            'border-color': '#F59E0B',
            'border-width': 4,
          },
        },
        {
          selector: 'node.dimmed',
          style: {
            opacity: 0.38,
          },
        },
        {
          selector: 'edge.highlighted-edge',
          style: {
            width: 3.5,
            'line-color': '#2563EB',
            'target-arrow-color': '#2563EB',
          },
        },
        {
          selector: 'edge.dimmed',
          style: {
            opacity: 0.2,
          },
        },
      ],
    });

    cy.on('tap', 'node', (evt) => {
      onSelectRef.current(evt.target.id());
    });

    cy.fit(undefined, 36);
    cyRef.current = cy;

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [network]);

  // Apply node selection and parent/child edge highlighting
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.elements().removeClass('highlighted highlighted-edge dimmed');
    if (!selectedNodeId) return;

    const target = cy.getElementById(selectedNodeId);
    if (!target || target.empty()) return;

    const neighborhood = target.closedNeighborhood();
    cy.elements().not(neighborhood).addClass('dimmed');
    target.addClass('highlighted');
    target.connectedEdges().addClass('highlighted-edge');
  }, [selectedNodeId]);

  const handleZoomIn = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * 1.2, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };

  const handleZoomOut = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * 0.82, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };

  const handleFit = () => {
    cyRef.current?.fit(undefined, 36);
  };

  return (
    <div className="relative flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#44474E]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded bg-[#2563EB]" />
            Root Evidence
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded bg-[#0891B2]" />
            Intermediate Node
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded bg-[#142B4A] ring-2 ring-[#4CD7F6]" />
            Target Query
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in network graph"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F5F8FC]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out network graph"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F5F8FC]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleFit}
            aria-label="Fit network graph to view"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#1E293B] hover:bg-[#F5F8FC]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fit</span>
          </button>
          {selectedNodeId && (
            <button
              type="button"
              onClick={() => onSelectNode('')}
              aria-label="Clear node selection"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#64748B] hover:text-[#111C2D]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Focus</span>
            </button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        data-testid="cytoscape-dag-canvas"
        className="h-[460px] w-full bg-[#F8FAFC]"
        aria-label="Interactive Bayesian Network Directed Acyclic Graph"
      />
    </div>
  );
};
