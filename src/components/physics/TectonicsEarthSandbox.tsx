import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Flame,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

type TectonicRegime = 'convergent' | 'divergent' | 'transform' | 'hotspot';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'ash' | 'lava' | 'bubble';
  r: number;
}

export const TectonicsEarthSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [regime, setRegime] = useState<TectonicRegime>('convergent');
  const [plateSpeedCmYr, setPlateSpeedCmYr] = useState<number>(6.0);
  const [silicaPct, setSilicaPct] = useState<number>(62); // 45% Basalt (fluid) -> 74% Rhyolite (explosive)
  const [mantleHeat, setMantleHeat] = useState<number>(70); // %
  const [seaLevelOffset, setSeaLevelOffset] = useState<number>(0); // -20 .. +20
  const [isRunning, setIsRunning] = useState<boolean>(true);

  const [stats, setStats] = useState({
    myr: 0,
    stressMPa: 12,
    lastMag: 0,
    quakeCount: 0,
    eruptionState: 'Calm',
  });

  const sceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const seismoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const simRef = useRef({
    myr: 0,
    stress: 12,
    offset: 0,
    quakeTimer: 0,
    quakeStrength: 0,
    eruptionTimer: 0,
    lastMag: 0,
    quakeCount: 0,
    seismoP: new Array(220).fill(0),
    seismoS: new Array(220).fill(0),
    particles: [] as Particle[],
    phase: 0,
  });

  const resetSim = useCallback(() => {
    simRef.current = {
      myr: 0,
      stress: 12,
      offset: 0,
      quakeTimer: 0,
      quakeStrength: 0,
      eruptionTimer: 0,
      lastMag: 0,
      quakeCount: 0,
      seismoP: new Array(220).fill(0),
      seismoS: new Array(220).fill(0),
      particles: [],
      phase: 0,
    };
    setStats({ myr: 0, stressMPa: 12, lastMag: 0, quakeCount: 0, eruptionState: 'Calm' });
  }, []);

  const triggerQuake = useCallback((manualMag?: number) => {
    const s = simRef.current;
    const mag = manualMag ?? Math.min(9.1, Math.max(4.5, 4.2 + s.stress * 0.048));
    s.quakeStrength = (mag - 3.5) * 1.6;
    s.quakeTimer = 1.0;
    s.lastMag = mag;
    s.quakeCount += 1;
    s.stress = 8;
  }, []);

  const triggerEruption = useCallback(() => {
    const s = simRef.current;
    s.eruptionTimer = 1.0;
    const explosive = silicaPct >= 60;
    const vxBase = explosive ? 3.2 : 1.8;
    const count = explosive ? 55 : 28;
    const ventX = regime === 'convergent' ? 492 : regime === 'divergent' ? 390 : 390;
    const ventY = regime === 'convergent' ? 148 : regime === 'divergent' ? 236 : 136;

    for (let i = 0; i < count; i++) {
      const isAsh = explosive && i % 2 === 0;
      s.particles.push({
        x: ventX + (Math.random() - 0.5) * 12,
        y: ventY,
        vx: (Math.random() - 0.5) * vxBase,
        vy: -(explosive ? 2.4 + Math.random() * 3.8 : 0.9 + Math.random() * 1.9),
        life: 0,
        maxLife: 1.2 + Math.random() * 1.4,
        kind: isAsh ? 'ash' : 'lava',
        r: isAsh ? 4 + Math.random() * 7 : 2.5 + Math.random() * 3,
      });
    }
  }, [regime, silicaPct]);

  useEffect(() => {
    let rafId = 0;
    let frame = 0;

    const tick = () => {
      const s = simRef.current;
      const dt = 0.016;
      frame++;

      if (isRunning) {
        s.phase += dt;
        s.myr += plateSpeedCmYr * 0.012;
        s.offset = Math.min(95, s.offset + plateSpeedCmYr * 0.035);

        // Stress accumulates faster in convergent / transform faults
        const frictionFactor = regime === 'transform' ? 0.34 : regime === 'convergent' ? 0.24 : 0.1;
        s.stress = Math.min(100, s.stress + plateSpeedCmYr * frictionFactor * 0.08);
        if (s.stress >= 92) {
          triggerQuake();
        }

        // Auto-volcano bubbles / mild plume when mantle heat high
        if ((regime === 'convergent' || regime === 'hotspot' || regime === 'divergent') && mantleHeat > 72 && frame % 16 === 0) {
          const ventX = regime === 'convergent' ? 492 : 390;
          const ventY = regime === 'convergent' ? 148 : regime === 'divergent' ? 236 : 136;
          s.particles.push({
            x: ventX + (Math.random() - 0.5) * 8,
            y: ventY,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -(1.1 + Math.random() * 1.4),
            life: 0,
            maxLife: 1.1,
            kind: silicaPct > 62 ? 'ash' : 'lava',
            r: 3.5 + Math.random() * 3,
          });
        }
      }

      // Decay quake & eruption timers
      if (s.quakeTimer > 0) s.quakeTimer = Math.max(0, s.quakeTimer - dt * 0.42);
      if (s.eruptionTimer > 0) s.eruptionTimer = Math.max(0, s.eruptionTimer - dt * 0.35);

      // Update seismograph signals (P-wave fast, S-wave delayed high amplitude)
      const noise = (Math.random() - 0.5) * 0.08;
      const pBurst =
        s.quakeTimer > 0.55
          ? Math.sin(s.phase * 48) * s.quakeStrength * (s.quakeTimer - 0.5) * 0.85
          : 0;
      const sBurst =
        s.quakeTimer > 0.05 && s.quakeTimer < 0.72
          ? Math.sin(s.phase * 22) * s.quakeStrength * Math.sin(((s.quakeTimer) / 0.72) * Math.PI) * 1.65
          : 0;
      s.seismoP.push(noise + pBurst);
      if (s.seismoP.length > 220) s.seismoP.shift();
      s.seismoS.push(noise * 1.2 + sBurst);
      if (s.seismoS.length > 220) s.seismoS.shift();

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        if (p.kind === 'lava') p.vy += 0.09; // gravity on bombs
        else p.vy *= 0.985; // buoyant ash plume drifts up
        p.x += p.vx;
        p.y += p.vy;
        if (p.life >= p.maxLife) s.particles.splice(i, 1);
      }

      // Render Geological Cross-Section
      const canvas = sceneCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.save();
          // Shake camera slightly during earthquake
          if (s.quakeTimer > 0.1) {
            const amp = s.quakeTimer * 4.5;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
          }

          // Sky / atmosphere gradient
          const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
          sky.addColorStop(0, '#091426');
          sky.addColorStop(1, '#1e293b');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);

          // Asthenosphere & Mantle Convection Layer
          const mantleGrad = ctx.createLinearGradient(0, 260, 0, h);
          const heatGlow = Math.floor(110 + (mantleHeat / 100) * 130);
          mantleGrad.addColorStop(0, `rgb(${heatGlow}, 45, 22)`);
          mantleGrad.addColorStop(1, '#450a0a');
          ctx.fillStyle = mantleGrad;
          ctx.fillRect(0, 265, w, h - 265);

          // Convection cell arrows in mantle
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.lineWidth = 2;
          const loopOffset = (s.phase * 18) % 30;
          [200, 560].forEach((cx, idx) => {
            ctx.beginPath();
            ctx.ellipse(cx, 332, 95, 36, 0, 0, Math.PI * 2);
            ctx.setLineDash([8, 8]);
            ctx.lineDashOffset = idx === 0 ? -loopOffset : loopOffset;
            ctx.stroke();
          });
          ctx.setLineDash([]);

          // Sea level water layer
          const waterY = 205 - seaLevelOffset;
          if (regime !== 'transform') {
            ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
            if (regime === 'convergent') {
              ctx.fillRect(0, waterY, 395, 268 - waterY);
            } else if (regime === 'divergent') {
              ctx.fillRect(0, waterY, w, 268 - waterY);
            } else {
              ctx.fillRect(0, waterY + 25, 190, 268 - waterY);
            }
          }

          if (regime === 'convergent') {
            // Oceanic plate subducting under Continental plate
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.moveTo(0, 235);
            ctx.lineTo(350, 235);
            ctx.lineTo(540, 365);
            ctx.lineTo(505, 385);
            ctx.lineTo(325, 262);
            ctx.lineTo(0, 262);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Continental crust + Folded Mountain Belt + Stratovolcano
            const uplift = Math.min(28, s.offset * 0.28);
            ctx.fillStyle = '#78716c';
            ctx.beginPath();
            ctx.moveTo(350, 245); // Trench
            ctx.lineTo(410, 200 - uplift * 0.4);
            ctx.lineTo(465, 185 - uplift * 0.5);
            ctx.lineTo(492, 148); // Volcano crater rim
            ctx.lineTo(525, 192 - uplift * 0.4);
            ctx.lineTo(610, 178 - uplift * 0.6); // Fold peaks
            ctx.lineTo(680, 196);
            ctx.lineTo(w, 196);
            ctx.lineTo(w, 275);
            ctx.lineTo(380, 275);
            ctx.closePath();
            ctx.fill();

            // Rising Magma Chamber + Conduit from subducting dehydration slab
            ctx.fillStyle = `rgba(249, 115, 22, ${0.55 + (mantleHeat / 100) * 0.4})`;
            ctx.beginPath();
            ctx.ellipse(492, 268, 34, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(486, 152, 12, 115);

            // Motion arrows
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(`Mảng Đại Dương (${plateSpeedCmYr.toFixed(1)} cm/yr) →`, 35, 224);
            ctx.fillStyle = '#fcd34d';
            ctx.fillText('← Mảng Lục Địa', 605, 165);
          } else if (regime === 'divergent') {
            const gap = 22 + s.offset * 0.45;
            const cx = w / 2;
            // Left separating plate
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.moveTo(0, 232);
            ctx.lineTo(cx - gap, 226);
            ctx.lineTo(cx - gap * 0.4, 248);
            ctx.lineTo(cx - gap, 272);
            ctx.lineTo(0, 272);
            ctx.closePath();
            ctx.fill();
            // Right separating plate
            ctx.beginPath();
            ctx.moveTo(w, 232);
            ctx.lineTo(cx + gap, 226);
            ctx.lineTo(cx + gap * 0.4, 248);
            ctx.lineTo(cx + gap, 272);
            ctx.lineTo(w, 272);
            ctx.closePath();
            ctx.fill();

            // Rising Magma Pillow Basalt Ridge
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(cx - gap * 0.7, 272);
            ctx.lineTo(cx, 224);
            ctx.lineTo(cx + gap * 0.7, 272);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('← Tách giãn đáy biển', 120, 212);
            ctx.fillText('Tách giãn đáy biển →', cx + 110, 212);
          } else if (regime === 'transform') {
            // 3D-ish oblique block diagram of strike-slip fault
            const slip = (s.stress / 100) * 16;
            ctx.fillStyle = '#57534e';
            ctx.fillRect(60, 145 - slip * 0.3, 325, 130);
            ctx.fillStyle = '#78716c';
            ctx.fillRect(395, 155 + slip * 0.3, 325, 130);
            // Offset river line across fault
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(60, 195);
            ctx.lineTo(385, 195 - slip * 0.6);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(395, 225 + slip * 0.6);
            ctx.lineTo(720, 225);
            ctx.stroke();

            // Fault glow based on shear stress
            ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + (s.stress / 100) * 0.65})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(390, 130);
            ctx.lineTo(390, 295);
            ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 12px monospace';
            ctx.fillText('Đứt gãy Trượt Ngang (Strike-Slip)', 270, 118);
          } else {
            // Hotspot Volcano
            ctx.fillStyle = '#57534e';
            ctx.fillRect(0, 210, w, 65);
            // Volcano cone shape depends on silica % (low = wide shield, high = steep stratovolcano)
            const slope = silicaPct > 58 ? 85 : 155;
            ctx.fillStyle = '#44403c';
            ctx.beginPath();
            ctx.moveTo(390 - slope, 210);
            ctx.lineTo(378, 136);
            ctx.lineTo(402, 136);
            ctx.lineTo(390 + slope, 210);
            ctx.closePath();
            ctx.fill();

            // Mantle plume + chamber
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.ellipse(390, 252, 42, 22, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(384, 140, 12, 112);
          }

          // Particles (Ash plume & Lava bombs)
          for (const p of s.particles) {
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            ctx.fillStyle =
              p.kind === 'ash'
                ? `rgba(148, 163, 184, ${alpha * 0.72})`
                : `rgba(251, 146, 60, ${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Focus / Hypocenter flash during quake
          if (s.quakeTimer > 0.15) {
            const fx = regime === 'convergent' ? 420 : 390;
            const fy = 248;
            ctx.strokeStyle = `rgba(244, 63, 94, ${s.quakeTimer})`;
            ctx.lineWidth = 2.5;
            for (let ring = 1; ring <= 3; ring++) {
              ctx.beginPath();
              ctx.arc(fx, fy, (1 - s.quakeTimer) * 90 + ring * 24, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          ctx.restore();
        }
      }

      // Render Seismograph
      const seismo = seismoCanvasRef.current;
      if (seismo) {
        const sctx = seismo.getContext('2d');
        if (sctx) {
          const sw = seismo.width;
          const sh = seismo.height;
          sctx.fillStyle = '#040914';
          sctx.fillRect(0, 0, sw, sh);

          sctx.strokeStyle = 'rgba(148,163,184,0.16)';
          sctx.lineWidth = 1;
          sctx.beginPath();
          sctx.moveTo(0, sh * 0.32);
          sctx.lineTo(sw, sh * 0.32);
          sctx.moveTo(0, sh * 0.7);
          sctx.lineTo(sw, sh * 0.7);
          sctx.stroke();

          const drawWave = (buf: number[], baseY: number, color: string) => {
            sctx.strokeStyle = color;
            sctx.lineWidth = 1.8;
            sctx.beginPath();
            for (let i = 0; i < buf.length; i++) {
              const x = (i / (buf.length - 1)) * sw;
              const y = baseY - Math.max(-34, Math.min(34, buf[i] * 8));
              if (i === 0) sctx.moveTo(x, y);
              else sctx.lineTo(x, y);
            }
            sctx.stroke();
          };
          drawWave(s.seismoP, sh * 0.32, '#38bdf8');
          drawWave(s.seismoS, sh * 0.7, '#f43f5e');

          sctx.fillStyle = '#38bdf8';
          sctx.font = 'bold 10px monospace';
          sctx.fillText('P-Wave (Sóng dọc nhanh)', 8, 16);
          sctx.fillStyle = '#fb7185';
          sctx.fillText('S-Wave (Sóng ngang hủy diệt)', 8, sh * 0.54);
        }
      }

      if (frame % 8 === 0) {
        setStats({
          myr: s.myr,
          stressMPa: s.stress,
          lastMag: s.lastMag,
          quakeCount: s.quakeCount,
          eruptionState:
            s.eruptionTimer > 0.05
              ? silicaPct >= 60
                ? 'Explosive Plinian'
                : 'Effusive Basalt'
              : 'Dormant',
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, mantleHeat, plateSpeedCmYr, regime, seaLevelOffset, silicaPct, triggerQuake]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Mountain className="w-5 h-5 text-orange-500" />
              <span>
                {isEn
                  ? 'Plate Tectonics, Volcanoes & Seismograph Earth Sandbox'
                  : 'Xưởng Địa Chất, Kiến Tạo Mảng, Núi Lửa & Địa Chấn Kế'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Adjust tectonic drift speed, silica magma viscosity, and mantle heat to build fold mountains, release earthquakes, and inspect P/S seismic waves.'
                : 'Điều chỉnh tốc độ trôi mảng kiến tạo, độ nhớt mắc-ma SiO₂ và nhiệt đối lưu manti để quan sát tạo núi, động đất và sóng địa chấn P/S.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? (isEn ? 'Pause' : 'Tạm dừng') : isEn ? 'Advance Time' : 'Chạy thời gian'}</span>
            </button>
            <button
              type="button"
              onClick={() => triggerQuake(7.6)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              <Waves className="w-3.5 h-3.5" />
              <span>{isEn ? 'Trigger Quake' : 'Kích hoạt Động đất'}</span>
            </button>
            <button
              type="button"
              onClick={triggerEruption}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{isEn ? 'Erupt Volcano' : 'Phun trào Núi lửa'}</span>
            </button>
            <button
              type="button"
              onClick={resetSim}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Reset' : 'Đặt lại'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          {(
            [
              { id: 'convergent', vi: 'Hội tụ & Hút chìm', en: 'Convergent Subduction' },
              { id: 'divergent', vi: 'Tách giãn Đáy biển', en: 'Divergent Ridge' },
              { id: 'transform', vi: 'Đứt gãy Trượt ngang', en: 'Transform Fault' },
              { id: 'hotspot', vi: 'Điểm nóng & Độ nhớt Mắc-ma', en: 'Volcanic Hotspot' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRegime(r.id);
                resetSim();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                regime === r.id
                  ? 'bg-orange-600 border-orange-400 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isEn ? r.en : r.vi}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-3">
          <canvas
            ref={sceneCanvasRef}
            width={780}
            height={380}
            className="w-full h-auto rounded-lg border border-slate-800 block"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
              <div className="text-[10px] text-slate-400">{isEn ? 'Geologic Time' : 'Thời gian kiến tạo'}</div>
              <div className="text-sky-400 font-bold">{stats.myr.toFixed(2)} Myr</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
              <div className="text-[10px] text-slate-400">{isEn ? 'Fault Stress' : 'Ứng suất đứt gãy'}</div>
              <div className="text-amber-400 font-bold">{stats.stressMPa.toFixed(0)} MPa</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
              <div className="text-[10px] text-slate-400">{isEn ? 'Last Magnitude' : 'Độ lớn Richter gần nhất'}</div>
              <div className="text-rose-400 font-bold">
                {stats.lastMag > 0 ? `${stats.lastMag.toFixed(1)} Mw` : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
              <div className="text-[10px] text-slate-400">{isEn ? 'Volcanic Style' : 'Kiểu phun trào'}</div>
              <div className="text-orange-400 font-bold truncate">
                {silicaPct >= 60 ? (isEn ? 'Explosive (High SiO₂)' : 'Nổ dữ dội (SiO₂ cao)') : isEn ? 'Effusive Lava' : 'Tràn dung nham êm'}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-rose-500" />
              <span>{isEn ? 'Real-Time Seismograph' : 'Máy Ghi Địa Chấn Thời Gian Thực'}</span>
            </div>
            <canvas
              ref={seismoCanvasRef}
              width={360}
              height={170}
              className="w-full h-auto rounded-lg border border-slate-800 block"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3.5 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isEn ? 'Plate Velocity' : 'Vận tốc trôi mảng'}</span>
                <span className="font-bold text-sky-500">{plateSpeedCmYr.toFixed(1)} cm/yr</span>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                step={0.5}
                value={plateSpeedCmYr}
                onChange={(e) => setPlateSpeedCmYr(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isEn ? 'Magma Silica (SiO₂%)' : 'Hàm lượng SiO₂ (Độ nhớt)'}</span>
                <span className="font-bold text-orange-500">{silicaPct}%</span>
              </div>
              <input
                type="range"
                min={45}
                max={75}
                step={1}
                value={silicaPct}
                onChange={(e) => setSilicaPct(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isEn ? 'Mantle Heat Flux' : 'Nhiệt đối lưu Manti'}</span>
                <span className="font-bold text-rose-500">{mantleHeat}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={2}
                value={mantleHeat}
                onChange={(e) => setMantleHeat(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isEn ? 'Sea Level Δh' : 'Mực nước biển Δh'}</span>
                <span className="font-bold text-cyan-500">{seaLevelOffset >= 0 ? `+${seaLevelOffset}` : seaLevelOffset} m</span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={1}
                value={seaLevelOffset}
                onChange={(e) => setSeaLevelOffset(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
