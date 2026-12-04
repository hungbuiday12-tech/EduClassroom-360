import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Droplets,
  Eraser,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Wind,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

type TunnelMode = 'wind' | 'buoyancy';
type ObstacleShape = 'airfoil' | 'cylinder' | 'car' | 'plate' | 'freehand';
type VisualLayer = 'smoke' | 'pressure' | 'vorticity';

const NX = 112;
const NY = 56;
const SIZE = NX * NY;

interface BodyPreset {
  id: string;
  nameVi: string;
  nameEn: string;
  density: number; // g/cm3
  color: string;
}

const SOLID_MATERIALS: BodyPreset[] = [
  { id: 'wood', nameVi: 'Gỗ sồi', nameEn: 'Oak Wood', density: 0.65, color: '#d97706' },
  { id: 'ice', nameVi: 'Nước đá', nameEn: 'Ice', density: 0.92, color: '#bae6fd' },
  { id: 'pvc', nameVi: 'Nhựa PVC', nameEn: 'PVC Plastic', density: 1.38, color: '#38bdf8' },
  { id: 'aluminum', nameVi: 'Nhôm (Al)', nameEn: 'Aluminum', density: 2.7, color: '#cbd5e1' },
  { id: 'iron', nameVi: 'Sắt (Fe)', nameEn: 'Iron', density: 7.87, color: '#64748b' },
  { id: 'gold', nameVi: 'Vàng (Au)', nameEn: 'Gold', density: 19.3, color: '#facc15' },
];

const FLUIDS = [
  { id: 'oil', nameVi: 'Dầu hỏa', nameEn: 'Kerosene Oil', density: 0.8, color: 'rgba(250, 204, 21, 0.32)' },
  { id: 'water', nameVi: 'Nước tinh khiết', nameEn: 'Pure Water', density: 1.0, color: 'rgba(56, 189, 248, 0.35)' },
  { id: 'brine', nameVi: 'Nước muối bão hòa', nameEn: 'Brine', density: 1.2, color: 'rgba(45, 212, 191, 0.38)' },
  { id: 'mercury', nameVi: 'Thủy ngân (Hg)', nameEn: 'Mercury', density: 13.6, color: 'rgba(203, 213, 225, 0.62)' },
];

