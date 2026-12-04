import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bug,
  Pause,
  Pill,
  Play,
  RotateCcw,
  ShieldCheck,
  Syringe,
  Thermometer,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface Agent {
  id: number;
  kind: 'bacteria' | 'resistant_bacteria' | 'virus' | 'macrophage' | 'tcell' | 'bcell' | 'antibody' | 'host_cell';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  infected?: boolean;
  infectProgress?: number;
  cooldown?: number;
}

const ARENA_W = 760;
const ARENA_H = 380;

export const ImmunePathogenSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [mutationRate, setMutationRate] = useState<number>(12); // % chance bacteria mutates resistant
  const [feverOn, setFeverOn] = useState<boolean>(false);
  const [vaccinated, setVaccinated] = useState<boolean>(false);

  const [metrics, setMetrics] = useState({
    bacteria: 0,
    resistant: 0,
    viruses: 0,
    immuneCells: 0,
    antibodies: 0,
    tissueHealth: 100,
    memoryReady: false,
  });

  const arenaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const worldRef = useRef<{
    nextId: number;
    agents: Agent[];
    antibioticTimer: number;
    vaccinated: boolean;
    histPathogen: number[];
    histAntibody: number[];
    histResistant: number[];
  }>({
    nextId: 1,
    agents: [],
    antibioticTimer: 0,
    vaccinated: false,
    histPathogen: new Array(120).fill(0),
    histAntibody: new Array(120).fill(0),
    histResistant: new Array(120).fill(0),
  });

  const initWorld = useCallback(() => {
    const agents: Agent[] = [];
    let id = 1;
    // Healthy tissue host cells grid
    for (let gx = 0; gx < 6; gx++) {
      for (let gy = 0; gy < 3; gy++) {
        agents.push({
          id: id++,
          kind: 'host_cell',
          x: 95 + gx * 115 + (gy % 2 === 0 ? 15 : -15),
          y: 78 + gy * 110,
          vx: 0,
          vy: 0,
          hp: 100,
          infected: false,
          infectProgress: 0,
        });
      }
    }
    // Baseline patrolling Macrophages, T-Cells, B-Cells
    for (let i = 0; i < 6; i++) {
      agents.push({
        id: id++,
        kind: 'macrophage',
        x: 80 + Math.random() * (ARENA_W - 160),
        y: 60 + Math.random() * (ARENA_H - 120),
        vx: (Math.random() - 0.5) * 1.8,
        vy: (Math.random() - 0.5) * 1.8,
        hp: 100,
        cooldown: 0,
      });
    }
    for (let i = 0; i < 4; i++) {
      agents.push({
        id: id++,
        kind: 'tcell',
        x: 80 + Math.random() * (ARENA_W - 160),
        y: 60 + Math.random() * (ARENA_H - 120),
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 2.2,
        hp: 100,
      });
    }
    for (let i = 0; i < 4; i++) {
      agents.push({
        id: id++,
        kind: 'bcell',
        x: 80 + Math.random() * (ARENA_W - 160),
        y: 60 + Math.random() * (ARENA_H - 120),
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        hp: 100,
        cooldown: 0,
      });
    }
    // Initial small bacteria wave
    for (let i = 0; i < 12; i++) {
      agents.push({
        id: id++,
        kind: 'bacteria',
        x: 40 + Math.random() * (ARENA_W - 80),
        y: 40 + Math.random() * (ARENA_H - 80),
        vx: (Math.random() - 0.5) * 2.1,
        vy: (Math.random() - 0.5) * 2.1,
        hp: 40,
      });
    }

    worldRef.current = {
      nextId: id,
      agents,
      antibioticTimer: 0,
      vaccinated: false,
      histPathogen: new Array(120).fill(12),
      histAntibody: new Array(120).fill(0),
      histResistant: new Array(120).fill(0),
    };
    setVaccinated(false);
  }, []);

  useEffect(() => {
    initWorld();
  }, [initWorld]);

  const spawnPathogens = (kind: 'bacteria' | 'virus', count: number) => {
    const w = worldRef.current;
    for (let i = 0; i < count; i++) {
      w.agents.push({
        id: w.nextId++,
        kind,
        x: 35 + Math.random() * (ARENA_W - 70),
        y: 35 + Math.random() * (ARENA_H - 70),
        vx: (Math.random() - 0.5) * (kind === 'virus' ? 3.1 : 2.1),
        vy: (Math.random() - 0.5) * (kind === 'virus' ? 3.1 : 2.1),
        hp: kind === 'virus' ? 25 : 42,
      });
    }
  };

  const injectVaccine = () => {
    const w = worldRef.current;
    w.vaccinated = true;
    setVaccinated(true);
    // Boost Memory B-Cells & pre-formed Antibodies
    for (let i = 0; i < 4; i++) {
      w.agents.push({
        id: w.nextId++,
        kind: 'bcell',
        x: 60 + Math.random() * (ARENA_W - 120),
        y: 60 + Math.random() * (ARENA_H - 120),
        vx: (Math.random() - 0.5) * 1.8,
        vy: (Math.random() - 0.5) * 1.8,
        hp: 100,
        cooldown: 0,
      });
    }
    for (let i = 0; i < 20; i++) {
      w.agents.push({
        id: w.nextId++,
        kind: 'antibody',
        x: 50 + Math.random() * (ARENA_W - 100),
        y: 50 + Math.random() * (ARENA_H - 100),
        vx: (Math.random() - 0.5) * 3.4,
        vy: (Math.random() - 0.5) * 3.4,
        hp: 160,
      });
    }
  };

  const giveAntibiotic = () => {
    worldRef.current.antibioticTimer = 240; // ~4 seconds active course
  };

  useEffect(() => {
    let rafId = 0;
    let frame = 0;

    const tick = () => {
      const w = worldRef.current;
      frame++;

      if (isRunning) {
        if (w.antibioticTimer > 0) w.antibioticTimer--;

        const immuneSpeedMult = (feverOn ? 1.38 : 1.0) * (w.vaccinated ? 1.22 : 1.0);
        const bacteriaCount = w.agents.filter(
          (a) => a.kind === 'bacteria' || a.kind === 'resistant_bacteria'
        ).length;
        const virusCount = w.agents.filter((a) => a.kind === 'virus').length;
        const pathogenTotal = bacteriaCount + virusCount;

        const spawns: Agent[] = [];

        for (const a of w.agents) {
          if (a.hp <= 0) continue;

          if (a.kind === 'host_cell') {
            if (a.infected) {
              a.infectProgress = (a.infectProgress || 0) + 0.55;
              if (a.infectProgress >= 100) {
                // Burst releasing virions
                a.hp = 0;
                for (let k = 0; k < 5; k++) {
                  spawns.push({
                    id: w.nextId++,
                    kind: 'virus',
                    x: a.x + (Math.random() - 0.5) * 18,
                    y: a.y + (Math.random() - 0.5) * 18,
                    vx: (Math.random() - 0.5) * 3.4,
                    vy: (Math.random() - 0.5) * 3.4,
                    hp: 26,
                  });
                }
              }
            }
            continue;
          }

          const mult =
            a.kind === 'macrophage' || a.kind === 'tcell' || a.kind === 'bcell'
              ? immuneSpeedMult
              : 1.0;

          // Target-seeking AI for immune cells
          if (a.kind === 'macrophage') {
            let nearest: Agent | null = null;
            let bestD = 160;
            for (const t of w.agents) {
              if (
                t.hp > 0 &&
                (t.kind === 'bacteria' || t.kind === 'resistant_bacteria' || t.kind === 'virus')
              ) {
                const d = Math.hypot(t.x - a.x, t.y - a.y);
                if (d < bestD) {
                  bestD = d;
                  nearest = t;
                }
              }
            }
            if (nearest) {
              const ang = Math.atan2(nearest.y - a.y, nearest.x - a.x);
              a.vx = Math.cos(ang) * 2.1;
              a.vy = Math.sin(ang) * 2.1;
              if (bestD < 18) {
                nearest.hp = 0; // Phagocytosis!
              }
            }
          } else if (a.kind === 'tcell') {
            let nearestInf: Agent | null = null;
            let bestD = 220;
            for (const t of w.agents) {
              if (t.hp > 0 && t.kind === 'host_cell' && t.infected) {
                const d = Math.hypot(t.x - a.x, t.y - a.y);
                if (d < bestD) {
                  bestD = d;
                  nearestInf = t;
                }
              }
            }
            if (nearestInf) {
              const ang = Math.atan2(nearestInf.y - a.y, nearestInf.x - a.x);
              a.vx = Math.cos(ang) * 2.4;
              a.vy = Math.sin(ang) * 2.4;
              if (bestD < 26) {
                nearestInf.infected = false;
                nearestInf.infectProgress = 0;
                nearestInf.hp = Math.max(30, nearestInf.hp - 25);
              }
            }
          } else if (a.kind === 'bcell') {
            a.cooldown = Math.max(0, (a.cooldown || 0) - 1);
            if (pathogenTotal > 0 && a.cooldown <= 0 && w.agents.length < 320) {
              a.cooldown = w.vaccinated ? 28 : 62;
              for (let k = 0; k < (w.vaccinated ? 2 : 1); k++) {
                spawns.push({
                  id: w.nextId++,
                  kind: 'antibody',
                  x: a.x,
                  y: a.y,
                  vx: (Math.random() - 0.5) * 3.8,
                  vy: (Math.random() - 0.5) * 3.8,
                  hp: 150,
                });
              }
            }
          } else if (a.kind === 'antibody') {
            a.hp -= 0.4;
            for (const t of w.agents) {
              if (
                t.hp > 0 &&
                (t.kind === 'bacteria' || t.kind === 'resistant_bacteria' || t.kind === 'virus')
              ) {
                const d = Math.hypot(t.x - a.x, t.y - a.y);
                if (d < 15) {
                  t.hp -= 35;
                  a.hp = 0;
                  break;
                }
              }
            }
          } else if (a.kind === 'virus') {
            // Seek healthy host cell
            for (const hc of w.agents) {
              if (hc.hp > 0 && hc.kind === 'host_cell' && !hc.infected) {
                const d = Math.hypot(hc.x - a.x, hc.y - a.y);
                if (d < 24) {
                  hc.infected = true;
                  hc.infectProgress = 5;
                  a.hp = 0;
                  break;
                }
              }
            }
          } else if (a.kind === 'bacteria' || a.kind === 'resistant_bacteria') {
            // Antibiotic kills sensitive bacteria, leaves resistant ones to thrive!
            if (w.antibioticTimer > 0 && a.kind === 'bacteria') {
              a.hp -= 2.6;
            }
            // Binary fission if cap not reached
            if (a.hp > 0 && Math.random() < 0.005 && bacteriaCount < 110) {
              const mutates = a.kind === 'bacteria' && Math.random() * 100 < mutationRate * 0.12;
              spawns.push({
                id: w.nextId++,
                kind: a.kind === 'resistant_bacteria' || mutates ? 'resistant_bacteria' : 'bacteria',
                x: a.x + (Math.random() - 0.5) * 14,
                y: a.y + (Math.random() - 0.5) * 14,
                vx: (Math.random() - 0.5) * 2.2,
                vy: (Math.random() - 0.5) * 2.2,
                hp: 40,
              });
            }
          }

          a.x += a.vx * mult;
          a.y += a.vy * mult;
          if (a.x < 16 || a.x > ARENA_W - 16) a.vx *= -1;
          if (a.y < 16 || a.y > ARENA_H - 16) a.vy *= -1;
          a.x = Math.max(16, Math.min(ARENA_W - 16, a.x));
          a.y = Math.max(16, Math.min(ARENA_H - 16, a.y));
        }

        // Remove dead agents & append spawns
        w.agents = w.agents.filter((a) => a.hp > 0).concat(spawns);

        // Respawn host cell slowly if healthy immunity clears pathogens
        const hostCount = w.agents.filter((a) => a.kind === 'host_cell').length;
        if (hostCount < 18 && pathogenTotal < 8 && frame % 70 === 0) {
          w.agents.push({
            id: w.nextId++,
            kind: 'host_cell',
            x: 80 + Math.random() * (ARENA_W - 160),
            y: 70 + Math.random() * (ARENA_H - 140),
            vx: 0,
            vy: 0,
            hp: 100,
            infected: false,
          });
        }
      }

      // Draw Arena
      const canvas = arenaCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = w.antibioticTimer > 0 ? '#061a24' : '#0f0810';
          ctx.fillRect(0, 0, ARENA_W, ARENA_H);

          // Subtle blood vessel / plasma glow
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.14)';
          ctx.lineWidth = 2;
          ctx.strokeRect(8, 8, ARENA_W - 16, ARENA_H - 16);

          for (const a of w.agents) {
            if (a.kind === 'host_cell') {
              ctx.fillStyle = a.infected ? 'rgba(245, 158, 11, 0.25)' : 'rgba(226, 232, 240, 0.12)';
              ctx.strokeStyle = a.infected ? '#f59e0b' : 'rgba(148, 163, 184, 0.35)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(a.x, a.y, 22, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              // Nucleus
              ctx.fillStyle = a.infected ? '#fb923c' : 'rgba(148, 163, 184, 0.32)';
              ctx.beginPath();
              ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
              ctx.fill();
            } else if (a.kind === 'bacteria' || a.kind === 'resistant_bacteria') {
              ctx.fillStyle = a.kind === 'resistant_bacteria' ? '#c026d3' : '#22c55e';
              ctx.beginPath();
              ctx.ellipse(a.x, a.y, 8, 4.5, Math.atan2(a.vy, a.vx), 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1;
              ctx.stroke();
            } else if (a.kind === 'virus') {
              ctx.fillStyle = '#f43f5e';
              ctx.beginPath();
              ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
              ctx.fill();
            } else if (a.kind === 'macrophage') {
              ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.arc(a.x, a.y, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (a.kind === 'tcell') {
              ctx.fillStyle = 'rgba(45, 212, 191, 0.45)';
              ctx.strokeStyle = '#2dd4bf';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(a.x, a.y, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (a.kind === 'bcell') {
              ctx.fillStyle = 'rgba(167, 139, 250, 0.45)';
              ctx.strokeStyle = '#a78bfa';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(a.x, a.y, 11, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (a.kind === 'antibody') {
              // Tiny Y-shaped antibody
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y + 4);
              ctx.lineTo(a.x, a.y);
              ctx.lineTo(a.x - 3.5, a.y - 4);
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(a.x + 3.5, a.y - 4);
              ctx.stroke();
            }
          }

          if (w.antibioticTimer > 0) {
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 11px monospace';
            ctx.fillText('KHÁNG SINH ĐANG HOẠT ĐỘNG (Tiêu diệt vi khuẩn thường)', 18, 26);
          }
        }
      }

      if (frame % 10 === 0) {
        const bac = w.agents.filter((a) => a.kind === 'bacteria').length;
        const res = w.agents.filter((a) => a.kind === 'resistant_bacteria').length;
        const vir = w.agents.filter((a) => a.kind === 'virus').length;
        const ab = w.agents.filter((a) => a.kind === 'antibody').length;
        const imm = w.agents.filter(
          (a) => a.kind === 'macrophage' || a.kind === 'tcell' || a.kind === 'bcell'
        ).length;
        const hosts = w.agents.filter((a) => a.kind === 'host_cell' && !a.infected).length;

        w.histPathogen.push(bac + res + vir);
        if (w.histPathogen.length > 120) w.histPathogen.shift();
        w.histAntibody.push(ab);
        if (w.histAntibody.length > 120) w.histAntibody.shift();
        w.histResistant.push(res);
        if (w.histResistant.length > 120) w.histResistant.shift();

        setMetrics({
          bacteria: bac,
          resistant: res,
          viruses: vir,
          immuneCells: imm,
          antibodies: ab,
          tissueHealth: Math.round((hosts / 18) * 100),
          memoryReady: w.vaccinated,
        });

        // Draw time-series chart
        const c = chartCanvasRef.current;
        if (c) {
          const cctx = c.getContext('2d');
          if (cctx) {
            const cw = c.width;
            const ch = c.height;
            cctx.fillStyle = '#040914';
            cctx.fillRect(0, 0, cw, ch);

            const drawCurve = (arr: number[], color: string) => {
              cctx.strokeStyle = color;
              cctx.lineWidth = 2;
              cctx.beginPath();
              for (let i = 0; i < arr.length; i++) {
                const x = (i / (arr.length - 1)) * cw;
                const y = ch - 8 - Math.min(ch - 16, arr[i] * 1.15);
                if (i === 0) cctx.moveTo(x, y);
                else cctx.lineTo(x, y);
              }
              cctx.stroke();
            };
            drawCurve(w.histPathogen, '#f43f5e');
            drawCurve(w.histAntibody, '#fde047');
            drawCurve(w.histResistant, '#c026d3');
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [feverOn, isRunning, mutationRate]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-teal-500" />
              <span>
                {isEn
                  ? 'Cellular Immune Response & Pathogen Sandbox'
                  : 'Phòng Miễn Dịch Tế Bào, Vaccine & Kháng Kháng Sinh'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Release bacteria or viruses into living tissue and watch Macrophages, T-Cells, B-Cells, and Y-shaped antibodies react — or test Vaccines vs Antibiotic Resistance.'
                : 'Thả vi khuẩn / virus vào mô tế bào để quan sát Đại thực bào, Tế bào T sát thủ, Tế bào B & Kháng thể chữ Y chiến đấu — thử tiêm Vaccine và xem cơ chế kháng kháng sinh.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? (isEn ? 'Pause' : 'Tạm dừng') : isEn ? 'Run' : 'Chạy'}</span>
            </button>
            <button
              type="button"
              onClick={initWorld}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Reset Tissue' : 'Tạo lại mô sạch'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-2.5">
          <canvas
            ref={arenaCanvasRef}
            width={ARENA_W}
            height={ARENA_H}
            className="w-full h-auto rounded-lg border border-slate-800 block"
          />

          <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-300 px-1">
            <span className="text-sky-400">● Đại thực bào</span>
            <span className="text-teal-400">● Tế bào T</span>
            <span className="text-violet-400">● Tế bào B</span>
            <span className="text-yellow-300">Y Kháng thể</span>
            <span className="text-emerald-400">▬ Vi khuẩn</span>
            <span className="text-fuchsia-400">▬ Kháng kháng sinh</span>
            <span className="text-rose-400">● Virus</span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <div className="font-bold text-slate-900 dark:text-white">
              {isEn ? 'Pathogen & Medical Interventions' : 'Thả Mầm Bệnh & Can Thiệp Y Học'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => spawnPathogens('bacteria', 14)}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>{isEn ? '+14 Bacteria' : '+14 Vi khuẩn'}</span>
              </button>
              <button
                type="button"
                onClick={() => spawnPathogens('virus', 12)}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>{isEn ? '+12 Viruses' : '+12 Virus'}</span>
              </button>
              <button
                type="button"
                onClick={injectVaccine}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-bold cursor-pointer"
              >
                <Syringe className="w-3.5 h-3.5" />
                <span>{isEn ? 'Inject Vaccine' : 'Tiêm Vaccine'}</span>
              </button>
              <button
                type="button"
                onClick={giveAntibiotic}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
              >
                <Pill className="w-3.5 h-3.5" />
                <span>{isEn ? 'Antibiotic Dose' : 'Dùng Kháng sinh'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFeverOn((f) => !f)}
              className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border font-bold cursor-pointer ${
                feverOn
                  ? 'bg-orange-600 border-orange-400 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Thermometer className="w-3.5 h-3.5" />
              <span>
                {feverOn
                  ? isEn
                    ? 'Mild Fever Active (+38% Immune Speed)'
                    : 'Đang Sốt nhẹ 38.5°C (+38% tốc độ bạch cầu)'
                  : isEn
                  ? 'Trigger Mild Fever Response'
                  : 'Kích hoạt Phản ứng Sốt nhẹ'}
              </span>
            </button>

            <label className="block space-y-1 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex justify-between font-mono tabular-nums">
                <span>{isEn ? 'Mutation Rate (Resistance)' : 'Tỉ lệ đột biến kháng thuốc'}</span>
                <span className="font-bold text-fuchsia-500">{mutationRate}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={2}
                value={mutationRate}
                onChange={(e) => setMutationRate(Number(e.target.value))}
                className="w-full accent-fuchsia-500"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
              <span className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-rose-500" />
                <span>{isEn ? 'Population & Antibody Graph' : 'Đồ Thị Mầm Bệnh & Kháng Thể'}</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-500">
                {metrics.tissueHealth}% mô khỏe
              </span>
            </div>

            <canvas
              ref={chartCanvasRef}
              width={340}
              height={120}
              className="w-full h-auto rounded-lg border border-slate-800 block"
            />

            <div className="grid grid-cols-3 gap-1.5 font-mono tabular-nums text-[11px]">
              <div className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-1.5">
                <div className="text-slate-500">Mầm bệnh</div>
                <div className="font-bold text-rose-500">{metrics.bacteria + metrics.viruses}</div>
              </div>
              <div className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-1.5">
                <div className="text-slate-500">Kháng thuốc</div>
                <div className="font-bold text-fuchsia-500">{metrics.resistant}</div>
              </div>
              <div className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-1.5">
                <div className="text-slate-500">Kháng thể</div>
                <div className="font-bold text-amber-500">{metrics.antibodies}</div>
              </div>
            </div>
            {vaccinated && (
              <div className="text-[11px] font-semibold text-violet-500">
                ✓ {isEn ? 'Vaccine Memory Active' : 'Đã hình thành Trí nhớ Miễn dịch từ Vaccine'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
