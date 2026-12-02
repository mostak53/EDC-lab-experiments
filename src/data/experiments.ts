import { ExperimentId, ExperimentSpec } from '../types/lab';

export const EXPERIMENTS: Record<ExperimentId, ExperimentSpec> = {
  3: {
    id: 3,
    shortLabel: 'Exp 3',
    title: 'Half Wave Diode Rectifier Circuit',
    manualRef: 'CSE 216 · Experiment 03 · Fig 4.2',
    objective:
      'Build a single-diode half-wave rectifier with load resistor and parallel filter capacitors to observe rectification and ripple reduction on the oscilloscope.',
    theorySummary:
      'During the positive half-cycle of the AC input, diode 1N4007 is forward-biased (drop ≈ 0.7V) and conducts current through the load resistor RL. During the negative half-cycle, it is reverse-biased and blocks current. Adding a parallel capacitor C charges to the peak voltage and discharges slowly through RL, lowering the ripple factor.',
    procedure: [
      'Connect AC Signal (+) to Diode Anode and AC Signal (−) to Trainer GND.',
      'Place 1N4007 Diode (Anode → Cathode) feeding the load node, and connect 10 kΩ Resistor from the load node to GND.',
      'Probe Input (CH1) at AC Signal (+) and Output (CH2) across the 10 kΩ Load Resistor.',
      'Set Signal Generator to 10 Vp-p, 1 kHz sine wave. Observe unfiltered half-wave output.',
      'Drag and drop filter capacitors (0.22 µF, 0.47 µF, 1 µF, 10 µF, 47 µF) in parallel with the 10 kΩ load and record ripple reduction in the Data Table.',
    ],
    apparatus: ['1N4007 Diode (1)', '10 kΩ / 1 kΩ Resistor', 'Filter Capacitors (0.22–47 µF)', 'Signal Generator (10 Vp-p, 1 kHz)', '2-Ch Oscilloscope'],
    palette: [
      { kind: 'diode_1n4007', name: '1N4007 Diode', value: 0.7, valueLabel: '1N4007', span: 4, description: 'Silicon p-n rectifier diode (Vf ≈ 0.7V)' },
      { kind: 'resistor', name: 'Load Resistor 10 kΩ', value: 10000, valueLabel: '10 kΩ', span: 4, description: 'Experimental load resistor RL (Fig 4.2)' },
      { kind: 'resistor', name: 'Resistor 1 kΩ', value: 1000, valueLabel: '1 kΩ', span: 4, description: 'Alternate load resistor (manual table)' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.22 µF', value: 0.22e-6, valueLabel: '0.22 µF', span: 2, description: 'Light filter capacitor (Step 3)' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.47 µF', value: 0.47e-6, valueLabel: '0.47 µF', span: 2, description: 'Table filter capacitor' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 1.0 µF', value: 1.0e-6, valueLabel: '1.0 µF', span: 2, description: 'Medium filter capacitor (Step 4)' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 10 µF', value: 10e-6, valueLabel: '10 µF', span: 2, description: 'Heavy smoothing capacitor (Step 5)' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 47 µF', value: 47e-6, valueLabel: '47 µF', span: 2, description: 'High-capacitance low-ripple filter' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 10,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 0,
      vdc2: 0,
      voltsPerDiv: 2,
      timePerDivMs: 0.25,
      showCh1: true,
      showCh2: true,
    },
    referenceComponents: [
      { id: 'e3_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C8', span: 4, rotation: 0 },
      { id: 'e3_r1', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'D12', span: 4, rotation: 90 },
    ],
    referenceWires: [
      { id: 'e3_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
      { id: 'e3_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e3_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
      { id: 'e3_w4', from: 'I12', to: 'BN11', color: '#1e293b' },
      { id: 'e3_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
      { id: 'e3_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
    ],
    faults: [
      {
        id: 'e3_f1',
        title: 'Inverted Half-Wave Output',
        symptom: 'Oscilloscope CH2 shows negative half-cycles (−4.3V) instead of positive rectified pulses (+4.3V).',
        hint: 'Inspect diode D1 cathode silver band orientation on the breadboard. Rotate D1 by 180° (press R).',
        components: [
          { id: 'e3_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C12', span: 4, rotation: 180 },
          { id: 'e3_r1', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'D12', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e3_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e3_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e3_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
          { id: 'e3_w4', from: 'I12', to: 'BN11', color: '#1e293b' },
          { id: 'e3_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e3_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const ok = res.valid && !res.shortCircuit && res.ch2Metrics.vMax > 3.5 && res.ch2Metrics.vMin >= -0.2;
          return {
            passed: ok,
            feedback: ok
              ? 'Fault resolved! Positive half-wave rectification restored (Vmax ≈ 4.3V, Vmin ≈ 0V).'
              : 'Output is still not a positive half-wave. Make sure D1 Anode connects to Col 8 (SIG+) and Cathode to Col 12 (Load).',
          };
        },
      },
      {
        id: 'e3_f2',
        title: 'Floating Load Ground Return',
        symptom: 'Output CH2 floats with distorted/flat voltage because the bottom leg of RL has no ground path.',
        hint: 'Check column 12 bottom strip (rows F–J). Connect a black jumper wire from I12 to the bottom GND rail (BN11).',
        components: [
          { id: 'e3_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e3_r1', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'D12', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e3_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e3_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e3_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
          { id: 'e3_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e3_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const ok = res.valid && !res.shortCircuit && res.ch2Metrics.vMax > 3.5 && res.ch2Metrics.vMin >= -0.2 && res.ch2Metrics.vpp > 0.2;
          return {
            passed: ok,
            feedback: ok
              ? 'Ground return restored! Current now flows cleanly through RL to GND.'
              : 'Load resistor RL still lacks a complete return path to GND. Wire row F–J of Col 12 to the negative rail.',
          };
        },
      },
      {
        id: 'e3_f3',
        title: 'Misaligned Breadboard Column (Open Circuit)',
        symptom: 'CH1 shows full 10 Vp-p input, but CH2 reads 0.00V across the load.',
        hint: 'Look closely at where D1 cathode lands vs where RL top leg is plugged in. They are one column apart!',
        components: [
          { id: 'e3_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e3_r1', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'D13', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e3_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e3_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e3_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
          { id: 'e3_w4', from: 'I13', to: 'BN11', color: '#1e293b' },
          { id: 'e3_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e3_w6', from: 'POST_CH2', to: 'B13', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const ok = res.valid && !res.shortCircuit && res.ch2Metrics.vMax > 3.5 && res.ch2Metrics.vMin >= -0.2;
          return {
            passed: ok,
            feedback: ok
              ? 'Open circuit fixed! Diode cathode and RL now share the same breadboard column.'
              : 'CH2 is still 0V. Drag RL or add a jumper so D1 cathode connects electrically to RL and CH2.',
          };
        },
      },
    ],
    tableColumns: ['fin (Hz)', 'fout (Hz)', 'Condition', 'Vp-p (V)', 'Vmax (V)', 'Vmin (V)', 'Vrms (V)', 'Vdc (V)', 'Ripple γ'],
    mode: 'oscilloscope',
  },

  4: {
    id: 4,
    shortLabel: 'Exp 4',
    title: 'Full Wave Bridge Diode Rectifier Circuit',
    manualRef: 'CSE 216 · Experiment 04 · Fig 5.4',
    objective:
      'Construct a 4-diode full-wave bridge rectifier with a 10 kΩ load and evaluate output waveform frequency, DC level, and ripple factor with filter capacitors and varying frequency.',
    theorySummary:
      'Four 1N4007 diodes arranged in a bridge steer both positive and negative AC half-cycles through the load in the same direction (dropping ≈ 1.4V across two conducting diodes in series). Output ripple frequency doubles to 2×fin, making capacitive filtering far smoother than half-wave rectification.',
    procedure: [
      'Wire the 4-diode bridge (D1–D4) between AC input nodes (SIG+ and SIG−) and DC output nodes (Vout+ and GND).',
      'Connect the 10 kΩ load resistor across Vout+ and GND, and probe Vout+ with CH2 (and SIG+ with CH1).',
      'Apply 10 Vp-p at 1 kHz. Verify both half-cycles appear positive on CH2 (fout = 2 kHz, peak ≈ 3.6V).',
      'Connect filter capacitors (0.22 µF, 0.47 µF, 10 µF, 47 µF) across the load and observe ripple decay.',
      'Sweep Signal Generator frequency from 100 Hz to 10 kHz and observe its effect on filtered ripple.',
    ],
    apparatus: ['1N4007 Diode (4)', '10 kΩ Resistor (1)', 'Capacitors (0.22 µF, 0.47 µF, 10 µF, 47 µF)', 'Signal Generator (100 Hz–10 kHz)', '2-Ch Oscilloscope'],
    palette: [
      { kind: 'diode_1n4007', name: '1N4007 Diode', value: 0.7, valueLabel: '1N4007', span: 4, description: 'Bridge rectifier diode (4 required)' },
      { kind: 'resistor', name: 'Load Resistor 10 kΩ', value: 10000, valueLabel: '10 kΩ', span: 4, description: 'Bridge load resistor RL' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.22 µF', value: 0.22e-6, valueLabel: '0.22 µF', span: 2, description: 'Procedure Step 3 filter cap' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.47 µF', value: 0.47e-6, valueLabel: '0.47 µF', span: 2, description: 'Data table filter cap' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 10 µF', value: 10e-6, valueLabel: '10 µF', span: 2, description: 'Procedure Step 4 filter cap' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 47 µF', value: 47e-6, valueLabel: '47 µF', span: 2, description: 'High-value smoothing cap' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 10,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 0,
      vdc2: 0,
      voltsPerDiv: 2,
      timePerDivMs: 0.25,
      showCh1: true,
      showCh2: true,
    },
    // Bridge nodes:
    // AC_A = Top Col 10 (connected to SIG+)
    // AC_B = Bot Col 10 (connected to SIG-)
    // DC_POS = Top Col 14 (connected to RL top & CH2)
    // DC_NEG = Bot Col 6 (connected to GND & RL bottom)
    // D1: AC_A (C10) -> DC_POS (C14)   [rot 0]
    // D2: DC_NEG (H6) -> AC_B (H10)    [rot 0]
    // D3: AC_B (F10) -> DC_POS (F14)   [rot 0] + jumper E14->F14
    // D4: DC_NEG (D6) -> AC_A (D10)    [rot 0] + jumper E6->F6
    referenceComponents: [
      { id: 'e4_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C10', span: 4, rotation: 0 },
      { id: 'e4_d4', kind: 'diode_1n4007', label: 'D4', value: 0.7, valueLabel: '1N4007', anchorHole: 'D6', span: 4, rotation: 0 },
      { id: 'e4_d3', kind: 'diode_1n4007', label: 'D3', value: 0.7, valueLabel: '1N4007', anchorHole: 'G10', span: 4, rotation: 0 },
      { id: 'e4_d2', kind: 'diode_1n4007', label: 'D2', value: 0.7, valueLabel: '1N4007', anchorHole: 'H6', span: 4, rotation: 0 },
      { id: 'e4_rl', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'C18', span: 4, rotation: 90 },
    ],
    referenceWires: [
      { id: 'e4_w1', from: 'POST_SIG_POS', to: 'A10', color: '#ef4444' },
      { id: 'e4_w2', from: 'POST_SIG_NEG', to: 'J10', color: '#64748b' },
      { id: 'e4_w3', from: 'E6', to: 'F6', color: '#1e293b' }, // Tie DC_NEG top & bottom
      { id: 'e4_w4', from: 'E14', to: 'F14', color: '#f97316' }, // Tie DC_POS top & bottom
      { id: 'e4_w5', from: 'POST_GND', to: 'A6', color: '#1e293b' },
      { id: 'e4_w6', from: 'B14', to: 'B18', color: '#f97316' }, // DC_POS to RL top
      { id: 'e4_w7', from: 'I18', to: 'BN15', color: '#1e293b' }, // RL bottom to GND rail
      { id: 'e4_w8', from: 'I6', to: 'BN5', color: '#1e293b' }, // DC_NEG to GND rail
      { id: 'e4_w9', from: 'POST_CH1', to: 'B10', color: '#eab308' },
      { id: 'e4_w10', from: 'POST_CH2', to: 'A18', color: '#06b6d4' },
    ],
    faults: [
      {
        id: 'e4_f1',
        title: 'Missing Negative Half-Cycle (Open Bridge Leg)',
        symptom: 'CH2 outputs half-wave pulses at 1 kHz instead of full-wave pulses at 2 kHz.',
        hint: 'One of the bridge diodes (D3) is reversed, blocking the negative AC half-cycle from reaching RL. Select D3 and rotate 180°.',
        components: [
          { id: 'e4_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C10', span: 4, rotation: 0 },
          { id: 'e4_d4', kind: 'diode_1n4007', label: 'D4', value: 0.7, valueLabel: '1N4007', anchorHole: 'D6', span: 4, rotation: 0 },
          { id: 'e4_d3', kind: 'diode_1n4007', label: 'D3', value: 0.7, valueLabel: '1N4007', anchorHole: 'G14', span: 4, rotation: 180 },
          { id: 'e4_d2', kind: 'diode_1n4007', label: 'D2', value: 0.7, valueLabel: '1N4007', anchorHole: 'H6', span: 4, rotation: 0 },
          { id: 'e4_rl', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'C18', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e4_w1', from: 'POST_SIG_POS', to: 'A10', color: '#ef4444' },
          { id: 'e4_w2', from: 'POST_SIG_NEG', to: 'J10', color: '#64748b' },
          { id: 'e4_w3', from: 'E6', to: 'F6', color: '#1e293b' },
          { id: 'e4_w4', from: 'E14', to: 'F14', color: '#f97316' },
          { id: 'e4_w5', from: 'POST_GND', to: 'A6', color: '#1e293b' },
          { id: 'e4_w6', from: 'B14', to: 'B18', color: '#f97316' },
          { id: 'e4_w7', from: 'I18', to: 'BN15', color: '#1e293b' },
          { id: 'e4_w8', from: 'I6', to: 'BN5', color: '#1e293b' },
          { id: 'e4_w9', from: 'POST_CH1', to: 'B10', color: '#eab308' },
          { id: 'e4_w10', from: 'POST_CH2', to: 'A18', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const ok =
            res.valid &&
            !res.shortCircuit &&
            res.ch2Metrics.vMax > 2.8 &&
            res.ch2Metrics.vDc > 1.8 &&
            res.ch2Metrics.freqOutHz >= inst.acFreqHz * 1.7;
          return {
            passed: ok,
            feedback: ok
              ? 'Full-wave bridge restored! Both half-cycles conduct at 2× input frequency.'
              : 'Still seeing half-wave output. Ensure D3 Anode is on Col 10 (SIG−) and Cathode is on Col 14 (DC+).',
          };
        },
      },
      {
        id: 'e4_f2',
        title: 'Disconnected Bridge Positive Rail',
        symptom: 'CH2 reads flat 0V even though all four diodes are oriented correctly.',
        hint: 'Check the jumper connecting the bridge DC+ junction (Col 14) to the load resistor RL (Col 18).',
        components: [
          { id: 'e4_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'C10', span: 4, rotation: 0 },
          { id: 'e4_d4', kind: 'diode_1n4007', label: 'D4', value: 0.7, valueLabel: '1N4007', anchorHole: 'D6', span: 4, rotation: 0 },
          { id: 'e4_d3', kind: 'diode_1n4007', label: 'D3', value: 0.7, valueLabel: '1N4007', anchorHole: 'G10', span: 4, rotation: 0 },
          { id: 'e4_d2', kind: 'diode_1n4007', label: 'D2', value: 0.7, valueLabel: '1N4007', anchorHole: 'H6', span: 4, rotation: 0 },
          { id: 'e4_rl', kind: 'resistor', label: 'RL', value: 10000, valueLabel: '10 kΩ', anchorHole: 'C18', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e4_w1', from: 'POST_SIG_POS', to: 'A10', color: '#ef4444' },
          { id: 'e4_w2', from: 'POST_SIG_NEG', to: 'J10', color: '#64748b' },
          { id: 'e4_w3', from: 'E6', to: 'F6', color: '#1e293b' },
          { id: 'e4_w4', from: 'E14', to: 'F14', color: '#f97316' },
          { id: 'e4_w5', from: 'POST_GND', to: 'A6', color: '#1e293b' },
          { id: 'e4_w7', from: 'I18', to: 'BN15', color: '#1e293b' },
          { id: 'e4_w8', from: 'I6', to: 'BN5', color: '#1e293b' },
          { id: 'e4_w9', from: 'POST_CH1', to: 'B10', color: '#eab308' },
          { id: 'e4_w10', from: 'POST_CH2', to: 'A18', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const ok =
            res.valid &&
            !res.shortCircuit &&
            res.ch2Metrics.vMax > 2.8 &&
            res.ch2Metrics.freqOutHz >= inst.acFreqHz * 1.7;
          return {
            passed: ok,
            feedback: ok
              ? 'Bridge positive bus connected! Full-wave output is now live across RL.'
              : 'No full-wave voltage across RL yet. Run a jumper wire from B14 to B18.',
          };
        },
      },
    ],
    tableColumns: ['fin (Hz)', 'fout (Hz)', 'Condition', 'Vp-p (V)', 'Vmax (V)', 'Vmin (V)', 'Vrms (V)', 'Vdc (V)', 'Ripple γ'],
    mode: 'oscilloscope',
  },

  5: {
    id: 5,
    shortLabel: 'Exp 5',
    title: 'Zener Diode Characteristics & Regulator',
    manualRef: 'CSE 216 · Experiment 05 · Fig 3.3',
    objective:
      'Measure reverse-bias breakdown characteristics (VR, VZ, IZ) of a 6V Zener diode across 0–12V DC supply and plot the Zener I-V characteristic curve.',
    theorySummary:
      'Unlike an ordinary diode, a Zener diode is designed to operate safely in reverse breakdown. Below VZ (6.0V), virtually zero current flows so VZ tracks supply V. Once V exceeds 6.0V, the Zener enters sharp breakdown and regulates VZ ≈ 6.0V while excess voltage drops across the 470 Ω series limiting resistor.',
    procedure: [
      'Connect DC Supply 1 (+) to the 470 Ω series current-limiting resistor and DC Supply 1 (−) to Trainer GND.',
      'Connect the 6V Zener Diode in REVERSE BIAS: Cathode (black band) to the resistor output node, Anode to GND.',
      'Open the Lab Sheet to view the Digital Multimeter (VR, VZ, IZ) and live I-V characteristic curve.',
      'Vary DC Supply V from 0V to 12.0V in 0.5V steps (Table 3.1) and click Record Reading at each step.',
      'Verify the breakdown knee near VZ = 6.0V where IZ rises steeply while VZ stays regulated.',
    ],
    apparatus: ['6V Zener Diode (1)', '470 Ω / 1 kΩ Resistor', 'Variable DC Power Supply (0–12V)', 'Digital Multimeter'],
    palette: [
      { kind: 'zener_6v', name: '6V Zener Diode', value: 6.0, valueLabel: '6V Zener', span: 4, description: '6.0V reverse breakdown regulator diode' },
      { kind: 'resistor', name: 'Resistor 470 Ω', value: 470, valueLabel: '470 Ω', span: 4, description: 'Series current-limiting resistor (Fig 3.3)' },
      { kind: 'resistor', name: 'Resistor 1 kΩ', value: 1000, valueLabel: '1 kΩ', span: 4, description: 'Optional load / series resistor' },
      { kind: 'meter_voltmeter', name: 'DC Voltmeter', value: 1e7, valueLabel: 'Voltmeter', span: 4, description: 'Place in parallel to read VR or VZ' },
      { kind: 'meter_ammeter', name: 'DC Ammeter', value: 1, valueLabel: 'Ammeter', span: 3, description: 'Place in series to read IZ (mA)' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 0,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 9.0,
      vdc2: 0,
      voltsPerDiv: 2,
      timePerDivMs: 0.5,
      showCh1: true,
      showCh2: true,
    },
    // V_DC1+ -> A8 -> 470 Ohm (C8..C12) -> Zener Cathode at D12, Anode at H12 (rotation 270 puts Anode at H12, Cathode at D12!)
    referenceComponents: [
      { id: 'e5_r1', kind: 'resistor', label: 'RS', value: 470, valueLabel: '470 Ω', anchorHole: 'C8', span: 4, rotation: 0 },
      { id: 'e5_z1', kind: 'zener_6v', label: 'DZ', value: 6.0, valueLabel: '6V Zener', anchorHole: 'H12', span: 4, rotation: 270 },
    ],
    referenceWires: [
      { id: 'e5_w1', from: 'POST_VB_POS', to: 'A8', color: '#f59e0b' },
      { id: 'e5_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e5_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
      { id: 'e5_w4', from: 'J12', to: 'BN11', color: '#1e293b' },
      { id: 'e5_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
      { id: 'e5_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
    ],
    faults: [
      {
        id: 'e5_f1',
        title: 'Zener Clamping at 0.7V Instead of 6.0V',
        symptom: 'With supply at 9.0V, VZ reads only ~0.72V and IZ is huge (~17.6 mA) instead of regulating at 6.0V.',
        hint: 'The Zener diode is connected in forward bias! Select DZ and rotate 180° (press R twice) so its black Cathode band faces the 470 Ω resistor.',
        components: [
          { id: 'e5_r1', kind: 'resistor', label: 'RS', value: 470, valueLabel: '470 Ω', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e5_z1', kind: 'zener_6v', label: 'DZ', value: 6.0, valueLabel: '6V Zener', anchorHole: 'D12', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e5_w1', from: 'POST_VB_POS', to: 'A8', color: '#f59e0b' },
          { id: 'e5_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e5_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
          { id: 'e5_w4', from: 'J12', to: 'BN11', color: '#1e293b' },
          { id: 'e5_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e5_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const vz = res.dmm.vz ?? 0;
          const ok = res.valid && !res.shortCircuit && inst.vdc1 >= 7 && vz >= 5.7 && vz <= 6.4;
          return {
            passed: ok,
            feedback: ok
              ? `Regulator fixed! Zener operates in reverse breakdown at VZ = ${vz.toFixed(2)}V.`
              : `VZ is currently ${vz.toFixed(2)}V (ensure supply V ≥ 7V and Zener Cathode connects to RS while Anode connects to GND).`,
          };
        },
      },
      {
        id: 'e5_f2',
        title: 'No Regulation (VZ Tracks Supply Directly)',
        symptom: 'At V = 9.0V, VZ reads 9.00V and VR = 0.00V, IZ = 0.00 mA.',
        hint: 'The Zener anode is not connected to GND, leaving the Zener branch open. Wire J12 to the negative ground rail.',
        components: [
          { id: 'e5_r1', kind: 'resistor', label: 'RS', value: 470, valueLabel: '470 Ω', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e5_z1', kind: 'zener_6v', label: 'DZ', value: 6.0, valueLabel: '6V Zener', anchorHole: 'H12', span: 4, rotation: 270 },
        ],
        wires: [
          { id: 'e5_w1', from: 'POST_VB_POS', to: 'A8', color: '#f59e0b' },
          { id: 'e5_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e5_w3', from: 'POST_GND', to: 'BN10', color: '#1e293b' },
          { id: 'e5_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e5_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const vz = res.dmm.vz ?? 0;
          const iz = res.dmm.izMa ?? 0;
          const ok = res.valid && !res.shortCircuit && vz >= 5.7 && vz <= 6.4 && iz > 1.0;
          return {
            passed: ok,
            feedback: ok
              ? `Fixed! Zener breakdown current IZ = ${iz.toFixed(2)} mA is regulating VZ = ${vz.toFixed(2)}V.`
              : 'Zener current is still zero. Connect the Zener anode (Col 12 bottom strip) to GND.',
          };
        },
      },
    ],
    tableColumns: ['V Supply (V)', 'VR (V)', 'VZ (V)', 'IZ = VR/R (mA)'],
    mode: 'dc_characteristic',
  },

  6: {
    id: 6,
    shortLabel: 'Exp 6',
    title: 'Biased Diode Clipper Circuit',
    manualRef: 'CSE 216 · Experiment 06 · Fig 6.4',
    objective:
      'Construct positive and negative biased parallel diode clippers using a 100 kΩ resistor, 1N4007 diode, and variable DC bias VB to clip peaks at ±(VB + 0.7V).',
    theorySummary:
      'In a parallel biased clipper (Fig 6.4a), the diode conducts whenever the input exceeds VB + 0.7V, shunting excess voltage through the DC bias source so Vout is clipped flat at +(VB + 0.7V). Reversing both diode orientation and VB polarity (Fig 6.4b) clips the negative half-cycle at −(VB + 0.7V).',
    procedure: [
      'Connect AC Signal (+) through the 100 kΩ series resistor to output node Vo.',
      'For Positive Clipper (Fig 6.4a): connect 1N4007 Anode to Vo, Cathode to DC Supply VB (+), and VB (−) to GND.',
      'Set Signal Generator to 10 Vp-p (5V peak), 1 kHz sine wave, and set DC bias VB = 2.5V.',
      'Observe CH1 (Vin) and CH2 (Vout): positive peaks clip sharply at +3.2V (VB + 0.7V) while negative peaks reach −5.0V.',
      'Try varying VB (0V to 4V) or flipping diode & VB polarity to test the negative clipper (Fig 6.4b).',
    ],
    apparatus: ['1N4007 Diode (1)', '100 kΩ Resistor (1)', 'Signal Generator (5V peak, 1 kHz)', 'Variable DC Supply VB (2.5V)', '2-Ch Oscilloscope'],
    palette: [
      { kind: 'diode_1n4007', name: '1N4007 Diode', value: 0.7, valueLabel: '1N4007', span: 4, description: 'Parallel clipping diode' },
      { kind: 'resistor', name: 'Resistor 100 kΩ', value: 100000, valueLabel: '100 kΩ', span: 4, description: 'Series current-limiting resistor (Fig 6.4)' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.1 µF', value: 0.1e-6, valueLabel: '0.1 µF', span: 2, description: 'Optional lab kit capacitor' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 10,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 2.5,
      vdc2: 0,
      voltsPerDiv: 2,
      timePerDivMs: 0.25,
      showCh1: true,
      showCh2: true,
    },
    referenceComponents: [
      { id: 'e6_r1', kind: 'resistor', label: 'R1', value: 100000, valueLabel: '100 kΩ', anchorHole: 'C8', span: 4, rotation: 0 },
      { id: 'e6_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'D12', span: 4, rotation: 90 },
    ],
    referenceWires: [
      { id: 'e6_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
      { id: 'e6_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e6_w3', from: 'POST_VB_POS', to: 'I12', color: '#f59e0b' },
      { id: 'e6_w4', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e6_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
      { id: 'e6_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
    ],
    faults: [
      {
        id: 'e6_f1',
        title: 'Clipping at +0.7V Instead of +3.2V',
        symptom: 'Even with VB set to 2.5V, the positive peak clips down at +0.7V instead of +3.2V.',
        hint: 'Check the wire connected to diode D1 cathode (row I12). It was accidentally wired to GND instead of DC Supply VB (+)!',
        components: [
          { id: 'e6_r1', kind: 'resistor', label: 'R1', value: 100000, valueLabel: '100 kΩ', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e6_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'D12', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e6_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e6_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e6_w3', from: 'POST_GND', to: 'I12', color: '#1e293b' },
          { id: 'e6_w4', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e6_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e6_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const expectedClip = inst.vdc1 + 0.7;
          const ok =
            res.valid &&
            !res.shortCircuit &&
            Math.abs(res.ch2Metrics.vMax - expectedClip) < 0.4 &&
            res.ch2Metrics.vMin < -4.2;
          return {
            passed: ok,
            feedback: ok
              ? `Fixed! Positive peak now clips accurately at +${res.ch2Metrics.vMax.toFixed(2)}V (VB + 0.7V).`
              : `Current Vmax is ${res.ch2Metrics.vMax.toFixed(2)}V. Replace the GND wire at I12 with a wire from POST_VB_POS (V1+) to I12.`,
          };
        },
      },
      {
        id: 'e6_f2',
        title: 'Output Waveform Completely Unclipped',
        symptom: 'CH2 matches CH1 identically (+5V to −5V) with zero clipping.',
        hint: 'Check DC bias supply return! VB (−) is floating and not referenced to GND, so no current can flow through the diode branch.',
        components: [
          { id: 'e6_r1', kind: 'resistor', label: 'R1', value: 100000, valueLabel: '100 kΩ', anchorHole: 'C8', span: 4, rotation: 0 },
          { id: 'e6_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'D12', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e6_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e6_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e6_w3', from: 'POST_VB_POS', to: 'I12', color: '#f59e0b' },
          { id: 'e6_w5', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e6_w6', from: 'POST_CH2', to: 'B12', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const expectedClip = inst.vdc1 + 0.7;
          const ok = res.valid && !res.shortCircuit && Math.abs(res.ch2Metrics.vMax - expectedClip) < 0.4;
          return {
            passed: ok,
            feedback: ok
              ? 'Bias ground return restored! Positive clipping is now active.'
              : 'Waveform is still unclipped. Connect a jumper wire between V1− and GND binding posts.',
          };
        },
      },
    ],
    tableColumns: ['Signal', 'Frequency (Hz)', 'Vp-p (V)', 'Vmax (V)', 'Vmin (V)'],
    mode: 'oscilloscope',
  },

  7: {
    id: 7,
    shortLabel: 'Exp 7',
    title: 'Biased Diode Clamping Circuit',
    manualRef: 'CSE 216 · Experiment 07 · Fig 7.2',
    objective:
      'Build positive and negative biased DC clamping circuits (0.1 µF capacitor, 1N4007 diode, 100 kΩ resistor) to shift an AC waveform vertically by a controlled DC level without distorting its peak-to-peak amplitude.',
    theorySummary:
      'In a diode clamper, the series 0.1 µF capacitor charges rapidly through the conducting diode during one half-cycle until it locks a DC offset voltage across itself. Because RC = 100 kΩ × 0.1 µF = 10 ms is much larger than the 1 ms period (1 kHz), the capacitor holds its charge and shifts the entire waveform up or down.',
    procedure: [
      'Connect AC Signal (+) through the series 0.1 µF capacitor to output node Vo.',
      'Connect the 100 kΩ load resistor from Vo to GND.',
      'For Positive Biased Clamper (Fig 7.2b): connect 1N4007 Cathode to Vo and Anode to VB (+), with VB (−) to GND.',
      'Apply 10 Vp-p (5V peak), 1 kHz sine (or square) wave and vary VB (test at VB = 0V and VB = 5.0V).',
      'Verify that Vp-p stays ~10V while the waveform shifts upward so Vmin clamps near VB − 0.7V (or flip diode for downward clamping).',
    ],
    apparatus: ['1N4007 Diode (1)', '0.1 µF Capacitor (1)', '100 kΩ Resistor (1)', 'Signal Generator (5V peak, 1 kHz)', 'Variable DC Supply VB (0–5V)', '2-Ch Oscilloscope'],
    palette: [
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.1 µF', value: 0.1e-6, valueLabel: '0.1 µF', span: 2, description: 'Series clamping capacitor (Fig 7.2)' },
      { kind: 'capacitor_ceramic', name: 'Capacitor 0.01 µF', value: 0.01e-6, valueLabel: '0.01 µF', span: 2, description: 'Small C to test RC droop effect' },
      { kind: 'capacitor_electrolytic', name: 'Capacitor 1.0 µF', value: 1.0e-6, valueLabel: '1.0 µF', span: 2, description: 'Large C for stiff clamping' },
      { kind: 'diode_1n4007', name: '1N4007 Diode', value: 0.7, valueLabel: '1N4007', span: 4, description: 'Clamping reference diode' },
      { kind: 'resistor', name: 'Resistor 100 kΩ', value: 100000, valueLabel: '100 kΩ', span: 4, description: 'Parallel discharge resistor RL' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 10,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 5.0,
      vdc2: 0,
      voltsPerDiv: 5,
      timePerDivMs: 0.25,
      showCh1: true,
      showCh2: true,
    },
    // Fig 7.2(b) Positive Biased Clamper:
    // SIG+ (Col 8) --[0.1uF C8..C10]--> Vo (Col 10)
    // D1: Anode at H10 (connected to VB+), Cathode at D10 (Vo) [rot 270]
    // RL: 100k from Col 14 (jumpered to Col 10) to GND
    referenceComponents: [
      { id: 'e7_c1', kind: 'capacitor_ceramic', label: 'C1', value: 0.1e-6, valueLabel: '0.1 µF', anchorHole: 'C8', span: 2, rotation: 0 },
      { id: 'e7_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'H10', span: 4, rotation: 270 },
      { id: 'e7_r1', kind: 'resistor', label: 'RL', value: 100000, valueLabel: '100 kΩ', anchorHole: 'D14', span: 4, rotation: 90 },
    ],
    referenceWires: [
      { id: 'e7_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
      { id: 'e7_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e7_w3', from: 'B10', to: 'B14', color: '#06b6d4' },
      { id: 'e7_w4', from: 'POST_VB_POS', to: 'J10', color: '#f59e0b' },
      { id: 'e7_w5', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e7_w6', from: 'POST_GND', to: 'BN12', color: '#1e293b' },
      { id: 'e7_w7', from: 'I14', to: 'BN14', color: '#1e293b' },
      { id: 'e7_w8', from: 'POST_CH1', to: 'B8', color: '#eab308' },
      { id: 'e7_w9', from: 'POST_CH2', to: 'A14', color: '#06b6d4' },
    ],
    faults: [
      {
        id: 'e7_f1',
        title: 'Waveform Clamped Downward Instead of Upward',
        symptom: 'With VB = 5.0V, CH2 shifts downward (Vmax ≈ +5.7V, Vmin ≈ −4.3V) instead of positive clamping (+4.3V to +14.3V).',
        hint: 'Diode D1 is flipped upside down! Rotate D1 180° so its silver Cathode band faces Vo (top strip D10) and Anode connects to VB+.',
        components: [
          { id: 'e7_c1', kind: 'capacitor_ceramic', label: 'C1', value: 0.1e-6, valueLabel: '0.1 µF', anchorHole: 'C8', span: 2, rotation: 0 },
          { id: 'e7_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'D10', span: 4, rotation: 90 },
          { id: 'e7_r1', kind: 'resistor', label: 'RL', value: 100000, valueLabel: '100 kΩ', anchorHole: 'D14', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e7_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e7_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e7_w3', from: 'B10', to: 'B14', color: '#06b6d4' },
          { id: 'e7_w4', from: 'POST_VB_POS', to: 'J10', color: '#f59e0b' },
          { id: 'e7_w5', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e7_w6', from: 'POST_GND', to: 'BN12', color: '#1e293b' },
          { id: 'e7_w7', from: 'I14', to: 'BN14', color: '#1e293b' },
          { id: 'e7_w8', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e7_w9', from: 'POST_CH2', to: 'A14', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const ok = res.valid && !res.shortCircuit && res.ch2Metrics.vMin > inst.vdc1 - 1.4 && res.ch2Metrics.vMax > inst.vdc1 + 7.5;
          return {
            passed: ok,
            feedback: ok
              ? `Positive clamping restored! Waveform now swings from ${res.ch2Metrics.vMin.toFixed(1)}V to ${res.ch2Metrics.vMax.toFixed(1)}V.`
              : `Still not positively clamped (Vmin = ${res.ch2Metrics.vMin.toFixed(1)}V). Rotate D1 so Cathode connects to Vo (top strip).`,
          };
        },
      },
      {
        id: 'e7_f2',
        title: 'Series Capacitor Missing (Acting Like a Clipper)',
        symptom: 'CH2 is clipped flat instead of shifting the full 10 Vp-p waveform vertically.',
        hint: 'Someone replaced the series 0.1 µF capacitor with a jumper wire (or forgot C1)! Remove the wire A8–B10 and place the 0.1 µF capacitor from C8 to C10.',
        components: [
          { id: 'e7_d1', kind: 'diode_1n4007', label: 'D1', value: 0.7, valueLabel: '1N4007', anchorHole: 'H10', span: 4, rotation: 270 },
          { id: 'e7_r1', kind: 'resistor', label: 'RL', value: 100000, valueLabel: '100 kΩ', anchorHole: 'D14', span: 4, rotation: 90 },
        ],
        wires: [
          { id: 'e7_w1', from: 'POST_SIG_POS', to: 'A8', color: '#ef4444' },
          { id: 'e7_w_bad', from: 'C8', to: 'C10', color: '#ef4444' },
          { id: 'e7_w2', from: 'POST_SIG_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e7_w3', from: 'B10', to: 'B14', color: '#06b6d4' },
          { id: 'e7_w4', from: 'POST_VB_POS', to: 'J10', color: '#f59e0b' },
          { id: 'e7_w5', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e7_w6', from: 'POST_GND', to: 'BN12', color: '#1e293b' },
          { id: 'e7_w7', from: 'I14', to: 'BN14', color: '#1e293b' },
          { id: 'e7_w8', from: 'POST_CH1', to: 'B8', color: '#eab308' },
          { id: 'e7_w9', from: 'POST_CH2', to: 'A14', color: '#06b6d4' },
        ],
        verifyFix: (res, inst) => {
          const ok = res.valid && !res.shortCircuit && res.ch2Metrics.vpp > 8.5 && res.ch2Metrics.vMax > inst.vdc1 + 7.0;
          return {
            passed: ok,
            feedback: ok
              ? 'Series clamping capacitor restored! Full peak-to-peak swing is now shifted cleanly.'
              : 'Circuit is not clamping properly. Remove the red jumper C8–C10 and drop a 0.1 µF capacitor across C8–C10.',
          };
        },
      },
    ],
    tableColumns: ['Signal', 'Frequency (Hz)', 'Vp-p (V)', 'Vmax (V)', 'Vmin (V)'],
    mode: 'oscilloscope',
  },

  9: {
    id: 9,
    shortLabel: 'Exp 9',
    title: 'N-P-N Common Emitter (CE) Transistor Characteristics',
    manualRef: 'CSE 216 · Experiment 09 · Fig 1',
    objective:
      'Construct the Common Emitter (CE) circuit using an N-P-N C829 transistor and measure input (IB vs VBE) and output (IC vs VCE) characteristics using dual DC supplies VBB and VCC.',
    theorySummary:
      'In Common Emitter configuration, the Emitter is grounded and shared between input (Base-Emitter) and output (Collector-Emitter). A small base current IB (set by VBB through RB = 1 kΩ) controls a much larger collector current IC = β·IB in the active region (β ≈ 120 for C829), saturating when VCE drops near 0.2V.',
    procedure: [
      'Place the N-P-N C829 Transistor on the breadboard (pins E, B, C in adjacent columns).',
      'Wire Emitter (E) directly to Trainer GND.',
      'Connect Base (B) through the 1 kΩ resistor to DC Supply VBB (V1+), and Collector (C) through the 2 kΩ resistor to DC Supply VCC (VCC+).',
      'For Input Characteristics: fix VCC (0V or 5V), sweep VBB from 0V to 15V, and record VBE and IB.',
      'For Output Characteristics: fix VBB (e.g. 0.8V–1.5V for active region or 5V for manual table), sweep VCC from 0V to 15V, and record VCE and IC.',
    ],
    apparatus: ['N-P-N Transistor C829 (1)', 'Resistors: 1 kΩ, 2 kΩ (plus 500 Ω, 100 Ω)', 'Inline DC Ammeters (IB, IC)', 'Digital Multimeter (VBE, VCE)', 'Dual DC Supply (VBB, VCC)'],
    palette: [
      { kind: 'npn_c829', name: 'NPN Transistor C829', value: 120, valueLabel: 'C829 NPN', span: 1, description: 'TO-92 NPN BJT (Pins: E, B, C; β ≈ 120)' },
      { kind: 'resistor', name: 'Base Resistor 1 kΩ', value: 1000, valueLabel: '1 kΩ', span: 4, description: 'Input base resistor RB (Fig 1)' },
      { kind: 'resistor', name: 'Collector Resistor 2 kΩ', value: 2000, valueLabel: '2 kΩ', span: 4, description: 'Output collector resistor RC (Fig 1)' },
      { kind: 'meter_ammeter', name: 'DC Ammeter (IB / IC)', value: 1, valueLabel: 'Ammeter', span: 3, description: 'Inline series current meter (µA / mA)' },
      { kind: 'meter_voltmeter', name: 'DC Voltmeter (VBE / VCE)', value: 1e7, valueLabel: 'Voltmeter', span: 4, description: 'Parallel voltage meter (10 MΩ)' },
      { kind: 'resistor', name: 'Resistor 500 Ω', value: 500, valueLabel: '500 Ω', span: 4, description: 'Alternate lab kit resistor' },
      { kind: 'resistor', name: 'Resistor 100 Ω', value: 100, valueLabel: '100 Ω', span: 4, description: 'Alternate lab kit resistor' },
    ],
    defaultInstruments: {
      powerOn: true,
      acVpp: 0,
      acFreqHz: 1000,
      acWaveform: 'sine',
      vdc1: 0.78, // VBB (gives active region ~80 uA base current -> ~9.6 mA collector current!)
      vdc2: 10.0, // VCC
      voltsPerDiv: 2,
      timePerDivMs: 0.5,
      showCh1: true,
      showCh2: true,
    },
    // C829 placed at E14 (rot 0 -> E=E14, B=E15, C=E16)
    // RB (1k): C6 -> C10 (VBB+ at Col 6 to Col 10)
    // Inline Base Ammeter A_IB: C10 -> C13 + jumper D13 -> D15 (Base)
    // Wait: even cleaner without extra jumpers:
    // RB (1k): C7 -> C11 (VBB+ at Col 7 -> Col 11)
    // A_IB (span 4): C11 -> C15 (directly into Base Col 15!)
    // A_IC (span 4): B20 -> B16 (rot 180: In+ at Col 20 from RC, Out- at Col 16 into Collector!)
    // RC (2k): C24 -> C20 (VCC+ at Col 24 -> Col 20)
    // Emitter (Col 14) -> GND rail
    referenceComponents: [
      { id: 'e9_q1', kind: 'npn_c829', label: 'Q1', value: 120, valueLabel: 'C829 NPN', anchorHole: 'E14', span: 1, rotation: 0 },
      { id: 'e9_rb', kind: 'resistor', label: 'RB', value: 1000, valueLabel: '1 kΩ', anchorHole: 'C7', span: 4, rotation: 0 },
      { id: 'e9_aib', kind: 'meter_ammeter', label: 'A_IB', value: 1, valueLabel: 'Ammeter', anchorHole: 'C11', span: 4, rotation: 0 },
      { id: 'e9_aic', kind: 'meter_ammeter', label: 'A_IC', value: 1, valueLabel: 'Ammeter', anchorHole: 'B20', span: 4, rotation: 180 },
      { id: 'e9_rc', kind: 'resistor', label: 'RC', value: 2000, valueLabel: '2 kΩ', anchorHole: 'C20', span: 4, rotation: 0 },
      { id: 'e9_vce', kind: 'meter_voltmeter', label: 'V_CE', value: 1e7, valueLabel: 'Voltmeter', anchorHole: 'H16', span: 2, rotation: 180 },
    ],
    referenceWires: [
      { id: 'e9_w1', from: 'POST_VB_POS', to: 'A7', color: '#f59e0b' }, // VBB+ to RB
      { id: 'e9_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
      { id: 'e9_w3', from: 'POST_VCC_POS', to: 'A24', color: '#3b82f6' }, // VCC+ to RC
      { id: 'e9_w4', from: 'POST_GND', to: 'TN12', color: '#1e293b' },
      { id: 'e9_w5', from: 'A14', to: 'TN14', color: '#1e293b' }, // Emitter to GND
      { id: 'e9_w6', from: 'E16', to: 'F16', color: '#06b6d4' }, // Collector tap to V_CE (+)
      { id: 'e9_w7', from: 'D14', to: 'F14', color: '#1e293b' }, // Emitter tap to V_CE (−)
      { id: 'e9_w8', from: 'POST_CH1', to: 'A15', color: '#eab308' }, // Probe VBE
      { id: 'e9_w9', from: 'POST_CH2', to: 'A16', color: '#06b6d4' }, // Probe VCE
    ],
    faults: [
      {
        id: 'e9_f1',
        title: 'Transistor Stuck in Cutoff (IC = 0 mA)',
        symptom: 'With VBB = 0.78V and VCC = 10V, Collector voltmeter V_CE reads 10.00V while Ammeters A_IB and A_IC read 0.00.',
        hint: 'Check the Emitter ground wire! Column 14 (Emitter pin E) is missing its jumper to the GND rail (A14 → TN14).',
        components: [
          { id: 'e9_q1', kind: 'npn_c829', label: 'Q1', value: 120, valueLabel: 'C829 NPN', anchorHole: 'E14', span: 1, rotation: 0 },
          { id: 'e9_rb', kind: 'resistor', label: 'RB', value: 1000, valueLabel: '1 kΩ', anchorHole: 'C7', span: 4, rotation: 0 },
          { id: 'e9_aib', kind: 'meter_ammeter', label: 'A_IB', value: 1, valueLabel: 'Ammeter', anchorHole: 'C11', span: 4, rotation: 0 },
          { id: 'e9_aic', kind: 'meter_ammeter', label: 'A_IC', value: 1, valueLabel: 'Ammeter', anchorHole: 'B20', span: 4, rotation: 180 },
          { id: 'e9_rc', kind: 'resistor', label: 'RC', value: 2000, valueLabel: '2 kΩ', anchorHole: 'C20', span: 4, rotation: 0 },
          { id: 'e9_vce', kind: 'meter_voltmeter', label: 'V_CE', value: 1e7, valueLabel: 'Voltmeter', anchorHole: 'H16', span: 2, rotation: 180 },
        ],
        wires: [
          { id: 'e9_w1', from: 'POST_VB_POS', to: 'A7', color: '#f59e0b' },
          { id: 'e9_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e9_w3', from: 'POST_VCC_POS', to: 'A24', color: '#3b82f6' },
          { id: 'e9_w4', from: 'POST_GND', to: 'TN12', color: '#1e293b' },
          { id: 'e9_w6', from: 'E16', to: 'F16', color: '#06b6d4' },
          { id: 'e9_w7', from: 'D14', to: 'F14', color: '#1e293b' },
          { id: 'e9_w8', from: 'POST_CH1', to: 'A15', color: '#eab308' },
          { id: 'e9_w9', from: 'POST_CH2', to: 'A16', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const ic = res.dmm.icMa ?? 0;
          const vbe = res.dmm.vbe ?? 0;
          const ok = res.valid && !res.shortCircuit && ic > 0.5 && vbe >= 0.55 && vbe <= 0.85;
          return {
            passed: ok,
            feedback: ok
              ? `Common Emitter ground restored! Transistor is conducting (VBE = ${vbe.toFixed(2)}V, IC = ${ic.toFixed(2)} mA).`
              : 'Transistor is still off. Wire Col 14 (Emitter) to the Top − GND rail (e.g. A14 → TN14).',
          };
        },
      },
      {
        id: 'e9_f2',
        title: 'Swapped Emitter & Collector Orientation',
        symptom: 'Transistor is rotated 180° on the breadboard: Collector is grounded while Emitter connects to A_IC!',
        hint: 'Inspect Q1 flat face and pinout (E-B-C). Rotate Q1 180° (press R twice) and place it at E14 so E is in Col 14, B in Col 15, and C in Col 16.',
        components: [
          { id: 'e9_q1', kind: 'npn_c829', label: 'Q1', value: 120, valueLabel: 'C829 NPN', anchorHole: 'E16', span: 1, rotation: 180 },
          { id: 'e9_rb', kind: 'resistor', label: 'RB', value: 1000, valueLabel: '1 kΩ', anchorHole: 'C7', span: 4, rotation: 0 },
          { id: 'e9_aib', kind: 'meter_ammeter', label: 'A_IB', value: 1, valueLabel: 'Ammeter', anchorHole: 'C11', span: 4, rotation: 0 },
          { id: 'e9_aic', kind: 'meter_ammeter', label: 'A_IC', value: 1, valueLabel: 'Ammeter', anchorHole: 'B20', span: 4, rotation: 180 },
          { id: 'e9_rc', kind: 'resistor', label: 'RC', value: 2000, valueLabel: '2 kΩ', anchorHole: 'C20', span: 4, rotation: 0 },
          { id: 'e9_vce', kind: 'meter_voltmeter', label: 'V_CE', value: 1e7, valueLabel: 'Voltmeter', anchorHole: 'H16', span: 2, rotation: 180 },
        ],
        wires: [
          { id: 'e9_w1', from: 'POST_VB_POS', to: 'A7', color: '#f59e0b' },
          { id: 'e9_w2', from: 'POST_VB_NEG', to: 'POST_GND', color: '#1e293b' },
          { id: 'e9_w3', from: 'POST_VCC_POS', to: 'A24', color: '#3b82f6' },
          { id: 'e9_w4', from: 'POST_GND', to: 'TN12', color: '#1e293b' },
          { id: 'e9_w5', from: 'A14', to: 'TN14', color: '#1e293b' },
          { id: 'e9_w6', from: 'E16', to: 'F16', color: '#06b6d4' },
          { id: 'e9_w7', from: 'D14', to: 'F14', color: '#1e293b' },
          { id: 'e9_w8', from: 'POST_CH1', to: 'A15', color: '#eab308' },
          { id: 'e9_w9', from: 'POST_CH2', to: 'A16', color: '#06b6d4' },
        ],
        verifyFix: (res) => {
          const ic = res.dmm.icMa ?? 0;
          const vce = res.dmm.vce ?? 0;
          const ok = res.valid && !res.shortCircuit && ic > 0.5 && vce > 0.15;
          return {
            passed: ok,
            feedback: ok
              ? `Pinout corrected! Active CE operation restored (VCE = ${vce.toFixed(2)}V, IC = ${ic.toFixed(2)} mA).`
              : 'Transistor pins are still reversed. Ensure Emitter (E) is in Col 14 (GND) and Collector (C) is in Col 16 (A_IC).',
          };
        },
      },
    ],
    tableColumns: ['VBB (V)', 'VCC (V)', 'VBE (V)', 'IB (µA)', 'VCE (V)', 'IC (mA)', 'Region'],
    mode: 'dc_characteristic',
  },
};

export const EXPERIMENT_IDS: ExperimentId[] = [3, 4, 5, 6, 7, 9];

export const WIRE_COLORS = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Black', hex: '#1e293b' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Orange', hex: '#f97316' },
];

export interface ComponentCategoryGroup {
  id: 'resistors' | 'capacitors' | 'diodes' | 'leds' | 'transistors' | 'meters';
  label: string;
  items: {
    kind: import('../types/lab').ComponentKind;
    name: string;
    value: number;
    valueLabel: string;
    span: number;
    description: string;
  }[];
}

export const UNIVERSAL_COMPONENT_CATEGORIES: ComponentCategoryGroup[] = [
  {
    id: 'meters',
    label: 'Meters (Ammeter & Voltmeter)',
    items: [
      { kind: 'meter_ammeter', name: 'DC Ammeter (Series)', value: 1, valueLabel: 'Ammeter', span: 4, description: '1 Ω inline shunt · Reads µA / mA live in 3D' },
      { kind: 'meter_voltmeter', name: 'DC Voltmeter (Parallel)', value: 1e7, valueLabel: 'Voltmeter', span: 4, description: '10 MΩ probe · Reads V across any 2 nodes' },
    ],
  },
  {
    id: 'resistors',
    label: 'Resistors',
    items: [
      { kind: 'resistor', name: '100 Ω Carbon Film', value: 100, valueLabel: '100 Ω', span: 4, description: 'Brown-Black-Brown · Exp 9 kit' },
      { kind: 'resistor', name: '470 Ω Limiting', value: 470, valueLabel: '470 Ω', span: 4, description: 'Yellow-Violet-Brown · Exp 5 Zener' },
      { kind: 'resistor', name: '500 Ω Carbon Film', value: 500, valueLabel: '500 Ω', span: 4, description: 'Green-Black-Brown · Exp 9 kit' },
      { kind: 'resistor', name: '1 kΩ Base / Load', value: 1000, valueLabel: '1 kΩ', span: 4, description: 'Brown-Black-Red · Exp 3, 5, 9' },
      { kind: 'resistor', name: '2 kΩ Collector', value: 2000, valueLabel: '2 kΩ', span: 4, description: 'Red-Black-Red · Exp 9 CE RC' },
      { kind: 'resistor', name: '10 kΩ Rectifier Load', value: 10000, valueLabel: '10 kΩ', span: 4, description: 'Brown-Black-Orange · Exp 3, 4' },
      { kind: 'resistor', name: '100 kΩ Clipper / Clamper', value: 100000, valueLabel: '100 kΩ', span: 4, description: 'Brown-Black-Yellow · Exp 6, 7' },
    ],
  },
  {
    id: 'capacitors',
    label: 'Capacitors',
    items: [
      { kind: 'capacitor_ceramic', name: '0.01 µF Ceramic', value: 0.01e-6, valueLabel: '0.01 µF', span: 2, description: 'Code 103 · Fast RC decay test' },
      { kind: 'capacitor_ceramic', name: '0.1 µF Ceramic', value: 0.1e-6, valueLabel: '0.1 µF', span: 2, description: 'Code 104 · Exp 7 Clamper' },
      { kind: 'capacitor_ceramic', name: '0.22 µF Film/Ceramic', value: 0.22e-6, valueLabel: '0.22 µF', span: 2, description: 'Code 224 · Exp 3, 4 filter' },
      { kind: 'capacitor_ceramic', name: '0.47 µF Film/Ceramic', value: 0.47e-6, valueLabel: '0.47 µF', span: 2, description: 'Code 474 · Exp 3, 4 table' },
      { kind: 'capacitor_electrolytic', name: '1.0 µF Electrolytic', value: 1.0e-6, valueLabel: '1.0 µF', span: 2, description: 'Polarized radial · Exp 3, 7' },
      { kind: 'capacitor_electrolytic', name: '10 µF Electrolytic', value: 10e-6, valueLabel: '10 µF', span: 2, description: 'Polarized smoothing · Exp 3, 4' },
      { kind: 'capacitor_electrolytic', name: '47 µF Electrolytic', value: 47e-6, valueLabel: '47 µF', span: 2, description: 'Low-ripple bulk filter · Exp 3, 4' },
    ],
  },
  {
    id: 'diodes',
    label: 'Diodes & Zeners',
    items: [
      { kind: 'diode_1n4007', name: '1N4007 Rectifier', value: 0.7, valueLabel: '1N4007', span: 4, description: 'Si P-N Diode (Vf ≈ 0.7V) · Exp 3, 4, 6, 7' },
      { kind: 'zener_6v', name: '6V Zener Diode', value: 6.0, valueLabel: '6V Zener', span: 4, description: 'DO-41 Glass (Vz = 6.0V) · Exp 5' },
    ],
  },
  {
    id: 'leds',
    label: 'LEDs',
    items: [
      { kind: 'led_red', name: '5mm Red LED', value: 2.0, valueLabel: 'Red LED', span: 2, description: 'Vf ≈ 2.0V · Live visual indicator' },
      { kind: 'led_green', name: '5mm Green LED', value: 2.1, valueLabel: 'Green LED', span: 2, description: 'Vf ≈ 2.1V · Live visual indicator' },
    ],
  },
  {
    id: 'transistors',
    label: 'Transistors',
    items: [
      { kind: 'npn_c829', name: 'C829 NPN BJT', value: 120, valueLabel: 'C829 NPN', span: 1, description: 'TO-92 (E-B-C, β ≈ 120) · Exp 9 CE' },
    ],
  },
];
