import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Dna,
  FastForward,
  Magnet,
  Navigation2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SimFullscreenButton, useSimFullscreen } from '../common/SimFullscreenShell';

interface SwarmEvolution3DLabProps {
  onEarnXP?: (xp: number) => void;
}

type SwarmMode = 'boids' | 'evolution';
type GradeMode = 'cap2' | 'cap3';
type ClickTool = 'attractor' | 'repulsor' | 'none';

interface BoidAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

interface EvoGene {
  ax: number;
  ay: number;
  az: number;
}

interface EvoAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  crashed: boolean;
  reached: boolean;
  reachStep: number;
  fitness: number;
  genes: EvoGene[];
}

interface BarrierBox {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

const EVO_STEPS = 120;
const EVO_POP = 64;
const MAX_BOIDS = 180;

const EVO_BARRIERS: BarrierBox[] = [
  { x: -3.5, y: 4.5, z: 0, w: 1.2, h: 7.5, d: 11 },
  { x: 3.5, y: 8.5, z: -2.2, w: 1.2, h: 7.5, d: 10 },
  { x: 3.5, y: 3.2, z: 6.2, w: 1.2, h: 5.5, d: 6 }
];

const SPAWN_POS = new THREE.Vector3(-10.5, 4.5, 0);
const GOAL_POS = new THREE.Vector3(10.5, 6.5, 0);

function randomGenes(): EvoGene[] {
  const arr: EvoGene[] = [];
  for (let i = 0; i < EVO_STEPS; i++) {
    arr.push({
      ax: (Math.random() - 0.38) * 0.42,
      ay: (Math.random() - 0.5) * 0.34,
      az: (Math.random() - 0.5) * 0.42
    });
  }
  return arr;
}

function createEvoAgent(genes?: EvoGene[]): EvoAgent {
  return {
    x: SPAWN_POS.x,
    y: SPAWN_POS.y,
    z: SPAWN_POS.z,
    vx: 0.12,
    vy: 0,
    vz: 0,
    crashed: false,
    reached: false,
    reachStep: EVO_STEPS,
    fitness: 0,
    genes: genes || randomGenes()
  };
}

export const SwarmEvolution3DLab: React.FC<SwarmEvolution3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const fitnessChartRef = useRef<HTMLCanvasElement | null>(null);

  const [fullscreen, setFullscreen] = useState(false);
  useSimFullscreen(fullscreen, () => setFullscreen(false));

  const [mode, setMode] = useState<SwarmMode>('boids');
  const [gradeMode, setGradeMode] = useState<GradeMode>('cap2');
  const [running, setRunning] = useState(true);
  const [clickTool, setClickTool] = useState<ClickTool>('attractor');
  const [showInspector, setShowInspector] = useState(true);

  // Boids Params
  const [boidCount, setBoidCount] = useState(140);
  const [boidSpeed, setBoidSpeed] = useState(0.28);
  const [separationW, setSeparationW] = useState(1.45);
  const [alignmentW, setAlignmentW] = useState(1.05);
  const [cohesionW, setCohesionW] = useState(1.0);
  const [perceptionR, setPerceptionR] = useState(3.2);

  // Evolution Params
  const [mutationRate, setMutationRate] = useState(0.08);
  const [evoSpeedMult, setEvoSpeedMult] = useState(1);

  const [stats, setStats] = useState({
    generation: 1,
    step: 0,
    bestFitness: 0,
    reachedCount: 0,
    orderMetric: 0.72,
    beaconsCount: 1
  });

