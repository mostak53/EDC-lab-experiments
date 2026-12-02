import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Power } from 'lucide-react';
import { BottomControlDock } from './components/BottomControlDock';
import { ComponentSidebar } from './components/ComponentSidebar';
import { LabDrawer } from './components/LabDrawer';
import { getComponentPins } from './data/breadboardLayout';
import { EXPERIMENT_IDS, EXPERIMENTS } from './data/experiments';
import { simulateCircuit } from './sim/circuitSolver';
import { LabViewport3D } from './three/LabViewport3D';
import {
  CameraPreset,
  ComponentKind,
  ComponentPaletteItem,
  DmmProbeState,
  ExperimentId,
  FaultScenario,
  InstrumentState,
  InteractionTool,
  JumperWire,
  LoggedRow,
  PlacedComponent,
  RotationDeg,
  TerminalId,
} from './types/lab';

function nextLabel(kind: ComponentKind, existing: PlacedComponent[]): string {
  const prefix =
    kind === 'resistor'
      ? 'R'
      : kind === 'diode_1n4007'
        ? 'D'
        : kind === 'zener_6v'
          ? 'DZ'
          : kind === 'led_red' || kind === 'led_green'
            ? 'LED'
            : kind === 'npn_c829'
              ? 'Q'
              : kind === 'meter_ammeter'
                ? 'A'
                : kind === 'meter_voltmeter'
                  ? 'V'
                  : 'C';
  let idx = 1;
  while (existing.some((c) => c.label === `${prefix}${idx}`)) idx++;
  return `${prefix}${idx}`;
}

function getDefaultDmmProbes(expId: ExperimentId): DmmProbeState {
  if (expId === 9) {
    return { red: 'A16', black: 'A14', mode: 'vdc' };
  }
  if (expId === 5) {
    return { red: 'B12', black: 'J12', mode: 'vdc' };
  }
  return { red: null, black: null, mode: 'vdc' };
}

