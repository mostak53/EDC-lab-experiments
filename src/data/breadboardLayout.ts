import { ComponentKind, PlacedComponent, RotationDeg, TerminalId } from '../types/lab';

/**
 * Spatial & electrical specification of the 30-column Solderless Breadboard
 * mounted on the CSE 216 Trainer Deck.
 *
 * Units: 1 Three.js unit = 1 cm.
 * Standard 2.54mm breadboard pitch is scaled gently to 0.38 units so holes
 * are comfortable to drag-and-drop and wire in 3D perspective.
 */
export const PITCH = 0.38;
export const COLS = 30;
export const RAIL_GROUPS = 5; // 5 groups of 5 holes = 25 holes per power rail
export const BOARD_SURFACE_Y = 0.62; // Top surface Y of the white breadboard

export const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;

export interface TerminalPoint {
  id: TerminalId;
  x: number;
  y: number;
  z: number;
  stripId: string; // Electrical strip ID (holes with same stripId are internally shorted)
  kind: 'main' | 'rail_pos' | 'rail_neg' | 'post';
  label: string;
  color?: string;
}

export interface BindingPostDef {
  id: TerminalId;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  color: string;
  role: string;
}

// Binding posts arranged along the top anodized aluminum header of the Trainer Board (z = -3.45)
export const BINDING_POSTS: BindingPostDef[] = [
  { id: 'POST_SIG_POS', label: 'AC Signal +', shortLabel: 'SIG +', x: -5.2, z: -3.5, color: '#ef4444', role: 'Signal Gen (+)' },
  { id: 'POST_SIG_NEG', label: 'AC Signal −', shortLabel: 'SIG −', x: -3.7, z: -3.5, color: '#64748b', role: 'Signal Gen (−)' },
  { id: 'POST_GND', label: 'Trainer Ground', shortLabel: 'GND', x: -2.2, z: -3.5, color: '#1e293b', role: 'Common 0V' },
  { id: 'POST_VB_POS', label: 'DC Supply 1 + (VB/VBB)', shortLabel: 'V1 +', x: -0.6, z: -3.5, color: '#f59e0b', role: 'DC1 (+)' },
  { id: 'POST_VB_NEG', label: 'DC Supply 1 −', shortLabel: 'V1 −', x: 0.9, z: -3.5, color: '#78716c', role: 'DC1 (−)' },
  { id: 'POST_VCC_POS', label: 'DC Supply 2 + (VCC)', shortLabel: 'VCC +', x: 2.5, z: -3.5, color: '#3b82f6', role: 'DC2 (+)' },
  { id: 'POST_CH1', label: 'Scope CH1 Probe', shortLabel: 'CH1', x: 4.1, z: -3.5, color: '#eab308', role: 'Oscilloscope CH1' },
  { id: 'POST_CH2', label: 'Scope CH2 Probe', shortLabel: 'CH2', x: 5.5, z: -3.5, color: '#06b6d4', role: 'Oscilloscope CH2' },
];

// Row Z coordinates (centered around z = 0.35 on the trainer deck)
const BOARD_CENTER_Z = 0.45;
const TRENCH_HALF = PITCH * 0.85; // Center DIP ravine half-width

const ROW_Z: Record<string, number> = {
  TP: BOARD_CENTER_Z - TRENCH_HALF - 6.8 * PITCH,
  TN: BOARD_CENTER_Z - TRENCH_HALF - 5.8 * PITCH,
  A: BOARD_CENTER_Z - TRENCH_HALF - 4 * PITCH,
  B: BOARD_CENTER_Z - TRENCH_HALF - 3 * PITCH,
  C: BOARD_CENTER_Z - TRENCH_HALF - 2 * PITCH,
  D: BOARD_CENTER_Z - TRENCH_HALF - 1 * PITCH,
  E: BOARD_CENTER_Z - TRENCH_HALF - 0 * PITCH,
  F: BOARD_CENTER_Z + TRENCH_HALF + 0 * PITCH,
  G: BOARD_CENTER_Z + TRENCH_HALF + 1 * PITCH,
  H: BOARD_CENTER_Z + TRENCH_HALF + 2 * PITCH,
  I: BOARD_CENTER_Z + TRENCH_HALF + 3 * PITCH,
  J: BOARD_CENTER_Z + TRENCH_HALF + 4 * PITCH,
  BP: BOARD_CENTER_Z + TRENCH_HALF + 5.8 * PITCH,
  BN: BOARD_CENTER_Z + TRENCH_HALF + 6.8 * PITCH,
};

