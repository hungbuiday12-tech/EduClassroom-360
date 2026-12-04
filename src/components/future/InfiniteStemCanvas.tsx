import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  Download,
  FlaskConical,
  GitMerge,
  Grid3X3,
  LayoutGrid,
  Magnet,
  Maximize,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  RotateCcw,
  Sigma,
  StickyNote,
  Trash2,
  TrendingUp,
  Undo2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  InfiniteCanvasEdge,
  InfiniteCanvasNode,
  InfiniteCanvasVariant
} from '../../types';
import { FormattedText } from '../common/MathRenderer';
import { InlineNumericBox } from '../common/NumericParamInput';
import { useSimFullscreen } from '../common/SimFullscreenShell';
import {
  MiniCodeRunnerWidget,
  MiniExperimentSimWidget,
  MiniGraphWidget,
  MiniLogicGateWidget,
  MiniMolecule3DWidget,
  MiniSolid3DWidget
} from './InfiniteCanvasWidgets';
import {
  CanvasTemplate,
  getTemplatesForVariant,
  KHTN_QUICK_FORMULAS,
  KHVT_QUICK_FORMULAS,
  STORAGE_KEYS
} from './infiniteCanvasPresets';

interface InfiniteStemCanvasProps {
  language?: 'vi' | 'en';
  variant?: InfiniteCanvasVariant;
}

type GridStyle = 'dots' | 'blueprint' | 'clean';

const ACCENT_STYLES: Record<
  InfiniteCanvasNode['accent'],
  { border: string; headerBg: string; dot: string; glow: string }
> = {
  sky: {
    border: 'border-sky-500/55 dark:border-sky-400/60',
    headerBg: 'bg-sky-500/[0.08] dark:bg-sky-400/[0.09]',
    dot: 'bg-sky-400',
    glow: 'shadow-[0_12px_28px_-12px_rgba(14,165,233,0.35)]'
  },
  amber: {
    border: 'border-amber-500/55 dark:border-amber-400/60',
    headerBg: 'bg-amber-500/[0.08] dark:bg-amber-400/[0.09]',
    dot: 'bg-amber-400',
    glow: 'shadow-[0_12px_28px_-12px_rgba(245,158,11,0.32)]'
  },
  emerald: {
    border: 'border-emerald-500/55 dark:border-emerald-400/60',
    headerBg: 'bg-emerald-500/[0.08] dark:bg-emerald-400/[0.09]',
    dot: 'bg-emerald-400',
    glow: 'shadow-[0_12px_28px_-12px_rgba(16,185,129,0.32)]'
  },
  violet: {
    border: 'border-violet-500/55 dark:border-violet-400/60',
    headerBg: 'bg-violet-500/[0.08] dark:bg-violet-400/[0.09]',
    dot: 'bg-violet-400',
    glow: 'shadow-[0_12px_28px_-12px_rgba(139,92,246,0.32)]'
  },
  rose: {
    border: 'border-rose-500/55 dark:border-rose-400/60',
    headerBg: 'bg-rose-500/[0.08] dark:bg-rose-400/[0.09]',
    dot: 'bg-rose-400',
    glow: 'shadow-[0_12px_28px_-12px_rgba(244,63,94,0.32)]'
  }
};

const NODE_KIND_ICON: Record<InfiniteCanvasNode['kind'], React.ReactNode> = {
  formula: <Sigma className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
  graph: <TrendingUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
  solid3d: <Box className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
  code: <Code2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />,
  note: <StickyNote className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
  experiment: <FlaskConical className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
  molecule: <Atom className="w-3.5 h-3.5 text-teal-400 shrink-0" />,
  logic_gate: <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
};

