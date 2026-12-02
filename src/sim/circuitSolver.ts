import { ALL_TERMINALS, getComponentPins, getTerminal } from '../data/breadboardLayout';
import {
  ComponentReading,
  DmmProbeState,
  ExperimentId,
  InstrumentState,
  JumperWire,
  PlacedComponent,
  SimulationResult,
  WaveformMetrics,
} from '../types/lab';

// ---------- Disjoint Set (Union-Find) for Electrical Netlist Extraction ----------

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

// ---------- Dense Linear Solver (Gaussian Elimination with Partial Pivoting) ----------

function solveLinearSystem(A: Float64Array[], b: Float64Array, n: number): Float64Array {
  // Copy matrices into local buffers for in-place elimination
  const M: Float64Array[] = new Array(n);
  const rhs = new Float64Array(b);
  for (let i = 0; i < n; i++) {
    M[i] = new Float64Array(A[i]);
  }

  for (let col = 0; col < n; col++) {
    // Partial pivot
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-18) continue;

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
      const t = rhs[col];
      rhs[col] = rhs[pivotRow];
      rhs[pivotRow] = t;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      const rowR = M[r];
      const rowC = M[col];
      for (let c = col; c < n; c++) {
        rowR[c] -= factor * rowC[c];
      }
      rhs[r] -= factor * rhs[col];
    }
  }

  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let sum = rhs[r];
    const rowR = M[r];
    for (let c = r + 1; c < n; c++) {
      sum -= rowR[c] * x[c];
    }
    const diag = rowR[r];
    x[r] = Math.abs(diag) > 1e-18 ? sum / diag : 0;
  }
  return x;
}

// ---------- Compiled Circuit Netlist ----------

interface CompiledComponent {
  comp: PlacedComponent;
  nodes: number[]; // Node indices (0 = GND, 1..N = active nodes)
}

interface CompiledNetlist {
  numNodes: number; // Number of non-ground nodes (indices 1..numNodes)
  terminalToNode: Map<string, number>;
  components: CompiledComponent[];
  sigPos: number;
  sigNeg: number;
  vbPos: number;
  vbNeg: number;
  vccPos: number;
  ch1Node: number;
  ch2Node: number;
  diagnostics: SimulationResult['diagnostics'];
  shortCircuit: boolean;
}

function buildNetlist(components: PlacedComponent[], wires: JumperWire[]): CompiledNetlist {
  const uf = new UnionFind();

  // Union all terminals that share an internal breadboard strip
  const stripFirst = new Map<string, string>();
  for (const term of ALL_TERMINALS) {
    const first = stripFirst.get(term.stripId);
    if (first) {
      uf.union(first, term.id);
    } else {
      stripFirst.set(term.stripId, term.id);
    }
  }

  // Union all jumper wires
  for (const w of wires) {
    if (getTerminal(w.from) && getTerminal(w.to)) {
      uf.union(w.from, w.to);
    }
  }

  // Identify relevant roots (binding posts + component pins)
  const gndRoot = uf.find('POST_GND');
  const rootToNode = new Map<string, number>();
  rootToNode.set(gndRoot, 0);
  let nextNode = 1;

  const getNodeForTerm = (termId: string): number => {
    const root = uf.find(termId);
    let idx = rootToNode.get(root);
    if (idx === undefined) {
      idx = nextNode++;
      rootToNode.set(root, idx);
    }
    return idx;
  };

  // Register binding posts
  const sigPos = getNodeForTerm('POST_SIG_POS');
  const sigNeg = getNodeForTerm('POST_SIG_NEG');
  const vbPos = getNodeForTerm('POST_VB_POS');
  const vbNeg = getNodeForTerm('POST_VB_NEG');
  const vccPos = getNodeForTerm('POST_VCC_POS');
  const ch1Node = getNodeForTerm('POST_CH1');
  const ch2Node = getNodeForTerm('POST_CH2');

  const compiledComponents: CompiledComponent[] = [];
  const diagnostics: SimulationResult['diagnostics'] = [];

  for (const comp of components) {
    const pins = getComponentPins(comp);
    if (!pins) continue;
    const nodes = pins.map((p) => getNodeForTerm(p));
    compiledComponents.push({ comp, nodes });

    // Check if 2-pin component is shorted across the same breadboard strip
    if (nodes.length === 2 && nodes[0] === nodes[1]) {
      diagnostics.push({
        level: 'warning',
        message: `${comp.label} (${comp.valueLabel}) has both leads on the same breadboard strip — it is shorted out! Rotate it or place it across the center trench.`,
      });
    }
  }

  // Build full terminal->node map for probing
  const terminalToNode = new Map<string, number>();
  for (const term of ALL_TERMINALS) {
    const root = uf.find(term.id);
    const n = rootToNode.get(root);
    if (n !== undefined) terminalToNode.set(term.id, n);
  }

  // Short-circuit checks on power rails
  let shortCircuit = false;
  if (vbPos === vbNeg && vbPos !== 0) {
    shortCircuit = true;
    diagnostics.push({ level: 'error', message: 'Short circuit detected between DC Supply 1 (+) and (−)!' });
  }
  if (vbPos === 0 && vbNeg === 0) {
    shortCircuit = true;
    diagnostics.push({ level: 'error', message: 'DC Supply 1 (+) is shorted directly to Trainer GND!' });
  }
  if (vccPos === 0) {
    shortCircuit = true;
    diagnostics.push({ level: 'error', message: 'DC Supply 2 (VCC+) is shorted directly to Trainer GND!' });
  }
  if (sigPos === sigNeg) {
    shortCircuit = true;
    diagnostics.push({ level: 'error', message: 'AC Signal Generator (+) and (−) are shorted together!' });
  }

  return {
    numNodes: nextNode - 1,
    terminalToNode,
    components: compiledComponents,
    sigPos,
    sigNeg,
    vbPos,
    vbNeg,
    vccPos,
    ch1Node,
    ch2Node,
    diagnostics,
    shortCircuit,
  };
}

