import React from 'react';
import { ExperimentId } from '../types/lab';

interface SchematicDiagramProps {
  experimentId: ExperimentId;
}

/** Accurate technical schematic diagrams matching CSE 216 Lab Manual figures */
export const SchematicDiagram: React.FC<SchematicDiagramProps> = ({ experimentId }) => {
  return (
    <div className="rounded-md border border-slate-800 bg-[#080E18] p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold text-slate-300">Circuit Schematic (Manual Reference)</span>
        <span className="text-[10px] font-mono text-slate-500">CSE 216</span>
      </div>

      {experimentId === 3 && (
        <svg viewBox="0 0 380 155" className="w-full h-auto" aria-label="Half Wave Rectifier Schematic">
          {/* AC Source */}
          <circle cx="52" cy="80" r="18" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M42 80 Q47 70 52 80 T62 80" fill="none" stroke="#ef4444" strokeWidth="1.6" />
          <text x="14" y="76" fill="#94a3b8" fontSize="10" fontFamily="IBM Plex Mono">10Vpp</text>
          <text x="18" y="90" fill="#94a3b8" fontSize="10" fontFamily="IBM Plex Mono">1kHz</text>

          {/* Top wire + Diode D1 */}
          <line x1="52" y1="62" x2="52" y2="34" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="52" y1="34" x2="128" y2="34" stroke="#cbd5e1" strokeWidth="1.6" />
          <polygon points="128,23 128,45 148,34" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="148" y1="23" x2="148" y2="45" stroke="#38bdf8" strokeWidth="2.2" />
          <text x="138" y="17" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="IBM Plex Mono">D1 (1N4007)</text>
          <line x1="148" y1="34" x2="320" y2="34" stroke="#cbd5e1" strokeWidth="1.6" />

          {/* Load Resistor RL */}
          <line x1="215" y1="34" x2="215" y2="55" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M215 55 L208 60 L222 68 L208 76 L222 84 L208 92 L222 100 L215 105" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <line x1="215" y1="105" x2="215" y2="126" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="180" y="84" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">10kΩ</text>

          {/* Optional Parallel Filter Capacitor */}
          <line x1="278" y1="34" x2="278" y2="73" stroke="#94a3b8" strokeDasharray="3 2" strokeWidth="1.5" />
          <line x1="265" y1="73" x2="291" y2="73" stroke="#22d3ee" strokeWidth="2" />
          <line x1="265" y1="83" x2="291" y2="83" stroke="#22d3ee" strokeWidth="2" />
          <line x1="278" y1="83" x2="278" y2="126" stroke="#94a3b8" strokeDasharray="3 2" strokeWidth="1.5" />
          <text x="296" y="82" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">C (opt)</text>

          {/* Output terminals */}
          <circle cx="320" cy="34" r="3.5" fill="#06b6d4" />
          <circle cx="320" cy="126" r="3.5" fill="#64748b" />
          <text x="332" y="38" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">+ Vo</text>
          <text x="332" y="130" fill="#94a3b8" fontSize="10" fontFamily="IBM Plex Mono">− GND</text>

          {/* Ground rail */}
          <line x1="52" y1="98" x2="52" y2="126" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="52" y1="126" x2="320" y2="126" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      )}

      {experimentId === 4 && (
        <svg viewBox="0 0 380 165" className="w-full h-auto" aria-label="Full Wave Bridge Rectifier Schematic">
          {/* AC Source */}
          <circle cx="42" cy="84" r="17" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M33 84 Q38 75 42 84 T51 84" fill="none" stroke="#ef4444" strokeWidth="1.6" />
          <line x1="42" y1="67" x2="42" y2="42" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="42" y1="42" x2="105" y2="42" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="105" y1="42" x2="105" y2="84" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="42" y1="101" x2="42" y2="128" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="42" y1="128" x2="185" y2="128" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="185" y1="128" x2="185" y2="84" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Bridge Diamond */}
          <polygon points="145,28 195,84 145,140 95,84" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="111" y="52" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">D4</text>
          <text x="167" y="52" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">D1</text>
          <text x="111" y="122" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">D2</text>
          <text x="167" y="122" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">D3</text>

          {/* Bridge Output to Load & Filter Cap */}
          <line x1="145" y1="28" x2="325" y2="28" stroke="#f97316" strokeWidth="1.7" />
          <line x1="145" y1="140" x2="325" y2="140" stroke="#94a3b8" strokeWidth="1.7" />

          {/* RL */}
          <line x1="245" y1="28" x2="245" y2="55" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M245 55 L238 61 L252 69 L238 77 L252 85 L238 93 L252 101 L245 107" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <line x1="245" y1="107" x2="245" y2="140" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="212" y="86" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">10kΩ</text>

          {/* Optional C */}
          <line x1="295" y1="28" x2="295" y2="78" stroke="#94a3b8" strokeDasharray="3 2" strokeWidth="1.4" />
          <line x1="284" y1="78" x2="306" y2="78" stroke="#22d3ee" strokeWidth="2" />
          <line x1="284" y1="88" x2="306" y2="88" stroke="#22d3ee" strokeWidth="2" />
          <line x1="295" y1="88" x2="295" y2="140" stroke="#94a3b8" strokeDasharray="3 2" strokeWidth="1.4" />

          <circle cx="325" cy="28" r="3.5" fill="#06b6d4" />
          <circle cx="325" cy="140" r="3.5" fill="#64748b" />
          <text x="334" y="32" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">+ Vo</text>
          <text x="334" y="144" fill="#94a3b8" fontSize="10" fontFamily="IBM Plex Mono">− GND</text>
        </svg>
      )}

      {experimentId === 5 && (
        <svg viewBox="0 0 380 150" className="w-full h-auto" aria-label="Zener Diode Regulator Schematic">
          {/* DC Variable Supply */}
          <line x1="65" y1="32" x2="65" y2="68" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="50" y1="68" x2="80" y2="68" stroke="#f59e0b" strokeWidth="2.4" />
          <line x1="57" y1="78" x2="73" y2="78" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="65" y1="78" x2="65" y2="122" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="16" y="76" fill="#f59e0b" fontSize="10" fontFamily="IBM Plex Mono">V1</text>
          <text x="10" y="90" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono">0–12V</text>

          {/* Series Resistor 470 Ohm */}
          <line x1="65" y1="32" x2="132" y2="32" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M132 32 L138 25 L146 39 L154 25 L162 39 L170 25 L178 39 L184 32" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <text x="158" y="18" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">RS = 470 Ω (VR)</text>
          <line x1="184" y1="32" x2="262" y2="32" stroke="#cbd5e1" strokeWidth="1.6" />

          {/* Reverse-Biased 6V Zener Diode */}
          <line x1="262" y1="32" x2="262" y2="66" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M249 62 L253 66 L271 66 L275 70" fill="none" stroke="#fb923c" strokeWidth="2" />
          <polygon points="251,88 273,88 262,66" fill="none" stroke="#fb923c" strokeWidth="1.8" />
          <line x1="262" y1="88" x2="262" y2="122" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="284" y="74" fill="#fb923c" fontSize="10" fontFamily="IBM Plex Mono">DZ (6V)</text>
          <text x="284" y="88" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">+ VZ −</text>
          <text x="284" y="54" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono">Cathode</text>
          <text x="284" y="106" fill="#94a3b8" fontSize="9" fontFamily="IBM Plex Mono">Anode</text>

          {/* Bottom GND return */}
          <line x1="65" y1="122" x2="262" y2="122" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      )}

      {experimentId === 6 && (
        <svg viewBox="0 0 380 155" className="w-full h-auto" aria-label="Biased Parallel Diode Clipper Schematic">
          {/* AC Input */}
          <circle cx="52" cy="80" r="18" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M42 80 Q47 70 52 80 T62 80" fill="none" stroke="#ef4444" strokeWidth="1.6" />
          <text x="12" y="82" fill="#94a3b8" fontSize="9.5" fontFamily="IBM Plex Mono">5Vpk</text>

          {/* 100k Series Resistor */}
          <line x1="52" y1="62" x2="52" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="52" y1="30" x2="112" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M112 30 L118 23 L126 37 L134 23 L142 37 L150 23 L158 37 L164 30" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <text x="138" y="17" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">100 kΩ</text>
          <line x1="164" y1="30" x2="310" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />

          {/* Shunt Diode + VB Bias Battery */}
          <line x1="232" y1="30" x2="232" y2="48" stroke="#cbd5e1" strokeWidth="1.6" />
          <polygon points="222,48 242,48 232,68" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="222" y1="68" x2="242" y2="68" stroke="#38bdf8" strokeWidth="2.2" />
          <line x1="232" y1="68" x2="232" y2="92" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="219" y1="92" x2="245" y2="92" stroke="#f59e0b" strokeWidth="2.4" />
          <line x1="225" y1="101" x2="239" y2="101" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="232" y1="101" x2="232" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="252" y="62" fill="#38bdf8" fontSize="10" fontFamily="IBM Plex Mono">D1</text>
          <text x="252" y="100" fill="#f59e0b" fontSize="10" fontFamily="IBM Plex Mono">VB (2.5V)</text>

          {/* Output */}
          <circle cx="310" cy="30" r="3.5" fill="#06b6d4" />
          <circle cx="310" cy="128" r="3.5" fill="#64748b" />
          <text x="322" y="34" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">+ Vo</text>
          <text x="322" y="132" fill="#94a3b8" fontSize="10" fontFamily="IBM Plex Mono">− GND</text>

          <line x1="52" y1="98" x2="52" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="52" y1="128" x2="310" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      )}

      {experimentId === 7 && (
        <svg viewBox="0 0 380 155" className="w-full h-auto" aria-label="Biased Diode Clamping Schematic">
          {/* AC Input */}
          <circle cx="48" cy="80" r="18" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M38 80 Q43 70 48 80 T58 80" fill="none" stroke="#ef4444" strokeWidth="1.6" />

          {/* Series 0.1uF Capacitor */}
          <line x1="48" y1="62" x2="48" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="48" y1="30" x2="122" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="122" y1="17" x2="122" y2="43" stroke="#22d3ee" strokeWidth="2.2" />
          <line x1="132" y1="17" x2="132" y2="43" stroke="#22d3ee" strokeWidth="2.2" />
          <text x="127" y="13" textAnchor="middle" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">0.1 µF</text>
          <line x1="132" y1="30" x2="320" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />

          {/* Diode pointing up + VB */}
          <line x1="196" y1="30" x2="196" y2="50" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="186" y1="50" x2="206" y2="50" stroke="#38bdf8" strokeWidth="2.2" />
          <polygon points="186,70 206,70 196,50" fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="196" y1="70" x2="196" y2="92" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="183" y1="92" x2="209" y2="92" stroke="#f59e0b" strokeWidth="2.4" />
          <line x1="189" y1="101" x2="203" y2="101" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="196" y1="101" x2="196" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="212" y="64" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">D1</text>
          <text x="212" y="100" fill="#f59e0b" fontSize="9.5" fontFamily="IBM Plex Mono">VB</text>

          {/* 100k Load Resistor */}
          <line x1="274" y1="30" x2="274" y2="54" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M274 54 L267 60 L281 68 L267 76 L281 84 L267 92 L281 100 L274 106" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <line x1="274" y1="106" x2="274" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="288" y="84" fill="#fbbf24" fontSize="9.5" fontFamily="IBM Plex Mono">100kΩ</text>

          <circle cx="320" cy="30" r="3.5" fill="#06b6d4" />
          <circle cx="320" cy="128" r="3.5" fill="#64748b" />
          <text x="330" y="34" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">+ Vo</text>

          <line x1="48" y1="98" x2="48" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="48" y1="128" x2="320" y2="128" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      )}

      {experimentId === 9 && (
        <svg viewBox="0 0 380 160" className="w-full h-auto" aria-label="NPN Common Emitter Transistor Schematic">
          {/* VBB Left Supply */}
          <line x1="50" y1="68" x2="50" y2="88" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="38" y1="88" x2="62" y2="88" stroke="#f59e0b" strokeWidth="2.4" />
          <line x1="44" y1="97" x2="56" y2="97" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="50" y1="97" x2="50" y2="136" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="8" y="96" fill="#f59e0b" fontSize="10" fontFamily="IBM Plex Mono">VBB</text>

          {/* Base Resistor 1k */}
          <line x1="50" y1="68" x2="88" y2="68" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M88 68 L94 61 L102 75 L110 61 L118 75 L126 61 L134 75 L140 68" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <text x="114" y="54" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">RB 1kΩ</text>
          <line x1="140" y1="68" x2="188" y2="68" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="176" y="61" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">B</text>

          {/* NPN BJT Symbol */}
          <circle cx="204" cy="68" r="22" fill="none" stroke="#475569" strokeWidth="1.2" />
          <line x1="188" y1="54" x2="188" y2="82" stroke="#e2e8f0" strokeWidth="2.5" />
          <line x1="188" y1="61" x2="212" y2="45" stroke="#e2e8f0" strokeWidth="1.8" />
          <line x1="188" y1="75" x2="212" y2="92" stroke="#e2e8f0" strokeWidth="1.8" />
          <polygon points="205,84 212,92 201,91" fill="#e2e8f0" />
          <text x="204" y="34" textAnchor="middle" fill="#22d3ee" fontSize="10" fontFamily="IBM Plex Mono">C829 NPN</text>
          <text x="220" y="50" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">C</text>
          <text x="220" y="96" fill="#38bdf8" fontSize="9.5" fontFamily="IBM Plex Mono">E</text>

          {/* Emitter to GND */}
          <line x1="212" y1="92" x2="212" y2="136" stroke="#cbd5e1" strokeWidth="1.6" />

          {/* Collector Resistor 2k + VCC */}
          <line x1="212" y1="45" x2="212" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="212" y1="30" x2="316" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="316" y1="30" x2="316" y2="48" stroke="#cbd5e1" strokeWidth="1.6" />
          <path d="M316 48 L309 54 L323 62 L309 70 L323 78 L309 86 L323 94 L316 100" fill="none" stroke="#fbbf24" strokeWidth="1.7" />
          <text x="266" y="76" fill="#fbbf24" fontSize="10" fontFamily="IBM Plex Mono">RC 2kΩ</text>

          {/* VCC Supply */}
          <line x1="316" y1="100" x2="316" y2="112" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="304" y1="112" x2="328" y2="112" stroke="#3b82f6" strokeWidth="2.4" />
          <line x1="310" y1="121" x2="322" y2="121" stroke="#3b82f6" strokeWidth="1.8" />
          <line x1="316" y1="121" x2="316" y2="136" stroke="#cbd5e1" strokeWidth="1.6" />
          <text x="334" y="120" fill="#38bdf8" fontSize="10" fontFamily="IBM Plex Mono">VCC</text>

          {/* Common Ground Bus */}
          <line x1="50" y1="136" x2="316" y2="136" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="202" y1="143" x2="222" y2="143" stroke="#94a3b8" strokeWidth="1.6" />
          <line x1="206" y1="148" x2="218" y2="148" stroke="#94a3b8" strokeWidth="1.6" />
        </svg>
      )}
    </div>
  );
};
