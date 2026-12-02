import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, GripVertical, RotateCw, Search } from 'lucide-react';
import { UNIVERSAL_COMPONENT_CATEGORIES } from '../data/experiments';
import { ComponentKind, ComponentPaletteItem, RotationDeg } from '../types/lab';

interface ComponentSidebarProps {
  open: boolean;
  onToggleOpen: () => void;
  experimentTitle: string;
  experimentShort: string;
  experimentPalette: ComponentPaletteItem[];
  activePlacement: ComponentPaletteItem | null;
  placementRotation: RotationDeg;
  onStartDrag: (item: ComponentPaletteItem) => void;
  onEndDrag: () => void;
  onSelectForPlacement: (item: ComponentPaletteItem | null) => void;
  onRotatePlacement: () => void;
}

const BAND_HEX: Record<number, [string, string, string]> = {
  100: ['#78350f', '#171717', '#78350f'],
  470: ['#eab308', '#7c3aed', '#78350f'],
  500: ['#16a34a', '#171717', '#78350f'],
  1000: ['#78350f', '#171717', '#dc2626'],
  2000: ['#dc2626', '#171717', '#dc2626'],
  10000: ['#78350f', '#171717', '#ea580c'],
  100000: ['#78350f', '#171717', '#eab308'],
};

/** Precision inline SVG icons for each physical electronic component */
export function ComponentSvgIcon({ kind, value }: { kind: ComponentKind; value: number }) {
  if (kind === 'resistor') {
    const [b1, b2, b3] = BAND_HEX[value] ?? ['#78350f', '#171717', '#ea580c'];
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="2" y1="14" x2="11" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="37" y1="14" x2="46" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="10" y="7" width="28" height="14" rx="4.5" fill="#d9bc8c" stroke="#92764c" strokeWidth="1" />
        <rect x="15" y="7.5" width="3" height="13" fill={b1} />
        <rect x="20.5" y="7.5" width="3" height="13" fill={b2} />
        <rect x="26" y="7.5" width="3" height="13" fill={b3} />
        <rect x="32.5" y="7.5" width="2.2" height="13" fill="#d4af37" />
      </svg>
    );
  }

  if (kind === 'diode_1n4007') {
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="2" y1="14" x2="12" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="36" y1="14" x2="46" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="11" y="7.5" width="26" height="13" rx="2.5" fill="#1e2430" stroke="#475569" strokeWidth="1" />
        <rect x="30" y="8" width="4" height="12" fill="#e2e8f0" />
      </svg>
    );
  }

  if (kind === 'zener_6v') {
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="2" y1="14" x2="12" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="36" y1="14" x2="46" y2="14" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="12" y="8" width="24" height="12" rx="5" fill="#ea580c" stroke="#fb923c" strokeWidth="1" />
        <rect x="17" y="10.5" width="10" height="7" rx="1" fill="#c2410c" opacity="0.65" />
        <rect x="29" y="8.5" width="3.8" height="11" fill="#0f172a" />
      </svg>
    );
  }

  if (kind === 'led_red' || kind === 'led_green') {
    const fill = kind === 'led_red' ? '#ef4444' : '#22c55e';
    const hi = kind === 'led_red' ? '#fca5a5' : '#86efac';
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="20" y1="19" x2="20" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <line x1="28" y1="19" x2="28" y2="26" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        <path d="M16 17 V11 A8 8 0 0 1 32 11 V17 Z" fill={fill} stroke={hi} strokeWidth="0.9" />
        <rect x="14.5" y="16.5" width="19" height="3.2" rx="1" fill={fill} />
        <ellipse cx="21" cy="9.5" rx="2.2" ry="3.2" fill={hi} opacity="0.55" />
      </svg>
    );
  }

  if (kind === 'capacitor_ceramic') {
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="20" y1="18" x2="20" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <line x1="28" y1="18" x2="28" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <circle cx="24" cy="11.5" r="8.5" fill="#c86e34" stroke="#e59a62" strokeWidth="1" />
        <text x="24" y="14" textAnchor="middle" fill="#1e1b18" fontSize="6.5" fontFamily="monospace" fontWeight="700">
          {value <= 0.02e-6 ? '103' : value <= 0.15e-6 ? '104' : value <= 0.3e-6 ? '224' : '474'}
        </text>
      </svg>
    );
  }

  if (kind === 'capacitor_electrolytic') {
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="20" y1="20" x2="20" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <line x1="28" y1="20" x2="28" y2="26.5" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        <rect x="15" y="4" width="18" height="16.5" rx="2.5" fill="#123059" stroke="#3b82f6" strokeWidth="0.9" />
        <rect x="27.5" y="4.5" width="4.5" height="15.5" fill="#cbd5e1" />
        <line x1="29.7" y1="8" x2="29.7" y2="11" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="29.7" y1="14" x2="29.7" y2="17" stroke="#0f172a" strokeWidth="1.4" />
        <rect x="16" y="2.5" width="16" height="2.2" rx="1" fill="#e2e8f0" />
      </svg>
    );
  }

  if (kind === 'meter_ammeter' || kind === 'meter_voltmeter') {
    const isAmp = kind === 'meter_ammeter';
    const accent = isAmp ? '#f59e0b' : '#22d3ee';
    return (
      <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="3" y1="14" x2="10" y2="14" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="38" y1="14" x2="45" y2="14" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="9" y="4.5" width="30" height="19" rx="3" fill="#0f172a" stroke={accent} strokeWidth="1.4" />
        <rect x="12.5" y="7.5" width="23" height="13" rx="1.5" fill="#06121b" />
        <text
          x="24"
          y="17.2"
          textAnchor="middle"
          fill={accent}
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="700"
        >
          {isAmp ? 'A' : 'V'}
        </text>
      </svg>
    );
  }

  // NPN C829 TO-92 Transistor
  return (
    <svg viewBox="0 0 48 28" className="w-10 h-6 shrink-0" aria-hidden="true">
      <line x1="17" y1="16" x2="15" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <line x1="24" y1="16" x2="24" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <line x1="31" y1="16" x2="33" y2="27" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 16 V7 A10 6 0 0 1 34 7 V16 Z" fill="#1e2430" stroke="#64748b" strokeWidth="1" />
      <text x="24" y="13.5" textAnchor="middle" fill="#38bdf8" fontSize="6" fontFamily="monospace" fontWeight="700">
        E B C
      </text>
    </svg>
  );
}