// ---------- Nonlinear Device Companion Models ----------

function stampConductance(G: Float64Array[], n1: number, n2: number, g: number) {
  if (n1 > 0) G[n1 - 1][n1 - 1] += g;
  if (n2 > 0) G[n2 - 1][n2 - 1] += g;
  if (n1 > 0 && n2 > 0) {
    G[n1 - 1][n2 - 1] -= g;
    G[n2 - 1][n1 - 1] -= g;
  }
}

function stampCurrent(I: Float64Array, nFrom: number, nTo: number, current: number) {
  // Positive current leaves nFrom and enters nTo -> RHS has -I at nFrom, +I at nTo
  if (nFrom > 0) I[nFrom - 1] -= current;
  if (nTo > 0) I[nTo - 1] += current;
}

function stampVoltageSourceWithR(
  G: Float64Array[],
  I: Float64Array,
  nPos: number,
  nNeg: number,
  voltage: number,
  rSeries: number
) {
  const g = 1 / rSeries;
  stampConductance(G, nPos, nNeg, g);
  // Norton equivalent: current source g * voltage pointing from nNeg to nPos
  stampCurrent(I, nNeg, nPos, g * voltage);
}

/** Smooth diode I(v) and dI/dv for fast, oscillation-free Newton-Raphson convergence */
function diodeEval(
  vd: number,
  vf: number,
  rOn: number,
  rOff: number,
  zenerVz?: number,
  rZener = 8
): { id: number; gd: number } {
  const gOff = 1 / rOff;
  const gOn = 1 / rOn;
  // Smooth transition width
  const k = 0.025;

  // Forward branch: softplus around vd - vf
  const xf = (vd - vf) / k;
  let idFwd: number;
  let gdFwd: number;
  if (xf > 30) {
    idFwd = gOn * (vd - vf);
    gdFwd = gOn;
  } else if (xf < -30) {
    idFwd = 0;
    gdFwd = 0;
  } else {
    const expX = Math.exp(xf);
    idFwd = gOn * k * Math.log(1 + expX);
    gdFwd = gOn * (expX / (1 + expX));
  }

  let id = idFwd + gOff * vd;
  let gd = gdFwd + gOff;

  // Optional reverse Zener breakdown branch when vd < -zenerVz
  if (zenerVz !== undefined && zenerVz > 0) {
    const gZ = 1 / rZener;
    const xz = (-vd - zenerVz) / 0.03;
    if (xz > 30) {
      id -= gZ * (-vd - zenerVz);
      gd += gZ;
    } else if (xz > -30) {
      const expZ = Math.exp(xz);
      id -= gZ * 0.03 * Math.log(1 + expZ);
      gd += gZ * (expZ / (1 + expZ));
    }
  }

  return { id, gd };
}