export function colToX(col: number): number {
  return (col - (COLS + 1) / 2) * PITCH;
}

export function railIndexToX(idx: number): number {
  // 25 holes arranged in 5 groups of 5 across the 30-col width
  const group = Math.floor((idx - 1) / 5);
  const inGroup = (idx - 1) % 5;
  const colEquivalent = 2 + group * 5.6 + inGroup;
  return colToX(colEquivalent);
}

// Build lookup map of all terminals (breadboard holes + trainer posts)
export const ALL_TERMINALS: TerminalPoint[] = [];
export const TERMINAL_MAP: Record<TerminalId, TerminalPoint> = {};

function initTerminals() {
  if (ALL_TERMINALS.length > 0) return;

  // Main terminal strips: A-E (top half) and F-J (bottom half)
  for (let col = 1; col <= COLS; col++) {
    const x = colToX(col);
    for (const row of ROW_LETTERS) {
      const id = `${row}${col}`;
      const isTop = row <= 'E';
      const point: TerminalPoint = {
        id,
        x,
        y: BOARD_SURFACE_Y,
        z: ROW_Z[row],
        stripId: isTop ? `STRIP_TOP_${col}` : `STRIP_BOT_${col}`,
        kind: 'main',
        label: `Row ${row}, Col ${col}`,
      };
      ALL_TERMINALS.push(point);
      TERMINAL_MAP[id] = point;
    }
  }

  // Power rails (continuous along each rail for ergonomic practice)
  const rails: { prefix: string; kind: 'rail_pos' | 'rail_neg'; stripId: string; label: string }[] = [
    { prefix: 'TP', kind: 'rail_pos', stripId: 'RAIL_TOP_POS', label: 'Top + Rail' },
    { prefix: 'TN', kind: 'rail_neg', stripId: 'RAIL_TOP_NEG', label: 'Top − Rail' },
    { prefix: 'BP', kind: 'rail_pos', stripId: 'RAIL_BOT_POS', label: 'Bottom + Rail' },
    { prefix: 'BN', kind: 'rail_neg', stripId: 'RAIL_BOT_NEG', label: 'Bottom − Rail' },
  ];

  for (const r of rails) {
    for (let i = 1; i <= 25; i++) {
      const id = `${r.prefix}${i}`;
      const point: TerminalPoint = {
        id,
        x: railIndexToX(i),
        y: BOARD_SURFACE_Y,
        z: ROW_Z[r.prefix],
        stripId: r.stripId,
        kind: r.kind,
        label: `${r.label} #${i}`,
      };
      ALL_TERMINALS.push(point);
      TERMINAL_MAP[id] = point;
    }
  }

  // Trainer board binding posts
  for (const post of BINDING_POSTS) {
    const point: TerminalPoint = {
      id: post.id,
      x: post.x,
      y: 0.96,
      z: post.z,
      stripId: post.id,
      kind: 'post',
      label: post.label,
      color: post.color,
    };
    ALL_TERMINALS.push(point);
    TERMINAL_MAP[post.id] = point;
  }
}

initTerminals();

export function getTerminal(id: TerminalId): TerminalPoint | undefined {
  return TERMINAL_MAP[id];
}

export function getStripHoles(stripId: string): TerminalPoint[] {
  return ALL_TERMINALS.filter((t) => t.stripId === stripId);
}

/**
 * Parse a main breadboard hole like "C12" into { rowIdx: 0..9, col: 1..30 }.
 */
export function parseMainHole(holeId: string): { rowIdx: number; col: number } | null {
  const m = /^([A-J])(\d+)$/.exec(holeId);
  if (!m) return null;
  const rowIdx = ROW_LETTERS.indexOf(m[1] as (typeof ROW_LETTERS)[number]);
  const col = parseInt(m[2], 10);
  if (rowIdx < 0 || col < 1 || col > COLS) return null;
  return { rowIdx, col };
}

export function makeMainHole(rowIdx: number, col: number): string | null {
  if (rowIdx < 0 || rowIdx >= ROW_LETTERS.length || col < 1 || col > COLS) return null;
  return `${ROW_LETTERS[rowIdx]}${col}`;
}

