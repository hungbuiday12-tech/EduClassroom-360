import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Zap,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export type CircuitCompKind =
  | 'wire'
  | 'resistor'
  | 'capacitor'
  | 'inductor'
  | 'dc_source'
  | 'ac_source'
  | 'diode'
  | 'led'
  | 'switch';

export type AcWaveform = 'sine' | 'square' | 'triangle';

export interface CircuitComponent {
  id: string;
  kind: CircuitCompKind;
  n1: number; // node index (row * COLS + col)
  n2: number;
  value: number; // Ohms, uF, mH, Volts
  freq?: number; // Hz for AC
  waveform?: AcWaveform;
  closed?: boolean; // for switch
  burned?: boolean;
}

type ToolMode =
  | CircuitCompKind
  | 'select'
  | 'probe1'
  | 'probe2'
  | 'gnd'
  | 'erase';

const COLS = 10;
const ROWS = 6;
const TOTAL_NODES = COLS * ROWS;
const GRID_PAD_X = 56;
const GRID_PAD_Y = 44;
const CELL_W = 76;
const CELL_H = 66;
const CANVAS_W = GRID_PAD_X * 2 + (COLS - 1) * CELL_W;
const CANVAS_H = GRID_PAD_Y * 2 + (ROWS - 1) * CELL_H;

function nodeXY(idx: number): { x: number; y: number } {
  const c = idx % COLS;
  const r = Math.floor(idx / COLS);
  return { x: GRID_PAD_X + c * CELL_W, y: GRID_PAD_Y + r * CELL_H };
}

function nodeIdx(col: number, row: number): number {
  return row * COLS + col;
}

interface PresetDef {
  id: string;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  gndNode: number;
  probe1: number;
  probe2: number;
  components: CircuitComponent[];
}

const PRESETS: PresetDef[] = [
  {
    id: 'rc_filter',
    nameVi: 'Mạch lọc RC Thông thấp (AC)',
    nameEn: 'RC Low-Pass Filter (AC)',
    descVi: 'Nguồn AC qua R nối tiếp tụ C xuống GND: quan sát CH1 (tổng) vs CH2 (trễ pha trên tụ C).',
    descEn: 'AC generator across series R and C to GND: compare CH1 input vs phase-shifted CH2 across capacitor.',
    gndNode: nodeIdx(2, 4),
    probe1: nodeIdx(2, 1),
    probe2: nodeIdx(6, 1),
    components: [
      { id: 'c1', kind: 'ac_source', n1: nodeIdx(2, 1), n2: nodeIdx(2, 4), value: 9, freq: 12, waveform: 'sine' },
      { id: 'c2', kind: 'resistor', n1: nodeIdx(2, 1), n2: nodeIdx(6, 1), value: 470 },
      { id: 'c3', kind: 'capacitor', n1: nodeIdx(6, 1), n2: nodeIdx(6, 4), value: 120 },
      { id: 'c4', kind: 'wire', n1: nodeIdx(6, 4), n2: nodeIdx(2, 4), value: 0 },
    ],
  },
  {
    id: 'rectifier',
    nameVi: 'Chỉnh lưu Diode + Tụ lọc & LED',
    nameEn: 'Half-Wave Rectifier + Filter Cap',
    descVi: 'Biến dòng xoay chiều AC thành dòng một chiều nhấp nhô qua Diode, có công tắc nối tụ lọc C.',
    descEn: 'Rectifies AC via diode with switchable smoothing capacitor across the load resistor and LED.',
    gndNode: nodeIdx(1, 4),
    probe1: nodeIdx(1, 1),
    probe2: nodeIdx(6, 1),
    components: [
      { id: 'r1', kind: 'ac_source', n1: nodeIdx(1, 1), n2: nodeIdx(1, 4), value: 8, freq: 8, waveform: 'sine' },
      { id: 'r2', kind: 'diode', n1: nodeIdx(1, 1), n2: nodeIdx(4, 1), value: 0.7 },
      { id: 'r3', kind: 'wire', n1: nodeIdx(4, 1), n2: nodeIdx(6, 1), value: 0 },
      { id: 'r4', kind: 'switch', n1: nodeIdx(4, 1), n2: nodeIdx(4, 2), value: 0, closed: true },
      { id: 'r5', kind: 'capacitor', n1: nodeIdx(4, 2), n2: nodeIdx(4, 4), value: 330 },
      { id: 'r6', kind: 'resistor', n1: nodeIdx(6, 1), n2: nodeIdx(6, 3), value: 220 },
      { id: 'r7', kind: 'led', n1: nodeIdx(6, 3), n2: nodeIdx(6, 4), value: 2.0 },
      { id: 'r8', kind: 'wire', n1: nodeIdx(6, 4), n2: nodeIdx(4, 4), value: 0 },
      { id: 'r9', kind: 'wire', n1: nodeIdx(4, 4), n2: nodeIdx(1, 4), value: 0 },
    ],
  },
  {
    id: 'rlc_osc',
    nameVi: 'Mạch dao động RLC Nối tiếp',
    nameEn: 'RLC Series Resonance Tank',
    descVi: 'Thay đổi tần số nguồn AC để thấy biên độ áp CH2 (trên tụ C) vọt đỉnh tại cộng hưởng!',
    descEn: 'Sweep AC frequency to watch CH2 capacitor voltage peak at RLC resonance.',
    gndNode: nodeIdx(1, 4),
    probe1: nodeIdx(1, 1),
    probe2: nodeIdx(7, 1),
    components: [
      { id: 'l1', kind: 'ac_source', n1: nodeIdx(1, 1), n2: nodeIdx(1, 4), value: 6, freq: 25, waveform: 'sine' },
      { id: 'l2', kind: 'resistor', n1: nodeIdx(1, 1), n2: nodeIdx(4, 1), value: 35 },
      { id: 'l3', kind: 'inductor', n1: nodeIdx(4, 1), n2: nodeIdx(7, 1), value: 220 },
      { id: 'l4', kind: 'capacitor', n1: nodeIdx(7, 1), n2: nodeIdx(7, 4), value: 180 },
      { id: 'l5', kind: 'wire', n1: nodeIdx(7, 4), n2: nodeIdx(1, 4), value: 0 },
    ],
  },
  {
    id: 'led_protect',
    nameVi: 'Mạch LED & Công tắc (Thử quá dòng)',
    nameEn: 'LED + Switch & Overcurrent Lab',
    descVi: 'Đóng công tắc cho LED sáng; thử giảm R xuống 10 Ω hoặc tăng pin lên 18V để xem LED cháy vì quá dòng!',
    descEn: 'Toggle the switch to light the LED; drop R or crank DC volts to trigger thermal overcurrent burnout.',
    gndNode: nodeIdx(2, 4),
    probe1: nodeIdx(2, 1),
    probe2: nodeIdx(6, 2),
    components: [
      { id: 'p1', kind: 'dc_source', n1: nodeIdx(2, 1), n2: nodeIdx(2, 4), value: 5 },
      { id: 'p2', kind: 'switch', n1: nodeIdx(2, 1), n2: nodeIdx(4, 1), value: 0, closed: true },
      { id: 'p3', kind: 'resistor', n1: nodeIdx(4, 1), n2: nodeIdx(6, 1), value: 220 },
      { id: 'p4', kind: 'wire', n1: nodeIdx(6, 1), n2: nodeIdx(6, 2), value: 0 },
      { id: 'p5', kind: 'led', n1: nodeIdx(6, 2), n2: nodeIdx(6, 4), value: 2.0 },
      { id: 'p6', kind: 'wire', n1: nodeIdx(6, 4), n2: nodeIdx(2, 4), value: 0 },
    ],
  },
];

