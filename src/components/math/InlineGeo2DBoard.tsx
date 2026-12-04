import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Grid,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
  Ruler,
  Slash,
  Trash2,
  Undo2
} from 'lucide-react';
import { MathFormula } from '../common/MathRenderer';

export type Geo2DShapeId =
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'isosceles_trapezoid'
  | 'regular_hexagon'
  | 'equilateral_triangle'
  | 'right_triangle'
  | 'isosceles_triangle'
  | 'triangle_concurrency'
  | 'symmetry_figure'
  | 'segment_midpoint'
  | 'angle_bisector'
  | 'parallel_transversal'
  | 'thales_similarity'
  | 'circle_basic'
  | 'solid_net_2d';

export interface Geo2DHandlePoint {
  id: string;
  label: string;
  x: number;
  y: number;
  color?: string;
}

export interface CustomSegmentItem {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label1: string;
  label2: string;
  color: string;
  showMidpoint?: boolean;
}

export interface StampedPolygonItem {
  id: string;
  kind: Geo2DShapeId;
  points: { x: number; y: number; label: string }[];
  color: string;
  isCircle?: boolean;
  radiusPx?: number;
}

export interface Geo2DMetric {
  label: string;
  value: string;
  unit?: string;
}

interface InlineGeo2DBoardProps {
  initialShape: Geo2DShapeId;
  stepIndex: number;
  totalSteps: number;
  lessonId: string;
  titleOverride?: string;
  onOpenSim2D?: () => void;
}

interface ShapeMeta {
  id: Geo2DShapeId;
  shortLabel: string;
  title: string;
  formula: string;
  hint: string;
}

export const GEO_SHAPE_CATALOG: ShapeMeta[] = [
  {
    id: 'square',
    shortLabel: 'H. Vuông',
    title: 'Hình Vuông ABCD · 4 Cạnh Bằng Nhau & 2 Đường Chéo Vuông Góc',
    formula: 'C = 4a,\\quad S = a^2,\\quad AC = BD = a\\sqrt{2}',
    hint: 'Kéo góc hoặc kéo thanh cạnh a để co giãn kích thước hình vuông; bật Đường chéo & Đối xứng để quan sát 4 trục.'
  },
  {
    id: 'rectangle',
    shortLabel: 'H. Chữ nhật',
    title: 'Hình Chữ Nhật ABCD · 4 Góc Vuông & 2 Đường Chéo Bằng Nhau',
    formula: 'C = 2(a + b),\\quad S = a\\cdot b,\\quad AC = BD = \\sqrt{a^2 + b^2}',
    hint: 'Kéo đỉnh hoặc cạnh phải/trên để thay đổi chiều dài a và chiều rộng b trực tiếp trên bảng.'
  },
  {
    id: 'rhombus',
    shortLabel: 'H. Thoi',
    title: 'Hình Thoi ABCD · 4 Cạnh Bằng Nhau & Hai Đường Chéo Vuông Góc',
    formula: 'C = 4a,\\quad S = \\frac{1}{2} d_1 \\cdot d_2,\\quad AC \\perp BD',
    hint: 'Kéo đỉnh A/C hoặc B/D để thay đổi hai đường chéo d₁, d₂ và quan sát góc vuông tại tâm O.'
  },
  {
    id: 'parallelogram',
    shortLabel: 'H. Bình hành',
    title: 'Hình Bình Hành ABCD · Cạnh Đối Song Song & Đường Cao AH',
    formula: 'C = 2(a + b),\\quad S = a \\cdot h',
    hint: 'Kéo đỉnh B để chỉnh độ nghiêng góc α hoặc kéo đỉnh A để thay đổi chiều cao h.'
  },
  {
    id: 'isosceles_trapezoid',
    shortLabel: 'H. Thang cân',
    title: 'Hình Thang Cân ABCD (AB // CD) · Hai Cạnh Bên & Đường Chéo Bằng Nhau',
    formula: 'S = \\frac{(a + b)\\cdot h}{2},\\quad AD = BC,\\quad AC = BD',
    hint: 'Kéo đỉnh B hoặc C để thay đổi đáy nhỏ a, đáy lớn b và chiều cao h cân xứng qua trục đối xứng.'
  },
  {
    id: 'regular_hexagon',
    shortLabel: 'Lục giác đều',
    title: 'Lục Giác Đều ABCDEF · 6 Tam Giác Đều & Góc Trong 120°',
    formula: 'C = 6a,\\quad \\widehat{A}=120^\\circ,\\quad S = 6\\cdot \\frac{a^2\\sqrt{3}}{4}',
    hint: 'Kéo đỉnh A để phóng to/thu nhỏ lục giác đều; bật Đường chéo để thấy 6 tam giác đều ghép thành.'
  },
  {
    id: 'equilateral_triangle',
    shortLabel: 'Δ Đều',
    title: 'Tam Giác Đều ABC · 3 Cạnh Bằng Nhau & 3 Góc 60°',
    formula: 'AB = BC = CA = a,\\quad \\widehat{A}=\\widehat{B}=\\widehat{C}=60^\\circ,\\quad S = \\frac{a^2\\sqrt{3}}{4}',
    hint: 'Kéo đỉnh A hoặc thanh cạnh a để đổi kích thước tam giác đều và quan sát 3 trục đối xứng.'
  },
  {
    id: 'right_triangle',
    shortLabel: 'Δ Vuông',
    title: 'Tam Giác Vuông ABC · Định Lí Pythagore & Đường Cao AH',
    formula: 'a^2 = b^2 + c^2,\\quad a\\cdot h = b\\cdot c,\\quad S = \\frac{1}{2}bc',
    hint: 'Kéo đỉnh B (trên) hoặc C (phải) để thay đổi hai cạnh góc vuông AB, AC và kiểm tra a² = b² + c².'
  },
  {
    id: 'isosceles_triangle',
    shortLabel: 'Δ Cân',
    title: 'Tam Giác Cân ABC (AB = AC) · Hai Góc Ở Đáy Bằng Nhau',
    formula: 'AB = AC,\\quad \\widehat{B} = \\widehat{C},\\quad AM \\perp BC',
    hint: 'Kéo đỉnh A lên xuống để đổi chiều cao cân hoặc kéo B, C để đổi đáy BC.'
  },
  {
    id: 'triangle_concurrency',
    shortLabel: '4 Đường Δ',
    title: 'Tam Giác ABC & 4 Điểm Đồng Quy (Trọng tâm G, Trực tâm H, Nội tiếp I, Ngoại tiếp O)',
    formula: 'AG = \\frac{2}{3}AM,\\quad |AB - AC| < BC < AB + AC',
    hint: 'Kéo tự do 3 đỉnh A, B, C để quan sát Trọng tâm G, Trực tâm H, Tâm nội tiếp I và Tâm ngoại tiếp O di chuyển.'
  },
  {
    id: 'symmetry_figure',
    shortLabel: 'Đối xứng',
    title: 'Hình Có Trục Đối Xứng d & Tâm Đối Xứng O',
    formula: 'M \\xleftrightarrow{\\text{Trục } d} M\',\\qquad M \\xleftrightarrow{\\text{Tâm } O} M\'\'',
    hint: 'Kéo điểm M màu xanh để quan sát điểm ảnh M\' đối xứng qua trục d và qua tâm O ngay lập tức.'
  },
  {
    id: 'segment_midpoint',
    shortLabel: 'Đoạn + M',
    title: 'Điểm, Đoạn Thẳng AB & Trung Điểm M',
    formula: 'MA = MB = \\frac{AB}{2},\\quad M \\text{ nằm giữa } A \\text{ và } B',
    hint: 'Kéo thả 2 đầu mút A, B để thay đổi độ dài đoạn thẳng AB; trung điểm M luôn tự động chia đôi chính xác.'
  },
  {
    id: 'angle_bisector',
    shortLabel: 'Góc + P.giác',
    title: 'Góc xOy (Nhọn · Vuông · Tù · Bẹt) & Tia Phân Giác Oz',
    formula: '\\widehat{xOz} = \\widehat{zOy} = \\frac{1}{2}\\widehat{xOy}',
    hint: 'Kéo đầu mút tia Oy để xoay góc từ 15° đến 180°; tia phân giác Oz luôn chia đôi góc chính xác.'
  },
  {
    id: 'parallel_transversal',
    shortLabel: 'Song song a//b',
    title: 'Hai Đường Song Song a // b & Cát Tuyến (So Le Trong · Đồng Vị)',
    formula: 'a \\parallel b \\implies \\widehat{A_{\\text{slt}}} = \\widehat{B_{\\text{slt}}},\\quad \\widehat{A} + \\widehat{B_{\\text{tcp}}} = 180^\\circ',
    hint: 'Kéo điểm P₁ hoặc P₂ trên đường cắt màu vàng để kiểm chứng cặp góc so le trong và đồng vị luôn bằng nhau.'
  },
  {
    id: 'thales_similarity',
    shortLabel: 'Thalès Δ',
    title: 'Định Lí Thalès (MN // BC) & Tam Giác Đồng Dạng ΔAMN ∽ ΔABC',
    formula: '\\frac{AM}{AB} = \\frac{AN}{AC} = \\frac{MN}{BC} = k,\\quad \\frac{S_{\\triangle AMN}}{S_{\\triangle ABC}} = k^2',
    hint: 'Kéo đỉnh A, B, C hoặc trượt điểm M dọc cạnh AB để kiểm tra tỉ số Thalès và tỉ số diện tích k².'
  },
  {
    id: 'circle_basic',
    shortLabel: 'Đường tròn',
    title: 'Đường Tròn (O; R), Đường Kính, Dây Cung & Góc Nội Tiếp',
    formula: 'C = 2\\pi R,\\quad S = \\pi R^2,\\quad \\widehat{AOB} = 2\\widehat{ACB}',
    hint: 'Kéo điểm R để thay đổi bán kính đường tròn hoặc kéo điểm C chạy trên đường tròn để đo góc nội tiếp.'
  },
  {
    id: 'solid_net_2d',
    shortLabel: 'Khai triển khối',
    title: 'Khai Triển 2D Các Hình Khối (Hộp Chữ Nhật · Lập Phương · Lăng Trụ · Chóp Đều)',
    formula: 'S_{xq\\text{ lăng trụ}} = C_{\\text{đáy}}\\cdot h,\\quad S_{xq\\text{ chóp}} = p_{\\text{đáy}}\\cdot d',
    hint: 'Chọn loại khối (Hộp, Lăng trụ tam giác, Chóp tứ giác đều) và kéo độ dài cạnh a, chiều cao h để xem bản trải phẳng 2D.'
  }
];

const PX_PER_CM = 34; // 34px = 1.0 cm, 17px = 0.5 cm grid

