---
name: BayesCare
colors:
  surface: '#f9f9ff'
  surface-dim: '#cfdaf2'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eeff'
  surface-container-high: '#dee8ff'
  surface-container-highest: '#d8e3fb'
  on-surface: '#111c2d'
  on-surface-variant: '#44474e'
  inverse-surface: '#263143'
  inverse-on-surface: '#ecf1ff'
  outline: '#74777e'
  outline-variant: '#c4c6ce'
  surface-tint: '#4a5f81'
  primary: '#001632'
  on-primary: '#ffffff'
  primary-container: '#142b4a'
  on-primary-container: '#7d93b7'
  inverse-primary: '#b2c7ee'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#001a20'
  on-tertiary: '#ffffff'
  tertiary-container: '#003039'
  on-tertiary-container: '#00a0bb'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#b2c7ee'
  on-primary-fixed: '#021c3a'
  on-primary-fixed-variant: '#324768'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#acedff'
  tertiary-fixed-dim: '#4cd7f6'
  on-tertiary-fixed: '#001f26'
  on-tertiary-fixed-variant: '#004e5c'
  background: '#f9f9ff'
  on-background: '#111c2d'
  surface-variant: '#d8e3fb'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  mono-data:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: -0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system embodies high-stakes analytical precision, algorithmic transparency, and clinical reliability. Designed for probabilistic inference, directed acyclic graphs (DAGs), conditional probability tables (CPTs), and predictive failure intelligence, the UI balances enterprise data density with serene clarity. 

The aesthetic is Modern Technical SaaS: crisp, restrained, and structural. It eschews decorative noise to prioritize rapid cognitive processing of probabilistic distributions, confidence intervals, and sensitivity nodes across mission-critical healthcare diagnostics and Industry 4.0 telemetry. Interfaces must feel authoritative, mathematically grounded, and effortlessly modern.

## Colors

The palette establishes an executive, data-first environment. 

- **Primary (`#142B4A`):** Deep navy anchoring structural frames, primary CTAs, active graph root nodes, and high-hierarchy navigational anchors.
- **Secondary (`#2563EB`):** Royal blue indicating interactive pathways, primary probability indicators, focused nodes, and calculated inferences.
- **Tertiary / Accent (`#06B6D4`):** Vibrant cyan dedicated to dynamic states: real-time sensor streams, active Markov blankets, conditional dependency vectors, and live computational highlights.
- **Neutrals & Canvas:** The canvas relies on `#F5F8FC` for layered application framing, paired with pure white (`#FFFFFF`) card surfaces. Text hierarchy enforces `#1E293B` for high-legibility readings, muted to Slate Gray (`#64748B`) for metadata, node indices, and posterior confidence limits.
- **Functional Semantics:** Standardized strictly across risk thresholds: Success (`#16A34A`) for nominal operation and low-risk baselines, Warning (`#F59E0B`) for conditional variance and anomaly warnings, and Danger (`#DC2626`) for critical machine failure thresholds and urgent pathology classifications.

## Typography

The typographic hierarchy pairs **Plus Jakarta Sans** for structural headers with **Inter** for dense analytical reading. 

- **Headers:** Plus Jakarta Sans provides clean geometry with humanist openness, lending an accessible feel to abstract mathematical modeling. Tight letter spacing (`-0.01em` to `-0.02em`) preserves visual cohesion in high-density dashboards.
- **Body & Data:** Inter is deployed across all operational reading contexts. Tabular numbers (`tnum`) and slashed zeros must be enabled globally for CPT matrices, likelihood ratios, p-values, and timestamp readouts.
- **Labels:** Uppercase application is strictly reserved for `label-sm` when designating node types, evidence states (`EVIDENTIAL`, `QUERY`), and hardware sensor channels.

## Layout & Spacing

The platform utilizes a structured 12-column fluid grid system pinned to an 8px base spatial unit, ensuring high density without visual friction.

- **Desktop (≥ 1280px):** 12-column layout with `2rem` outer margins and `1.5rem` gutters. Accommodates persistent sidebars (260px) alongside interactive graph viewports and collapsible parameter inspector panels (360px).
- **Tablet (768px – 1279px):** 8-column layout with `1.5rem` margins and `1rem` gutters. Side panels shift to drawer overlays; CPT tables switch to horizontal scroll wrappers.
- **Mobile (< 768px):** 4-column layout with `1rem` margins and `1rem` gutters. Directed graphs transition from infinite canvas mode to sequential hierarchical cards and simplified risk meters.
- **Internal Density:** Use `space-xs` and `space-sm` for inline probability chips, parameter inputs, and node badge arrangements. Use `space-md` for standard card padding and `space-lg` to separate discrete analytical panels.

