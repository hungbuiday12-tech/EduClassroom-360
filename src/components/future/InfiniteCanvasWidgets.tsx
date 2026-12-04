import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { InfiniteCanvasNode } from '../../types';

// ============================================================================
// SAFE MATH EXPRESSION EVALUATOR (NO UNSAFE GLOBAL ACCESS)
// ============================================================================
const ALLOWED_IDENTIFIERS = new Set([
  'x',
  'a',
  'b',
  'pi',
  'e',
  'sin',
  'cos',
  'tan',
  'abs',
  'sqrt',
  'exp',
  'log',
  'ln',
  'pow',
  'min',
  'max',
  'floor',
  'ceil'
]);

export function compileSafeMathFn(expr: string): ((x: number, a: number, b: number) => number) | null {
  if (!expr || expr.length > 120) return null;
  const cleaned = expr.trim().toLowerCase().replace(/\^/g, '**');
  if (!/^[0-9a-z_+\-*/().,\s]+$/.test(cleaned)) return null;
  const tokens = cleaned.match(/[a-z_]+/g) || [];
  for (const tk of tokens) {
    if (!ALLOWED_IDENTIFIERS.has(tk)) return null;
  }
  try {
    const fn = new Function(
      'x',
      'a',
      'b',
      `const pi = Math.PI, e = Math.E, sin = Math.sin, cos = Math.cos, tan = Math.tan, abs = Math.abs, sqrt = Math.sqrt, exp = Math.exp, log = Math.log10, ln = Math.log, pow = Math.pow, min = Math.min, max = Math.max, floor = Math.floor, ceil = Math.ceil; return (${cleaned});`
    ) as (x: number, a: number, b: number) => number;
    const probe = fn(0.5, 1, 1);
    if (typeof probe !== 'number') return null;
    return fn;
  } catch {
    return null;
  }
}