function pxToCm(px: number): number {
  return px / PX_PER_CM;
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function drawPolygonWithEdgeLabels(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number; label: string }[],
  strokeColor: string,
  fillColor: string,
  showMeasurements: boolean,
  dashedIndices: number[] = []
) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (pts.length >= 3) ctx.closePath();
  if (pts.length >= 3) ctx.fill();

  for (let i = 0; i < (pts.length >= 3 ? pts.length : pts.length - 1); i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    ctx.beginPath();
    if (dashedIndices.includes(i)) ctx.setLineDash([5, 4]);
    else ctx.setLineDash([]);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    if (showMeasurements) {
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const lenCm = pxToCm(dist(p1, p2));
      const nx = -(p2.y - p1.y);
      const ny = p2.x - p1.x;
      const nLen = Math.hypot(nx, ny) || 1;
      const offX = (nx / nLen) * 14;
      const offY = (ny / nLen) * 14;
      ctx.setLineDash([]);
      ctx.font = 'bold 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const txt = `${lenCm.toFixed(1)} cm`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(7, 11, 24, 0.85)';
      ctx.fillRect(mx + offX - tw / 2 - 4, my + offY - 8, tw + 8, 15);
      ctx.fillStyle = '#93c5fd';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, mx + offX, my + offY);
    }
  }
  ctx.restore();
}

function drawRightAngleAt(
  ctx: CanvasRenderingContext2D,
  v: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  size = 12,
  color = '#10b981'
) {
  const d1 = dist(v, p1) || 1;
  const d2 = dist(v, p2) || 1;
  const u1x = ((p1.x - v.x) / d1) * size;
  const u1y = ((p1.y - v.y) / d1) * size;
  const u2x = ((p2.x - v.x) / d2) * size;
  const u2y = ((p2.y - v.y) / d2) * size;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(v.x + u1x, v.y + u1y);
  ctx.lineTo(v.x + u1x + u2x, v.y + u1y + u2y);
  ctx.lineTo(v.x + u2x, v.y + u2y);
  ctx.stroke();
  ctx.restore();
}

