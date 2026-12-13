import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Download,
  Eraser,
  Grid3X3,
  Highlighter,
  Minus,
  PenLine,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  MeetWhiteboardBackground,
  MeetWhiteboardStroke,
  MeetWhiteboardTool,
} from './meetTypes';

interface MeetWhiteboardStageProps {
  strokes: MeetWhiteboardStroke[];
  background: MeetWhiteboardBackground;
  selfPeerId: string | null;
  selfName: string;
  onCommitStroke: (stroke: MeetWhiteboardStroke) => void;
  onUndo: () => void;
  onClear: () => void;
  onChangeBackground: (bg: MeetWhiteboardBackground) => void;
}

const COLOR_SWATCHES = [
  { id: 'sky', hex: '#38bdf8', label: 'Xanh dương' },
  { id: 'emerald', hex: '#10b981', label: 'Xanh ngọc' },
  { id: 'amber', hex: '#f59e0b', label: 'Vàng cam' },
  { id: 'rose', hex: '#f43f5e', label: 'Đỏ hồng' },
  { id: 'violet', hex: '#a855f7', label: 'Tím' },
  { id: 'white', hex: '#f8fafc', label: 'Trắng' },
  { id: 'ink', hex: '#0f172a', label: 'Đen mực' },
];

const STROKE_WIDTHS = [2.5, 4.5, 8];