type CategoryFilter = 'kit' | 'all' | 'meters' | 'resistors' | 'capacitors' | 'diodes' | 'leds' | 'transistors';

export const ComponentSidebar: React.FC<ComponentSidebarProps> = ({
  open,
  onToggleOpen,
  experimentShort,
  experimentPalette,
  activePlacement,
  placementRotation,
  onStartDrag,
  onEndDrag,
  onSelectForPlacement,
  onRotatePlacement,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchItem = (item: ComponentPaletteItem) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.valueLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);

    const sections: { id: string; title: string; items: ComponentPaletteItem[] }[] = [];

    if (filter === 'kit' || filter === 'all') {
      const kitItems = experimentPalette.filter(matchItem);
      if (kitItems.length > 0) {
        sections.push({
          id: 'exp-kit',
          title: `${experimentShort} Lab Kit`,
          items: kitItems,
        });
      }
    }

    if (filter !== 'kit') {
      for (const cat of UNIVERSAL_COMPONENT_CATEGORIES) {
        if (filter !== 'all' && filter !== cat.id) continue;
        const items = cat.items.filter(matchItem);
        if (items.length > 0) {
          sections.push({
            id: cat.id,
            title: cat.label,
            items,
          });
        }
      }
    }

    return sections;
  }, [experimentPalette, experimentShort, filter, query]);

  const filterTabs: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'kit', label: 'Lab Kit' },
    { id: 'meters', label: 'Meters' },
    { id: 'resistors', label: 'R' },
    { id: 'capacitors', label: 'C' },
    { id: 'diodes', label: 'Diodes' },
    { id: 'leds', label: 'LED' },
    { id: 'transistors', label: 'BJT' },
  ];

  return (
    <aside
      aria-label="Electronic Component Library"
      className="fixed top-[52px] bottom-0 left-0 z-20 flex pointer-events-none"
    >
      <div
        className={`h-full w-[264px] bg-[#0D131F]/95 border-r border-slate-800 flex flex-col pointer-events-auto transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="px-4 pt-3.5 pb-2.5 border-b border-slate-800/90">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">Component Tray</h2>
            <button
              type="button"
              onClick={onRotatePlacement}
              title="Rotate next placed component (Key: R)"
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-mono text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="w-3 h-3 text-cyan-400" />
              <span>{placementRotation}°</span>
            </button>
          </div>

          {/* Search input */}
          <div className="relative mb-2.5">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search resistors, meters, BJT..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#080C14] text-slate-200 placeholder:text-slate-500 border border-slate-800 focus:border-cyan-500 rounded outline-none"
            />
          </div>

          {/* Category filter segmented tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active click-to-place hint banner */}
        {activePlacement && (
          <div className="px-4 py-2 bg-cyan-950/60 border-b border-cyan-800/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-cyan-300 truncate">
                Placing: {activePlacement.name}
              </p>
              <p className="text-[10px] text-cyan-200/70">Click breadboard hole · R rotate · Esc cancel</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectForPlacement(null)}
              className="text-[11px] text-cyan-300 hover:text-white px-1.5 py-0.5 rounded bg-cyan-900/50 cursor-pointer shrink-0"
            >
              Done
            </button>
          </div>
        )}

        {/* Scrollable Component List */}
        <div className="flex-1 overflow-y-auto lab-scroll px-3 py-3 space-y-4">
          {filteredSections.length === 0 ? (
            <p className="text-xs text-slate-500 px-2 py-6 text-center">
              No components match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filteredSections.map((section) => (
              <div key={section.id}>
                <div className="flex items-center justify-between px-1 mb-1.5">
                  <h3 className="text-[11px] font-semibold text-slate-400 tracking-wide">
                    {section.title}
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                    {section.items.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {section.items.map((item, idx) => {
                    const isPlacing =
                      activePlacement?.kind === item.kind &&
                      activePlacement?.value === item.value &&
                      activePlacement?.name === item.name;
                    return (
                      <div
                        key={`${section.id}_${item.kind}_${item.value}_${idx}`}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'copy';
                          e.dataTransfer.setData('application/x-cse216-component', JSON.stringify(item));
                          onStartDrag(item);
                        }}
                        onDragEnd={onEndDrag}
                        onClick={() => onSelectForPlacement(isPlacing ? null : item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectForPlacement(isPlacing ? null : item);
                          }
                        }}
                        className={`group flex items-center gap-2.5 p-2 rounded-md border transition-colors cursor-grab active:cursor-grabbing ${
                          isPlacing
                            ? 'bg-cyan-500/15 border-cyan-500/60'
                            : 'bg-[#121A29] border-slate-800/90 hover:border-slate-600 hover:bg-[#172133]'
                        }`}
                      >
                        <GripVertical className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 shrink-0" />
                        <ComponentSvgIcon kind={item.kind} value={item.value} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1.5">
                            <span className="text-xs font-medium text-slate-100 truncate">
                              {item.name}
                            </span>
                            <span className="text-[10px] font-mono text-cyan-400 shrink-0 tabular-nums">
                              {item.valueLabel}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer tip */}
        <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0A0F1A] text-[11px] text-slate-400 leading-snug">
          Drag any part onto the 3D breadboard, or click a part and click a hole. Press{' '}
          <span className="font-mono text-slate-200">R</span> to rotate.
        </div>
      </div>

      {/* Collapse / Expand Rail Toggle Button */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label={open ? 'Collapse component sidebar' : 'Expand component sidebar'}
        className={`pointer-events-auto self-start mt-4 h-10 px-1.5 bg-[#0D131F]/95 hover:bg-[#162033] border border-l-0 border-slate-700/80 rounded-r-md text-slate-300 hover:text-white flex items-center justify-center transition-transform duration-200 cursor-pointer ${
          open ? 'translate-x-0' : '-translate-x-[264px]'
        }`}
      >
        {open ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    </aside>
  );
};
