import * as THREE from 'three';
import { BINDING_POSTS, COLS, ROW_LETTERS } from '../data/breadboardLayout';
import { InstrumentState, SimulationResult } from '../types/lab';

/**
 * Procedural 2D CanvasTexture generators (100% zero-404, calibrated SRGBColorSpace & max anisotropy).
 */

export function createEsdMatTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deep slate-blue laboratory anti-static ESD mat base
  ctx.fillStyle = '#182230';
  ctx.fillRect(0, 0, size, size);

  // Subtle rubber micro-grain noise
  for (let i = 0; i < 16000; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Calibrated ESD mat cutting/alignment grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major 256px lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.5;
  for (let p = 0; p <= size; p += 256) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = maxAnisotropy;

  // Bump map (linear space)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = Math.abs((Math.sin(i * 91.7) * 14375.5) % 1) * 256;
    const y = Math.abs((Math.sin(i * 41.3) * 29375.5) % 1) * 256;
    bCtx.fillStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
    bCtx.fillRect(x, y, 2, 2);
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 4);

  return { map, bumpMap };
}

export function createBreadboardSilkscreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Molded warm-ivory ABS plastic breadboard finish
  ctx.fillStyle = '#ece9df';
  ctx.fillRect(0, 0, w, h);

  // Subtle plastic grain
  ctx.fillStyle = 'rgba(0,0,0,0.015)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  // Red (+) and Blue (-) power rail indicator lines
  const drawRailLine = (yNorm: number, color: string) => {
    const y = yNorm * h;
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, y);
    ctx.lineTo(w * 0.96, y);
    ctx.stroke();
  };

  // Top rails
  drawRailLine(0.055, '#dc2626');
  drawRailLine(0.17, '#2563eb');
  // Bottom rails
  drawRailLine(0.83, '#dc2626');
  drawRailLine(0.945, '#2563eb');

  // + and - symbols at ends of rails
  ctx.font = 'bold 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const drawRailSymbols = (yPosNorm: number, yNegNorm: number) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillText('+', w * 0.025, yPosNorm * h);
    ctx.fillText('+', w * 0.975, yPosNorm * h);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('−', w * 0.025, yNegNorm * h);
    ctx.fillText('−', w * 0.975, yNegNorm * h);
  };
  drawRailSymbols(0.09, 0.145);
  drawRailSymbols(0.855, 0.91);

  // Subtle center DIP ravine shadow
  const trenchGrad = ctx.createLinearGradient(0, h * 0.465, 0, h * 0.535);
  trenchGrad.addColorStop(0, '#d5d0c3');
  trenchGrad.addColorStop(0.5, '#c6c0b2');
  trenchGrad.addColorStop(1, '#d5d0c3');
  ctx.fillStyle = trenchGrad;
  ctx.fillRect(w * 0.02, h * 0.468, w * 0.96, h * 0.064);

  // Column numbers (1, 5, 10, 15, 20, 25, 30) aligned with board geometry
  // Breadboard physical dimensions: width = 12.6, depth = 6.2
  // Columns span x from colToX(1)=-5.51 to colToX(30)=+5.51 -> u = (x + 6.3) / 12.6
  const boardW = 12.6;
  ctx.fillStyle = '#52525b';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  for (let col = 1; col <= COLS; col++) {
    if (col === 1 || col % 5 === 0) {
      const x = (col - (COLS + 1) / 2) * 0.38;
      const u = (x + boardW / 2) / boardW;
      ctx.fillText(String(col), u * w, h * 0.202);
      ctx.fillText(String(col), u * w, h * 0.798);
    }
  }

  // Row letters A-E and F-J on left and right margins
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#52525b';
  const boardD = 6.2;
  const trenchHalf = 0.38 * 0.85;
  const rowOffsets: Record<string, number> = {
    A: -trenchHalf - 4 * 0.38,
    B: -trenchHalf - 3 * 0.38,
    C: -trenchHalf - 2 * 0.38,
    D: -trenchHalf - 1 * 0.38,
    E: -trenchHalf,
    F: trenchHalf,
    G: trenchHalf + 1 * 0.38,
    H: trenchHalf + 2 * 0.38,
    I: trenchHalf + 3 * 0.38,
    J: trenchHalf + 4 * 0.38,
  };
  for (const r of ROW_LETTERS) {
    const v = (rowOffsets[r] + boardD / 2) / boardD;
    ctx.fillText(r, w * 0.025, v * h);
    ctx.fillText(r, w * 0.975, v * h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTrainerDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark brushed anodized slate aluminum deck
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1e2633');
  grad.addColorStop(0.5, '#19212c');
  grad.addColorStop(1, '#141b25');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Brushed metallic horizontal micro-streaks
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.02)';
    ctx.fillRect(0, y, w, 1);
  }

  // Silkscreen border frame around top binding post bay
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 40, w - 96, 210);

  // Subtle title silkscreen in top-left corner of chassis
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CSE 216 · ANALOG ELECTRONICS TRAINER', 66, 76);

  // Silkscreen labels beneath each binding post
  // Deck dimensions: width = 14.4, depth = 8.8; binding posts at z = -3.5
  const deckW = 14.4;
  const deckD = 8.8;
  ctx.textAlign = 'center';
  for (const post of BINDING_POSTS) {
    const u = (post.x + deckW / 2) / deckW;
    const v = (post.z + 0.72 + deckD / 2) / deckD;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 24px "IBM Plex Mono", monospace';
    ctx.fillText(post.shortLabel, u * w, v * h);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(post.role, u * w, v * h + 26);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Live 3D Oscilloscope CRT/LCD screen renderer.
 * Draws the exact CH1 (amber) and CH2 (cyan) traces directly onto the 3D benchtop oscilloscope!
 */
export function renderOscilloscopeScreenCanvas(
  canvas: HTMLCanvasElement,
  sim: SimulationResult,
  inst: InstrumentState
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Deep phosphor screen backdrop
  ctx.fillStyle = '#061117';
  ctx.fillRect(0, 0, w, h);

  // Graticule (8 vertical x 10 horizontal divisions)
  const padX = 28;
  const padY = 38;
  const gw = w - padX * 2;
  const gh = h - padY * 2 - 20;

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = padX + (gw * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, padY);
    ctx.lineTo(x, padY + gh);
    ctx.stroke();
  }
  for (let j = 0; j <= 8; j++) {
    const y = padY + (gh * j) / 8;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + gw, y);
    ctx.stroke();
  }

  // Center crosshair axes
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, padY + gh / 2);
  ctx.lineTo(padX + gw, padY + gh / 2);
  ctx.moveTo(padX + gw / 2, padY);
  ctx.lineTo(padX + gw / 2, padY + gh);
  ctx.stroke();

  // Header status strip
  const waveTag = inst.acWaveform === 'triangle' ? 'TRI' : inst.acWaveform === 'square' ? 'SQR' : 'SIN';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText(inst.powerOn ? `DSO-200M · ${waveTag}` : 'STANDBY · OFF', padX, 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eab308';
  ctx.fillText(`CH1 ${inst.voltsPerDiv}V/div`, w - padX - 140, 24);
  ctx.fillStyle = '#06b6d4';
  ctx.fillText(`CH2 ${inst.voltsPerDiv}V/div`, w - padX, 24);

  if (inst.powerOn && sim.timeS.length > 1) {
    const vDiv = Math.max(0.5, inst.voltsPerDiv);
    const vHalfScale = vDiv * 4; // 4 divisions above and below center

    const drawTrace = (samples: number[], color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = padX + (i / (samples.length - 1)) * gw;
        const norm = Math.max(-1.05, Math.min(1.05, samples[i] / vHalfScale));
        const y = padY + gh / 2 - norm * (gh / 2);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    if (inst.showCh1) drawTrace(sim.ch1, '#facc15');
    if (inst.showCh2) drawTrace(sim.ch2, '#22d3ee');
  }

  // Footer live measurements
  ctx.textAlign = 'left';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(
    `CH2 Vmax:${sim.ch2Metrics.vMax.toFixed(2)}V  Vdc:${sim.ch2Metrics.vDc.toFixed(2)}V  Vpp:${sim.ch2Metrics.vpp.toFixed(2)}V`,
    padX,
    h - 16
  );
}

/**
 * Live 3D Function Generator + Dual DC Power Supply segmented LED display texture.
 */
export function renderPowerSupplyScreenCanvas(
  canvas: HTMLCanvasElement,
  inst: InstrumentState,
  shortCircuit: boolean
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, w, h);

  // Divider lines for 3 instrument bays
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.beginPath();
  ctx.moveTo(w / 3, 12);
  ctx.lineTo(w / 3, h - 12);
  ctx.moveTo((2 * w) / 3, 12);
  ctx.lineTo((2 * w) / 3, h - 12);
  ctx.stroke();

  const drawBay = (idx: number, title: string, mainVal: string, subVal: string, accent: string) => {
    const cx = (idx + 0.5) * (w / 3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, cx, 34);

    ctx.fillStyle = inst.powerOn ? accent : '#334155';
    ctx.font = '600 32px "IBM Plex Mono", monospace';
    ctx.fillText(inst.powerOn ? mainVal : '---', cx, 84);

    ctx.fillStyle = inst.powerOn ? '#cbd5e1' : '#475569';
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.fillText(inst.powerOn ? subVal : 'OFF', cx, 118);
  };

  const freqStr = inst.acFreqHz >= 1000 ? `${(inst.acFreqHz / 1000).toFixed(2)}k` : `${inst.acFreqHz}Hz`;
  const waveTag = inst.acWaveform === 'triangle' ? 'TRI' : inst.acWaveform === 'square' ? 'SQR' : 'SIN';
  drawBay(0, 'FUNC GEN', `${inst.acVpp.toFixed(1)}Vpp`, `${freqStr} ${waveTag}`, '#ef4444');
  drawBay(1, 'DC1 (VB/VBB)', `${inst.vdc1.toFixed(2)}V`, shortCircuit ? 'OCP SHORT' : 'CV MODE', shortCircuit ? '#f43f5e' : '#f59e0b');
  drawBay(2, 'DC2 (VCC)', `${inst.vdc2.toFixed(1)}V`, shortCircuit ? 'OCP SHORT' : 'CV MODE', shortCircuit ? '#f43f5e' : '#38bdf8');
}

/**
 * Crisp recessed LCD display texture for breadboard-mounted 3D Digital Ammeters & Voltmeters.
 */
export function createMeterDisplayTexture(
  label: string,
  readingText: string,
  accentHex: string
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark recessed backlit LCD glass
  ctx.fillStyle = '#07111a';
  ctx.fillRect(0, 0, w, h);

  // Accent inner border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Subtle top bar with meter label & polarity cue
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(8, 8, w - 16, 30);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  ctx.fillText(label.slice(0, 10), 16, 24);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillText('+  −', w - 16, 24);

  // Large high-contrast tabular digital readout
  ctx.textAlign = 'center';
  ctx.fillStyle = readingText === 'OFF' ? '#475569' : '#f8fafc';
  ctx.font = 'bold 42px "IBM Plex Mono", monospace';
  ctx.fillText(readingText, w / 2, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
