import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  Move,
  Maximize2,
  Minimize2,
  Compass,
  Ruler,
  Circle as CircleIcon,
  Slash,
  Camera,
  Undo2,
  Grid,
  Trash2,
  Sliders,
  CheckCircle2,
  Info,
  Layers,
  ChevronRight,
  Eye,
  Scissors,
  ArrowLeft
} from 'lucide-react';
import { ViewportPortal } from '../common/ViewportPortal';

export interface GeoPoint {
  id: string;
  x: number;
  y: number;
  label: string;
  color?: string;
  isFixed?: boolean;
}

export interface GeoSegment {
  id: string;
  p1Id: string;
  p2Id: string;
  showLength?: boolean;
  color?: string;
  style?: 'solid' | 'dashed';
}

export interface GeoAngle {
  id: string;
  vertexId: string;
  p1Id: string;
  p2Id: string;
  degree: number;
  label?: string;
  color?: string;
}

export interface GeoCircle {
  id: string;
  centerId: string;
  radiusPtId: string;
  color?: string;
}

export interface GeoPolygon {
  id: string;
  pointIds: string[];
  color?: string;
}

type StudioMode = 'free_construction' | 'presets';
type GeoPreset =
  | 'pythagoras'
  | 'triangle_explorer'
  | 'circle_tangent'
  | 'circle_chords_angles'
  | 'circle_secant_power'
  | 'two_circles_relative'
  | 'inscribed_quad'
  | 'vector_parallelogram'
  | 'conic_ellipse'
  | 'spatial_pyramid'
  | 'geometric_transform'
  | 'complex_plane'
  | 'number_fractions_2d'
  | 'angles_parallel'
  | 'quadrilaterals_sym'
  | 'thales_similarity'
  | 'stat_charts_2d';
type FreeTool =
  | 'select'
  | 'point'
  | 'segment'
  | 'angle_degree'
  | 'protractor'
  | 'ruler'
  | 'midpoint'
  | 'circle'
  | 'polygon'
  | 'eraser';

const POINT_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const VALID_GEO_PRESETS: GeoPreset[] = [
  'pythagoras',
  'triangle_explorer',
  'circle_tangent',
  'circle_chords_angles',
  'circle_secant_power',
  'two_circles_relative',
  'inscribed_quad',
  'vector_parallelogram',
  'conic_ellipse',
  'spatial_pyramid',
  'geometric_transform',
  'complex_plane',
  'number_fractions_2d',
  'angles_parallel',
  'quadrilaterals_sym',
  'thales_similarity',
  'stat_charts_2d'
];

interface GeometryStudioProps {
  initialPreset?: string | null;
  onBack?: () => void;
}