// Compact Gaussian elimination solver for MNA
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivot = r;
      }
    }
    if (maxVal < 1e-12) continue;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-14) continue;
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }
  return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

function evalSourceVoltage(c: CircuitComponent, t: number): number {
  if (c.kind === 'dc_source') return c.value;
  const f = Math.max(0.5, c.freq || 10);
  const phase = (t * f) % 1;
  const wf = c.waveform || 'sine';
  if (wf === 'sine') return c.value * Math.sin(2 * Math.PI * f * t);
  if (wf === 'square') return phase < 0.5 ? c.value : -c.value;
  // triangle
  if (phase < 0.25) return c.value * (phase * 4);
  if (phase < 0.75) return c.value * (2 - phase * 4);
  return c.value * (phase * 4 - 4);
}

export const CircuitOscilloscopeSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [components, setComponents] = useState<CircuitComponent[]>(() =>
    PRESETS[0].components.map((c) => ({ ...c }))
  );
  const [gndNode, setGndNode] = useState<number>(PRESETS[0].gndNode);
  const [probe1, setProbe1] = useState<number>(PRESETS[0].probe1);
  const [probe2, setProbe2] = useState<number>(PRESETS[0].probe2);
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);

  const [tool, setTool] = useState<ToolMode>('select');
  const [pendingStartNode, setPendingStartNode] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [timeDivMs, setTimeDivMs] = useState<number>(20);
  const [voltsDiv, setVoltsDiv] = useState<number>(5);

  const [telemetry, setTelemetry] = useState<{
    v1: number;
    v2: number;
    v1pp: number;
    v2pp: number;
    maxCurrentMa: number;
    burnedIds: string[];
    selectedCurrentMa: number | null;
    selectedVoltage: number | null;
  }>({
    v1: 0,
    v2: 0,
    v1pp: 0,
    v2pp: 0,
    maxCurrentMa: 0,
    burnedIds: [],
    selectedCurrentMa: null,
    selectedVoltage: null,
  });

  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Simulation mutable state
  const simStateRef = useRef<{
    t: number;
    nodeVoltages: Float64Array;
    capPrevV: Record<string, number>;
    indPrevI: Record<string, number>;
    branchCurrents: Record<string, number>;
    particlePhase: Record<string, number>;
    ch1Buf: number[];
    ch2Buf: number[];
    burnedMap: Record<string, boolean>;
  }>({
    t: 0,
    nodeVoltages: new Float64Array(TOTAL_NODES),
    capPrevV: {},
    indPrevI: {},
    branchCurrents: {},
    particlePhase: {},
    ch1Buf: new Array(240).fill(0),
    ch2Buf: new Array(240).fill(0),
    burnedMap: {},
  });

  const resetSimBuffers = useCallback(() => {
    simStateRef.current = {
      t: 0,
      nodeVoltages: new Float64Array(TOTAL_NODES),
      capPrevV: {},
      indPrevI: {},
      branchCurrents: {},
      particlePhase: {},
      ch1Buf: new Array(240).fill(0),
      ch2Buf: new Array(240).fill(0),
      burnedMap: {},
    };
  }, []);

  const loadPreset = useCallback(
    (preset: PresetDef) => {
      resetSimBuffers();
      setActivePresetId(preset.id);
      setComponents(preset.components.map((c) => ({ ...c, burned: false })));
      setGndNode(preset.gndNode);
      setProbe1(preset.probe1);
      setProbe2(preset.probe2);
      setSelectedId(null);
      setPendingStartNode(null);
    },
    [resetSimBuffers]
  );

  const selectedComp = useMemo(
    () => components.find((c) => c.id === selectedId) || null,
    [components, selectedId]
  );

  const updateSelectedComp = (patch: Partial<CircuitComponent>) => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, ...patch, burned: false } : c))
    );
    if (simStateRef.current.burnedMap[selectedId]) {
      delete simStateRef.current.burnedMap[selectedId];
    }
  };

  const stepPhysics = useCallback(
    (dtStep: number) => {
      const sim = simStateRef.current;
      sim.t += dtStep;

      // Identify active non-ground nodes connected to at least one component
      const connected = new Set<number>();
      for (const c of components) {
        connected.add(c.n1);
        connected.add(c.n2);
      }
      connected.add(gndNode);

      const nodeMap = new Map<number, number>();
      let idxCounter = 0;
      connected.forEach((n) => {
        if (n !== gndNode) {
          nodeMap.set(n, idxCounter++);
        }
      });

      const voltageSources = components.filter(
        (c) => c.kind === 'dc_source' || c.kind === 'ac_source'
      );
      const nNodes = idxCounter;
      const nVSrc = voltageSources.length;
      const size = nNodes + nVSrc;

      if (size === 0) {
        sim.nodeVoltages.fill(0);
        sim.ch1Buf.push(0);
        if (sim.ch1Buf.length > 240) sim.ch1Buf.shift();
        sim.ch2Buf.push(0);
        if (sim.ch2Buf.length > 240) sim.ch2Buf.shift();
        return;
      }

      // Run 2 Newton iterations for piecewise-linear diodes/LEDs
      let sol: number[] | null = null;
      for (let iter = 0; iter < 2; iter++) {
        const A: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));
        const b: number[] = new Array(size).fill(0);

        // Weak leakage conductance to ground for floating nodes
        for (let i = 0; i < nNodes; i++) {
          A[i][i] += 1e-7;
        }

        const stampConductance = (n1: number, n2: number, G: number) => {
          const i1 = nodeMap.get(n1);
          const i2 = nodeMap.get(n2);
          if (i1 !== undefined) A[i1][i1] += G;
          if (i2 !== undefined) A[i2][i2] += G;
          if (i1 !== undefined && i2 !== undefined) {
            A[i1][i2] -= G;
            A[i2][i1] -= G;
          }
        };

        const stampCurrentSource = (n1: number, n2: number, I: number) => {
          // Current flows from n1 -> n2
          const i1 = nodeMap.get(n1);
          const i2 = nodeMap.get(n2);
          if (i1 !== undefined) b[i1] -= I;
          if (i2 !== undefined) b[i2] += I;
        };

        for (const c of components) {
          if (sim.burnedMap[c.id]) {
            stampConductance(c.n1, c.n2, 1e-8);
            continue;
          }
          if (c.kind === 'wire') {
            stampConductance(c.n1, c.n2, 1 / 0.08);
          } else if (c.kind === 'switch') {
            stampConductance(c.n1, c.n2, c.closed ? 1 / 0.08 : 1e-8);
          } else if (c.kind === 'resistor') {
            const R = Math.max(0.5, c.value);
            stampConductance(c.n1, c.n2, 1 / R);
          } else if (c.kind === 'capacitor') {
            const C = Math.max(1e-7, c.value * 1e-6);
            const Gc = C / dtStep;
            const vPrev = sim.capPrevV[c.id] ?? 0;
            stampConductance(c.n1, c.n2, Gc + 1e-7);
            // Companion current source from n2 -> n1
            stampCurrentSource(c.n2, c.n1, Gc * vPrev);
          } else if (c.kind === 'inductor') {
            const L = Math.max(1e-4, c.value * 1e-3);
            const Gl = dtStep / L;
            const iPrev = sim.indPrevI[c.id] ?? 0;
            stampConductance(c.n1, c.n2, Gl + 1e-4);
            stampCurrentSource(c.n1, c.n2, iPrev);
          } else if (c.kind === 'diode' || c.kind === 'led') {
            const vf = c.kind === 'led' ? 1.9 : 0.7;
            const v1 = sim.nodeVoltages[c.n1] || 0;
            const v2 = sim.nodeVoltages[c.n2] || 0;
            const vd = v1 - v2;
            if (vd > vf) {
              const Ron = c.kind === 'led' ? 18 : 8;
              const Gon = 1 / Ron;
              stampConductance(c.n1, c.n2, Gon);
              stampCurrentSource(c.n2, c.n1, Gon * vf);
            } else {
              stampConductance(c.n1, c.n2, 1e-7);
            }
          }
        }

        voltageSources.forEach((vs, k) => {
          const row = nNodes + k;
          const i1 = nodeMap.get(vs.n1);
          const i2 = nodeMap.get(vs.n2);
          if (i1 !== undefined) {
            A[i1][row] += 1;
            A[row][i1] += 1;
          }
          if (i2 !== undefined) {
            A[i2][row] -= 1;
            A[row][i2] -= 1;
          }
          // Internal tiny series resistance for stability
          A[row][row] -= 0.05;
          b[row] = evalSourceVoltage(vs, sim.t);
        });

        sol = solveLinearSystem(A, b);
        if (sol) {
          sim.nodeVoltages.fill(0);
          nodeMap.forEach((rowIdx, origNode) => {
            sim.nodeVoltages[origNode] = sol![rowIdx];
          });
        }
      }

      if (!sol) return;

      // Update dynamic memory (capacitor voltages, inductor currents, branch currents)
      voltageSources.forEach((vs, k) => {
        sim.branchCurrents[vs.id] = -sol![nNodes + k];
      });

      for (const c of components) {
        const v1 = sim.nodeVoltages[c.n1] || 0;
        const v2 = sim.nodeVoltages[c.n2] || 0;
        const dv = v1 - v2;

        if (sim.burnedMap[c.id]) {
          sim.branchCurrents[c.id] = 0;
          continue;
        }

        let cur = 0;
        if (c.kind === 'wire') {
          cur = dv / 0.08;
        } else if (c.kind === 'switch') {
          cur = c.closed ? dv / 0.08 : 0;
        } else if (c.kind === 'resistor') {
          cur = dv / Math.max(0.5, c.value);
        } else if (c.kind === 'capacitor') {
          const C = Math.max(1e-7, c.value * 1e-6);
          const Gc = C / dtStep;
          const vPrev = sim.capPrevV[c.id] ?? 0;
          cur = Gc * (dv - vPrev);
          sim.capPrevV[c.id] = dv;
        } else if (c.kind === 'inductor') {
          const L = Math.max(1e-4, c.value * 1e-3);
          const Gl = dtStep / L;
          const iPrev = sim.indPrevI[c.id] ?? 0;
          cur = iPrev + Gl * dv;
          sim.indPrevI[c.id] = cur;
        } else if (c.kind === 'diode' || c.kind === 'led') {
          const vf = c.kind === 'led' ? 1.9 : 0.7;
          const Ron = c.kind === 'led' ? 18 : 8;
          cur = dv > vf ? (dv - vf) / Ron : dv * 1e-7;
          if (c.kind === 'led' && Math.abs(cur) > 0.095) {
            sim.burnedMap[c.id] = true;
          }
        } else {
          cur = sim.branchCurrents[c.id] ?? 0;
        }

        sim.branchCurrents[c.id] = cur;
        sim.particlePhase[c.id] = ((sim.particlePhase[c.id] || 0) + cur * dtStep * 14) % 1;
      }

      const vP1 = sim.nodeVoltages[probe1] || 0;
      const vP2 = sim.nodeVoltages[probe2] || 0;
      sim.ch1Buf.push(vP1);
      if (sim.ch1Buf.length > 240) sim.ch1Buf.shift();
      sim.ch2Buf.push(vP2);
      if (sim.ch2Buf.length > 240) sim.ch2Buf.shift();
    },
    [components, gndNode, probe1, probe2]
  );

  // Main animation loop
  useEffect(() => {
    let rafId = 0;
    let frameCount = 0;
    const render = () => {
      if (isRunning) {
        const subSteps = 4;
        const stepDt = (timeDivMs / 1000) * 0.05;
        for (let s = 0; s < subSteps; s++) {
          stepPhysics(stepDt / subSteps);
        }
      }

      frameCount++;
      const sim = simStateRef.current;

      // Draw circuit board
      const canvas = boardCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
          // Background & blueprint grid
          ctx.fillStyle = '#070d19';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          ctx.strokeStyle = 'rgba(56,189,248,0.08)';
          ctx.lineWidth = 1;
          for (let c = 0; c < COLS; c++) {
            const x = GRID_PAD_X + c * CELL_W;
            ctx.beginPath();
            ctx.moveTo(x, 16);
            ctx.lineTo(x, CANVAS_H - 16);
            ctx.stroke();
          }
          for (let r = 0; r < ROWS; r++) {
            const y = GRID_PAD_Y + r * CELL_H;
            ctx.beginPath();
            ctx.moveTo(16, y);
            ctx.lineTo(CANVAS_W - 16, y);
            ctx.stroke();
          }

          // Draw components
          for (const c of components) {
            const p1 = nodeXY(c.n1);
            const p2 = nodeXY(c.n2);
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const angle = Math.atan2(dy, dx);
            const cur = sim.branchCurrents[c.id] || 0;
            const isSel = c.id === selectedId;
            const isBurned = !!sim.burnedMap[c.id];

            ctx.save();
            // Highlight selection
            if (isSel) {
              ctx.strokeStyle = 'rgba(56,189,248,0.45)';
              ctx.lineWidth = 12;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }

            // Base conductor leads
            ctx.strokeStyle = isBurned ? '#ef4444' : Math.abs(cur) > 0.002 ? '#38bdf8' : '#64748b';
            ctx.lineWidth = c.kind === 'wire' ? 3.2 : 2.4;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();

            // Moving charge carrier dots proportional to real current
            if (Math.abs(cur) > 0.0008 && !isBurned && !(c.kind === 'switch' && !c.closed)) {
              const phase = sim.particlePhase[c.id] || 0;
              const dots = Math.max(2, Math.floor(len / 34));
              ctx.fillStyle = '#fde047';
              for (let d = 0; d < dots; d++) {
                const u = (((d / dots) + phase) % 1 + 1) % 1;
                const px = p1.x + dx * u;
                const py = p1.y + dy * u;
                ctx.beginPath();
                ctx.arc(px, py, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Component body symbol
            ctx.translate(mx, my);
            ctx.rotate(angle);

            if (c.kind === 'resistor') {
              ctx.fillStyle = '#1e293b';
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 2;
              ctx.fillRect(-18, -8, 36, 16);
              ctx.strokeRect(-18, -8, 36, 16);
              // Zigzag
              ctx.strokeStyle = '#fcd34d';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(-14, 0);
              ctx.lineTo(-9, -5);
              ctx.lineTo(-3, 5);
              ctx.lineTo(3, -5);
              ctx.lineTo(9, 5);
              ctx.lineTo(14, 0);
              ctx.stroke();
            } else if (c.kind === 'capacitor') {
              ctx.fillStyle = '#070d19';
              ctx.fillRect(-8, -14, 16, 28);
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(-5, -13);
              ctx.lineTo(-5, 13);
              ctx.moveTo(5, -13);
              ctx.lineTo(5, 13);
              ctx.stroke();
            } else if (c.kind === 'inductor') {
              ctx.fillStyle = '#070d19';
              ctx.fillRect(-18, -10, 36, 20);
              ctx.strokeStyle = '#a78bfa';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              for (let k = -12; k <= 6; k += 6) {
                ctx.arc(k + 3, 0, 4.5, Math.PI, 0, false);
              }
              ctx.stroke();
            } else if (c.kind === 'dc_source' || c.kind === 'ac_source') {
              ctx.fillStyle = '#0f172a';
              ctx.strokeStyle = c.kind === 'ac_source' ? '#22d3ee' : '#10b981';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(0, 0, 15, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.rotate(-angle);
              ctx.fillStyle = '#f8fafc';
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(c.kind === 'ac_source' ? '~AC' : '+DC', 0, 0);
              ctx.rotate(angle);
            } else if (c.kind === 'diode' || c.kind === 'led') {
              ctx.fillStyle = '#070d19';
              ctx.fillRect(-12, -11, 24, 22);
              const lit = c.kind === 'led' && cur > 0.002 && !isBurned;
              if (lit) {
                const alpha = Math.min(0.95, 0.25 + cur * 18);
                ctx.fillStyle = `rgba(244, 63, 94, ${alpha * 0.45})`;
                ctx.beginPath();
                ctx.arc(0, 0, 22, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = isBurned ? '#450a0a' : lit ? '#fb7185' : c.kind === 'led' ? '#be123c' : '#38bdf8';
              ctx.strokeStyle = isBurned ? '#ef4444' : '#e2e8f0';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(-8, -9);
              ctx.lineTo(8, 0);
              ctx.lineTo(-8, 9);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(9, -9);
              ctx.lineTo(9, 9);
              ctx.stroke();
            } else if (c.kind === 'switch') {
              ctx.fillStyle = '#070d19';
              ctx.fillRect(-14, -10, 28, 20);
              ctx.strokeStyle = c.closed ? '#34d399' : '#f43f5e';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(-12, 0);
              ctx.lineTo(12, c.closed ? 0 : -11);
              ctx.stroke();
              ctx.fillStyle = '#e2e8f0';
              ctx.beginPath();
              ctx.arc(-12, 0, 3, 0, Math.PI * 2);
              ctx.arc(12, 0, 3, 0, Math.PI * 2);
              ctx.fill();
            }

            // Label (upright)
            ctx.rotate(-angle);
            let labelText = '';
            if (c.kind === 'resistor') labelText = `${c.value}Ω`;
            else if (c.kind === 'capacitor') labelText = `${c.value}µF`;
            else if (c.kind === 'inductor') labelText = `${c.value}mH`;
            else if (c.kind === 'dc_source') labelText = `${c.value}V`;
            else if (c.kind === 'ac_source') labelText = `${c.value}V·${c.freq || 10}Hz`;
            else if (c.kind === 'led') labelText = isBurned ? 'BURNED!' : `${(cur * 1000).toFixed(1)}mA`;
            else if (c.kind === 'switch') labelText = c.closed ? 'ON' : 'OFF';

            if (labelText) {
              ctx.fillStyle = isBurned ? '#fca5a5' : '#cbd5e1';
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.fillText(labelText, 0, -18);
            }
            ctx.restore();
          }

          // Draw terminal grid nodes + GND + Probes
          for (let i = 0; i < TOTAL_NODES; i++) {
            const p = nodeXY(i);
            const isGnd = i === gndNode;
            const isP1 = i === probe1;
            const isP2 = i === probe2;
            const isPending = i === pendingStartNode;

            ctx.beginPath();
            ctx.arc(p.x, p.y, isPending ? 7 : 4.2, 0, Math.PI * 2);
            ctx.fillStyle = isPending
              ? '#fbbf24'
              : isP1
              ? '#22d3ee'
              : isP2
              ? '#f59e0b'
              : isGnd
              ? '#10b981'
              : '#334155';
            ctx.fill();
            ctx.strokeStyle = isPending || isP1 || isP2 || isGnd ? '#ffffff' : '#64748b';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            if (isGnd) {
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y + 4);
              ctx.lineTo(p.x, p.y + 12);
              ctx.moveTo(p.x - 9, p.y + 12);
              ctx.lineTo(p.x + 9, p.y + 12);
              ctx.moveTo(p.x - 5, p.y + 16);
              ctx.lineTo(p.x + 5, p.y + 16);
              ctx.stroke();
            }
            if (isP1) {
              ctx.fillStyle = '#22d3ee';
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('CH1', p.x, p.y - 10);
            }
            if (isP2) {
              ctx.fillStyle = '#f59e0b';
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('CH2', p.x + (isP1 ? 26 : 0), p.y - 10);
            }
          }
        }
      }

      // Draw Oscilloscope
      const scope = scopeCanvasRef.current;
      if (scope) {
        const sctx = scope.getContext('2d');
        if (sctx) {
          const sw = scope.width;
          const sh = scope.height;
          sctx.fillStyle = '#030812';
          sctx.fillRect(0, 0, sw, sh);

          // Graticule grid
          sctx.strokeStyle = 'rgba(148,163,184,0.14)';
          sctx.lineWidth = 1;
          for (let gx = 0; gx <= 10; gx++) {
            const x = (gx / 10) * sw;
            sctx.beginPath();
            sctx.moveTo(x, 0);
            sctx.lineTo(x, sh);
            sctx.stroke();
          }
          for (let gy = 0; gy <= 6; gy++) {
            const y = (gy / 6) * sh;
            sctx.beginPath();
            sctx.moveTo(0, y);
            sctx.lineTo(sw, y);
            sctx.stroke();
          }
          // 0V center axis
          sctx.strokeStyle = 'rgba(148,163,184,0.35)';
          sctx.beginPath();
          sctx.moveTo(0, sh / 2);
          sctx.lineTo(sw, sh / 2);
          sctx.stroke();

          const scaleY = sh / 6 / voltsDiv;
          const drawTrace = (buf: number[], color: string) => {
            sctx.strokeStyle = color;
            sctx.lineWidth = 2.2;
            sctx.beginPath();
            for (let i = 0; i < buf.length; i++) {
              const x = (i / (buf.length - 1)) * sw;
              const y = Math.max(4, Math.min(sh - 4, sh / 2 - buf[i] * scaleY));
              if (i === 0) sctx.moveTo(x, y);
              else sctx.lineTo(x, y);
            }
            sctx.stroke();
          };
          drawTrace(sim.ch1Buf, '#22d3ee');
          drawTrace(sim.ch2Buf, '#f59e0b');
        }
      }

      if (frameCount % 6 === 0) {
        const min1 = Math.min(...sim.ch1Buf);
        const max1 = Math.max(...sim.ch1Buf);
        const min2 = Math.min(...sim.ch2Buf);
        const max2 = Math.max(...sim.ch2Buf);
        let maxMa = 0;
        Object.values(sim.branchCurrents).forEach((cur) => {
          maxMa = Math.max(maxMa, Math.abs(cur) * 1000);
        });
        const sel = components.find((c) => c.id === selectedId);
        const selCur = sel ? (sim.branchCurrents[sel.id] || 0) * 1000 : null;
        const selVolt = sel
          ? (sim.nodeVoltages[sel.n1] || 0) - (sim.nodeVoltages[sel.n2] || 0)
          : null;

        setTelemetry({
          v1: sim.nodeVoltages[probe1] || 0,
          v2: sim.nodeVoltages[probe2] || 0,
          v1pp: max1 - min1,
          v2pp: max2 - min2,
          maxCurrentMa: maxMa,
          burnedIds: Object.keys(sim.burnedMap),
          selectedCurrentMa: selCur,
          selectedVoltage: selVolt,
        });
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [components, gndNode, isRunning, pendingStartNode, probe1, probe2, selectedId, stepPhysics, timeDivMs, voltsDiv]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = boardCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    // 1. Check nearest grid node first
    let nearestNode = -1;
    let nearestDist = 20;
    for (let i = 0; i < TOTAL_NODES; i++) {
      const p = nodeXY(i);
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestNode = i;
      }
    }

    if (tool === 'probe1' && nearestNode >= 0) {
      setProbe1(nearestNode);
      return;
    }
    if (tool === 'probe2' && nearestNode >= 0) {
      setProbe2(nearestNode);
      return;
    }
    if (tool === 'gnd' && nearestNode >= 0) {
      setGndNode(nearestNode);
      return;
    }

    // Check component hit (for select / erase / toggle switch)
    let hitComp: CircuitComponent | null = null;
    let hitCompDist = 18;
    for (const c of components) {
      const p1 = nodeXY(c.n1);
      const p2 = nodeXY(c.n2);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0.15, Math.min(0.85, ((x - p1.x) * dx + (y - p1.y) * dy) / l2));
      const projX = p1.x + t * dx;
      const projY = p1.y + t * dy;
      const d = Math.hypot(x - projX, y - projY);
      if (d < hitCompDist) {
        hitCompDist = d;
        hitComp = c;
      }
    }

    if (tool === 'erase') {
      if (hitComp) {
        setComponents((prev) => prev.filter((c) => c.id !== hitComp!.id));
        if (selectedId === hitComp.id) setSelectedId(null);
      }
      return;
    }

    if (tool === 'select') {
      if (hitComp) {
        setSelectedId(hitComp.id);
        if (hitComp.kind === 'switch') {
          setComponents((prev) =>
            prev.map((c) => (c.id === hitComp!.id ? { ...c, closed: !c.closed } : c))
          );
        }
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (tool === 'probe1' || tool === 'probe2' || tool === 'gnd') return;

    // Placement tool active
    if (nearestNode >= 0) {
      if (pendingStartNode === null) {
        setPendingStartNode(nearestNode);
      } else if (pendingStartNode !== nearestNode) {
        const defaults: Record<CircuitCompKind, number> = {
          wire: 0,
          resistor: 220,
          capacitor: 100,
          inductor: 150,
          dc_source: 9,
          ac_source: 9,
          diode: 0.7,
          led: 2.0,
          switch: 0,
        };
        const newComp: CircuitComponent = {
          id: `comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: tool,
          n1: pendingStartNode,
          n2: nearestNode,
          value: defaults[tool],
          ...(tool === 'ac_source' ? { freq: 12, waveform: 'sine' as AcWaveform } : {}),
          ...(tool === 'switch' ? { closed: true } : {}),
        };
        setComponents((prev) => [...prev, newComp]);
        setSelectedId(newComp.id);
        setPendingStartNode(null);
      } else {
        setPendingStartNode(null);
      }
    }
  };

  const TOOLS: { id: ToolMode; labelVi: string; labelEn: string }[] = [
    { id: 'select', labelVi: 'Chọn / Công tắc', labelEn: 'Select / Toggle' },
    { id: 'wire', labelVi: 'Dây nối', labelEn: 'Wire' },
    { id: 'resistor', labelVi: 'Điện trở R', labelEn: 'Resistor' },
    { id: 'capacitor', labelVi: 'Tụ điện C', labelEn: 'Capacitor' },
    { id: 'inductor', labelVi: 'Cuộn cảm L', labelEn: 'Inductor' },
    { id: 'dc_source', labelVi: 'Nguồn DC', labelEn: 'DC Source' },
    { id: 'ac_source', labelVi: 'Nguồn AC', labelEn: 'AC Generator' },
    { id: 'diode', labelVi: 'Diode', labelEn: 'Diode' },
    { id: 'led', labelVi: 'Đèn LED', labelEn: 'LED' },
    { id: 'switch', labelVi: 'Công tắc', labelEn: 'Switch' },
    { id: 'probe1', labelVi: 'Que đo CH1', labelEn: 'CH1 Probe' },
    { id: 'probe2', labelVi: 'Que đo CH2', labelEn: 'CH2 Probe' },
    { id: 'gnd', labelVi: 'Đặt GND', labelEn: 'Set GND' },
    { id: 'erase', labelVi: 'Xóa', labelEn: 'Erase' },
  ];

  const activePreset = PRESETS.find((p) => p.id === activePresetId) || PRESETS[0];

  return (
    <div className="space-y-4">
      {/* Header & Preset Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-sky-500" />
              <span>
                {isEn
                  ? 'Freeform Circuit & Dual-Channel Oscilloscope Sandbox'
                  : 'Xưởng Mạch Điện & Dao Động Ký 2 Kênh Tự Do'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? activePreset.descEn : activePreset.descVi}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? (isEn ? 'Pause' : 'Tạm dừng') : isEn ? 'Run' : 'Chạy'}</span>
            </button>
            <button
              type="button"
              onClick={() => loadPreset(activePreset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Reset Circuit' : 'Nạp lại mạch'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetSimBuffers();
                setComponents([]);
                setSelectedId(null);
                setPendingStartNode(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Clear Board' : 'Dọn bảng trắng'}</span>
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPreset(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                activePresetId === p.id
                  ? 'bg-slate-900 dark:bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
              }`}
            >
              {isEn ? p.nameEn : p.nameVi}
            </button>
          ))}
        </div>

        {/* Component Palette */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTool(t.id);
                setPendingStartNode(null);
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                tool === t.id
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400/70'
              }`}
            >
              {t.id !== 'select' && t.id !== 'erase' && t.id !== 'probe1' && t.id !== 'probe2' && t.id !== 'gnd' && (
                <Plus className="w-3 h-3 inline mr-1" />
              )}
              {isEn ? t.labelEn : t.labelVi}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Interactive Breadboard Canvas */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
            <span>
              {pendingStartNode !== null
                ? isEn
                  ? 'Click second terminal node to connect component...'
                  : 'Chạm chốt thứ 2 để nối linh kiện...'
                : tool === 'select'
                ? isEn
                  ? 'Click component to inspect/edit · Click Switch to toggle'
                  : 'Chạm linh kiện để chỉnh thông số · Chạm Công tắc để đóng/ngắt'
                : isEn
                ? 'Click two grid terminals to place component'
                : 'Chạm 2 điểm chốt trên lưới để gắn linh kiện'}
            </span>
            <span className="tabular-nums text-sky-300">
              Imax = {telemetry.maxCurrentMa.toFixed(1)} mA
            </span>
          </div>

          <canvas
            ref={boardCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onClick={handleCanvasClick}
            className="w-full h-auto rounded-lg border border-slate-800 cursor-crosshair block"
          />

          {telemetry.burnedIds.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-rose-500/50 bg-rose-950/60 text-xs text-rose-200">
              <span className="flex items-center gap-2 font-semibold">
                <Flame className="w-4 h-4 text-rose-400 shrink-0" />
                {isEn
                  ? 'Overcurrent Alert: LED exceeded 95 mA thermal limit and burned out! Increase series resistance R or lower V.'
                  : 'Cảnh báo Quá Dòng: Đèn LED vượt ngưỡng 95 mA bị cháy! Hãy tăng R bảo vệ hoặc giảm nguồn rồi thay/nạp lại.'}
              </span>
            </div>
          )}
        </div>

        {/* Right: Oscilloscope + Selected Inspector */}
        <div className="lg:col-span-4 space-y-4">
          {/* Dual-Channel Oscilloscope */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-cyan-500" />
                {isEn ? '2-Channel Oscilloscope' : 'Dao Động Ký 2 Kênh'}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {voltsDiv}V/div · {timeDivMs}ms/div
              </span>
            </div>

            <canvas
              ref={scopeCanvasRef}
              width={400}
              height={190}
              className="w-full h-auto rounded-lg border border-slate-800 block"
            />

            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/30 px-2.5 py-1.5">
                <div className="text-[10px] text-cyan-400 font-bold">CH1 (Node)</div>
                <div className="text-slate-900 dark:text-white font-bold">
                  {telemetry.v1.toFixed(2)} V
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Vpp: {telemetry.v1pp.toFixed(2)} V
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 px-2.5 py-1.5">
                <div className="text-[10px] text-amber-400 font-bold">CH2 (Node)</div>
                <div className="text-slate-900 dark:text-white font-bold">
                  {telemetry.v2.toFixed(2)} V
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Vpp: {telemetry.v2pp.toFixed(2)} V
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              <label className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
                <span>{isEn ? 'Scale (V/div)' : 'Biên độ (V/div)'}</span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={voltsDiv}
                  onChange={(e) => setVoltsDiv(Number(e.target.value))}
                  className="w-36 accent-cyan-500"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
                <span>{isEn ? 'Timebase (ms/div)' : 'Tốc độ quét (ms)'}</span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={timeDivMs}
                  onChange={(e) => setTimeDivMs(Number(e.target.value))}
                  className="w-36 accent-amber-500"
                />
              </label>
            </div>
          </div>

          {/* Component Value Inspector */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              {isEn ? 'Component Inspector' : 'Thông Số Linh Kiện Đang Chọn'}
            </div>

            {!selectedComp ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Select any resistor, capacitor, inductor, or source on the board to tune its physical value in real time.'
                  : 'Chọn công cụ "Chọn / Công tắc" rồi bấm vào điện trở, tụ điện, cuộn cảm hoặc nguồn trên mạch để chỉnh thông số trực tiếp.'}
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between font-mono text-slate-700 dark:text-slate-200">
                  <span className="font-bold uppercase text-sky-500">{selectedComp.kind}</span>
                  <span className="tabular-nums">
                    ΔU = {(telemetry.selectedVoltage ?? 0).toFixed(2)}V · I ={' '}
                    {(telemetry.selectedCurrentMa ?? 0).toFixed(1)}mA
                  </span>
                </div>

                {selectedComp.kind === 'resistor' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>R (Ω)</span>
                      <span className="font-bold text-amber-500">{selectedComp.value} Ω</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={2000}
                      step={10}
                      value={selectedComp.value}
                      onChange={(e) => updateSelectedComp({ value: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </label>
                )}

                {selectedComp.kind === 'capacitor' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>C (µF)</span>
                      <span className="font-bold text-cyan-500">{selectedComp.value} µF</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={1000}
                      step={10}
                      value={selectedComp.value}
                      onChange={(e) => updateSelectedComp({ value: Number(e.target.value) })}
                      className="w-full accent-cyan-500"
                    />
                  </label>
                )}

                {selectedComp.kind === 'inductor' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>L (mH)</span>
                      <span className="font-bold text-violet-400">{selectedComp.value} mH</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={800}
                      step={10}
                      value={selectedComp.value}
                      onChange={(e) => updateSelectedComp({ value: Number(e.target.value) })}
                      className="w-full accent-violet-500"
                    />
                  </label>
                )}

                {(selectedComp.kind === 'dc_source' || selectedComp.kind === 'ac_source') && (
                  <label className="block space-y-1">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>{selectedComp.kind === 'ac_source' ? 'Peak V (V)' : 'Voltage (V)'}</span>
                      <span className="font-bold text-emerald-500">{selectedComp.value} V</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={24}
                      step={0.5}
                      value={selectedComp.value}
                      onChange={(e) => updateSelectedComp({ value: Number(e.target.value) })}
                      className="w-full accent-emerald-500"
                    />
                  </label>
                )}

                {selectedComp.kind === 'ac_source' && (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between font-mono tabular-nums">
                        <span>{isEn ? 'Frequency' : 'Tần số f'}</span>
                        <span className="font-bold text-sky-400">{selectedComp.freq || 10} Hz</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={80}
                        step={1}
                        value={selectedComp.freq || 10}
                        onChange={(e) => updateSelectedComp({ freq: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </label>
                    <div className="flex gap-1.5">
                      {(['sine', 'square', 'triangle'] as AcWaveform[]).map((wf) => (
                        <button
                          key={wf}
                          type="button"
                          onClick={() => updateSelectedComp({ waveform: wf })}
                          className={`flex-1 py-1 rounded border text-[11px] font-bold capitalize cursor-pointer ${
                            (selectedComp.waveform || 'sine') === wf
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {wf}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {selectedComp.kind === 'switch' && (
                  <button
                    type="button"
                    onClick={() => updateSelectedComp({ closed: !selectedComp.closed })}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                  >
                    {selectedComp.closed ? (
                      <ToggleRight className="w-4 h-4" />
                    ) : (
                      <ToggleLeft className="w-4 h-4" />
                    )}
                    <span>{selectedComp.closed ? 'ĐANG ĐÓNG (ON)' : 'ĐANG NGẮT (OFF)'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setComponents((prev) => prev.filter((c) => c.id !== selectedComp.id));
                    setSelectedId(null);
                  }}
                  className="w-full py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 font-bold cursor-pointer"
                >
                  {isEn ? 'Remove Component' : 'Xóa linh kiện này'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
