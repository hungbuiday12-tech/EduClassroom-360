import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Grid3X3,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Compass,
  Sparkles,
} from 'lucide-react';

export type Diagram2DSubject = 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' | 'general';

export type PointRef = string | [number, number];

export interface DiagramPoint {
  id?: string;
  x: number;
  y: number;
  label?: string;
  color?: string;
  radius?: number;
  hollow?: boolean;
  labelPos?: 'top' | 'bottom' | 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br';
  dx?: number;
  dy?: number;
}

export interface DiagramSegment {
  from: PointRef;
  to: PointRef;
  color?: string;
  width?: number;
  style?: 'solid' | 'dashed' | 'dotted';
  label?: string;
  tickMarks?: 1 | 2 | 3;
}

export interface DiagramVector {
  from: PointRef;
  to: PointRef;
  color?: string;
  width?: number;
  label?: string;
  dashed?: boolean;
}

export interface DiagramPolygon {
  points: PointRef[];
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  label?: string;
}

export interface DiagramCircle {
  center: PointRef;
  r: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  fillOpacity?: number;
  dashed?: boolean;
  label?: string;
}

export interface DiagramArc {
  center: PointRef;
  r: number;
  startDeg: number;
  endDeg: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  fillOpacity?: number;
  label?: string;
}

export interface DiagramRightAngle {
  vertex: PointRef;
  p1: PointRef;
  p2: PointRef;
  size?: number;
  color?: string;
}

export interface DiagramFunction {
  expr: string;
  xMin?: number;
  xMax?: number;
  color?: string;
  strokeWidth?: number;
  dashed?: boolean;
  label?: string;
}

export interface DiagramCurve {
  points: PointRef[];
  smooth?: boolean;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  arrowEnd?: boolean;
  arrowStart?: boolean;
  fill?: string;
  fillOpacity?: number;
  label?: string;
}

export interface DiagramBox {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  sublabel?: string;
  shape?: 'rect' | 'rounded' | 'diamond' | 'ellipse' | 'beaker' | 'cylinder';
  fill?: string;
  stroke?: string;
  textColor?: string;
}

export interface DiagramText {
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface DiagramAxes {
  show?: boolean;
  grid?: boolean;
  ticks?: boolean;
  xLabel?: string;
  yLabel?: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}

export interface Diagram2DSpec {
  title?: string;
  subtitle?: string;
  subject?: Diagram2DSubject;
  axes?: DiagramAxes | boolean;
  points?: DiagramPoint[];
  segments?: DiagramSegment[];
  vectors?: DiagramVector[];
  polygons?: DiagramPolygon[];
  circles?: DiagramCircle[];
  arcs?: DiagramArc[];
  rightAngles?: DiagramRightAngle[];
  functions?: DiagramFunction[];
  curves?: DiagramCurve[];
  boxes?: DiagramBox[];
  texts?: DiagramText[];
}

// Safe recursive-descent mathematical expression evaluator (no eval/Function)
function evaluateMathExpr(rawExpr: string, xVal: number): number | null {
  try {
    const src = rawExpr
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/π/g, 'pi')
      .replace(/\s+/g, '');
    if (!src) return null;

    let pos = 0;
    const peek = () => src[pos] || '';
    const consume = () => src[pos++] || '';

    const parseNumber = (): number => {
      const start = pos;
      while (/[0-9.]/.test(peek())) pos++;
      if (start === pos) return NaN;
      return parseFloat(src.slice(start, pos));
    };

    const parseIdentifier = (): string => {
      const start = pos;
      while (/[a-zA-Z0-9_]/.test(peek())) pos++;
      return src.slice(start, pos);
    };

    const isImplicitMultNext = (): boolean => {
      const ch = peek();
      return ch === '(' || ch === 'x' || ch === 'X' || /[a-zA-Z]/.test(ch);
    };

    const parseExpression = (): number => {
      let val = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = consume();
        const rhs = parseTerm();
        val = op === '+' ? val + rhs : val - rhs;
      }
      return val;
    };

    const parseTerm = (): number => {
      let val = parsePower();
      while (true) {
        const ch = peek();
        if (ch === '*' || ch === '/') {
          consume();
          const rhs = parsePower();
          val = ch === '*' ? val * rhs : rhs === 0 ? NaN : val / rhs;
        } else if (isImplicitMultNext()) {
          const rhs = parsePower();
          val = val * rhs;
        } else {
          break;
        }
      }
      return val;
    };

    const parsePower = (): number => {
      let base = parseUnary();
      if (peek() === '^') {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      if (peek() === '+') {
        consume();
        return parseUnary();
      }
      if (peek() === '-') {
        consume();
        return -parseUnary();
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const ch = peek();
      if (ch === '(') {
        consume();
        const inside = parseExpression();
        if (peek() === ')') consume();
        return inside;
      }
      if (ch === '|') {
        consume();
        const inside = parseExpression();
        if (peek() === '|') consume();
        return Math.abs(inside);
      }
      if (/[0-9.]/.test(ch)) {
        return parseNumber();
      }
      if (/[a-zA-Z]/.test(ch)) {
        const id = parseIdentifier().toLowerCase();
        if (id === 'x') return xVal;
        if (id === 'pi') return Math.PI;
        if (id === 'e') return Math.E;
        if (peek() === '(') {
          consume();
          const arg = parseExpression();
          if (peek() === ')') consume();
          switch (id) {
            case 'sin':
              return Math.sin(arg);
            case 'cos':
              return Math.cos(arg);
            case 'tan':
              return Math.tan(arg);
            case 'cot':
              return Math.tan(arg) === 0 ? NaN : 1 / Math.tan(arg);
            case 'asin':
              return Math.asin(arg);
            case 'acos':
              return Math.acos(arg);
            case 'atan':
              return Math.atan(arg);
            case 'sqrt':
              return arg < 0 ? NaN : Math.sqrt(arg);
            case 'abs':
              return Math.abs(arg);
            case 'ln':
              return arg <= 0 ? NaN : Math.log(arg);
            case 'log':
            case 'log10':
              return arg <= 0 ? NaN : Math.log10(arg);
            case 'exp':
              return Math.exp(arg);
            case 'floor':
              return Math.floor(arg);
            case 'ceil':
              return Math.ceil(arg);
            default:
              return NaN;
          }
        }
        return NaN;
      }
      return NaN;
    };

    const result = parseExpression();
    return Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

function stripJsonCommentsAndFences(input: string): string {
  let s = input.replace(/\r\n/g, '\n').trim();
  // Strip accidental nested markdown fence
  const fenceMatch = s.match(/^```[a-zA-Z0-9:_-]*\s*\n([\s\S]*?)\n```$/);
  if (fenceMatch) s = fenceMatch[1].trim();

  // Strip // line comments and /* */ block comments outside double-quoted strings
  let out = '';
  let inStr = false;
  let quoteChar = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1] || '';
    if (inStr) {
      out += ch;
      if (ch === '\\' && i + 1 < s.length) {
        out += s[++i];
      } else if (ch === quoteChar) {
        inStr = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = true;
      quoteChar = ch;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < s.length && s[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++;
      i++;
      continue;
    }
    out += ch;
  }
  return out.trim();
}

function extractBalancedJsonObject(input: string): string | null {
  const start = input.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let quoteChar = '';
  for (let i = start; i < input.length; i++) {
    const ch = input[i];
    if (inStr) {
      if (ch === '\\') {
        i++;
      } else if (ch === quoteChar) {
        inStr = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = true;
      quoteChar = ch;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return input.slice(start, i + 1);
    }
  }
  return null;
}

function repairLooseJson(input: string): string {
  // Normalize smart quotes and trailing commas
  let s = input
    .replace(/[“”]/g, '"')
    .replace(/,\s*([}\]])/g, '$1');

  // Convert single-quoted strings outside double-quoted strings into double-quoted strings
  let out = '';
  let inDouble = false;
  let inSingle = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < s.length) out += s[++i];
      else if (ch === '"') inDouble = false;
    } else if (inSingle) {
      if (ch === '\\' && i + 1 < s.length) {
        const nxt = s[++i];
        out += nxt === "'" ? "'" : `\\${nxt}`;
      } else if (ch === '"') {
        out += '\\"';
      } else if (ch === "'") {
        out += '"';
        inSingle = false;
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') {
        inDouble = true;
        out += ch;
      } else if (ch === "'") {
        inSingle = true;
        out += '"';
      } else {
        out += ch;
      }
    }
  }

  // Quote unquoted object keys: { title: ... } or , points: ...
  out = out.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
  // Replace simple unquoted math expressions like sqrt(3), pi, 3/2 in value positions
  out = out.replace(/:\s*(-?\s*(?:\d+(?:\.\d+)?\s*\*\s*)?(?:sqrt\([^)]+\)|pi\b)(?:\s*\/\s*\d+(?:\.\d+)?)?)/gi, (full, expr) => {
    const val = evaluateMathExpr(String(expr), 0);
    return val !== null ? `: ${Number(val.toFixed(4))}` : full;
  });
  return out.replace(/,\s*([}\]])/g, '$1');
}

