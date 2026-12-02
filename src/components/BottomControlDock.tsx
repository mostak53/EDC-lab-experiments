import React, { useState } from 'react';
import {
  Bug,
  Cable,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eraser,
  Gauge,
  MousePointer2,
  RotateCw,
  Sliders,
  Trash2,
  Wrench,
} from 'lucide-react';
import { getComponentPins, getPinNames } from '../data/breadboardLayout';
import { WIRE_COLORS } from '../data/experiments';
import {
  CameraPreset,
  DmmProbeState,
  ExperimentSpec,
  FaultScenario,
  InstrumentState,
  InteractionTool,
  JumperWire,
  PlacedComponent,
  SimulationResult,
} from '../types/lab';

interface BottomControlDockProps {
  experiment: ExperimentSpec;
  tool: InteractionTool;
  wireColor: string;
  selectedComponent: PlacedComponent | null;
  selectedWire: JumperWire | null;
  instruments: InstrumentState;
  simulation: SimulationResult;
  activeFault: FaultScenario | null;
  faultCheckFeedback: { passed: boolean; feedback: string } | null;
  cameraPreset: CameraPreset;
  showStripHighlight: boolean;
  dmmProbes: DmmProbeState;
  nextProbeColor: 'red' | 'black';
  onChangeTool: (t: InteractionTool) => void;
  onChangeWireColor: (hex: string) => void;
  onRotateSelected: () => void;
  onDeleteSelected: () => void;
  onUpdateInstruments: (patch: Partial<InstrumentState>) => void;
  onClearBoard: () => void;
  onLoadReference: () => void;
  onInjectFault: (fault: FaultScenario) => void;
  onVerifyFault: () => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onToggleStripHighlight: () => void;
  onClearDmmProbes: () => void;
}

type DockTab = 'build' | 'instruments' | 'troubleshoot' | 'camera';

