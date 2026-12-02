export type ExperimentId = 3 | 4 | 5 | 6 | 7 | 9;

export type ComponentKind =
  | 'resistor'
  | 'diode_1n4007'
  | 'zener_6v'
  | 'led_red'
  | 'led_green'
  | 'capacitor_ceramic'
  | 'capacitor_electrolytic'
  | 'npn_c829'
  | 'meter_ammeter'
  | 'meter_voltmeter';

export type RotationDeg = 0 | 90 | 180 | 270;

/**
 * Breadboard hole IDs:
 * - Main terminal strip: "A1".."E30", "F1".."J30"
 * - Top rails: "TP1".."TP25" (+), "TN1".."TN25" (-)
 * - Bottom rails: "BP1".."BP25" (+), "BN1".."BN25" (-)
 * - Trainer Board binding posts: "POST_SIG_POS", "POST_SIG_NEG", "POST_GND",
 *   "POST_VB_POS", "POST_VB_NEG", "POST_VCC_POS", "POST_CH1", "POST_CH2"
 */
export type TerminalId = string;

export interface PlacedComponent {
  id: string;
  kind: ComponentKind;
  label: string;
  /** Value in base SI units: Ohms for resistor, Farads for capacitor, Volts for Zener */
  value: number;
  /** Formatted display value e.g. "10 kΩ", "0.47 µF", "1N4007" */
  valueLabel: string;
  /** Anchor hole on breadboard (Pin 0: Anode for diode/zener, + for electrolytic, E for BJT) */
  anchorHole: string;
  /** Span in breadboard pitch units (default 4 for 2-pin axial, 2 for radial cap, 1 per pin for BJT) */
  span: number;
  rotation: RotationDeg;
}

export interface JumperWire {
  id: string;
  from: TerminalId;
  to: TerminalId;
  color: string;
}

export interface InstrumentState {
  powerOn: boolean;
  /** Signal Generator */
  acVpp: number; // Vp-p (e.g. 10V)
  acFreqHz: number; // Hz (e.g. 1000Hz)
  acWaveform: 'sine' | 'square' | 'triangle';
  /** DC Supply 1 (V_DC for Exp 5, V_B bias for Exp 6/7, V_BB for Exp 9) */
  vdc1: number;
  /** DC Supply 2 (V_CC for Exp 9) */
  vdc2: number;
  /** Oscilloscope display controls */
  voltsPerDiv: number;
  timePerDivMs: number;
  showCh1: boolean;
  showCh2: boolean;
}

export interface DmmProbeState {
  red: TerminalId | null;
  black: TerminalId | null;
  mode: 'vdc' | 'vac' | 'ma';
}

export interface WaveformMetrics {
  vMax: number;
  vMin: number;
  vpp: number;
  vDc: number;
  vRms: number;
  rippleFactor: number;
  freqOutHz: number;
}

export interface ComponentReading {
  componentId: string;
  label: string;
  kind: ComponentKind;
  voltageAcross: number; // V (pin0 - pin1, or Vce for BJT)
  currentMa: number; // mA
  vbe?: number;
  vce?: number;
  ibUa?: number;
  icMa?: number;
  region?: 'Cutoff' | 'Active' | 'Saturation' | 'Forward' | 'Reverse' | 'Breakdown';
}

export interface SimulationResult {
  valid: boolean;
  shortCircuit: boolean;
  diagnostics: {
    level: 'info' | 'warning' | 'error' | 'success';
    message: string;
  }[];
  /** Time array in seconds */
  timeS: number[];
  /** CH1 (typically Vin) samples in Volts */
  ch1: number[];
  /** CH2 (typically Vout) samples in Volts */
  ch2: number[];
  ch1Metrics: WaveformMetrics;
  ch2Metrics: WaveformMetrics;
  /** DC node voltages mapped by terminal ID for probing */
  nodeVoltagesDc: Record<string, number>;
  /** Component-level DC/RMS readings */
  componentReadings: ComponentReading[];
  /** Dedicated meter readouts for Exp 5 & Exp 9 */
  dmm: {
    vr?: number;
    vz?: number;
    izMa?: number;
    vbe?: number;
    vce?: number;
    vbc?: number;
    ibUa?: number;
    icMa?: number;
    vOutDc?: number;
    probeVdc?: number;
    probeVacRms?: number;
    probeConnected?: boolean;
  };
  /** Swept I-V curve points for Exp 5 (Zener) or Exp 9 (CE BJT) */
  ivSweep?: {
    xLabel: string;
    yLabel: string;
    curves: {
      name: string;
      color: string;
      points: { x: number; y: number }[];
    }[];
    operatingPoint?: { x: number; y: number; label: string };
  };
}

export interface ComponentPaletteItem {
  kind: ComponentKind;
  name: string;
  value: number;
  valueLabel: string;
  span: number;
  description: string;
}

export interface FaultScenario {
  id: string;
  title: string;
  symptom: string;
  hint: string;
  components: PlacedComponent[];
  wires: JumperWire[];
  /** Validation function checking if user fixed the circuit */
  verifyFix: (result: SimulationResult, instruments: InstrumentState) => {
    passed: boolean;
    feedback: string;
  };
}

export interface ExperimentSpec {
  id: ExperimentId;
  shortLabel: string;
  title: string;
  manualRef: string;
  objective: string;
  theorySummary: string;
  procedure: string[];
  apparatus: string[];
  palette: ComponentPaletteItem[];
  defaultInstruments: InstrumentState;
  referenceComponents: PlacedComponent[];
  referenceWires: JumperWire[];
  faults: FaultScenario[];
  tableColumns: string[];
  mode: 'oscilloscope' | 'dc_characteristic';
}

export interface LoggedRow {
  id: string;
  experimentId: ExperimentId;
  values: string[];
}

export type CameraPreset = 'workbench' | 'top' | 'closeup' | 'instruments';

export type InteractionTool = 'select' | 'wire' | 'probe';