function normalizeDiagramSpec(rawObj: any): Diagram2DSpec | null {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return null;

  const spec: Diagram2DSpec = { ...rawObj };
  if (Array.isArray(rawObj.points)) {
    spec.points = rawObj.points
      .filter((p: any) => p && typeof p === 'object')
      .map((p: any) => ({
        ...p,
        x: typeof p.x === 'number' ? p.x : Number(p.x),
        y: typeof p.y === 'number' ? p.y : Number(p.y),
      }))
      .filter((p: any) => Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  if (Array.isArray(rawObj.segments)) {
    spec.segments = rawObj.segments
      .filter((s: any) => s && typeof s === 'object')
      .map((s: any) => ({
        ...s,
        from: s.from ?? s.p1 ?? s.a,
        to: s.to ?? s.p2 ?? s.b,
      }));
  }
  if (Array.isArray(rawObj.vectors)) {
    spec.vectors = rawObj.vectors
      .filter((v: any) => v && typeof v === 'object')
      .map((v: any) => ({
        ...v,
        from: v.from ?? v.origin ?? [0, 0],
        to: v.to ?? v.end ?? v.tip,
      }));
  }
  if (Array.isArray(rawObj.circles)) {
    spec.circles = rawObj.circles
      .filter((c: any) => c && typeof c === 'object')
      .map((c: any) => ({
        ...c,
        r: typeof c.r === 'number' ? c.r : Number(c.r ?? c.radius),
      }))
      .filter((c: any) => Number.isFinite(c.r) && c.r > 0);
  }

  const hasDrawables =
    (spec.points && spec.points.length > 0) ||
    (spec.segments && spec.segments.length > 0) ||
    (spec.vectors && spec.vectors.length > 0) ||
    (spec.polygons && spec.polygons.length > 0) ||
    (spec.circles && spec.circles.length > 0) ||
    (spec.arcs && spec.arcs.length > 0) ||
    (spec.functions && spec.functions.length > 0) ||
    (spec.curves && spec.curves.length > 0) ||
    (spec.boxes && spec.boxes.length > 0) ||
    (spec.texts && spec.texts.length > 0);

  return hasDrawables ? spec : null;
}

export function synthesizeSpecFromTextDiagram(raw: string): Diagram2DSpec | null {
  const txt = raw.trim();
  if (!txt) return null;
  const lower = txt.toLowerCase();

  // 1. Explicit coordinate points pattern: e.g. A(1, 2), B(-3, 4)
  const coordPoints: DiagramPoint[] = [];
  const coordRegex = /\b([A-Z][a-zA-Z0-9_']*)\s*\(\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*\)/g;
  let cm: RegExpExecArray | null;
  const seenLabels = new Set<string>();
  while ((cm = coordRegex.exec(txt)) !== null) {
    const id = cm[1];
    const x = parseFloat(cm[2]);
    const y = parseFloat(cm[3]);
    if (!seenLabels.has(id) && Number.isFinite(x) && Number.isFinite(y)) {
      seenLabels.add(id);
      coordPoints.push({ id, x, y, label: id, labelPos: 'tr', color: '#38bdf8' });
    }
  }
  if (coordPoints.length >= 2 && !/tiếp tuyến|tangent/i.test(lower)) {
    const segs: DiagramSegment[] = [];
    if (coordPoints.length === 2) {
      segs.push({ from: coordPoints[0].id!, to: coordPoints[1].id!, color: '#38bdf8' });
    }
    return {
      title: 'Minh họa hệ trục tọa độ Oxy',
      subtitle: 'Dựng tự động từ mô tả tọa độ của SynFox',
      subject: 'math',
      axes: { show: true, grid: true },
      points: coordPoints,
      segments: segs,
      polygons:
        coordPoints.length >= 3
          ? [{ points: coordPoints.map((p) => p.id!), fill: '#38bdf8', fillOpacity: 0.14, stroke: '#38bdf8' }]
          : undefined,
    };
  }

  // 2. Circle + Exterior point + Two Tangents (e.g. (O), điểm A bên ngoài, tiếp tuyến AB, AC)
  const mentionsCircle = /đường tròn|hình tròn|\bcircle\b|\([OIK]\)/i.test(txt);
  const mentionsTangent = /tiếp tuyến|tangent|90\s*độ|vuông góc.*tiếp điểm|tứ giác nội tiếp/i.test(txt);
  if (mentionsCircle && mentionsTangent) {
    const centerMatch = txt.match(/đường tròn\s*\(\s*([A-Z])\s*\)|tâm\s+([A-Z])\b/i);
    const O = (centerMatch?.[1] || centerMatch?.[2] || 'O').toUpperCase();
    const extMatch = txt.match(/điểm\s+([A-Z])\s+(?:bên\s+ngoài|nằm\s+ngoài)|từ\s+([A-Z])\s+(?:kẻ|vẽ)/i);
    let A = (extMatch?.[1] || extMatch?.[2] || 'A').toUpperCase();
    if (A === O) A = 'A';

    const tanMatch = txt.match(/tiếp tuyến\s+([A-Z])([A-Z])(?:\s*[,và]+\s*([A-Z])([A-Z]))?/i);
    let B = 'B';
    let C = 'C';
    if (tanMatch) {
      const cand1 = tanMatch[1] === A ? tanMatch[2] : tanMatch[1];
      const cand2 = tanMatch[3] ? (tanMatch[3] === A ? tanMatch[4] : tanMatch[3]) : '';
      if (cand1 && cand1 !== O && cand1 !== A) B = cand1.toUpperCase();
      if (cand2 && cand2 !== O && cand2 !== A && cand2 !== B) C = cand2.toUpperCase();
    }

    const showCircumcircle = /nội tiếp|đường kính\s+[A-Z]{2}/i.test(txt);

    // Exact 3-4-5 geometry: O(0,0), r=3, A(5,0) => B(1.8, 2.4), C(1.8, -2.4), M(2.5, 0)
    const circles: DiagramCircle[] = [
      { center: O, r: 3, stroke: '#22d3ee', strokeWidth: 2.2, label: `(${O})` },
    ];
    if (showCircumcircle) {
      circles.push({
        center: [2.5, 0],
        r: 2.5,
        stroke: '#a78bfa',
        strokeWidth: 1.6,
        dashed: true,
        label: `Đường tròn đk ${O}${A}`,
      });
    }

    return {
      title: `Đường tròn (${O}) và hai tiếp tuyến ${A}${B}, ${A}${C}`,
      subtitle: 'Dựng tự động chuẩn hình học phẳng 2D từ mô tả của SynFox',
      subject: 'math',
      axes: { show: false, grid: true },
      points: [
        { id: O, x: 0, y: 0, label: O, labelPos: 'left', color: '#38bdf8' },
        { id: A, x: 5, y: 0, label: A, labelPos: 'right', color: '#fbbf24' },
        { id: B, x: 1.8, y: 2.4, label: B, labelPos: 'top', color: '#34d399' },
        { id: C, x: 1.8, y: -2.4, label: C, labelPos: 'bottom', color: '#34d399' },
      ],
      circles,
      segments: [
        { from: O, to: A, style: 'dashed', color: '#94a3b8' },
        { from: O, to: B, style: 'solid', color: '#38bdf8', tickMarks: 1, label: 'R' },
        { from: O, to: C, style: 'solid', color: '#38bdf8', tickMarks: 1, label: 'R' },
        { from: A, to: B, style: 'solid', color: '#34d399', tickMarks: 2 },
        { from: A, to: C, style: 'solid', color: '#34d399', tickMarks: 2 },
        { from: B, to: C, style: 'dotted', color: '#64748b' },
      ],
      rightAngles: [
        { vertex: B, p1: O, p2: A, color: '#fbbf24' },
        { vertex: C, p1: O, p2: A, color: '#fbbf24' },
      ],
    };
  }

  // 3. Circle + Inscribed Triangle / Diameter
  if (mentionsCircle) {
    const centerMatch = txt.match(/đường tròn\s*\(\s*([A-Z])\s*\)|tâm\s+([A-Z])\b/i);
    const O = (centerMatch?.[1] || centerMatch?.[2] || 'O').toUpperCase();
    const hasDiameter = /đường kính/i.test(txt);
    if (hasDiameter) {
      return {
        title: `Đường tròn (${O}) và tam giác nội tiếp có một cạnh là đường kính`,
        subtitle: 'Dựng tự động chuẩn hình học 2D từ mô tả của SynFox',
        subject: 'math',
        axes: { show: false, grid: true },
        points: [
          { id: O, x: 0, y: 0, label: O, labelPos: 'bottom', color: '#fbbf24' },
          { id: 'A', x: -1.8, y: 2.4, label: 'A', labelPos: 'top', color: '#38bdf8' },
          { id: 'B', x: -3, y: 0, label: 'B', labelPos: 'left', color: '#38bdf8' },
          { id: 'C', x: 3, y: 0, label: 'C', labelPos: 'right', color: '#38bdf8' },
        ],
        circles: [{ center: O, r: 3, stroke: '#22d3ee', strokeWidth: 2.2, label: `(${O})` }],
        polygons: [{ points: ['A', 'B', 'C'], fill: '#38bdf8', fillOpacity: 0.12, stroke: '#38bdf8' }],
        segments: [{ from: O, to: 'A', style: 'dashed', color: '#94a3b8' }],
        rightAngles: [{ vertex: 'A', p1: 'B', p2: 'C', color: '#fbbf24' }],
      };
    }
    return {
      title: `Đường tròn (${O}) và tam giác nội tiếp`,
      subtitle: 'Dựng tự động chuẩn hình học 2D từ mô tả của SynFox',
      subject: 'math',
      axes: { show: false, grid: true },
      points: [
        { id: O, x: 0, y: 0, label: O, labelPos: 'bottom', color: '#fbbf24' },
        { id: 'A', x: -1.8, y: 2.4, label: 'A', labelPos: 'top', color: '#38bdf8' },
        { id: 'B', x: -2.4, y: -1.8, label: 'B', labelPos: 'bl', color: '#38bdf8' },
        { id: 'C', x: 2.4, y: -1.8, label: 'C', labelPos: 'br', color: '#38bdf8' },
      ],
      circles: [{ center: O, r: 3, stroke: '#22d3ee', strokeWidth: 2.2, label: `(${O})` }],
      polygons: [{ points: ['A', 'B', 'C'], fill: '#38bdf8', fillOpacity: 0.12, stroke: '#38bdf8' }],
    };
  }

  // 4. Triangle + Altitude / Right Triangle
  if (/tam giác|triangle/i.test(txt)) {
    const triMatch = txt.match(/tam giác\s+(?:vuông\s+|cân\s+|đều\s+)?([A-Z]{3})/i);
    const letters = (triMatch?.[1] || 'ABC').toUpperCase().split('');
    const [A, B, C] = [letters[0] || 'A', letters[1] || 'B', letters[2] || 'C'];
    const isRight = /vuông|90\s*độ|right/i.test(txt);
    const hasAltitude = /đường cao|chân đường cao|altitude/i.test(txt);
    const H = 'H';

    if (isRight) {
      const points: DiagramPoint[] = [
        { id: A, x: 0, y: 3, label: A, labelPos: 'top', color: '#38bdf8' },
        { id: B, x: -2.25, y: 0, label: B, labelPos: 'bl', color: '#38bdf8' },
        { id: C, x: 4, y: 0, label: C, labelPos: 'br', color: '#38bdf8' },
      ];
      const segments: DiagramSegment[] = [];
      const rightAngles: DiagramRightAngle[] = [{ vertex: A, p1: B, p2: C, color: '#fbbf24' }];
      if (hasAltitude) {
        points.push({ id: H, x: 0, y: 0, label: H, labelPos: 'bottom', color: '#fbbf24' });
        segments.push({ from: A, to: H, style: 'dashed', color: '#fbbf24', label: 'h' });
        rightAngles.push({ vertex: H, p1: A, p2: C, color: '#fbbf24' });
      }
      return {
        title: `Tam giác ${A}${B}${C} vuông tại ${A}${hasAltitude ? `, đường cao ${A}${H}` : ''}`,
        subtitle: 'Dựng tự động chuẩn hình học 2D từ mô tả của SynFox',
        subject: 'math',
        axes: { show: false, grid: true },
        points,
        polygons: [{ points: [A, B, C], fill: '#38bdf8', fillOpacity: 0.14, stroke: '#38bdf8' }],
        segments,
        rightAngles,
      };
    }

    const points: DiagramPoint[] = [
      { id: A, x: -0.8, y: 3.2, label: A, labelPos: 'top', color: '#38bdf8' },
      { id: B, x: -2.5, y: 0, label: B, labelPos: 'bl', color: '#38bdf8' },
      { id: C, x: 3.2, y: 0, label: C, labelPos: 'br', color: '#38bdf8' },
    ];
    const segments: DiagramSegment[] = [];
    const rightAngles: DiagramRightAngle[] = [];
    if (hasAltitude) {
      points.push({ id: H, x: -0.8, y: 0, label: H, labelPos: 'bottom', color: '#fbbf24' });
      segments.push({ from: A, to: H, style: 'dashed', color: '#fbbf24', label: 'h' });
      rightAngles.push({ vertex: H, p1: A, p2: C, color: '#fbbf24' });
    }
    return {
      title: `Tam giác ${A}${B}${C}${hasAltitude ? ` và đường cao ${A}${H}` : ''}`,
      subtitle: 'Dựng tự động chuẩn hình học 2D từ mô tả của SynFox',
      subject: 'math',
      axes: { show: false, grid: true },
      points,
      polygons: [{ points: [A, B, C], fill: '#38bdf8', fillOpacity: 0.14, stroke: '#38bdf8' }],
      segments,
      rightAngles,
    };
  }

  // 5. Function Graph y = f(x)
  const fnMatch = txt.match(/(?:y|f\s*\(\s*x\s*\))\s*=\s*([^\n\]};,]+)/i);
  if (fnMatch) {
    const expr = fnMatch[1].trim();
    if (evaluateMathExpr(expr, 1) !== null || evaluateMathExpr(expr, 0) !== null) {
      return {
        title: `Đồ thị hàm số y = ${expr}`,
        subtitle: 'Dựng tự động trên hệ trục Oxy',
        subject: 'math',
        axes: { show: true, grid: true, xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
        functions: [{ expr, xMin: -5, xMax: 5, color: '#38bdf8', label: `y = ${expr}` }],
      };
    }
  }

  // 6. Physics Inclined Plane / Force Diagram
  if (/mặt phẳng nghiêng|trọng lực|phản lực|ma sát|inclined/i.test(txt)) {
    return {
      title: 'Phân tích lực trên mặt phẳng nghiêng',
      subtitle: 'Dựng tự động sơ đồ lực Vật lí 2D',
      subject: 'physics',
      axes: { show: false, grid: true },
      polygons: [
        { points: [[0, 0], [5.5, 0], [0, 3.2]], fill: '#334155', fillOpacity: 0.35, stroke: '#94a3b8' },
      ],
      points: [{ id: 'G', x: 2.2, y: 2.15, label: 'm', labelPos: 'tr', color: '#fbbf24' }],
      vectors: [
        { from: 'G', to: [2.2, 0.45], color: '#fb7185', label: 'P' },
        { from: 'G', to: [2.95, 3.45], color: '#38bdf8', label: 'N' },
        { from: 'G', to: [1.1, 2.79], color: '#34d399', label: 'Fms' },
      ],
    };
  }

  return null;
}

export function tryParseDiagramJson(
  raw: string,
  allowTextSynthesis = true
): { spec: Diagram2DSpec | null; synthesized?: boolean; error?: string } {
  const cleaned = stripJsonCommentsAndFences(raw);
  if (!cleaned) return { spec: null, error: 'Empty diagram payload' };

  const candidates: string[] = [cleaned];
  const balanced = extractBalancedJsonObject(cleaned);
  if (balanced && balanced !== cleaned) candidates.push(balanced);

  let lastErr = '';
  for (const cand of candidates) {
    try {
      const parsed = JSON.parse(cand);
      const norm = normalizeDiagramSpec(parsed);
      if (norm) return { spec: norm };
    } catch (err: any) {
      lastErr = err?.message || 'Invalid JSON syntax';
    }

    try {
      const repaired = repairLooseJson(cand);
      const parsed = JSON.parse(repaired);
      const norm = normalizeDiagramSpec(parsed);
      if (norm) return { spec: norm };
    } catch (err: any) {
      lastErr = err?.message || lastErr;
    }
  }

  if (allowTextSynthesis) {
    const synthesizedSpec = synthesizeSpecFromTextDiagram(raw);
    if (synthesizedSpec) {
      return { spec: synthesizedSpec, synthesized: true };
    }
  }

  return { spec: null, error: lastErr || 'Invalid JSON syntax' };
}

function buildSmoothSvgPath(pts: [number, number][]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  if (pts.length === 2) {
    return `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)} L ${pts[1][0].toFixed(2)} ${pts[1][1].toFixed(2)}`;
  }
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

const SUBJECT_BADGE: Record<Diagram2DSubject, { label: string; colorClass: string }> = {
  math: { label: 'HÌNH HỌC & ĐỒ THỊ 2D', colorClass: 'text-sky-300 border-sky-500/40 bg-sky-500/15' },
  physics: { label: 'MÔ PHỎNG VẬT LÍ 2D', colorClass: 'text-amber-300 border-amber-500/40 bg-amber-500/15' },
  chemistry: { label: 'SƠ ĐỒ & THÍ NGHIỆM HÓA 2D', colorClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15' },
  biology: { label: 'SƠ ĐỒ SINH HỌC 2D', colorClass: 'text-teal-300 border-teal-500/40 bg-teal-500/15' },
  cs: { label: 'CẤU TRÚC & THUẬT TOÁN 2D', colorClass: 'text-indigo-300 border-indigo-500/40 bg-indigo-500/15' },
  general: { label: 'MINH HỌA KHOA HỌC 2D', colorClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/15' },
};

// Safe SVG DOM-to-React converter (strips scripts & event handlers, never uses innerHTML)
const ALLOWED_SVG_TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'marker', 'lineargradient', 'radialgradient', 'stop', 'pattern', 'clippath'
]);

const ALLOWED_SVG_ATTRS: Record<string, string> = {
  viewbox: 'viewBox',
  width: 'width',
  height: 'height',
  d: 'd',
  cx: 'cx',
  cy: 'cy',
  r: 'r',
  rx: 'rx',
  ry: 'ry',
  x: 'x',
  y: 'y',
  x1: 'x1',
  y1: 'y1',
  x2: 'x2',
  y2: 'y2',
  dx: 'dx',
  dy: 'dy',
  points: 'points',
  fill: 'fill',
  'fill-opacity': 'fillOpacity',
  stroke: 'stroke',
  'stroke-width': 'strokeWidth',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  opacity: 'opacity',
  transform: 'transform',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'font-family': 'fontFamily',
  id: 'id',
  offset: 'offset',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'marker-end': 'markerEnd',
  'marker-start': 'markerStart',
  markerwidth: 'markerWidth',
  markerheight: 'markerHeight',
  refx: 'refX',
  refy: 'refY',
  orient: 'orient',
  preserveaspectratio: 'preserveAspectRatio',
  xmlns: 'xmlns',
};

function renderSafeSvgXmlNode(node: Element, key: string): React.ReactNode {
  const tag = node.tagName.toLowerCase();
  if (!ALLOWED_SVG_TAGS.has(tag)) return null;

  const props: Record<string, any> = { key };
  for (let i = 0; i < node.attributes.length; i++) {
    const attr = node.attributes[i];
    const lower = attr.name.toLowerCase();
    if (lower.startsWith('on')) continue;
    const reactKey = ALLOWED_SVG_ATTRS[lower];
    if (!reactKey) continue;
    if (/javascript:/i.test(attr.value)) continue;
    props[reactKey] = attr.value;
  }

  if (tag === 'svg') {
    props.className = 'w-full h-auto max-h-[380px] select-none';
    if (!props.viewBox) props.viewBox = '0 0 600 400';
  }

  const children: React.ReactNode[] = [];
  node.childNodes.forEach((child, idx) => {
    if (child.nodeType === Node.TEXT_NODE) {
      if (child.textContent) children.push(child.textContent);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const rendered = renderSafeSvgXmlNode(child as Element, `${key}-${idx}`);
      if (rendered !== null) children.push(rendered);
    }
  });

  const reactTag =
    tag === 'lineargradient'
      ? 'linearGradient'
      : tag === 'radialgradient'
      ? 'radialGradient'
      : tag === 'clippath'
      ? 'clipPath'
      : tag;

  return React.createElement(reactTag, props, children.length > 0 ? children : undefined);
}

export const SafeSvgBlock: React.FC<{ rawSvg: string; title?: string }> = ({ rawSvg, title }) => {
  const svgRef = useRef<HTMLDivElement>(null);
  const parsedTree = useMemo(() => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawSvg.trim(), 'image/svg+xml');
      const root = doc.documentElement;
      if (!root || root.tagName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
        return null;
      }
      return renderSafeSvgXmlNode(root, 'safe-svg-root');
    } catch {
      return null;
    }
  }, [rawSvg]);

  if (!parsedTree) {
    return (
      <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
        <code>{rawSvg}</code>
      </pre>
    );
  }

  return (
    <div className="my-2 rounded-xl border border-cyan-500/35 bg-[#060d1c] overflow-hidden shadow-lg">
      <div className="px-3 py-1.5 bg-[#0b152a] border-b border-slate-800 flex items-center justify-between text-[10px] font-mono text-cyan-300">
        <span className="font-bold uppercase tracking-wider">{title || 'HÌNH VẼ 2D TRỰC QUAN'}</span>
      </div>
      <div ref={svgRef} className="p-3 flex items-center justify-center bg-[#060d1c]">
        {parsedTree}
      </div>
    </div>
  );
};

export const Diagram2DBlock: React.FC<{
  rawJson: string;
  isStreaming?: boolean;
}> = ({ rawJson, isStreaming = false }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState<boolean | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ label: string; x: number; y: number } | null>(null);

  const parsed = useMemo(
    () => tryParseDiagramJson(rawJson, !isStreaming),
    [rawJson, isStreaming]
  );

  const resolved = useMemo(() => {
    const spec = parsed.spec;
    if (!spec) return null;

    // Build point lookup map (world coordinates: +x right, +y UP)
    const ptMap = new Map<string, [number, number]>();
    (spec.points || []).forEach((p, idx) => {
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
        const key = p.id || p.label || `P${idx}`;
        ptMap.set(key, [p.x, p.y]);
        if (p.label) ptMap.set(p.label, [p.x, p.y]);
      }
    });

    const resolveRef = (ref: PointRef | undefined): [number, number] | null => {
      if (!ref) return null;
      if (Array.isArray(ref) && ref.length >= 2 && Number.isFinite(ref[0]) && Number.isFinite(ref[1])) {
        return [ref[0], ref[1]];
      }
      if (typeof ref === 'string') {
        const found = ptMap.get(ref.trim());
        if (found) return found;
      }
      return null;
    };

    const axesCfg: DiagramAxes =
      typeof spec.axes === 'boolean'
        ? { show: spec.axes, grid: spec.axes, ticks: spec.axes }
        : spec.axes || {};

    // Collect world coordinates for bounding box
    const allX: number[] = [];
    const allY: number[] = [];
    const pushXY = (x: number, y: number) => {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        allX.push(x);
        allY.push(y);
      }
    };

    (spec.points || []).forEach((p) => pushXY(p.x, p.y));
    (spec.segments || []).forEach((s) => {
      const a = resolveRef(s.from);
      const b = resolveRef(s.to);
      if (a) pushXY(a[0], a[1]);
      if (b) pushXY(b[0], b[1]);
    });
    (spec.vectors || []).forEach((v) => {
      const a = resolveRef(v.from);
      const b = resolveRef(v.to);
      if (a) pushXY(a[0], a[1]);
      if (b) pushXY(b[0], b[1]);
    });
    (spec.polygons || []).forEach((pg) => {
      (pg.points || []).forEach((pr) => {
        const p = resolveRef(pr);
        if (p) pushXY(p[0], p[1]);
      });
    });
    (spec.circles || []).forEach((c) => {
      const ctr = resolveRef(c.center);
      if (ctr && Number.isFinite(c.r)) {
        pushXY(ctr[0] - c.r, ctr[1] - c.r);
        pushXY(ctr[0] + c.r, ctr[1] + c.r);
      }
    });
    (spec.curves || []).forEach((cv) => {
      (cv.points || []).forEach((pr) => {
        const p = resolveRef(pr);
        if (p) pushXY(p[0], p[1]);
      });
    });
    (spec.boxes || []).forEach((bx) => {
      if (Number.isFinite(bx.x) && Number.isFinite(bx.y) && Number.isFinite(bx.w) && Number.isFinite(bx.h)) {
        pushXY(bx.x - bx.w / 2, bx.y - bx.h / 2);
        pushXY(bx.x + bx.w / 2, bx.y + bx.h / 2);
      }
    });
    (spec.texts || []).forEach((t) => pushXY(t.x, t.y));

    if (axesCfg.xMin !== undefined && axesCfg.xMax !== undefined) {
      pushXY(axesCfg.xMin, 0);
      pushXY(axesCfg.xMax, 0);
    }
    if (axesCfg.yMin !== undefined && axesCfg.yMax !== undefined) {
      pushXY(0, axesCfg.yMin);
      pushXY(0, axesCfg.yMax);
    }

    // Sample functions to enrich bounds
    const baseMinX = axesCfg.xMin ?? (allX.length ? Math.min(...allX) : -5);
    const baseMaxX = axesCfg.xMax ?? (allX.length ? Math.max(...allX) : 5);
    const fnDomainMin = baseMinX === baseMaxX ? baseMinX - 4 : baseMinX;
    const fnDomainMax = baseMinX === baseMaxX ? baseMaxX + 4 : baseMaxX;

    const sampledFunctions = (spec.functions || []).map((fn) => {
      const x0 = fn.xMin ?? fnDomainMin;
      const x1 = fn.xMax ?? fnDomainMax;
      const steps = 160;
      const segments: [number, number][][] = [];
      let currentSeg: [number, number][] = [];
      let prevY: number | null = null;
      const maxJump = Math.max(8, Math.abs(x1 - x0) * 3.5);

      for (let i = 0; i <= steps; i++) {
        const xv = x0 + ((x1 - x0) * i) / steps;
        const yv = evaluateMathExpr(fn.expr, xv);
        if (yv === null || Math.abs(yv) > 1e4) {
          if (currentSeg.length >= 2) segments.push(currentSeg);
          currentSeg = [];
          prevY = null;
          continue;
        }
        if (prevY !== null && Math.abs(yv - prevY) > maxJump) {
          if (currentSeg.length >= 2) segments.push(currentSeg);
          currentSeg = [];
        }
        currentSeg.push([xv, yv]);
        prevY = yv;
        if (axesCfg.yMin === undefined && axesCfg.yMax === undefined && Math.abs(yv) <= 30) {
          pushXY(xv, yv);
        } else {
          pushXY(xv, 0);
        }
      }
      if (currentSeg.length >= 2) segments.push(currentSeg);
      return { fn, segments };
    });

    if (allX.length === 0) {
      allX.push(-5, 5);
      allY.push(-4, 4);
    }

    let minX = axesCfg.xMin ?? Math.min(...allX);
    let maxX = axesCfg.xMax ?? Math.max(...allX);
    let minY = axesCfg.yMin ?? Math.min(...allY);
    let maxY = axesCfg.yMax ?? Math.max(...allY);

    if (axesCfg.show) {
      minX = Math.min(minX, -0.5);
      maxX = Math.max(maxX, 0.5);
      minY = Math.min(minY, -0.5);
      maxY = Math.max(maxY, 0.5);
    }

    const spanX = Math.max(2, maxX - minX);
    const spanY = Math.max(2, maxY - minY);
    const padX = spanX * 0.18;
    const padY = spanY * 0.2;

    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    // Normalize scale into a virtual 640x440 SVG coordinate frame preserving 1:1 geometric aspect ratio
    const vbWidth = 640;
    const vbHeight = 440;
    const worldW = maxX - minX;
    const worldH = maxY - minY;
    const baseScale = Math.min((vbWidth - 48) / worldW, (vbHeight - 48) / worldH);
    const scale = baseScale * zoom;
    const centerWorldX = (minX + maxX) / 2;
    const centerWorldY = (minY + maxY) / 2;

    // World (+y UP) -> SVG (+y DOWN)
    const toSvg = (wx: number, wy: number): [number, number] => [
      vbWidth / 2 + (wx - centerWorldX) * scale,
      vbHeight / 2 - (wy - centerWorldY) * scale,
    ];

    const worldLengthToSvg = (r: number) => r * scale;

    // Grid spacing step
    const rawStep = Math.max(worldW, worldH) / 9;
    const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(0.01, rawStep))));
    const norm = rawStep / pow10;
    const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * pow10;

    return {
      spec,
      resolveRef,
      axesCfg,
      sampledFunctions,
      minX,
      maxX,
      minY,
      maxY,
      vbWidth,
      vbHeight,
      scale,
      toSvg,
      worldLengthToSvg,
      gridStep: step,
    };
  }, [parsed.spec, zoom]);

  if (isStreaming && !parsed.spec) {
    return (
      <div className="my-2.5 rounded-xl border border-cyan-500/35 bg-[#081226] p-4 flex items-center gap-3 text-xs text-cyan-200">
        <Compass className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
        <span className="font-semibold">SynFox đang dựng hình vẽ 2D trực quan theo đề bài...</span>
      </div>
    );
  }

  if (!parsed.spec || !resolved) {
    const descriptionLines = rawJson
      .split('\n')
      .map((l) => l.trim().replace(/^\[(.+)\]$/, '$1').trim())
      .filter(Boolean);

    return (
      <div className="my-2.5 rounded-xl border border-cyan-500/35 bg-[#081226] overflow-hidden shadow-md">
        <div className="px-3 py-1.5 bg-[#0b152b] border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-bold text-cyan-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>MÔ TẢ HÌNH MINH HỌA 2D</span>
          </div>
        </div>
        <div className="p-3 space-y-1.5 text-xs text-slate-200">
          {descriptionLines.length > 0 ? (
            descriptionLines.map((line, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-0.5 min-w-[18px] h-[18px] rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{line}</span>
              </div>
            ))
          ) : (
            <pre className="p-2 rounded bg-slate-950/80 text-[10px] font-mono text-slate-300 overflow-x-auto">
              <code>{rawJson}</code>
            </pre>
          )}
        </div>
      </div>
    );
  }

  const {
    spec,
    resolveRef,
    axesCfg,
    sampledFunctions,
    minX,
    maxX,
    minY,
    maxY,
    vbWidth,
    vbHeight,
    toSvg,
    worldLengthToSvg,
    gridStep,
  } = resolved;

  const gridVisible = showGrid !== null ? showGrid : axesCfg.grid ?? Boolean(axesCfg.show || (spec.functions && spec.functions.length > 0));
  const axesVisible = Boolean(axesCfg.show || (spec.functions && spec.functions.length > 0));
  const badge = SUBJECT_BADGE[spec.subject || 'general'] || SUBJECT_BADGE.general;

  // Grid line positions
  const gridXs: number[] = [];
  const gridYs: number[] = [];
  if (gridVisible && gridStep > 0) {
    const startX = Math.floor(minX / gridStep) * gridStep;
    const endX = Math.ceil(maxX / gridStep) * gridStep;
    for (let x = startX; x <= endX + gridStep * 0.01; x += gridStep) {
      if (gridXs.length < 40) gridXs.push(Number(x.toFixed(4)));
    }
    const startY = Math.floor(minY / gridStep) * gridStep;
    const endY = Math.ceil(maxY / gridStep) * gridStep;
    for (let y = startY; y <= endY + gridStep * 0.01; y += gridStep) {
      if (gridYs.length < 40) gridYs.push(Number(y.toFixed(4)));
    }
  }

  const [originSvgX, originSvgY] = toSvg(0, 0);

  // Collect unique colors for vector arrowheads
  const arrowColors = Array.from(
    new Set([
      '#38bdf8',
      '#f59e0b',
      '#fb7185',
      '#34d399',
      '#a78bfa',
      '#f8fafc',
      ...(spec.vectors || []).map((v) => v.color || '#f59e0b'),
      ...(spec.curves || []).map((c) => c.stroke || '#38bdf8'),
    ])
  );

  const colorMarkerId = (hex: string) => `arrow_${hex.replace(/[^a-zA-Z0-9]/g, '')}`;

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const str = serializer.serializeToString(svgRef.current);
    const blob = new Blob([str], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(spec.title || 'synapse-diagram-2d').replace(/\s+/g, '_').toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const img = new Image();
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 880;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#060d1c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${(spec.title || 'synapse-diagram-2d').replace(/\s+/g, '_').toLowerCase()}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const renderSvgCanvas = (isModal: boolean) => (
    <svg
      ref={isModal ? undefined : svgRef}
      viewBox={`0 0 ${vbWidth} ${vbHeight}`}
      className={`w-full ${isModal ? 'max-h-[75vh]' : 'max-h-[380px]'} h-auto select-none block`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {arrowColors.map((col) => (
          <marker
            key={col}
            id={colorMarkerId(col)}
            markerWidth="9"
            markerHeight="9"
            refX="7.5"
            refY="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 4.5 L 0 8 z" fill={col} />
          </marker>
        ))}
      </defs>

      {/* Dark engineering blueprint backdrop */}
      <rect x="0" y="0" width={vbWidth} height={vbHeight} fill="#060d1c" />

      {/* Blueprint grid */}
      {gridVisible && (
        <g>
          {gridXs.map((gx) => {
            const [sx] = toSvg(gx, 0);
            return (
              <line
                key={`gx-${gx}`}
                x1={sx}
                y1={0}
                x2={sx}
                y2={vbHeight}
                stroke={Math.abs(gx) < 1e-6 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(148, 163, 184, 0.11)'}
                strokeWidth="1"
              />
            );
          })}
          {gridYs.map((gy) => {
            const [, sy] = toSvg(0, gy);
            return (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={sy}
                x2={vbWidth}
                y2={sy}
                stroke={Math.abs(gy) < 1e-6 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(148, 163, 184, 0.11)'}
                strokeWidth="1"
              />
            );
          })}
        </g>
      )}

      {/* Coordinate Axes */}
      {axesVisible && (
        <g>
          <line
            x1={16}
            y1={originSvgY}
            x2={vbWidth - 16}
            y2={originSvgY}
            stroke="#64748b"
            strokeWidth="1.5"
            markerEnd={`url(#${colorMarkerId('#38bdf8')})`}
          />
          <line
            x1={originSvgX}
            y1={vbHeight - 16}
            x2={originSvgX}
            y2={16}
            stroke="#64748b"
            strokeWidth="1.5"
            markerEnd={`url(#${colorMarkerId('#38bdf8')})`}
          />
          <text x={vbWidth - 26} y={originSvgY - 10} fill="#94a3b8" fontSize="13" fontWeight="700" fontFamily="monospace">
            {axesCfg.xLabel || 'x'}
          </text>
          <text x={originSvgX + 10} y={26} fill="#94a3b8" fontSize="13" fontWeight="700" fontFamily="monospace">
            {axesCfg.yLabel || 'y'}
          </text>
          <text x={originSvgX - 14} y={originSvgY + 15} fill="#94a3b8" fontSize="12" fontWeight="700" fontFamily="monospace">
            O
          </text>
          {(axesCfg.ticks ?? true) && (
            <g>
              {gridXs
                .filter((gx) => Math.abs(gx) > 1e-4)
                .map((gx) => {
                  const [sx] = toSvg(gx, 0);
                  if (sx < 28 || sx > vbWidth - 36) return null;
                  return (
                    <g key={`tx-${gx}`}>
                      <line x1={sx} y1={originSvgY - 3} x2={sx} y2={originSvgY + 3} stroke="#94a3b8" strokeWidth="1" />
                      <text x={sx} y={originSvgY + 15} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                        {Number.isInteger(gx) ? gx : gx.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
              {gridYs
                .filter((gy) => Math.abs(gy) > 1e-4)
                .map((gy) => {
                  const [, sy] = toSvg(0, gy);
                  if (sy < 32 || sy > vbHeight - 24) return null;
                  return (
                    <g key={`ty-${gy}`}>
                      <line x1={originSvgX - 3} y1={sy} x2={originSvgX + 3} y2={sy} stroke="#94a3b8" strokeWidth="1" />
                      <text x={originSvgX - 8} y={sy + 3} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                        {Number.isInteger(gy) ? gy : gy.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
            </g>
          )}
        </g>
      )}

      {/* Polygons */}
      {(spec.polygons || []).map((pg, idx) => {
        const pts = (pg.points || [])
          .map((pr) => resolveRef(pr))
          .filter((p): p is [number, number] => Boolean(p))
          .map(([wx, wy]) => toSvg(wx, wy));
        if (pts.length < 3) return null;
        const ptsAttr = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
        const cx = pts.reduce((acc, p) => acc + p[0], 0) / pts.length;
        const cy = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
        return (
          <g key={`pg-${idx}`}>
            <polygon
              points={ptsAttr}
              fill={pg.fill || '#38bdf8'}
              fillOpacity={pg.fillOpacity ?? 0.14}
              stroke={pg.stroke || '#38bdf8'}
              strokeWidth={pg.strokeWidth ?? 2}
              strokeDasharray={pg.dashed ? '6 4' : undefined}
              strokeLinejoin="round"
            />
            {pg.label && (
              <text x={cx} y={cy} textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="600">
                {pg.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Circles */}
      {(spec.circles || []).map((c, idx) => {
        const ctr = resolveRef(c.center);
        if (!ctr || !Number.isFinite(c.r)) return null;
        const [sx, sy] = toSvg(ctr[0], ctr[1]);
        const sr = worldLengthToSvg(c.r);
        return (
          <g key={`cir-${idx}`}>
            <circle
              cx={sx}
              cy={sy}
              r={sr}
              fill={c.fill || 'transparent'}
              fillOpacity={c.fillOpacity ?? 0.12}
              stroke={c.stroke || '#22d3ee'}
              strokeWidth={c.strokeWidth ?? 2}
              strokeDasharray={c.dashed ? '6 4' : undefined}
            />
            {c.label && (
              <text x={sx + sr * 0.72} y={sy - sr * 0.72} fill={c.stroke || '#67e8f9'} fontSize="11.5" fontWeight="700">
                {c.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Angle Arcs */}
      {(spec.arcs || []).map((arc, idx) => {
        const ctr = resolveRef(arc.center);
        if (!ctr || !Number.isFinite(arc.r)) return null;
        const [cx, cy] = toSvg(ctr[0], ctr[1]);
        const rPx = worldLengthToSvg(arc.r);
        const a1 = (arc.startDeg * Math.PI) / 180;
        const a2 = (arc.endDeg * Math.PI) / 180;
        const x1 = cx + rPx * Math.cos(a1);
        const y1 = cy - rPx * Math.sin(a1);
        const x2 = cx + rPx * Math.cos(a2);
        const y2 = cy - rPx * Math.sin(a2);
        let diff = ((arc.endDeg - arc.startDeg) % 360 + 360) % 360;
        if (diff === 0) diff = 90;
        const largeArc = diff > 180 ? 1 : 0;
        const sweep = 0; // CCW in SVG y-down corresponds to sweepFlag=0
        const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 ${largeArc} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        const midRad = ((arc.startDeg + diff / 2) * Math.PI) / 180;
        const lx = cx + (rPx + 14) * Math.cos(midRad);
        const ly = cy - (rPx + 14) * Math.sin(midRad);
        return (
          <g key={`arc-${idx}`}>
            <path
              d={d}
              fill={arc.fill || 'none'}
              fillOpacity={arc.fillOpacity ?? 0.15}
              stroke={arc.stroke || '#fbbf24'}
              strokeWidth={arc.strokeWidth ?? 1.8}
            />
            {arc.label && (
              <text x={lx} y={ly + 4} textAnchor="middle" fill={arc.stroke || '#fde68a'} fontSize="11.5" fontWeight="700">
                {arc.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Right Angle Square Symbols */}
      {(spec.rightAngles || []).map((ra, idx) => {
        const v = resolveRef(ra.vertex);
        const p1 = resolveRef(ra.p1);
        const p2 = resolveRef(ra.p2);
        if (!v || !p1 || !p2) return null;
        const [vx, vy] = toSvg(v[0], v[1]);
        const [x1, y1] = toSvg(p1[0], p1[1]);
        const [x2, y2] = toSvg(p2[0], p2[1]);
        const len1 = Math.hypot(x1 - vx, y1 - vy) || 1;
        const len2 = Math.hypot(x2 - vx, y2 - vy) || 1;
        const sz = ra.size ?? 13;
        const u1x = ((x1 - vx) / len1) * sz;
        const u1y = ((y1 - vy) / len1) * sz;
        const u2x = ((x2 - vx) / len2) * sz;
        const u2y = ((y2 - vy) / len2) * sz;
        const pts = `${(vx + u1x).toFixed(1)},${(vy + u1y).toFixed(1)} ${(vx + u1x + u2x).toFixed(1)},${(vy + u1y + u2y).toFixed(1)} ${(vx + u2x).toFixed(1)},${(vy + u2y).toFixed(1)}`;
        return (
          <polyline
            key={`ra-${idx}`}
            points={pts}
            fill="none"
            stroke={ra.color || '#fbbf24'}
            strokeWidth="1.8"
          />
        );
      })}

      {/* Functions y = f(x) */}
      {sampledFunctions.map(({ fn, segments }, fIdx) => {
        const strokeColor = fn.color || (fIdx === 0 ? '#38bdf8' : fIdx === 1 ? '#fb7185' : '#34d399');
        const allPaths = segments.map((seg, sIdx) => {
          const svgPts = seg.map(([wx, wy]) => toSvg(wx, wy));
          const d = svgPts
            .map(([sx, sy], k) => `${k === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={`fn-${fIdx}-${sIdx}`}
              d={d}
              fill="none"
              stroke={strokeColor}
              strokeWidth={fn.strokeWidth ?? 2.4}
              strokeDasharray={fn.dashed ? '6 4' : undefined}
              strokeLinecap="round"
            />
          );
        });
        const lastSeg = segments[segments.length - 1];
        const anchorPt = lastSeg ? lastSeg[Math.floor(lastSeg.length * 0.78)] : null;
        const anchorSvg = anchorPt ? toSvg(anchorPt[0], anchorPt[1]) : null;
        return (
          <g key={`fng-${fIdx}`}>
            {allPaths}
            {fn.label && anchorSvg && (
              <text
                x={Math.min(vbWidth - 45, Math.max(40, anchorSvg[0] + 8))}
                y={Math.min(vbHeight - 16, Math.max(20, anchorSvg[1] - 8))}
                fill={strokeColor}
                fontSize="12"
                fontWeight="700"
              >
                {fn.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Boxes / Apparatus / Nodes */}
      {(spec.boxes || []).map((bx, idx) => {
        const [cx, cy] = toSvg(bx.x, bx.y);
        const w = Math.max(24, worldLengthToSvg(bx.w));
        const h = Math.max(18, worldLengthToSvg(bx.h));
        const stroke = bx.stroke || '#38bdf8';
        const fill = bx.fill || 'rgba(15, 23, 42, 0.85)';
        const textColor = bx.textColor || '#f8fafc';
        const x0 = cx - w / 2;
        const y0 = cy - h / 2;

        return (
          <g key={`bx-${idx}`}>
            {bx.shape === 'ellipse' ? (
              <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} fill={fill} stroke={stroke} strokeWidth="2" />
            ) : bx.shape === 'diamond' ? (
              <polygon
                points={`${cx},${y0} ${cx + w / 2},${cy} ${cx},${y0 + h} ${x0},${cy}`}
                fill={fill}
                stroke={stroke}
                strokeWidth="2"
              />
            ) : bx.shape === 'beaker' ? (
              <path
                d={`M ${x0 - 4} ${y0} L ${x0} ${y0 + 6} L ${x0} ${y0 + h - 8} Q ${x0} ${y0 + h} ${x0 + 8} ${y0 + h} L ${x0 + w - 8} ${y0 + h} Q ${x0 + w} ${y0 + h} ${x0 + w} ${y0 + h - 8} L ${x0 + w} ${y0 + 6} L ${x0 + w + 4} ${y0}`}
                fill={fill}
                stroke={stroke}
                strokeWidth="2.2"
              />
            ) : (
              <rect
                x={x0}
                y={y0}
                width={w}
                height={h}
                rx={bx.shape === 'rounded' ? 10 : 4}
                fill={fill}
                stroke={stroke}
                strokeWidth="2"
              />
            )}
            {bx.label && (
              <text
                x={cx}
                y={bx.sublabel ? cy - 3 : cy + 4}
                textAnchor="middle"
                fill={textColor}
                fontSize="12"
                fontWeight="700"
              >
                {bx.label}
              </text>
            )}
            {bx.sublabel && (
              <text x={cx} y={cy + 12} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                {bx.sublabel}
              </text>
            )}
          </g>
        );
      })}

      {/* Smooth / Polyline Curves */}
      {(spec.curves || []).map((cv, idx) => {
        const pts = (cv.points || [])
          .map((pr) => resolveRef(pr))
          .filter((p): p is [number, number] => Boolean(p))
          .map(([wx, wy]) => toSvg(wx, wy));
        if (pts.length < 2) return null;
        const stroke = cv.stroke || '#38bdf8';
        const d = cv.smooth
          ? buildSmoothSvgPath(pts)
          : pts.map(([sx, sy], k) => `${k === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`).join(' ');
        const midPt = pts[Math.floor(pts.length / 2)];
        return (
          <g key={`cv-${idx}`}>
            <path
              d={d}
              fill={cv.fill || 'none'}
              fillOpacity={cv.fillOpacity ?? 0.16}
              stroke={stroke}
              strokeWidth={cv.strokeWidth ?? 2.2}
              strokeDasharray={cv.dashed ? '6 4' : undefined}
              markerEnd={cv.arrowEnd ? `url(#${colorMarkerId(stroke)})` : undefined}
              markerStart={cv.arrowStart ? `url(#${colorMarkerId(stroke)})` : undefined}
            />
            {cv.label && (
              <text x={midPt[0] + 6} y={midPt[1] - 8} fill={stroke} fontSize="11.5" fontWeight="700">
                {cv.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Segments */}
      {(spec.segments || []).map((seg, idx) => {
        const a = resolveRef(seg.from);
        const b = resolveRef(seg.to);
        if (!a || !b) return null;
        const [x1, y1] = toSvg(a[0], a[1]);
        const [x2, y2] = toSvg(b[0], b[1]);
        const stroke = seg.color || '#e2e8f0';
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const ticks = seg.tickMarks || 0;

        return (
          <g key={`seg-${idx}`}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={seg.width ?? 2.1}
              strokeDasharray={
                seg.style === 'dashed' ? '7 5' : seg.style === 'dotted' ? '2 4' : undefined
              }
              strokeLinecap="round"
            />
            {ticks > 0 &&
              Array.from({ length: ticks }).map((_, tIdx) => {
                const offsetAlong = (tIdx - (ticks - 1) / 2) * 5;
                const tx = mx + (dx / len) * offsetAlong;
                const ty = my + (dy / len) * offsetAlong;
                return (
                  <line
                    key={tIdx}
                    x1={tx - nx * 5}
                    y1={ty - ny * 5}
                    x2={tx + nx * 5}
                    y2={ty + ny * 5}
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                  />
                );
              })}
            {seg.label && (
              <text
                x={mx + nx * 13}
                y={my + ny * 13 + 4}
                textAnchor="middle"
                fill={stroke === '#e2e8f0' ? '#cbd5e1' : stroke}
                fontSize="11.5"
                fontWeight="700"
              >
                {seg.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Vectors */}
      {(spec.vectors || []).map((vec, idx) => {
        const a = resolveRef(vec.from);
        const b = resolveRef(vec.to);
        if (!a || !b) return null;
        const [x1, y1] = toSvg(a[0], a[1]);
        const [x2, y2] = toSvg(b[0], b[1]);
        const stroke = vec.color || '#f59e0b';
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        return (
          <g key={`vec-${idx}`}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={vec.width ?? 2.4}
              strokeDasharray={vec.dashed ? '6 4' : undefined}
              markerEnd={`url(#${colorMarkerId(stroke)})`}
              strokeLinecap="round"
            />
            {vec.label && (
              <text
                x={mx + nx * 14}
                y={my + ny * 14 + 4}
                textAnchor="middle"
                fill={stroke}
                fontSize="12"
                fontWeight="800"
              >
                {vec.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Standalone Text Annotations */}
      {(spec.texts || []).map((tx, idx) => {
        const [sx, sy] = toSvg(tx.x, tx.y);
        return (
          <text
            key={`tx-${idx}`}
            x={sx}
            y={sy}
            textAnchor={tx.align === 'left' ? 'start' : tx.align === 'right' ? 'end' : 'middle'}
            fill={tx.color || '#e2e8f0'}
            fontSize={tx.size ?? 12}
            fontWeight={tx.bold ? '700' : '500'}
          >
            {tx.text}
          </text>
        );
      })}

      {/* Vertices / Key Points */}
      {(spec.points || []).map((pt, idx) => {
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
        const [sx, sy] = toSvg(pt.x, pt.y);
        const col = pt.color || '#38bdf8';
        const r = pt.radius ?? 4.2;
        let ox = pt.dx ?? 0;
        let oy = pt.dy ?? -11;
        if (pt.labelPos === 'bottom') {
          ox = 0;
          oy = 16;
        } else if (pt.labelPos === 'left') {
          ox = -14;
          oy = 4;
        } else if (pt.labelPos === 'right') {
          ox = 14;
          oy = 4;
        } else if (pt.labelPos === 'tl') {
          ox = -12;
          oy = -10;
        } else if (pt.labelPos === 'tr') {
          ox = 12;
          oy = -10;
        } else if (pt.labelPos === 'bl') {
          ox = -12;
          oy = 15;
        } else if (pt.labelPos === 'br') {
          ox = 12;
          oy = 15;
        }
        return (
          <g
            key={`pt-${idx}`}
            className="cursor-crosshair"
            onMouseEnter={() =>
              setHoverInfo({
                label: pt.label || pt.id || `P${idx}`,
                x: pt.x,
                y: pt.y,
              })
            }
            onMouseLeave={() => setHoverInfo(null)}
          >
            <circle cx={sx} cy={sy} r={r + 5} fill="transparent" />
            <circle
              cx={sx}
              cy={sy}
              r={r}
              fill={pt.hollow ? '#060d1c' : col}
              stroke={pt.hollow ? col : '#0f172a'}
              strokeWidth="1.6"
            />
            {pt.label && (
              <text
                x={sx + ox}
                y={sy + oy}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12.5"
                fontWeight="800"
              >
                {pt.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );

  const renderCard = (isModal: boolean) => (
    <div
      className={`rounded-xl border border-cyan-500/40 bg-[#070f21] overflow-hidden shadow-[0_14px_38px_-12px_rgba(6,182,212,0.28)] ${
        isModal ? 'w-full max-w-5xl' : 'my-2.5'
      }`}
    >
      {/* Header Bar */}
      <div className="px-3 py-2 bg-[#0b152b] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`px-1.5 py-0.5 rounded border font-mono text-[9.5px] font-extrabold uppercase tracking-wider shrink-0 ${badge.colorClass}`}>
            {badge.label}
          </span>
          <span className="text-xs font-bold text-white truncate">
            {spec.title || 'Hình vẽ 2D minh họa trực quan'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !(g ?? gridVisible))}
            className={`p-1.5 rounded-md border text-[11px] cursor-pointer transition-colors ${
              gridVisible
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Bật/Tắt lưới tọa độ"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            title="Phóng lớn"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 cursor-pointer"
              title="Đặt lại tỉ lệ 100%"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPng}
            className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
            title="Tải ảnh PNG độ phân giải cao"
          >
            <Download className="w-3 h-3" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-cyan-300 cursor-pointer hidden sm:inline-flex"
            title="Tải vector SVG"
          >
            SVG
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
            title={isModal ? 'Đóng phóng to' : 'Phóng to hình vẽ'}
          >
            {isModal ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* SVG Viewport */}
      <div className="relative bg-[#060d1c]">
        {renderSvgCanvas(isModal)}
        {hoverInfo && (
          <div className="absolute bottom-2 left-2.5 px-2 py-1 rounded-md bg-slate-900/95 border border-cyan-500/40 font-mono text-[10.5px] text-cyan-200 pointer-events-none">
            {hoverInfo.label} ({Number(hoverInfo.x.toFixed(2))}, {Number(hoverInfo.y.toFixed(2))})
          </div>
        )}
      </div>

      {spec.subtitle && (
        <div className="px-3 py-1.5 bg-[#091225] border-t border-slate-800/90 text-[11px] text-slate-300">
          {spec.subtitle}
        </div>
      )}
    </div>
  );

  return (
    <>
      {renderCard(false)}
      {expanded && (
        <div
          className="fixed inset-0 z-[260] bg-slate-950/92 p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setExpanded(false)}
        >
          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {renderCard(true)}
          </div>
        </div>
      )}
    </>
  );
};