export const BottomControlDock: React.FC<BottomControlDockProps> = ({
  experiment,
  tool,
  wireColor,
  selectedComponent,
  selectedWire,
  instruments,
  simulation,
  activeFault,
  faultCheckFeedback,
  cameraPreset,
  showStripHighlight,
  dmmProbes,
  nextProbeColor,
  onChangeTool,
  onChangeWireColor,
  onRotateSelected,
  onDeleteSelected,
  onUpdateInstruments,
  onClearBoard,
  onLoadReference,
  onInjectFault,
  onVerifyFault,
  onSelectCameraPreset,
  onToggleStripHighlight,
  onClearDmmProbes,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<DockTab>('build');
  const [showFaultHint, setShowFaultHint] = useState(false);

  const selectedPins = selectedComponent ? getComponentPins(selectedComponent) : null;
  const selectedPinNames = selectedComponent ? getPinNames(selectedComponent.kind) : [];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(860px,92vw)] pointer-events-none">
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#0D131F]/95 border border-b-0 border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Show Workbench Controls' : 'Hide Controls'}</span>
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full bg-[#0D131F]/95 border border-slate-700/80 rounded-lg px-4 py-3 shadow-2xl">
          {/* Dock Navigation Tabs + Quick Status Readout */}
          <div className="flex items-center justify-between gap-4 pb-2.5 mb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-1">
              {[
                { id: 'build' as const, label: 'Build & Wire', icon: Wrench },
                { id: 'instruments' as const, label: 'Supplies & Signal', icon: Sliders },
                { id: 'troubleshoot' as const, label: 'Practice & Faults', icon: Bug },
                { id: 'camera' as const, label: 'Camera', icon: Camera },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === item.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Live Numeric Telemetry (tabular-nums, unboxed) */}
            <div className="hidden md:flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
              {simulation.shortCircuit ? (
                <span className="text-rose-400 font-semibold">SHORT CIRCUIT</span>
              ) : experiment.id === 5 ? (
                <>
                  <span>
                    VZ <strong className="text-cyan-300">{(simulation.dmm.vz ?? 0).toFixed(2)}V</strong>
                  </span>
                  <span className="text-slate-600">/</span>
                  <span>
                    IZ <strong className="text-emerald-300">{(simulation.dmm.izMa ?? 0).toFixed(2)}mA</strong>
                  </span>
                </>
              ) : experiment.id === 9 ? (
                <>
                  <span>
                    VCE <strong className="text-cyan-300">{(simulation.dmm.vce ?? 0).toFixed(2)}V</strong>
                  </span>
                  <span className="text-slate-600">/</span>
                  <span>
                    IC <strong className="text-emerald-300">{(simulation.dmm.icMa ?? 0).toFixed(2)}mA</strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    CH2 Vmax <strong className="text-cyan-300">{simulation.ch2Metrics.vMax.toFixed(2)}V</strong>
                  </span>
                  <span className="text-slate-600">/</span>
                  <span>
                    Vdc <strong className="text-amber-300">{simulation.ch2Metrics.vDc.toFixed(2)}V</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* TAB 1: Build & Wire Controls */}
          {tab === 'build' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Tool switcher */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeTool('select')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tool === 'select'
                      ? 'bg-slate-100 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  <span>Select & Drag</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTool('wire')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tool === 'wire'
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Cable className="w-3.5 h-3.5" />
                  <span>Route Wire</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTool('probe')}
                  title="Place Red (+) and Black (-) Digital Multimeter probes on any two nodes (Key: P)"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tool === 'probe'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>DMM Probe</span>
                </button>
              </div>

              {/* Wire Color Picker */}
              {tool === 'wire' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Wire Color:</span>
                  {WIRE_COLORS.map((wc) => (
                    <button
                      key={wc.hex}
                      type="button"
                      title={wc.name}
                      onClick={() => onChangeWireColor(wc.hex)}
                      className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                        wireColor === wc.hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: wc.hex }}
                    />
                  ))}
                </div>
              )}

              {/* Live 2-Probe Multimeter Bar when Probe tool is active */}
              {tool === 'probe' && (
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums">
                  <span className={nextProbeColor === 'red' ? 'text-rose-400 font-semibold' : 'text-sky-300 font-semibold'}>
                    Next: {nextProbeColor === 'red' ? 'RED (+)' : 'BLK (−)'}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-300">
                    +<strong className="text-rose-300 ml-0.5">{dmmProbes.red ?? '--'}</strong> / −
                    <strong className="text-sky-300 ml-0.5">{dmmProbes.black ?? '--'}</strong>
                  </span>
                  {simulation.dmm.probeConnected && (
                    <>
                      <span className="text-slate-600">→</span>
                      <span className="text-amber-300 font-semibold">
                        {(simulation.dmm.probeVdc ?? 0).toFixed(3)} Vdc
                      </span>
                      {experiment.mode === 'oscilloscope' && (
                        <span className="text-cyan-300">
                          ({(simulation.dmm.probeVacRms ?? 0).toFixed(2)} Vrms)
                        </span>
                      )}
                    </>
                  )}
                  {(dmmProbes.red || dmmProbes.black) && (
                    <button
                      type="button"
                      onClick={onClearDmmProbes}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}

              {/* Selected Component / Wire Inspector Actions */}
              {selectedComponent ? (
                <div className="flex items-center gap-2.5 text-xs">
                  <div className="font-mono text-slate-300">
                    <span className="text-cyan-300 font-semibold">{selectedComponent.label}</span>
                    <span className="text-slate-500 mx-1.5">·</span>
                    <span>{selectedComponent.valueLabel}</span>
                    {selectedPins && (
                      <>
                        <span className="text-slate-500 mx-1.5">·</span>
                        <span className="text-slate-400 text-[11px]">
                          {selectedPins.map((p, i) => `${selectedPinNames[i]?.split(' ')[0] ?? 'P'}:${p}`).join(' ')}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onRotateSelected}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Rotate</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-800/70 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : selectedWire ? (
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono text-slate-300">
                    Wire: <strong className="text-cyan-300">{selectedWire.from}</strong> →{' '}
                    <strong className="text-cyan-300">{selectedWire.to}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-800/70 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Wire</span>
                  </button>
                </div>
              ) : tool !== 'probe' ? (
                <div className="text-[11px] text-slate-400">
                  {tool === 'wire'
                    ? 'Click any two breadboard holes or trainer posts to connect a wire.'
                    : 'Click any placed component to inspect/rotate, or drag parts & meters from the left sidebar.'}
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 2: Benchtop Supplies & Signal Generator Controls */}
          {tab === 'instruments' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {/* Signal Generator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">AC Signal Gen</span>
                  <div className="flex items-center gap-1 font-mono text-[10px]">
                    {(
                      [
                        { id: 'sine', label: 'SIN' },
                        { id: 'square', label: 'SQR' },
                        { id: 'triangle', label: 'TRI' },
                      ] as const
                    ).map((wf) => (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => onUpdateInstruments({ acWaveform: wf.id })}
                        className={`px-1.5 py-0.5 rounded uppercase cursor-pointer ${
                          instruments.acWaveform === wf.id
                            ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                            : 'text-slate-500 border border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        {wf.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400 w-14 tabular-nums">
                    {instruments.acVpp.toFixed(1)} Vpp
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={0.5}
                    value={instruments.acVpp}
                    onChange={(e) => onUpdateInstruments({ acVpp: parseFloat(e.target.value) })}
                    className="lab-slider flex-1"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400 w-14 tabular-nums">
                    {instruments.acFreqHz >= 1000
                      ? `${(instruments.acFreqHz / 1000).toFixed(1)}kHz`
                      : `${instruments.acFreqHz}Hz`}
                  </span>
                  <input
                    type="range"
                    min={100}
                    max={10000}
                    step={100}
                    value={instruments.acFreqHz}
                    onChange={(e) => onUpdateInstruments({ acFreqHz: parseFloat(e.target.value) })}
                    className="lab-slider flex-1"
                  />
                </div>
              </div>

              {/* DC Supply 1 (V / VB / VBB) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">
                    {experiment.id === 5 ? 'DC Supply V (0–12V)' : experiment.id === 9 ? 'Base Supply VBB' : 'DC Bias VB'}
                  </span>
                  <span className="font-mono text-amber-300 tabular-nums">{instruments.vdc1.toFixed(2)} V</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={experiment.id === 9 ? 15 : 12}
                  step={experiment.id === 9 ? 0.02 : 0.5}
                  value={instruments.vdc1}
                  onChange={(e) => onUpdateInstruments({ vdc1: parseFloat(e.target.value) })}
                  className="lab-slider w-full"
                />
                <div className="flex items-center gap-1">
                  {(experiment.id === 9 ? [0, 0.72, 0.78, 5, 7] : experiment.id === 5 ? [0, 4, 6, 9, 12] : [0, 2.5, 5]).map(
                    (presetV) => (
                      <button
                        key={presetV}
                        type="button"
                        onClick={() => onUpdateInstruments({ vdc1: presetV })}
                        className="px-1.5 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-[10px] font-mono text-slate-300 cursor-pointer"
                      >
                        {presetV}V
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* DC Supply 2 (VCC) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">Collector Supply VCC</span>
                  <span className="font-mono text-sky-300 tabular-nums">{instruments.vdc2.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={instruments.vdc2}
                  onChange={(e) => onUpdateInstruments({ vdc2: parseFloat(e.target.value) })}
                  className="lab-slider w-full"
                />
                <div className="flex items-center gap-1">
                  {[0, 5, 10, 15].map((presetV) => (
                    <button
                      key={presetV}
                      type="button"
                      onClick={() => onUpdateInstruments({ vdc2: presetV })}
                      className="px-1.5 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-[10px] font-mono text-slate-300 cursor-pointer"
                    >
                      {presetV}V
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Practice Modes & Troubleshooting Fault Scenarios */}
          {tab === 'troubleshoot' && (
            <div className="space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearBoard}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Empty Board (Practice Build)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLoadReference}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/40 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Load Reference Circuit</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400">Inject Fault:</span>
                  {experiment.faults.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setShowFaultHint(false);
                        onInjectFault(f);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        activeFault?.id === f.id
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-amber-500/50'
                      }`}
                    >
                      Fault #{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {activeFault && (
                <div className="p-2.5 rounded-md bg-amber-950/35 border border-amber-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="font-semibold text-amber-200">{activeFault.title}</div>
                    <p className="text-[11px] text-amber-100/80 mt-0.5">{activeFault.symptom}</p>
                    {showFaultHint && (
                      <p className="text-[11px] text-cyan-300 mt-1">Hint: {activeFault.hint}</p>
                    )}
                    {faultCheckFeedback && (
                      <p
                        className={`text-[11px] font-medium mt-1 ${
                          faultCheckFeedback.passed ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {faultCheckFeedback.feedback}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowFaultHint((h) => !h)}
                      className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      {showFaultHint ? 'Hide Hint' : 'Hint'}
                    </button>
                    <button
                      type="button"
                      onClick={onVerifyFault}
                      className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      Verify Fix
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Camera Presets & Visual Aids */}
          {tab === 'camera' && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'workbench', label: 'Workbench View' },
                    { id: 'top', label: 'Top-Down Wiring' },
                    { id: 'closeup', label: 'Breadboard Close-Up' },
                    { id: 'instruments', label: 'Benchtop Instruments' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectCameraPreset(p.id)}
                    className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      cameraPreset === p.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleStripHighlight}
                className={`px-3 py-1.5 rounded font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  showStripHighlight
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700'
                }`}
              >
                Breadboard Rail Guide: {showStripHighlight ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