/** Smooth Ebers-Moll NPN BJT model (C829: betaF=120, betaR=2) */
function bjtEval(vbe: number, vbc: number, betaF = 120) {
  const betaR = 2.0;
  const alphaF = betaF / (betaF + 1);
  const alphaR = betaR / (betaR + 1);

  // Use smooth piecewise-exponential junction diodes (robust against exp overflow)
  const vt = 0.026;
  const is = 1e-13;
  const vClampMax = 0.88;

  const evalJunction = (v: number) => {
    const vc = Math.min(v, vClampMax);
    const e = Math.exp(vc / vt);
    let i = is * (e - 1);
    let g = (is / vt) * e;
    if (v > vClampMax) {
      i += g * (v - vClampMax);
    }
    return { i, g: g + 1e-11 };
  };

  const f = evalJunction(vbe);
  const r = evalJunction(vbc);

  // Ebers-Moll terminal currents (into B, C, E):
  // If = f.i / alphaF, Ir = r.i / alphaR  (or standard transport form: Ic = f.i - r.i/alphaR, Ie = -f.i/alphaF + r.i)
  // Using transport saturation Is:
  const ic = f.i - r.i / alphaR;
  const ie = -f.i / alphaF + r.i;
  const ib = -(ic + ie); // = f.i/betaF + r.i/betaR

  // Partial derivatives for Jacobian stamping:
  const dic_dvbe = f.g;
  const dic_dvbc = -r.g / alphaR;
  const die_dvbe = -f.g / alphaF;
  const die_dvbc = r.g;

  return { ib, ic, ie, dic_dvbe, dic_dvbc, die_dvbe, die_dvbc };
}

interface SolveStepInput {
  net: CompiledNetlist;
  vAc: number;
  vDc1: number;
  vDc2: number;
  dt: number; // 0 for DC operating point, > 0 for transient step
  capPrevV: Map<string, number>; // Previous capacitor voltage (v_pin0 - v_pin1)
  vGuess: Float64Array;
}