  // Simulation State Ref
  const simRef = useRef({
    boids: Array.from({ length: MAX_BOIDS }, () => ({
      x: (Math.random() - 0.5) * 16,
      y: 2 + Math.random() * 9,
      z: (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.15,
      vz: (Math.random() - 0.5) * 0.25
    })) as BoidAgent[],
    beacons: [{ x: 0, y: 6.5, z: 0, kind: 'attractor' as 'attractor' | 'repulsor' }],
    evoAgents: Array.from({ length: EVO_POP }, () => createEvoAgent()),
    evoStep: 0,
    generation: 1,
    fitnessHistory: [] as Array<{ best: number; avg: number; reached: number }>
  });

  const cfgRef = useRef({
    mode,
    running,
    clickTool,
    boidCount,
    boidSpeed,
    separationW,
    alignmentW,
    cohesionW,
    perceptionR,
    mutationRate,
    evoSpeedMult
  });
  cfgRef.current = {
    mode,
    running,
    clickTool,
    boidCount,
    boidSpeed,
    separationW,
    alignmentW,
    cohesionW,
    perceptionR,
    mutationRate,
    evoSpeedMult
  };

  const syncBeaconsMeshRef = useRef<(() => void) | null>(null);

  const breedNextGeneration = useCallback(() => {
    const s = simRef.current;
    const pop = s.evoAgents;

    let bestF = 0;
    let sumF = 0;
    let reachedCnt = 0;

    pop.forEach((a) => {
      const dist = Math.hypot(a.x - GOAL_POS.x, a.y - GOAL_POS.y, a.z - GOAL_POS.z);
      let fit = 1 / (dist * dist + 0.5);
      if (a.reached) {
        fit *= 3.5 + (EVO_STEPS - a.reachStep) * 0.06;
        reachedCnt++;
      } else if (a.crashed) {
        fit *= 0.25;
      }
      a.fitness = fit;
      if (fit > bestF) bestF = fit;
      sumF += fit;
    });

    const avgF = sumF / pop.length;
    s.fitnessHistory.push({ best: bestF, avg: avgF, reached: reachedCnt });
    if (s.fitnessHistory.length > 40) s.fitnessHistory.shift();

    if (reachedCnt > 0 && s.generation % 3 === 1) {
      onEarnXP?.(15);
    }

    // Sort descending by fitness
    const sorted = [...pop].sort((a, b) => b.fitness - a.fitness);

    const pickParent = () => {
      let r = Math.random() * sumF;
      for (let i = 0; i < sorted.length; i++) {
        r -= sorted[i].fitness;
        if (r <= 0) return sorted[i];
      }
      return sorted[0];
    };

    const nextPop: EvoAgent[] = [];
    // Elitism: keep top 4 unchanged
    for (let e = 0; e < 4; e++) {
      nextPop.push(createEvoAgent(sorted[e].genes.map((g) => ({ ...g }))));
    }

    const mut = cfgRef.current.mutationRate;
    while (nextPop.length < EVO_POP) {
      const p1 = pickParent();
      const p2 = pickParent();
      const split = Math.floor(Math.random() * EVO_STEPS);
      const childGenes: EvoGene[] = [];
      for (let g = 0; g < EVO_STEPS; g++) {
        if (Math.random() < mut) {
          childGenes.push({
            ax: (Math.random() - 0.4) * 0.42,
            ay: (Math.random() - 0.5) * 0.34,
            az: (Math.random() - 0.5) * 0.42
          });
        } else {
          const src = g < split ? p1.genes[g] : p2.genes[g];
          childGenes.push({ ...src });
        }
      }
      nextPop.push(createEvoAgent(childGenes));
    }

    s.evoAgents = nextPop;
    s.evoStep = 0;
    s.generation += 1;

    setStats((prev) => ({
      ...prev,
      generation: s.generation,
      step: 0,
      bestFitness: Number((bestF * 100).toFixed(1)),
      reachedCount: reachedCnt
    }));
  }, [onEarnXP]);

  const resetEvolution = () => {
    const s = simRef.current;
    s.evoAgents = Array.from({ length: EVO_POP }, () => createEvoAgent());
    s.evoStep = 0;
    s.generation = 1;
    s.fitnessHistory = [];
    setStats((prev) => ({
      ...prev,
      generation: 1,
      step: 0,
      bestFitness: 0,
      reachedCount: 0
    }));
  };

  // Main Three.js WebGL Stage
  useEffect(() => {
    const mount = stageMountRef.current;
    if (!mount) return;

    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(360, mount.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040814');
    scene.fog = new THREE.FogExp2('#040814', 0.014);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 14, 26);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 6, 0);
    controls.minDistance = 10;
    controls.maxDistance = 48;

    scene.add(new THREE.HemisphereLight('#c084fc', '#0f172a', 0.95));
    const dirLight = new THREE.DirectionalLight('#ffffff', 1.3);
    dirLight.position.set(12, 24, 14);
    scene.add(dirLight);

    // Floor grid
    const floorGeo = new THREE.PlaneGeometry(26, 26);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#070d1f', roughness: 0.8 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(26, 13, '#7c3aed', '#1e293b');
    grid.position.y = 0.02;
    scene.add(grid);

    // Bounding Holo Box for Boids
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(22, 12, 22));
    const holoCage = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.25 })
    );
    holoCage.position.set(0, 6.5, 0);
    scene.add(holoCage);

    // Evolution Mode Group (Barriers + Spawn + Goal Portal)
    const evoEnvGroup = new THREE.Group();
    scene.add(evoEnvGroup);

    const barrierMat = new THREE.MeshStandardMaterial({
      color: '#1e1b4b',
      emissive: '#f43f5e',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.84
    });
    EVO_BARRIERS.forEach((b) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), barrierMat);
      m.position.set(b.x, b.y, b.z);
      const ed = new THREE.LineSegments(
        new THREE.EdgesGeometry(m.geometry),
        new THREE.LineBasicMaterial({ color: '#fb7185' })
      );
      m.add(ed);
      evoEnvGroup.add(m);
    });

    const spawnOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true })
    );
    spawnOrb.position.copy(SPAWN_POS);
    evoEnvGroup.add(spawnOrb);

    const goalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.14, 14, 36),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    goalRing.position.copy(GOAL_POS);
    goalRing.rotation.y = Math.PI / 2;
    const goalCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.75 })
    );
    goalCore.position.copy(GOAL_POS);
    evoEnvGroup.add(goalRing, goalCore);

    // Boids Beacon Orbs Group
    const beaconsGroup = new THREE.Group();
    scene.add(beaconsGroup);

    const rebuildBeacons = () => {
      while (beaconsGroup.children.length > 0) {
        const ch = beaconsGroup.children[0] as THREE.Mesh;
        ch.geometry.dispose();
        beaconsGroup.remove(ch);
      }
      simRef.current.beacons.forEach((bc) => {
        const isAtt = bc.kind === 'attractor';
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 18, 18),
          new THREE.MeshStandardMaterial({
            color: isAtt ? '#22d3ee' : '#fb7185',
            emissive: isAtt ? '#06b6d4' : '#e11d48',
            emissiveIntensity: 0.85
          })
        );
        orb.position.set(bc.x, bc.y, bc.z);
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.15, 24),
          new THREE.MeshBasicMaterial({
            color: isAtt ? '#67e8f9' : '#fda4af',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6
          })
        );
        halo.rotation.x = Math.PI / 2;
        orb.add(halo);
        beaconsGroup.add(orb);
      });
    };
    syncBeaconsMeshRef.current = rebuildBeacons;
    rebuildBeacons();

    // InstancedMesh for 3D Drones (shared sleek pyramid/cone)
    const droneGeo = new THREE.ConeGeometry(0.24, 0.78, 5);
    droneGeo.rotateX(Math.PI / 2); // +Z forward
    const droneMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#38bdf8',
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.3
    });
    const instancedDrones = new THREE.InstancedMesh(droneGeo, droneMat, MAX_BOIDS);
    instancedDrones.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(instancedDrones);

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const lookTarget = new THREE.Vector3();

    // Click on floor to place attractor/repulsor in Boids mode
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onClick = (ev: MouseEvent) => {
      if (cfgRef.current.mode !== 'boids' || cfgRef.current.clickTool === 'none') return;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(floorMesh);
      if (hits.length === 0) return;
      const p = hits[0].point;
      if (Math.abs(p.x) > 10.5 || Math.abs(p.z) > 10.5) return;

      const s = simRef.current;
      const existIdx = s.beacons.findIndex((b) => Math.hypot(b.x - p.x, b.z - p.z) < 2.0);
      if (existIdx !== -1) {
        s.beacons.splice(existIdx, 1);
      } else {
        if (s.beacons.length >= 6) s.beacons.shift();
        s.beacons.push({
          x: Number(p.x.toFixed(1)),
          y: 5.5 + Math.random() * 2.5,
          z: Number(p.z.toFixed(1)),
          kind: cfgRef.current.clickTool
        });
      }
      rebuildBeacons();
      setStats((prev) => ({ ...prev, beaconsCount: s.beacons.length }));
    };
    renderer.domElement.addEventListener('click', onClick);

    const ro = new ResizeObserver(() => {
      if (!mount) return;
      const nw = Math.max(320, mount.clientWidth);
      const nh = Math.max(360, mount.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(mount);

    let frameIdx = 0;
    let raf = 0;

    const animate = () => {
      const cfg = cfgRef.current;
      const s = simRef.current;

      evoEnvGroup.visible = cfg.mode === 'evolution';
      beaconsGroup.visible = cfg.mode === 'boids';
      holoCage.visible = cfg.mode === 'boids';

      if (cfg.mode === 'boids') {
        const count = Math.min(MAX_BOIDS, cfg.boidCount);
        instancedDrones.count = count;

        if (cfg.running) {
          const r2 = cfg.perceptionR * cfg.perceptionR;
          let sumVx = 0;
          let sumVy = 0;
          let sumVz = 0;

          for (let i = 0; i < count; i++) {
            const b = s.boids[i];
            let sepX = 0, sepY = 0, sepZ = 0;
            let aliX = 0, aliY = 0, aliZ = 0;
            let cohX = 0, cohY = 0, cohZ = 0;
            let neighbors = 0;

            for (let j = 0; j < count; j++) {
              if (i === j) continue;
              const o = s.boids[j];
              const dx = b.x - o.x;
              const dy = b.y - o.y;
              const dz = b.z - o.z;
              const dSq = dx * dx + dy * dy + dz * dz;
              if (dSq > 0.0001 && dSq < r2) {
                neighbors++;
                aliX += o.vx;
                aliY += o.vy;
                aliZ += o.vz;
                cohX += o.x;
                cohY += o.y;
                cohZ += o.z;
                if (dSq < r2 * 0.38) {
                  const inv = 1 / Math.sqrt(dSq);
                  sepX += dx * inv;
                  sepY += dy * inv;
                  sepZ += dz * inv;
                }
              }
            }

            if (neighbors > 0) {
              b.vx += sepX * 0.012 * cfg.separationW;
              b.vy += sepY * 0.012 * cfg.separationW;
              b.vz += sepZ * 0.012 * cfg.separationW;

              b.vx += ((aliX / neighbors) - b.vx) * 0.045 * cfg.alignmentW;
              b.vy += ((aliY / neighbors) - b.vy) * 0.045 * cfg.alignmentW;
              b.vz += ((aliZ / neighbors) - b.vz) * 0.045 * cfg.alignmentW;

              b.vx += ((cohX / neighbors) - b.x) * 0.004 * cfg.cohesionW;
              b.vy += ((cohY / neighbors) - b.y) * 0.004 * cfg.cohesionW;
              b.vz += ((cohZ / neighbors) - b.z) * 0.004 * cfg.cohesionW;
            }

            // Interactive Attractor & Repulsor Beacons
            for (let k = 0; k < s.beacons.length; k++) {
              const bc = s.beacons[k];
              const bx = bc.x - b.x;
              const by = bc.y - b.y;
              const bz = bc.z - b.z;
              const dist = Math.hypot(bx, by, bz) || 1;
              if (bc.kind === 'attractor') {
                b.vx += (bx / dist) * 0.014;
                b.vy += (by / dist) * 0.014;
                b.vz += (bz / dist) * 0.014;
              } else if (dist < 6.5) {
                b.vx -= (bx / dist) * 0.055;
                b.vy -= (by / dist) * 0.055;
                b.vz -= (bz / dist) * 0.055;
              }
            }

            // Soft 3D cage bounds
            if (b.x > 10) b.vx -= 0.028;
            if (b.x < -10) b.vx += 0.028;
            if (b.y > 12) b.vy -= 0.028;
            if (b.y < 1.5) b.vy += 0.032;
            if (b.z > 10) b.vz -= 0.028;
            if (b.z < -10) b.vz += 0.028;

            const sp = Math.hypot(b.vx, b.vy, b.vz) || 0.01;
            b.vx = (b.vx / sp) * cfg.boidSpeed;
            b.vy = (b.vy / sp) * cfg.boidSpeed;
            b.vz = (b.vz / sp) * cfg.boidSpeed;

            b.x += b.vx;
            b.y += b.vy;
            b.z += b.vz;

            sumVx += b.vx / cfg.boidSpeed;
            sumVy += b.vy / cfg.boidSpeed;
            sumVz += b.vz / cfg.boidSpeed;
          }

          if (frameIdx % 12 === 0) {
            const order = Math.min(1, Math.hypot(sumVx, sumVy, sumVz) / Math.max(1, count));
            setStats((prev) => ({ ...prev, orderMetric: Number(order.toFixed(2)) }));
          }
        }

        // Write matrices & colors
        for (let i = 0; i < count; i++) {
          const b = s.boids[i];
          dummy.position.set(b.x, b.y, b.z);
          lookTarget.set(b.x + b.vx, b.y + b.vy, b.z + b.vz);
          dummy.lookAt(lookTarget);
          dummy.updateMatrix();
          instancedDrones.setMatrixAt(i, dummy.matrix);

          tmpColor.setHSL(0.52 + (i % 20) * 0.012, 0.85, 0.62);
          instancedDrones.setColorAt(i, tmpColor);
        }
      } else {
        // Evolution Mode
        instancedDrones.count = EVO_POP;
        goalRing.rotation.z += 0.03;

        if (cfg.running) {
          for (let sub = 0; sub < cfg.evoSpeedMult; sub++) {
            if (s.evoStep >= EVO_STEPS) {
              breedNextGeneration();
              break;
            }
            const stepIdx = s.evoStep;
            for (let i = 0; i < EVO_POP; i++) {
              const a = s.evoAgents[i];
              if (a.crashed || a.reached) continue;

              const g = a.genes[stepIdx];
              a.vx += g.ax * 0.16;
              a.vy += g.ay * 0.16;
              a.vz += g.az * 0.16;

              const sp = Math.hypot(a.vx, a.vy, a.vz);
              if (sp > 0.36) {
                a.vx = (a.vx / sp) * 0.36;
                a.vy = (a.vy / sp) * 0.36;
                a.vz = (a.vz / sp) * 0.36;
              }

              a.x += a.vx;
              a.y += a.vy;
              a.z += a.vz;

              // Check Goal Reached
              if (Math.hypot(a.x - GOAL_POS.x, a.y - GOAL_POS.y, a.z - GOAL_POS.z) < 1.5) {
                a.reached = true;
                a.reachStep = stepIdx;
                continue;
              }

              // Check Bounds or Barrier Crash
              if (Math.abs(a.x) > 12.6 || a.y < 0.4 || a.y > 12.8 || Math.abs(a.z) > 12.6) {
                a.crashed = true;
                continue;
              }
              for (let bIdx = 0; bIdx < EVO_BARRIERS.length; bIdx++) {
                const bar = EVO_BARRIERS[bIdx];
                if (
                  Math.abs(a.x - bar.x) < bar.w / 2 + 0.2 &&
                  Math.abs(a.y - bar.y) < bar.h / 2 + 0.2 &&
                  Math.abs(a.z - bar.z) < bar.d / 2 + 0.2
                ) {
                  a.crashed = true;
                  break;
                }
              }
            }
            s.evoStep += 1;
          }

          if (frameIdx % 6 === 0) {
            setStats((prev) => ({ ...prev, step: s.evoStep }));
          }
        }

        for (let i = 0; i < EVO_POP; i++) {
          const a = s.evoAgents[i];
          dummy.position.set(a.x, a.y, a.z);
          lookTarget.set(a.x + a.vx, a.y + a.vy, a.z + a.vz);
          dummy.lookAt(lookTarget);
          dummy.updateMatrix();
          instancedDrones.setMatrixAt(i, dummy.matrix);

          if (a.reached) tmpColor.set('#fbbf24');
          else if (a.crashed) tmpColor.set('#f43f5e');
          else if (i < 4) tmpColor.set('#34d399');
          else tmpColor.set('#38bdf8');
          instancedDrones.setColorAt(i, tmpColor);
        }
      }

      instancedDrones.instanceMatrix.needsUpdate = true;
      if (instancedDrones.instanceColor) instancedDrones.instanceColor.needsUpdate = true;

      // Render Fitness Chart Canvas
      const fc = fitnessChartRef.current;
      if (fc && frameIdx % 8 === 0) {
        const fctx = fc.getContext('2d');
        if (fctx) {
          const W = fc.width;
          const H = fc.height;
          fctx.clearRect(0, 0, W, H);
          fctx.fillStyle = '#050a18';
          fctx.fillRect(0, 0, W, H);

          const hist = s.fitnessHistory;
          if (hist.length > 0) {
            const maxVal = Math.max(0.05, ...hist.map((h) => h.best));
            fctx.strokeStyle = 'rgba(148,163,184,0.16)';
            fctx.beginPath();
            fctx.moveTo(0, H * 0.5);
            fctx.lineTo(W, H * 0.5);
            fctx.stroke();

            // Avg line
            fctx.strokeStyle = '#38bdf8';
            fctx.lineWidth = 1.6;
            fctx.beginPath();
            hist.forEach((pt, idx) => {
              const x = hist.length === 1 ? W / 2 : (idx / (hist.length - 1)) * (W - 12) + 6;
              const y = H - 8 - (pt.avg / maxVal) * (H - 16);
              if (idx === 0) fctx.moveTo(x, y);
              else fctx.lineTo(x, y);
            });
            fctx.stroke();

            // Best line
            fctx.strokeStyle = '#fbbf24';
            fctx.lineWidth = 2.2;
            fctx.beginPath();
            hist.forEach((pt, idx) => {
              const x = hist.length === 1 ? W / 2 : (idx / (hist.length - 1)) * (W - 12) + 6;
              const y = H - 8 - (pt.best / maxVal) * (H - 16);
              if (idx === 0) fctx.moveTo(x, y);
              else fctx.lineTo(x, y);
            });
            fctx.stroke();
          } else {
            fctx.fillStyle = '#64748b';
            fctx.font = '10px monospace';
            fctx.fillText('Chờ hoàn tất Thế hệ 1...', 14, H / 2);
          }
        }
      }

      frameIdx++;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      renderer.dispose();
    };
  }, [breedNextGeneration]);

  return (
    <div
      ref={containerRef}
      className={
        fullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] bg-slate-950 p-3 flex flex-col gap-2.5 overflow-y-auto'
          : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060c1b] p-3.5 space-y-3 shadow-sm'
      }
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold whitespace-nowrap shrink-0">
            <Navigation2 className="w-3.5 h-3.5 text-sky-500" />
            <span>{isEn ? 'Swarm & Evolution AI 3D' : 'Bầy Đàn & Tiến Hóa AI 3D'}</span>
          </div>

          {/* Mode Toggle: Boids vs Genetic Evolution */}
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => setMode('boids')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'boids'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Bầy Đàn Boids 3D
            </button>
            <button
              type="button"
              onClick={() => setMode('evolution')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'evolution'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Dna className="w-3 h-3" />
              <span>Tiến Hóa Gen AI</span>
            </button>
          </div>

          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => setGradeMode('cap2')}
              className={`px-2 py-1 rounded text-[10.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                gradeMode === 'cap2' ? 'bg-sky-600 text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Cấp 2
            </button>
            <button
              type="button"
              onClick={() => setGradeMode('cap3')}
              className={`px-2 py-1 rounded text-[10.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                gradeMode === 'cap3' ? 'bg-sky-600 text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Cấp 3 (Thông số AI)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'evolution' && (
            <button
              type="button"
              onClick={() => setEvoSpeedMult((v) => (v === 1 ? 2 : v === 2 ? 4 : 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-mono font-semibold cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5 text-sky-500" />
              <span>{evoSpeedMult}x</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{running ? 'Tạm dừng' : 'Tiếp tục'}</span>
          </button>
          {mode === 'evolution' && (
            <button
              type="button"
              onClick={resetEvolution}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Reset về Thế hệ 1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowInspector((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              showInspector
                ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
            }`}
            title={showInspector ? 'Thu gọn bảng điều khiển để mở rộng 3D' : 'Hiện bảng điều khiển'}
          >
            {showInspector ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{showInspector ? 'Thu gọn bảng' : 'Mở bảng'}</span>
          </button>
          <SimFullscreenButton
            isFullscreen={fullscreen}
            onToggle={() => setFullscreen((f) => !f)}
            isEn={isEn}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3 ${fullscreen ? 'flex-1 min-h-0' : ''}`}>
        {/* 3D Swarm Viewport */}
        <div
          className={`${
            showInspector ? 'lg:col-span-8' : 'lg:col-span-12'
          } relative rounded-lg overflow-hidden border border-slate-800 bg-[#040814]`}
        >
          <div
            ref={stageMountRef}
            className={`w-full ${fullscreen ? 'h-[72vh]' : 'h-[430px] sm:h-[470px]'}`}
          />

          {/* Top-Left Unified Translucent HUD */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded bg-slate-950/75 backdrop-blur-md border border-white/10 text-[11px] font-mono tabular-nums text-slate-200">
            {mode === 'boids' ? (
              <>
                <span>
                  Drone: <strong className="text-sky-300">{boidCount}</strong>
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  Đồng hướng: <strong className="text-emerald-300">{Math.round(stats.orderMetric * 100)}%</strong>
                </span>
              </>
            ) : (
              <>
                <span>
                  Gen <strong className="text-sky-300">{stats.generation}</strong> · Bước {stats.step}/{EVO_STEPS}
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  Đích: <strong className="text-amber-300">{stats.reachedCount}/{EVO_POP}</strong>
                </span>
              </>
            )}
          </div>

          {/* Bottom Interactive Tool Strip (Boids) */}
          {mode === 'boids' && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-0.5 bg-slate-950/80 backdrop-blur-md border border-white/10 rounded p-0.5">
                <button
                  type="button"
                  onClick={() => setClickTool('attractor')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    clickTool === 'attractor'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <Magnet className="w-3 h-3" />
                  <span>Đặt Điểm Hút (Click sàn)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClickTool('repulsor')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    clickTool === 'repulsor'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <ShieldAlert className="w-3 h-3" />
                  <span>Đặt Nguy Hiểm Đẩy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClickTool('none')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    clickTool === 'none'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:bg-slate-800/80'
                  }`}
                >
                  Chỉ xoay 3D
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  simRef.current.beacons = [];
                  syncBeaconsMeshRef.current?.();
                  setStats((prev) => ({ ...prev, beaconsCount: 0 }));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-950/80 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-slate-300 hover:text-rose-400 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa điểm ({stats.beaconsCount})</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Collapsible Controls & Evolution Graph */}
        {showInspector && (
          <div className="lg:col-span-4">
            {mode === 'boids' ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-3 space-y-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-white pb-1.5 border-b border-slate-200 dark:border-slate-800">
                  <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                  <span>3 Định Luật Bầy Đàn (Boids AI)</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>Số lượng Drone</span>
                    <span className="font-bold text-sky-500">{boidCount}</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={MAX_BOIDS}
                    step={5}
                    value={boidCount}
                    onChange={(e) => setBoidCount(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>Tốc độ bay</span>
                    <span className="font-bold text-sky-500">{(boidSpeed * 35).toFixed(0)} km/h</span>
                  </div>
                  <input
                    type="range"
                    min={0.12}
                    max={0.48}
                    step={0.02}
                    value={boidSpeed}
                    onChange={(e) => setBoidSpeed(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>1. Tách rời (Separation)</span>
                    <span className="font-bold text-rose-400">{separationW.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.1}
                    value={separationW}
                    onChange={(e) => setSeparationW(Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>2. Đồng hướng (Alignment)</span>
                    <span className="font-bold text-sky-400">{alignmentW.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.1}
                    value={alignmentW}
                    onChange={(e) => setAlignmentW(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>3. Tụ tâm đàn (Cohesion)</span>
                    <span className="font-bold text-emerald-400">{cohesionW.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.1}
                    value={cohesionW}
                    onChange={(e) => setCohesionW(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                {gradeMode === 'cap3' && (
                  <div className="space-y-1 pt-1.5 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between font-mono text-[11px] tabular-nums">
                      <span>Bán kính cảm biến (R)</span>
                      <span className="font-bold text-sky-500">{perceptionR.toFixed(1)} m</span>
                    </div>
                    <input
                      type="range"
                      min={1.4}
                      max={6.5}
                      step={0.2}
                      value={perceptionR}
                      onChange={(e) => setPerceptionR(Number(e.target.value))}
                      className="w-full accent-sky-500"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-3 space-y-3 text-xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-800 dark:text-white">
                    <span className="flex items-center gap-1.5">
                      <Dna className="w-3.5 h-3.5 text-sky-500" />
                      <span>Đồ Thị Thích Nghi (Fitness)</span>
                    </span>
                    <span className="font-mono text-[10px] text-amber-400 tabular-nums">
                      Max: {stats.bestFitness}
                    </span>
                  </div>
                  <canvas
                    ref={fitnessChartRef}
                    width={280}
                    height={124}
                    className="w-full h-[124px] rounded border border-slate-700/80 block"
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    <span className="text-amber-400">━ Cá thể tốt nhất</span>
                    <span className="text-sky-400">━ Trung bình đàn</span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[11px] tabular-nums">
                      <span>Tỉ lệ Đột biến Gen</span>
                      <span className="font-bold text-sky-500">{Math.round(mutationRate * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.01}
                      max={0.35}
                      step={0.01}
                      value={mutationRate}
                      onChange={(e) => setMutationRate(Number(e.target.value))}
                      className="w-full accent-sky-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={breedNextGeneration}
                    className="w-full py-1.5 px-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Lai tạo Thế hệ kế tiếp →
                  </button>

                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    Cá thể <strong className="text-rose-400">đỏ</strong> va tường;{' '}
                    <strong className="text-amber-400">vàng</strong> chạm Đích. Đời sau kế thừa gen 4 cá thể{' '}
                    <strong className="text-emerald-400">tốt nhất</strong>.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