function buildStampPolygonPoints(kind: Geo2DShapeId, cx: number, cy: number): StampedPolygonItem {
  const uid = `stamp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  switch (kind) {
    case 'square': {
      const s = 102; // 3.0 cm
      return {
        id: uid,
        kind,
        color: '#6366f1',
        points: [
          { x: cx - s / 2, y: cy - s / 2, label: 'A' },
          { x: cx + s / 2, y: cy - s / 2, label: 'B' },
          { x: cx + s / 2, y: cy + s / 2, label: 'C' },
          { x: cx - s / 2, y: cy + s / 2, label: 'D' }
        ]
      };
    }
    case 'rectangle': {
      const w = 153; // 4.5 cm
      const h = 95;
      return {
        id: uid,
        kind,
        color: '#38bdf8',
        points: [
          { x: cx - w / 2, y: cy - h / 2, label: 'A' },
          { x: cx + w / 2, y: cy - h / 2, label: 'B' },
          { x: cx + w / 2, y: cy + h / 2, label: 'C' },
          { x: cx - w / 2, y: cy + h / 2, label: 'D' }
        ]
      };
    }
    case 'rhombus': {
      const rx = 85;
      const ry = 55;
      return {
        id: uid,
        kind,
        color: '#f59e0b',
        points: [
          { x: cx, y: cy - ry, label: 'A' },
          { x: cx + rx, y: cy, label: 'B' },
          { x: cx, y: cy + ry, label: 'C' },
          { x: cx - rx, y: cy, label: 'D' }
        ]
      };
    }
    case 'parallelogram': {
      return {
        id: uid,
        kind,
        color: '#10b981',
        points: [
          { x: cx - 50, y: cy - 45, label: 'A' },
          { x: cx + 80, y: cy - 45, label: 'B' },
          { x: cx + 45, y: cy + 45, label: 'C' },
          { x: cx - 85, y: cy + 45, label: 'D' }
        ]
      };
    }
    case 'isosceles_trapezoid': {
      return {
        id: uid,
        kind,
        color: '#a855f7',
        points: [
          { x: cx - 48, y: cy - 48, label: 'A' },
          { x: cx + 48, y: cy - 48, label: 'B' },
          { x: cx + 92, y: cy + 48, label: 'C' },
          { x: cx - 92, y: cy + 48, label: 'D' }
        ]
      };
    }
    case 'regular_hexagon': {
      const r = 74;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const ang = (-Math.PI / 2) + (i * Math.PI) / 3;
        return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang), label: String.fromCharCode(65 + i) };
      });
      return { id: uid, kind, color: '#ec4899', points: pts };
    }
    case 'right_triangle': {
      return {
        id: uid,
        kind,
        color: '#6366f1',
        points: [
          { x: cx - 68, y: cy - 60, label: 'B' },
          { x: cx - 68, y: cy + 50, label: 'A' },
          { x: cx + 78, y: cy + 50, label: 'C' }
        ]
      };
    }
    case 'circle_basic': {
      return {
        id: uid,
        kind,
        color: '#38bdf8',
        isCircle: true,
        radiusPx: 68,
        points: [
          { x: cx, y: cy, label: 'O' },
          { x: cx + 68, y: cy, label: 'R' }
        ]
      };
    }
    default: {
      // equilateral_triangle
      const r = 76;
      return {
        id: uid,
        kind: 'equilateral_triangle',
        color: '#10b981',
        points: [
          { x: cx, y: cy - r * 0.88, label: 'A' },
          { x: cx - r * 0.86, y: cy + r * 0.58, label: 'B' },
          { x: cx + r * 0.86, y: cy + r * 0.58, label: 'C' }
        ]
      };
    }
  }
}

export const InlineGeo2DBoard: React.FC<InlineGeo2DBoardProps> = ({
  initialShape,
  stepIndex,
  totalSteps,
  lessonId,
  titleOverride,
  onOpenSim2D
}) => {
  const [activeShape, setActiveShape] = useState<Geo2DShapeId>(initialShape);
  const [interactionMode, setInteractionMode] = useState<'shape' | 'draw_segment'>('shape');

  // Parametric dimensions (cm / deg / ratio) synced with canvas dragging
  const [sideA, setSideA] = useState<number>(4.0);
  const [sideB, setSideB] = useState<number>(3.0);
  const [heightH, setHeightH] = useState<number>(3.0);
  const [angleDeg, setAngleDeg] = useState<number>(60);
  const [thalesK, setThalesK] = useState<number>(0.55);
  const [netKind, setNetKind] = useState<'box' | 'cube' | 'prism_tri' | 'pyramid_tri' | 'pyramid_sq'>('box');
  const [netOpenPct, setNetOpenPct] = useState<number>(100);

  // Overlays & Tools
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [snapGrid, setSnapGrid] = useState<boolean>(true);
  const [showDiagonals, setShowDiagonals] = useState<boolean>(true);
  const [showSymmetry, setShowSymmetry] = useState<boolean>(
    initialShape === 'symmetry_figure' || initialShape === 'square' || initialShape === 'rhombus' || initialShape === 'isosceles_trapezoid' || initialShape === 'regular_hexagon'
  );
  const [showAltitude, setShowAltitude] = useState<boolean>(true);
  const [showMeasurements, setShowMeasurements] = useState<boolean>(true);
  const [showProtractor, setShowProtractor] = useState<boolean>(initialShape === 'angle_bisector');
  const [protractorState, setProtractorState] = useState({ x: 250, y: 170, rotation: 0 });
  const [concurrencyFlags, setConcurrencyFlags] = useState({
    centroid: true,
    orthocenter: false,
    incenter: false,
    circumcenter: false
  });

  // Freehand / Drag-draw custom segments & stamped shapes
  const [customSegments, setCustomSegments] = useState<CustomSegmentItem[]>([]);
  const [stampedPolygons, setStampedPolygons] = useState<StampedPolygonItem[]>([]);
  const [draftSegment, setDraftSegment] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [undoStack, setUndoStack] = useState<{ segs: CustomSegmentItem[]; stamps: StampedPolygonItem[] }[]>([]);

  // Dragging handles for free shapes (triangle_concurrency, symmetry_figure, parallel_transversal, etc.)
  const [freeTriPts, setFreeTriPts] = useState<Geo2DHandlePoint[]>([
    { id: 'A', label: 'A', x: 270, y: 55 },
    { id: 'B', label: 'B', x: 145, y: 245 },
    { id: 'C', label: 'C', x: 425, y: 235 }
  ]);
  const [symPointM, setSymPointM] = useState<{ x: number; y: number }>({ x: 180, y: 110 });
  const [transversalPts, setTransversalPts] = useState<{ p1: { x: number; y: number }; p2: { x: number; y: number } }>({
    p1: { x: 235, y: 85 },
    p2: { x: 345, y: 215 }
  });
  const [circleCPos, setCircleCPos] = useState<number>(Math.PI * 1.12);

  // Drag state
  const dragRef = useRef<{
    type:
      | 'none'
      | 'draw_seg'
      | 'protractor_move'
      | 'protractor_rot'
      | 'shape_handle'
      | 'stamped_pt'
      | 'custom_seg_end';
    handleId?: string;
    stampIdx?: number;
    ptIdx?: number;
    segId?: string;
    segEnd?: 1 | 2;
  }>({ type: 'none' });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 580, h: 300 });
  const [metrics, setMetrics] = useState<Geo2DMetric[]>([]);

  // Reset when lesson / step changes
  useEffect(() => {
    setActiveShape(initialShape);
    setSideA(initialShape === 'rectangle' ? 4.5 : initialShape === 'isosceles_trapezoid' ? 2.8 : 3.8);
    setSideB(initialShape === 'isosceles_trapezoid' ? 5.2 : 2.8);
    setHeightH(2.8);
    setAngleDeg(initialShape === 'angle_bisector' ? 60 : initialShape === 'parallelogram' ? 65 : 60);
    setThalesK(0.55);
    setShowSymmetry(
      initialShape === 'symmetry_figure' ||
        initialShape === 'square' ||
        initialShape === 'rhombus' ||
        initialShape === 'isosceles_trapezoid' ||
        initialShape === 'regular_hexagon'
    );
    setShowProtractor(initialShape === 'angle_bisector');
    setCustomSegments([]);
    setStampedPolygons([]);
    setUndoStack([]);
    setInteractionMode('shape');
    if (lessonId.includes('7-b6') || lessonId.includes('8-b5')) {
      setNetKind(lessonId.includes('8-b5') ? 'pyramid_sq' : 'box');
    }
  }, [initialShape, lessonId, stepIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const activeMeta = useMemo(
    () => GEO_SHAPE_CATALOG.find((s) => s.id === activeShape) || GEO_SHAPE_CATALOG[0],
    [activeShape]
  );

  // Compute current shape vertices & handle positions for rendering + hit testing
  const computedShapeData = useMemo(() => {
    const w = canvasSize.w;
    const h = canvasSize.h;
    const cx = w * 0.5;
    const cy = h * 0.52;
    const aPx = sideA * PX_PER_CM;
    const bPx = sideB * PX_PER_CM;
    const hPx = heightH * PX_PER_CM;

    let polyPts: Geo2DHandlePoint[] = [];
    const handles: Geo2DHandlePoint[] = [];

    switch (activeShape) {
      case 'square': {
        const s = Math.min(aPx, Math.min(w, h) * 0.72);
        polyPts = [
          { id: 'A', label: 'A', x: cx - s / 2, y: cy - s / 2 },
          { id: 'B', label: 'B', x: cx + s / 2, y: cy - s / 2 },
          { id: 'C', label: 'C', x: cx + s / 2, y: cy + s / 2 },
          { id: 'D', label: 'D', x: cx - s / 2, y: cy + s / 2 }
        ];
        handles.push(
          { id: 'resize_a', label: '↔ a', x: cx + s / 2, y: cy, color: '#fbbf24' },
          { id: 'B', label: 'B', x: cx + s / 2, y: cy - s / 2, color: '#38bdf8' }
        );
        break;
      }
      case 'rectangle': {
        const rw = Math.min(aPx, w * 0.78);
        const rh = Math.min(bPx, h * 0.72);
        polyPts = [
          { id: 'A', label: 'A', x: cx - rw / 2, y: cy - rh / 2 },
          { id: 'B', label: 'B', x: cx + rw / 2, y: cy - rh / 2 },
          { id: 'C', label: 'C', x: cx + rw / 2, y: cy + rh / 2 },
          { id: 'D', label: 'D', x: cx - rw / 2, y: cy + rh / 2 }
        ];
        handles.push(
          { id: 'resize_a', label: '↔ a', x: cx + rw / 2, y: cy, color: '#fbbf24' },
          { id: 'resize_b', label: '↕ b', x: cx, y: cy - rh / 2, color: '#10b981' },
          { id: 'B', label: 'B', x: cx + rw / 2, y: cy - rh / 2, color: '#38bdf8' }
        );
        break;
      }
      case 'rhombus': {
        const d1 = Math.min(aPx * 1.4, w * 0.76);
        const d2 = Math.min(bPx * 1.25, h * 0.74);
        polyPts = [
          { id: 'A', label: 'A', x: cx, y: cy - d2 / 2 },
          { id: 'B', label: 'B', x: cx + d1 / 2, y: cy },
          { id: 'C', label: 'C', x: cx, y: cy + d2 / 2 },
          { id: 'D', label: 'D', x: cx - d1 / 2, y: cy }
        ];
        handles.push(
          { id: 'B', label: 'B (d₁)', x: cx + d1 / 2, y: cy, color: '#fbbf24' },
          { id: 'A', label: 'A (d₂)', x: cx, y: cy - d2 / 2, color: '#10b981' }
        );
        break;
      }
      case 'parallelogram': {
        const base = Math.min(aPx, w * 0.65);
        const hh = Math.min(hPx, h * 0.66);
        const rad = (Math.max(30, Math.min(135, angleDeg)) * Math.PI) / 180;
        const dx = hh / Math.tan(rad);
        const left = cx - base / 2 - dx * 0.5;
        polyPts = [
          { id: 'A', label: 'A', x: left + dx, y: cy - hh / 2 },
          { id: 'B', label: 'B', x: left + dx + base, y: cy - hh / 2 },
          { id: 'C', label: 'C', x: left + base, y: cy + hh / 2 },
          { id: 'D', label: 'D', x: left, y: cy + hh / 2 }
        ];
        handles.push(
          { id: 'A', label: 'A (α, h)', x: polyPts[0].x, y: polyPts[0].y, color: '#fbbf24' },
          { id: 'resize_a', label: '↔ a', x: polyPts[1].x, y: (polyPts[1].y + polyPts[2].y) / 2, color: '#38bdf8' }
        );
        break;
      }
      case 'isosceles_trapezoid': {
        const topW = Math.min(aPx, w * 0.55);
        const botW = Math.max(topW + 30, Math.min(bPx, w * 0.78));
        const hh = Math.min(hPx, h * 0.68);
        polyPts = [
          { id: 'A', label: 'A', x: cx - topW / 2, y: cy - hh / 2 },
          { id: 'B', label: 'B', x: cx + topW / 2, y: cy - hh / 2 },
          { id: 'C', label: 'C', x: cx + botW / 2, y: cy + hh / 2 },
          { id: 'D', label: 'D', x: cx - botW / 2, y: cy + hh / 2 }
        ];
        handles.push(
          { id: 'B', label: 'B (đáy nhỏ)', x: polyPts[1].x, y: polyPts[1].y, color: '#fbbf24' },
          { id: 'C', label: 'C (đáy lớn)', x: polyPts[2].x, y: polyPts[2].y, color: '#10b981' }
        );
        break;
      }
      case 'regular_hexagon': {
        const rad = Math.min(aPx * 0.85, Math.min(w, h) * 0.37);
        polyPts = Array.from({ length: 6 }, (_, i) => {
          const ang = (-Math.PI / 2) + (i * Math.PI) / 3;
          return {
            id: String.fromCharCode(65 + i),
            label: String.fromCharCode(65 + i),
            x: cx + rad * Math.cos(ang),
            y: cy + rad * Math.sin(ang)
          };
        });
        handles.push({ id: 'hex_r', label: 'A (cạnh a)', x: polyPts[0].x, y: polyPts[0].y, color: '#fbbf24' });
        break;
      }
      case 'equilateral_triangle': {
        const s = Math.min(aPx * 1.15, Math.min(w * 0.72, h * 0.82));
        const th = (s * Math.sqrt(3)) / 2;
        polyPts = [
          { id: 'A', label: 'A', x: cx, y: cy - th * 0.56 },
          { id: 'B', label: 'B', x: cx - s / 2, y: cy + th * 0.44 },
          { id: 'C', label: 'C', x: cx + s / 2, y: cy + th * 0.44 }
        ];
        handles.push({ id: 'tri_eq', label: 'C (cạnh a)', x: polyPts[2].x, y: polyPts[2].y, color: '#fbbf24' });
        break;
      }
      case 'right_triangle': {
        const cLen = Math.min(aPx, w * 0.68);
        const bLen = Math.min(bPx, h * 0.68);
        const ax = cx - cLen * 0.45;
        const ay = cy + bLen * 0.48;
        polyPts = [
          { id: 'A', label: 'A (90°)', x: ax, y: ay },
          { id: 'B', label: 'B', x: ax, y: ay - bLen },
          { id: 'C', label: 'C', x: ax + cLen, y: ay }
        ];
        handles.push(
          { id: 'B', label: 'B', x: polyPts[1].x, y: polyPts[1].y, color: '#fbbf24' },
          { id: 'C', label: 'C', x: polyPts[2].x, y: polyPts[2].y, color: '#10b981' }
        );
        break;
      }
      case 'isosceles_triangle': {
        const base = Math.min(aPx, w * 0.72);
        const hh = Math.min(hPx, h * 0.72);
        polyPts = [
          { id: 'A', label: 'A', x: cx, y: cy - hh * 0.55 },
          { id: 'B', label: 'B', x: cx - base / 2, y: cy + hh * 0.45 },
          { id: 'C', label: 'C', x: cx + base / 2, y: cy + hh * 0.45 }
        ];
        handles.push(
          { id: 'A', label: 'A (cao h)', x: polyPts[0].x, y: polyPts[0].y, color: '#fbbf24' },
          { id: 'C', label: 'C (đáy a)', x: polyPts[2].x, y: polyPts[2].y, color: '#10b981' }
        );
        break;
      }
      case 'triangle_concurrency': {
        polyPts = freeTriPts;
        freeTriPts.forEach((pt) => handles.push({ ...pt, color: '#38bdf8' }));
        break;
      }
      case 'segment_midpoint': {
        const segLen = Math.min(aPx * 1.4, w * 0.78);
        const rad = ((angleDeg - 60) * 0.5 * Math.PI) / 180;
        const ax = cx - (segLen / 2) * Math.cos(rad);
        const ay = cy - (segLen / 2) * Math.sin(rad);
        const bx = cx + (segLen / 2) * Math.cos(rad);
        const by = cy + (segLen / 2) * Math.sin(rad);
        polyPts = [
          { id: 'A', label: 'A', x: ax, y: ay },
          { id: 'B', label: 'B', x: bx, y: by }
        ];
        handles.push(
          { id: 'A', label: 'A', x: ax, y: ay, color: '#38bdf8' },
          { id: 'B', label: 'B', x: bx, y: by, color: '#fbbf24' }
        );
        break;
      }
      case 'angle_bisector': {
        const ox = cx - w * 0.16;
        const oy = cy + h * 0.24;
        const arm = Math.min(aPx * 1.25, Math.min(w * 0.52, h * 0.65));
        const rad = (-angleDeg * Math.PI) / 180;
        polyPts = [
          { id: 'O', label: 'O', x: ox, y: oy },
          { id: 'X', label: 'x', x: ox + arm, y: oy },
          { id: 'Y', label: 'y', x: ox + arm * Math.cos(rad), y: oy + arm * Math.sin(rad) }
        ];
        handles.push({ id: 'Y', label: 'y (xoay góc)', x: polyPts[2].x, y: polyPts[2].y, color: '#fbbf24' });
        break;
      }
      case 'parallel_transversal': {
        handles.push(
          { id: 'P1', label: 'P₁', x: transversalPts.p1.x, y: transversalPts.p1.y, color: '#fbbf24' },
          { id: 'P2', label: 'P₂', x: transversalPts.p2.x, y: transversalPts.p2.y, color: '#fbbf24' }
        );
        break;
      }
      case 'thales_similarity': {
        const A = freeTriPts[0];
        const B = freeTriPts[1];
        const C = freeTriPts[2];
        const M = { x: A.x + (B.x - A.x) * thalesK, y: A.y + (B.y - A.y) * thalesK };
        polyPts = [A, B, C];
        handles.push(
          { id: 'M', label: 'M (trượt)', x: M.x, y: M.y, color: '#10b981' },
          { id: 'A', label: 'A', x: A.x, y: A.y, color: '#38bdf8' },
          { id: 'B', label: 'B', x: B.x, y: B.y, color: '#38bdf8' },
          { id: 'C', label: 'C', x: C.x, y: C.y, color: '#38bdf8' }
        );
        break;
      }
      case 'circle_basic': {
        const R = Math.min(aPx * 0.85, Math.min(w, h) * 0.34);
        handles.push(
          { id: 'R_pt', label: 'R', x: cx + R, y: cy, color: '#fbbf24' },
          { id: 'C_pt', label: 'C', x: cx + R * Math.cos(circleCPos), y: cy + R * Math.sin(circleCPos), color: '#10b981' }
        );
        break;
      }
      case 'symmetry_figure': {
        handles.push({ id: 'M_sym', label: 'M', x: symPointM.x, y: symPointM.y, color: '#10b981' });
        break;
      }
      default:
        break;
    }

    return { polyPts, handles, cx, cy, w, h };
  }, [activeShape, canvasSize, sideA, sideB, heightH, angleDeg, thalesK, freeTriPts, transversalPts, circleCPos, symPointM]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = rect.width;
    const h = rect.height;
    const { polyPts, handles, cx, cy } = computedShapeData;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background & Blueprint 0.5 cm Grid
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, w, h);
    if (showGrid) {
      const subStep = PX_PER_CM / 2; // 0.5 cm
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = subStep; gx < w; gx += subStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = subStep; gy < h; gy += subStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.17)';
      for (let gx = PX_PER_CM; gx < w; gx += PX_PER_CM) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = PX_PER_CM; gy < h; gy += PX_PER_CM) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
    }

    const nextMetrics: Geo2DMetric[] = [];

    // 2. Render active pre-drawn interactive shape
    if (activeShape === 'square' && polyPts.length === 4) {
      const [A, B, C, D] = polyPts;
      const aCm = pxToCm(dist(A, B));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#6366f1', 'rgba(99, 102, 241, 0.16)', showMeasurements);
      drawRightAngleAt(ctx, A, B, D);
      drawRightAngleAt(ctx, B, A, C);
      drawRightAngleAt(ctx, C, B, D);
      drawRightAngleAt(ctx, D, A, C);

      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();
        drawRightAngleAt(ctx, { x: cx, y: cy }, A, B, 9, '#fbbf24');
      }
      if (showSymmetry) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 1.4;
        [
          [cx, A.y - 18, cx, C.y + 18],
          [A.x - 18, cy, B.x + 18, cy],
          [A.x - 12, A.y - 12, C.x + 12, C.y + 12],
          [B.x + 12, B.y - 12, D.x - 12, D.y + 12]
        ].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        });
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Cạnh hình vuông (a)', value: aCm.toFixed(2), unit: 'cm' },
        { label: 'Đường chéo AC = BD', value: (aCm * Math.SQRT2).toFixed(2), unit: 'cm' },
        { label: 'Chu vi C · Diện tích S', value: `${(4 * aCm).toFixed(1)} cm · ${(aCm * aCm).toFixed(2)}`, unit: 'cm²' }
      );
    } else if (activeShape === 'rectangle' && polyPts.length === 4) {
      const [A, B, C, D] = polyPts;
      const aCm = pxToCm(dist(A, B));
      const bCm = pxToCm(dist(B, C));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#38bdf8', 'rgba(56, 189, 248, 0.14)', showMeasurements);
      drawRightAngleAt(ctx, A, B, D);
      drawRightAngleAt(ctx, B, A, C);
      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();
      }
      if (showSymmetry) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, A.y - 16);
        ctx.lineTo(cx, C.y + 16);
        ctx.moveTo(A.x - 16, cy);
        ctx.lineTo(B.x + 16, cy);
        ctx.stroke();
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Chiều dài a × Rộng b', value: `${aCm.toFixed(1)} × ${bCm.toFixed(1)}`, unit: 'cm' },
        { label: 'Đường chéo AC = BD', value: Math.hypot(aCm, bCm).toFixed(2), unit: 'cm' },
        { label: 'Chu vi C · Diện tích S', value: `${(2 * (aCm + bCm)).toFixed(1)} cm · ${(aCm * bCm).toFixed(2)}`, unit: 'cm²' }
      );
    } else if (activeShape === 'rhombus' && polyPts.length === 4) {
      const [A, B, C, D] = polyPts;
      const sideCm = pxToCm(dist(A, B));
      const d1Cm = pxToCm(dist(B, D));
      const d2Cm = pxToCm(dist(A, C));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#f59e0b', 'rgba(245, 158, 11, 0.14)', showMeasurements);
      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();
        drawRightAngleAt(ctx, { x: cx, y: cy }, A, B, 10, '#10b981');
      }
      nextMetrics.push(
        { label: 'Cạnh hình thoi (a)', value: sideCm.toFixed(2), unit: 'cm' },
        { label: 'Hai đường chéo d₁ ⊥ d₂', value: `${d1Cm.toFixed(1)} · ${d2Cm.toFixed(1)}`, unit: 'cm' },
        { label: 'Diện tích S = ½·d₁·d₂', value: (0.5 * d1Cm * d2Cm).toFixed(2), unit: 'cm²' }
      );
    } else if (activeShape === 'parallelogram' && polyPts.length === 4) {
      const [A, B, C, D] = polyPts;
      const aCm = pxToCm(dist(D, C));
      const bCm = pxToCm(dist(A, D));
      const hCm = pxToCm(Math.abs(D.y - A.y));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#10b981', 'rgba(16, 185, 129, 0.14)', showMeasurements);
      if (showAltitude) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(A.x, D.y);
        ctx.stroke();
        ctx.restore();
        drawRightAngleAt(ctx, { x: A.x, y: D.y }, A, C, 9, '#fbbf24');
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10.5px ui-monospace, monospace';
        ctx.fillText(`h=${hCm.toFixed(1)}cm`, A.x + 6, (A.y + D.y) / 2);
      }
      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Hai cạnh kề a, b', value: `${aCm.toFixed(1)} · ${bCm.toFixed(1)}`, unit: 'cm' },
        { label: 'Chiều cao h · Chu vi C', value: `${hCm.toFixed(1)} · ${(2 * (aCm + bCm)).toFixed(1)}`, unit: 'cm' },
        { label: 'Diện tích S = a·h', value: (aCm * hCm).toFixed(2), unit: 'cm²' }
      );
    } else if (activeShape === 'isosceles_trapezoid' && polyPts.length === 4) {
      const [A, B, C, D] = polyPts;
      const topCm = pxToCm(dist(A, B));
      const botCm = pxToCm(dist(D, C));
      const hCm = pxToCm(Math.abs(D.y - A.y));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#a855f7', 'rgba(168, 85, 247, 0.14)', showMeasurements);
      if (showAltitude) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(A.x, D.y);
        ctx.stroke();
        ctx.restore();
        drawRightAngleAt(ctx, { x: A.x, y: D.y }, A, C, 9, '#fbbf24');
      }
      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();
      }
      if (showSymmetry) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, A.y - 16);
        ctx.lineTo(cx, D.y + 16);
        ctx.stroke();
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Đáy nhỏ a · Đáy lớn b', value: `${topCm.toFixed(1)} · ${botCm.toFixed(1)}`, unit: 'cm' },
        { label: 'Chiều cao h · Đ. chéo AC', value: `${hCm.toFixed(1)} · ${pxToCm(dist(A, C)).toFixed(1)}`, unit: 'cm' },
        { label: 'Diện tích S = (a+b)h/2', value: (((topCm + botCm) * hCm) / 2).toFixed(2), unit: 'cm²' }
      );
    } else if (activeShape === 'regular_hexagon' && polyPts.length === 6) {
      const aCm = pxToCm(dist(polyPts[0], polyPts[1]));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#ec4899', 'rgba(236, 72, 153, 0.14)', showMeasurements);
      if (showDiagonals) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(polyPts[i].x, polyPts[i].y);
          ctx.lineTo(polyPts[i + 3].x, polyPts[i + 3].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (showSymmetry) {
        ctx.save();
        ctx.setLineDash([2, 4]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 3; i++) {
          const m1x = (polyPts[i].x + polyPts[(i + 1) % 6].x) / 2;
          const m1y = (polyPts[i].y + polyPts[(i + 1) % 6].y) / 2;
          const m2x = (polyPts[i + 3].x + polyPts[(i + 4) % 6].x) / 2;
          const m2y = (polyPts[i + 3].y + polyPts[(i + 4) % 6].y) / 2;
          ctx.beginPath();
          ctx.moveTo(m1x, m1y);
          ctx.lineTo(m2x, m2y);
          ctx.stroke();
        }
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Cạnh lục giác đều (a)', value: aCm.toFixed(2), unit: 'cm' },
        { label: 'Góc trong · Đ. chéo chính', value: `120° · ${(2 * aCm).toFixed(1)}`, unit: 'cm' },
        { label: 'Chu vi C · Diện tích S', value: `${(6 * aCm).toFixed(1)} cm · ${((3 * Math.sqrt(3) * aCm * aCm) / 2).toFixed(2)}`, unit: 'cm²' }
      );
    } else if (activeShape === 'equilateral_triangle' && polyPts.length === 3) {
      const [A, B, C] = polyPts;
      const aCm = pxToCm(dist(B, C));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#10b981', 'rgba(16, 185, 129, 0.15)', showMeasurements);
      if (showSymmetry || showAltitude) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        [
          [A, B, C],
          [B, A, C],
          [C, A, B]
        ].forEach(([V, P1, P2]) => {
          ctx.beginPath();
          ctx.moveTo(V.x, V.y);
          ctx.lineTo((P1.x + P2.x) / 2, (P1.y + P2.y) / 2);
          ctx.stroke();
        });
        ctx.restore();
      }
      nextMetrics.push(
        { label: 'Cạnh tam giác đều (a)', value: aCm.toFixed(2), unit: 'cm' },
        { label: 'Ba góc bằng nhau', value: '60° · 60° · 60°' },
        { label: 'Diện tích S = a²√3/4', value: ((aCm * aCm * Math.sqrt(3)) / 4).toFixed(2), unit: 'cm²' }
      );
    } else if (activeShape === 'right_triangle' && polyPts.length === 3) {
      const [A, B, C] = polyPts;
      const cCm = pxToCm(dist(A, B));
      const bCm = pxToCm(dist(A, C));
      const aCm = Math.hypot(bCm, cCm);
      drawPolygonWithEdgeLabels(ctx, polyPts, '#6366f1', 'rgba(99, 102, 241, 0.16)', showMeasurements);
      drawRightAngleAt(ctx, A, B, C, 12, '#10b981');

      // Altitude AH
      const k = (cCm * cCm) / Math.max(0.001, aCm * aCm);
      const hx = B.x + (C.x - B.x) * k;
      const hy = B.y + (C.y - B.y) * k;
      const hCm = (bCm * cCm) / Math.max(0.001, aCm);
      if (showAltitude) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10.5px ui-monospace, monospace';
        ctx.fillText(`H (h=${hCm.toFixed(2)})`, hx + 6, hy - 6);
      }
      nextMetrics.push(
        { label: 'Cạnh góc vuông (b, c)', value: `${bCm.toFixed(1)} · ${cCm.toFixed(1)}`, unit: 'cm' },
        { label: 'Cạnh huyền a = √(b²+c²)', value: aCm.toFixed(2), unit: 'cm' },
        { label: 'Đường cao h · Diện tích S', value: `${hCm.toFixed(2)} cm · ${(0.5 * bCm * cCm).toFixed(2)}`, unit: 'cm²' }
      );
    } else if (activeShape === 'isosceles_triangle' && polyPts.length === 3) {
      const [A, B, C] = polyPts;
      const sideCm = pxToCm(dist(A, B));
      const baseCm = pxToCm(dist(B, C));
      const hCm = pxToCm(Math.abs(B.y - A.y));
      drawPolygonWithEdgeLabels(ctx, polyPts, '#38bdf8', 'rgba(56, 189, 248, 0.15)', showMeasurements);
      if (showAltitude) {
        const mx = (B.x + C.x) / 2;
        const my = (B.y + C.y) / 2;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.restore();
        drawRightAngleAt(ctx, { x: mx, y: my }, A, C, 9, '#fbbf24');
      }
      const baseAngle = (Math.atan2(hCm, baseCm / 2) * 180) / Math.PI;
      nextMetrics.push(
        { label: 'Cạnh bên AB = AC', value: sideCm.toFixed(2), unit: 'cm' },
        { label: 'Góc ở đáy B = C', value: baseAngle.toFixed(1), unit: '°' },
        { label: 'Đáy BC · Diện tích S', value: `${baseCm.toFixed(1)} cm · ${(0.5 * baseCm * hCm).toFixed(2)}`, unit: 'cm²' }
      );
    } else if (activeShape === 'triangle_concurrency' && polyPts.length === 3) {
      const [A, B, C] = polyPts;
      drawPolygonWithEdgeLabels(ctx, polyPts, '#6366f1', 'rgba(99, 102, 241, 0.14)', showMeasurements);

      const ab = pxToCm(dist(A, B));
      const bc = pxToCm(dist(B, C));
      const ca = pxToCm(dist(C, A));

      // Centroid G
      if (concurrencyFlags.centroid) {
        const gx = (A.x + B.x + C.x) / 3;
        const gy = (A.y + B.y + C.y) / 3;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        [
          [A, B, C],
          [B, A, C],
          [C, A, B]
        ].forEach(([V, P1, P2]) => {
          ctx.beginPath();
          ctx.moveTo(V.x, V.y);
          ctx.lineTo((P1.x + P2.x) / 2, (P1.y + P2.y) / 2);
          ctx.stroke();
        });
        ctx.restore();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.fillText('G (Trọng tâm)', gx + 7, gy - 6);
      }

      // Orthocenter H
      if (concurrencyFlags.orthocenter) {
        const d1 = (B.x - A.x) * (C.x - B.x) + (B.y - A.y) * (C.y - B.y);
        const ax = B.x - A.x, ay = B.y - A.y;
        const bx = C.x - A.x, by = C.y - A.y;
        const det = ax * by - ay * bx;
        if (Math.abs(det) > 10) {
          const u1 = A.x * (C.x - B.x) + A.y * (C.y - B.y);
          const u2 = B.x * (C.x - A.x) + B.y * (C.y - A.y);
          const m1x = C.x - B.x, m1y = C.y - B.y;
          const m2x = C.x - A.x, m2y = C.y - A.y;
          const detH = m1x * m2y - m1y * m2x;
          if (Math.abs(detH) > 1) {
            const hx = (u1 * m2y - m1y * u2) / detH;
            const hy = (m1x * u2 - u1 * m2x) / detH;
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(hx, hy, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText('H (Trực tâm)', hx + 7, hy + 12);
          }
        }
        void d1;
      }

      // Incenter I + inscribed circle
      if (concurrencyFlags.incenter) {
        const lenA = dist(B, C);
        const lenB = dist(C, A);
        const lenC = dist(A, B);
        const per = lenA + lenB + lenC || 1;
        const ix = (lenA * A.x + lenB * B.x + lenC * C.x) / per;
        const iy = (lenA * A.y + lenB * B.y + lenC * C.y) / per;
        const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
        const rIn = (2 * area) / per;
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ix, iy, rIn, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(ix, iy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('I (Nội tiếp)', ix + 7, iy + 4);
      }

      // Circumcenter O + circumcircle
      if (concurrencyFlags.circumcenter) {
        const D = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
        if (Math.abs(D) > 1) {
          const a2 = A.x * A.x + A.y * A.y;
          const b2 = B.x * B.x + B.y * B.y;
          const c2 = C.x * C.x + C.y * C.y;
          const ox = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / D;
          const oy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / D;
          const rOut = dist({ x: ox, y: oy }, A);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ox, oy, rOut, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ox, oy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText('O (Ngoại tiếp)', ox + 7, oy - 8);
        }
      }

      nextMetrics.push(
        { label: 'Ba cạnh (AB, BC, CA)', value: `${ab.toFixed(1)} · ${bc.toFixed(1)} · ${ca.toFixed(1)}`, unit: 'cm' },
        { label: 'Bất đẳng thức Δ', value: `${(ab + bc).toFixed(1)} > ${ca.toFixed(1)} (Đúng)` },
        { label: 'Chu vi C', value: (ab + bc + ca).toFixed(2), unit: 'cm' }
      );
    } else if (activeShape === 'symmetry_figure') {
      // Butterfly / Hexagon symmetry axes + Point reflection through O
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 22);
      ctx.lineTo(cx, h - 22);
      ctx.stroke();
      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText('Trục đối xứng d', cx + 8, 34);
      ctx.restore();

      // Symmetric decorative motif (butterfly wings around d)
      ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2.2;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 35);
        ctx.bezierCurveTo(cx + dir * 135, cy - 100, cx + dir * 145, cy + 15, cx, cy + 20);
        ctx.bezierCurveTo(cx + dir * 115, cy + 35, cx + dir * 95, cy + 95, cx, cy + 68);
        ctx.fill();
        ctx.stroke();
      });

      // Center O & point reflection
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('Tâm O', cx + 8, cy + 14);

      const mPrimeAxis = { x: 2 * cx - symPointM.x, y: symPointM.y };
      const mPrimeCenter = { x: 2 * cx - symPointM.x, y: 2 * cy - symPointM.y };

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(symPointM.x, symPointM.y);
      ctx.lineTo(mPrimeAxis.x, mPrimeAxis.y);
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(symPointM.x, symPointM.y);
      ctx.lineTo(mPrimeCenter.x, mPrimeCenter.y);
      ctx.stroke();
      ctx.restore();

      [
        { p: mPrimeAxis, lbl: "M' (qua trục d)", col: '#10b981' },
        { p: mPrimeCenter, lbl: 'M" (qua tâm O)', col: '#fbbf24' }
      ].forEach(({ p, lbl, col }) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 10.5px ui-monospace, monospace';
        ctx.fillText(lbl, p.x + 7, p.y - 5);
      });

      const dToAxis = pxToCm(Math.abs(symPointM.x - cx));
      const dToO = pxToCm(dist(symPointM, { x: cx, y: cy }));
      nextMetrics.push(
        { label: 'Khoảng cách tới trục d', value: `d(M,d) = d(M',d) = ${dToAxis.toFixed(2)}`, unit: 'cm' },
        { label: 'Khoảng cách tới tâm O', value: `OM = OM" = ${dToO.toFixed(2)}`, unit: 'cm' },
        { label: 'Số trục đối xứng hình mẫu', value: '1 trục d' }
      );
    } else if (activeShape === 'segment_midpoint' && polyPts.length === 2) {
      const [A, B] = polyPts;
      const mx = (A.x + B.x) / 2;
      const my = (A.y + B.y) / 2;
      const abCm = pxToCm(dist(A, B));

      // Extended line dashed
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(A.x - dx * 0.45, A.y - dy * 0.45);
      ctx.lineTo(B.x + dx * 0.45, B.y + dy * 0.45);
      ctx.stroke();
      ctx.restore();

      // Segment AB
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();

      // Tick marks for MA = MB
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 7;
      const ny = (dx / len) * 7;
      [0.25, 0.75].forEach((t) => {
        const tx = A.x + dx * t;
        const ty = A.y + dy * t;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx - nx, ty - ny);
        ctx.lineTo(tx + nx, ty + ny);
        ctx.stroke();
      });

      // Midpoint M
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      ctx.fillText(`M (Trung điểm)`, mx - 38, my - 14);

      nextMetrics.push(
        { label: 'Độ dài đoạn AB', value: abCm.toFixed(2), unit: 'cm' },
        { label: 'Đoạn MA = MB = AB/2', value: (abCm / 2).toFixed(2), unit: 'cm' },
        { label: 'Tính chất', value: 'MA + MB = AB' }
      );
    } else if (activeShape === 'angle_bisector' && polyPts.length === 3) {
      const [O, X, Y] = polyPts;
      const rad = (angleDeg * Math.PI) / 180;
      const armLen = dist(O, X);
      const halfRad = -rad / 2;
      const zx = O.x + armLen * Math.cos(halfRad);
      const zy = O.y + armLen * Math.sin(halfRad);

      // Rays Ox & Oy
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(X.x, X.y);
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(Y.x, Y.y);
      ctx.stroke();

      // Bisector Oz
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(zx, zy);
      ctx.stroke();
      ctx.restore();

      // Two equal arcs
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.arc(O.x, O.y, 44, -rad, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(O.x, O.y, 44, -rad / 2, 0);
      ctx.stroke();
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(O.x, O.y, 50, -rad, -rad / 2);
      ctx.stroke();

      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      ctx.fillText(`z (Phân giác: ${(angleDeg / 2).toFixed(1)}°)`, zx + 8, zy - 6);

      const kindLabel =
        angleDeg < 89 ? 'Góc nhọn (< 90°)' : angleDeg <= 91 ? 'Góc vuông (= 90°)' : angleDeg < 179 ? 'Góc tù (> 90°)' : 'Góc bẹt (180°)';
      nextMetrics.push(
        { label: 'Số đo góc ∠xOy', value: angleDeg.toFixed(0), unit: '°' },
        { label: 'Hai góc chia đôi ∠xOz = ∠zOy', value: (angleDeg / 2).toFixed(1), unit: '°' },
        { label: 'Phân loại góc', value: kindLabel }
      );
    } else if (activeShape === 'parallel_transversal') {
      const yTop = h * 0.34;
      const yBot = h * 0.72;
      const leftX = 36;
      const rightX = w - 36;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      [yTop, yBot].forEach((yy, idx) => {
        ctx.beginPath();
        ctx.moveTo(leftX, yy);
        ctx.lineTo(rightX, yy);
        ctx.stroke();
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.fillText(idx === 0 ? 'đường thẳng a' : 'đường thẳng b (a // b)', leftX + 4, yy - 8);
      });

      const p1 = transversalPts.p1;
      const p2 = transversalPts.p2;
      const dx = p2.x - p1.x;
      const dy = Math.abs(p2.y - p1.y) < 30 ? 110 : p2.y - p1.y;
      const tTop = (18 - p1.y) / dy;
      const tBot = (h - 18 - p1.y) / dy;

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p1.x + dx * tTop, 18);
      ctx.lineTo(p1.x + dx * tBot, h - 18);
      ctx.stroke();

      const tA = (yTop - p1.y) / dy;
      const tB = (yBot - p1.y) / dy;
      const ax = p1.x + dx * tA;
      const bx = p1.x + dx * tB;

      const theta = Math.atan2(dy, dx);
      let acute = Math.abs((theta * 180) / Math.PI);
      if (acute > 90) acute = 180 - acute;
      const obtuse = 180 - acute;

      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.beginPath();
      ctx.moveTo(ax, yTop);
      ctx.arc(ax, yTop, 26, 0, theta, dy < 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.moveTo(bx, yBot);
      ctx.arc(bx, yBot, 26, Math.PI, Math.PI + theta, dy < 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(`A (${acute.toFixed(0)}°)`, ax + 10, yTop - 10);
      ctx.fillText(`B (${acute.toFixed(0)}°)`, bx + 10, yBot - 10);

      nextMetrics.push(
        { label: 'Góc So le trong = Đồng vị', value: acute.toFixed(1), unit: '°' },
        { label: 'Góc kề bù / Trong cùng phía', value: obtuse.toFixed(1), unit: '°' },
        { label: 'Tổng 2 góc trong cùng phía', value: '180.0', unit: '°' }
      );
    } else if (activeShape === 'thales_similarity' && polyPts.length === 3) {
      const [A, B, C] = polyPts;
      const M = { x: A.x + (B.x - A.x) * thalesK, y: A.y + (B.y - A.y) * thalesK, label: 'M' };
      const N = { x: A.x + (C.x - A.x) * thalesK, y: A.y + (C.y - A.y) * thalesK, label: 'N' };

      drawPolygonWithEdgeLabels(ctx, [A, B, C], '#38bdf8', 'rgba(56, 189, 248, 0.1)', showMeasurements);
      drawPolygonWithEdgeLabels(ctx, [A, M, N], '#10b981', 'rgba(16, 185, 129, 0.24)', false);

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(N.x, N.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText('N', N.x + 8, N.y - 5);

      nextMetrics.push(
        { label: 'Tỉ số AM/AB = AN/AC = MN/BC', value: thalesK.toFixed(2) },
        { label: 'Tỉ số diện tích S(ΔAMN)/S(ΔABC)', value: (thalesK * thalesK).toFixed(3) },
        { label: 'MN // BC', value: `${pxToCm(dist(M, N)).toFixed(1)} / ${pxToCm(dist(B, C)).toFixed(1)} cm` }
      );
    } else if (activeShape === 'circle_basic') {
      const Rpx = Math.min(sideA * PX_PER_CM * 0.85, Math.min(w, h) * 0.34);
      const Rcm = pxToCm(Rpx);
      const ax = cx + Rpx * Math.cos(-0.65);
      const ay = cy + Rpx * Math.sin(-0.65);
      const bx = cx + Rpx * Math.cos(0.65);
      const by = cy + Rpx * Math.sin(0.65);
      const cxP = cx + Rpx * Math.cos(circleCPos);
      const cyP = cy + Rpx * Math.sin(circleCPos);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, Rpx, 0, Math.PI * 2);
      ctx.stroke();

      // Radius OR
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Rpx, cy);
      ctx.stroke();

      // Inscribed angle ACB & Chord AB
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(cxP, cyP);
      ctx.lineTo(bx, by);
      ctx.lineTo(ax, ay);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('O', cx - 14, cy - 6);
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('A', ax + 6, ay - 6);
      ctx.fillText('B', bx + 6, by + 12);

      nextMetrics.push(
        { label: 'Bán kính R · Đường kính d', value: `${Rcm.toFixed(2)} · ${(2 * Rcm).toFixed(2)}`, unit: 'cm' },
        { label: 'Chu vi C = 2πR', value: (2 * Math.PI * Rcm).toFixed(2), unit: 'cm' },
        { label: 'Diện tích S = πR²', value: (Math.PI * Rcm * Rcm).toFixed(2), unit: 'cm²' }
      );
    } else if (activeShape === 'solid_net_2d') {
      // Draw crisp 2D Net with folding progress factor
      const f = netOpenPct / 100; // 1 = flat 2D net, 0 = folded inward
      const cell = Math.min(46, Math.max(24, sideA * 10));
      const hh = Math.min(64, Math.max(28, heightH * 15));

      ctx.save();
      if (netKind === 'box' || netKind === 'cube') {
        const bw = netKind === 'cube' ? cell : cell * 1.35;
        const bh = cell;
        const bx = cx - bw / 2;
        const by = cy - bh / 2;

        // Base
        ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);

        // 4 flaps + top lid scaled by fold factor
        const sideExt = hh * (0.25 + 0.75 * f);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.strokeStyle = '#38bdf8';
        [
          [bx, by - sideExt, bw, sideExt], // top
          [bx, by + bh, bw, sideExt], // bottom
          [bx - sideExt, by, sideExt, bh], // left
          [bx + bw, by, sideExt, bh], // right
          [bx + bw + sideExt, by, bw, bh] // lid
        ].forEach(([rx, ry, rw, rh]) => {
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
        });
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Đáy', cx, cy + 4);
        ctx.fillText('Nắp', bx + bw + sideExt + bw / 2, cy + 4);
      } else if (netKind === 'prism_tri') {
        const s = cell * 1.15;
        const triH = (s * Math.sqrt(3)) / 2;
        const rx = cx - s * 1.5;
        const ry = cy - hh * 0.5;
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2;
          ctx.fillRect(rx + i * s, ry, s, hh);
          ctx.strokeRect(rx + i * s, ry, s, hh);
        }
        // 2 triangle bases on middle panel
        const midL = rx + s;
        const midR = rx + 2 * s;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.strokeStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(midL, ry);
        ctx.lineTo(midR, ry);
        ctx.lineTo(midL + s / 2, ry - triH * f);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(midL, ry + hh);
        ctx.lineTo(midR, ry + hh);
        ctx.lineTo(midL + s / 2, ry + hh + triH * f);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // pyramid_sq or pyramid_tri
        const nSides = netKind === 'pyramid_tri' ? 3 : 4;
        const baseR = cell * 0.72;
        const slant = hh * (0.4 + 0.6 * f);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const basePts: { x: number; y: number }[] = [];
        for (let i = 0; i < nSides; i++) {
          const ang = (i * 2 * Math.PI) / nSides - (nSides === 4 ? Math.PI / 4 : Math.PI / 2);
          const pt = { x: cx + baseR * Math.cos(ang), y: cy + baseR * Math.sin(ang) };
          basePts.push(pt);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = '#38bdf8';
        for (let i = 0; i < nSides; i++) {
          const p1 = basePts[i];
          const p2 = basePts[(i + 1) % nSides];
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const outLen = Math.hypot(mx - cx, my - cy) || 1;
          const tipX = mx + ((mx - cx) / outLen) * slant;
          const tipY = my + ((my - cy) / outLen) * slant;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();

      const aVal = sideA;
      const hVal = heightH;
      const vol =
        netKind === 'cube'
          ? aVal * aVal * aVal
          : netKind === 'box'
          ? aVal * sideB * hVal
          : netKind === 'prism_tri'
          ? ((aVal * aVal * Math.sqrt(3)) / 4) * hVal
          : netKind === 'pyramid_tri'
          ? (((aVal * aVal * Math.sqrt(3)) / 4) * hVal) / 3
          : (aVal * aVal * hVal) / 3;
      nextMetrics.push(
        { label: 'Loại khai triển 2D', value: netKind === 'box' ? 'Hộp chữ nhật' : netKind === 'cube' ? 'Lập phương' : netKind === 'prism_tri' ? 'Lăng trụ Δ' : netKind === 'pyramid_tri' ? 'Chóp Δ đều' : 'Chóp vuông đều' },
        { label: 'Độ mở khai triển', value: `${netOpenPct}%` },
        { label: 'Thể tích khối V', value: vol.toFixed(2), unit: 'cm³' }
      );
    }

    // 3. Draw 1-Click Stamped Extra Polygons (combined drawing!)
    stampedPolygons.forEach((st) => {
      if (st.isCircle && st.points.length >= 2) {
        const [O, Rpt] = st.points;
        const rad = dist(O, Rpt);
        ctx.save();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(O.x, O.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(Rpt.x, Rpt.y);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10.5px ui-monospace, monospace';
        ctx.fillText(`R=${pxToCm(rad).toFixed(1)}cm`, (O.x + Rpt.x) / 2, O.y - 8);
        ctx.restore();
      } else {
        drawPolygonWithEdgeLabels(ctx, st.points, st.color, 'rgba(16, 185, 129, 0.1)', showMeasurements);
      }
      st.points.forEach((pt) => {
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    });

    // 4. Draw User's Drag-Drawn Custom Segments (Kéo thả độ dài)
    customSegments.forEach((seg) => {
      ctx.save();
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      [
        { x: seg.x1, y: seg.y1, lbl: seg.label1 },
        { x: seg.x2, y: seg.y2, lbl: seg.label2 }
      ].forEach((pt) => {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.fillText(pt.lbl, pt.x + 8, pt.y - 6);
      });

      const mx = (seg.x1 + seg.x2) / 2;
      const my = (seg.y1 + seg.y2) / 2;
      const lenCm = pxToCm(dist({ x: seg.x1, y: seg.y1 }, { x: seg.x2, y: seg.y2 }));
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 11px ui-monospace, monospace';
      const txt = `${seg.label1}${seg.label2} = ${lenCm.toFixed(1)} cm`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
      ctx.fillRect(mx - tw / 2 - 4, my - 22, tw + 8, 16);
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(txt, mx, my - 10);
      ctx.restore();
    });

    // Live Draft Segment while user drags length
    if (draftSegment) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(draftSegment.x1, draftSegment.y1);
      ctx.lineTo(draftSegment.x2, draftSegment.y2);
      ctx.stroke();

      const lenCm = pxToCm(dist({ x: draftSegment.x1, y: draftSegment.y1 }, { x: draftSegment.x2, y: draftSegment.y2 }));
      const ang = (Math.atan2(draftSegment.y1 - draftSegment.y2, draftSegment.x2 - draftSegment.x1) * 180) / Math.PI;
      const badge = `L = ${lenCm.toFixed(1)} cm · ${Math.round(((ang % 360) + 360) % 360)}°`;
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      const bw = ctx.measureText(badge).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(draftSegment.x2 + 10, draftSegment.y2 - 26, bw + 12, 20);
      ctx.strokeStyle = '#fbbf24';
      ctx.setLineDash([]);
      ctx.strokeRect(draftSegment.x2 + 10, draftSegment.y2 - 26, bw + 12, 20);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(badge, draftSegment.x2 + 16, draftSegment.y2 - 12);
      ctx.restore();
    }

    // 5. Draw Vertex Labels & Draggable Handles of primary shape
    polyPts.forEach((pt) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      ctx.fillText(pt.label, pt.x + 8, pt.y - 6);
    });
    handles.forEach((hd) => {
      ctx.fillStyle = hd.color || '#fbbf24';
      ctx.beginPath();
      ctx.arc(hd.x, hd.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // 6. Virtual Protractor 180°
    if (showProtractor) {
      const pr = 92;
      ctx.save();
      ctx.translate(protractorState.x, protractorState.y);
      ctx.rotate((protractorState.rotation * Math.PI) / 180);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, pr, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let deg = 0; deg <= 180; deg += 15) {
        const r = (-deg * Math.PI) / 180;
        const inner = deg % 30 === 0 ? pr - 14 : pr - 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(r) * inner, Math.sin(r) * inner);
        ctx.lineTo(Math.cos(r) * pr, Math.sin(r) * pr);
        ctx.stroke();
        if (deg % 30 === 0) {
          ctx.fillStyle = '#bae6fd';
          ctx.font = '9px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${deg}`, Math.cos(r) * (pr - 22), Math.sin(r) * (pr - 22) + 3);
        }
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(pr - 8, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    if (customSegments.length > 0 && nextMetrics.length > 0) {
      const last = customSegments[customSegments.length - 1];
      const lCm = pxToCm(dist({ x: last.x1, y: last.y1 }, { x: last.x2, y: last.y2 }));
      nextMetrics[2] = { label: `Đoạn tự vẽ ${last.label1}${last.label2}`, value: lCm.toFixed(2), unit: 'cm' };
    }
    setMetrics(nextMetrics);
  }, [
    activeShape,
    computedShapeData,
    showGrid,
    showDiagonals,
    showSymmetry,
    showAltitude,
    showMeasurements,
    showProtractor,
    protractorState,
    concurrencyFlags,
    customSegments,
    stampedPolygons,
    draftSegment,
    netKind,
    netOpenPct,
    sideA,
    sideB,
    heightH,
    angleDeg,
    thalesK,
    circleCPos,
    symPointM
  ]);

  const snapPt = (val: number) => (snapGrid && showGrid ? Math.round(val / (PX_PER_CM / 2)) * (PX_PER_CM / 2) : val);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const mx = snapPt(rawX);
    const my = snapPt(rawY);

    // 1. Check Protractor drag/rotate
    if (showProtractor) {
      if (Math.hypot(rawX - protractorState.x, rawY - protractorState.y) < 18) {
        dragRef.current = { type: 'protractor_move' };
        return;
      }
      const rotRad = (protractorState.rotation * Math.PI) / 180;
      const hx = protractorState.x + Math.cos(rotRad) * 84;
      const hy = protractorState.y + Math.sin(rotRad) * 84;
      if (Math.hypot(rawX - hx, rawY - hy) < 16) {
        dragRef.current = { type: 'protractor_rot' };
        return;
      }
    }

    // 2. Check primary shape handle drag
    const hitHandle = computedShapeData.handles.find((hd) => Math.hypot(rawX - hd.x, rawY - hd.y) < 18);
    if (hitHandle) {
      dragRef.current = { type: 'shape_handle', handleId: hitHandle.id };
      return;
    }

    // 3. Check stamped polygon handle drag
    for (let si = stampedPolygons.length - 1; si >= 0; si--) {
      const ptIdx = stampedPolygons[si].points.findIndex((p) => Math.hypot(rawX - p.x, rawY - p.y) < 16);
      if (ptIdx !== -1) {
        dragRef.current = { type: 'stamped_pt', stampIdx: si, ptIdx };
        return;
      }
    }

    // 4. Check custom segment endpoints
    for (let i = customSegments.length - 1; i >= 0; i--) {
      const s = customSegments[i];
      if (Math.hypot(rawX - s.x1, rawY - s.y1) < 15) {
        dragRef.current = { type: 'custom_seg_end', segId: s.id, segEnd: 1 };
        return;
      }
      if (Math.hypot(rawX - s.x2, rawY - s.y2) < 15) {
        dragRef.current = { type: 'custom_seg_end', segId: s.id, segEnd: 2 };
        return;
      }
    }

    // 5. Drag-to-draw new segment directly on empty canvas!
    dragRef.current = { type: 'draw_seg' };
    setDraftSegment({ x1: mx, y1: my, x2: mx, y2: my });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (d.type === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rawX = Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left));
    const rawY = Math.max(12, Math.min(rect.height - 12, e.clientY - rect.top));
    const mx = snapPt(rawX);
    const my = snapPt(rawY);

    if (d.type === 'protractor_move') {
      setProtractorState((p) => ({ ...p, x: rawX, y: rawY }));
      return;
    }
    if (d.type === 'protractor_rot') {
      const deg = (Math.atan2(rawY - protractorState.y, rawX - protractorState.x) * 180) / Math.PI;
      setProtractorState((p) => ({ ...p, rotation: deg }));
      return;
    }
    if (d.type === 'draw_seg') {
      setDraftSegment((prev) => (prev ? { ...prev, x2: mx, y2: my } : null));
      return;
    }
    if (d.type === 'custom_seg_end' && d.segId) {
      setCustomSegments((prev) =>
        prev.map((s) =>
          s.id === d.segId ? (d.segEnd === 1 ? { ...s, x1: mx, y1: my } : { ...s, x2: mx, y2: my }) : s
        )
      );
      return;
    }
    if (d.type === 'stamped_pt' && d.stampIdx !== undefined && d.ptIdx !== undefined) {
      setStampedPolygons((prev) =>
        prev.map((st, idx) =>
          idx === d.stampIdx
            ? {
                ...st,
                points: st.points.map((pt, pIdx) => (pIdx === d.ptIdx ? { ...pt, x: mx, y: my } : pt))
              }
            : st
        )
      );
      return;
    }

    if (d.type === 'shape_handle') {
      const { cx, cy } = computedShapeData;
      const hid = d.handleId;
      if (activeShape === 'square') {
        const half = Math.max(30, Math.abs(mx - cx));
        setSideA(Number(Math.max(1.5, Math.min(7.5, pxToCm(half * 2))).toFixed(1)));
      } else if (activeShape === 'rectangle') {
        if (hid === 'resize_a' || hid === 'B') {
          setSideA(Number(Math.max(1.5, Math.min(9.5, pxToCm(Math.abs(mx - cx) * 2))).toFixed(1)));
        }
        if (hid === 'resize_b' || hid === 'B') {
          setSideB(Number(Math.max(1.5, Math.min(6.5, pxToCm(Math.abs(my - cy) * 2))).toFixed(1)));
        }
      } else if (activeShape === 'rhombus') {
        if (hid === 'B') setSideA(Number(Math.max(2.0, Math.min(7.5, pxToCm((Math.abs(mx - cx) * 2) / 1.4))).toFixed(1)));
        if (hid === 'A') setSideB(Number(Math.max(1.5, Math.min(6.0, pxToCm((Math.abs(my - cy) * 2) / 1.25))).toFixed(1)));
      } else if (activeShape === 'parallelogram') {
        if (hid === 'resize_a') {
          setSideA(Number(Math.max(2.0, Math.min(7.5, pxToCm(Math.abs(mx - cx) * 1.6))).toFixed(1)));
        } else if (hid === 'A') {
          const newH = Math.max(1.5, Math.min(5.5, pxToCm(Math.abs(cy - my) * 2)));
          setHeightH(Number(newH.toFixed(1)));
          const baseRight = cx + (sideA * PX_PER_CM) / 2;
          const dx = Math.max(-90, Math.min(90, mx - (cx - (sideA * PX_PER_CM) / 2)));
          const deg = Math.max(35, Math.min(130, 90 - dx * 0.55));
          void baseRight;
          setAngleDeg(Math.round(deg));
        }
      } else if (activeShape === 'isosceles_trapezoid') {
        if (hid === 'B') {
          setSideA(Number(Math.max(1.5, Math.min(6.0, pxToCm(Math.abs(mx - cx) * 2))).toFixed(1)));
          setHeightH(Number(Math.max(1.5, Math.min(5.5, pxToCm(Math.abs(cy - my) * 2))).toFixed(1)));
        } else if (hid === 'C') {
          setSideB(Number(Math.max(2.5, Math.min(8.5, pxToCm(Math.abs(mx - cx) * 2))).toFixed(1)));
        }
      } else if (activeShape === 'regular_hexagon') {
        const rad = Math.hypot(mx - cx, my - cy);
        setSideA(Number(Math.max(1.5, Math.min(5.5, pxToCm(rad / 0.85))).toFixed(1)));
      } else if (activeShape === 'equilateral_triangle') {
        const halfBase = Math.max(30, Math.abs(mx - cx));
        setSideA(Number(Math.max(1.8, Math.min(6.5, pxToCm((halfBase * 2) / 1.15))).toFixed(1)));
      } else if (activeShape === 'right_triangle') {
        const [A] = computedShapeData.polyPts;
        if (hid === 'B') setSideA(Number(Math.max(1.5, Math.min(6.0, pxToCm(Math.max(30, A.y - my)))).toFixed(1)));
        if (hid === 'C') setSideB(Number(Math.max(1.5, Math.min(8.0, pxToCm(Math.max(30, mx - A.x)))).toFixed(1)));
      } else if (activeShape === 'isosceles_triangle') {
        if (hid === 'A') setHeightH(Number(Math.max(1.5, Math.min(6.0, pxToCm(Math.abs(cy - my) * 1.8))).toFixed(1)));
        if (hid === 'C') setSideA(Number(Math.max(2.0, Math.min(7.5, pxToCm(Math.abs(mx - cx) * 2))).toFixed(1)));
      } else if (activeShape === 'triangle_concurrency') {
        setFreeTriPts((prev) => prev.map((p) => (p.id === hid ? { ...p, x: mx, y: my } : p)));
      } else if (activeShape === 'segment_midpoint') {
        const dx = Math.abs(mx - cx) * 2;
        setSideA(Number(Math.max(1.5, Math.min(8.5, pxToCm(dx / 1.4))).toFixed(1)));
      } else if (activeShape === 'angle_bisector') {
        const [O] = computedShapeData.polyPts;
        let deg = (-Math.atan2(my - O.y, mx - O.x) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        setAngleDeg(Math.max(15, Math.min(175, Math.round(deg))));
      } else if (activeShape === 'parallel_transversal') {
        setTransversalPts((prev) =>
          hid === 'P1' ? { ...prev, p1: { x: mx, y: my } } : { ...prev, p2: { x: mx, y: my } }
        );
      } else if (activeShape === 'thales_similarity') {
        if (hid === 'M') {
          const A = freeTriPts[0];
          const B = freeTriPts[1];
          const ab2 = Math.pow(B.x - A.x, 2) + Math.pow(B.y - A.y, 2) || 1;
          const kProj = ((mx - A.x) * (B.x - A.x) + (my - A.y) * (B.y - A.y)) / ab2;
          setThalesK(Number(Math.max(0.2, Math.min(0.85, kProj)).toFixed(2)));
        } else {
          setFreeTriPts((prev) => prev.map((p) => (p.id === hid ? { ...p, x: mx, y: my } : p)));
        }
      } else if (activeShape === 'circle_basic') {
        if (hid === 'R_pt') {
          setSideA(Number(Math.max(1.5, Math.min(5.5, pxToCm(Math.abs(mx - cx) / 0.85))).toFixed(1)));
        } else if (hid === 'C_pt') {
          setCircleCPos(Math.atan2(my - cy, mx - cx));
        }
      } else if (activeShape === 'symmetry_figure') {
        setSymPointM({ x: mx, y: my });
      }
    }
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    dragRef.current = { type: 'none' };
    if (d.type === 'draw_seg' && draftSegment) {
      const lengthPx = dist({ x: draftSegment.x1, y: draftSegment.y1 }, { x: draftSegment.x2, y: draftSegment.y2 });
      if (lengthPx >= 18) {
        const idx = customSegments.length * 2;
        const alpha = 'MNOPQRSTUVWXYZABCDEFGH';
        const l1 = alpha[idx % alpha.length];
        const l2 = alpha[(idx + 1) % alpha.length];
        setUndoStack((u) => [...u, { segs: customSegments, stamps: stampedPolygons }]);
        setCustomSegments((prev) => [
          ...prev,
          {
            id: `cseg_${Date.now()}`,
            x1: draftSegment.x1,
            y1: draftSegment.y1,
            x2: draftSegment.x2,
            y2: draftSegment.y2,
            label1: l1,
            label2: l2,
            color: '#38bdf8',
            showMidpoint: true
          }
        ]);
      }
      setDraftSegment(null);
    }
  };

  const handleQuickStampClick = (shapeId: Geo2DShapeId) => {
    if (interactionMode === 'draw_segment') {
      // Stamp a shape directly onto the canvas so student can combine shapes + segments!
      setUndoStack((u) => [...u, { segs: customSegments, stamps: stampedPolygons }]);
      const offset = (stampedPolygons.length % 4) * 22;
      const stamped = buildStampPolygonPoints(shapeId, canvasSize.w * 0.5 + offset, canvasSize.h * 0.5 + offset * 0.5);
      setStampedPolygons((prev) => [...prev, stamped]);
    } else {
      setActiveShape(shapeId);
    }
  };

  const handleUndo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setCustomSegments(last.segs);
    setStampedPolygons(last.stamps);
    setUndoStack((u) => u.slice(0, -1));
  };

  const handleReset = () => {
    setActiveShape(initialShape);
    setCustomSegments([]);
    setStampedPolygons([]);
    setUndoStack([]);
    setSideA(initialShape === 'rectangle' ? 4.5 : 3.8);
    setSideB(initialShape === 'isosceles_trapezoid' ? 5.2 : 2.8);
    setHeightH(2.8);
    setAngleDeg(60);
    setThalesK(0.55);
  };

  return (
    <section
      data-testid={`math-inline-2d-step-${stepIndex}`}
      className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-950 overflow-hidden shadow-sm"
    >
      {/* Header */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-indigo-500/15 border border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono font-bold uppercase shrink-0">
            <Compass className="w-3 h-3" />
            2D HÌNH HỌC TƯƠNG TÁC · PHẦN {stepIndex + 1}/{totalSteps}
          </span>
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
            {titleOverride || activeMeta.title}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setInteractionMode('shape')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-[11px] font-bold cursor-pointer whitespace-nowrap ${
              interactionMode === 'shape'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Move className="w-3 h-3" />
            <span>Kéo thả hình chuẩn</span>
          </button>
          <button
            type="button"
            onClick={() => setInteractionMode('draw_segment')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-[11px] font-bold cursor-pointer whitespace-nowrap ${
              interactionMode === 'draw_segment'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Slash className="w-3 h-3" />
            <span>Kéo vẽ đoạn + Ghim hình</span>
          </button>
          {onOpenSim2D && (
            <button
              type="button"
              onClick={onOpenSim2D}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Studio Đầy đủ</span>
            </button>
          )}
        </div>
      </div>

      {/* 1-Click Quick Shape Palette */}
      <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400 shrink-0 mr-1">
          {interactionMode === 'draw_segment' ? '+ Ghim 1-click:' : '1-Click Vẽ hình:'}
        </span>
        {GEO_SHAPE_CATALOG.map((item) => {
          const isCurrent = interactionMode === 'shape' && activeShape === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleQuickStampClick(item.id)}
              className={`px-2 py-1 rounded-sm text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isCurrent
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              {interactionMode === 'draw_segment' ? `+ ${item.shortLabel}` : item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Interactive Drawing Canvas */}
      <div className="relative bg-[#070b18] border-b border-slate-200 dark:border-slate-800">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[270px] sm:h-[310px] block select-none touch-none cursor-crosshair"
        />
        <div className="px-3 py-1.5 bg-slate-950/90 border-t border-slate-800/80 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            {interactionMode === 'draw_segment'
              ? 'Kéo thả chuột/ngón tay trên bảng để vẽ đoạn thẳng có đo độ dài (cm), hoặc bấm "+ Ghim 1-click" ở trên để thả thêm hình!'
              : activeMeta.hint}
          </span>
          {(customSegments.length > 0 || stampedPolygons.length > 0) && (
            <span className="font-mono text-[10.5px] text-amber-300 shrink-0">
              Đã vẽ thêm: {customSegments.length} đoạn · {stampedPolygons.length} hình
            </span>
          )}
        </div>
      </div>

      {/* Action & Visual Overlays Toolbar */}
      <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              showGrid
                ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Lưới 0.5cm</span>
          </button>
          <button
            type="button"
            onClick={() => setSnapGrid((s) => !s)}
            className={`px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              snapGrid
                ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Bắt lưới {snapGrid ? 'BẬT' : 'TẮT'}
          </button>
          <button
            type="button"
            onClick={() => setShowMeasurements((m) => !m)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              showMeasurements
                ? 'bg-sky-600/15 border-sky-500/40 text-sky-700 dark:text-sky-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Ruler className="w-3 h-3" />
            <span>Số đo cm</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDiagonals((v) => !v)}
            className={`px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              showDiagonals
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Đường chéo
          </button>
          <button
            type="button"
            onClick={() => setShowSymmetry((v) => !v)}
            className={`px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              showSymmetry
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Trục đối xứng
          </button>
          <button
            type="button"
            onClick={() => setShowProtractor((v) => !v)}
            className={`px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer border ${
              showProtractor
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Thước đo góc 180°
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
          >
            <Undo2 className="w-3 h-3" />
            <span>Hoàn tác</span>
          </button>
          {(customSegments.length > 0 || stampedPolygons.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setCustomSegments([]);
                setStampedPolygons([]);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-[11px] font-semibold cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Xóa nét tự vẽ</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Đặt lại</span>
          </button>
        </div>

        <div className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 truncate max-w-md">
          <MathFormula formula={activeMeta.formula} />
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        {metrics.slice(0, 3).map((m, idx) => (
          <div key={idx} className="px-4 py-2">
            <div className="text-[10px] font-mono uppercase text-slate-500">{m.label}</div>
            <div className="text-sm font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              {m.value} {m.unit || ''}
            </div>
          </div>
        ))}
      </div>

      {/* Context-Specific Length / Angle / Net Controls */}
      <div className="p-3 bg-slate-50/75 dark:bg-slate-900/50 space-y-2.5">
        {activeShape === 'triangle_concurrency' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">4 Đường đồng quy ΔABC:</span>
            {([
              { key: 'centroid', label: 'Trọng tâm G (Trung tuyến)' },
              { key: 'orthocenter', label: 'Trực tâm H (Đường cao)' },
              { key: 'incenter', label: 'Tâm nội tiếp I (Phân giác)' },
              { key: 'circumcenter', label: 'Tâm ngoại tiếp O (Trung trực)' }
            ] as const).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setConcurrencyFlags((f) => ({ ...f, [item.key]: !f[item.key] }))}
                className={`px-2.5 py-1 rounded-sm border text-[11px] font-semibold cursor-pointer ${
                  concurrencyFlags[item.key]
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {activeShape === 'solid_net_2d' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 mr-1">Chọn hình khối khai triển:</span>
            {([
              { id: 'box', label: 'Hình hộp chữ nhật' },
              { id: 'cube', label: 'Hình lập phương' },
              { id: 'prism_tri', label: 'Lăng trụ đứng Δ' },
              { id: 'pyramid_tri', label: 'Chóp tam giác đều' },
              { id: 'pyramid_sq', label: 'Chóp tứ giác đều' }
            ] as const).map((nk) => (
              <button
                key={nk.id}
                type="button"
                onClick={() => setNetKind(nk.id)}
                className={`px-2.5 py-1 rounded-sm border text-[11px] font-semibold cursor-pointer ${
                  netKind === nk.id
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {nk.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Primary length slider */}
          {activeShape !== 'triangle_concurrency' && activeShape !== 'symmetry_figure' && activeShape !== 'parallel_transversal' && activeShape !== 'thales_similarity' && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {activeShape === 'circle_basic'
                    ? 'Bán kính R'
                    : activeShape === 'segment_midpoint'
                    ? 'Độ dài đoạn AB'
                    : activeShape === 'isosceles_trapezoid'
                    ? 'Đáy nhỏ a'
                    : activeShape === 'rhombus'
                    ? 'Đường chéo d₁'
                    : 'Độ dài cạnh / đáy a'}
                </span>
                <div className="flex items-center gap-1 font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  <button
                    type="button"
                    onClick={() => setSideA((v) => Math.max(1.5, Number((v - 0.5).toFixed(1))))}
                    className="w-6 h-6 rounded-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="min-w-[54px] text-right">{sideA.toFixed(1)} cm</span>
                  <button
                    type="button"
                    onClick={() => setSideA((v) => Math.min(8.0, Number((v + 0.5).toFixed(1))))}
                    className="w-6 h-6 rounded-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={1.5}
                max={8.0}
                step={0.1}
                value={sideA}
                onChange={(e) => setSideA(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {/* Secondary length / height / angle slider */}
          {(activeShape === 'rectangle' ||
            activeShape === 'rhombus' ||
            activeShape === 'right_triangle' ||
            activeShape === 'isosceles_trapezoid' ||
            (activeShape === 'solid_net_2d' && netKind === 'box')) && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {activeShape === 'isosceles_trapezoid'
                    ? 'Đáy lớn b'
                    : activeShape === 'rhombus'
                    ? 'Đường chéo d₂'
                    : 'Chiều rộng / cạnh b'}
                </span>
                <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {sideB.toFixed(1)} cm
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={8.0}
                step={0.1}
                value={sideB}
                onChange={(e) => setSideB(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {(activeShape === 'parallelogram' ||
            activeShape === 'isosceles_trapezoid' ||
            activeShape === 'isosceles_triangle' ||
            activeShape === 'solid_net_2d') && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">Chiều cao h</span>
                <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {heightH.toFixed(1)} cm
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={6.0}
                step={0.1}
                value={heightH}
                onChange={(e) => setHeightH(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {(activeShape === 'angle_bisector' || activeShape === 'parallelogram') && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">Số đo góc α</span>
                <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {angleDeg}°
                </span>
              </div>
              <input
                type="range"
                min={activeShape === 'angle_bisector' ? 15 : 35}
                max={activeShape === 'angle_bisector' ? 180 : 135}
                step={1}
                value={angleDeg}
                onChange={(e) => setAngleDeg(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {activeShape === 'thales_similarity' && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  Tỉ số Thalès k = AM/AB
                </span>
                <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {thalesK.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.85}
                step={0.05}
                value={thalesK}
                onChange={(e) => setThalesK(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {activeShape === 'solid_net_2d' && (
            <div className="rounded-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  Độ mở lưới khai triển 2D
                </span>
                <span className="font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {netOpenPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={netOpenPct}
                onChange={(e) => setNetOpenPct(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