function solveNonlinearStep({ net, vAc, vDc1, vDc2, dt, capPrevV, vGuess }: SolveStepInput): Float64Array<ArrayBuffer> {
  const n = net.numNodes;
  if (n === 0) return new Float64Array(1);

  const v = new Float64Array(n + 1); // index 0 is always 0V (GND)
  for (let i = 1; i <= n; i++) v[i] = vGuess[i] || 0;

  const G: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  const I = new Float64Array(n);

  const maxIter = 28;
  for (let iter = 0; iter < maxIter; iter++) {
    for (let r = 0; r < n; r++) {
      G[r].fill(0);
      G[r][r] = 1e-9; // 1 GΩ gmin bleed to ground for numerical stability
    }
    I.fill(0);

    // Stamp Power Supplies & Signal Generator
    if (net.sigPos !== net.sigNeg) {
      stampVoltageSourceWithR(G, I, net.sigPos, net.sigNeg, vAc, 50);
    }
    if (net.vbPos !== net.vbNeg) {
      stampVoltageSourceWithR(G, I, net.vbPos, net.vbNeg, vDc1, 2);
    }
    if (net.vccPos !== 0) {
      stampVoltageSourceWithR(G, I, net.vccPos, 0, vDc2, 2);
    }

    // Stamp Circuit Components
    for (const item of net.components) {
      const { comp, nodes } = item;
      if (comp.kind === 'resistor') {
        const g = 1 / Math.max(1, comp.value);
        stampConductance(G, nodes[0], nodes[1], g);
      } else if (comp.kind === 'meter_ammeter') {
        // Low-burden 1 Ohm precision current-sense shunt
        stampConductance(G, nodes[0], nodes[1], 1.0);
      } else if (comp.kind === 'meter_voltmeter') {
        // High-impedance 10 MOhm digital voltmeter input
        stampConductance(G, nodes[0], nodes[1], 1e-7);
      } else if (comp.kind === 'capacitor_ceramic' || comp.kind === 'capacitor_electrolytic') {
        if (dt > 0) {
          const gCap = comp.value / dt;
          const vPrev = capPrevV.get(comp.id) ?? 0;
          stampConductance(G, nodes[0], nodes[1], gCap);
          // Companion current source Ieq = gCap * vPrev pointing from n1 to n0
          stampCurrent(I, nodes[1], nodes[0], gCap * vPrev);
        } else {
          // DC steady-state: tiny leakage conductance
          stampConductance(G, nodes[0], nodes[1], 1e-9);
        }
      } else if (comp.kind === 'diode_1n4007' || comp.kind === 'zener_6v' || comp.kind === 'led_red' || comp.kind === 'led_green') {
        const nA = nodes[0];
        const nK = nodes[1];
        const vd = v[nA] - v[nK];
        const vf = comp.kind === 'led_red' || comp.kind === 'led_green' ? 2.0 : 0.7;
        const rOn = comp.kind === 'led_red' || comp.kind === 'led_green' ? 25 : 15;
        const zenerVz = comp.kind === 'zener_6v' ? comp.value : undefined;
        const { id, gd } = diodeEval(vd, vf, rOn, 1e7, zenerVz, 8);
        const iEq = id - gd * vd;
        stampConductance(G, nA, nK, gd);
        // iEq flows from Anode to Cathode
        stampCurrent(I, nA, nK, iEq);
      } else if (comp.kind === 'npn_c829') {
        // nodes = [E, B, C]
        const nE = nodes[0];
        const nB = nodes[1];
        const nC = nodes[2];
        const vbe = v[nB] - v[nE];
        const vbc = v[nB] - v[nC];
        const bjt = bjtEval(vbe, vbc, comp.value || 120);

        // Linearized terminal currents into C, E, B:
        // ic ≈ ic0 + dic_dvbe*(vB - vE) + dic_dvbc*(vB - vC)
        // ie ≈ ie0 + die_dvbe*(vB - vE) + die_dvbc*(vB - vC)
        // ib = -(ic + ie)
        const ic0 = bjt.ic - bjt.dic_dvbe * vbe - bjt.dic_dvbc * vbc;
        const ie0 = bjt.ie - bjt.die_dvbe * vbe - bjt.die_dvbc * vbc;
        const ib0 = -(ic0 + ie0);

        const addG = (rowNode: number, colNode: number, val: number) => {
          if (rowNode > 0 && colNode > 0) G[rowNode - 1][colNode - 1] += val;
        };

        // Collector row: +ic leaves node C into transistor -> +G*V + ic0 = 0 -> RHS -= ic0
        addG(nC, nB, bjt.dic_dvbe + bjt.dic_dvbc);
        addG(nC, nE, -bjt.dic_dvbe);
        addG(nC, nC, -bjt.dic_dvbc);
        if (nC > 0) I[nC - 1] -= ic0;

        // Emitter row
        addG(nE, nB, bjt.die_dvbe + bjt.die_dvbc);
        addG(nE, nE, -bjt.die_dvbe);
        addG(nE, nC, -bjt.die_dvbc);
        if (nE > 0) I[nE - 1] -= ie0;

        // Base row: ib = -(ic + ie)
        const dib_dvbe = -(bjt.dic_dvbe + bjt.die_dvbe);
        const dib_dvbc = -(bjt.dic_dvbc + bjt.die_dvbc);
        addG(nB, nB, dib_dvbe + dib_dvbc);
        addG(nB, nE, -dib_dvbe);
        addG(nB, nC, -dib_dvbc);
        if (nB > 0) I[nB - 1] -= ib0;
      }
    }

    const vNew = solveLinearSystem(G, I, n);

    // Damped voltage step to guarantee smooth convergence for steep diodes/BJTs
    let maxDiff = 0;
    for (let i = 1; i <= n; i++) {
      let delta = vNew[i - 1] - v[i];
      if (!Number.isFinite(delta)) delta = 0;
      const clamped = Math.max(-2.5, Math.min(2.5, delta));
      const step = iter > 10 ? clamped * 0.65 : clamped;
      v[i] += step;
      maxDiff = Math.max(maxDiff, Math.abs(step));
    }
    if (maxDiff < 1e-4) break;
  }

  return v;
}

// ---------- Waveform Metrics Calculator ----------

