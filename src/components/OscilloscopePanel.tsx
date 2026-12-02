import React from 'react';
import { InstrumentState, SimulationResult } from '../types/lab';

interface OscilloscopePanelProps {
  simulation: SimulationResult;
  instruments: InstrumentState;
  onUpdateInstruments: (patch: Partial<InstrumentState>) => void;
}

export const OscilloscopePanel: React.FC<OscilloscopePanelProps> = ({
  simulation,
  instruments,
  onUpdateInstruments,
}) => {
  const width = 440;
  const height = 236;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 24;
  const gw = width - padL - padR;
  const gh = height - padT - padB;
  const vDiv = Math.max(0.5, instruments.voltsPerDiv);
  const vHalf = vDiv * 4;

  const buildPath = (samples: number[]) => {
    if (samples.length < 2) return '';
    return samples
      .map((v, i) => {
        const x = padL + (i / (samples.length - 1)) * gw;
        const clamped = Math.max(-1.05, Math.min(1.05, v / vHalf));
        const y = padT + gh / 2 - clamped * (gh / 2);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const ch1Path = instruments.powerOn && instruments.showCh1 ? buildPath(simulation.ch1) : '';
  const ch2Path = instruments.powerOn && instruments.showCh2 ? buildPath(simulation.ch2) : '';

  const totalTimeMs =
    simulation.timeS.length > 1
      ? (simulation.timeS[simulation.timeS.length - 1] - simulation.timeS[0]) * 1000
      : 2;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-slate-700/90 bg-[#050C12] p-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 mb-1.5 text-[11px] font-mono">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateInstruments({ showCh1: !instruments.showCh1 })}
              className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                instruments.showCh1
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-slate-800 text-slate-500'
              }`}
            >
              CH1 In
            </button>
            <button
              type="button"
              onClick={() => onUpdateInstruments({ showCh2: !instruments.showCh2 })}
              className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                instruments.showCh2
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 text-slate-500'
              }`}
            >
              CH2 Out
            </button>
          </div>

          <div className="flex items-center gap-1 text-slate-400">
            <span>V/div:</span>
            {[1, 2, 5, 10].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateInstruments({ voltsPerDiv: v })}
                className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                  instruments.voltsPerDiv === v
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {v}V
              </button>
            ))}
          </div>
        </div>

        {/* Signal Generator Waveform Switcher (Sinusoidal / Square / Triangle) */}
        <div className="flex items-center justify-between gap-2 px-1 pb-2 mb-1.5 border-b border-slate-800/80 text-[10px] font-mono">
          <span className="text-slate-400">Input Wave:</span>
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'sine', label: 'Sinusoidal' },
                { id: 'square', label: 'Square' },
                { id: 'triangle', label: 'Triangle' },
              ] as const
            ).map((wf) => (
              <button
                key={wf.id}
                type="button"
                onClick={() => onUpdateInstruments({ acWaveform: wf.id })}
                className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  instruments.acWaveform === wf.id
                    ? 'bg-red-500/20 text-red-300 border-red-500/50 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 border-slate-800 bg-[#081018]'
                }`}
              >
                {wf.label}
              </button>
            ))}
          </div>
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
          {Array.from({ length: 11 }, (_, i) => {
            const x = padL + (gw * i) / 10;
            return (
              <line
                key={`gx_${i}`}
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + gh}
                stroke={i === 5 ? 'rgba(56,189,248,0.28)' : 'rgba(56,189,248,0.1)'}
                strokeWidth={i === 5 ? 1.2 : 0.8}
              />
            );
          })}
          {Array.from({ length: 9 }, (_, j) => {
            const y = padT + (gh * j) / 8;
            const vLabel = (4 - j) * vDiv;
            return (
              <g key={`gy_${j}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={padL + gw}
                  y2={y}
                  stroke={j === 4 ? 'rgba(56,189,248,0.34)' : 'rgba(56,189,248,0.1)'}
                  strokeWidth={j === 4 ? 1.3 : 0.8}
                />
                {j % 2 === 0 && (
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {vLabel > 0 ? `+${vLabel}` : vLabel}
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={padL + gw}
            y={height - 6}
            textAnchor="end"
            fill="#64748b"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            Window: {totalTimeMs.toFixed(2)} ms ({(totalTimeMs / 10).toFixed(2)} ms/div)
          </text>

          {ch1Path && <path d={ch1Path} fill="none" stroke="#facc15" strokeWidth="1.8" strokeLinejoin="round" />}
          {ch2Path && <path d={ch2Path} fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeLinejoin="round" />}
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-md bg-[#0B111C] border border-slate-800">
          <div className="text-[11px] text-amber-400 font-semibold mb-1.5">CH1 · Input (Vin)</div>
          <div className="grid grid-cols-2 gap-y-1 text-[11px]">
            <span className="text-slate-400">Vp-p</span>
            <span className="text-right text-slate-100">{simulation.ch1Metrics.vpp.toFixed(2)} V</span>
            <span className="text-slate-400">Vmax / Vmin</span>
            <span className="text-right text-slate-100">
              {simulation.ch1Metrics.vMax.toFixed(2)} / {simulation.ch1Metrics.vMin.toFixed(2)} V
            </span>
            <span className="text-slate-400">Vrms / Vdc</span>
            <span className="text-right text-slate-100">
              {simulation.ch1Metrics.vRms.toFixed(2)} / {simulation.ch1Metrics.vDc.toFixed(2)} V
            </span>
          </div>
        </div>

        <div className="p-2.5 rounded-md bg-[#0B111C] border border-slate-800">
          <div className="text-[11px] text-cyan-400 font-semibold mb-1.5">CH2 · Output (Vout)</div>
          <div className="grid grid-cols-2 gap-y-1 text-[11px]">
            <span className="text-slate-400">Vp-p</span>
            <span className="text-right text-slate-100">{simulation.ch2Metrics.vpp.toFixed(2)} V</span>
            <span className="text-slate-400">Vmax / Vmin</span>
            <span className="text-right text-slate-100">
              {simulation.ch2Metrics.vMax.toFixed(2)} / {simulation.ch2Metrics.vMin.toFixed(2)} V
            </span>
            <span className="text-slate-400">Vdc / Ripple γ</span>
            <span className="text-right text-slate-100">
              {simulation.ch2Metrics.vDc.toFixed(2)} V · {simulation.ch2Metrics.rippleFactor.toFixed(3)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CharacteristicPlot: React.FC<{
  ivSweep: NonNullable<SimulationResult['ivSweep']>;
}> = ({ ivSweep }) => {
  const width = 440;
  const height = 216;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const gw = width - padL - padR;
  const gh = height - padT - padB;

  let maxX = 1;
  let maxY = 1;
  for (const c of ivSweep.curves) {
    for (const p of c.points) {
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }
  maxX = Math.ceil(maxX * 1.12);
  maxY = Math.max(1, Math.ceil(maxY * 1.15));

  const mapX = (x: number) => padL + (Math.max(0, x) / maxX) * gw;
  const mapY = (y: number) => padT + gh - (Math.max(0, y) / maxY) * gh;

  return (
    <div className="rounded-md border border-slate-700/90 bg-[#050C12] p-2.5">
      <div className="flex items-center justify-between mb-1.5 text-[11px]">
        <span className="font-semibold text-slate-200">Live I-V Characteristic Curve</span>
        <div className="flex items-center gap-2.5 font-mono text-[10px]">
          {ivSweep.curves.map((c) => (
            <span key={c.name} style={{ color: c.color }}>
              — {c.name}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
          const x = padL + f * gw;
          const y = padT + (1 - f) * gh;
          return (
            <g key={i}>
              <line x1={x} y1={padT} x2={x} y2={padT + gh} stroke="rgba(148,163,184,0.12)" />
              <line x1={padL} y1={y} x2={padL + gw} y2={y} stroke="rgba(148,163,184,0.12)" />
              <text
                x={x}
                y={padT + gh + 14}
                textAnchor="middle"
                fill="#64748b"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
              >
                {(f * maxX).toFixed(1)}
              </text>
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="#64748b"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
              >
                {(f * maxY).toFixed(1)}
              </text>
            </g>
          );
        })}

        <line x1={padL} y1={padT + gh} x2={padL + gw} y2={padT + gh} stroke="#475569" strokeWidth="1.2" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + gh} stroke="#475569" strokeWidth="1.2" />

        <text
          x={padL + gw / 2}
          y={height - 4}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
        >
          {ivSweep.xLabel}
        </text>
        <text
          x={12}
          y={padT + gh / 2}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
          transform={`rotate(-90 12 ${padT + gh / 2})`}
        >
          {ivSweep.yLabel}
        </text>

        {ivSweep.curves.map((curve) => {
          const d = curve.points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
            .join(' ');
          return <path key={curve.name} d={d} fill="none" stroke={curve.color} strokeWidth="2.1" />;
        })}

        {ivSweep.operatingPoint && (
          <g>
            <line
              x1={mapX(ivSweep.operatingPoint.x)}
              y1={mapY(ivSweep.operatingPoint.y)}
              x2={mapX(ivSweep.operatingPoint.x)}
              y2={padT + gh}
              stroke="#f59e0b"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <circle
              cx={mapX(ivSweep.operatingPoint.x)}
              cy={mapY(ivSweep.operatingPoint.y)}
              r="4.5"
              fill="#f59e0b"
              stroke="#050c12"
              strokeWidth="1.5"
            />
            <text
              x={Math.min(padL + gw - 8, mapX(ivSweep.operatingPoint.x) + 8)}
              y={Math.max(padT + 14, mapY(ivSweep.operatingPoint.y) - 8)}
              textAnchor={mapX(ivSweep.operatingPoint.x) > padL + gw * 0.65 ? 'end' : 'start'}
              fill="#fbbf24"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              {ivSweep.operatingPoint.label}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
