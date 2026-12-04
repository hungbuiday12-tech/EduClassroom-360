import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Music,
  Play,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

type AcousticsMode = 'room' | 'instrument';
type WallMaterial = 'concrete' | 'wood' | 'glass' | 'foam';

interface RoomWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  material: WallMaterial;
}

const MAT_SPEC: Record<
  WallMaterial,
  { reflect: number; absorb: number; color: string; vi: string; en: string }
> = {
  concrete: { reflect: 0.96, absorb: 0.04, color: '#94a3b8', vi: 'Bê tông (Phản xạ 96%)', en: 'Concrete (96% Reflect)' },
  glass: { reflect: 0.88, absorb: 0.12, color: '#38bdf8', vi: 'Kính cường lực (88%)', en: 'Glass (88% Reflect)' },
  wood: { reflect: 0.72, absorb: 0.28, color: '#d97706', vi: 'Gỗ tự nhiên (72%)', en: 'Wood Panel (72% Reflect)' },
  foam: { reflect: 0.16, absorb: 0.84, color: '#a855f7', vi: 'Mút tiêu âm (Hấp thụ 84%)', en: 'Acoustic Foam (84% Absorb)' },
};

const ROOM_W = 720;
const ROOM_H = 380;

const INITIAL_WALLS: RoomWall[] = [
  { id: 'w1', x1: 30, y1: 30, x2: 690, y2: 30, material: 'concrete' },
  { id: 'w2', x1: 690, y1: 30, x2: 690, y2: 350, material: 'glass' },
  { id: 'w3', x1: 690, y1: 350, x2: 30, y2: 350, material: 'wood' },
  { id: 'w4', x1: 30, y1: 350, x2: 30, y2: 30, material: 'concrete' },
  { id: 'w5', x1: 350, y1: 110, x2: 350, y2: 265, material: 'foam' },
];