function computeWaveformMetrics(samples: number[], timeS: number[], expectedFreqHz: number): WaveformMetrics {
  if (samples.length === 0) {
    return { vMax: 0, vMin: 0, vpp: 0, vDc: 0, vRms: 0, rippleFactor: 0, freqOutHz: 0 };
  }
  let vMax = -Infinity;
  let vMin = Infinity;
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const val = samples[i];
    if (val > vMax) vMax = val;
    if (val < vMin) vMin = val;
    sum += val;
    sumSq += val * val;
  }
  const n = samples.length;
  const vDc = sum / n;
  const vRms = Math.sqrt(sumSq / n);
  const vpp = Math.max(0, vMax - vMin);
  const vAcRms = Math.sqrt(Math.max(0, vRms * vRms - vDc * vDc));
  const rippleFactor = Math.abs(vDc) > 0.05 ? vAcRms / Math.abs(vDc) : 0;

  // Estimate output ripple/fundamental frequency via upward crossings of mid-level
  let freqOutHz = 0;
  if (vpp > 0.05 && timeS.length >= 4) {
    const mid = (vMax + vMin) * 0.5;
    const crossings: number[] = [];
    for (let i = 1; i < n; i++) {
      if (samples[i - 1] < mid && samples[i] >= mid) {
        const frac = (mid - samples[i - 1]) / (samples[i] - samples[i - 1] + 1e-12);
        crossings.push(timeS[i - 1] + frac * (timeS[i] - timeS[i - 1]));
      }
    }
    if (crossings.length >= 2) {
      const avgPeriod = (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1);
      if (avgPeriod > 0) freqOutHz = 1 / avgPeriod;
    } else {
      freqOutHz = expectedFreqHz;
    }
  }

  return { vMax, vMin, vpp, vDc, vRms, rippleFactor, freqOutHz };
}

// ---------- Main Simulation Entry Point ----------