export const GeometryStudio: React.FC<GeometryStudioProps> = ({ initialPreset, onBack }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Overall studio navigation & fullscreen state
  const [studioMode, setStudioMode] = useState<StudioMode>(
    initialPreset && VALID_GEO_PRESETS.includes(initialPreset as GeoPreset) ? 'presets' : 'free_construction'
  );
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setResizeTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Presets state
  const [activePreset, setActivePreset] = useState<GeoPreset>(
    initialPreset && VALID_GEO_PRESETS.includes(initialPreset as GeoPreset)
      ? (initialPreset as GeoPreset)
      : 'pythagoras'
  );
  const [spatialRotation, setSpatialRotation] = useState<number>(30);
  const [spatialHeight, setSpatialHeight] = useState<number>(180);
  const [transformKind, setTransformKind] = useState<'translation' | 'rotation' | 'homothety'>('translation');
  const [transformAngleDeg, setTransformAngleDeg] = useState<number>(60);
  const [transformScaleK, setTransformScaleK] = useState<number>(1.5);
  const [complexOp, setComplexOp] = useState<'sum' | 'diff' | 'product'>('sum');

  useEffect(() => {
    if (initialPreset && VALID_GEO_PRESETS.includes(initialPreset as GeoPreset)) {
      setStudioMode('presets');
      setActivePreset(initialPreset as GeoPreset);
    }
  }, [initialPreset]);

  // Free construction state
  const [activeTool, setActiveTool] = useState<FreeTool>('segment');
  const [selectedAngleDegree, setSelectedAngleDegree] = useState<number>(60);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [showMeasurements, setShowMeasurements] = useState<boolean>(true);

  // Geometric entities for Free Construction
  const [freePoints, setFreePoints] = useState<GeoPoint[]>([
    { id: 'A', x: 200, y: 320, label: 'A' },
    { id: 'B', x: 420, y: 320, label: 'B' },
    { id: 'C', x: 310, y: 150, label: 'C' }
  ]);

  const [freeSegments, setFreeSegments] = useState<GeoSegment[]>([
    { id: 's_AB', p1Id: 'A', p2Id: 'B', showLength: true },
    { id: 's_BC', p1Id: 'B', p2Id: 'C', showLength: true },
    { id: 's_CA', p1Id: 'C', p2Id: 'A', showLength: true }
  ]);

  const [freeAngles, setFreeAngles] = useState<GeoAngle[]>([
    { id: 'a_BAC', vertexId: 'A', p1Id: 'B', p2Id: 'C', degree: 57.1 }
  ]);

  const [freeCircles, setFreeCircles] = useState<GeoCircle[]>([]);
  const [freePolygons, setFreePolygons] = useState<GeoPolygon[]>([]);

  // Virtual Measurement Instruments
  const [protractor, setProtractor] = useState({
    visible: true,
    x: 480,
    y: 240,
    rotation: 0, // degrees
    radius: 120,
    isDragging: false,
    isRotating: false
  });

  const [ruler, setRuler] = useState({
    visible: false,
    x: 180,
    y: 400,
    rotation: 0,
    length: 300, // 15 cm
    isDragging: false,
    isRotating: false
  });

  // Construction interaction states
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [isDraggingCanvasPoint, setIsDraggingCanvasPoint] = useState<boolean>(false);
  const [pendingPointId, setPendingPointId] = useState<string | null>(null);
  const [polygonPendingIds, setPolygonPendingIds] = useState<string[]>([]);
  const [dragDraftSeg, setDragDraftSeg] = useState<{
    startPtId: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    didDrag: boolean;
  } | null>(null);

  // Presets points state
  const [presetPoints, setPresetPoints] = useState<Record<GeoPreset, GeoPoint[]>>({
    pythagoras: [
      { id: 'A', x: 220, y: 150, label: 'A' },
      { id: 'B', x: 220, y: 350, label: 'B' },
      { id: 'C', x: 480, y: 350, label: 'C' }
    ],
    triangle_explorer: [
      { id: 'A', x: 300, y: 120, label: 'A' },
      { id: 'B', x: 180, y: 360, label: 'B' },
      { id: 'C', x: 460, y: 340, label: 'C' }
    ],
    circle_tangent: [
      { id: 'O', x: 300, y: 250, label: 'O', isFixed: true },
      { id: 'R', x: 420, y: 250, label: 'R' },
      { id: 'P', x: 520, y: 160, label: 'P' }
    ],
    circle_chords_angles: [
      { id: 'A', x: 205, y: 195, label: 'A' },
      { id: 'B', x: 395, y: 195, label: 'B' },
      { id: 'C', x: 325, y: 380, label: 'C' }
    ],
    circle_secant_power: [
      { id: 'P', x: 515, y: 185, label: 'P' },
      { id: 'A', x: 215, y: 155, label: 'A' }
    ],
    two_circles_relative: [
      { id: 'O1', x: 225, y: 250, label: 'O₁' },
      { id: 'R1', x: 330, y: 250, label: 'R₁' },
      { id: 'O2', x: 430, y: 250, label: 'O₂' },
      { id: 'R2', x: 505, y: 250, label: 'R₂' }
    ],
    inscribed_quad: [
      { id: 'A', x: 210, y: 150, label: 'A' },
      { id: 'B', x: 410, y: 150, label: 'B' },
      { id: 'C', x: 430, y: 330, label: 'C' },
      { id: 'D', x: 190, y: 330, label: 'D' }
    ],
    vector_parallelogram: [
      { id: 'O', x: 180, y: 330, label: 'O' },
      { id: 'A', x: 360, y: 330, label: 'A' },
      { id: 'B', x: 260, y: 190, label: 'B' }
    ],
    conic_ellipse: [
      { id: 'M', x: 410, y: 150, label: 'M' }
    ],
    spatial_pyramid: [],
    geometric_transform: [
      { id: 'A', x: 140, y: 270, label: 'A' },
      { id: 'B', x: 230, y: 270, label: 'B' },
      { id: 'C', x: 175, y: 185, label: 'C' },
      { id: 'V', x: 310, y: 215, label: 'I / v⃗' }
    ],
    complex_plane: [
      { id: 'Z1', x: 410, y: 175, label: 'z₁' },
      { id: 'Z2', x: 245, y: 165, label: 'z₂' }
    ],
    number_fractions_2d: [
      { id: 'A', x: 225, y: 120, label: 'x₁' },
      { id: 'B', x: 375, y: 120, label: 'x₂' },
      { id: 'P', x: 350, y: 240, label: 'p/q' }
    ],
    angles_parallel: [
      { id: 'P1', x: 240, y: 145, label: 'T₁' },
      { id: 'P2', x: 375, y: 345, label: 'T₂' }
    ],
    quadrilaterals_sym: [
      { id: 'A', x: 215, y: 150, label: 'A' },
      { id: 'B', x: 400, y: 150, label: 'B' },
      { id: 'C', x: 435, y: 330, label: 'C' },
      { id: 'D', x: 185, y: 330, label: 'D' }
    ],
    thales_similarity: [
      { id: 'A', x: 310, y: 95, label: 'A' },
      { id: 'B', x: 155, y: 355, label: 'B' },
      { id: 'C', x: 475, y: 355, label: 'C' },
      { id: 'M', x: 240, y: 212, label: 'M' }
    ],
    stat_charts_2d: [
      { id: 'H1', x: 175, y: 170, label: 'C₁' },
      { id: 'H2', x: 265, y: 220, label: 'C₂' },
      { id: 'H3', x: 355, y: 140, label: 'C₃' },
      { id: 'H4', x: 445, y: 245, label: 'C₄' }
    ]
  });

  // History for Undo
  const [history, setHistory] = useState<string[]>([]);

  const pushHistory = useCallback(() => {
    const snapshot = JSON.stringify({
      points: freePoints,
      segments: freeSegments,
      angles: freeAngles,
      circles: freeCircles,
      polygons: freePolygons
    });
    setHistory((prev) => [...prev.slice(-15), snapshot]);
  }, [freePoints, freeSegments, freeAngles, freeCircles, freePolygons]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, prev.length - 1));
    try {
      const data = JSON.parse(last);
      setFreePoints(data.points || []);
      setFreeSegments(data.segments || []);
      setFreeAngles(data.angles || []);
      setFreeCircles(data.circles || []);
      setFreePolygons(data.polygons || []);
    } catch {}
  };

  // Listen for Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, history]);

  // Math Helpers
  const dist = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  };

  const getNextPointLabel = (existing: GeoPoint[]) => {
    const usedLabels = new Set(existing.map((p) => p.label));
    for (let i = 0; i < POINT_ALPHABET.length; i++) {
      const char = POINT_ALPHABET[i];
      if (!usedLabels.has(char)) return char;
    }
    return `P${existing.length + 1}`;
  };

  // Convert distance pixels to cm (e.g. 25px = 1cm)
  const pxToCm = (px: number) => (px / 25).toFixed(1);

  // Compute angle between 3 points in degrees
  const computeAngleDeg = (p1: { x: number; y: number }, vertex: { x: number; y: number }, p2: { x: number; y: number }) => {
    const v1 = { x: p1.x - vertex.x, y: p1.y - vertex.y };
    const v2 = { x: p2.x - vertex.x, y: p2.y - vertex.y };
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.hypot(v1.x, v1.y);
    const mag2 = Math.hypot(v2.x, v2.y);
    if (mag1 === 0 || mag2 === 0) return 0;
    const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
    return (Math.acos(cosTheta) * 180) / Math.PI;
  };

  // Re-draw Canvas Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = rect.width;
    const height = rect.height;
    const isDark = document.documentElement.classList.contains('dark');

    // Canvas Background with subtle studio radial vignette
    const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, 30, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    if (isDark) {
      bgGrad.addColorStop(0, '#0e1628');
      bgGrad.addColorStop(1, '#060913');
    } else {
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(1, '#f8fafc');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Grid lines & coordinate markings
    if (showGrid) {
      ctx.strokeStyle = isDark ? 'rgba(51, 65, 85, 0.28)' : 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 1;
      const step = 25; // 1 cm in screen units
      for (let x = 0; x <= width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Major grid lines every 100px (4cm)
      ctx.strokeStyle = isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.12)';
      ctx.lineWidth = 1.2;
      for (let x = 0; x <= width; x += step * 4) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += step * 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // ==========================================
    // 1. FREE CONSTRUCTION RENDERING
    // ==========================================
    if (studioMode === 'free_construction') {
      const pointMap = new Map<string, GeoPoint>();
      freePoints.forEach((p) => pointMap.set(p.id, p));

      // Draw Polygons
      freePolygons.forEach((poly) => {
        const pts = poly.pointIds.map((id) => pointMap.get(id)).filter(Boolean) as GeoPoint[];
        if (pts.length >= 3) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.closePath();
          ctx.shadowColor = poly.color || '#6366f1';
          ctx.shadowBlur = isDark ? 12 : 6;
          ctx.fillStyle = 'rgba(99, 102, 241, 0.12)';
          ctx.fill();
          ctx.strokeStyle = poly.color || '#6366f1';
          ctx.lineWidth = 2.2;
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }
      });

      // Live Rubber-Band Segment Preview during Drag-to-Draw Length
      if (dragDraftSeg) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(dragDraftSeg.x1, dragDraftSeg.y1);
        ctx.lineTo(dragDraftSeg.x2, dragDraftSeg.y2);
        ctx.stroke();
        const dCm = pxToCm(Math.hypot(dragDraftSeg.x2 - dragDraftSeg.x1, dragDraftSeg.y2 - dragDraftSeg.y1));
        ctx.setLineDash([]);
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        const txt = `Kéo độ dài: ${dCm} cm`;
        const tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(dragDraftSeg.x2 + 10, dragDraftSeg.y2 - 24, tw + 12, 20);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(txt, dragDraftSeg.x2 + 16, dragDraftSeg.y2 - 10);
        ctx.restore();
      }

      // Draw Circles
      freeCircles.forEach((c) => {
        const center = pointMap.get(c.centerId);
        const radPt = pointMap.get(c.radiusPtId);
        if (center && radPt) {
          const radius = dist(center, radPt);
          ctx.save();
          ctx.beginPath();
          ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
          ctx.shadowColor = c.color || '#06b6d4';
          ctx.shadowBlur = isDark ? 10 : 4;
          ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
          ctx.fill();
          ctx.strokeStyle = c.color || '#06b6d4';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();

          // Radius dashed line
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#0891b2';
          ctx.beginPath();
          ctx.moveTo(center.x, center.y);
          ctx.lineTo(radPt.x, radPt.y);
          ctx.stroke();
          ctx.restore();

          if (showMeasurements) {
            const midX = (center.x + radPt.x) / 2;
            const midY = (center.y + radPt.y) / 2;
            ctx.fillStyle = '#0891b2';
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.fillText(`R = ${pxToCm(radius)}cm`, midX + 6, midY - 6);
          }
        }
      });

      // Draw Segments
      freeSegments.forEach((seg) => {
        const p1 = pointMap.get(seg.p1Id);
        const p2 = pointMap.get(seg.p2Id);
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = seg.color || (isDark ? '#e2e8f0' : '#1e293b');
          ctx.lineWidth = 2.4;
          if (seg.style === 'dashed') {
            ctx.setLineDash([5, 4]);
          } else {
            ctx.setLineDash([]);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          // Length Measurement
          if (showMeasurements && seg.showLength !== false) {
            const lengthCm = pxToCm(dist(p1, p2));
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;

            // Offset tag perpendicular to segment
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy);
            const nx = len > 0 ? -dy / len : 0;
            const ny = len > 0 ? dx / len : 0;
            const tagX = midX + nx * 14;
            const tagY = midY + ny * 14;

            ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.fillText(`${p1.label}${p2.label} = ${lengthCm}cm`, tagX - 18, tagY + 3);
          }
        }
      });

      // Draw Angles
      freeAngles.forEach((ang) => {
        const vertex = pointMap.get(ang.vertexId);
        const p1 = pointMap.get(ang.p1Id);
        const p2 = pointMap.get(ang.p2Id);
        if (vertex && p1 && p2) {
          const angle1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
          const angle2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
          const currentDeg = computeAngleDeg(p1, vertex, p2);
          const arcRadius = 28;

          const isRightAngle = Math.abs(currentDeg - 90) < 1.5;

          if (isRightAngle) {
            // Draw Right Angle Square Marker
            const v1 = { x: (p1.x - vertex.x) / dist(p1, vertex), y: (p1.y - vertex.y) / dist(p1, vertex) };
            const v2 = { x: (p2.x - vertex.x) / dist(p2, vertex), y: (p2.y - vertex.y) / dist(p2, vertex) };
            const sq = 16;
            const c1 = { x: vertex.x + v1.x * sq, y: vertex.y + v1.y * sq };
            const c2 = { x: vertex.x + v2.x * sq, y: vertex.y + v2.y * sq };
            const corner = { x: c1.x + v2.x * sq, y: c1.y + v2.y * sq };

            ctx.beginPath();
            ctx.moveTo(c1.x, c1.y);
            ctx.lineTo(corner.x, corner.y);
            ctx.lineTo(c2.x, c2.y);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          } else {
            // Draw Arc
            ctx.beginPath();
            let start = angle1;
            let end = angle2;
            let diff = end - start;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;

            ctx.arc(vertex.x, vertex.y, arcRadius, start, start + diff, diff < 0);
            ctx.strokeStyle = ang.color || '#f59e0b';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Arc fill
            ctx.beginPath();
            ctx.moveTo(vertex.x, vertex.y);
            ctx.arc(vertex.x, vertex.y, arcRadius, start, start + diff, diff < 0);
            ctx.closePath();
            ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
            ctx.fill();
          }

          // Angle Text Label
          if (showMeasurements) {
            const midAngle = (angle1 + angle2) / 2;
            const labelDist = 42;
            const lx = vertex.x + Math.cos(midAngle) * labelDist;
            const ly = vertex.y + Math.sin(midAngle) * labelDist;
            ctx.fillStyle = '#d97706';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.fillText(`${currentDeg.toFixed(1)}°`, lx - 10, ly + 4);
          }
        }
      });

      // Draw Virtual Protractor
      if (protractor.visible) {
        ctx.save();
        ctx.translate(protractor.x, protractor.y);
        ctx.rotate((protractor.rotation * Math.PI) / 180);

        const prR = protractor.radius;
        // Transparent acrylic body
        ctx.beginPath();
        ctx.arc(0, 0, prR, 0, Math.PI, true);
        ctx.closePath();
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(224, 242, 254, 0.78)';
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner cutout
        ctx.beginPath();
        ctx.arc(0, 0, prR * 0.45, 0, Math.PI, true);
        ctx.closePath();
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.4)' : 'rgba(14, 116, 144, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Origin crosshair
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.moveTo(0, -12);
        ctx.lineTo(0, 12);
        ctx.stroke();

        // Degree markings 0° to 180°
        ctx.font = '8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let deg = 0; deg <= 180; deg += 1) {
          const rad = Math.PI - (deg * Math.PI) / 180;
          const isMajor = deg % 10 === 0;
          const isMedium = deg % 5 === 0;
          const tickLen = isMajor ? 12 : isMedium ? 8 : 4;

          const x1 = Math.cos(rad) * prR;
          const y1 = -Math.sin(rad) * prR;
          const x2 = Math.cos(rad) * (prR - tickLen);
          const y2 = -Math.sin(rad) * (prR - tickLen);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = isMajor ? '#0369a1' : isDark ? '#94a3b8' : '#64748b';
          ctx.lineWidth = isMajor ? 1.4 : 0.8;
          ctx.stroke();

          // Numbers at major intervals
          if (isMajor && deg > 0 && deg < 180) {
            const numX = Math.cos(rad) * (prR - 22);
            const numY = -Math.sin(rad) * (prR - 22);
            ctx.fillStyle = isDark ? '#f8fafc' : '#0369a1';
            ctx.fillText(`${deg}°`, numX, numY);
          }
        }

        // Rotation Handle indicator at 0° edge
        ctx.beginPath();
        ctx.arc(prR - 10, 0, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      }

      // Draw Virtual Ruler
      if (ruler.visible) {
        ctx.save();
        ctx.translate(ruler.x, ruler.y);
        ctx.rotate((ruler.rotation * Math.PI) / 180);

        const rLen = ruler.length;
        const rH = 46;

        // Ruler acrylic body
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.82)' : 'rgba(254, 243, 199, 0.82)';
        ctx.fillRect(0, -rH / 2, rLen, rH);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(0, -rH / 2, rLen, rH);

        // Centimeter & millimeter ticks (25px per cm)
        const cmPx = 25;
        const totalCm = Math.floor(rLen / cmPx);

        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillStyle = isDark ? '#f8fafc' : '#78350f';
        ctx.textAlign = 'center';

        for (let mm = 0; mm <= totalCm * 10; mm++) {
          const posX = (mm / 10) * cmPx;
          if (posX > rLen) break;
          const isCm = mm % 10 === 0;
          const isHalfCm = mm % 5 === 0;
          const tickH = isCm ? 14 : isHalfCm ? 9 : 5;

          ctx.beginPath();
          ctx.moveTo(posX, -rH / 2);
          ctx.lineTo(posX, -rH / 2 + tickH);
          ctx.strokeStyle = isCm ? '#b45309' : '#d97706';
          ctx.lineWidth = isCm ? 1.4 : 0.8;
          ctx.stroke();

          if (isCm) {
            ctx.fillText(`${mm / 10}`, posX, -rH / 2 + 24);
          }
        }

        ctx.restore();
      }

      // Draw Points with luminous halo
      freePoints.forEach((p) => {
        const isSelected = p.id === selectedPointId;
        const isPending = p.id === pendingPointId || polygonPendingIds.includes(p.id);
        const ptColor = isSelected ? '#ef4444' : isPending ? '#10b981' : '#3b82f6';

        ctx.save();
        ctx.fillStyle = isSelected ? 'rgba(239, 68, 68, 0.25)' : isPending ? 'rgba(16, 185, 129, 0.25)' : 'rgba(59, 130, 246, 0.22)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSelected ? 12 : 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = ptColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSelected ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.fillText(p.label, p.x + 10, p.y - 9);
        ctx.restore();
      });
    }

    // ==========================================
    // 2. THEOREM PRESETS RENDERING
    // ==========================================
    if (studioMode === 'presets') {
      const activePts = presetPoints[activePreset] || [];

      if (activePreset === 'pythagoras') {
        const pA = activePts.find((p) => p.id === 'A') || { x: 220, y: 150, label: 'A', id: 'A' };
        const pB = activePts.find((p) => p.id === 'B') || { x: 220, y: 350, label: 'B', id: 'B' };
        const pC = activePts.find((p) => p.id === 'C') || { x: 480, y: 350, label: 'C', id: 'C' };

        const c = dist(pA, pB);
        const a = dist(pB, pC);
        const b = dist(pA, pC);

        // Square AB (left)
        ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(pB.x - c, pA.y, c, c);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2563eb';
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.fillText(`c² = ${((c * c) / 1000).toFixed(1)}k`, pB.x - c / 2 - 25, pA.y + c / 2);

        // Square BC (bottom)
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.strokeStyle = '#10b981';
        ctx.beginPath();
        ctx.rect(pB.x, pB.y, a, a);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#059669';
        ctx.fillText(`a² = ${((a * a) / 1000).toFixed(1)}k`, pB.x + a / 2 - 25, pB.y + a / 2);

        // Square AC (hypotenuse)
        const dx = pC.x - pA.x;
        const dy = pC.y - pA.y;
        const nx = -dy;
        const ny = dx;

        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.strokeStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.lineTo(pC.x + nx, pC.y + ny);
        ctx.lineTo(pA.x + nx, pA.y + ny);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.fillText(`b² = ${((b * b) / 1000).toFixed(1)}k`, pA.x + nx / 2 + dx / 2 - 25, pA.y + ny / 2 + dy / 2);

        // Triangle ABC
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(241, 245, 249, 0.95)';
        ctx.strokeStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Right angle at B
        const sqSize = 16;
        ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pB.x, pB.y - sqSize);
        ctx.lineTo(pB.x + sqSize, pB.y - sqSize);
        ctx.lineTo(pB.x + sqSize, pB.y);
        ctx.stroke();
      } else if (activePreset === 'triangle_explorer') {
        const pA = activePts.find((p) => p.id === 'A') || { x: 300, y: 120, label: 'A', id: 'A' };
        const pB = activePts.find((p) => p.id === 'B') || { x: 180, y: 360, label: 'B', id: 'B' };
        const pC = activePts.find((p) => p.id === 'C') || { x: 460, y: 340, label: 'C', id: 'C' };

        // Triangle
        ctx.fillStyle = 'rgba(99, 102, 241, 0.12)';
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Centroid G
        const gX = (pA.x + pB.x + pC.x) / 3;
        const gY = (pA.y + pB.y + pC.y) / 3;

        // Medians
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.lineWidth = 1.2;

        const mBC = { x: (pB.x + pC.x) / 2, y: (pB.y + pC.y) / 2 };
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(mBC.x, mBC.y);
        ctx.stroke();

        const mAC = { x: (pA.x + pC.x) / 2, y: (pA.y + pC.y) / 2 };
        ctx.beginPath();
        ctx.moveTo(pB.x, pB.y);
        ctx.lineTo(mAC.x, mAC.y);
        ctx.stroke();
        ctx.restore();

        // Point G
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(gX, gY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText('G (Trọng tâm)', gX + 8, gY + 4);

        // Vertex angles
        const angA = computeAngleDeg(pB, pA, pC);
        const angB = computeAngleDeg(pA, pB, pC);
        const angC = computeAngleDeg(pA, pC, pB);

        ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(`∠A: ${angA.toFixed(1)}°`, pA.x - 15, pA.y - 14);
        ctx.fillText(`∠B: ${angB.toFixed(1)}°`, pB.x - 40, pB.y + 18);
        ctx.fillText(`∠C: ${angC.toFixed(1)}°`, pC.x + 10, pC.y + 18);
      } else if (activePreset === 'circle_tangent') {
        const pO = activePts.find((p) => p.id === 'O') || { x: 300, y: 250, label: 'O', id: 'O' };
        const pR = activePts.find((p) => p.id === 'R') || { x: 420, y: 250, label: 'R', id: 'R' };
        const pP = activePts.find((p) => p.id === 'P') || { x: 520, y: 160, label: 'P', id: 'P' };

        const radius = dist(pO, pR);

        // Circle
        ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Radius
        ctx.strokeStyle = '#0891b2';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();

        const dOP = dist(pO, pP);
        if (dOP > radius) {
          const theta = Math.acos(radius / dOP);
          const phi = Math.atan2(pP.y - pO.y, pP.x - pO.x);

          const t1X = pO.x + radius * Math.cos(phi - theta);
          const t1Y = pO.y + radius * Math.sin(phi - theta);
          const t2X = pO.x + radius * Math.cos(phi + theta);
          const t2Y = pO.y + radius * Math.sin(phi + theta);

          // Tangents
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pP.x, pP.y);
          ctx.lineTo(t1X, t1Y);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(pP.x, pP.y);
          ctx.lineTo(t2X, t2Y);
          ctx.stroke();

          // Normal radii
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.lineTo(t1X, t1Y);
          ctx.moveTo(pO.x, pO.y);
          ctx.lineTo(t2X, t2Y);
          ctx.stroke();
          ctx.restore();

          [
            { x: t1X, y: t1Y, l: 'T₁' },
            { x: t2X, y: t2Y, l: 'T₂' }
          ].forEach((t) => {
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.font = '11px "JetBrains Mono", monospace';
            ctx.fillText(t.l, t.x + 6, t.y - 6);
          });
        }
      } else if (activePreset === 'spatial_pyramid') {
        const rad = (spatialRotation * Math.PI) / 180;
        const cosR = Math.cos(rad);
        const sinR = Math.sin(rad);

        const centerX = width / 2;
        const baseY = height / 2 + 70;
        const baseR = 130;

        const baseLocal = [
          { x: -baseR, y: -baseR * 0.5 },
          { x: baseR, y: -baseR * 0.5 },
          { x: baseR, y: baseR * 0.5 },
          { x: -baseR, y: baseR * 0.5 }
        ];

        const proj = baseLocal.map((pt) => {
          const rotX = pt.x * cosR - pt.y * sinR;
          const rotY = (pt.x * sinR + pt.y * cosR) * 0.5;
          return { x: centerX + rotX, y: baseY + rotY };
        });

        const apexS = { x: centerX, y: baseY - spatialHeight };
        const centerO = {
          x: (proj[0].x + proj[1].x + proj[2].x + proj[3].x) / 4,
          y: (proj[0].y + proj[1].y + proj[2].y + proj[3].y) / 4
        };

        // Dashed altitude SO
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(apexS.x, apexS.y);
        ctx.lineTo(centerO.x, centerO.y);
        ctx.stroke();

        // Base diagonals
        ctx.strokeStyle = isDark ? '#475569' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(proj[0].x, proj[0].y);
        ctx.lineTo(proj[2].x, proj[2].y);
        ctx.moveTo(proj[1].x, proj[1].y);
        ctx.lineTo(proj[3].x, proj[3].y);
        ctx.stroke();

        // Hidden edges
        ctx.beginPath();
        ctx.moveTo(proj[0].x, proj[0].y);
        ctx.lineTo(proj[1].x, proj[1].y);
        ctx.moveTo(proj[0].x, proj[0].y);
        ctx.lineTo(proj[3].x, proj[3].y);
        ctx.moveTo(apexS.x, apexS.y);
        ctx.lineTo(proj[0].x, proj[0].y);
        ctx.stroke();
        ctx.restore();

        // Visible Base edges
        ctx.strokeStyle = isDark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(proj[3].x, proj[3].y);
        ctx.lineTo(proj[2].x, proj[2].y);
        ctx.lineTo(proj[1].x, proj[1].y);
        ctx.stroke();

        // Visible Side edges
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(apexS.x, apexS.y);
        ctx.lineTo(proj[1].x, proj[1].y);
        ctx.moveTo(apexS.x, apexS.y);
        ctx.lineTo(proj[2].x, proj[2].y);
        ctx.moveTo(apexS.x, apexS.y);
        ctx.lineTo(proj[3].x, proj[3].y);
        ctx.stroke();

        // Labels
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText('S (Đỉnh)', apexS.x - 8, apexS.y - 10);
        ctx.fillText('A', proj[0].x - 14, proj[0].y);
        ctx.fillText('B', proj[1].x + 8, proj[1].y);
        ctx.fillText('C', proj[2].x + 8, proj[2].y + 14);
        ctx.fillText('D', proj[3].x - 14, proj[3].y + 14);
        ctx.fillStyle = '#ef4444';
        ctx.fillText('O (Tâm đáy)', centerO.x + 6, centerO.y - 6);
      } else if (activePreset === 'inscribed_quad') {
        const cx = width / 2;
        const cy = height / 2;
        const rad = Math.min(width, height) * 0.34;

        // Circumcircle
        ctx.fillStyle = 'rgba(14, 165, 233, 0.06)';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Center O
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText('O', cx + 6, cy + 12);

        // Snap vertices onto circle visually while keeping their angular position
        const snapToCircle = (pt: { x: number; y: number }, fallbackAngle: number) => {
          const ang = Math.atan2(pt.y - cy, pt.x - cx);
          const a = Number.isFinite(ang) ? ang : fallbackAngle;
          return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
        };

        const rawA = activePts.find((p) => p.id === 'A') || { x: cx - 100, y: cy - 100 };
        const rawB = activePts.find((p) => p.id === 'B') || { x: cx + 100, y: cy - 100 };
        const rawC = activePts.find((p) => p.id === 'C') || { x: cx + 120, y: cy + 80 };
        const rawD = activePts.find((p) => p.id === 'D') || { x: cx - 120, y: cy + 80 };

        const qPts = [
          { ...snapToCircle(rawA, -2.35), label: 'A' },
          { ...snapToCircle(rawB, -0.78), label: 'B' },
          { ...snapToCircle(rawC, 0.65), label: 'C' },
          { ...snapToCircle(rawD, 2.45), label: 'D' }
        ];

        // Quadrilateral
        ctx.fillStyle = 'rgba(99, 102, 241, 0.14)';
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(qPts[0].x, qPts[0].y);
        qPts.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Diagonals
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(qPts[0].x, qPts[0].y);
        ctx.lineTo(qPts[2].x, qPts[2].y);
        ctx.moveTo(qPts[1].x, qPts[1].y);
        ctx.lineTo(qPts[3].x, qPts[3].y);
        ctx.stroke();
        ctx.restore();

        const angA = computeAngleDeg(qPts[3], qPts[0], qPts[1]);
        const angB = computeAngleDeg(qPts[0], qPts[1], qPts[2]);
        const angC = computeAngleDeg(qPts[1], qPts[2], qPts[3]);
        const angD = computeAngleDeg(qPts[2], qPts[3], qPts[0]);

        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`∠A=${angA.toFixed(1)}°`, qPts[0].x - 35, qPts[0].y - 12);
        ctx.fillText(`∠B=${angB.toFixed(1)}°`, qPts[1].x + 8, qPts[1].y - 12);
        ctx.fillText(`∠C=${angC.toFixed(1)}°`, qPts[2].x + 8, qPts[2].y + 18);
        ctx.fillText(`∠D=${angD.toFixed(1)}°`, qPts[3].x - 52, qPts[3].y + 18);

        ctx.fillStyle = '#10b981';
        ctx.fillText(`∠A + ∠C = ${(angA + angC).toFixed(1)}° | ∠B + ∠D = ${(angB + angD).toFixed(1)}°`, 16, 26);
      } else if (activePreset === 'vector_parallelogram') {
        const pO = activePts.find((p) => p.id === 'O') || { x: 180, y: 330, label: 'O', id: 'O' };
        const pA = activePts.find((p) => p.id === 'A') || { x: 360, y: 330, label: 'A', id: 'A' };
        const pB = activePts.find((p) => p.id === 'B') || { x: 260, y: 190, label: 'B', id: 'B' };
        const pC = { x: pA.x + (pB.x - pO.x), y: pA.y + (pB.y - pO.y) };

        const drawArrow = (from: { x: number; y: number }, to: { x: number; y: number }, color: string, widthPx = 2.8) => {
          const headLen = 11;
          const angle = Math.atan2(to.y - from.y, to.x - from.x);
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = widthPx;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(to.x, to.y);
          ctx.lineTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        };

        // Parallelogram dashed completion
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
        ctx.restore();

        // Fill parallelogram
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pA.x, pA.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.closePath();
        ctx.fill();

        drawArrow(pO, pA, '#3b82f6');
        drawArrow(pO, pB, '#f59e0b');
        drawArrow(pO, pC, '#10b981', 3.2);

        const u = { x: (pA.x - pO.x) / 25, y: (pO.y - pA.y) / 25 };
        const v = { x: (pB.x - pO.x) / 25, y: (pO.y - pB.y) / 25 };
        const dot = u.x * v.x + u.y * v.y;
        const theta = computeAngleDeg(pA, pO, pB);

        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`C = O + OA + OB`, pC.x + 8, pC.y - 6);
        ctx.fillStyle = '#10b981';
        ctx.fillText(
          `OA=(${u.x.toFixed(1)}; ${u.y.toFixed(1)}) · OB=(${v.x.toFixed(1)}; ${v.y.toFixed(1)}) · Tích vô hướng = ${dot.toFixed(2)} · ∠(OA,OB) = ${theta.toFixed(1)}°`,
          16,
          26
        );
      } else if (activePreset === 'conic_ellipse') {
        const cx = width / 2;
        const cy = height / 2;
        const a = Math.min(width * 0.36, 185);
        const b = Math.min(height * 0.28, 115);
        const cFocus = Math.sqrt(Math.max(1, a * a - b * b));
        const F1 = { x: cx - cFocus, y: cy };
        const F2 = { x: cx + cFocus, y: cy };

        const rawM = activePts.find((p) => p.id === 'M') || { x: cx + 70, y: cy - 85 };
        const tAngle = Math.atan2((rawM.y - cy) / b, (rawM.x - cx) / a);
        const M = { x: cx + a * Math.cos(tAngle), y: cy + b * Math.sin(tAngle) };

        // Axes through center
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(100, 116, 139, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - a - 30, cy);
        ctx.lineTo(cx + a + 30, cy);
        ctx.moveTo(cx, cy - b - 30);
        ctx.lineTo(cx, cy + b + 30);
        ctx.stroke();
        ctx.restore();

        // Ellipse curve
        ctx.fillStyle = 'rgba(168, 85, 247, 0.08)';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Segments MF1 and MF2
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(F1.x, F1.y);
        ctx.lineTo(M.x, M.y);
        ctx.lineTo(F2.x, F2.y);
        ctx.stroke();

        // Foci F1, F2
        [
          { pt: F1, l: 'F₁(-c;0)' },
          { pt: F2, l: 'F₂(c;0)' }
        ].forEach((f) => {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(f.pt.x, f.pt.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.fillText(f.l, f.pt.x - 20, f.pt.y + 18);
        });

        const d1 = dist(M, F1) / 25;
        const d2 = dist(M, F2) / 25;
        const twoA = (2 * a) / 25;
        ctx.fillStyle = '#a855f7';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          `MF₁ = ${d1.toFixed(2)} cm · MF₂ = ${d2.toFixed(2)} cm · MF₁ + MF₂ = ${(d1 + d2).toFixed(2)} cm (= 2a = ${twoA.toFixed(2)} cm)`,
          16,
          26
        );
      } else if (activePreset === 'circle_chords_angles') {
        const cx = width / 2;
        const cy = height / 2 + 8;
        const r = Math.min(width, height) * 0.34;
        const O = { x: cx, y: cy };

        const projectOnCircle = (pt: GeoPoint) => {
          const ang = Math.atan2(pt.y - cy, pt.x - cx);
          return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) };
        };

        const rawA = activePts.find((p) => p.id === 'A') || { id: 'A', x: cx - 80, y: cy - 60, label: 'A' };
        const rawB = activePts.find((p) => p.id === 'B') || { id: 'B', x: cx + 80, y: cy - 60, label: 'B' };
        const rawC = activePts.find((p) => p.id === 'C') || { id: 'C', x: cx + 20, y: cy + r, label: 'C' };

        const A = projectOnCircle(rawA);
        const B = projectOnCircle(rawB);
        const C = projectOnCircle(rawC);
        const H = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };

        // Circle (O; R)
        ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Central Angle AOB filled sector wedge
        const aO = Math.atan2(A.y - cy, A.x - cx);
        const bO = Math.atan2(B.y - cy, B.x - cx);
        let diffO = bO - aO;
        while (diffO <= -Math.PI) diffO += Math.PI * 2;
        while (diffO > Math.PI) diffO -= Math.PI * 2;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.arc(O.x, O.y, r * 0.36, aO, aO + diffO, diffO < 0);
        ctx.closePath();
        ctx.fill();

        // Radii OA, OB and perpendicular distance OH ⊥ AB
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(O.x, O.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();

        // Perpendicular OH (midpoint theorem)
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(H.x, H.y);
        ctx.stroke();
        ctx.restore();

        // Chord AB & Inscribed Triangle sides CA, CB
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();

        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(C.x, C.y);
        ctx.lineTo(A.x, A.y);
        ctx.moveTo(C.x, C.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();

        // Tangent line at A (to show tangent-chord angle)
        const txDir = { x: -(A.y - cy), y: A.x - cx };
        const tLen = Math.hypot(txDir.x, txDir.y) || 1;
        const ux = txDir.x / tLen;
        const uy = txDir.y / tLen;
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.x - ux * 110, A.y - uy * 110);
        ctx.lineTo(A.x + ux * 110, A.y + uy * 110);
        ctx.stroke();
        ctx.restore();

        // Points O and H
        [
          { pt: O, lbl: 'O', col: '#ef4444' },
          { pt: H, lbl: 'H (AH=HB)', col: '#ef4444' }
        ].forEach((m) => {
          ctx.fillStyle = m.col;
          ctx.beginPath();
          ctx.arc(m.pt.x, m.pt.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.fillText(m.lbl, m.pt.x + 8, m.pt.y + 14);
        });

        // Compute inscribed angle ∠ACB and central angle ∠AOB
        const vec = (p1: { x: number; y: number }, p2: { x: number; y: number }) => ({ x: p2.x - p1.x, y: p2.y - p1.y });
        const angleBetween = (v1: { x: number; y: number }, v2: { x: number; y: number }) => {
          const d1 = Math.hypot(v1.x, v1.y) || 1;
          const d2 = Math.hypot(v2.x, v2.y) || 1;
          const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (d1 * d2)));
          return (Math.acos(cos) * 180) / Math.PI;
        };
        const centralDeg = angleBetween(vec(O, A), vec(O, B));
        const inscribedDeg = angleBetween(vec(C, A), vec(C, B));
        const chordCm = (dist(A, B) / 25).toFixed(2);
        const ohCm = (dist(O, H) / 25).toFixed(2);
        const rCm = (r / 25).toFixed(2);

        ctx.fillStyle = '#0ea5e9';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          `R=${rCm}cm · Dây AB=${chordCm}cm · OH=${ohCm}cm · ∠AOB=${centralDeg.toFixed(1)}° · ∠ACB=${inscribedDeg.toFixed(1)}°`,
          14,
          26
        );
      } else if (activePreset === 'circle_secant_power') {
        const cx = width * 0.42;
        const cy = height * 0.54;
        const r = Math.min(width, height) * 0.3;
        const O = { x: cx, y: cy };

        const rawP = activePts.find((p) => p.id === 'P') || { x: cx + r + 110, y: cy - 60 };
        const rawA = activePts.find((p) => p.id === 'A') || { x: cx - 70, y: cy - 75 };

        // Enforce P strictly outside circle (dist > r + 24)
        let dxP = rawP.x - cx;
        let dyP = rawP.y - cy;
        let dP = Math.hypot(dxP, dyP) || 1;
        if (dP < r + 28) {
          dxP = (dxP / dP) * (r + 28);
          dyP = (dyP / dP) * (r + 28);
          dP = r + 28;
        }
        const P = { x: cx + dxP, y: cy + dyP };

        // Project direction from P through A on circle to construct secant PAB
        const angA = Math.atan2(rawA.y - cy, rawA.x - cx);
        const A = { x: cx + r * Math.cos(angA), y: cy + r * Math.sin(angA) };

        // Solve line P + t * u intersecting circle centered at O with radius r
        const dirX = A.x - P.x;
        const dirY = A.y - P.y;
        const lenD = Math.hypot(dirX, dirY) || 1;
        const ux = dirX / lenD;
        const uy = dirY / lenD;
        const ocX = P.x - O.x;
        const ocY = P.y - O.y;
        const bCoef = 2 * (ocX * ux + ocY * uy);
        const cCoef = ocX * ocX + ocY * ocY - r * r;
        const disc = Math.max(0, bCoef * bCoef - 4 * cCoef);
        const t1 = (-bCoef - Math.sqrt(disc)) / 2;
        const t2 = (-bCoef + Math.sqrt(disc)) / 2;
        const B = { x: P.x + t1 * ux, y: P.y + t1 * uy };
        const A2 = { x: P.x + t2 * ux, y: P.y + t2 * uy };

        // Tangents from P
        const angPO = Math.atan2(O.y - P.y, O.x - P.x);
        const alpha = Math.asin(Math.min(0.99, r / dP));
        const ptLen = Math.sqrt(Math.max(0, dP * dP - r * r));
        const T1 = { x: P.x + ptLen * Math.cos(angPO + alpha), y: P.y + ptLen * Math.sin(angPO + alpha) };

        // Circle
        ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Radius OT1 perpendicular to PT1
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(T1.x, T1.y);
        ctx.stroke();
        ctx.restore();

        // Tangent PT1
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(P.x, P.y);
        ctx.lineTo(T1.x, T1.y);
        ctx.stroke();

        // Secant P -> B -> A2
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(P.x, P.y);
        ctx.lineTo(A2.x, A2.y);
        ctx.stroke();

        // Points O, B, T1, A2
        [
          { pt: O, lbl: 'O', col: '#ef4444' },
          { pt: B, lbl: 'B', col: '#10b981' },
          { pt: A2, lbl: 'A′', col: '#10b981' },
          { pt: T1, lbl: 'T', col: '#f59e0b' }
        ].forEach((m) => {
          ctx.fillStyle = m.col;
          ctx.beginPath();
          ctx.arc(m.pt.x, m.pt.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.fillText(m.lbl, m.pt.x + 7, m.pt.y - 6);
        });

        const pbCm = dist(P, B) / 25;
        const paCm = dist(P, A2) / 25;
        const ptCm = dist(P, T1) / 25;
        ctx.fillStyle = '#8b5cf6';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          `PB=${pbCm.toFixed(2)} · PA′=${paCm.toFixed(2)} ⇒ PB·PA′ = ${(pbCm * paCm).toFixed(2)} | PT² = ${(ptCm * ptCm).toFixed(2)}`,
          14,
          26
        );
      } else if (activePreset === 'two_circles_relative') {
        const O1 = activePts.find((p) => p.id === 'O1') || { x: 225, y: 250 };
        const R1Pt = activePts.find((p) => p.id === 'R1') || { x: 330, y: 250 };
        const O2 = activePts.find((p) => p.id === 'O2') || { x: 430, y: 250 };
        const R2Pt = activePts.find((p) => p.id === 'R2') || { x: 505, y: 250 };

        const r1 = Math.max(24, dist(O1, R1Pt));
        const r2 = Math.max(24, dist(O2, R2Pt));
        const d = dist(O1, O2);

        // Circle 1
        ctx.fillStyle = 'rgba(14, 165, 233, 0.1)';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(O1.x, O1.y, r1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Circle 2
        ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(O2.x, O2.y, r2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Centerline O1O2
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#475569';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(O1.x, O1.y);
        ctx.lineTo(O2.x, O2.y);
        ctx.stroke();
        ctx.restore();

        // Check intersection points
        const eps = 5;
        let statusText = '';
        if (d > r1 + r2 + eps) {
          statusText = 'Ngoài nhau (d > R₁ + R₂ · 0 giao điểm)';
        } else if (Math.abs(d - (r1 + r2)) <= eps) {
          statusText = 'Tiếp xúc ngoài (d = R₁ + R₂ · 1 giao điểm)';
        } else if (d < Math.abs(r1 - r2) - eps) {
          statusText = 'Đựng nhau (d < |R₁ - R₂| · 0 giao điểm)';
        } else if (Math.abs(d - Math.abs(r1 - r2)) <= eps) {
          statusText = 'Tiếp xúc trong (d = |R₁ - R₂| · 1 giao điểm)';
        } else {
          statusText = 'Cắt nhau tại 2 điểm (|R₁-R₂| < d < R₁+R₂)';
          const a = (r1 * r1 - r2 * r2 + d * d) / (2 * Math.max(1, d));
          const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
          const ux = (O2.x - O1.x) / Math.max(1, d);
          const uy = (O2.y - O1.y) / Math.max(1, d);
          const px = O1.x + a * ux;
          const py = O1.y + a * uy;
          const M1 = { x: px + h * -uy, y: py + h * ux };
          const M2 = { x: px - h * -uy, y: py - h * ux };

          // Common chord M1M2 perpendicular to O1O2
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(M1.x, M1.y);
          ctx.lineTo(M2.x, M2.y);
          ctx.stroke();

          [
            { pt: M1, lbl: 'M' },
            { pt: M2, lbl: 'N' }
          ].forEach((m) => {
            ctx.fillStyle = '#10b981';
            ctx.beginPath();
            ctx.arc(m.pt.x, m.pt.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.fillText(m.lbl, m.pt.x + 7, m.pt.y - 6);
          });
        }

        ctx.fillStyle = '#0ea5e9';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          `R₁=${(r1 / 25).toFixed(1)} · R₂=${(r2 / 25).toFixed(1)} · d=${(d / 25).toFixed(1)}cm ⇒ ${statusText}`,
          14,
          26
        );
      } else if (activePreset === 'geometric_transform') {
        const pA = activePts.find((p) => p.id === 'A') || { x: 140, y: 270, label: 'A', id: 'A' };
        const pB = activePts.find((p) => p.id === 'B') || { x: 230, y: 270, label: 'B', id: 'B' };
        const pC = activePts.find((p) => p.id === 'C') || { x: 175, y: 185, label: 'C', id: 'C' };
        const pV = activePts.find((p) => p.id === 'V') || { x: 310, y: 215, label: 'I / v⃗', id: 'V' };

        const mapPt = (pt: { x: number; y: number }) => {
          if (transformKind === 'translation') {
            const dx = pV.x - 180;
            const dy = pV.y - 240;
            return { x: pt.x + dx, y: pt.y + dy };
          }
          if (transformKind === 'rotation') {
            const rad = (-transformAngleDeg * Math.PI) / 180;
            const rx = pt.x - pV.x;
            const ry = pt.y - pV.y;
            return {
              x: pV.x + rx * Math.cos(rad) - ry * Math.sin(rad),
              y: pV.y + rx * Math.sin(rad) + ry * Math.cos(rad)
            };
          }
          return {
            x: pV.x + transformScaleK * (pt.x - pV.x),
            y: pV.y + transformScaleK * (pt.y - pV.y)
          };
        };

        const pAp = mapPt(pA);
        const pBp = mapPt(pB);
        const pCp = mapPt(pC);

        // Original triangle ABC
        ctx.fillStyle = 'rgba(20, 184, 166, 0.2)';
        ctx.strokeStyle = '#0d9488';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Correspondence rays or vectors
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.7)' : 'rgba(100, 116, 139, 0.7)';
        ctx.lineWidth = 1.4;
        [
          [pA, pAp],
          [pB, pBp],
          [pC, pCp]
        ].forEach(([src, dst]) => {
          ctx.beginPath();
          if (transformKind === 'homothety') {
            ctx.moveTo(pV.x, pV.y);
            ctx.lineTo(src.x, src.y);
            ctx.lineTo(dst.x, dst.y);
          } else {
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(dst.x, dst.y);
          }
          ctx.stroke();
        });
        ctx.restore();

        // Rotation arcs if rotation
        if (transformKind === 'rotation') {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
          ctx.lineWidth = 1.3;
          [pA, pB, pC].forEach((pt) => {
            const rad = dist(pV, pt);
            const a0 = Math.atan2(pt.y - pV.y, pt.x - pV.x);
            const dRad = (-transformAngleDeg * Math.PI) / 180;
            ctx.beginPath();
            ctx.arc(pV.x, pV.y, rad, a0, a0 + dRad, dRad < 0);
            ctx.stroke();
          });
        }

        // Translation vector arrow
        if (transformKind === 'translation') {
          const base = { x: 180, y: 240 };
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(base.x, base.y);
          ctx.lineTo(pV.x, pV.y);
          ctx.stroke();
          const ang = Math.atan2(pV.y - base.y, pV.x - base.x);
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.moveTo(pV.x, pV.y);
          ctx.lineTo(pV.x - 10 * Math.cos(ang - 0.4), pV.y - 10 * Math.sin(ang - 0.4));
          ctx.lineTo(pV.x - 10 * Math.cos(ang + 0.4), pV.y - 10 * Math.sin(ang + 0.4));
          ctx.closePath();
          ctx.fill();
        }

        // Transformed triangle A'B'C'
        ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pAp.x, pAp.y);
        ctx.lineTo(pBp.x, pBp.y);
        ctx.lineTo(pCp.x, pCp.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        [
          { pt: pAp, lbl: "A'" },
          { pt: pBp, lbl: "B'" },
          { pt: pCp, lbl: "C'" }
        ].forEach(({ pt, lbl }) => {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isDark ? '#fde68a' : '#b45309';
          ctx.font = 'bold 12px "JetBrains Mono", monospace';
          ctx.fillText(lbl, pt.x + 8, pt.y - 7);
        });

        const areaOrig = Math.abs((pA.x * (pB.y - pC.y) + pB.x * (pC.y - pA.y) + pC.x * (pA.y - pB.y)) / 2) / 625;
        const ratio = transformKind === 'homothety' ? Math.abs(transformScaleK) : 1;
        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        const modeTxt =
          transformKind === 'translation'
            ? `Tịnh tiến v⃗ = (${((pV.x - 180) / 25).toFixed(1)}; ${((240 - pV.y) / 25).toFixed(1)})`
            : transformKind === 'rotation'
            ? `Phép quay Q(I, ${transformAngleDeg}°) · Bảo toàn khoảng cách`
            : `Vị tự V(I, k=${transformScaleK.toFixed(1)}) · S'/S = k² = ${(ratio * ratio).toFixed(2)}`;
        ctx.fillText(`${modeTxt} · S=${areaOrig.toFixed(2)} ⇒ S'=${(areaOrig * ratio * ratio).toFixed(2)}`, 14, 26);
      } else if (activePreset === 'complex_plane') {
        const ox = Math.round(width / 2);
        const oy = Math.round(height / 2);
        const unit = 50; // 50px = 1 unit

        // Real and Imaginary axes
        ctx.strokeStyle = isDark ? '#64748b' : '#475569';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(20, oy);
        ctx.lineTo(width - 20, oy);
        ctx.moveTo(ox, 20);
        ctx.lineTo(ox, height - 20);
        ctx.stroke();

        // Unit circle |z| = 1 and |z| = 2
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ox, oy, unit, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ox, oy, unit * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText('Re (x)', width - 58, oy - 8);
        ctx.fillText('Im (yi)', ox + 8, 28);
        ctx.fillText('O', ox - 14, oy + 14);

        const p1 = activePts.find((p) => p.id === 'Z1') || { x: ox + 100, y: oy - 75, label: 'z₁', id: 'Z1' };
        const p2 = activePts.find((p) => p.id === 'Z2') || { x: ox - 50, y: oy - 100, label: 'z₂', id: 'Z2' };

        const z1r = (p1.x - ox) / unit;
        const z1i = (oy - p1.y) / unit;
        const z2r = (p2.x - ox) / unit;
        const z2i = (oy - p2.y) / unit;

        let zr = z1r + z2r;
        let zi = z1i + z2i;
        let opSym = 'z₁ + z₂';
        if (complexOp === 'diff') {
          zr = z1r - z2r;
          zi = z1i - z2i;
          opSym = 'z₁ − z₂';
        } else if (complexOp === 'product') {
          zr = z1r * z2r - z1i * z2i;
          zi = z1r * z2i + z1i * z2r;
          opSym = 'z₁ · z₂';
        }
        const pRes = { x: ox + zr * unit, y: oy - zi * unit };

        const drawVec = (target: { x: number; y: number }, col: string, dashed = false) => {
          ctx.save();
          if (dashed) ctx.setLineDash([5, 4]);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
          ctx.restore();
        };

        drawVec(p1, '#3b82f6');
        drawVec(p2, '#10b981');
        if (complexOp === 'sum') {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(pRes.x, pRes.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          ctx.restore();
        }
        drawVec(pRes, '#f59e0b');

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(pRes.x, pRes.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#fde68a' : '#b45309';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(opSym, pRes.x + 8, pRes.y - 8);

        const fmtZ = (a: number, b: number) => `${a.toFixed(1)} ${b >= 0 ? '+' : '−'} ${Math.abs(b).toFixed(1)}i`;
        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          `z₁=${fmtZ(z1r, z1i)} (|z₁|=${Math.hypot(z1r, z1i).toFixed(2)}) · z₂=${fmtZ(z2r, z2i)} · ${opSym}=${fmtZ(zr, zi)}`,
          14,
          24
        );
      } else if (activePreset === 'number_fractions_2d') {
        const pA = activePts.find((p) => p.id === 'A') || { x: 225, y: 120 };
        const pB = activePts.find((p) => p.id === 'B') || { x: 375, y: 120 };
        const pP = activePts.find((p) => p.id === 'P') || { x: 350, y: 240 };

        const trackLeft = 75;
        const trackRight = Math.max(trackLeft + 260, rect.width - 75);
        const lineY = 120;
        const tickW = (trackRight - trackLeft) / 12; // -6 .. +6
        const originX = trackLeft + 6 * tickW;

        ctx.strokeStyle = isDark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(trackLeft - 15, lineY);
        ctx.lineTo(trackRight + 15, lineY);
        ctx.stroke();

        for (let i = -6; i <= 6; i++) {
          const tx = originX + i * tickW;
          ctx.strokeStyle = i === 0 ? '#f59e0b' : '#64748b';
          ctx.lineWidth = i === 0 ? 2.6 : 1.3;
          ctx.beginPath();
          ctx.moveTo(tx, lineY - 7);
          ctx.lineTo(tx, lineY + 7);
          ctx.stroke();
          ctx.fillStyle = i === 0 ? '#f59e0b' : (isDark ? '#cbd5e1' : '#334155');
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(i), tx, lineY + 22);
        }

        const v1 = Math.round(((pA.x - originX) / tickW) * 2) / 2;
        const v2 = Math.round(((pB.x - originX) / tickW) * 2) / 2;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(originX, lineY - 8);
        ctx.quadraticCurveTo((originX + pA.x) / 2, lineY - 46, pA.x, lineY - 8);
        ctx.stroke();
        ctx.strokeStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(pA.x, lineY - 8);
        ctx.quadraticCurveTo((pA.x + pB.x) / 2, lineY - 52, pB.x, lineY - 8);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(`Trục số nguyên & Hữu tỉ: x₁ = ${v1.toFixed(1)} · x₂ = ${v2.toFixed(1)} · Khoảng cách |x₂ − x₁| = ${Math.abs(v2 - v1).toFixed(1)}`, 18, 32);

        // Lower visual fraction bar (denominator = 8)
        const denom = 8;
        const fracNorm = Math.max(0.125, Math.min(1, (pP.x - trackLeft) / (trackRight - trackLeft)));
        const numer = Math.max(1, Math.min(denom, Math.round(fracNorm * denom)));
        const barY = 235;
        const barW = trackRight - trackLeft;
        const cellW = barW / denom;
        for (let i = 0; i < denom; i++) {
          ctx.fillStyle = i < numer ? 'rgba(16, 185, 129, 0.72)' : 'rgba(100, 116, 139, 0.22)';
          ctx.fillRect(trackLeft + i * cellW + 2, barY, cellW - 4, 42);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(trackLeft + i * cellW + 2, barY, cellW - 4, 42);
        }
        const pct = ((numer / denom) * 100).toFixed(1);
        ctx.fillStyle = isDark ? '#6ee7b7' : '#047857';
        ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
        ctx.fillText(`Phân số trực quan: ${numer}/${denom} = ${(numer / denom).toFixed(3)} = ${pct}%  (Quy đồng ×3 = ${numer * 3}/${denom * 3})`, trackLeft, barY + 68);
      } else if (activePreset === 'angles_parallel') {
        const p1 = activePts.find((p) => p.id === 'P1') || { x: 240, y: 145 };
        const p2 = activePts.find((p) => p.id === 'P2') || { x: 375, y: 345 };
        const yTop = 145;
        const yBot = 305;
        const leftX = 45;
        const rightX = Math.max(420, rect.width - 45);

        // Two parallel lines a // b
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.8;
        [yTop, yBot].forEach((yy, idx) => {
          ctx.beginPath();
          ctx.moveTo(leftX, yy);
          ctx.lineTo(rightX, yy);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 12px "JetBrains Mono", monospace';
          ctx.fillText(idx === 0 ? 'đường thẳng a' : 'đường thẳng b (a // b)', leftX + 6, yy - 10);
        });

        // Transversal line passing through p1 and p2
        const dx = p2.x - p1.x;
        const dy = Math.abs(p2.y - p1.y) < 35 ? 160 : p2.y - p1.y;
        const tTop = (60 - p1.y) / dy;
        const tBot = (rect.height - 45 - p1.y) / dy;
        const tx1 = p1.x + dx * tTop;
        const tx2 = p1.x + dx * tBot;

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(tx1, 60);
        ctx.lineTo(tx2, rect.height - 45);
        ctx.stroke();

        // Intersection points A (on a) and B (on b)
        const tA = (yTop - p1.y) / dy;
        const tB = (yBot - p1.y) / dy;
        const ax = p1.x + dx * tA;
        const bx = p1.x + dx * tB;

        const thetaRad = Math.atan2(dy, dx);
        let acuteDeg = Math.abs((thetaRad * 180) / Math.PI);
        if (acuteDeg > 90) acuteDeg = 180 - acuteDeg;
        const obtuseDeg = 180 - acuteDeg;

        // Angle arcs at A and B highlighting alternate interior & corresponding angles
        ctx.fillStyle = 'rgba(16, 185, 129, 0.38)';
        ctx.beginPath();
        ctx.moveTo(ax, yTop);
        ctx.arc(ax, yTop, 28, 0, Math.atan2(dy, dx), dy < 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.beginPath();
        ctx.moveTo(bx, yBot);
        ctx.arc(bx, yBot, 28, Math.PI, Math.PI + Math.atan2(dy, dx), dy < 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(`So le trong & Đồng vị bằng nhau: α = ${acuteDeg.toFixed(1)}° · Kề bù / Trong cùng phía: β = ${obtuseDeg.toFixed(1)}° (α + β = 180°)`, 18, 28);
      } else if (activePreset === 'quadrilaterals_sym') {
        const A = activePts.find((p) => p.id === 'A') || { x: 215, y: 150 };
        const B = activePts.find((p) => p.id === 'B') || { x: 400, y: 150 };
        const C = activePts.find((p) => p.id === 'C') || { x: 435, y: 330 };
        const D = activePts.find((p) => p.id === 'D') || { x: 185, y: 330 };

        ctx.fillStyle = 'rgba(99, 102, 241, 0.14)';
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.lineTo(D.x, D.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Diagonals AC & BD
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(C.x, C.y);
        ctx.moveTo(B.x, B.y);
        ctx.lineTo(D.x, D.y);
        ctx.stroke();
        ctx.restore();

        const angA = computeAngleDeg(D, A, B);
        const angB = computeAngleDeg(A, B, C);
        const angC = computeAngleDeg(B, C, D);
        const angD = computeAngleDeg(C, D, A);
        const sumDeg = angA + angB + angC + angD;

        const lenAB = pxToCm(dist(A, B));
        const lenBC = pxToCm(dist(B, C));
        const lenCD = pxToCm(dist(C, D));
        const lenDA = pxToCm(dist(D, A));
        const diagAC = pxToCm(dist(A, C));
        const diagBD = pxToCm(dist(B, D));

        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
        ctx.fillText(`Tổng 4 góc tứ giác: ∠A+∠B+∠C+∠D = ${sumDeg.toFixed(0)}° · Đường chéo AC=${diagAC}cm, BD=${diagBD}cm`, 16, 26);
        ctx.fillStyle = isDark ? '#93c5fd' : '#1d4ed8';
        ctx.fillText(`Cạnh: AB=${lenAB} · BC=${lenBC} · CD=${lenCD} · DA=${lenDA} cm`, 16, rect.height - 16);
      } else if (activePreset === 'thales_similarity') {
        const A = activePts.find((p) => p.id === 'A') || { x: 310, y: 95 };
        const B = activePts.find((p) => p.id === 'B') || { x: 155, y: 355 };
        const C = activePts.find((p) => p.id === 'C') || { x: 475, y: 355 };
        const M = activePts.find((p) => p.id === 'M') || { x: 240, y: 212 };

        const abLen = Math.max(1, dist(A, B));
        const ratio = Math.max(0.2, Math.min(0.85, dist(A, M) / abLen));
        const mx = A.x + (B.x - A.x) * ratio;
        const my = A.y + (B.y - A.y) * ratio;
        const nx = A.x + (C.x - A.x) * ratio;
        const ny = A.y + (C.y - A.y) * ratio;

        ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Similar triangle AMN highlighted
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(nx, ny);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('N', nx + 8, ny - 6);

        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
        ctx.fillText(`Định lí Thalès (MN // BC): AM/AB = AN/AC = MN/BC = ${ratio.toFixed(2)} · S(ΔAMN)/S(ΔABC) = k² = ${(ratio * ratio).toFixed(2)}`, 14, 28);
      } else if (activePreset === 'stat_charts_2d') {
        const vals = ['H1', 'H2', 'H3', 'H4'].map((id, i) => {
          const pt = activePts.find((p) => p.id === id);
          const rawY = pt ? pt.y : 180 + i * 20;
          return Math.max(10, Math.min(100, Math.round(((350 - rawY) / 260) * 100)));
        });
        const total = vals.reduce((s, v) => s + v, 0);
        const baseY = 345;
        const cols = ['#38bdf8', '#10b981', '#f59e0b', '#a855f7'];
        const labels = ['Nhóm A', 'Nhóm B', 'Nhóm C', 'Nhóm D'];

        // Axis
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(110, 85);
        ctx.lineTo(110, baseY);
        ctx.lineTo(Math.max(490, rect.width - 170), baseY);
        ctx.stroke();

        vals.forEach((v, i) => {
          const x = 150 + i * 90;
          const bh = (v / 100) * 235;
          ctx.fillStyle = cols[i];
          ctx.fillRect(x, baseY - bh, 50, bh);
          ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${v} (${((v / total) * 100).toFixed(0)}%)`, x + 25, baseY - bh - 10);
          ctx.fillText(labels[i], x + 25, baseY + 18);
        });

        // Mini Pie Chart on the right
        const pieX = Math.max(545, rect.width - 95);
        const pieY = 210;
        let ang = -Math.PI / 2;
        vals.forEach((v, i) => {
          const span = (v / total) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(pieX, pieY);
          ctx.arc(pieX, pieY, 64, ang, ang + span);
          ctx.closePath();
          ctx.fillStyle = cols[i];
          ctx.fill();
          ang += span;
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(`Thống kê Cột & Quạt tròn · Tổng N = ${total} · Trung bình x̄ = ${(total / 4).toFixed(1)}`, 18, 28);
      }

      // Draw vertex handles for 2D presets
      activePts.forEach((p) => {
        ctx.fillStyle = p.id === selectedPointId ? '#f59e0b' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.fillText(p.label, p.x + 8, p.y - 8);
      });
    }
  }, [
    studioMode,
    activePreset,
    freePoints,
    freeSegments,
    freeAngles,
    freeCircles,
    freePolygons,
    dragDraftSeg,
    protractor,
    ruler,
    presetPoints,
    selectedPointId,
    pendingPointId,
    polygonPendingIds,
    spatialRotation,
    spatialHeight,
    transformKind,
    transformAngleDeg,
    transformScaleK,
    complexOp,
    showGrid,
    showMeasurements,
    resizeTick
  ]);

  // 1-Click Visual Shape Stamp into Free Construction
  const stampQuickShape = (
    kind:
      | 'eq_triangle'
      | 'right_triangle'
      | 'square'
      | 'rectangle'
      | 'rhombus'
      | 'parallelogram'
      | 'trapezoid'
      | 'hexagon'
      | 'seg_midpoint'
  ) => {
    pushHistory();
    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    const shift = (freePolygons.length % 4) * 20;
    const cx = (rect?.width ? rect.width * 0.5 : 310) + shift;
    const cy = (rect?.height ? rect.height * 0.5 : 240) + shift * 0.5;
    const uid = Date.now();

    let rawCoords: { x: number; y: number }[] = [];
    let color = '#6366f1';
    if (kind === 'square') {
      const s = 125; // 5 cm
      rawCoords = [
        { x: cx - s / 2, y: cy - s / 2 },
        { x: cx + s / 2, y: cy - s / 2 },
        { x: cx + s / 2, y: cy + s / 2 },
        { x: cx - s / 2, y: cy + s / 2 }
      ];
      color = '#6366f1';
    } else if (kind === 'rectangle') {
      rawCoords = [
        { x: cx - 87.5, y: cy - 50 },
        { x: cx + 87.5, y: cy - 50 },
        { x: cx + 87.5, y: cy + 50 },
        { x: cx - 87.5, y: cy + 50 }
      ];
      color = '#38bdf8';
    } else if (kind === 'rhombus') {
      rawCoords = [
        { x: cx, y: cy - 75 },
        { x: cx + 100, y: cy },
        { x: cx, y: cy + 75 },
        { x: cx - 100, y: cy }
      ];
      color = '#f59e0b';
    } else if (kind === 'parallelogram') {
      rawCoords = [
        { x: cx - 50, y: cy - 50 },
        { x: cx + 100, y: cy - 50 },
        { x: cx + 50, y: cy + 50 },
        { x: cx - 100, y: cy + 50 }
      ];
      color = '#10b981';
    } else if (kind === 'trapezoid') {
      rawCoords = [
        { x: cx - 50, y: cy - 50 },
        { x: cx + 50, y: cy - 50 },
        { x: cx + 100, y: cy + 50 },
        { x: cx - 100, y: cy + 50 }
      ];
      color = '#a855f7';
    } else if (kind === 'hexagon') {
      const r = 85;
      rawCoords = Array.from({ length: 6 }, (_, i) => {
        const ang = (-Math.PI / 2) + (i * Math.PI) / 3;
        return { x: cx + Math.round(r * Math.cos(ang)), y: cy + Math.round(r * Math.sin(ang)) };
      });
      color = '#ec4899';
    } else if (kind === 'right_triangle') {
      rawCoords = [
        { x: cx - 75, y: cy + 50 },
        { x: cx - 75, y: cy - 75 },
        { x: cx + 75, y: cy + 50 }
      ];
      color = '#6366f1';
    } else if (kind === 'eq_triangle') {
      const r = 85;
      rawCoords = [
        { x: cx, y: cy - Math.round(r * 0.9) },
        { x: cx - 75, y: cy + 50 },
        { x: cx + 75, y: cy + 50 }
      ];
      color = '#10b981';
    } else {
      // seg_midpoint
      const p1: GeoPoint = {
        id: `pt_${uid}_1`,
        x: cx - 100,
        y: cy,
        label: getNextPointLabel(freePoints)
      };
      const p2: GeoPoint = {
        id: `pt_${uid}_2`,
        x: cx + 100,
        y: cy,
        label: getNextPointLabel([...freePoints, p1])
      };
      const pm: GeoPoint = {
        id: `pt_${uid}_M`,
        x: cx,
        y: cy,
        label: 'M'
      };
      setFreePoints((prev) => [...prev, p1, p2, pm]);
      setFreeSegments((prev) => [
        ...prev,
        { id: `seg_${uid}_1`, p1Id: p1.id, p2Id: pm.id, showLength: true, color: '#38bdf8' },
        { id: `seg_${uid}_2`, p1Id: pm.id, p2Id: p2.id, showLength: true, color: '#10b981' }
      ]);
      return;
    }

    const newPts: GeoPoint[] = [];
    let runningPts = [...freePoints];
    rawCoords.forEach((coord, idx) => {
      const lbl = getNextPointLabel(runningPts);
      const pt: GeoPoint = { id: `pt_${uid}_${idx}`, x: coord.x, y: coord.y, label: lbl };
      newPts.push(pt);
      runningPts = [...runningPts, pt];
    });

    const newSegs: GeoSegment[] = newPts.map((p, idx) => ({
      id: `seg_${uid}_${idx}`,
      p1Id: p.id,
      p2Id: newPts[(idx + 1) % newPts.length].id,
      showLength: true,
      color
    }));

    setFreePoints((prev) => [...prev, ...newPts]);
    setFreeSegments((prev) => [...prev, ...newSegs]);
    setFreePolygons((prev) => [
      ...prev,
      { id: `poly_${uid}`, pointIds: newPts.map((p) => p.id), color }
    ]);
  };

  // Handle Canvas Pointer Actions (mouse + touch + stylus)
  const handleCanvasMouseDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    let mx = e.clientX - rect.left;
    let my = e.clientY - rect.top;

    if (snapToGrid && showGrid) {
      mx = Math.round(mx / 25) * 25;
      my = Math.round(my / 25) * 25;
    }

    // Check if dragging protractor
    if (protractor.visible && studioMode === 'free_construction') {
      const dProtCenter = Math.hypot(mx - protractor.x, my - protractor.y);
      if (dProtCenter < 24) {
        setProtractor((prev) => ({ ...prev, isDragging: true }));
        return;
      }
      // Check rotation handle at right edge
      const handleRad = (protractor.rotation * Math.PI) / 180;
      const hX = protractor.x + Math.cos(handleRad) * (protractor.radius - 10);
      const hY = protractor.y + Math.sin(handleRad) * (protractor.radius - 10);
      if (Math.hypot(mx - hX, my - hY) < 18) {
        setProtractor((prev) => ({ ...prev, isRotating: true }));
        return;
      }
    }

    // Check if dragging/rotating virtual cm ruler
    if (ruler.visible && studioMode === 'free_construction') {
      const rRad = (ruler.rotation * Math.PI) / 180;
      const endX = ruler.x + Math.cos(rRad) * ruler.length;
      const endY = ruler.y + Math.sin(rRad) * ruler.length;
      if (Math.hypot(mx - endX, my - endY) < 22) {
        setRuler((prev) => ({ ...prev, isRotating: true }));
        return;
      }
      if (Math.hypot(mx - ruler.x, my - ruler.y) < 28) {
        setRuler((prev) => ({ ...prev, isDragging: true }));
        return;
      }
    }

    // Preset interactions
    if (studioMode === 'presets') {
      const activePts = presetPoints[activePreset] || [];
      const clicked = activePts.find((p) => dist(p, { x: mx, y: my }) < 20);
      if (clicked && !clicked.isFixed) {
        setSelectedPointId(clicked.id);
        setIsDraggingCanvasPoint(true);
      }
      return;
    }

    // ==========================================
    // Free Construction Tool Actions
    // ==========================================
    const clickedPt = freePoints.find((p) => dist(p, { x: mx, y: my }) < 18);

    if (activeTool === 'select') {
      if (clickedPt) {
        setSelectedPointId(clickedPt.id);
        setIsDraggingCanvasPoint(true);
      } else {
        setSelectedPointId(null);
      }
    } else if (activeTool === 'point') {
      pushHistory();
      const label = getNextPointLabel(freePoints);
      const newPt: GeoPoint = { id: `pt_${Date.now()}`, x: mx, y: my, label };
      setFreePoints((prev) => [...prev, newPt]);
    } else if (activeTool === 'segment') {
      pushHistory();
      let p1 = clickedPt;
      if (!p1) {
        const label = getNextPointLabel(freePoints);
        p1 = { id: `pt_${Date.now()}`, x: mx, y: my, label };
        setFreePoints((prev) => [...prev, p1!]);
      }

      if (!pendingPointId) {
        setPendingPointId(p1.id);
        setDragDraftSeg({ startPtId: p1.id, x1: p1.x, y1: p1.y, x2: mx, y2: my, didDrag: false });
      } else if (pendingPointId !== p1.id) {
        // Complete 2-click segment
        const newSeg: GeoSegment = {
          id: `seg_${Date.now()}`,
          p1Id: pendingPointId,
          p2Id: p1.id,
          showLength: true
        };
        setFreeSegments((prev) => [...prev, newSeg]);
        setPendingPointId(null);
        setDragDraftSeg(null);
      }
    } else if (activeTool === 'angle_degree') {
      // Draw Angle with exact degrees
      pushHistory();
      let vertex = clickedPt;
      if (!vertex) {
        const vLabel = getNextPointLabel(freePoints);
        vertex = { id: `pt_${Date.now()}_O`, x: mx, y: my, label: vLabel };
      }

      // Generate arm 1 (horizontal right or user pos) and arm 2 at selectedAngleDegree
      const armLength = 120; // ~4.8 cm
      const arm1: GeoPoint = {
        id: `pt_${Date.now()}_A`,
        x: vertex.x + armLength,
        y: vertex.y,
        label: getNextPointLabel(clickedPt ? [...freePoints] : [...freePoints, vertex])
      };

      const rad = (-selectedAngleDegree * Math.PI) / 180;
      const arm2: GeoPoint = {
        id: `pt_${Date.now()}_B`,
        x: vertex.x + Math.round(armLength * Math.cos(rad)),
        y: vertex.y + Math.round(armLength * Math.sin(rad)),
        label: getNextPointLabel([...freePoints, vertex, arm1])
      };

      const seg1: GeoSegment = { id: `seg_${Date.now()}_1`, p1Id: vertex.id, p2Id: arm1.id, showLength: true };
      const seg2: GeoSegment = { id: `seg_${Date.now()}_2`, p1Id: vertex.id, p2Id: arm2.id, showLength: true };
      const angleObj: GeoAngle = {
        id: `ang_${Date.now()}`,
        vertexId: vertex.id,
        p1Id: arm1.id,
        p2Id: arm2.id,
        degree: selectedAngleDegree
      };

      setFreePoints((prev) => (clickedPt ? [...prev, arm1, arm2] : [...prev, vertex!, arm1, arm2]));
      setFreeSegments((prev) => [...prev, seg1, seg2]);
      setFreeAngles((prev) => [...prev, angleObj]);
    } else if (activeTool === 'midpoint') {
      if (!pendingPointId) {
        if (clickedPt) setPendingPointId(clickedPt.id);
      } else if (clickedPt && pendingPointId !== clickedPt.id) {
        pushHistory();
        const p1 = freePoints.find((p) => p.id === pendingPointId);
        const p2 = clickedPt;
        if (p1 && p2) {
          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;
          const midPt: GeoPoint = {
            id: `mid_${Date.now()}`,
            x: midX,
            y: midY,
            label: `M`
          };
          setFreePoints((prev) => [...prev, midPt]);
        }
        setPendingPointId(null);
      }
    } else if (activeTool === 'circle') {
      if (!pendingPointId) {
        let center = clickedPt;
        if (!center) {
          center = { id: `pt_${Date.now()}`, x: mx, y: my, label: 'O' };
          setFreePoints((prev) => [...prev, center!]);
        }
        setPendingPointId(center.id);
      } else {
        pushHistory();
        let radPt = clickedPt;
        if (!radPt) {
          radPt = { id: `pt_${Date.now()}_R`, x: mx, y: my, label: 'R' };
          setFreePoints((prev) => [...prev, radPt!]);
        }
        const newCircle: GeoCircle = {
          id: `circ_${Date.now()}`,
          centerId: pendingPointId,
          radiusPtId: radPt.id
        };
        setFreeCircles((prev) => [...prev, newCircle]);
        setPendingPointId(null);
      }
    } else if (activeTool === 'eraser') {
      pushHistory();
      if (clickedPt) {
        setFreePoints((pts) => pts.filter((p) => p.id !== clickedPt.id));
        setFreeSegments((segs) => segs.filter((s) => s.p1Id !== clickedPt.id && s.p2Id !== clickedPt.id));
        setFreeAngles((angs) =>
          angs.filter((a) => a.vertexId !== clickedPt.id && a.p1Id !== clickedPt.id && a.p2Id !== clickedPt.id)
        );
        setFreeCircles((circs) => circs.filter((c) => c.centerId !== clickedPt.id && c.radiusPtId !== clickedPt.id));
      }
    }
  };

  const handleCanvasMouseMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    let mx = e.clientX - rect.left;
    let my = e.clientY - rect.top;

    // Protractor dragging
    if (protractor.isDragging) {
      setProtractor((prev) => ({ ...prev, x: mx, y: my }));
      return;
    }
    // Protractor rotating
    if (protractor.isRotating) {
      const angleRad = Math.atan2(my - protractor.y, mx - protractor.x);
      const angleDeg = (angleRad * 180) / Math.PI;
      setProtractor((prev) => ({ ...prev, rotation: angleDeg }));
      return;
    }

    // Ruler dragging & rotating
    if (ruler.isDragging) {
      setRuler((prev) => ({ ...prev, x: mx, y: my }));
      return;
    }
    if (ruler.isRotating) {
      const angleRad = Math.atan2(my - ruler.y, mx - ruler.x);
      setRuler((prev) => ({ ...prev, rotation: (angleRad * 180) / Math.PI }));
      return;
    }

    // Drag-to-draw segment rubber band
    if (dragDraftSeg && studioMode === 'free_construction' && activeTool === 'segment') {
      let sx = mx;
      let sy = my;
      if (snapToGrid && showGrid) {
        sx = Math.round(mx / 25) * 25;
        sy = Math.round(my / 25) * 25;
      }
      const moved = Math.hypot(sx - dragDraftSeg.x1, sy - dragDraftSeg.y1) > 16;
      setDragDraftSeg((prev) => (prev ? { ...prev, x2: sx, y2: sy, didDrag: prev.didDrag || moved } : null));
      return;
    }

    if (!isDraggingCanvasPoint || !selectedPointId) return;

    if (snapToGrid && showGrid) {
      mx = Math.round(mx / 25) * 25;
      my = Math.round(my / 25) * 25;
    }

    if (studioMode === 'presets') {
      const rect = canvas.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      setPresetPoints((prev) => {
        const curList = prev[activePreset] || [];
        const updated = curList.map((p) => {
          if (p.id === selectedPointId) {
            if (activePreset === 'pythagoras') {
              if (p.id === 'A') return { ...p, y: Math.max(80, Math.min(my, 320)) };
              if (p.id === 'C') return { ...p, x: Math.max(260, Math.min(mx, 560)) };
            }
            if (activePreset === 'inscribed_quad' || activePreset === 'circle_chords_angles') {
              const rad = Math.min(rect.width, rect.height) * 0.34;
              const yOffset = activePreset === 'circle_chords_angles' ? cy + 8 : cy;
              const ang = Math.atan2(my - yOffset, mx - cx);
              return { ...p, x: cx + rad * Math.cos(ang), y: yOffset + rad * Math.sin(ang) };
            }
            if (activePreset === 'circle_secant_power' && p.id === 'A') {
              const scx = rect.width * 0.42;
              const scy = rect.height * 0.54;
              const rad = Math.min(rect.width, rect.height) * 0.3;
              const ang = Math.atan2(my - scy, mx - scx);
              return { ...p, x: scx + rad * Math.cos(ang), y: scy + rad * Math.sin(ang) };
            }
            if (activePreset === 'conic_ellipse' && p.id === 'M') {
              const a = Math.min(rect.width * 0.36, 185);
              const b = Math.min(rect.height * 0.28, 115);
              const ang = Math.atan2((my - cy) / b, (mx - cx) / a);
              return { ...p, x: cx + a * Math.cos(ang), y: cy + b * Math.sin(ang) };
            }
            if (activePreset === 'number_fractions_2d') {
              const trackLeft = 75;
              const trackRight = Math.max(trackLeft + 260, rect.width - 75);
              const clampedX = Math.max(trackLeft, Math.min(trackRight, mx));
              return { ...p, x: clampedX, y: p.id === 'P' ? 240 : 120 };
            }
            if (activePreset === 'thales_similarity' && p.id === 'M') {
              const A = curList.find((pt) => pt.id === 'A') || { x: 310, y: 95 };
              const B = curList.find((pt) => pt.id === 'B') || { x: 155, y: 355 };
              const ab2 = Math.pow(B.x - A.x, 2) + Math.pow(B.y - A.y, 2);
              const tProj = ab2 > 1 ? Math.max(0.2, Math.min(0.85, ((mx - A.x) * (B.x - A.x) + (my - A.y) * (B.y - A.y)) / ab2)) : 0.5;
              return { ...p, x: A.x + (B.x - A.x) * tProj, y: A.y + (B.y - A.y) * tProj };
            }
            if (activePreset === 'stat_charts_2d') {
              return { ...p, x: p.x, y: Math.max(95, Math.min(320, my)) };
            }
            return { ...p, x: mx, y: my };
          }
          return p;
        });
        return { ...prev, [activePreset]: updated };
      });
    } else {
      // Free Construction move point
      setFreePoints((pts) => pts.map((p) => (p.id === selectedPointId ? { ...p, x: mx, y: my } : p)));
    }
  };

  const handleCanvasMouseUp = () => {
    if (dragDraftSeg && dragDraftSeg.didDrag && studioMode === 'free_construction' && activeTool === 'segment') {
      const snappedPt = freePoints.find((p) => dist(p, { x: dragDraftSeg.x2, y: dragDraftSeg.y2 }) < 18 && p.id !== dragDraftSeg.startPtId);
      let endPt = snappedPt;
      if (!endPt) {
        const lbl = getNextPointLabel(freePoints);
        endPt = { id: `pt_${Date.now()}_end`, x: dragDraftSeg.x2, y: dragDraftSeg.y2, label: lbl };
        setFreePoints((prev) => [...prev, endPt!]);
      }
      const newSeg: GeoSegment = {
        id: `seg_${Date.now()}_drag`,
        p1Id: dragDraftSeg.startPtId,
        p2Id: endPt.id,
        showLength: true
      };
      setFreeSegments((prev) => [...prev, newSeg]);
      setPendingPointId(null);
      setDragDraftSeg(null);
    } else if (dragDraftSeg && !dragDraftSeg.didDrag) {
      setDragDraftSeg(null);
    }
    setIsDraggingCanvasPoint(false);
    setProtractor((prev) => ({ ...prev, isDragging: false, isRotating: false }));
    setRuler((prev) => ({ ...prev, isDragging: false, isRotating: false }));
  };

  // Export Screenshot
  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hinh_hoc_${studioMode === 'free_construction' ? 've_tu_do' : activePreset}.png`;
    a.click();
  };

  const handleClearAll = () => {
    pushHistory();
    setFreePoints([]);
    setFreeSegments([]);
    setFreeAngles([]);
    setFreeCircles([]);
    setFreePolygons([]);
    setPendingPointId(null);
  };

  return (
    <ViewportPortal active={isFullScreen}>
      <div
        className={
          isFullScreen
            ? 'sim-math-scope fixed inset-0 z-[100] h-[100dvh] w-screen p-3 sm:p-5 bg-slate-100/98 dark:bg-slate-950/98 backdrop-blur-xl flex flex-col lg:flex-row gap-4 overflow-y-auto lg:overflow-hidden'
            : 'sim-math-scope flex flex-col lg:flex-row gap-6 h-full'
        }
      >
        {/* MAIN: Geometry Drawing Stage */}
        <div className={`flex-1 flex flex-col bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-[4px] overflow-hidden shadow-xs ${isFullScreen ? 'min-h-[420px] lg:min-h-0' : ''}`}>
          {/* Top Studio Switcher & Fullscreen Action */}
          <div className="flex flex-wrap items-center justify-between px-3 sm:px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {(isFullScreen || onBack) && (
                <button
                  onClick={() => {
                    if (isFullScreen) {
                      setIsFullScreen(false);
                    } else if (onBack) {
                      onBack();
                    }
                  }}
                  className="sim-btn-math sim-btn-hero flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] border border-indigo-400/60 text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isFullScreen ? 'Thu nhỏ (Esc)' : 'Quay lại'}</span>
                </button>
              )}
              {/* Studio Mode Selector */}
              <div className="sim-seg-box flex items-center gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800 rounded-[4px] border border-slate-300/70 dark:border-slate-700">
            <button
              onClick={() => setStudioMode('free_construction')}
              className={`group sim-btn-math flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-[3px] border cursor-pointer ${
                studioMode === 'free_construction'
                  ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="icon-anim-compass">
                <Compass className="w-3.5 h-3.5" />
              </span>
              Vẽ hình tự do & Đo đạc
            </button>
            <button
              onClick={() => setStudioMode('presets')}
              className={`sim-btn-math flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-[3px] border cursor-pointer ${
                studioMode === 'presets'
                  ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Mô hình định lý mẫu
            </button>
          </div>
          </div>

          {/* Quick Utility Actions */}
          <div className="flex items-center gap-1.5">
            {studioMode === 'free_construction' && (
              <>
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  title={showGrid ? 'Ẩn lưới toạ độ' : 'Hiện lưới toạ độ'}
                  className={`sim-btn-math p-1.5 rounded-[3px] border text-xs font-medium cursor-pointer ${
                    showGrid
                      ? 'sim-btn-active bg-indigo-100 border-indigo-400 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowMeasurements(!showMeasurements)}
                  title={showMeasurements ? 'Ẩn số đo kích thước' : 'Hiện số đo kích thước'}
                  className={`sim-btn-math p-1.5 rounded-[3px] border text-xs font-medium cursor-pointer ${
                    showMeasurements
                      ? 'sim-btn-active bg-emerald-100 border-emerald-400 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <Ruler className="w-4 h-4" />
                </button>
                <button
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  title="Hoàn tác (Ctrl+Z)"
                  className="sim-btn-math p-1.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[3px] disabled:opacity-40 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleClearAll}
                  title="Xoá toàn bộ hình vẽ"
                  className="sim-btn-math p-1.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 hover:text-red-600 rounded-[3px] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              onClick={handleExportPNG}
              title="Xuất ảnh PNG chất lượng cao"
              className="sim-btn-math p-1.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[3px] cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* FULLSCREEN TOGGLE BUTTON */}
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              title={isFullScreen ? 'Thu nhỏ (Esc)' : 'Toàn màn hình hình học (Full Screen)'}
              className={`sim-btn-math flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border text-xs font-bold cursor-pointer ${
                isFullScreen
                  ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-sm'
                  : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isFullScreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thu nhỏ</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Free Construction Active Tool Palette Banner */}
        {studioMode === 'free_construction' && (
          <div className="flex flex-wrap items-center justify-between px-3 sm:px-4 py-2 border-b border-slate-200/60 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/40 gap-2">
            <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible scrollbar-none pb-0.5 sm:pb-0 max-w-full [&>button]:whitespace-nowrap [&>button]:shrink-0 [&>button]:min-h-[38px]">
              <button
                onClick={() => setActiveTool('select')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'select'
                    ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                Chọn & Di chuyển
              </button>

              <button
                onClick={() => setActiveTool('segment')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'segment'
                    ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Slash className="w-3.5 h-3.5" />
                Vẽ đoạn thẳng (Đo độ dài)
              </button>

              <button
                onClick={() => setActiveTool('angle_degree')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'angle_degree'
                    ? 'sim-btn-active bg-amber-600 border-amber-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Vẽ góc theo số đo ({selectedAngleDegree}°)
              </button>

              <button
                onClick={() => setActiveTool('point')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'point'
                    ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-[1px] bg-blue-500 inline-block" />
                Vẽ điểm
              </button>

              <button
                onClick={() => setActiveTool('midpoint')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'midpoint'
                    ? 'sim-btn-active bg-indigo-600 border-indigo-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Trung điểm M
              </button>

              <button
                onClick={() => setActiveTool('circle')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'circle'
                    ? 'sim-btn-active bg-cyan-600 border-cyan-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <CircleIcon className="w-3.5 h-3.5" />
                Đường tròn (O, R)
              </button>

              <button
                onClick={() => setProtractor((p) => ({ ...p, visible: !p.visible }))}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  protractor.visible
                    ? 'sim-btn-active bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border-sky-400'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Thước đo độ {protractor.visible ? '✓' : ''}
              </button>

              <button
                onClick={() => setRuler((r) => ({ ...r, visible: !r.visible }))}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  ruler.visible
                    ? 'sim-btn-active bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-400'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                Thước kẻ cm {ruler.visible ? '✓' : ''}
              </button>

              <button
                onClick={() => setActiveTool('eraser')}
                className={`sim-btn-math flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] border cursor-pointer ${
                  activeTool === 'eraser'
                    ? 'sim-btn-active bg-rose-600 border-rose-400 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                Tẩy xoá
              </button>
            </div>

            {/* 1-Click Quick Visual Shape Stamps */}
            <div className="w-full flex items-center gap-1.5 pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60 overflow-x-auto scrollbar-none">
              <span className="text-[10px] font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400 shrink-0">
                1-Click Ghim hình:
              </span>
              {([
                { id: 'eq_triangle', label: '+ Δ Đều' },
                { id: 'right_triangle', label: '+ Δ Vuông' },
                { id: 'square', label: '+ H. Vuông' },
                { id: 'rectangle', label: '+ H. Chữ nhật' },
                { id: 'rhombus', label: '+ H. Thoi' },
                { id: 'parallelogram', label: '+ Bình hành' },
                { id: 'trapezoid', label: '+ Thang cân' },
                { id: 'hexagon', label: '+ Lục giác đều' },
                { id: 'seg_midpoint', label: '+ Đoạn & Trung điểm' }
              ] as const).map((item) => (
                <button
                  key={item.id}
                  onClick={() => stampQuickShape(item.id)}
                  className="px-2 py-1 rounded-[3px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Quick Angle Degree Switcher */}
            {activeTool === 'angle_degree' && (
              <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-[3px] border border-amber-200/60 dark:border-amber-900/60">
                <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">Góc:</span>
                {[30, 45, 60, 90, 120, 135].map((deg) => (
                  <button
                    key={deg}
                    onClick={() => setSelectedAngleDegree(deg)}
                    className={`sim-btn-math px-1.5 py-0.5 text-[11px] font-mono rounded-[3px] font-semibold cursor-pointer ${
                      selectedAngleDegree === deg
                        ? 'sim-btn-active bg-amber-600 text-white'
                        : 'text-amber-800 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
                <input
                  type="number"
                  min="1"
                  max="359"
                  value={selectedAngleDegree}
                  onChange={(e) => setSelectedAngleDegree(Math.max(1, Math.min(359, parseInt(e.target.value) || 60)))}
                  className="w-12 px-1 text-center text-xs font-mono bg-white dark:bg-slate-800 border border-amber-300 rounded-[3px] text-slate-800 dark:text-slate-200"
                />
              </div>
            )}
          </div>
        )}

        {/* Preset Sub-tabs Banner */}
        {studioMode === 'presets' && (
          <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-200/60 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 overflow-x-auto scrollbar-none">
            {[
              { id: 'pythagoras' as GeoPreset, label: 'Định lý Pythagoras' },
              { id: 'triangle_explorer' as GeoPreset, label: 'Tam giác & Trọng tâm G' },
              { id: 'number_fractions_2d' as GeoPreset, label: 'Trục số & Phân số 2D' },
              { id: 'angles_parallel' as GeoPreset, label: 'Góc & Đường song song' },
              { id: 'quadrilaterals_sym' as GeoPreset, label: 'Tứ giác & Đối xứng' },
              { id: 'thales_similarity' as GeoPreset, label: 'Thalès & Đồng dạng' },
              { id: 'stat_charts_2d' as GeoPreset, label: 'Biểu đồ Thống kê' },
              { id: 'circle_chords_angles' as GeoPreset, label: 'Dây cung & Góc đường tròn' },
              { id: 'circle_tangent' as GeoPreset, label: 'Đường tròn & 2 Tiếp tuyến' },
              { id: 'circle_secant_power' as GeoPreset, label: 'Cát tuyến & Phương tích' },
              { id: 'two_circles_relative' as GeoPreset, label: 'Vị trí tương đối 2 đường tròn' },
              { id: 'inscribed_quad' as GeoPreset, label: 'Tứ giác nội tiếp' },
              { id: 'vector_parallelogram' as GeoPreset, label: 'Vectơ & Tích vô hướng' },
              { id: 'conic_ellipse' as GeoPreset, label: 'Elip & Hai tiêu điểm' },
              { id: 'geometric_transform' as GeoPreset, label: 'Phép biến hình phẳng' },
              { id: 'complex_plane' as GeoPreset, label: 'Mặt phẳng Số phức' },
              { id: 'spatial_pyramid' as GeoPreset, label: 'Chóp tứ giác đều' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActivePreset(item.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === item.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* Canvas Area */}
        <div className="relative flex-1 flex flex-col sm:block min-h-[300px] sm:min-h-[500px] bg-slate-900/5 dark:bg-black/25">
          <div className="relative w-full h-[300px] sm:h-full">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasMouseDown}
              onPointerMove={handleCanvasMouseMove}
              onPointerUp={handleCanvasMouseUp}
              onPointerCancel={handleCanvasMouseUp}
              onPointerLeave={handleCanvasMouseUp}
              className="w-full h-full cursor-crosshair block touch-none"
            />

            {/* Pending Point Floating Instruction */}
            {pendingPointId && (
              <div className="absolute top-3 left-3 sm:left-4 bg-indigo-600/90 text-white text-xs px-3 py-1.5 rounded-lg shadow-md backdrop-blur-sm">
                Đang chọn điểm thứ 2 để hoàn tất dựng hình...
              </div>
            )}
          </div>

          {/* Instructions Overlay (Below canvas on mobile < sm, floating bottom-left on sm+) */}
          <div className="relative sm:absolute sm:bottom-3 sm:left-4 m-2 sm:m-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-400 shadow-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0" />
            <span>
              {studioMode === 'free_construction'
                ? activeTool === 'segment'
                  ? 'Nhấp 2 điểm để vẽ đoạn thẳng và tự động đo độ dài (cm).'
                  : activeTool === 'angle_degree'
                  ? `Nhấp đỉnh để dựng góc chính xác ${selectedAngleDegree}° có cung tròn và nhãn số đo.`
                  : activeTool === 'select'
                  ? 'Kéo thả các điểm để co giãn biến hình tự do.'
                  : 'Chọn công cụ phía trên để tương tác vẽ hình.'
                : 'Kéo các điểm tròn xanh hoặc điều chỉnh thanh trượt để khảo sát định lý.'}
            </span>
          </div>
        </div>
      </div>

      {/* SIDEBAR: Properties, Tools, & Theory Explorer */}
      <div className={`w-full lg:w-96 flex flex-col gap-4 ${isFullScreen ? 'lg:overflow-y-auto lg:pr-1 shrink-0 pb-4 lg:pb-0' : ''}`}>
        {studioMode === 'free_construction' ? (
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-indigo-500" />
                Bảng thông số & Đo đạc
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                {freePoints.length} điểm · {freeSegments.length} đoạn · {freeAngles.length} góc
              </span>
            </div>

            {/* Custom Angle Selector */}
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-lg border border-indigo-100 dark:border-indigo-900/50">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-950 dark:text-indigo-200 mb-2 gap-2">
                <span>Vẽ góc theo số đo chính xác (°)</span>
                <input
                  type="number"
                  min="1"
                  max="359"
                  value={selectedAngleDegree}
                  onChange={(e) => {
                    const v = parseInt(e.target.value);
                    if (Number.isFinite(v)) setSelectedAngleDegree(Math.max(1, Math.min(359, v)));
                  }}
                  className="w-16 px-2 py-0.5 text-right font-mono text-indigo-600 dark:text-indigo-400 font-bold bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 rounded"
                />
              </div>
              <input
                type="range"
                min="5"
                max="180"
                step="5"
                value={selectedAngleDegree}
                onChange={(e) => setSelectedAngleDegree(parseInt(e.target.value))}
                className="w-full h-1.5 bg-indigo-200 dark:bg-indigo-800 rounded-lg appearance-none cursor-pointer accent-indigo-600 mb-2"
              />
              <div className="grid grid-cols-4 gap-1 text-[11px]">
                {[30, 45, 60, 90, 120, 135, 150, 180].map((deg) => (
                  <button
                    key={deg}
                    onClick={() => {
                      setSelectedAngleDegree(deg);
                      setActiveTool('angle_degree');
                    }}
                    className={`py-1 rounded font-mono font-semibold transition-colors ${
                      selectedAngleDegree === deg
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            {/* Virtual Protractor Control */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/80 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Thước đo độ bán nguyệt 180°
                </span>
                <button
                  onClick={() => setProtractor((p) => ({ ...p, visible: !p.visible }))}
                  className={`text-xs px-2 py-0.5 rounded font-medium ${
                    protractor.visible
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {protractor.visible ? 'Đang mở' : 'Đang ẩn'}
                </button>
              </div>
              {protractor.visible && (
                <div className="space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center justify-between gap-2">
                    <span>Góc xoay thước (°):</span>
                    <input
                      type="number"
                      min="0"
                      max="360"
                      value={Math.round(protractor.rotation)}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (Number.isFinite(v)) setProtractor((p) => ({ ...p, rotation: ((v % 360) + 360) % 360 }));
                      }}
                      className="w-16 px-2 py-0.5 text-right font-mono font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={Math.round(protractor.rotation)}
                    onChange={(e) => setProtractor((p) => ({ ...p, rotation: parseInt(e.target.value) }))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-600"
                  />
                  <p className="text-[10px] text-slate-400">
                    Kéo tâm thước để di chuyển, kéo chấm tròn viền phải để xoay trực tiếp trên màn hình!
                  </p>
                </div>
              )}
            </div>

            {/* List of Segments & Measurements */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Danh sách đoạn thẳng & Độ dài thực
              </h4>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {freeSegments.length === 0 ? (
                  <p className="text-slate-400 italic text-[11px]">Chưa có đoạn thẳng nào. Chọn công cụ vẽ đoạn thẳng để bắt đầu.</p>
                ) : (
                  freeSegments.map((s) => {
                    const p1 = freePoints.find((p) => p.id === s.p1Id);
                    const p2 = freePoints.find((p) => p.id === s.p2Id);
                    if (!p1 || !p2) return null;
                    const length = pxToCm(dist(p1, p2));
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-100 dark:border-slate-800"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                          Đoạn {p1.label}{p2.label}
                        </span>
                        <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                          {length} cm
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
              <Compass className="w-4 h-4 text-indigo-500" />
              Khám phá định lý hình học
            </h3>

            {activePreset === 'pythagoras' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Định lý Pythagoras:</strong> Trong tam giác <strong>ABC vuông tại B</strong> (cạnh huyền <span className="font-semibold">AC = b</span>, hai cạnh góc vuông <span className="font-semibold">AB = c</span>, <span className="font-semibold">BC = a</span>), tổng diện tích hai hình vuông dựng trên hai cạnh góc vuông bằng diện tích hình vuông dựng trên cạnh huyền:
                </p>
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-900/40 rounded-lg font-mono text-center text-blue-900 dark:text-blue-200 font-bold">
                  c² (AB) + a² (BC) = b² (AC)
                </div>
                <p className="text-slate-500">
                  Kéo điểm A lên xuống hoặc điểm C sang ngang: các hình vuông màu xanh lam, xanh lá và hổ phách tự động co giãn và luôn bảo toàn đẳng thức!
                </p>
              </div>
            )}

            {activePreset === 'triangle_explorer' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Tính chất trọng tâm G:</strong> Giao điểm của ba đường trung tuyến chia mỗi trung tuyến theo tỉ lệ 2/3 tính từ đỉnh:
                </p>
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-900/40 rounded-lg font-mono text-center text-indigo-900 dark:text-indigo-200 font-bold">
                  AG = 2/3 AM | BG = 2/3 BN | CG = 2/3 CP
                </div>
                <p className="text-slate-500">
                  Kéo bất kỳ đỉnh nào của tam giác ABC để kiểm chứng trọng tâm G luôn di chuyển mượt mà bên trong tam giác.
                </p>
              </div>
            )}

            {activePreset === 'circle_tangent' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Định lý hai tiếp tuyến cắt nhau:</strong> Từ điểm P nằm ngoài đường tròn (O), hai tiếp tuyến PT₁ và PT₂ có độ dài bằng nhau:
                </p>
                <div className="p-3 bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200/50 dark:border-cyan-900/40 rounded-lg font-mono text-center text-cyan-900 dark:text-cyan-200 font-bold">
                  PT₁ = PT₂ và PO là tia phân giác ∠T₁PT₂
                </div>
                <p className="text-slate-500">
                  Kéo điểm P hoặc điểm R (bán kính) để quan sát hai tiếp điểm T₁ và T₂ tự động bám sát đường tròn.
                </p>
              </div>
            )}

            {activePreset === 'circle_chords_angles' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Liên hệ đường kính – dây cung &amp; Góc với đường tròn:</strong> Đường vuông góc OH hạ từ tâm O xuống dây AB đi qua trung điểm H của AB. Góc nội tiếp ∠ACB luôn bằng nửa góc ở tâm ∠AOB cùng chắn cung AB (hoặc bù khi C thuộc cung nhỏ).
                </p>
                <div className="p-3 bg-sky-50 dark:bg-sky-950/20 border border-sky-200/50 dark:border-sky-900/40 rounded-lg font-mono text-center text-sky-900 dark:text-sky-200 font-bold">
                  OH ⊥ AB ⇒ HA = HB = AB/2 · (AB/2)² + OH² = R²
                </div>
                <p className="text-slate-500">
                  Kéo A, B hoặc C chạy quanh đường tròn để quan sát tiếp tuyến tại A, độ dài dây cung AB và sự thay đổi của OH.
                </p>
              </div>
            )}

            {activePreset === 'circle_secant_power' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Cát tuyến – Tiếp tuyến &amp; Phương tích của điểm P:</strong> Từ điểm P ngoài đường tròn (O), kẻ cát tuyến PBA′ và tiếp tuyến PT: tích PB · PA′ luôn không đổi và bằng bình phương tiếp tuyến PT².
                </p>
                <div className="p-3 bg-violet-50 dark:bg-violet-950/20 border border-violet-200/50 dark:border-violet-900/40 rounded-lg font-mono text-center text-violet-900 dark:text-violet-200 font-bold">
                  𝒫<sub>P/(O)</sub> = PB · PA′ = PT² = OP² - R²
                </div>
                <p className="text-slate-500">
                  Kéo điểm P ra xa gần hoặc xoay điểm A trên đường tròn để kiểm chứng tích PB·PA′ luôn bằng đúng PT².
                </p>
              </div>
            )}

            {activePreset === 'two_circles_relative' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Vị trí tương đối hai đường tròn (O₁; R₁) &amp; (O₂; R₂):</strong> So sánh khoảng cách hai tâm d = O₁O₂ với tổng (R₁ + R₂) và hiệu |R₁ - R₂|. Khi cắt nhau, đường nối tâm O₁O₂ là trung trực của dây chung MN.
                </p>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 rounded-lg font-mono text-center text-amber-900 dark:text-amber-200 font-bold">
                  |R₁ - R₂| &lt; d &lt; R₁ + R₂ ⇔ Cắt nhau (O₁O₂ ⊥ MN)
                </div>
                <p className="text-slate-500">
                  Kéo O₁, O₂ để dịch chuyển hai tâm hoặc kéo R₁, R₂ để thay đổi bán kính và xem dây chung MN tự xuất hiện.
                </p>
              </div>
            )}

            {activePreset === 'inscribed_quad' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Tứ giác nội tiếp đường tròn (O):</strong> Bốn đỉnh A, B, C, D cùng nằm trên một đường tròn thì tổng hai góc đối nhau luôn bằng 180°.
                </p>
                <div className="p-3 bg-sky-50 dark:bg-sky-950/20 border border-sky-200/50 dark:border-sky-900/40 rounded-lg font-mono text-center text-sky-900 dark:text-sky-200 font-bold">
                  ∠A + ∠C = ∠B + ∠D = 180°
                </div>
                <p className="text-slate-500">
                  Kéo bất kỳ đỉnh A, B, C, D trượt quanh đường tròn (O) để kiểm chứng tổng hai góc đối luôn bảo toàn 180°.
                </p>
              </div>
            )}

            {activePreset === 'vector_parallelogram' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Quy tắc hình bình hành &amp; Tích vô hướng:</strong> Vectơ tổng <span className="font-mono font-semibold">OC = OA + OB</span> là đường chéo xuất phát từ O; tích vô hướng <span className="font-mono font-semibold">OA·OB = |OA|·|OB|·cos θ</span>.
                </p>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-900/40 rounded-lg font-mono text-center text-emerald-900 dark:text-emerald-200 font-bold">
                  OA ⊥ OB ⇔ OA · OB = 0 (θ = 90°)
                </div>
                <p className="text-slate-500">
                  Kéo điểm O, A hoặc B để quan sát hợp vectơ màu xanh lá và sự đổi dấu của tích vô hướng khi góc chuyển từ nhọn sang tù!
                </p>
              </div>
            )}

            {activePreset === 'conic_ellipse' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Định nghĩa đường Elip:</strong> Quỹ tích điểm M sao cho tổng khoảng cách đến hai tiêu điểm F₁, F₂ luôn không đổi và bằng trục lớn 2a:
                </p>
                <div className="p-3 bg-purple-50 dark:bg-purple-950/20 border border-purple-200/50 dark:border-purple-900/40 rounded-lg font-mono text-center text-purple-900 dark:text-purple-200 font-bold">
                  MF₁ + MF₂ = 2a (a² = b² + c²)
                </div>
                <p className="text-slate-500">
                  Kéo điểm M trượt dọc chu vi Elip để kiểm chứng tổng MF₁ + MF₂ luôn giữ nguyên bằng 2a!
                </p>
              </div>
            )}

            {activePreset === 'spatial_pyramid' && (
              <div className="space-y-4 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Hình chóp đều S.ABCD:</strong> Đáy là hình vuông ABCD tâm O, đỉnh S nằm trên đường thẳng vuông góc với mặt phẳng đáy tại O (SO ⊥ (ABCD)).
                </p>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1 gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Góc xoay 3D (°)</span>
                    <input
                      type="number"
                      min="0"
                      max="360"
                      value={spatialRotation}
                      onChange={(e) => {
                        const v = parseInt(e.target.value);
                        if (Number.isFinite(v)) setSpatialRotation(((v % 360) + 360) % 360);
                      }}
                      className="w-16 px-2 py-0.5 text-right font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={spatialRotation}
                    onChange={(e) => setSpatialRotation(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1 gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Chiều cao chóp SO (px)</span>
                    <input
                      type="number"
                      min="60"
                      max="320"
                      value={spatialHeight}
                      onChange={(e) => {
                        const v = parseInt(e.target.value);
                        if (Number.isFinite(v)) setSpatialHeight(Math.max(40, Math.min(360, v)));
                      }}
                      className="w-16 px-2 py-0.5 text-right font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="260"
                    value={Math.max(80, Math.min(260, spatialHeight))}
                    onChange={(e) => setSpatialHeight(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>
            )}

            {activePreset === 'geometric_transform' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-teal-600 dark:text-teal-400">
                  Phép dời hình &amp; Vị tự trong mặt phẳng
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'translation', label: 'Tịnh tiến' },
                    { id: 'rotation', label: 'Phép quay' },
                    { id: 'homothety', label: 'Vị tự' }
                  ] as const).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setTransformKind(item.id)}
                      className={`py-1.5 px-1 rounded text-[11px] font-bold border transition-colors ${
                        transformKind === item.id
                          ? 'bg-teal-600 border-teal-500 text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {transformKind === 'rotation' && (
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">Góc quay φ:</span>
                      <span className="font-mono font-bold text-amber-500">{transformAngleDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="5"
                      value={transformAngleDeg}
                      onChange={(e) => setTransformAngleDeg(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                )}
                {transformKind === 'homothety' && (
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">Tỉ số vị tự k:</span>
                      <span className="font-mono font-bold text-amber-500">{transformScaleK.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="-2.0"
                      max="2.2"
                      step="0.1"
                      value={transformScaleK}
                      onChange={(e) => setTransformScaleK(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kéo thả trực tiếp các đỉnh A, B, C hoặc tâm I / đầu mút vectơ v⃗ trên bảng vẽ.
                </p>
              </div>
            )}

            {activePreset === 'complex_plane' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Biểu diễn Hình học Số phức (Mặt phẳng Argand)
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'sum', label: 'z₁ + z₂' },
                    { id: 'diff', label: 'z₁ − z₂' },
                    { id: 'product', label: 'z₁ · z₂' }
                  ] as const).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setComplexOp(item.id)}
                      className={`py-1.5 px-1 rounded text-[11px] font-bold border transition-colors ${
                        complexOp === item.id
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kéo điểm z₁, z₂ để quan sát quy tắc hình bình hành (z₁+z₂) và phép nhân quay-co giãn (z₁·z₂).
                </p>
              </div>
            )}

            {activePreset === 'number_fractions_2d' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Trục Số Nguyên, Số Hữu Tỉ & Phân Số Trực Quan
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Kéo hai điểm x₁, x₂ dọc trục số để đo khoảng cách đại số và kéo nút p/q phía dưới để quan sát tỉ lệ phân số, số thập phân và phần trăm.
                </p>
              </div>
            )}

            {activePreset === 'angles_parallel' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Góc Đối Đỉnh & Hai Đường Thẳng Song Song (a // b)
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Kéo điểm T₁ hoặc T₂ để xoay đường cắt: các cặp góc so le trong và đồng vị luôn bằng nhau, hai góc trong cùng phía luôn bù nhau (180°).
                </p>
              </div>
            )}

            {activePreset === 'quadrilaterals_sym' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Tứ Giác Đặc Biệt, Hai Đường Chéo & Tổng 4 Góc (360°)
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Kéo 4 đỉnh A, B, C, D để biến đổi qua lại giữa hình thang, hình bình hành, hình chữ nhật, hình thoi và hình vuông.
                </p>
              </div>
            )}

            {activePreset === 'thales_similarity' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Định Lí Thalès & Tam Giác Đồng Dạng ΔAMN ∽ ΔABC
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Trượt điểm M dọc cạnh AB (với MN // BC) để kiểm nghiệm AM/AB = AN/AC = MN/BC = k và tỉ số diện tích k².
                </p>
              </div>
            )}

            {activePreset === 'stat_charts_2d' && (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                  Biểu Đồ Cột, Quạt Tròn & Tỉ Lệ Phần Trăm Thống Kê
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Kéo đỉnh các cột C₁–C₄ lên xuống để thấy ngay sự thay đổi số liệu, giá trị trung bình và góc cung trên biểu đồ hình quạt tròn.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </ViewportPortal>
  );
};