export const InfiniteStemCanvas: React.FC<InfiniteStemCanvasProps> = ({
  language = 'vi',
  variant = 'general'
}) => {
  const isEn = language === 'en';
  const storageKey = STORAGE_KEYS[variant];
  const templates = useMemo(() => getTemplatesForVariant(variant), [variant]);
  const defaultTemplate = templates[0];

  const [nodes, setNodes] = useState<InfiniteCanvasNode[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) return parsed.nodes;
      }
    } catch {}
    return defaultTemplate.nodes;
  });

  const [edges, setEdges] = useState<InfiniteCanvasEdge[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.edges)) return parsed.edges;
      }
    } catch {}
    return defaultTemplate.edges;
  });

  const [history, setHistory] = useState<Array<{ nodes: InfiniteCanvasNode[]; edges: InfiniteCanvasEdge[] }>>([]);
  const [pan, setPan] = useState({ x: 16, y: 12 });
  const [zoom, setZoom] = useState(0.92);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridStyle, setGridStyle] = useState<GridStyle>('dots');
  const [fullscreen, setFullscreen] = useState(false);

  // Wiring state
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [connectPointer, setConnectPointer] = useState<{ x: number; y: number } | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  // Node inline editing states
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingFormulaIds, setEditingFormulaIds] = useState<Record<string, boolean>>({});
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(defaultTemplate.id);

  const viewportRef = useRef<HTMLDivElement | null>(null);

  useSimFullscreen(fullscreen, () => setFullscreen(false));

  // Persist to variant-scoped localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ nodes, edges }));
    } catch {}
  }, [nodes, edges, storageKey]);

  const pushHistory = useCallback(() => {
    setHistory((prev) => [...prev.slice(-24), { nodes, edges }]);
  }, [nodes, edges]);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setNodes(last.nodes);
      setEdges(last.edges);
      return prev.slice(0, -1);
    });
  }, []);

  // Keyboard Ctrl+Z / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        setConnectFromId(null);
        setConnectPointer(null);
        setEditingTitleId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo]);

  const dragRef = useRef<{
    type: 'none' | 'pan' | 'node' | 'resize';
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origWidth?: number;
  }>({ type: 'none', startX: 0, startY: 0, origX: 0, origY: 0 });

  const bringToFront = (nodeId: string) => {
    setActiveNodeId(nodeId);
    setNodes((prev) => {
      const idx = prev.findIndex((n) => n.id === nodeId);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const item = prev[idx];
      return [...prev.slice(0, idx), ...prev.slice(idx + 1), item];
    });
  };

  const snap = (val: number) => (snapToGrid ? Math.round(val / 20) * 20 : Math.round(val));

  const addNode = (kind: InfiniteCanvasNode['kind']) => {
    pushHistory();
    const id = `n_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const baseX = snap((-pan.x + 120 + (nodes.length % 4) * 48) / zoom);
    const baseY = snap((-pan.y + 80 + (nodes.length % 3) * 48) / zoom);

    let created: InfiniteCanvasNode;
    if (kind === 'graph') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 300,
        title:
          variant === 'khtn'
            ? isEn ? 'Physics / Bio Graph' : 'Đồ thị KHTN Live'
            : isEn ? 'Function Plotter' : 'Đồ thị Hàm số Tự do',
        accent: 'amber',
        content: isEn ? 'Edit expression or adjust a, b' : 'Nhập biểu thức hoặc kéo a, b',
        graphType: variant === 'khtn' ? 'sine' : 'cubic',
        expr: variant === 'khtn' ? 'a * sin(b * x)' : 'a * x^3 - b * x',
        paramA: variant === 'khtn' ? 1.4 : 0.45,
        paramB: variant === 'khtn' ? 2.0 : 1.7,
        showTangent: variant === 'khvt',
        tangentX: 0.7
      };
    } else if (kind === 'solid3d') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 280,
        title: isEn ? 'Oxyz 3D Geometry' : 'Hình học Oxyz 3D',
        accent: 'emerald',
        content: isEn ? 'Drag to rotate 3D solid' : 'Kéo chuột trên khung để xoay 3D',
        solidKind: 'octahedron'
      };
    } else if (kind === 'molecule') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 285,
        title: isEn ? '3D Molecule VSEPR' : 'Phân tử 3D (VSEPR)',
        accent: 'emerald',
        content: isEn ? 'Drag to inspect bond angles' : 'Kéo chuột để xoay mô hình phân tử',
        moleculeId: 'ch4'
      };
    } else if (kind === 'experiment') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 290,
        title: isEn ? 'Mini Science Lab' : 'Thí nghiệm Mô phỏng Live',
        accent: 'emerald',
        content: isEn ? 'Interactive live lab node' : 'Điều chỉnh thông số thí nghiệm',
        simPreset: 'wave',
        paramA: 1.4
      };
    } else if (kind === 'logic_gate') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 295,
        title: isEn ? 'Digital Logic Gate' : 'Mạch Logic Số Tương tác',
        accent: 'emerald',
        content: isEn ? 'Click A/B inputs' : 'Nhấn công tắc A, B',
        logicMode: 'XOR',
        inputA: true,
        inputB: false
      };
    } else if (kind === 'code') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 310,
        title: isEn ? 'Live JS Algorithm Sandbox' : 'Code JS Thực thi Trực tiếp',
        accent: 'violet',
        content: `const arr = [3, 1, 4, 1, 5, 9];\narr.sort((x, y) => x - y);\nlog("Sorted:", arr.join(", "));`
      };
    } else if (kind === 'formula') {
      created = {
        id,
        kind,
        x: baseX,
        y: baseY,
        width: 290,
        title:
          variant === 'khtn'
            ? isEn ? 'Physics / Chem Law' : 'Định luật KHTN'
            : isEn ? 'Math Expression' : 'Biểu thức Toán học',
        accent: 'sky',
        content:
          variant === 'khtn'
            ? '$$E = \\frac{1}{2}mv^2 + mgh$$'
            : '$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$'
      };
      setEditingFormulaIds((prev) => ({ ...prev, [id]: true }));
    } else {
      created = {
        id,
        kind: 'note',
        x: baseX,
        y: baseY,
        width: 270,
        title: variant === 'khtn'
          ? isEn ? 'Lab Observation' : 'Nhật ký Thực nghiệm'
          : isEn ? 'Algorithm Note' : 'Ghi chú Tư duy',
        accent: 'rose',
        content: variant === 'khtn'
          ? 'Ghi lại giả thuyết, điều kiện đo và sai số thí nghiệm...'
          : 'Ghi chú điều kiện biên, độ phức tạp O(...) hoặc hướng chứng minh...'
      };
    }

    setNodes((prev) => [...prev, created]);
    setActiveNodeId(id);
  };

  const duplicateNode = (node: InfiniteCanvasNode) => {
    pushHistory();
    const id = `n_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const copy: InfiniteCanvasNode = {
      ...node,
      id,
      x: node.x + 36,
      y: node.y + 36,
      title: `${node.title} (2)`
    };
    setNodes((prev) => [...prev, copy]);
    setActiveNodeId(id);
  };

  const applyTemplate = (tpl: CanvasTemplate) => {
    pushHistory();
    setNodes(tpl.nodes.map((n) => ({ ...n })));
    setEdges(tpl.edges.map((e) => ({ ...e })));
    setActiveTemplateId(tpl.id);
    setPan({ x: 16, y: 12 });
    setZoom(0.92);
    setConnectFromId(null);
    setConnectPointer(null);
  };

  const autoArrangeNodes = () => {
    if (nodes.length === 0) return;
    pushHistory();
    const cols = Math.max(2, Math.min(3, Math.ceil(Math.sqrt(nodes.length))));
    const gapX = 360;
    const gapY = 330;
    setNodes((prev) =>
      prev.map((n, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        return {
          ...n,
          x: 60 + col * gapX,
          y: 60 + row * gapY
        };
      })
    );
    setPan({ x: 20, y: 16 });
    setZoom(0.86);
  };

  const fitToViewport = () => {
    if (nodes.length === 0 || !viewportRef.current) {
      setPan({ x: 16, y: 12 });
      setZoom(0.92);
      return;
    }
    const rect = viewportRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.width);
      maxY = Math.max(maxY, n.y + (n.collapsed ? 54 : 270));
    });
    const contentW = Math.max(300, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const pad = 48;
    const nextZoom = Math.max(
      0.4,
      Math.min(1.25, Math.min((rect.width - pad * 2) / contentW, (rect.height - pad * 2) / contentH))
    );
    const nextPanX = (rect.width - contentW * nextZoom) / 2 - minX * nextZoom;
    const nextPanY = (rect.height - contentH * nextZoom) / 2 - minY * nextZoom;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  };

  const exportJson = () => {
    const payload = JSON.stringify({ variant, exportedAt: new Date().toISOString(), nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synapse-canvas-${variant}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (connectFromId && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      setConnectPointer({
        x: (e.clientX - rect.left - pan.x) / zoom,
        y: (e.clientY - rect.top - pan.y) / zoom
      });
    }

    const d = dragRef.current;
    if (d.type === 'none') return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (d.type === 'pan') {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    } else if (d.type === 'node' && d.nodeId) {
      const nextX = snap(d.origX + dx / zoom);
      const nextY = snap(d.origY + dy / zoom);
      setNodes((prev) => prev.map((n) => (n.id === d.nodeId ? { ...n, x: nextX, y: nextY } : n)));
    } else if (d.type === 'resize' && d.nodeId && d.origWidth) {
      const nextW = Math.max(240, Math.min(460, Math.round(d.origWidth + dx / zoom)));
      setNodes((prev) => prev.map((n) => (n.id === d.nodeId ? { ...n, width: nextW } : n)));
    }
  };

  const handlePointerUp = () => {
    dragRef.current.type = 'none';
  };

  const completeWireTo = (targetId: string) => {
    if (!connectFromId) {
      setConnectFromId(targetId);
      return;
    }
    if (connectFromId === targetId) {
      setConnectFromId(null);
      setConnectPointer(null);
      return;
    }
    const alreadyExists = edges.some(
      (ed) => ed.fromId === connectFromId && ed.toId === targetId
    );
    if (!alreadyExists) {
      pushHistory();
      setEdges((prev) => [
        ...prev,
        { id: `e_${Date.now()}`, fromId: connectFromId, toId: targetId }
      ]);
    }
    setConnectFromId(null);
    setConnectPointer(null);
  };

  // Compute Minimap bounds
  const minimapBounds = useMemo(() => {
    let minX = -100;
    let minY = -100;
    let maxX = 1200;
    let maxY = 750;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.x - 80);
      minY = Math.min(minY, n.y - 80);
      maxX = Math.max(maxX, n.x + n.width + 80);
      maxY = Math.max(maxY, n.y + 300);
    });
    return { minX, minY, w: Math.max(600, maxX - minX), h: Math.max(400, maxY - minY) };
  }, [nodes]);

  const variantMeta =
    variant === 'khtn'
      ? {
          title: isEn ? 'Natural Sciences Board' : 'Bảng Vô Cực KHTN',
          subtitle: isEn ? 'Physics · Chemistry · Biology' : 'Vật lí · Hóa học · Sinh học',
          accentText: 'text-emerald-600 dark:text-emerald-300',
          accentBorder: 'border-emerald-500/35 bg-emerald-500/10'
        }
      : variant === 'khvt'
      ? {
          title: isEn ? 'Math, Computing & AI Board' : 'Bảng Vô Cực KHVT',
          subtitle: isEn ? 'Calculus · Oxyz · Logic · Code' : 'Giải tích · Oxyz · Logic · Code',
          accentText: 'text-amber-600 dark:text-amber-300',
          accentBorder: 'border-amber-500/35 bg-amber-500/10'
        }
      : {
          title: isEn ? 'STEM Infinite Board' : 'Bảng Vô Cực STEM',
          subtitle: isEn ? 'Formulas · Graphs · Notes' : 'Công thức · Đồ thị · Ghi chú',
          accentText: 'text-sky-600 dark:text-sky-300',
          accentBorder: 'border-sky-500/35 bg-sky-500/10'
        };

  const quickFormulaChips = variant === 'khtn' ? KHTN_QUICK_FORMULAS : KHVT_QUICK_FORMULAS;

  const gridBackgroundStyle: React.CSSProperties =
    gridStyle === 'blueprint'
      ? {
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.11) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.11) 1px, transparent 1px)',
          backgroundSize: `${Math.round(28 * zoom)}px ${Math.round(28 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`
        }
      : gridStyle === 'dots'
      ? {
          backgroundSize: `${Math.round(26 * zoom)}px ${Math.round(26 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`
        }
      : {};

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] overflow-hidden bg-slate-100 dark:bg-[#040916] p-3 flex flex-col gap-2.5'
          : 'rounded-lg bg-white/95 dark:bg-[#070d1d]/95 border border-slate-200 dark:border-slate-800/90 p-3 space-y-2.5 shadow-sm'
      }
    >
      {/* Top Studio Header & Template Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className={`px-2.5 py-1 rounded border text-xs font-extrabold whitespace-nowrap shrink-0 ${variantMeta.accentBorder} ${variantMeta.accentText}`}>
            {variantMeta.title}
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
            {variantMeta.subtitle}
          </span>

          {templates.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                {isEn ? 'Presets:' : 'Mẫu:'}
              </span>
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    activeTemplateId === tpl.id
                      ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isEn ? tpl.badgeEn : tpl.badgeVi}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Camera & Utility Tools */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapToGrid((s) => !s)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              snapToGrid
                ? 'bg-sky-500/15 border-sky-400/50 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400'
            }`}
            title="Hít vào lưới 20px"
          >
            <Magnet className="w-3 h-3" />
            <span className="hidden md:inline">Snap</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setGridStyle((g) => (g === 'dots' ? 'blueprint' : g === 'blueprint' ? 'clean' : 'dots'))
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
            title="Đổi nền lưới"
          >
            <Grid3X3 className="w-3 h-3" />
            <span className="hidden md:inline capitalize">{gridStyle}</span>
          </button>
          <button
            type="button"
            onClick={autoArrangeNodes}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Tự động sắp xếp gọn"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={fitToViewport}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Thu vừa toàn bộ thẻ"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Xuất file JSON"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <div className="flex items-center gap-0.5 pl-1 border-l border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] font-bold px-1.5 tabular-nums text-slate-700 dark:text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => applyTemplate(templates.find((t) => t.id === activeTemplateId) || defaultTemplate)}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Khôi phục mẫu ban đầu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            title={fullscreen ? 'Thu gọn' : 'Toàn màn hình'}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Node Creation Palette (Specialized per Variant) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addNode('formula')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-sky-500/12 hover:bg-sky-500/22 border border-sky-500/35 text-sky-700 dark:text-sky-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sigma className="w-3.5 h-3.5" />
            <span>{variant === 'khvt' ? '+ Biểu thức' : '+ Công thức'}</span>
          </button>

          <button
            type="button"
            onClick={() => addNode('graph')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500/12 hover:bg-amber-500/22 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{variant === 'khvt' ? '+ Đồ thị Hàm số' : '+ Đồ thị Live'}</span>
          </button>

          {variant === 'khtn' && (
            <>
              <button
                type="button"
                onClick={() => addNode('experiment')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>+ Thí nghiệm Mini</span>
              </button>
              <button
                type="button"
                onClick={() => addNode('molecule')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-teal-500/12 hover:bg-teal-500/22 border border-teal-500/35 text-teal-700 dark:text-teal-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Atom className="w-3.5 h-3.5" />
                <span>+ Phân tử 3D</span>
              </button>
            </>
          )}

          {variant !== 'khtn' && (
            <>
              <button
                type="button"
                onClick={() => addNode('solid3d')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                <span>{variant === 'khvt' ? '+ Hình Oxyz 3D' : '+ Khối 3D'}</span>
              </button>
              {variant === 'khvt' && (
                <button
                  type="button"
                  onClick={() => addNode('logic_gate')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>+ Mạch Logic</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => addNode('code')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-violet-500/12 hover:bg-violet-500/22 border border-violet-500/35 text-violet-700 dark:text-violet-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>+ Code JS</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => addNode('note')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>{variant === 'khtn' ? '+ Nhật ký' : '+ Ghi chú'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (connectFromId) {
              setConnectFromId(null);
              setConnectPointer(null);
            } else if (nodes.length > 0) {
              setConnectFromId(nodes[0].id);
            }
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
            connectFromId
              ? 'bg-cyan-500 border-cyan-300 text-slate-950'
              : 'bg-slate-100 dark:bg-slate-800/90 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <GitMerge className="w-3.5 h-3.5" />
          <span>
            {connectFromId
              ? isEn ? 'Click target port (Esc cancel)' : 'Chọn thẻ đích (Esc hủy)'
              : isEn ? 'Connect Nodes' : 'Nối dây tư duy'}
          </span>
        </button>
      </div>

      {/* Infinite Canvas Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            if (connectFromId) {
              setConnectFromId(null);
              setConnectPointer(null);
              return;
            }
            dragRef.current = {
              type: 'pan',
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y
            };
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) {
            e.preventDefault();
            setZoom((z) => Math.max(0.4, Math.min(1.8, +(z - e.deltaY * 0.001).toFixed(2))));
          } else {
            // Smooth wheel/trackpad pan
            setPan((p) => ({ x: p.x - e.deltaX * 0.65, y: p.y - e.deltaY * 0.65 }));
          }
        }}
        className={`relative overflow-hidden rounded-lg border border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-[#050b18] ${
          gridStyle === 'dots' ? 'infinite-canvas-dots' : ''
        } cursor-grab active:cursor-grabbing select-none ${
          fullscreen ? 'flex-1' : 'h-[610px]'
        }`}
        style={gridBackgroundStyle}
      >
        <div
          className="absolute inset-0 origin-top-left pointer-events-none"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {/* SVG Flow Edges */}
          <svg className="overflow-visible absolute inset-0 pointer-events-none" width="1" height="1">
            <defs>
              <marker
                id={`arrow-${variant}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>

            {edges.map((edge) => {
              const from = nodes.find((n) => n.id === edge.fromId);
              const to = nodes.find((n) => n.id === edge.toId);
              if (!from || !to) return null;

              // Smart adaptive left/right port selection
              const fromCenterX = from.x + from.width / 2;
              const toCenterX = to.x + to.width / 2;
              const leftToRight = fromCenterX <= toCenterX;

              const x1 = leftToRight ? from.x + from.width : from.x;
              const y1 = from.y + 44;
              const x2 = leftToRight ? to.x : to.x + to.width;
              const y2 = to.y + 44;

              const cOffset = Math.max(55, Math.abs(x2 - x1) * 0.45);
              const c1x = leftToRight ? x1 + cOffset : x1 - cOffset;
              const c2x = leftToRight ? x2 - cOffset : x2 + cOffset;
              const pathD = `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              const isHovered = hoveredEdgeId === edge.id;

              return (
                <g
                  key={edge.id}
                  className="pointer-events-auto"
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId((prev) => (prev === edge.id ? null : prev))}
                >
                  {/* Wide transparent hit area */}
                  <path d={pathD} fill="none" stroke="transparent" strokeWidth="14" />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isHovered ? '#22d3ee' : '#38bdf8'}
                    strokeWidth={isHovered ? '3' : '2.2'}
                    opacity={isHovered ? 0.95 : 0.72}
                    markerEnd={`url(#arrow-${variant})`}
                  />
                  {/* Animated subtle signal dot */}
                  <circle r="3" fill="#a5f3fc" opacity="0.85">
                    <animateMotion dur="2.8s" repeatCount="indefinite" path={pathD} />
                  </circle>

                  {(edge.label || isHovered) && (
                    <foreignObject x={midX - 75} y={midY - 14} width={150} height={28}>
                      <div className="flex items-center justify-center gap-1 h-full">
                        {edge.label && (
                          <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-sky-500/40 text-[10px] font-medium text-sky-200 truncate max-w-[115px] shadow">
                            {edge.label}
                          </span>
                        )}
                        {isHovered && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              pushHistory();
                              setEdges((prev) => prev.filter((ed) => ed.id !== edge.id));
                            }}
                            className="p-0.5 rounded bg-rose-600 text-white hover:bg-rose-500 cursor-pointer shadow"
                            title="Xóa dây nối"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </foreignObject>
                  )}
                </g>
              );
            })}

            {/* Live Rubber-Band Preview Wire */}
            {connectFromId && connectPointer && (() => {
              const src = nodes.find((n) => n.id === connectFromId);
              if (!src) return null;
              const x1 = src.x + src.width;
              const y1 = src.y + 44;
              const x2 = connectPointer.x;
              const y2 = connectPointer.y;
              const mx = (x1 + x2) / 2;
              return (
                <path
                  d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />
              );
            })()}
          </svg>

          {/* Draggable Nodes */}
          {nodes.map((node) => {
            const st = ACCENT_STYLES[node.accent] || ACCENT_STYLES.sky;
            const isConnectingSource = connectFromId === node.id;
            const isEditingFormula = Boolean(editingFormulaIds[node.id]);

            return (
              <div
                key={node.id}
                onPointerDown={() => bringToFront(node.id)}
                onClick={() => {
                  if (connectFromId && connectFromId !== node.id) {
                    completeWireTo(node.id);
                  }
                }}
                style={{ left: `${node.x}px`, top: `${node.y}px`, width: `${node.width}px` }}
                className={`pointer-events-auto absolute rounded-lg bg-white/95 dark:bg-[#0b1326]/95 backdrop-blur-md border ${st.border} ${
                  activeNodeId === node.id ? `${st.glow} ring-1 ring-white/15` : 'shadow-lg'
                } ${isConnectingSource ? 'ring-2 ring-cyan-400' : ''}`}
              >
                {/* Left Input Magnetic Port */}
                <button
                  type="button"
                  data-circle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    completeWireTo(node.id);
                  }}
                  title={connectFromId ? 'Nối vào thẻ này' : 'Cổng vào (Click để nối)'}
                  className={`absolute -left-2.5 top-[38px] w-4 h-4 rounded-full border-2 transition cursor-crosshair ${
                    connectFromId && connectFromId !== node.id
                      ? 'bg-cyan-400 border-white scale-110'
                      : 'bg-slate-800 border-slate-500 hover:border-cyan-400 hover:bg-cyan-500'
                  }`}
                />

                {/* Right Output Magnetic Port */}
                <button
                  type="button"
                  data-circle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (connectFromId && connectFromId !== node.id) {
                      completeWireTo(node.id);
                    } else {
                      setConnectFromId(node.id);
                    }
                  }}
                  title="Kéo/Click nối dây từ thẻ này"
                  className={`absolute -right-2.5 top-[38px] w-4 h-4 rounded-full border-2 transition cursor-crosshair ${
                    isConnectingSource
                      ? 'bg-cyan-400 border-white scale-115'
                      : 'bg-slate-800 border-slate-500 hover:border-cyan-400 hover:bg-cyan-500'
                  }`}
                />

                {/* Card Header (Drag Handle + Inline Title + Actions) */}
                <div
                  onPointerDown={(e) => {
                    if ((e.target as HTMLElement).tagName === 'INPUT') return;
                    e.stopPropagation();
                    bringToFront(node.id);
                    dragRef.current = {
                      type: 'node',
                      nodeId: node.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: node.x,
                      origY: node.y
                    };
                  }}
                  className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-t-[7px] border-b border-slate-200 dark:border-slate-800/90 ${st.headerBg} cursor-move`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    {NODE_KIND_ICON[node.kind]}
                    {editingTitleId === node.id ? (
                      <input
                        autoFocus
                        value={node.title}
                        onPointerDown={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, title: val } : x))
                          );
                        }}
                        onBlur={() => setEditingTitleId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') setEditingTitleId(null);
                        }}
                        className="w-full px-1.5 py-0.5 rounded bg-white dark:bg-slate-950 border border-sky-400 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingTitleId(node.id);
                        }}
                        title="Nháy đúp để sửa tiêu đề"
                        className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                      >
                        {node.title}
                      </span>
                    )}
                  </div>

                  {/* Card Action Buttons */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    {/* Quick Accent Dots */}
                    <div className="hidden sm:flex items-center gap-1 mr-1">
                      {(['sky', 'amber', 'emerald', 'violet', 'rose'] as const).map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          data-circle="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            setNodes((prev) =>
                              prev.map((x) => (x.id === node.id ? { ...x, accent: acc } : x))
                            );
                          }}
                          className={`w-2 h-2 rounded-full ${ACCENT_STYLES[acc].dot} cursor-pointer transition ${
                            node.accent === acc ? 'ring-1 ring-white scale-125' : 'opacity-45 hover:opacity-100'
                          }`}
                          title={`Đổi màu viền (${acc})`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTitleId((cur) => (cur === node.id ? null : node.id));
                      }}
                      className="p-1 text-slate-400 hover:text-sky-400 cursor-pointer"
                      title="Đổi tên thẻ"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateNode(node);
                      }}
                      className="p-1 text-slate-400 hover:text-emerald-400 cursor-pointer"
                      title="Nhân bản thẻ"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNodes((prev) =>
                          prev.map((x) =>
                            x.id === node.id ? { ...x, collapsed: !x.collapsed } : x
                          )
                        );
                      }}
                      className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                      title={node.collapsed ? 'Mở rộng' : 'Thu gọn'}
                    >
                      {node.collapsed ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        pushHistory();
                        setNodes((prev) => prev.filter((n) => n.id !== node.id));
                        setEdges((prev) =>
                          prev.filter((ed) => ed.fromId !== node.id && ed.toId !== node.id)
                        );
                      }}
                      className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Xóa thẻ"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                {!node.collapsed && (
                  <div className="p-3 space-y-2.5">
                    {node.kind === 'formula' && (
                      <div className="space-y-2">
                        {isEditingFormula ? (
                          <div className="space-y-1.5" onPointerDown={(e) => e.stopPropagation()}>
                            <textarea
                              value={node.content}
                              onChange={(e) => {
                                const val = e.target.value;
                                setNodes((prev) =>
                                  prev.map((x) => (x.id === node.id ? { ...x, content: val } : x))
                                );
                              }}
                              rows={3}
                              placeholder="Nhập LaTeX, vd: $$F = ma$$"
                              className="w-full p-2 rounded border border-sky-400/50 bg-slate-950 text-sky-200 font-mono text-[11px] resize-y focus:outline-none"
                            />
                            <div className="flex flex-wrap gap-1">
                              {quickFormulaChips.slice(0, 4).map((chip) => (
                                <button
                                  key={chip.label}
                                  type="button"
                                  onClick={() =>
                                    setNodes((prev) =>
                                      prev.map((x) =>
                                        x.id === node.id ? { ...x, content: chip.tex } : x
                                      )
                                    )
                                  }
                                  className="px-1.5 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-[10px] font-semibold text-sky-700 dark:text-sky-300 cursor-pointer"
                                >
                                  {chip.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-md bg-slate-100/80 dark:bg-[#060d1c] border border-slate-200 dark:border-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 overflow-x-auto max-w-full">
                            <FormattedText text={node.content} />
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingFormulaIds((prev) => ({
                                ...prev,
                                [node.id]: !isEditingFormula
                              }));
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/20 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            {isEditingFormula ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span>Xem công thức</span>
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3 h-3" />
                                <span>Sửa LaTeX</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {node.kind === 'graph' && (
                      <div className="space-y-2" onPointerDown={(e) => e.stopPropagation()}>
                        <MiniGraphWidget
                          graphType={node.graphType || 'sine'}
                          expr={node.expr}
                          paramA={node.paramA ?? 1.4}
                          paramB={node.paramB ?? 2.0}
                          showTangent={node.showTangent}
                          tangentX={node.tangentX ?? 0.7}
                        />

                        {/* Preset curves */}
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: 'sine', label: 'sin', expr: 'a * sin(b * x)' },
                              { id: 'quadratic', label: 'ax²+b', expr: 'a * x^2 + 0.5*b' },
                              { id: 'cubic', label: 'ax³-bx', expr: 'a * x^3 - b * x' },
                              { id: 'gaussian', label: 'Gauss', expr: 'a * exp(-abs(b)*x^2)' },
                              { id: 'sigmoid', label: 'Sigmoid', expr: 'a / (1 + exp(-b*x)) - a/2' }
                            ] as const
                          ).map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setNodes((prev) =>
                                  prev.map((x) =>
                                    x.id === node.id
                                      ? { ...x, graphType: preset.id, expr: preset.expr }
                                      : x
                                  )
                                )
                              }
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                                node.graphType === preset.id
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>

                        {/* Custom Expression Input */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-amber-500 shrink-0">
                            y =
                          </span>
                          <input
                            value={node.expr ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNodes((prev) =>
                                prev.map((x) =>
                                  x.id === node.id ? { ...x, graphType: 'custom', expr: val } : x
                                )
                              );
                            }}
                            placeholder="vd: a*sin(b*x) + 0.3*x"
                            className="flex-1 min-w-0 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono text-[10.5px] text-slate-900 dark:text-amber-200 focus:outline-none focus:border-amber-400"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span>a =</span>
                              <InlineNumericBox
                                value={Number((node.paramA ?? 1.4).toFixed(2))}
                                min={-3}
                                max={3}
                                step={0.1}
                                onChange={(v) =>
                                  setNodes((prev) =>
                                    prev.map((x) => (x.id === node.id ? { ...x, paramA: v } : x))
                                  )
                                }
                                precision={1}
                              />
                            </div>
                            <input
                              type="range"
                              min={-2.5}
                              max={2.8}
                              step={0.1}
                              value={node.paramA ?? 1.4}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setNodes((prev) =>
                                  prev.map((x) => (x.id === node.id ? { ...x, paramA: v } : x))
                                );
                              }}
                              className="accent-amber-500"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span>b =</span>
                              <InlineNumericBox
                                value={Number((node.paramB ?? 2.0).toFixed(2))}
                                min={-4}
                                max={4}
                                step={0.1}
                                onChange={(v) =>
                                  setNodes((prev) =>
                                    prev.map((x) => (x.id === node.id ? { ...x, paramB: v } : x))
                                  )
                                }
                                precision={1}
                              />
                            </div>
                            <input
                              type="range"
                              min={-3.5}
                              max={4}
                              step={0.1}
                              value={node.paramB ?? 2.0}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setNodes((prev) =>
                                  prev.map((x) => (x.id === node.id ? { ...x, paramB: v } : x))
                                );
                              }}
                              className="accent-amber-500"
                            />
                          </div>
                        </div>

                        {/* Tangent Toggle & Scrubber */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800/80">
                          <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(node.showTangent)}
                              onChange={(e) => {
                                const ck = e.target.checked;
                                setNodes((prev) =>
                                  prev.map((x) =>
                                    x.id === node.id ? { ...x, showTangent: ck } : x
                                  )
                                );
                              }}
                              className="accent-sky-500"
                            />
                            <span>Tiếp tuyến f&apos;(x₀)</span>
                          </label>
                          {node.showTangent && (
                            <input
                              type="range"
                              min={-2.5}
                              max={2.5}
                              step={0.05}
                              value={node.tangentX ?? 0.7}
                              onChange={(e) => {
                                const tx = Number(e.target.value);
                                setNodes((prev) =>
                                  prev.map((x) => (x.id === node.id ? { ...x, tangentX: tx } : x))
                                );
                              }}
                              className="w-24 accent-sky-400"
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {node.kind === 'solid3d' && (
                      <div className="space-y-1.5">
                        <MiniSolid3DWidget solidKind={node.solidKind || 'octahedron'} />
                        <div className="flex flex-wrap gap-1">
                          {(['cube', 'octahedron', 'tetrahedron', 'torus', 'helix'] as const).map(
                            (sk) => (
                              <button
                                key={sk}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNodes((prev) =>
                                    prev.map((x) =>
                                      x.id === node.id ? { ...x, solidKind: sk } : x
                                    )
                                  );
                                }}
                                className={`flex-1 py-1 px-1 rounded text-[9.5px] font-bold cursor-pointer ${
                                  node.solidKind === sk
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300'
                                }`}
                              >
                                {sk}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {node.kind === 'molecule' && (
                      <div className="space-y-1.5">
                        <MiniMolecule3DWidget moleculeId={node.moleculeId || 'h2o'} />
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: 'h2o', label: 'H₂O' },
                              { id: 'co2', label: 'CO₂' },
                              { id: 'ch4', label: 'CH₄' },
                              { id: 'c2h4', label: 'C₂H₄' },
                              { id: 'c6h6', label: 'C₆H₆' }
                            ] as const
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNodes((prev) =>
                                  prev.map((x) =>
                                    x.id === node.id ? { ...x, moleculeId: m.id } : x
                                  )
                                );
                              }}
                              className={`flex-1 py-1 rounded text-[10px] font-mono font-bold cursor-pointer ${
                                node.moleculeId === m.id
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {node.kind === 'experiment' && (
                      <div className="space-y-1.5" onPointerDown={(e) => e.stopPropagation()}>
                        <MiniExperimentSimWidget
                          simPreset={node.simPreset || 'pendulum'}
                          paramA={node.paramA ?? 1.4}
                        />
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: 'pendulum', label: 'Con lắc' },
                              { id: 'wave', label: 'Giao thoa' },
                              { id: 'gas', label: 'Khí nhiệt' },
                              { id: 'cell', label: 'Tế bào' }
                            ] as const
                          ).map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() =>
                                setNodes((prev) =>
                                  prev.map((x) =>
                                    x.id === node.id ? { ...x, simPreset: sp.id } : x
                                  )
                                )
                              }
                              className={`flex-1 py-1 rounded text-[9.5px] font-bold cursor-pointer ${
                                node.simPreset === sp.id
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          <span>Tốc độ / Nhiệt: {(node.paramA ?? 1.4).toFixed(1)}×</span>
                          <input
                            type="range"
                            min={0.4}
                            max={2.8}
                            step={0.1}
                            value={node.paramA ?? 1.4}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setNodes((prev) =>
                                prev.map((x) => (x.id === node.id ? { ...x, paramA: v } : x))
                              );
                            }}
                            className="w-24 accent-emerald-500"
                          />
                        </div>
                      </div>
                    )}

                    {node.kind === 'logic_gate' && (
                      <MiniLogicGateWidget
                        logicMode={node.logicMode || 'XOR'}
                        inputA={Boolean(node.inputA)}
                        inputB={Boolean(node.inputB)}
                        onToggleA={() =>
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, inputA: !x.inputA } : x))
                          )
                        }
                        onToggleB={() =>
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, inputB: !x.inputB } : x))
                          )
                        }
                        onChangeMode={(m) =>
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, logicMode: m } : x))
                          )
                        }
                      />
                    )}

                    {node.kind === 'code' && (
                      <MiniCodeRunnerWidget
                        code={node.content}
                        onChange={(nextCode) =>
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, content: nextCode } : x))
                          )
                        }
                      />
                    )}

                    {node.kind === 'note' && (
                      <textarea
                        value={node.content}
                        onPointerDown={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const v = e.target.value;
                          setNodes((prev) =>
                            prev.map((x) => (x.id === node.id ? { ...x, content: v } : x))
                          );
                        }}
                        rows={4}
                        className="w-full p-2.5 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#060d1c] text-xs leading-relaxed text-slate-800 dark:text-slate-100 resize-y focus:outline-none focus:border-rose-400"
                      />
                    )}
                  </div>
                )}

                {/* Right Edge Horizontal Resize Handle */}
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragRef.current = {
                      type: 'resize',
                      nodeId: node.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: node.x,
                      origY: node.y,
                      origWidth: node.width
                    };
                  }}
                  title="Kéo để đổi chiều rộng thẻ"
                  className="absolute top-3 bottom-3 -right-1 w-2 cursor-ew-resize hover:bg-sky-400/40 rounded-r"
                />
              </div>
            );
          })}
        </div>

        {/* Bottom-Left Studio HUD Hint */}
        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-white/90 dark:bg-slate-950/90 border border-slate-300 dark:border-slate-800 text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 pointer-events-none shadow-sm">
          {isEn
            ? `Drag canvas to pan · Ctrl+Wheel zoom · ${nodes.length} nodes · ${edges.length} edges`
            : `Kéo nền để trượt · Ctrl+Cuộn để zoom · ${nodes.length} khối · ${edges.length} liên kết`}
        </div>

        {/* Bottom-Right Interactive Minimap */}
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            if (!viewportRef.current) return;
            const mmRect = e.currentTarget.getBoundingClientRect();
            const vpRect = viewportRef.current.getBoundingClientRect();
            const rx = (e.clientX - mmRect.left) / mmRect.width;
            const ry = (e.clientY - mmRect.top) / mmRect.height;
            const worldX = minimapBounds.minX + rx * minimapBounds.w;
            const worldY = minimapBounds.minY + ry * minimapBounds.h;
            setPan({
              x: Math.round(vpRect.width / 2 - worldX * zoom),
              y: Math.round(vpRect.height / 2 - worldY * zoom)
            });
          }}
          className="hidden sm:block absolute bottom-2.5 right-2.5 w-36 h-24 rounded-md bg-slate-900/90 border border-slate-700/80 shadow-lg overflow-hidden cursor-pointer"
          title="Nhấn vào bản đồ nhỏ để nhảy góc nhìn"
        >
          <svg
            viewBox={`${minimapBounds.minX} ${minimapBounds.minY} ${minimapBounds.w} ${minimapBounds.h}`}
            className="w-full h-full"
          >
            {edges.map((ed) => {
              const f = nodes.find((n) => n.id === ed.fromId);
              const t = nodes.find((n) => n.id === ed.toId);
              if (!f || !t) return null;
              return (
                <line
                  key={ed.id}
                  x1={f.x + f.width / 2}
                  y1={f.y + 80}
                  x2={t.x + t.width / 2}
                  y2={t.y + 80}
                  stroke="#38bdf8"
                  strokeWidth="6"
                  opacity="0.45"
                />
              );
            })}
            {nodes.map((n) => {
              const fill =
                n.accent === 'amber'
                  ? '#fbbf24'
                  : n.accent === 'emerald'
                  ? '#34d399'
                  : n.accent === 'violet'
                  ? '#a78bfa'
                  : n.accent === 'rose'
                  ? '#fb7185'
                  : '#38bdf8';
              return (
                <rect
                  key={n.id}
                  x={n.x}
                  y={n.y}
                  width={n.width}
                  height={n.collapsed ? 55 : 220}
                  rx="16"
                  fill={fill}
                  opacity="0.85"
                />
              );
            })}
            {/* Current Viewport Indicator */}
            <rect
              x={-pan.x / zoom}
              y={-pan.y / zoom}
              width={(viewportRef.current?.clientWidth || 900) / zoom}
              height={(viewportRef.current?.clientHeight || 600) / zoom}
              fill="rgba(255,255,255,0.06)"
              stroke="#ffffff"
              strokeWidth="12"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};