export function simulateCircuit(
  experimentId: ExperimentId,
  components: PlacedComponent[],
  wires: JumperWire[],
  instruments: InstrumentState,
  dmmProbes?: DmmProbeState
): SimulationResult {
  const net = buildNetlist(components, wires);
  const diagnostics = [...net.diagnostics];

  const emptyMetrics: WaveformMetrics = {
    vMax: 0,
    vMin: 0,
    vpp: 0,
    vDc: 0,
    vRms: 0,
    rippleFactor: 0,
    freqOutHz: 0,
  };

  if (!instruments.powerOn) {
    diagnostics.push({ level: 'info', message: 'Trainer Board power is OFF. Flip the Power toggle to energize supplies.' });
    const timeS = Array.from({ length: 120 }, (_, i) => (i / 120) * (2 / Math.max(10, instruments.acFreqHz)));
    return {
      valid: true,
      shortCircuit: false,
      diagnostics,
      timeS,
      ch1: timeS.map(() => 0),
      ch2: timeS.map(() => 0),
      ch1Metrics: emptyMetrics,
      ch2Metrics: emptyMetrics,
      nodeVoltagesDc: {},
      componentReadings: [],
      dmm: { vr: 0, vz: 0, izMa: 0, vbe: 0, vce: 0, vbc: 0, ibUa: 0, icMa: 0, vOutDc: 0 },
    };
  }

  if (net.shortCircuit) {
    const timeS = Array.from({ length: 120 }, (_, i) => (i / 120) * (2 / Math.max(10, instruments.acFreqHz)));
    return {
      valid: false,
      shortCircuit: true,
      diagnostics,
      timeS,
      ch1: timeS.map(() => 0),
      ch2: timeS.map(() => 0),
      ch1Metrics: emptyMetrics,
      ch2Metrics: emptyMetrics,
      nodeVoltagesDc: {},
      componentReadings: [],
      dmm: { vr: 0, vz: 0, izMa: 0, vbe: 0, vce: 0, vbc: 0, ibUa: 0, icMa: 0, vOutDc: 0 },
    };
  }

  if (components.length === 0) {
    diagnostics.push({
      level: 'info',
      message: 'Breadboard is empty. Drag components from the sidebar onto the breadboard or load the Reference Circuit.',
    });
  }

  // Decide whether we run transient AC simulation or DC operating point + I-V sweep
  const isAcExp = experimentId === 3 || experimentId === 4 || experimentId === 6 || experimentId === 7;
  const freq = Math.max(50, instruments.acFreqHz);
  const period = 1 / freq;
  const amp = instruments.acVpp / 2;

  const capPrevV = new Map<string, number>();
  let vGuess = new Float64Array(net.numNodes + 1);

  const timeS: number[] = [];
  const ch1: number[] = [];
  const ch2: number[] = [];

  const probeRedNode = dmmProbes?.red ? net.terminalToNode.get(dmmProbes.red) : undefined;
  const probeBlackNode = dmmProbes?.black ? net.terminalToNode.get(dmmProbes.black) : undefined;
  const probeSamples: number[] = [];

  if (isAcExp) {
    // Check if there are capacitors so we run enough cycles to reach steady-state ripple/clamping
    const hasCap = net.components.some(
      (c) => c.comp.kind === 'capacitor_ceramic' || c.comp.kind === 'capacitor_electrolytic'
    );
    const warmupCycles = hasCap ? 5 : 1;
    const captureCycles = 2;
    const stepsPerCycle = 72;
    const totalSteps = (warmupCycles + captureCycles) * stepsPerCycle;
    const dt = period / stepsPerCycle;

    for (let step = 0; step < totalSteps; step++) {
      const t = step * dt;
      const phase = 2 * Math.PI * freq * t;
      let vAc = 0;
      if (instruments.acWaveform === 'square') {
        vAc = Math.sin(phase) >= 0 ? amp : -amp;
      } else if (instruments.acWaveform === 'triangle') {
        vAc = (2 / Math.PI) * Math.asin(Math.sin(phase)) * amp;
      } else {
        vAc = amp * Math.sin(phase);
      }

      vGuess = solveNonlinearStep({
        net,
        vAc,
        vDc1: instruments.vdc1,
        vDc2: instruments.vdc2,
        dt,
        capPrevV,
        vGuess,
      });

      // Update capacitor state voltages
      for (const item of net.components) {
        if (item.comp.kind === 'capacitor_ceramic' || item.comp.kind === 'capacitor_electrolytic') {
          capPrevV.set(item.comp.id, vGuess[item.nodes[0]] - vGuess[item.nodes[1]]);
        }
      }

      if (step >= warmupCycles * stepsPerCycle) {
        const tRel = (step - warmupCycles * stepsPerCycle) * dt;
        timeS.push(tRel);
        // For Exp 4 (bridge rectifier), CH1 measures differential AC input if SIG- is not GND, else node voltage
        const vCh1 =
          experimentId === 4 && net.sigNeg !== 0
            ? vGuess[net.sigPos] - vGuess[net.sigNeg]
            : vGuess[net.ch1Node];
        const vCh2 = vGuess[net.ch2Node];
        ch1.push(vCh1);
        ch2.push(vCh2);

        if (probeRedNode !== undefined && probeBlackNode !== undefined) {
          probeSamples.push((vGuess[probeRedNode] ?? 0) - (vGuess[probeBlackNode] ?? 0));
        }
      }
    }
  } else {
    // DC Operating Point (Exp 5 Zener, Exp 9 CE Transistor)
    vGuess = solveNonlinearStep({
      net,
      vAc: 0,
      vDc1: instruments.vdc1,
      vDc2: instruments.vdc2,
      dt: 0,
      capPrevV,
      vGuess,
    });

    // Populate flat DC traces for oscilloscope view too
    const numPts = 120;
    for (let i = 0; i < numPts; i++) {
      timeS.push((i / numPts) * 0.002);
      ch1.push(vGuess[net.ch1Node]);
      ch2.push(vGuess[net.ch2Node]);
    }
  }

  // Extract terminal DC / last-step voltages
  const nodeVoltagesDc: Record<string, number> = {};
  for (const [termId, nIdx] of net.terminalToNode.entries()) {
    nodeVoltagesDc[termId] = vGuess[nIdx] ?? 0;
  }

  // Compute component readings (for DMM, LED brightness, BJT Q-point)
  const componentReadings: ComponentReading[] = [];
  const dmm: SimulationResult['dmm'] = {};

  for (const item of net.components) {
    const { comp, nodes } = item;
    if (comp.kind === 'resistor') {
      const vDrop = vGuess[nodes[0]] - vGuess[nodes[1]];
      const iMa = (vDrop / Math.max(1, comp.value)) * 1000;
      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vDrop,
        currentMa: iMa,
      });
      if (experimentId === 5 && dmm.vr === undefined) {
        dmm.vr = Math.abs(vDrop);
        dmm.izMa = Math.abs(iMa);
      }
    } else if (comp.kind === 'meter_ammeter') {
      const vDrop = vGuess[nodes[0]] - vGuess[nodes[1]];
      const iMa = vDrop * 1000; // 1 Ohm shunt -> I(A) = vDrop / 1 -> mA = vDrop * 1000
      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vDrop,
        currentMa: iMa,
      });
    } else if (comp.kind === 'meter_voltmeter') {
      const vDrop = vGuess[nodes[0]] - vGuess[nodes[1]];
      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vDrop,
        currentMa: (vDrop / 1e7) * 1000,
      });
    } else if (comp.kind === 'zener_6v') {
      const vd = vGuess[nodes[0]] - vGuess[nodes[1]]; // Anode - Cathode
      const { id } = diodeEval(vd, 0.7, 15, 1e7, comp.value, 8);
      const vzReverse = -vd; // Cathode - Anode
      let region: ComponentReading['region'] = 'Reverse';
      if (vd > 0.55) region = 'Forward';
      else if (vzReverse >= comp.value - 0.15) region = 'Breakdown';

      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vzReverse,
        currentMa: -id * 1000,
        region,
      });
      if (experimentId === 5) {
        // Report cathode-to-ground or across Zener positive magnitude cleanly
        dmm.vz = Math.abs(vd);
        dmm.izMa = Math.abs(id * 1000);
        if (region === 'Forward' && instruments.vdc1 > 1.5) {
          diagnostics.push({
            level: 'warning',
            message: 'Zener diode is forward-biased (clamping near 0.7V). Reverse it so Cathode faces the resistor for 6V regulation.',
          });
        }
      }
    } else if (comp.kind === 'diode_1n4007' || comp.kind === 'led_red' || comp.kind === 'led_green') {
      const vd = vGuess[nodes[0]] - vGuess[nodes[1]];
      const vf = comp.kind === 'led_red' || comp.kind === 'led_green' ? 2.0 : 0.7;
      const rOn = comp.kind === 'led_red' || comp.kind === 'led_green' ? 25 : 15;
      const { id } = diodeEval(vd, vf, rOn, 1e7);
      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vd,
        currentMa: id * 1000,
        region: vd > vf - 0.15 ? 'Forward' : 'Reverse',
      });
    } else if (comp.kind === 'npn_c829') {
      const vE = vGuess[nodes[0]];
      const vB = vGuess[nodes[1]];
      const vC = vGuess[nodes[2]];
      const vbe = vB - vE;
      const vce = vC - vE;
      const vbc = vB - vC;
      const bjt = bjtEval(vbe, vbc, comp.value || 120);
      const ibUa = bjt.ib * 1e6;
      const icMa = bjt.ic * 1e3;

      let region: ComponentReading['region'] = 'Cutoff';
      if (vbe > 0.5 && vbc > 0.4) region = 'Saturation';
      else if (vbe > 0.5 && vce > 0.25) region = 'Active';
      else if (vbe > 0.5) region = 'Saturation';

      componentReadings.push({
        componentId: comp.id,
        label: comp.label,
        kind: comp.kind,
        voltageAcross: vce,
        currentMa: icMa,
        vbe,
        vce,
        ibUa,
        icMa,
        region,
      });

      if (experimentId === 9) {
        dmm.vbe = vbe;
        dmm.vce = vce;
        dmm.vbc = vbc;
        dmm.ibUa = ibUa;
        dmm.icMa = icMa;
      }
    }
  }

  // Generate live I-V characteristic sweeps for Exp 5 (Zener) & Exp 9 (CE Transistor)
  let ivSweep: SimulationResult['ivSweep'];

  if (experimentId === 5 && net.components.some((c) => c.comp.kind === 'zener_6v')) {
    const zenerComp = net.components.find((c) => c.comp.kind === 'zener_6v')!;
    const pts: { x: number; y: number }[] = [];
    let sweepGuess = new Float64Array(net.numNodes + 1);
    for (let vSup = 0; vSup <= 12.01; vSup += 0.5) {
      sweepGuess = solveNonlinearStep({
        net,
        vAc: 0,
        vDc1: vSup,
        vDc2: 0,
        dt: 0,
        capPrevV,
        vGuess: sweepGuess,
      });
      const vd = sweepGuess[zenerComp.nodes[0]] - sweepGuess[zenerComp.nodes[1]];
      const { id } = diodeEval(vd, 0.7, 15, 1e7, zenerComp.comp.value, 8);
      pts.push({ x: Math.abs(vd), y: Math.abs(id * 1000) });
    }
    ivSweep = {
      xLabel: 'VZ (Volts)',
      yLabel: 'IZ (mA)',
      curves: [{ name: 'Measured Zener I-V', color: '#06b6d4', points: pts }],
      operatingPoint:
        dmm.vz !== undefined && dmm.izMa !== undefined
          ? { x: dmm.vz, y: dmm.izMa, label: `Q (${dmm.vz.toFixed(2)}V, ${dmm.izMa.toFixed(2)}mA)` }
          : undefined,
    };
  } else if (experimentId === 9 && net.components.some((c) => c.comp.kind === 'npn_c829')) {
    const qComp = net.components.find((c) => c.comp.kind === 'npn_c829')!;
    const vbbLevels = [
      { vbb: 0.72, label: 'VBB = 0.72V', color: '#38bdf8' },
      { vbb: 0.76, label: 'VBB = 0.76V', color: '#06b6d4' },
      { vbb: 0.80, label: 'VBB = 0.80V', color: '#f59e0b' },
    ];
    const curves = vbbLevels.map((lvl) => {
      const pts: { x: number; y: number }[] = [];
      let sweepGuess = new Float64Array(net.numNodes + 1);
      for (let vcc = 0; vcc <= 15.01; vcc += 0.75) {
        sweepGuess = solveNonlinearStep({
          net,
          vAc: 0,
          vDc1: lvl.vbb,
          vDc2: vcc,
          dt: 0,
          capPrevV,
          vGuess: sweepGuess,
        });
        const vE = sweepGuess[qComp.nodes[0]];
        const vB = sweepGuess[qComp.nodes[1]];
        const vC = sweepGuess[qComp.nodes[2]];
        const bjt = bjtEval(vB - vE, vB - vC, qComp.comp.value || 120);
        pts.push({ x: Math.max(0, vC - vE), y: Math.max(0, bjt.ic * 1000) });
      }
      return { name: lvl.label, color: lvl.color, points: pts };
    });

    ivSweep = {
      xLabel: 'VCE (Volts)',
      yLabel: 'IC (mA)',
      curves,
      operatingPoint:
        dmm.vce !== undefined && dmm.icMa !== undefined
          ? { x: Math.max(0, dmm.vce), y: Math.max(0, dmm.icMa), label: `Q (${dmm.vce.toFixed(2)}V, ${dmm.icMa.toFixed(2)}mA)` }
          : undefined,
    };
  }

  const ch1Metrics = computeWaveformMetrics(ch1, timeS, freq);
  const ch2Metrics = computeWaveformMetrics(ch2, timeS, freq);
  dmm.vOutDc = ch2Metrics.vDc;

  // Compute interactive 2-probe Digital Multimeter reading between Red (+) and Black (−) probes
  if (probeRedNode !== undefined && probeBlackNode !== undefined) {
    dmm.probeConnected = true;
    if (probeSamples.length > 1) {
      const pm = computeWaveformMetrics(probeSamples, timeS, freq);
      dmm.probeVdc = pm.vDc;
      dmm.probeVacRms = Math.sqrt(Math.max(0, pm.vRms * pm.vRms - pm.vDc * pm.vDc));
    } else {
      const vDiff = (vGuess[probeRedNode] ?? 0) - (vGuess[probeBlackNode] ?? 0);
      dmm.probeVdc = vDiff;
      dmm.probeVacRms = 0;
    }
  } else {
    dmm.probeConnected = false;
  }

  // Helpful connectivity diagnostics
  if (isAcExp && components.length > 0 && ch2Metrics.vpp < 0.05 && Math.abs(ch2Metrics.vDc) < 0.05) {
    diagnostics.push({
      level: 'warning',
      message: 'Scope CH2 reads ~0.00V. Verify CH2 probe is wired to the output node and all ground returns are connected.',
    });
  }

  return {
    valid: true,
    shortCircuit: false,
    diagnostics,
    timeS,
    ch1,
    ch2,
    ch1Metrics,
    ch2Metrics,
    nodeVoltagesDc,
    componentReadings,
    dmm,
    ivSweep,
  };
}
