import React, { useState } from 'react';
import { AlertTriangle, BookOpen, Download, Gauge, Plus, Table as TableIcon, Trash2, Waves, X } from 'lucide-react';
import {
  DmmProbeState,
  ExperimentSpec,
  InstrumentState,
  InteractionTool,
  LoggedRow,
  PlacedComponent,
  SimulationResult,
} from '../types/lab';
import { CharacteristicPlot, OscilloscopePanel } from './OscilloscopePanel';
import { SchematicDiagram } from './SchematicDiagram';

interface LabDrawerProps {
  open: boolean;
  onClose: () => void;
  experiment: ExperimentSpec;
  components: PlacedComponent[];
  simulation: SimulationResult;
  instruments: InstrumentState;
  dmmProbes: DmmProbeState;
  tool: InteractionTool;
  loggedRows: LoggedRow[];
  onUpdateInstruments: (patch: Partial<InstrumentState>) => void;
  onSetDmmProbes: (probes: DmmProbeState) => void;
  onActivateProbeTool: () => void;
  onRecordReading: () => void;
  onClearRows: () => void;
}

type DrawerTab = 'instruments' | 'manual' | 'table';

export const LabDrawer: React.FC<LabDrawerProps> = ({
  open,
  onClose,
  experiment,
  components,
  simulation,
  instruments,
  dmmProbes,
  tool,
  loggedRows,
  onUpdateInstruments,
  onSetDmmProbes,
  onActivateProbeTool,
  onRecordReading,
  onClearRows,
}) => {
  const [tab, setTab] = useState<DrawerTab>('instruments');

  const placedMeters = components.filter(
    (c) => c.kind === 'meter_ammeter' || c.kind === 'meter_voltmeter'
  );

  const quickProbePresets: { label: string; red: string; black: string }[] =
    experiment.id === 9
      ? [
          { label: 'Probe VBE (B–E)', red: 'A15', black: 'A14' },
          { label: 'Probe VCE (C–E)', red: 'A16', black: 'A14' },
          { label: 'Probe VBC (B–C)', red: 'A15', black: 'A16' },
        ]
      : experiment.id === 5
        ? [
            { label: 'Probe VR (R)', red: 'B8', black: 'B12' },
            { label: 'Probe VZ (Zener)', red: 'B12', black: 'J12' },
          ]
        : [
            { label: 'Probe Vin', red: 'POST_AC', black: 'POST_GND' },
            { label: 'Probe Vout', red: 'POST_CH2', black: 'POST_GND' },
          ];

  const expRows = loggedRows.filter((r) => r.experimentId === experiment.id);

  const exportCsv = () => {
    const header = experiment.tableColumns.join(',');
    const body = expRows.map((r) => r.values.map((v) => `"${v}"`).join(',')).join('\n');
    const csv = `${header}\n${body}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CSE216_Exp${experiment.id}_Data.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <aside
      aria-label="Lab Instruments and Manual Sheet"
      className="fixed top-[52px] bottom-0 right-0 z-30 w-[490px] max-w-[94vw] bg-[#0D131F]/97 border-l border-slate-800 flex flex-col"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-cyan-400 truncate">{experiment.manualRef}</div>
          <h2 className="text-sm font-semibold text-slate-100 truncate">{experiment.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Lab Sheet"
          className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-1.5 bg-[#0A0F1A]">
        <button
          type="button"
          onClick={() => setTab('instruments')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'instruments'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Waves className="w-3.5 h-3.5" />
          <span>Scope & DMM</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('manual')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'manual'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Manual & Schematic</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('table')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'table'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <TableIcon className="w-3.5 h-3.5" />
          <span>Data Table ({expRows.length})</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto lab-scroll p-4 space-y-4">
        {tab === 'instruments' && (
          <>
            {/* Diagnostics */}
            {simulation.diagnostics.length > 0 && (
              <div className="space-y-1.5">
                {simulation.diagnostics.map((d, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 px-3 py-2 rounded-md border text-xs ${
                      d.level === 'error'
                        ? 'bg-rose-950/50 border-rose-700/70 text-rose-200'
                        : d.level === 'warning'
                          ? 'bg-amber-950/40 border-amber-700/60 text-amber-200'
                          : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{d.message}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Experiment 5 & 9 Digital Multimeter Readouts */}
            {experiment.id === 5 && (
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                <div className="p-2.5 rounded-md bg-[#080E18] border border-slate-800">
                  <div className="text-[10px] text-slate-400">VR (Resistor)</div>
                  <div className="text-lg font-semibold text-amber-300 mt-0.5">
                    {(simulation.dmm.vr ?? 0).toFixed(2)} <span className="text-xs text-slate-400">V</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-md bg-[#080E18] border border-slate-800">
                  <div className="text-[10px] text-slate-400">VZ (Zener)</div>
                  <div className="text-lg font-semibold text-cyan-300 mt-0.5">
                    {(simulation.dmm.vz ?? 0).toFixed(2)} <span className="text-xs text-slate-400">V</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-md bg-[#080E18] border border-slate-800">
                  <div className="text-[10px] text-slate-400">IZ = VR/R</div>
                  <div className="text-lg font-semibold text-emerald-300 mt-0.5">
                    {(simulation.dmm.izMa ?? 0).toFixed(2)} <span className="text-xs text-slate-400">mA</span>
                  </div>
                </div>
              </div>
            )}

            {experiment.id === 9 && (
              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                <div className="p-2.5 rounded-md bg-[#080E18] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Input (B-E)</div>
                  <div className="text-sm font-semibold text-amber-300 mt-0.5">
                    VBE {(simulation.dmm.vbe ?? 0).toFixed(3)} V · IB {(simulation.dmm.ibUa ?? 0).toFixed(1)} µA
                  </div>
                </div>
                <div className="p-2.5 rounded-md bg-[#080E18] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Output (C-E)</div>
                  <div className="text-sm font-semibold text-cyan-300 mt-0.5">
                    VCE {(simulation.dmm.vce ?? 0).toFixed(2)} V · IC {(simulation.dmm.icMa ?? 0).toFixed(2)} mA
                  </div>
                </div>
              </div>
            )}

            {/* Interactive 2-Probe Digital Multimeter (DMM) */}
            <div className="rounded-md border border-slate-700/90 bg-[#080E18] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Gauge className="w-3.5 h-3.5 text-amber-400" />
                  <span>Digital Multimeter (2-Probe)</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-[10px]">
                  {(['vdc', 'vac'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSetDmmProbes({ ...dmmProbes, mode: m })}
                      className={`px-2 py-0.5 rounded uppercase cursor-pointer ${
                        dmmProbes.mode === m
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                          : 'text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {m === 'vdc' ? 'DC V' : 'AC Vrms'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded bg-[#040910] border border-slate-800 px-3 py-2 font-mono tabular-nums">
                <div>
                  <div className="text-[10px] text-slate-400">
                    RED (+): <span className="text-rose-300">{dmmProbes.red ?? 'Unconnected'}</span> · BLK (−):{' '}
                    <span className="text-sky-300">{dmmProbes.black ?? 'Unconnected'}</span>
                  </div>
                  <div className="text-xl font-bold text-amber-300 mt-0.5">
                    {!instruments.powerOn
                      ? 'OFF'
                      : !simulation.dmm.probeConnected
                        ? '---'
                        : dmmProbes.mode === 'vac'
                          ? `${(simulation.dmm.probeVacRms ?? 0).toFixed(3)} Vrms`
                          : `${(simulation.dmm.probeVdc ?? 0).toFixed(3)} Vdc`}
                  </div>
                </div>

                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onActivateProbeTool}
                    className={`px-2.5 py-1 rounded text-[11px] font-sans font-medium cursor-pointer transition-colors ${
                      tool === 'probe'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {tool === 'probe' ? 'Probing 3D Board' : 'Place Probes'}
                  </button>
                  {(dmmProbes.red || dmmProbes.black) && (
                    <button
                      type="button"
                      onClick={() => onSetDmmProbes({ ...dmmProbes, red: null, black: null })}
                      className="px-2.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-sans text-slate-400 cursor-pointer"
                    >
                      Remove Probes
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {quickProbePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onSetDmmProbes({ ...dmmProbes, red: preset.red, black: preset.black })}
                    className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-[10px] font-mono text-slate-200 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Breadboard Inline Ammeters & Voltmeters */}
            <div className="rounded-md border border-slate-800 bg-[#080E18] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Breadboard Ammeters & Voltmeters ({placedMeters.length})
                </span>
                <span className="text-[10px] text-slate-400">Drag more from Meters tray</span>
              </div>
              {placedMeters.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  No inline ammeters or voltmeters placed on the breadboard. Open the Meters filter in the left Component Tray to drag one onto any node.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                  {placedMeters.map((meter) => {
                    const reading = simulation.componentReadings.find((r) => r.componentId === meter.id);
                    const isAmp = meter.kind === 'meter_ammeter';
                    let valueText = 'OFF';
                    if (instruments.powerOn) {
                      if (isAmp) {
                        const ma = reading?.currentMa ?? 0;
                        valueText = Math.abs(ma) < 1 ? `${(ma * 1000).toFixed(1)} µA` : `${ma.toFixed(2)} mA`;
                      } else {
                        valueText = `${(reading?.voltageAcross ?? 0).toFixed(3)} V`;
                      }
                    }
                    return (
                      <div
                        key={meter.id}
                        className="p-2 rounded bg-[#040910] border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className={`text-[10px] font-semibold ${isAmp ? 'text-amber-400' : 'text-cyan-400'}`}>
                            {meter.label} ({isAmp ? 'Ammeter' : 'Voltmeter'})
                          </div>
                          <div className="text-[10px] text-slate-500">Pin {meter.anchorHole}</div>
                        </div>
                        <div className="text-sm font-bold text-slate-100">{valueText}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live I-V Characteristic Plotter (Exp 5 & 9) */}
            {simulation.ivSweep && <CharacteristicPlot ivSweep={simulation.ivSweep} />}

            {/* 2-Channel Digital Oscilloscope */}
            <OscilloscopePanel
              simulation={simulation}
              instruments={instruments}
              onUpdateInstruments={onUpdateInstruments}
            />

            {/* Quick Record Button */}
            <button
              type="button"
              onClick={() => {
                onRecordReading();
                setTab('table');
              }}
              className="w-full py-2 px-4 rounded-md bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Current Reading to Data Table</span>
            </button>
          </>
        )}

        {tab === 'manual' && (
          <div className="space-y-4 text-xs leading-relaxed text-slate-300">
            <SchematicDiagram experimentId={experiment.id} />

            <div>
              <h3 className="text-xs font-semibold text-slate-100 mb-1">Objective</h3>
              <p className="text-slate-300">{experiment.objective}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-100 mb-1">Theory</h3>
              <p className="text-slate-300">{experiment.theorySummary}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-100 mb-1.5">Procedure Steps</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                {experiment.procedure.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-100 mb-1">Required Apparatus</h3>
              <p className="text-slate-400">{experiment.apparatus.join(' · ')}</p>
            </div>
          </div>
        )}

        {tab === 'table' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onRecordReading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Live Row</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={expRows.length === 0}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onClearRows}
                  disabled={expRows.length === 0}
                  className="flex items-center gap-1 px-2 py-1.5 rounded bg-slate-900 hover:bg-rose-950/60 disabled:opacity-40 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border border-slate-800">
              <table className="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
                <thead>
                  <tr className="bg-[#080E18] border-b border-slate-800 text-slate-400">
                    {experiment.tableColumns.map((col) => (
                      <th key={col} className="px-2.5 py-2 font-medium whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {expRows.length === 0 ? (
                    <tr>
                      <td colSpan={experiment.tableColumns.length} className="px-3 py-6 text-center text-slate-500 font-sans">
                        No readings recorded yet. Adjust supplies or swap capacitors, then click Record Live Row.
                      </td>
                    </tr>
                  ) : (
                    expRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-800/40 text-slate-200">
                        {row.values.map((val, idx) => (
                          <td key={idx} className="px-2.5 py-1.5 whitespace-nowrap">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