export const WindTunnelFluidSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [mode, setMode] = useState<TunnelMode>('wind');

  // Wind tunnel controls
  const [shape, setShape] = useState<ObstacleShape>('airfoil');
  const [layer, setLayer] = useState<VisualLayer>('smoke');
  const [windSpeed, setWindSpeed] = useState<number>(2.4);
  const [aoaDeg, setAoaDeg] = useState<number>(10);
  const [brushMode, setBrushMode] = useState<'draw' | 'erase'>('draw');
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [aeroStats, setAeroStats] = useState({
    lift: 0,
    drag: 0,
    ratio: 0,
    reynolds: 0,
  });

  // Buoyancy tank controls
  const [solidDensity, setSolidDensity] = useState<number>(0.65);
  const [solidVolumeCm3, setSolidVolumeCm3] = useState<number>(400);
  const [solidColor, setSolidColor] = useState<string>('#d97706');
  const [fluidId, setFluidId] = useState<string>('water');
  const [blockDepthY, setBlockDepthY] = useState<number>(0.2); // 0=top, 1=tank bottom
  const blockVelRef = useRef<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);

  // Fluid simulation grids
  const gridRef = useRef({
    u: new Float32Array(SIZE),
    v: new Float32Array(SIZE),
    uPrev: new Float32Array(SIZE),
    vPrev: new Float32Array(SIZE),
    p: new Float32Array(SIZE),
    div: new Float32Array(SIZE),
    smoke: new Float32Array(SIZE),
    smokePrev: new Float32Array(SIZE),
    solid: new Uint8Array(SIZE),
  });

  const buildObstacleMask = useCallback(
    (targetShape: ObstacleShape, angleDeg: number) => {
      const g = gridRef.current;
      g.solid.fill(0);
      if (targetShape === 'freehand') return;

      const cx = Math.floor(NX * 0.28);
      const cy = Math.floor(NY * 0.5);
      const rad = (angleDeg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);

      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const dx = x - cx;
          const dy = y - cy;
          // Rotate coordinates by Angle of Attack
          const rx = dx * cosA + dy * sinA;
          const ry = -dx * sinA + dy * cosA;

          let inside = false;
          if (targetShape === 'cylinder') {
            inside = dx * dx + dy * dy <= 7.5 * 7.5;
          } else if (targetShape === 'plate') {
            inside = Math.abs(rx) <= 2 && Math.abs(ry) <= 11;
          } else if (targetShape === 'airfoil') {
            // NACA 2412 approximation, chord = 26 cells
            const chord = 26;
            const xt = (rx + chord * 0.42) / chord;
            if (xt >= 0 && xt <= 1) {
              const yt =
                5 *
                0.15 *
                (0.2969 * Math.sqrt(xt) -
                  0.126 * xt -
                  0.3516 * xt * xt +
                  0.2843 * xt * xt * xt -
                  0.1015 * xt * xt * xt * xt);
              const camber = xt < 0.4 ? 0.04 * (2 * 0.4 * xt - xt * xt) / 0.16 : 0.04 * ((1 - 2 * 0.4) + 2 * 0.4 * xt - xt * xt) / 0.36;
              const halfT = yt * chord;
              const cyLocal = -camber * chord;
              inside = ry >= cyLocal - halfT && ry <= cyLocal + halfT;
            }
          } else if (targetShape === 'car') {
            // Aerodynamic car profile
            if (dx >= -14 && dx <= 15 && dy >= -2 && dy <= 5) inside = true;
            if (dx >= -9 && dx <= 7 && dy >= -7 && dy < -2 && Math.abs(dx + 1) <= 8 - (Math.abs(dy + 2) * 0.9)) {
              inside = true;
            }
          }
          if (inside) {
            g.solid[y * NX + x] = 1;
            g.u[y * NX + x] = 0;
            g.v[y * NX + x] = 0;
            g.smoke[y * NX + x] = 0;
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    buildObstacleMask(shape, aoaDeg);
  }, [shape, aoaDeg, buildObstacleMask]);

  const resetTunnel = useCallback(() => {
    const g = gridRef.current;
    g.u.fill(0);
    g.v.fill(0);
    g.p.fill(0);
    g.smoke.fill(0);
    buildObstacleMask(shape, aoaDeg);
  }, [aoaDeg, buildObstacleMask, shape]);

  // Wind Tunnel Solver + Canvas Render
  useEffect(() => {
    if (mode !== 'wind') return;
    let rafId = 0;
    let frame = 0;

    const idx = (x: number, y: number) => {
      const cx = Math.max(0, Math.min(NX - 1, x));
      const cy = Math.max(0, Math.min(NY - 1, y));
      return cy * NX + cx;
    };

    const stepFluid = () => {
      const g = gridRef.current;
      const dt = 0.22;

      // 1. Inflow boundary at x = 0..1 with smoke ribbons
      for (let y = 1; y < NY - 1; y++) {
        const i0 = idx(0, y);
        const i1 = idx(1, y);
        g.u[i0] = windSpeed;
        g.u[i1] = windSpeed;
        g.v[i0] = 0;
        const ribbon = (y % 6 === 0 || y % 6 === 1) && y > 4 && y < NY - 4 ? 1.0 : 0.08;
        g.smoke[i0] = ribbon;
        g.smoke[i1] = ribbon;
      }

      // Enforce solid cells
      for (let i = 0; i < SIZE; i++) {
        if (g.solid[i]) {
          g.u[i] = 0;
          g.v[i] = 0;
          g.smoke[i] = 0;
        }
      }

      // 2. Projection (make velocity field divergence-free)
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = y * NX + x;
          if (g.solid[i]) {
            g.div[i] = 0;
            g.p[i] = 0;
            continue;
          }
          g.div[i] = -0.5 * (g.u[i + 1] - g.u[i - 1] + g.v[i + NX] - g.v[i - NX]);
          g.p[i] = 0;
        }
      }

      for (let it = 0; it < 12; it++) {
        for (let y = 1; y < NY - 1; y++) {
          for (let x = 1; x < NX - 1; x++) {
            const i = y * NX + x;
            if (g.solid[i]) continue;
            const pL = g.solid[i - 1] ? g.p[i] : g.p[i - 1];
            const pR = g.solid[i + 1] ? g.p[i] : g.p[i + 1];
            const pD = g.solid[i - NX] ? g.p[i] : g.p[i - NX];
            const pU = g.solid[i + NX] ? g.p[i] : g.p[i + NX];
            g.p[i] = (g.div[i] + pL + pR + pD + pU) * 0.25;
          }
        }
      }

      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = y * NX + x;
          if (g.solid[i]) continue;
          const pL = g.solid[i - 1] ? g.p[i] : g.p[i - 1];
          const pR = g.solid[i + 1] ? g.p[i] : g.p[i + 1];
          const pD = g.solid[i - NX] ? g.p[i] : g.p[i - NX];
          const pU = g.solid[i + NX] ? g.p[i] : g.p[i + NX];
          g.u[i] -= 0.5 * (pR - pL);
          g.v[i] -= 0.5 * (pU - pD);
        }
      }

      // 3. Semi-Lagrangian Advection
      g.uPrev.set(g.u);
      g.vPrev.set(g.v);
      g.smokePrev.set(g.smoke);

      const sampleBilinear = (arr: Float32Array, fx: number, fy: number) => {
        const cx = Math.max(0.5, Math.min(NX - 1.5, fx));
        const cy = Math.max(0.5, Math.min(NY - 1.5, fy));
        const x0 = Math.floor(cx);
        const y0 = Math.floor(cy);
        const sx = cx - x0;
        const sy = cy - y0;
        const i00 = y0 * NX + x0;
        const i10 = i00 + 1;
        const i01 = i00 + NX;
        const i11 = i01 + 1;
        return (
          (1 - sx) * ((1 - sy) * arr[i00] + sy * arr[i01]) +
          sx * ((1 - sy) * arr[i10] + sy * arr[i11])
        );
      };

      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = y * NX + x;
          if (g.solid[i]) continue;
          const bx = x - dt * g.uPrev[i];
          const by = y - dt * g.vPrev[i];
          g.u[i] = sampleBilinear(g.uPrev, bx, by);
          g.v[i] = sampleBilinear(g.vPrev, bx, by);
          g.smoke[i] = sampleBilinear(g.smokePrev, bx, by) * 0.996;
        }
      }

      // Open outflow on right boundary
      for (let y = 1; y < NY - 1; y++) {
        g.u[idx(NX - 1, y)] = g.u[idx(NX - 2, y)];
        g.v[idx(NX - 1, y)] = g.v[idx(NX - 2, y)];
        g.smoke[idx(NX - 1, y)] = g.smoke[idx(NX - 2, y)];
      }
    };

    const drawCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const g = gridRef.current;
      const cw = canvas.width;
      const ch = canvas.height;
      const cellW = cw / NX;
      const cellH = ch / NY;

      ctx.fillStyle = '#060c18';
      ctx.fillRect(0, 0, cw, ch);

      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < NX; x++) {
          const i = y * NX + x;
          if (g.solid[i]) {
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
            continue;
          }
          if (layer === 'smoke') {
            const s = Math.min(1, g.smoke[i]);
            const spd = Math.hypot(g.u[i], g.v[i]);
            const r = Math.min(255, Math.floor(20 + spd * 35));
            const gr = Math.min(255, Math.floor(180 + s * 75));
            const b = Math.min(255, Math.floor(235));
            if (s > 0.04) {
              ctx.fillStyle = `rgba(${r}, ${gr}, ${b}, ${s * 0.9})`;
              ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
            }
          } else if (layer === 'pressure') {
            const pv = g.p[i] * 2.2;
            if (pv > 0) {
              ctx.fillStyle = `rgba(249, 115, 22, ${Math.min(0.9, pv)})`;
            } else {
              ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.9, -pv)})`;
            }
            ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
          } else {
            // Vorticity curl
            const curl =
              x > 0 && x < NX - 1 && y > 0 && y < NY - 1
                ? (g.v[i + 1] - g.v[i - 1]) - (g.u[i + NX] - g.u[i - NX])
                : 0;
            const cAbs = Math.min(0.95, Math.abs(curl) * 0.9);
            if (cAbs > 0.05) {
              ctx.fillStyle =
                curl > 0 ? `rgba(244, 63, 94, ${cAbs})` : `rgba(34, 211, 238, ${cAbs})`;
              ctx.fillRect(x * cellW, y * cellH, Math.ceil(cellW), Math.ceil(cellH));
            }
          }
        }
      }
    };

    const tick = () => {
      if (isRunning) {
        stepFluid();
        stepFluid();
      }
      drawCanvas();
      frame++;

      if (frame % 10 === 0) {
        const g = gridRef.current;
        let liftSum = 0;
        let dragSum = 0;
        for (let y = 1; y < NY - 1; y++) {
          for (let x = 1; x < NX - 1; x++) {
            const i = y * NX + x;
            if (!g.solid[i]) continue;
            if (!g.solid[i - 1]) dragSum += g.p[i - 1];
            if (!g.solid[i + 1]) dragSum -= g.p[i + 1];
            if (!g.solid[i + NX]) liftSum += g.p[i + NX];
            if (!g.solid[i - NX]) liftSum -= g.p[i - NX];
          }
        }
        const scaleF = 12 * windSpeed;
        const L = -liftSum * scaleF;
        const D = Math.max(0.2, Math.abs(dragSum) * scaleF + windSpeed * 0.8);
        setAeroStats({
          lift: L,
          drag: D,
          ratio: L / D,
          reynolds: Math.round(windSpeed * 28000),
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, layer, mode, windSpeed]);

  // Buoyancy tank physics step & render
  const activeFluid = FLUIDS.find((f) => f.id === fluidId) || FLUIDS[1];
  const blockMassG = solidDensity * solidVolumeCm3;
  const weightN = (blockMassG / 1000) * 9.81;
  const maxBuoyancyN = ((activeFluid.density * solidVolumeCm3) / 1000) * 9.81;
  const submergedFrac =
    solidDensity >= activeFluid.density
      ? 1.0
      : Math.max(0.05, Math.min(1.0, solidDensity / activeFluid.density));
  const actualBuoyancyN =
    solidDensity >= activeFluid.density ? maxBuoyancyN : weightN;

  useEffect(() => {
    if (mode !== 'buoyancy') return;
    let rafId = 0;
    let depth = blockDepthY;

    const tick = () => {
      const targetDepth =
        solidDensity > activeFluid.density
          ? 0.92
          : Math.min(0.75, 0.25 + submergedFrac * 0.28);

      const spring = (targetDepth - depth) * 0.06;
      blockVelRef.current = (blockVelRef.current + spring) * 0.88;
      depth = Math.max(0.08, Math.min(0.94, depth + blockVelRef.current));
      setBlockDepthY(depth);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;
          ctx.fillStyle = '#070e1c';
          ctx.fillRect(0, 0, cw, ch);

          // Tank dimensions
          const tx = cw * 0.28;
          const ty = ch * 0.14;
          const tw = cw * 0.44;
          const th = ch * 0.78;

          // Displaced fluid height
          const subActual = depth > 0.32 ? submergedFrac : 0;
          const baseFluidH = th * 0.56;
          const risePx = subActual * (solidVolumeCm3 / 1000) * 34;
          const fluidTop = ty + th - (baseFluidH + risePx);

          // Draw fluid
          ctx.fillStyle = activeFluid.color;
          ctx.fillRect(tx + 3, fluidTop, tw - 6, ty + th - fluidTop - 3);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tx + 3, fluidTop);
          ctx.lineTo(tx + tw - 3, fluidTop);
          ctx.stroke();

          // Tank glass walls & graduation ticks
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx, ty + th);
          ctx.lineTo(tx + tw, ty + th);
          ctx.lineTo(tx + tw, ty);
          ctx.stroke();

          for (let ml = 200; ml <= 1000; ml += 200) {
            const ly = ty + th - (ml / 1200) * th;
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, ly);
            ctx.lineTo(tx + 14, ly);
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.font = '10px monospace';
            ctx.fillText(`${ml} mL`, tx - 48, ly + 3);
          }

          // Block size from volume
          const side = 46 + (solidVolumeCm3 / 1000) * 42;
          const bx = cw * 0.5 - side / 2;
          const by = ty + depth * (th - side);

          ctx.fillStyle = solidColor;
          ctx.fillRect(bx, by, side, side);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, side, side);

          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${solidDensity.toFixed(2)} g/cm³`, cw * 0.5, by + side / 2 + 4);

          // Force vectors: Weight P (down, amber) & Buoyancy FA (up, cyan)
          const arrowScale = 3.2;
          const pLen = Math.min(110, weightN * arrowScale);
          const faLen = Math.min(110, actualBuoyancyN * arrowScale);

          // P downward
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cw * 0.5 - 12, by + side / 2);
          ctx.lineTo(cw * 0.5 - 12, by + side / 2 + pLen);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(`P = ${weightN.toFixed(1)} N`, cw * 0.5 - 64, by + side / 2 + pLen);

          // FA upward
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cw * 0.5 + 12, by + side / 2);
          ctx.lineTo(cw * 0.5 + 12, by + side / 2 - faLen);
          ctx.stroke();
          ctx.fillStyle = '#22d3ee';
          ctx.fillText(`FA = ${actualBuoyancyN.toFixed(1)} N`, cw * 0.5 + 70, by + side / 2 - faLen);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, solidDensity, solidVolumeCm3, solidColor, activeFluid, submergedFrac, weightN, actualBuoyancyN, blockDepthY]);

  const paintBrushAtEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'wind') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * NX);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * NY);
    setShape('freehand');

    const g = gridRef.current;
    const val = brushMode === 'draw' ? 1 : 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx > 2 && nx < NX - 2 && ny > 1 && ny < NY - 1) {
          const i = ny * NX + nx;
          g.solid[i] = val;
          if (val) {
            g.u[i] = 0;
            g.v[i] = 0;
            g.smoke[i] = 0;
          }
        }
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wind className="w-5 h-5 text-cyan-500" />
              <span>
                {isEn
                  ? '2D Wind Tunnel, Aerodynamics & Archimedes Fluid Sandbox'
                  : 'Hầm Gió Khí Động Lực Học & Bể Áp Suất Archimedes'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'wind'
                ? isEn
                  ? 'Simulate laminar streamlines, Karman vortex streets, Bernoulli pressure fields, or paint freeform barriers directly in the wind tunnel.'
                  : 'Quan sát dòng chảy tầng, xoáy Kármán, áp suất Bernoulli quanh cánh máy bay hoặc tự vẽ vật cản bất kỳ trong hầm gió.'
                : isEn
                ? 'Drop solids of varying density into fluids to test Archimedes buoyancy FA = d·V, submerged ratio, and fluid displacement.'
                : 'Thả vật rắn có khối lượng riêng khác nhau vào các chất lỏng để đo lực đẩy Ác-si-mét FA = d·V và phần thể tích chìm.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('wind')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                mode === 'wind' ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{isEn ? 'Wind Tunnel' : 'Hầm Gió Bernoulli'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('buoyancy')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                mode === 'buoyancy' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{isEn ? 'Archimedes Tank' : 'Bể Lực Đẩy Ác-si-mét'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-2">
          <canvas
            ref={canvasRef}
            width={784}
            height={392}
            onMouseDown={(e) => {
              drawingRef.current = true;
              paintBrushAtEvent(e);
            }}
            onMouseMove={(e) => {
              if (drawingRef.current) paintBrushAtEvent(e);
            }}
            onMouseUp={() => {
              drawingRef.current = false;
            }}
            onMouseLeave={() => {
              drawingRef.current = false;
            }}
            className={`w-full h-auto rounded-lg border border-slate-800 block ${
              mode === 'wind' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          />

          {mode === 'wind' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums pt-1">
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Lực nâng (Lift)</div>
                <div className="text-emerald-400 font-bold">{aeroStats.lift.toFixed(1)} N</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Lực cản (Drag)</div>
                <div className="text-amber-400 font-bold">{aeroStats.drag.toFixed(1)} N</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Tỉ số L/D</div>
                <div className="text-sky-400 font-bold">{aeroStats.ratio.toFixed(2)}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Reynolds Re</div>
                <div className="text-slate-200 font-bold">{aeroStats.reynolds.toLocaleString()}</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums pt-1">
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Trọng lượng P</div>
                <div className="text-amber-400 font-bold">{weightN.toFixed(2)} N</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Lực đẩy FA</div>
                <div className="text-cyan-400 font-bold">{actualBuoyancyN.toFixed(2)} N</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Phần chìm</div>
                <div className="text-emerald-400 font-bold">{(submergedFrac * 100).toFixed(0)}%</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2">
                <div className="text-[10px] text-slate-400">Trạng thái</div>
                <div className="text-slate-100 font-bold">
                  {solidDensity > activeFluid.density
                    ? isEn
                      ? 'Sinks'
                      : 'Chìm xuống đáy'
                    : solidDensity === activeFluid.density
                    ? isEn
                      ? 'Suspended'
                      : 'Lơ lửng'
                    : isEn
                    ? 'Floats'
                    : 'Nổi cân bằng'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 text-xs">
          {mode === 'wind' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  {isEn ? 'Obstacle Shape' : 'Vật Cản Khí Động'}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsRunning((r) => !r)}
                    className="p-1.5 rounded bg-sky-600 text-white cursor-pointer"
                  >
                    {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={resetTunnel}
                    className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'airfoil', label: isEn ? 'NACA Airfoil' : 'Cánh máy bay' },
                    { id: 'cylinder', label: isEn ? 'Cylinder (Karman)' : 'Hình trụ (Xoáy)' },
                    { id: 'car', label: isEn ? 'Aero Car' : 'Thân ô tô' },
                    { id: 'plate', label: isEn ? 'Flat Plate' : 'Tấm chắn phẳng' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setShape(s.id)}
                    className={`py-2 px-2.5 rounded-lg border font-semibold cursor-pointer ${
                      shape === s.id
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setBrushMode('draw')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border font-bold cursor-pointer ${
                    brushMode === 'draw'
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Draw Solid' : 'Vẽ vật cản tự do'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrushMode('erase')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border font-bold cursor-pointer ${
                    brushMode === 'erase'
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Erase' : 'Tẩy vật cản'}</span>
                </button>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>{isEn ? 'Wind Velocity' : 'Tốc độ dòng khí'}</span>
                    <span className="font-bold text-sky-500">{(windSpeed * 12).toFixed(0)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={3.6}
                    step={0.1}
                    value={windSpeed}
                    onChange={(e) => setWindSpeed(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>{isEn ? 'Angle of Attack α' : 'Góc tấn α (Cánh/Tấm)'}</span>
                    <span className="font-bold text-emerald-500">{aoaDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={30}
                    step={1}
                    value={aoaDeg}
                    onChange={(e) => setAoaDeg(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isEn ? 'Visualization Layer' : 'Lớp Hiển Thị Trường'}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'smoke', label: isEn ? 'Smoke' : 'Dòng khói' },
                      { id: 'pressure', label: isEn ? 'Pressure' : 'Áp suất' },
                      { id: 'vorticity', label: isEn ? 'Vorticity' : 'Độ xoáy' },
                    ] as const
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLayer(l.id)}
                      className={`py-1.5 rounded border font-semibold cursor-pointer ${
                        layer === l.id
                          ? 'bg-slate-900 dark:bg-sky-600 text-white border-sky-400'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="font-bold text-slate-900 dark:text-white">
                {isEn ? '1. Select Solid Block Material' : '1. Chọn Chất Liệu Khối Vật'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SOLID_MATERIALS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSolidDensity(m.density);
                      setSolidColor(m.color);
                      setBlockDepthY(0.15);
                    }}
                    className={`py-2 px-2 rounded-lg border text-left cursor-pointer ${
                      Math.abs(solidDensity - m.density) < 0.01
                        ? 'bg-amber-500/20 border-amber-400 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div>{isEn ? m.nameEn : m.nameVi}</div>
                    <div className="text-[10px] font-mono text-slate-500">{m.density} g/cm³</div>
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Custom Density ρ' : 'Khối lượng riêng vật ρ'}</span>
                  <span className="font-bold text-amber-500">{solidDensity.toFixed(2)} g/cm³</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={19.5}
                  step={0.05}
                  value={solidDensity}
                  onChange={(e) => setSolidDensity(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Block Volume V' : 'Thể tích khối V'}</span>
                  <span className="font-bold text-sky-500">{solidVolumeCm3} cm³</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={50}
                  value={solidVolumeCm3}
                  onChange={(e) => setSolidVolumeCm3(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </label>

              <div className="font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200/80 dark:border-slate-800">
                {isEn ? '2. Select Tank Liquid' : '2. Chọn Chất Lỏng Trong Bể'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {FLUIDS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFluidId(f.id)}
                    className={`py-2 px-2 rounded-lg border text-left cursor-pointer ${
                      fluidId === f.id
                        ? 'bg-cyan-600 border-cyan-400 text-white font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div>{isEn ? f.nameEn : f.nameVi}</div>
                    <div className="text-[10px] font-mono opacity-80">{f.density} g/cm³</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