/**
 * Compute all terminal hole IDs occupied by a placed component given its anchor,
 * kind, span, and rotation (0, 90, 180, 270).
 *
 * Pin conventions:
 * - resistor / ceramic cap: [pin0, pin1]
 * - diode_1n4007 / zener_6v: [Anode (pin0), Cathode (pin1)]
 * - capacitor_electrolytic: [Positive/+ (pin0), Negative/- (pin1)]
 * - npn_c829: [Emitter (pin0), Collector (pin1), Base (pin2)] (matches 2SC829 TO-92 pinout or clearly labeled E-B-C!)
 *   Note: To make it intuitive for students following standard schematics, we label pins explicitly in 3D & UI:
 *   Pin 0 = E (Emitter), Pin 1 = B (Base), Pin 2 = C (Collector).
 */
export function getComponentPins(comp: Pick<PlacedComponent, 'kind' | 'anchorHole' | 'span' | 'rotation'>): string[] | null {
  const parsed = parseMainHole(comp.anchorHole);
  if (!parsed) return null;

  const { rowIdx, col } = parsed;
  const dCol = comp.rotation === 0 ? 1 : comp.rotation === 180 ? -1 : 0;
  const dRow = comp.rotation === 90 ? 1 : comp.rotation === 270 ? -1 : 0;

  if (comp.kind === 'npn_c829') {
    // 3 pins spaced by 1 pitch along orientation (E, B, C)
    const p0 = makeMainHole(rowIdx, col);
    const p1 = makeMainHole(rowIdx + dRow, col + dCol);
    const p2 = makeMainHole(rowIdx + dRow * 2, col + dCol * 2);
    if (!p0 || !p1 || !p2) return null;
    return [p0, p1, p2];
  }

  // 2-pin components (resistor, diodes, capacitors)
  // Note: If oriented vertically (90 or 270) across the center trench, allow spanning from top half to bottom half!
  const span = Math.max(1, comp.span);
  const p0 = makeMainHole(rowIdx, col);
  const p1 = makeMainHole(rowIdx + dRow * span, col + dCol * span);
  if (!p0 || !p1) return null;
  return [p0, p1];
}

export function getPinNames(kind: ComponentKind): string[] {
  switch (kind) {
    case 'diode_1n4007':
    case 'zener_6v':
    case 'led_red':
    case 'led_green':
      return ['Anode (+)', 'Cathode (−)'];
    case 'capacitor_electrolytic':
      return ['Positive (+)', 'Negative (−)'];
    case 'npn_c829':
      return ['Emitter (E)', 'Base (B)', 'Collector (C)'];
    case 'meter_ammeter':
      return ['In (+)', 'Out (−)'];
    case 'meter_voltmeter':
      return ['Probe (+)', 'COM (−)'];
    default:
      return ['Pin 1', 'Pin 2'];
  }
}

/**
 * Find the closest main breadboard hole (or any terminal if includeAll=true) to a world (x, z) point.
 */
export function findNearestTerminal(
  worldX: number,
  worldZ: number,
  options: { mainOnly?: boolean; maxDist?: number } = {}
): TerminalPoint | null {
  const { mainOnly = false, maxDist = 0.65 } = options;
  let best: TerminalPoint | null = null;
  let bestDistSq = maxDist * maxDist;

  for (const t of ALL_TERMINALS) {
    if (mainOnly && t.kind !== 'main') continue;
    const dx = t.x - worldX;
    const dz = t.z - worldZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = t;
    }
  }
  return best;
}

/**
 * Given a desired world (x, z) and component kind/span/rotation, find the nearest
 * valid anchor hole where all component pins fit inside the breadboard.
 */
export function findValidAnchorHole(
  worldX: number,
  worldZ: number,
  kind: ComponentKind,
  span: number,
  rotation: RotationDeg
): string | null {
  const nearest = findNearestTerminal(worldX, worldZ, { mainOnly: true, maxDist: 1.2 });
  if (!nearest) return null;

  // Try exact nearest first
  if (getComponentPins({ kind, anchorHole: nearest.id, span, rotation })) {
    return nearest.id;
  }

  // Otherwise clamp inside bounds
  const parsed = parseMainHole(nearest.id);
  if (!parsed) return null;
  let { rowIdx, col } = parsed;
  const maxStep = kind === 'npn_c829' ? 2 : span;

  if (rotation === 0) col = Math.min(col, COLS - maxStep);
  if (rotation === 180) col = Math.max(col, 1 + maxStep);
  if (rotation === 90) rowIdx = Math.min(rowIdx, ROW_LETTERS.length - 1 - maxStep);
  if (rotation === 270) rowIdx = Math.max(rowIdx, maxStep);

  const candidate = makeMainHole(rowIdx, col);
  if (candidate && getComponentPins({ kind, anchorHole: candidate, span, rotation })) {
    return candidate;
  }
  return null;
}