function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: MeetWhiteboardBackground
) {
  const isPaper = bg === 'paper';
  ctx.fillStyle = isPaper ? '#f8fafc' : '#0b1120';
  ctx.fillRect(0, 0, w, h);

  if (bg === 'grid' || bg === 'axes') {
    const step = 32;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  if (bg === 'axes') {
    const cx = Math.round(w / 2);
    const cy = Math.round(h / 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(w - 24, cy);
    ctx.moveTo(cx, h - 24);
    ctx.lineTo(cx, 24);
    ctx.stroke();

    // Axis arrows
    ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.beginPath();
    ctx.moveTo(w - 20, cy);
    ctx.lineTo(w - 30, cy - 5);
    ctx.lineTo(w - 30, cy + 5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, 20);
    ctx.lineTo(cx - 5, 30);
    ctx.lineTo(cx + 5, 30);
    ctx.closePath();
    ctx.fill();

    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.fillText('x', w - 26, cy + 18);
    ctx.fillText('y', cx + 12, 32);
    ctx.fillText('O', cx + 8, cy + 16);
  }
}

function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: MeetWhiteboardStroke,
  w: number,
  h: number,
  bg: MeetWhiteboardBackground
) {
  if (!stroke.points || stroke.points.length === 0) return;

  const pts = stroke.points.map(([nx, ny]) => [nx * w, ny * h] as const);
  const p0 = pts[0];
  const pLast = pts[pts.length - 1];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'eraser') {
    ctx.strokeStyle = bg === 'paper' ? '#f8fafc' : '#0b1120';
    ctx.lineWidth = stroke.width * 3.4;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  let drawColor = stroke.color;
  if (bg === 'paper' && drawColor.toLowerCase() === '#f8fafc') {
    drawColor = '#0f172a';
  } else if (bg !== 'paper' && drawColor.toLowerCase() === '#0f172a') {
    drawColor = '#f8fafc';
  }

  ctx.strokeStyle = drawColor;
  ctx.fillStyle = drawColor;

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = stroke.width * 3.6;
  } else {
    ctx.globalAlpha = 1;
    ctx.lineWidth = stroke.width;
  }

  if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(p0[0], p0[1], ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(p0[0], p0[1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      ctx.lineTo(pLast[0], pLast[1]);
      ctx.stroke();
    }
  } else if (stroke.tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(pLast[0], pLast[1]);
    ctx.stroke();
  } else if (stroke.tool === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(pLast[0], pLast[1]);
    ctx.stroke();

    const ang = Math.atan2(pLast[1] - p0[1], pLast[0] - p0[0]);
    const headLen = Math.max(10, stroke.width * 3.4);
    ctx.beginPath();
    ctx.moveTo(pLast[0], pLast[1]);
    ctx.lineTo(
      pLast[0] - headLen * Math.cos(ang - Math.PI / 6),
      pLast[1] - headLen * Math.sin(ang - Math.PI / 6)
    );
    ctx.lineTo(
      pLast[0] - headLen * Math.cos(ang + Math.PI / 6),
      pLast[1] - headLen * Math.sin(ang + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  } else if (stroke.tool === 'rect') {
    const x = Math.min(p0[0], pLast[0]);
    const y = Math.min(p0[1], pLast[1]);
    const rw = Math.abs(pLast[0] - p0[0]);
    const rh = Math.abs(pLast[1] - p0[1]);
    ctx.strokeRect(x, y, rw, rh);
  } else if (stroke.tool === 'circle') {
    const cx = (p0[0] + pLast[0]) / 2;
    const cy = (p0[1] + pLast[1]) / 2;
    const rx = Math.abs(pLast[0] - p0[0]) / 2;
    const ry = Math.abs(pLast[1] - p0[1]) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export const MeetWhiteboardStage: React.FC<MeetWhiteboardStageProps> = ({
  strokes,
  background,
  selfPeerId,
  selfName,
  onCommitStroke,
  onUndo,
  onClear,
  onChangeBackground,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draftStrokeRef = useRef<MeetWhiteboardStroke | null>(null);
  const isDrawingRef = useRef(false);

  const [tool, setTool] = useState<MeetWhiteboardTool>('pen');
  const [color, setColor] = useState<string>('#38bdf8');
  const [strokeWidth, setStrokeWidth] = useState<number>(4.5);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 480;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawBackgroundPattern(ctx, w, h, background);

    for (const s of strokes) {
      renderStroke(ctx, s, w, h, background);
    }
    if (draftStrokeRef.current) {
      renderStroke(ctx, draftStrokeRef.current, w, h, background);
    }
  }, [background, strokes]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => redrawCanvas());
    ro.observe(container);
    return () => ro.disconnect();
  }, [redrawCanvas]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current;
    if (!canvas) return [0.5, 0.5];
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return [Number(nx.toFixed(4)), Number(ny.toFixed(4))];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    isDrawingRef.current = true;
    draftStrokeRef.current = {
      id: `wb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      peerId: selfPeerId || 'local',
      senderName: selfName,
      tool,
      color,
      width: strokeWidth,
      points: [pt],
    };
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftStrokeRef.current) return;
    const pt = getNormalizedPoint(e);
    const pts = draftStrokeRef.current.points;
    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 0.0025) return;
      if (pts.length < 380) {
        pts.push(pt);
      }
    } else {
      if (pts.length === 1) pts.push(pt);
      else pts[1] = pt;
    }
    redrawCanvas();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !draftStrokeRef.current) return;
    isDrawingRef.current = false;
    const finished = draftStrokeRef.current;
    draftStrokeRef.current = null;
    if (finished.points.length > 0) {
      onCommitStroke(finished);
    }
    redrawCanvas();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `syn-meet-board-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {}
  };

  const toolButtons: Array<{ id: MeetWhiteboardTool; label: string; icon: React.ReactNode }> = [
    { id: 'pen', label: 'Bút vẽ', icon: <PenLine className="h-3.5 w-3.5" /> },
    { id: 'highlighter', label: 'Đánh dấu', icon: <Highlighter className="h-3.5 w-3.5" /> },
    { id: 'line', label: 'Đoạn thẳng', icon: <Minus className="h-3.5 w-3.5" /> },
    { id: 'arrow', label: 'Mũi tên', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
    { id: 'rect', label: 'Chữ nhật', icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'circle', label: 'Hình tròn', icon: <Circle className="h-3.5 w-3.5" /> },
    { id: 'eraser', label: 'Tẩy', icon: <Eraser className="h-3.5 w-3.5" /> },
  ];

  const lastDrawer = strokes.length > 0 ? strokes[strokes.length - 1]?.senderName : null;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-900/95 px-3 py-2">
        {/* Drawing Tools */}
        <div className="flex flex-wrap items-center gap-1">
          {toolButtons.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTool(item.id)}
              title={item.label}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                tool === item.id
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="hidden xl:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Colors & Sizes */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                data-circle="true"
                title={sw.label}
                onClick={() => {
                  setColor(sw.hex);
                  if (tool === 'eraser') setTool('pen');
                }}
                className={`h-5 w-5 rounded-full border transition cursor-pointer ${
                  color === sw.hex && tool !== 'eraser'
                    ? 'scale-110 border-white ring-2 ring-sky-400/60'
                    : 'border-slate-700 hover:scale-105'
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
            {STROKE_WIDTHS.map((w, idx) => (
              <button
                key={w}
                type="button"
                onClick={() => setStrokeWidth(w)}
                title={`Độ dày nét ${idx + 1}`}
                className={`flex h-6 w-6 items-center justify-center rounded-md transition cursor-pointer ${
                  strokeWidth === w ? 'bg-slate-800 text-sky-400' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span
                  data-circle="true"
                  className="rounded-full bg-current"
                  style={{ width: 4 + idx * 3, height: 4 + idx * 3 }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Background & Board Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'grid' as MeetWhiteboardBackground, label: 'Ô li' },
                { id: 'axes' as MeetWhiteboardBackground, label: 'Trục Oxy' },
                { id: 'dark' as MeetWhiteboardBackground, label: 'Bảng tối' },
                { id: 'paper' as MeetWhiteboardBackground, label: 'Giấy trắng' },
              ]
            ).map((bgOpt) => (
              <button
                key={bgOpt.id}
                type="button"
                onClick={() => onChangeBackground(bgOpt.id)}
                className={`rounded-md px-2 py-1 transition whitespace-nowrap cursor-pointer ${
                  background === bgOpt.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {bgOpt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onUndo}
            disabled={strokes.length === 0}
            title="Hoàn tác nét gần nhất"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Hoàn tác</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={strokes.length === 0}
            title="Xóa toàn bộ bảng"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Xóa bảng</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            title="Tải ảnh bảng trắng PNG"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lưu ảnh</span>
          </button>
        </div>
      </div>

      {/* Canvas Stage */}
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="block h-full w-full touch-none cursor-crosshair"
        />

        {/* Subtle Status HUD */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-sm">
          <Grid3X3 className="h-3.5 w-3.5 text-sky-400" />
          <span className="tabular-nums">{strokes.length} nét vẽ đồng bộ</span>
          {lastDrawer && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-sky-300">Gần nhất: {lastDrawer}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetWhiteboardStage;