export const AcousticsRoomSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [mode, setMode] = useState<AcousticsMode>('room');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);

  // Room mode state
  const [walls, setWalls] = useState<RoomWall[]>(INITIAL_WALLS);
  const [activeMaterial, setActiveMaterial] = useState<WallMaterial>('foam');
  const [addWallMode, setAddWallMode] = useState<boolean>(false);
  const [pendingWallPt, setPendingWallPt] = useState<{ x: number; y: number } | null>(null);
  const [sourcePos, setSourcePos] = useState<{ x: number; y: number }>({ x: 150, y: 190 });
  const [micPos, setMicPos] = useState<{ x: number; y: number }>({ x: 560, y: 190 });
  const [draggingTarget, setDraggingTarget] = useState<'source' | 'mic' | null>(null);
  const [rayCount, setRayCount] = useState<number>(48);
  const [maxBounces, setMaxBounces] = useState<number>(4);
  const [pulseWaveR, setPulseWaveR] = useState<number>(0);

  // Instrument standing-wave mode state
  const [instType, setInstType] = useState<'string' | 'open_pipe' | 'closed_pipe'>('string');
  const [lengthM, setLengthM] = useState<number>(0.65);
  const [tensionN, setTensionN] = useState<number>(120);
  const [harmonicN, setHarmonicN] = useState<number>(2);
  const [pluckTime, setPluckTime] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = useCallback(() => {
    if (!audioEnabled) return null;
    if (!audioCtxRef.current && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) audioCtxRef.current = new AudioCtor();
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [audioEnabled]);

  // Compute ray-traced acoustics & RT60 estimate
  const roomMetrics = useMemo(() => {
    let totalArea = 0;
    let totalAbs = 0;
    for (const w of walls) {
      const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / 30;
      totalArea += len;
      totalAbs += len * MAT_SPEC[w.material].absorb;
    }
    const avgAbs = Math.max(0.05, totalAbs / Math.max(1, totalArea));
    // Sabine RT60 estimate (scaled for virtual room size)
    const rt60 = Math.min(3.5, Math.max(0.12, (0.161 * 96) / (avgAbs * totalArea * 0.9)));
    const directDist = Math.hypot(micPos.x - sourcePos.x, micPos.y - sourcePos.y) / 30;
    return { rt60, avgAbs, directDist };
  }, [micPos, sourcePos, walls]);

  const playClapWithReverb = useCallback(() => {
    setPulseWaveR(1);
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = Math.min(2.0, roomMetrics.rt60);
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const tSec = i / ctx.sampleRate;
      const env = Math.exp((-6.9 * tSec) / Math.max(0.15, roomMetrics.rt60));
      const directSpike = i < 420 ? 1.0 : 0.45;
      data[i] = (Math.random() * 2 - 1) * env * directSpike;
    }

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3400 - roomMetrics.avgAbs * 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }, [getAudioCtx, roomMetrics]);

  // Instrument fundamental & harmonic frequency
  const instFreqHz = useMemo(() => {
    if (instType === 'string') {
      const mu = 0.0022; // kg/m
      const f1 = (1 / (2 * lengthM)) * Math.sqrt(tensionN / mu);
      return f1 * harmonicN;
    }
    const vSound = 343;
    if (instType === 'open_pipe') {
      return (harmonicN * vSound) / (2 * lengthM);
    }
    // closed pipe supports odd harmonics 1, 3, 5...
    const oddN = harmonicN % 2 === 1 ? harmonicN : harmonicN + 1;
    return (oddN * vSound) / (4 * lengthM);
  }, [harmonicN, instType, lengthM, tensionN]);

  const playInstrumentTone = useCallback(() => {
    setPluckTime(1.0);
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = instType === 'string' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(Math.min(2200, Math.max(60, instFreqHz)), now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(Math.min(3500, Math.max(120, instFreqHz * 2)), now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);

    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.2);
    osc2.stop(now + 1.2);
  }, [getAudioCtx, instFreqHz, instType]);

  // Render Room Raytracing or Standing Wave Instrument
  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const rayIntersectSeg = (
      ox: number,
      oy: number,
      dx: number,
      dy: number,
      w: RoomWall
    ) => {
      const sx = w.x2 - w.x1;
      const sy = w.y2 - w.y1;
      const denom = dx * sy - dy * sx;
      if (Math.abs(denom) < 1e-6) return null;
      const qpx = w.x1 - ox;
      const qpy = w.y1 - oy;
      const t = (qpx * sy - qpy * sx) / denom;
      const u = (qpx * dy - qpy * dx) / denom;
      if (t > 0.5 && u >= 0 && u <= 1) {
        const len = Math.hypot(sx, sy) || 1;
        let nx = -sy / len;
        let ny = sx / len;
        if (nx * dx + ny * dy > 0) {
          nx = -nx;
          ny = -ny;
        }
        return { t, x: ox + dx * t, y: oy + dy * t, nx, ny, wall: w };
      }
      return null;
    };

    const render = () => {
      phase += 0.08;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#060c18';
          ctx.fillRect(0, 0, ROOM_W, ROOM_H);

          if (mode === 'room') {
            // Subtle grid
            ctx.strokeStyle = 'rgba(148,163,184,0.08)';
            ctx.lineWidth = 1;
            for (let gx = 0; gx <= ROOM_W; gx += 30) {
              ctx.beginPath();
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, ROOM_H);
              ctx.stroke();
            }
            for (let gy = 0; gy <= ROOM_H; gy += 30) {
              ctx.beginPath();
              ctx.moveTo(0, gy);
              ctx.lineTo(ROOM_W, gy);
              ctx.stroke();
            }

            // Ray tracing acoustic bounces
            for (let r = 0; r < rayCount; r++) {
              const ang = (r / rayCount) * Math.PI * 2 + 0.03;
              let ox = sourcePos.x;
              let oy = sourcePos.y;
              let dx = Math.cos(ang);
              let dy = Math.sin(ang);
              let energy = 1.0;

              for (let b = 0; b <= maxBounces; b++) {
                let best: ReturnType<typeof rayIntersectSeg> = null;
                for (const w of walls) {
                  const hit = rayIntersectSeg(ox, oy, dx, dy, w);
                  if (hit && (!best || hit.t < best.t)) {
                    best = hit;
                  }
                }
                if (!best) break;

                ctx.strokeStyle =
                  b === 0
                    ? `rgba(56, 189, 248, ${energy * 0.45})`
                    : `rgba(250, 204, 21, ${energy * 0.4})`;
                ctx.lineWidth = b === 0 ? 1.5 : 1.1;
                ctx.beginPath();
                ctx.moveTo(ox, oy);
                ctx.lineTo(best.x, best.y);
                ctx.stroke();

                energy *= MAT_SPEC[best.wall.material].reflect;
                if (energy < 0.08) break;

                const dot = dx * best.nx + dy * best.ny;
                dx = dx - 2 * dot * best.nx;
                dy = dy - 2 * dot * best.ny;
                ox = best.x;
                oy = best.y;
              }
            }

            // Expanding pulse wavefront ring when clapped
            if (pulseWaveR > 0 && pulseWaveR < 780) {
              ctx.strokeStyle = `rgba(34, 211, 238, ${Math.max(0, 1 - pulseWaveR / 780)})`;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(sourcePos.x, sourcePos.y, pulseWaveR, 0, Math.PI * 2);
              ctx.stroke();
              setPulseWaveR((prev) => (prev + 9 > 780 ? 0 : prev + 9));
            }

            // Draw Room Walls
            for (const w of walls) {
              ctx.strokeStyle = MAT_SPEC[w.material].color;
              ctx.lineWidth = w.material === 'foam' ? 7 : 5;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(w.x1, w.y1);
              ctx.lineTo(w.x2, w.y2);
              ctx.stroke();
            }

            if (pendingWallPt) {
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(pendingWallPt.x, pendingWallPt.y, 5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Draw Speaker Source & Listener Mic
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.arc(sourcePos.x, sourcePos.y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('LOA (SRC)', sourcePos.x, sourcePos.y - 17);

            ctx.fillStyle = '#10b981';
            ctx.beginPath();
            ctx.arc(micPos.x, micPos.y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
            ctx.fillStyle = '#a7f3d0';
            ctx.fillText('MIC (TAI)', micPos.x, micPos.y - 17);
          } else {
            // Standing wave visualization for string / open pipe / closed pipe
            const padX = 70;
            const span = ROOM_W - padX * 2;
            const cy = ROOM_H * 0.5;
            const amp = 65 * (0.45 + 0.55 * Math.max(0.35, pluckTime));
            if (pluckTime > 0.01) setPluckTime((t) => Math.max(0, t - 0.015));

            const effN = instType === 'closed_pipe' && harmonicN % 2 === 0 ? harmonicN + 1 : harmonicN;

            // Pipe body outline if pipe mode
            if (instType !== 'string') {
              ctx.strokeStyle = '#64748b';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(padX, cy - 82);
              ctx.lineTo(padX + span, cy - 82);
              ctx.moveTo(padX, cy + 82);
              ctx.lineTo(padX + span, cy + 82);
              if (instType === 'closed_pipe') {
                ctx.moveTo(padX, cy - 82);
                ctx.lineTo(padX, cy + 82);
              }
              ctx.stroke();
            } else {
              // Fixed string bridges
              ctx.fillStyle = '#cbd5e1';
              ctx.fillRect(padX - 6, cy - 28, 6, 56);
              ctx.fillRect(padX + span, cy - 28, 6, 56);
            }

            // Center equilibrium axis
            ctx.strokeStyle = 'rgba(148,163,184,0.3)';
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(padX, cy);
            ctx.lineTo(padX + span, cy);
            ctx.stroke();
            ctx.setLineDash([]);

            const evalModeShape = (u: number) => {
              if (instType === 'string') return Math.sin(effN * Math.PI * u);
              if (instType === 'open_pipe') return Math.cos(effN * Math.PI * u);
              return Math.sin((effN * Math.PI * u) / 2);
            };

            // Envelope curves
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 1.6;
            [1, -1].forEach((sgn) => {
              ctx.beginPath();
              for (let i = 0; i <= 140; i++) {
                const u = i / 140;
                const x = padX + u * span;
                const y = cy - sgn * amp * evalModeShape(u);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.stroke();
            });

            // Live oscillating wave
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            const temporal = Math.cos(phase * (1 + effN * 0.4));
            for (let i = 0; i <= 140; i++) {
              const u = i / 140;
              const x = padX + u * span;
              const y = cy - amp * evalModeShape(u) * temporal;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
              `f_${effN} = ${instFreqHz.toFixed(1)} Hz · L = ${lengthM.toFixed(2)} m`,
              ROOM_W / 2,
              46
            );
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [harmonicN, instFreqHz, instType, lengthM, maxBounces, micPos, mode, pendingWallPt, pluckTime, pulseWaveR, rayCount, sourcePos, walls]);

  const toRoomCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * ROOM_W,
      y: ((e.clientY - r.top) / r.height) * ROOM_H,
    };
  };

  const handleRoomMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'room') {
      playInstrumentTone();
      return;
    }
    const p = toRoomCoords(e);

    if (addWallMode) {
      if (!pendingWallPt) {
        setPendingWallPt(p);
      } else {
        setWalls((prev) => [
          ...prev,
          {
            id: `wall_${Date.now()}`,
            x1: pendingWallPt.x,
            y1: pendingWallPt.y,
            x2: p.x,
            y2: p.y,
            material: activeMaterial,
          },
        ]);
        setPendingWallPt(null);
      }
      return;
    }

    if (Math.hypot(p.x - sourcePos.x, p.y - sourcePos.y) < 22) {
      setDraggingTarget('source');
      return;
    }
    if (Math.hypot(p.x - micPos.x, p.y - micPos.y) < 22) {
      setDraggingTarget('mic');
      return;
    }

    // Click wall to repaint its acoustic material
    for (const w of walls) {
      const dx = w.x2 - w.x1;
      const dy = w.y2 - w.y1;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p.x - w.x1) * dx + (p.y - w.y1) * dy) / l2));
      const d = Math.hypot(p.x - (w.x1 + t * dx), p.y - (w.y1 + t * dy));
      if (d < 12) {
        setWalls((prev) =>
          prev.map((item) => (item.id === w.id ? { ...item, material: activeMaterial } : item))
        );
        break;
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Waves className="w-5 h-5 text-violet-500" />
              <span>
                {isEn
                  ? 'Architectural Acoustics & Musical Resonance Sandbox'
                  : 'Sandbox Âm Học Kiến Trúc & Cộng Hưởng Nhạc Cụ'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'room'
                ? isEn
                  ? 'Drag sound source & listener mic, build walls with Concrete/Wood/Glass/Foam, trace reflections, and clap to hear RT60 room reverb.'
                  : 'Kéo thả Loa và Micro, dựng hoặc đổi chất liệu tường (Bê tông/Gỗ/Kính/Mút tiêu âm), quan sát tia phản xạ và bấm Vỗ tay để nghe độ vang RT60 thật.'
                : isEn
                ? 'Pluck strings or excite open/closed organ pipes to visualize standing wave nodes/antinodes and listen to real-time harmonic pitch.'
                : 'Gảy dây đàn hoặc thổi ống sáo hở/kín để quan sát bụng sóng – nút sóng dừng và nghe trực tiếp cao độ hòa âm bậc n.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAudioEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                audioEnabled
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
              }`}
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{audioEnabled ? (isEn ? 'Audio On' : 'Âm thanh Bật') : isEn ? 'Muted' : 'Đang tắt tiếng'}</span>
            </button>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('room')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  mode === 'room' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isEn ? 'Room Acoustics' : 'Phòng Âm Học'}
              </button>
              <button
                type="button"
                onClick={() => setMode('instrument')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  mode === 'instrument' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>{isEn ? 'Standing Waves' : 'Sóng Dừng Nhạc Cụ'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-2.5">
          <canvas
            ref={canvasRef}
            width={ROOM_W}
            height={ROOM_H}
            onMouseDown={handleRoomMouseDown}
            onMouseMove={(e) => {
              if (!draggingTarget || mode !== 'room') return;
              const p = toRoomCoords(e);
              const clamped = {
                x: Math.max(45, Math.min(ROOM_W - 45, p.x)),
                y: Math.max(45, Math.min(ROOM_H - 45, p.y)),
              };
              if (draggingTarget === 'source') setSourcePos(clamped);
              else setMicPos(clamped);
            }}
            onMouseUp={() => setDraggingTarget(null)}
            onMouseLeave={() => setDraggingTarget(null)}
            className="w-full h-auto rounded-lg border border-slate-800 cursor-crosshair block"
          />

          {mode === 'room' ? (
            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Thời gian vang RT60</div>
                <div className="text-violet-400 font-bold">{roomMetrics.rt60.toFixed(2)} s</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Hệ số hấp thụ TB</div>
                <div className="text-amber-400 font-bold">{(roomMetrics.avgAbs * 100).toFixed(0)}%</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Khoảng cách Loa–Mic</div>
                <div className="text-emerald-400 font-bold">{roomMetrics.directDist.toFixed(1)} m</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Tần số phát</div>
                <div className="text-cyan-400 font-bold">{instFreqHz.toFixed(1)} Hz</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Bước sóng λ</div>
                <div className="text-amber-400 font-bold">{(343 / instFreqHz).toFixed(2)} m</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
                <div className="text-[10px] text-slate-400">Bậc họa âm</div>
                <div className="text-emerald-400 font-bold">
                  n = {instType === 'closed_pipe' && harmonicN % 2 === 0 ? harmonicN + 1 : harmonicN}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3.5 text-xs">
          {mode === 'room' ? (
            <>
              <button
                type="button"
                onClick={playClapWithReverb}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-bold cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{isEn ? 'Clap & Measure Room Reverb' : 'Vỗ Tay & Nghe Độ Vang RT60'}</span>
              </button>

              <div className="font-bold text-slate-900 dark:text-white">
                {isEn ? 'Wall Material Brush (Click wall to apply)' : 'Chất Liệu Tường (Chạm tường để sơn)'}
              </div>
              <div className="space-y-1.5">
                {(Object.keys(MAT_SPEC) as WallMaterial[]).map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => setActiveMaterial(mat)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer ${
                      activeMaterial === mat
                        ? 'bg-slate-900 dark:bg-sky-600 border-sky-400 text-white font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm inline-block"
                        style={{ backgroundColor: MAT_SPEC[mat].color }}
                      />
                      {isEn ? MAT_SPEC[mat].en : MAT_SPEC[mat].vi}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAddWallMode((v) => !v);
                    setPendingWallPt(null);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border font-bold cursor-pointer ${
                    addWallMode
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{addWallMode ? (isEn ? 'Click 2 pts' : 'Đang vẽ (2 điểm)') : isEn ? 'Add Wall' : 'Dựng thêm vách'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWalls(INITIAL_WALLS)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <label className="block space-y-1 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Acoustic Rays' : 'Số tia âm mô phỏng'}</span>
                  <span className="font-bold text-sky-500">{rayCount}</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={96}
                  step={8}
                  value={rayCount}
                  onChange={(e) => setRayCount(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Max Reflections' : 'Số lần dội tường'}</span>
                  <span className="font-bold text-amber-500">{maxBounces}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={maxBounces}
                  onChange={(e) => setMaxBounces(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={playInstrumentTone}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-bold cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{isEn ? 'Pluck / Excite Tone' : 'Gảy Đàn / Thổi Sáo Nghe Âm'}</span>
              </button>

              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: 'string', vi: 'Dây đàn hai đầu cố định (Guitar/Violin)', en: 'Fixed String (Guitar)' },
                    { id: 'open_pipe', vi: 'Ống sáo hở 2 đầu (Flute)', en: 'Open Organ Pipe' },
                    { id: 'closed_pipe', vi: 'Ống sáo kín 1 đầu (Clarinet - Họa âm lẻ)', en: 'Closed Pipe (Odd Harmonics)' },
                  ] as const
                ).map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setInstType(it.id)}
                    className={`py-2 px-3 rounded-lg border text-left font-semibold cursor-pointer ${
                      instType === it.id
                        ? 'bg-cyan-600 border-cyan-400 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isEn ? it.en : it.vi}
                  </button>
                ))}
              </div>

              <label className="block space-y-1 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Length L' : 'Chiều dài L'}</span>
                  <span className="font-bold text-cyan-500">{lengthM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.4}
                  step={0.05}
                  value={lengthM}
                  onChange={(e) => setLengthM(Number(e.target.value))}
                  className="w-full accent-cyan-500"
                />
              </label>

              {instType === 'string' && (
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>{isEn ? 'String Tension T' : 'Lực căng dây T'}</span>
                    <span className="font-bold text-amber-500">{tensionN} N</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={300}
                    step={10}
                    value={tensionN}
                    onChange={(e) => setTensionN(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{isEn ? 'Harmonic Mode n' : 'Bậc họa âm n'}</span>
                  <span className="font-bold text-emerald-500">n = {harmonicN}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={1}
                  value={harmonicN}
                  onChange={(e) => setHarmonicN(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </label>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