## Elevation & Depth

Visual hierarchy is maintained via tonal layering, low-contrast structural borders, and diffuse ambient shadows rather than dramatic drop-offs.

- **Base Canvas:** `#F5F8FC` provides a calm backdrop that makes white interactive surfaces pop with soft contrast.
- **Subtle Borders:** All surfaces, cards, and input panels apply a 1px border using `#E2E8F0` to enforce pixel-crisp separation regardless of monitor calibration.
- **Layer 1 (Resting Cards & Panes):** `box-shadow: 0 1px 3px 0 rgba(20, 43, 74, 0.04), 0 1px 2px -1px rgba(20, 43, 74, 0.02)`.
- **Layer 2 (Hover States, Active Nodes, Dropdowns):** `box-shadow: 0 4px 12px -2px rgba(20, 43, 74, 0.08), 0 2px 6px -2px rgba(20, 43, 74, 0.04)`.
- **Layer 3 (Modals, Contextual Menus, Node Inspector Panels):** `box-shadow: 0 12px 32px -4px rgba(20, 43, 74, 0.12), 0 4px 12px -2px rgba(20, 43, 74, 0.06)`.

## Shapes

The design uses a balanced rounded geometry (Level 2) that softens heavy analytical workflows while remaining clean and structured.

- **Inputs, Buttons, and Interactive Micro-Widgets:** Styled with standard `0.5rem` (8px) border radius for tactile ergonomics.
- **Analytical Cards, CPT Containers, and Diagnostic Modules:** Styled with `rounded-lg` (`1rem` / 16px) for distinct bounding containers.
- **System Modals & Graph Flyouts:** Styled with `rounded-xl` (`1.5rem` / 24px).
- **Status Badges, Probability Tokens, and Node Labels:** Retain a full pill radius (`9999px`) to distinguish categorical tags from interactive rectangular inputs.

## Components

### Buttons
- **Primary:** Dark Navy (`#142B4A`) background, white text, 8px radius, height 40px, medium weight. Hover elevates to `#1E3A5F` with subtle Layer 2 shadow. Active drops scale to 0.98.
- **Secondary:** White background, 1px `#E2E8F0` border, `#1E293B` text. Hover uses `#F8FAFC` canvas with Royal Blue (`#2563EB`) text and border tint.
- **Accent / Run Inference:** Royal Blue (`#2563EB`) background, white text, subtle cyan glow on hover (`box-shadow: 0 0 12px rgba(6, 182, 212, 0.35)`).

### Interactive CPT (Conditional Probability Tables)
- Matrix headers set in `label-sm` with Slate Gray (`#64748B`) text over an `#F8FAFC` header tier.
- Cells display decimal probabilities (`0.000` to `1.000`) in `mono-data`. Cells dynamically render horizontal background fill bars proportional to likelihood using Royal Blue or Cyan with 12% opacity.
- Editable cells switch to active white inputs with a 1.5px Royal Blue focus ring.

### Bayesian Network Nodes (Interactive Canvas)
- **Node Geometry:** Pill-shaped or 12px rounded cards. 1.5px solid border `#E2E8F0`. White background.
- **Node Header:** Indicates variable identifier and state distribution sparkline.
- **Evidence Set State:** High-contrast Dark Navy fill or left border indicator (3px `#06B6D4`).
- **Marginal Probability Meters:** Embedded horizontal progress bars (height 6px, radius 3px) with track `#F1F5F9` and fill matching functional risk thresholds (Green, Orange, Red).

### Cards & Analytical Widgets
- Pure white background, `rounded-lg` (16px), 1px `#E2E8F0` border, Layer 1 shadow.
- Header bars utilize flex distribution with title on left and contextual time-range or export chips on right. Internal divider lines use `#F1F5F9`.

### Chips & Evidence Badges
- Height 24px, pill-radius (`9999px`), inline-flex alignment.
- Font: `label-sm`.
- Evidence Active: `#06B6D4` background at 15% opacity, text `#0891B2`, border 1px solid `#06B6D4` (30% opacity).
- Nominal State: `#16A34A` background at 12% opacity, text `#15803D`.

### Form Fields & Sliders
- Inputs: Height 40px, 8px radius, white background, `#E2E8F0` border, `#1E293B` text. Placeholder in `#94A3B8`. Focus state introduces a 2px outer ring in `#2563EB` with 20% alpha.
- Prior Probability Sliders: 6px track height in `#E2E8F0`, active fill in `#2563EB`, thumb 18px circle in white with a 2px `#2563EB` border and Layer 2 elevation.