export const MiniGraphWidget: React.FC<{
  graphType: NonNullable<InfiniteCanvasNode['graphType']>;
  expr?: string;
  paramA: number;
  paramB: number;
  showTangent?: boolean;
  tangentX?: number;
}> = ({ graphType, expr, paramA, paramB, showTangent = false, tangentX = 0.8 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const customFn = useMemo(() => (expr ? compileSafeMathFn(expr) : null), [expr]);

  const evalFn = useMemo(() => {
    if (customFn && graphType === 'custom') {
      return (x: number) => customFn(x, paramA, paramB);
    }
    if (customFn && expr && expr.trim().length > 0) {
      return (x: number) => customFn(x, paramA, paramB);
    }
    return (x: number) => {
      switch (graphType) {
        case 'quadratic':
          return paramA * x * x + paramB * 0.5;
        case 'cubic':
          return paramA * x * x * x - paramB * x;
        case 'gaussian':
          return paramA * Math.exp(-Math.max(0.2, Math.abs(paramB)) * x * x);
        case 'sigmoid':
          return paramA / (1 + Math.exp(-paramB * x)) - paramA / 2;
        case 'sine':
        default:
          return paramA * Math.sin(paramB * x);
      }
    };
  }, [customFn, expr, graphType, paramA, paramB]);

  const tangentStats = useMemo(() => {
    const h = 0.002;
    const y0 = evalFn(tangentX);
    const dy = (evalFn(tangentX + h) - evalFn(tangentX - h)) / (2 * h);
    return {
      y0: Number.isFinite(y0) ? y0 : 0,
      dy: Number.isFinite(dy) ? dy : 0
    };
  }, [evalFn, tangentX]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = c.width;
    const H = c.height;
    ctx.clearRect(0, 0, W, H);

    // Rich dark blueprint background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#071124');
    bg.addColorStop(1, '#040916');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Minor grid lines
    const scaleX = 34;
    const scaleY = 24;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.lineWidth = 1;
    for (let gx = W / 2; gx <= W; gx += scaleX) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gx = W / 2 - scaleX; gx >= 0; gx -= scaleX) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = H / 2; gy <= H; gy += scaleY) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    for (let gy = H / 2 - scaleY; gy >= 0; gy -= scaleY) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Major Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    // Area fill under curve
    const areaGrad = ctx.createLinearGradient(0, 0, 0, H);
    areaGrad.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
    areaGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.03)');
    areaGrad.addColorStop(1, 'rgba(251, 191, 36, 0.16)');

    ctx.beginPath();
    let started = false;
    let firstX = 0;
    let lastPx = W;
    for (let px = 0; px <= W; px += 2) {
      const x = (px - W / 2) / scaleX;
      const y = evalFn(x);
      if (!Number.isFinite(y) || Math.abs(y) > 20) {
        started = false;
        continue;
      }
      const py = H / 2 - y * scaleY;
      if (!started) {
        firstX = px;
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
      lastPx = px;
    }
    if (started) {
      ctx.lineTo(lastPx, H / 2);
      ctx.lineTo(firstX, H / 2);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();
    }

    // Main luminous curve
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let lineActive = false;
    for (let px = 0; px <= W; px += 1.5) {
      const x = (px - W / 2) / scaleX;
      const y = evalFn(x);
      if (!Number.isFinite(y) || Math.abs(y) > 15) {
        lineActive = false;
        continue;
      }
      const py = H / 2 - y * scaleY;
      if (!lineActive) {
        ctx.moveTo(px, py);
        lineActive = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Tangent line preview
    if (showTangent && Number.isFinite(tangentStats.y0) && Number.isFinite(tangentStats.dy)) {
      const px0 = W / 2 + tangentX * scaleX;
      const py0 = H / 2 - tangentStats.y0 * scaleY;
      const dxSpan = 2.2;
      const p1x = W / 2 + (tangentX - dxSpan) * scaleX;
      const p1y = H / 2 - (tangentStats.y0 - tangentStats.dy * dxSpan) * scaleY;
      const p2x = W / 2 + (tangentX + dxSpan) * scaleX;
      const p2y = H / 2 - (tangentStats.y0 + tangentStats.dy * dxSpan) * scaleY;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px0, py0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }, [evalFn, showTangent, tangentStats, tangentX]);

  return (
    <div className="relative">
      <canvas
        ref={ref}
        width={290}
        height={132}
        className="w-full h-[132px] rounded-md border border-slate-700/80 block"
      />
      {showTangent && (
        <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-sky-600 dark:text-sky-300 bg-sky-500/10 border border-sky-400/25 rounded px-2 py-0.5">
          <span>x₀ = {tangentX.toFixed(2)}</span>
          <span>f(x₀) = {tangentStats.y0.toFixed(2)}</span>
          <span>f&apos;(x₀) = {tangentStats.dy.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// DRAG-ROTATABLE 3D POLYHEDRA & OXYZ AXES (KHVT)
// ============================================================================
export const MiniSolid3DWidget: React.FC<{
  solidKind: NonNullable<InfiniteCanvasNode['solidKind']>;
}> = ({ solidKind }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ yaw: 0.65, pitch: 0.42, dragging: false, lx: 0, ly: 0 });

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const draw = () => {
      if (!rotRef.current.dragging) {
        rotRef.current.yaw += 0.008;
      }
      const { yaw, pitch } = rotRef.current;
      const W = c.width;
      const H = c.height;
      ctx.clearRect(0, 0, W, H);
      const bg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.7);
      bg.addColorStop(0, '#0c1b36');
      bg.addColorStop(1, '#040916');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      const proj = (x: number, y: number, z: number): [number, number, number] => {
        const rx = x * cy - z * sy;
        const rz1 = x * sy + z * cy;
        const ry = y * cp - rz1 * sp;
        const rz = y * sp + rz1 * cp;
        const f = 155 / (4.1 + rz);
        return [W / 2 + rx * f, H / 2 - ry * f, rz];
      };

      // Oxyz axes
      const origin = proj(0, 0, 0);
      const axes: Array<{ vec: [number, number, number]; color: string; label: string }> = [
        { vec: [1.45, 0, 0], color: '#fb7185', label: 'x' },
        { vec: [0, 1.45, 0], color: '#34d399', label: 'y' },
        { vec: [0, 0, 1.45], color: '#38bdf8', label: 'z' }
      ];
      axes.forEach((ax) => {
        const p = proj(...ax.vec);
        ctx.strokeStyle = ax.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(origin[0], origin[1]);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = ax.color;
        ctx.font = 'bold 10px monospace';
        ctx.fillText(ax.label, p[0] + 3, p[1] - 2);
      });
      ctx.globalAlpha = 1;

      const drawEdges = (verts: [number, number, number][], edges: [number, number][], stroke = '#34d399') => {
        const pVerts = verts.map((v) => proj(...v));
        edges
          .map(([a, b]) => ({
            a,
            b,
            depth: (pVerts[a][2] + pVerts[b][2]) / 2
          }))
          .sort((u, v) => v.depth - u.depth)
          .forEach(({ a, b, depth }) => {
            const p1 = pVerts[a];
            const p2 = pVerts[b];
            ctx.strokeStyle = stroke;
            ctx.globalAlpha = depth > 0.2 ? 0.38 : 0.92;
            ctx.lineWidth = depth > 0.2 ? 1.3 : 2.1;
            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
            ctx.stroke();
          });
        ctx.globalAlpha = 1;
        pVerts.forEach((p) => {
          ctx.fillStyle = '#a7f3d0';
          ctx.beginPath();
          ctx.arc(p[0], p[1], p[2] > 0 ? 2.1 : 3.0, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      if (solidKind === 'octahedron') {
        drawEdges(
          [
            [0, 1.25, 0],
            [0, -1.25, 0],
            [1.05, 0, 0],
            [-1.05, 0, 0],
            [0, 0, 1.05],
            [0, 0, -1.05]
          ],
          [
            [0, 2], [0, 3], [0, 4], [0, 5],
            [1, 2], [1, 3], [1, 4], [1, 5],
            [2, 4], [4, 3], [3, 5], [5, 2]
          ]
        );
      } else if (solidKind === 'tetrahedron') {
        drawEdges(
          [
            [0, 1.15, 0],
            [1.05, -0.65, 0.55],
            [-1.05, -0.65, 0.55],
            [0, -0.65, -1.1]
          ],
          [
            [0, 1], [0, 2], [0, 3],
            [1, 2], [2, 3], [3, 1]
          ],
          '#38bdf8'
        );
      } else if (solidKind === 'torus') {
        const R = 0.88;
        const r = 0.34;
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 16; i++) {
          const u = (i / 16) * Math.PI * 2;
          ctx.beginPath();
          for (let j = 0; j <= 16; j++) {
            const v = (j / 16) * Math.PI * 2;
            const px = (R + r * Math.cos(v)) * Math.cos(u);
            const pz = (R + r * Math.cos(v)) * Math.sin(u);
            const py = r * Math.sin(v);
            const pt = proj(px, py, pz);
            if (j === 0) ctx.moveTo(pt[0], pt[1]);
            else ctx.lineTo(pt[0], pt[1]);
          }
          ctx.globalAlpha = 0.72;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (solidKind === 'helix') {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const u = (i / 90) * Math.PI * 5;
          const pt = proj(Math.cos(u) * 0.9, -1.1 + (i / 90) * 2.2, Math.sin(u) * 0.9);
          if (i === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      } else {
        const s = 0.82;
        drawEdges(
          [
            [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
            [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]
          ],
          [
            [0, 1], [1, 2], [2, 3], [3, 0],
            [4, 5], [5, 6], [6, 7], [7, 4],
            [0, 4], [1, 5], [2, 6], [3, 7]
          ]
        );
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [solidKind]);

  return (
    <canvas
      ref={ref}
      width={270}
      height={132}
      onPointerDown={(e) => {
        e.stopPropagation();
        rotRef.current.dragging = true;
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!rotRef.current.dragging) return;
        e.stopPropagation();
        const dx = e.clientX - rotRef.current.lx;
        const dy = e.clientY - rotRef.current.ly;
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
        rotRef.current.yaw += dx * 0.015;
        rotRef.current.pitch = Math.max(-1.3, Math.min(1.3, rotRef.current.pitch + dy * 0.015));
      }}
      onPointerUp={(e) => {
        rotRef.current.dragging = false;
        try {
          (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
        } catch {}
      }}
      className="w-full h-[132px] rounded-md border border-slate-700/80 cursor-grab active:cursor-grabbing block"
    />
  );
};

// ============================================================================
// DRAG-ROTATABLE 3D MOLECULE WIDGET (KHTN)
// ============================================================================
interface MolAtom {
  el: 'C' | 'H' | 'O';
  pos: [number, number, number];
}
interface MolBond {
  a: number;
  b: number;
  order: 1 | 2;
}
const MOLECULE_DATA: Record<
  NonNullable<InfiniteCanvasNode['moleculeId']>,
  { formula: string; angle: string; mass: string; atoms: MolAtom[]; bonds: MolBond[] }
> = {
  h2o: {
    formula: 'H₂O',
    angle: '104.5°',
    mass: '18 g/mol',
    atoms: [
      { el: 'O', pos: [0, 0.18, 0] },
      { el: 'H', pos: [-0.82, -0.45, 0] },
      { el: 'H', pos: [0.82, -0.45, 0] }
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 }
    ]
  },
  co2: {
    formula: 'CO₂',
    angle: '180°',
    mass: '44 g/mol',
    atoms: [
      { el: 'C', pos: [0, 0, 0] },
      { el: 'O', pos: [-1.05, 0, 0] },
      { el: 'O', pos: [1.05, 0, 0] }
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 2 }
    ]
  },
  ch4: {
    formula: 'CH₄',
    angle: '109.5°',
    mass: '16 g/mol',
    atoms: [
      { el: 'C', pos: [0, 0, 0] },
      { el: 'H', pos: [0, 1.0, 0] },
      { el: 'H', pos: [0.94, -0.33, 0] },
      { el: 'H', pos: [-0.47, -0.33, 0.82] },
      { el: 'H', pos: [-0.47, -0.33, -0.82] }
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 }
    ]
  },
  c2h4: {
    formula: 'C₂H₄',
    angle: '120°',
    mass: '28 g/mol',
    atoms: [
      { el: 'C', pos: [-0.52, 0, 0] },
      { el: 'C', pos: [0.52, 0, 0] },
      { el: 'H', pos: [-1.08, 0.72, 0] },
      { el: 'H', pos: [-1.08, -0.72, 0] },
      { el: 'H', pos: [1.08, 0.72, 0] },
      { el: 'H', pos: [1.08, -0.72, 0] }
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 }
    ]
  },
  c6h6: {
    formula: 'C₆H₆',
    angle: '120°',
    mass: '78 g/mol',
    atoms: [
      ...[0, 1, 2, 3, 4, 5].map((i): MolAtom => ({
        el: 'C',
        pos: [0.88 * Math.cos((i * Math.PI) / 3), 0, 0.88 * Math.sin((i * Math.PI) / 3)]
      })),
      ...[0, 1, 2, 3, 4, 5].map((i): MolAtom => ({
        el: 'H',
        pos: [1.45 * Math.cos((i * Math.PI) / 3), 0, 1.45 * Math.sin((i * Math.PI) / 3)]
      }))
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 2 },
      { a: 5, b: 0, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
      { a: 3, b: 9, order: 1 },
      { a: 4, b: 10, order: 1 },
      { a: 5, b: 11, order: 1 }
    ]
  }
};

export const MiniMolecule3DWidget: React.FC<{
  moleculeId: NonNullable<InfiniteCanvasNode['moleculeId']>;
}> = ({ moleculeId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ yaw: 0.4, pitch: 0.48, dragging: false, lx: 0, ly: 0 });
  const mol = MOLECULE_DATA[moleculeId] || MOLECULE_DATA.h2o;

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const draw = () => {
      if (!rotRef.current.dragging) rotRef.current.yaw += 0.01;
      const { yaw, pitch } = rotRef.current;
      const W = c.width;
      const H = c.height;
      ctx.clearRect(0, 0, W, H);

      const bg = ctx.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, W * 0.68);
      bg.addColorStop(0, '#0a1c2e');
      bg.addColorStop(1, '#040914');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      const projected = mol.atoms.map((atom, idx) => {
        const [x, y, z] = atom.pos;
        const rx = x * cy - z * sy;
        const rz1 = x * sy + z * cy;
        const ry = y * cp - rz1 * sp;
        const rz = y * sp + rz1 * cp;
        const scale = 135 / (3.8 + rz);
        return {
          idx,
          el: atom.el,
          sx: W / 2 + rx * scale,
          sy: H / 2 - ry * scale,
          sz: rz,
          r: (atom.el === 'H' ? 0.24 : atom.el === 'C' ? 0.34 : 0.38) * scale
        };
      });

      // Bonds first
      mol.bonds.forEach((b) => {
        const p1 = projected[b.a];
        const p2 = projected[b.b];
        const dx = p2.sx - p1.sx;
        const dy = p2.sy - p1.sy;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 3;
        const ny = (dx / len) * 3;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
        ctx.lineWidth = 3;
        if (b.order === 2) {
          ctx.beginPath();
          ctx.moveTo(p1.sx + nx, p1.sy + ny);
          ctx.lineTo(p2.sx + nx, p2.sy + ny);
          ctx.moveTo(p1.sx - nx, p1.sy - ny);
          ctx.lineTo(p2.sx - nx, p2.sy - ny);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      });

      // Depth-sorted spheres
      [...projected]
        .sort((a, b) => b.sz - a.sz)
        .forEach((p) => {
          const base = p.el === 'O' ? '#ef4444' : p.el === 'C' ? '#475569' : '#e2e8f0';
          const hi = p.el === 'O' ? '#fca5a5' : p.el === 'C' ? '#94a3b8' : '#ffffff';
          const g = ctx.createRadialGradient(p.sx - p.r * 0.3, p.sy - p.r * 0.3, p.r * 0.1, p.sx, p.sy, p.r);
          g.addColorStop(0, hi);
          g.addColorStop(1, base);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.el === 'H' ? '#0f172a' : '#f8fafc';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.el, p.sx, p.sy);
        });

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mol]);

  return (
    <div className="space-y-1.5">
      <canvas
        ref={ref}
        width={270}
        height={132}
        onPointerDown={(e) => {
          e.stopPropagation();
          rotRef.current.dragging = true;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
          (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!rotRef.current.dragging) return;
          e.stopPropagation();
          const dx = e.clientX - rotRef.current.lx;
          const dy = e.clientY - rotRef.current.ly;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
          rotRef.current.yaw += dx * 0.015;
          rotRef.current.pitch = Math.max(-1.3, Math.min(1.3, rotRef.current.pitch + dy * 0.015));
        }}
        onPointerUp={(e) => {
          rotRef.current.dragging = false;
          try {
            (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
          } catch {}
        }}
        className="w-full h-[132px] rounded-md border border-slate-700/80 cursor-grab active:cursor-grabbing block"
      />
      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded px-2 py-1">
        <span className="font-bold">{mol.formula}</span>
        <span>Góc: {mol.angle}</span>
        <span>M = {mol.mass}</span>
      </div>
    </div>
  );
};

// ============================================================================
// INTERACTIVE KHTN MINI LAB SIMULATION WIDGET
// ============================================================================
export const MiniExperimentSimWidget: React.FC<{
  simPreset: NonNullable<InfiniteCanvasNode['simPreset']>;
  paramA: number;
}> = ({ simPreset, paramA }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(true);
  const stateRef = useRef({
    t: 0,
    particles: Array.from({ length: 16 }, (_, i) => ({
      x: 20 + ((i * 37) % 230),
      y: 20 + ((i * 53) % 92),
      vx: ((i % 2 === 0 ? 1 : -1) * (1.1 + (i % 4) * 0.35)),
      vy: (((i % 3) - 1) * 1.2 + 0.6)
    }))
  });

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const draw = () => {
      const W = c.width;
      const H = c.height;
      if (running) stateRef.current.t += 0.03 * Math.max(0.3, paramA);
      const t = stateRef.current.t;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#050c1a';
      ctx.fillRect(0, 0, W, H);

      if (simPreset === 'pendulum') {
        const pivotX = W / 2;
        const pivotY = 14;
        const len = 84;
        const angle = 0.58 * Math.sin(t * 1.6);
        const bobX = pivotX + Math.sin(angle) * len;
        const bobY = pivotY + Math.cos(angle) * len;

        // Arc path
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, len, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6);
        ctx.stroke();
        ctx.setLineDash([]);

        // String & pivot
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // Velocity vector arrow
        const vx = Math.cos(angle) * Math.cos(t * 1.6) * 26;
        const vy = -Math.sin(angle) * Math.cos(t * 1.6) * 26;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bobX, bobY);
        ctx.lineTo(bobX + vx, bobY + vy);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px monospace';
        ctx.fillText(`θ=${((angle * 180) / Math.PI).toFixed(0)}°`, 8, H - 8);
      } else if (simPreset === 'wave') {
        const s1 = { x: W * 0.34, y: H * 0.5 };
        const s2 = { x: W * 0.66, y: H * 0.5 };
        for (let ring = 0; ring < 7; ring++) {
          const r = ((t * 22 + ring * 20) % 140);
          const alpha = Math.max(0.05, 1 - r / 140) * 0.65;
          ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(s1.x, s1.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(52, 211, 153, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s2.x, s2.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        [s1, s2].forEach((s) => {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (simPreset === 'gas') {
        const speedMult = Math.max(0.35, paramA);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.strokeRect(8, 8, W - 16, H - 16);
        stateRef.current.particles.forEach((p, idx) => {
          if (running) {
            p.x += p.vx * speedMult;
            p.y += p.vy * speedMult;
            if (p.x < 14 || p.x > W - 14) p.vx *= -1;
            if (p.y < 14 || p.y > H - 14) p.vy *= -1;
            p.x = Math.max(14, Math.min(W - 14, p.x));
            p.y = Math.max(14, Math.min(H - 14, p.y));
          }
          ctx.fillStyle = idx % 3 === 0 ? '#f43f5e' : idx % 2 === 0 ? '#38bdf8' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#fbbf24';
        ctx.font = '10px monospace';
        ctx.fillText(`T ≈ ${Math.round(220 + paramA * 110)} K`, 14, H - 14);
      } else {
        // Cell organelles
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(W / 2, H / 2, 108, 52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.fill();

        // Nucleus
        ctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
        ctx.beginPath();
        ctx.arc(W / 2 - 22, H / 2, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Mitochondria + ATP orbiting
        for (let i = 0; i < 4; i++) {
          const ang = t * 0.7 + (i * Math.PI) / 2;
          const mx = W / 2 + Math.cos(ang) * 68;
          const my = H / 2 + Math.sin(ang) * 28;
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.ellipse(mx, my, 8, 4.2, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [paramA, running, simPreset]);

  return (
    <div className="relative">
      <canvas
        ref={ref}
        width={270}
        height={128}
        className="w-full h-[128px] rounded-md border border-slate-700/80 block"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setRunning((r) => !r);
        }}
        className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900/85 border border-slate-700 text-[10px] font-bold text-slate-200 hover:border-emerald-400 cursor-pointer"
      >
        {running ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
        <span>{running ? 'Pause' : 'Play'}</span>
      </button>
    </div>
  );
};

// ============================================================================
// INTERACTIVE DIGITAL LOGIC GATE WIDGET (KHVT)
// ============================================================================
export const MiniLogicGateWidget: React.FC<{
  logicMode: NonNullable<InfiniteCanvasNode['logicMode']>;
  inputA: boolean;
  inputB: boolean;
  onToggleA: () => void;
  onToggleB: () => void;
  onChangeMode: (m: NonNullable<InfiniteCanvasNode['logicMode']>) => void;
}> = ({ logicMode, inputA, inputB, onToggleA, onToggleB, onChangeMode }) => {
  const outPrimary =
    logicMode === 'AND'
      ? inputA && inputB
      : logicMode === 'OR'
      ? inputA || inputB
      : logicMode === 'NAND'
      ? !(inputA && inputB)
      : inputA !== inputB; // XOR or HALF_ADDER SUM

  const outCarry = logicMode === 'HALF_ADDER' ? inputA && inputB : false;

  const exprText =
    logicMode === 'AND'
      ? 'Q = A · B'
      : logicMode === 'OR'
      ? 'Q = A + B'
      : logicMode === 'XOR'
      ? 'Q = A ⊕ B'
      : logicMode === 'NAND'
      ? 'Q = ¬(A · B)'
      : 'SUM = A⊕B, CARRY = A·B';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {(['AND', 'OR', 'XOR', 'NAND', 'HALF_ADDER'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeMode(m);
            }}
            className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
              logicMode === m
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {m === 'HALF_ADDER' ? 'HALF+' : m}
          </button>
        ))}
      </div>

      <div className="rounded-md bg-[#060f20] border border-slate-700/80 p-2.5 flex items-center justify-between gap-2">
        {/* Inputs */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleA();
            }}
            className={`px-2 py-1 rounded font-mono text-[11px] font-bold border cursor-pointer transition ${
              inputA
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            A: {inputA ? '1' : '0'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleB();
            }}
            className={`px-2 py-1 rounded font-mono text-[11px] font-bold border cursor-pointer transition ${
              inputB
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            B: {inputB ? '1' : '0'}
          </button>
        </div>

        {/* Gate schematic wires & chip */}
        <div className="flex-1 flex items-center justify-center relative h-14">
          <svg viewBox="0 0 110 54" className="w-full h-14 overflow-visible">
            <path
              d="M 0 15 H 34"
              stroke={inputA ? '#22d3ee' : '#475569'}
              strokeWidth="2.4"
              fill="none"
            />
            <path
              d="M 0 39 H 34"
              stroke={inputB ? '#22d3ee' : '#475569'}
              strokeWidth="2.4"
              fill="none"
            />
            <rect
              x="32"
              y="8"
              width="46"
              height="38"
              rx="6"
              fill="#0f172a"
              stroke="#34d399"
              strokeWidth="1.8"
            />
            <text
              x="55"
              y="30"
              textAnchor="middle"
              fill="#a7f3d0"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="bold"
            >
              {logicMode === 'HALF_ADDER' ? 'ADD' : logicMode}
            </text>
            <path
              d={logicMode === 'HALF_ADDER' ? 'M 78 19 H 110' : 'M 78 27 H 110'}
              stroke={outPrimary ? '#34d399' : '#475569'}
              strokeWidth="2.4"
              fill="none"
            />
            {logicMode === 'HALF_ADDER' && (
              <path
                d="M 78 37 H 110"
                stroke={outCarry ? '#fbbf24' : '#475569'}
                strokeWidth="2.4"
                fill="none"
              />
            )}
          </svg>
        </div>

        {/* Output LEDs */}
        <div className="flex flex-col gap-1.5 items-end">
          <div
            className={`px-2 py-1 rounded font-mono text-[11px] font-bold border tabular-nums ${
              outPrimary
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
          >
            {logicMode === 'HALF_ADDER' ? `S:${outPrimary ? 1 : 0}` : `Q:${outPrimary ? 1 : 0}`}
          </div>
          {logicMode === 'HALF_ADDER' && (
            <div
              className={`px-2 py-1 rounded font-mono text-[11px] font-bold border tabular-nums ${
                outCarry
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-500'
              }`}
            >
              C:{outCarry ? 1 : 0}
            </div>
          )}
        </div>
      </div>

      <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-center">
        {exprText}
      </div>
    </div>
  );
};

// ============================================================================
// SAFE LIVE CODE RUNNER WIDGET (KHVT)
// ============================================================================
export const MiniCodeRunnerWidget: React.FC<{
  code: string;
  onChange: (next: string) => void;
}> = ({ code, onChange }) => {
  const [output, setOutput] = useState<string>('');
  const [hasError, setHasError] = useState(false);

  const runSandbox = (e: React.MouseEvent) => {
    e.stopPropagation();
    const logs: string[] = [];
    const customLog = (...args: unknown[]) => {
      logs.push(
        args
          .map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item)))
          .join(' ')
      );
    };
    try {
      const fn = new Function('log', 'console', `"use strict";\n${code}`);
      const t0 = performance.now();
      const ret = fn(customLog, { log: customLog, warn: customLog, error: customLog });
      const dt = (performance.now() - t0).toFixed(2);
      if (ret !== undefined) logs.push(`→ ${String(ret)}`);
      setHasError(false);
      setOutput(logs.length > 0 ? `${logs.join('\n')}\n(${dt} ms)` : `Hoàn tất (${dt} ms)`);
    } catch (err) {
      setHasError(true);
      setOutput(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-1.5">
      <textarea
        value={code}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value)}
        rows={5}
        spellCheck={false}
        className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-300 font-mono text-[11px] leading-relaxed resize-y focus:outline-none focus:border-violet-400"
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(
                `const a = [2, 5, 8, 12, 16, 23, 38];\nconst target = 16;\nlet l = 0, r = a.length - 1, ans = -1;\nwhile (l <= r) {\n  const m = (l + r) >> 1;\n  if (a[m] === target) { ans = m; break; }\n  if (a[m] < target) l = m + 1; else r = m - 1;\n}\nlog("Index of", target, "=", ans);`
              );
            }}
            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9.5px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            BinarySearch
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(
                `let x = 4.0;\nconst lr = 0.2;\nfor (let i = 0; i < 15; i++) {\n  const grad = 2 * (x - 1.5);\n  x = x - lr * grad;\n}\nlog("GD converged x =", x.toFixed(4));`
              );
            }}
            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9.5px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            GradDescent
          </button>
        </div>
        <div className="flex items-center gap-1">
          {output && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOutput('');
              }}
              className="p-1 rounded border border-slate-300 dark:border-slate-700 text-slate-400 hover:text-slate-200 cursor-pointer"
              title="Xóa output"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={runSandbox}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-500 hover:bg-violet-400 text-white text-[10px] font-bold cursor-pointer"
          >
            <Play className="w-2.5 h-2.5" />
            <span>Chạy JS</span>
          </button>
        </div>
      </div>

      {output && (
        <pre
          className={`p-2 rounded border text-[10.5px] font-mono whitespace-pre-wrap break-words ${
            hasError
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
              : 'bg-slate-900 border-emerald-500/30 text-emerald-300'
          }`}
        >
          {output}
        </pre>
      )}
    </div>
  );
};