export default function App() {
  const [experimentId, setExperimentId] = useState<ExperimentId>(3);
  const experiment = EXPERIMENTS[experimentId];

  const [components, setComponents] = useState<PlacedComponent[]>(() =>
    EXPERIMENTS[3].referenceComponents.map((c) => ({ ...c }))
  );
  const [wires, setWires] = useState<JumperWire[]>(() =>
    EXPERIMENTS[3].referenceWires.map((w) => ({ ...w }))
  );
  const [instruments, setInstruments] = useState<InstrumentState>(() => ({
    ...EXPERIMENTS[3].defaultInstruments,
  }));

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [tool, setTool] = useState<InteractionTool>('select');
  const [wireColor, setWireColor] = useState('#06b6d4');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);

  const [draggingPaletteItem, setDraggingPaletteItem] = useState<ComponentPaletteItem | null>(null);
  const [clickPlaceItem, setClickPlaceItem] = useState<ComponentPaletteItem | null>(null);
  const [placementRotation, setPlacementRotation] = useState<RotationDeg>(0);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('workbench');
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);
  const [showStripHighlight, setShowStripHighlight] = useState(true);

  const [activeFault, setActiveFault] = useState<FaultScenario | null>(null);
  const [faultCheckFeedback, setFaultCheckFeedback] = useState<{ passed: boolean; feedback: string } | null>(null);
  const [loggedRows, setLoggedRows] = useState<LoggedRow[]>([]);

  const [dmmProbes, setDmmProbes] = useState<DmmProbeState>(() => getDefaultDmmProbes(3));
  const [nextProbeColor, setNextProbeColor] = useState<'red' | 'black'>('red');

  const activePlacement = draggingPaletteItem ?? clickPlaceItem;

  // Real-time Nodal + Nonlinear Transient Circuit Simulation
  const simulation = useMemo(
    () => simulateCircuit(experimentId, components, wires, instruments, dmmProbes),
    [experimentId, components, wires, instruments, dmmProbes]
  );

  // Switch experiment cleanly
  const handleSelectExperiment = useCallback((id: ExperimentId) => {
    const spec = EXPERIMENTS[id];
    setExperimentId(id);
    setComponents(spec.referenceComponents.map((c) => ({ ...c })));
    setWires(spec.referenceWires.map((w) => ({ ...w })));
    setInstruments({ ...spec.defaultInstruments });
    setDmmProbes(getDefaultDmmProbes(id));
    setNextProbeColor('red');
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setClickPlaceItem(null);
    setActiveFault(null);
    setFaultCheckFeedback(null);
  }, []);

  const handlePlaceDmmProbe = useCallback(
    (terminalId: TerminalId) => {
      setDmmProbes((prev) =>
        nextProbeColor === 'red' ? { ...prev, red: terminalId } : { ...prev, black: terminalId }
      );
      setNextProbeColor((c) => (c === 'red' ? 'black' : 'red'));
    },
    [nextProbeColor]
  );

  const handleUpdateInstruments = useCallback((patch: Partial<InstrumentState>) => {
    setInstruments((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleDropPaletteComponent = useCallback(
    (item: ComponentPaletteItem, anchorHole: string, rotation: RotationDeg) => {
      setComponents((prev) => {
        const created: PlacedComponent = {
          id: `comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: item.kind,
          label: nextLabel(item.kind, prev),
          value: item.value,
          valueLabel: item.valueLabel,
          anchorHole,
          span: item.span,
          rotation,
        };
        setSelectedComponentId(created.id);
        setSelectedWireId(null);
        return [...prev, created];
      });
      setDraggingPaletteItem(null);
      setFaultCheckFeedback(null);
    },
    []
  );

  const handleMoveComponent = useCallback((id: string, newAnchorHole: string) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, anchorHole: newAnchorHole } : c)));
    setFaultCheckFeedback(null);
  }, []);

  const handleRotateSelected = useCallback(() => {
    if (!selectedComponentId) {
      setPlacementRotation((r) => (((r + 90) % 360) as RotationDeg));
      return;
    }
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== selectedComponentId) return c;
        const nextRot = ((c.rotation + 90) % 360) as RotationDeg;
        if (getComponentPins({ ...c, rotation: nextRot })) {
          return { ...c, rotation: nextRot };
        }
        const flipRot = ((c.rotation + 180) % 360) as RotationDeg;
        if (getComponentPins({ ...c, rotation: flipRot })) {
          return { ...c, rotation: flipRot };
        }
        return c;
      })
    );
    setFaultCheckFeedback(null);
  }, [selectedComponentId]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedComponentId) {
      setComponents((prev) => prev.filter((c) => c.id !== selectedComponentId));
      setSelectedComponentId(null);
      setFaultCheckFeedback(null);
    } else if (selectedWireId) {
      setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
      setSelectedWireId(null);
      setFaultCheckFeedback(null);
    }
  }, [selectedComponentId, selectedWireId]);

  const handleAddWire = useCallback((from: TerminalId, to: TerminalId, color: string) => {
    setWires((prev) => {
      const exists = prev.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from));
      if (exists) return prev;
      return [
        ...prev,
        {
          id: `wire_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          from,
          to,
          color,
        },
      ];
    });
    setFaultCheckFeedback(null);
  }, []);

  const handleClearBoard = useCallback(() => {
    setComponents([]);
    setWires([]);
    setDmmProbes((prev) => ({ ...prev, red: null, black: null }));
    setNextProbeColor('red');
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setActiveFault(null);
    setFaultCheckFeedback(null);
  }, []);

  const handleLoadReference = useCallback(() => {
    setComponents(experiment.referenceComponents.map((c) => ({ ...c })));
    setWires(experiment.referenceWires.map((w) => ({ ...w })));
    setInstruments({ ...experiment.defaultInstruments });
    setDmmProbes(getDefaultDmmProbes(experiment.id));
    setNextProbeColor('red');
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setActiveFault(null);
    setFaultCheckFeedback(null);
  }, [experiment]);

  const handleInjectFault = useCallback(
    (fault: FaultScenario) => {
      setComponents(fault.components.map((c) => ({ ...c })));
      setWires(fault.wires.map((w) => ({ ...w })));
      setInstruments({ ...experiment.defaultInstruments });
      setSelectedComponentId(null);
      setSelectedWireId(null);
      setActiveFault(fault);
      setFaultCheckFeedback(null);
    },
    [experiment]
  );

  const handleVerifyFault = useCallback(() => {
    if (!activeFault) return;
    setFaultCheckFeedback(activeFault.verifyFix(simulation, instruments));
  }, [activeFault, simulation, instruments]);

  const handleRecordReading = useCallback(() => {
    const caps = components.filter(
      (c) => c.kind === 'capacitor_ceramic' || c.kind === 'capacitor_electrolytic'
    );
    const capLabel = caps.length === 0 ? 'Unfiltered' : caps.map((c) => c.valueLabel).join(' + ');

    let values: string[] = [];
    if (experimentId === 3 || experimentId === 4) {
      const m = simulation.ch2Metrics;
      values = [
        String(instruments.acFreqHz),
        String(Math.round(m.freqOutHz)),
        capLabel,
        m.vpp.toFixed(2),
        m.vMax.toFixed(2),
        m.vMin.toFixed(2),
        m.vRms.toFixed(2),
        m.vDc.toFixed(2),
        m.rippleFactor.toFixed(3),
      ];
    } else if (experimentId === 5) {
      values = [
        instruments.vdc1.toFixed(1),
        (simulation.dmm.vr ?? 0).toFixed(2),
        (simulation.dmm.vz ?? 0).toFixed(2),
        (simulation.dmm.izMa ?? 0).toFixed(2),
      ];
    } else if (experimentId === 6 || experimentId === 7) {
      const m = simulation.ch2Metrics;
      values = [
        `Vout (VB=${instruments.vdc1.toFixed(1)}V)`,
        String(instruments.acFreqHz),
        m.vpp.toFixed(2),
        m.vMax.toFixed(2),
        m.vMin.toFixed(2),
      ];
    } else if (experimentId === 9) {
      const bjtReading = simulation.componentReadings.find((r) => r.kind === 'npn_c829');
      values = [
        instruments.vdc1.toFixed(2),
        instruments.vdc2.toFixed(1),
        (simulation.dmm.vbe ?? 0).toFixed(3),
        (simulation.dmm.ibUa ?? 0).toFixed(1),
        (simulation.dmm.vce ?? 0).toFixed(2),
        (simulation.dmm.icMa ?? 0).toFixed(2),
        bjtReading?.region ?? 'Cutoff',
      ];
    }

    setLoggedRows((prev) => [
      ...prev,
      { id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, experimentId, values },
    ]);
  }, [components, experimentId, instruments, simulation]);

  // Global keyboard shortcuts (R rotate, Delete remove, Esc cancel, W wire tool)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRotateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key === 'Escape') {
        setClickPlaceItem(null);
        setDraggingPaletteItem(null);
        setTool('select');
        setSelectedComponentId(null);
        setSelectedWireId(null);
      } else if (e.key === 'w' || e.key === 'W') {
        setClickPlaceItem(null);
        setTool((t) => (t === 'wire' ? 'select' : 'wire'));
      } else if (e.key === 'p' || e.key === 'P') {
        setClickPlaceItem(null);
        setTool((t) => (t === 'probe' ? 'select' : 'probe'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteSelected, handleRotateSelected]);

  const selectedComponent = useMemo(
    () => components.find((c) => c.id === selectedComponentId) ?? null,
    [components, selectedComponentId]
  );
  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) ?? null,
    [wires, selectedWireId]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B0F17] text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract, Single Row, Solid Dark Surface) */}
      <header className="fixed top-0 left-0 right-0 z-30 h-[52px] px-5 bg-[#0B0F17]/96 border-b border-slate-800 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
          CSE 216 Virtual Lab
        </div>

        {/* Zone 2: Experiment Selector Nav (Experiments 3, 4, 5, 6, 7, 9) */}
        <nav aria-label="CSE 216 Experiments" className="flex items-center gap-1 overflow-x-auto">
          {EXPERIMENT_IDS.map((id) => {
            const spec = EXPERIMENTS[id];
            const active = id === experimentId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectExperiment(id)}
                title={spec.title}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-cyan-500/18 text-cyan-300 border border-cyan-500/45'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {spec.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action + Power Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleUpdateInstruments({ powerOn: !instruments.powerOn })}
            title={instruments.powerOn ? 'Turn Trainer Power Off' : 'Turn Trainer Power On'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-mono font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              instruments.powerOn
                ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{instruments.powerOn ? 'Power On' : 'Power Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawerOpen
                ? 'bg-slate-100 text-slate-950'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{drawerOpen ? 'Hide Lab Sheet' : 'Scope & Lab Sheet'}</span>
          </button>
        </div>
      </header>

      {/* Full-Bleed 3D Electronics Workbench Canvas */}
      <main className="w-full h-full pt-[52px]">
        <LabViewport3D
          components={components}
          wires={wires}
          simulation={simulation}
          instruments={instruments}
          tool={tool}
          wireColor={wireColor}
          selectedComponentId={selectedComponentId}
          selectedWireId={selectedWireId}
          draggingPaletteItem={activePlacement}
          placementRotation={placementRotation}
          cameraPreset={cameraPreset}
          cameraPresetNonce={cameraPresetNonce}
          showStripHighlight={showStripHighlight}
          dmmProbes={dmmProbes}
          nextProbeColor={nextProbeColor}
          onSelectComponent={setSelectedComponentId}
          onSelectWire={setSelectedWireId}
          onDropPaletteComponent={handleDropPaletteComponent}
          onMoveComponent={handleMoveComponent}
          onAddWire={handleAddWire}
          onPlaceDmmProbe={handlePlaceDmmProbe}
        />
      </main>

      {/* Scrollable Left Component Sidebar (Drag & Drop Resistors, Capacitors, Diodes, LEDs, Transistors, Meters) */}
      <ComponentSidebar
        open={sidebarOpen}
        onToggleOpen={() => setSidebarOpen((o) => !o)}
        experimentTitle={experiment.title}
        experimentShort={experiment.shortLabel}
        experimentPalette={experiment.palette}
        activePlacement={clickPlaceItem}
        placementRotation={placementRotation}
        onStartDrag={(item) => {
          setTool('select');
          setDraggingPaletteItem(item);
        }}
        onEndDrag={() => setDraggingPaletteItem(null)}
        onSelectForPlacement={(item) => {
          setTool('select');
          setClickPlaceItem(item);
        }}
        onRotatePlacement={() => setPlacementRotation((r) => (((r + 90) % 360) as RotationDeg))}
      />

      {/* Unified Collapsible Bottom Workbench Dock */}
      <BottomControlDock
        experiment={experiment}
        tool={tool}
        wireColor={wireColor}
        selectedComponent={selectedComponent}
        selectedWire={selectedWire}
        instruments={instruments}
        simulation={simulation}
        activeFault={activeFault}
        faultCheckFeedback={faultCheckFeedback}
        cameraPreset={cameraPreset}
        showStripHighlight={showStripHighlight}
        dmmProbes={dmmProbes}
        nextProbeColor={nextProbeColor}
        onChangeTool={(nextTool) => {
          setClickPlaceItem(null);
          setTool(nextTool);
        }}
        onChangeWireColor={setWireColor}
        onRotateSelected={handleRotateSelected}
        onDeleteSelected={handleDeleteSelected}
        onUpdateInstruments={handleUpdateInstruments}
        onClearBoard={handleClearBoard}
        onLoadReference={handleLoadReference}
        onInjectFault={handleInjectFault}
        onVerifyFault={handleVerifyFault}
        onSelectCameraPreset={(preset) => {
          setCameraPreset(preset);
          setCameraPresetNonce((n) => n + 1);
        }}
        onToggleStripHighlight={() => setShowStripHighlight((s) => !s)}
        onClearDmmProbes={() => {
          setDmmProbes((prev) => ({ ...prev, red: null, black: null }));
          setNextProbeColor('red');
        }}
      />

      {/* Slide-Over Lab Sheet Drawer (Oscilloscope, DMM, I-V Plots, Schematics, Data Table) */}
      <LabDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        experiment={experiment}
        components={components}
        simulation={simulation}
        instruments={instruments}
        dmmProbes={dmmProbes}
        tool={tool}
        loggedRows={loggedRows}
        onUpdateInstruments={handleUpdateInstruments}
        onSetDmmProbes={setDmmProbes}
        onActivateProbeTool={() => {
          setClickPlaceItem(null);
          setTool('probe');
        }}
        onRecordReading={handleRecordReading}
        onClearRows={() => setLoggedRows((prev) => prev.filter((r) => r.experimentId !== experimentId))}
      />
    </div>
  );
}
