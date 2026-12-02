import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useBackgroundTheme } from '../../context/BackgroundContext';
import { SimFullscreenButton, useSimFullscreen } from '../common/SimFullscreenShell';
import {
  createPostProcessingPipeline,
  PostProcessPipeline,
  createTroikaLabel,
  updateBillboardLabels
} from '../../lib/three3DEnhancements';

interface AlgoCity3DLabProps {
  onEarnXP?: (xp: number) => void;
}

type AlgoMode = 'dijkstra' | 'dp2d' | 'segtree';

interface StepSnapshot {
  label: string;
  activeCells: number[];
  visitedCells: number[];
  pathCells: number[];
  heights: number[];
  rawValues: (number | string)[];
  summary: string;
}

const DEFAULT_CITY_WEIGHTS = [
  1, 2, 4, 2, 1,
  3, 1, 5, 2, 3,
  2, 1, 1, 4, 2,
  4, 3, 1, 1, 2,
  2, 4, 2, 1, 1
];

function parseWeightsGrid(text: string): number[] {
  const nums = text
    .split(/[\s,;]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.max(1, Math.min(9, Math.round(n))));
  if (nums.length === 0) return [...DEFAULT_CITY_WEIGHTS];
  const out: number[] = [];
  for (let i = 0; i < 25; i++) {
    out.push(nums[i % nums.length]);
  }
  return out;
}

function parseSegArr(text: string): number[] {
  const nums = text
    .split(/[\s,;]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.max(1, Math.min(25, Math.round(n))));
  if (nums.length < 2) return [3, 1, 4, 1, 5, 9, 2, 6];
  const out: number[] = [];
  for (let i = 0; i < 8; i++) {
    out.push(nums[i] ?? nums[i % nums.length]);
  }
  return out;
}

function buildDijkstraSteps(weights: number[]): StepSnapshot[] {
  const n = 25;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const visited = new Array(n).fill(false);
  dist[0] = weights[0];

  const steps: StepSnapshot[] = [];
  const visList: number[] = [];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    visited[u] = true;
    visList.push(u);

    const r = Math.floor(u / 5);
    const c = u % 5;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5) continue;
      const v = nr * 5 + nc;
      if (!visited[v] && dist[u] + weights[v] < dist[v]) {
        dist[v] = dist[u] + weights[v];
        prev[v] = u;
      }
    }

    const isGoal = u === 24;
    const path: number[] = [];
    if (isGoal) {
      let cur = 24;
      while (cur !== -1) {
        path.push(cur);
        cur = prev[cur];
      }
      path.reverse();
    }

    steps.push({
      label: isGoal
        ? `Chạm đích (4,4)! Tổng chi phí ngắn nhất = ${dist[24]} (${path.length} tòa tháp)`
        : `Thư giãn tháp (${r},${c}) #${u} · w=${weights[u]} → dist=${dist[u]}`,
      activeCells: [u],
      visitedCells: [...visList],
      pathCells: path,
      heights: weights.map((w, idx) => (visited[idx] ? w * 0.42 + 0.75 : w * 0.28 + 0.3)),
      rawValues: weights.map((w, idx) => (dist[idx] === Infinity ? `w:${w}` : `${dist[idx]}`)),
      summary: `dist[24] = ${dist[24] === Infinity ? '∞' : dist[24]}`
    });

    if (isGoal) break;
  }
  return steps;
}

function buildDp2DSteps(weights: number[], objective: 'max' | 'min'): StepSnapshot[] {
  const steps: StepSnapshot[] = [];
  const dp = new Array(25).fill(0);
  const prev = new Array(25).fill(-1);
  const visited: number[] = [];

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const idx = r * 5 + c;
      if (r === 0 && c === 0) {
        dp[idx] = weights[idx];
      } else if (r === 0) {
        dp[idx] = dp[idx - 1] + weights[idx];
        prev[idx] = idx - 1;
      } else if (c === 0) {
        dp[idx] = dp[(r - 1) * 5] + weights[idx];
        prev[idx] = (r - 1) * 5;
      } else {
        const fromTop = dp[(r - 1) * 5 + c];
        const fromLeft = dp[r * 5 + (c - 1)];
        const chooseTop = objective === 'max' ? fromTop >= fromLeft : fromTop <= fromLeft;
        dp[idx] = (chooseTop ? fromTop : fromLeft) + weights[idx];
        prev[idx] = chooseTop ? (r - 1) * 5 + c : r * 5 + (c - 1);
      }
      visited.push(idx);

      const path: number[] = [];
      if (r === 4 && c === 4) {
        let cur = 24;
        while (cur !== -1) {
          path.push(cur);
          cur = prev[cur];
        }
        path.reverse();
      }

      const maxDp = Math.max(1, ...dp);
      steps.push({
        label: `dp[${r}][${c}] = ${objective}(top, left) + w(${weights[idx]}) → ${dp[idx]}`,
        activeCells: [idx],
        visitedCells: [...visited],
        pathCells: path,
        heights: dp.map((v) => (v > 0 ? 0.35 + (v / maxDp) * 2.9 : 0.22)),
        rawValues: dp.map((v, k) => (k <= idx ? v : weights[k])),
        summary: `dp[4][4] = ${dp[24] || '...'}`
      });
    }
  }
  return steps;
}

function buildSegTreeSteps(arr: number[], qlRaw: number, qrRaw: number): StepSnapshot[] {
  const ql = Math.max(0, Math.min(7, Math.min(qlRaw, qrRaw)));
  const qr = Math.max(0, Math.min(7, Math.max(qlRaw, qrRaw)));
  const tree = new Array(15).fill(0);
  const ranges: [number, number][] = new Array(15).fill([0, 0]);

  const build = (idx: number, l: number, r: number) => {
    ranges[idx] = [l, r];
    if (l === r) {
      tree[idx] = arr[l];
      return;
    }
    const mid = (l + r) >> 1;
    build(idx * 2 + 1, l, mid);
    build(idx * 2 + 2, mid + 1, r);
    tree[idx] = tree[idx * 2 + 1] + tree[idx * 2 + 2];
  };
  build(0, 0, 7);

  const maxV = Math.max(1, tree[0]);
  const heights = tree.map((v) => 0.45 + (v / maxV) * 3.1);

  const steps: StepSnapshot[] = [];
  const visited: number[] = [];
  const covered: number[] = [];
  let sum = 0;

  const query = (idx: number, l: number, r: number) => {
    if (qr < l || r < ql) {
      visited.push(idx);
      steps.push({
        label: `Nút #${idx} [${l}..${r}] ngoài [${ql}..${qr}] → SKIP`,
        activeCells: [idx],
        visitedCells: [...visited],
        pathCells: [...covered],
        heights,
        rawValues: tree,
        summary: `Sum[${ql}..${qr}] = ${sum}`
      });
      return;
    }
    if (ql <= l && r <= qr) {
      visited.push(idx);
      covered.push(idx);
      sum += tree[idx];
      steps.push({
        label: `Nút #${idx} [${l}..${r}] nằm trọn trong [${ql}..${qr}] → COVER (+${tree[idx]})`,
        activeCells: [idx],
        visitedCells: [...visited],
        pathCells: [...covered],
        heights,
        rawValues: tree,
        summary: `Sum[${ql}..${qr}] = ${sum}`
      });
      return;
    }
    visited.push(idx);
    steps.push({
      label: `Nút #${idx} [${l}..${r}] giao một phần → SPLIT xuống 2 nhánh`,
      activeCells: [idx],
      visitedCells: [...visited],
      pathCells: [...covered],
      heights,
      rawValues: tree,
      summary: `Sum[${ql}..${qr}] = ${sum}`
    });
    const mid = (l + r) >> 1;
    query(idx * 2 + 1, l, mid);
    query(idx * 2 + 2, mid + 1, r);
  };
  query(0, 0, 7);

  steps.push({
    label: `Hoàn tất Segment Tree! Tổng đoạn [${ql}..${qr}] = ${sum}`,
    activeCells: covered,
    visitedCells: visited,
    pathCells: covered,
    heights,
    rawValues: tree,
    summary: `Kết quả = ${sum}`
  });

  return steps;
}

function createCyberCityFloorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(512, 512, 30, 512, 512, 520);
  grad.addColorStop(0, '#0d2544');
  grad.addColorStop(0.55, '#071326');
  grad.addColorStop(1, '#030814');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 32; i++) {
    const p = (i * size) / 32;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = (i * size) / 8;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const cyberInputCls =
  'px-2.5 py-1.5 rounded-lg border border-cyan-500/35 bg-[#020710] font-mono text-xs text-emerald-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none';
const cyberBtnCls =
  'px-2.5 py-1.5 rounded-lg border border-cyan-500/30 bg-[#081529] text-xs font-bold text-cyan-200 hover:border-emerald-400/60 hover:text-white transition-colors cursor-pointer whitespace-nowrap';

export const AlgoCity3DLab: React.FC<AlgoCity3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const { perfMode } = useBackgroundTheme();
  const isEn = language === 'en';
  const isUltra = perfMode === 'ultra';

  const [mode, setMode] = useState<AlgoMode>('dijkstra');
  const [cityWeightsText, setCityWeightsText] = useState<string>(DEFAULT_CITY_WEIGHTS.join(', '));
  const [dpObjective, setDpObjective] = useState<'max' | 'min'>('max');
  const [segArrText, setSegArrText] = useState<string>('3, 1, 4, 1, 5, 9, 2, 6');
  const [segQL, setSegQL] = useState<number>(2);
  const [segQR, setSegQR] = useState<number>(6);

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [simulateOverflow, setSimulateOverflow] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  const parsedWeights = useMemo(() => parseWeightsGrid(cityWeightsText), [cityWeightsText]);
  const parsedSegArr = useMemo(() => parseSegArr(segArrText), [segArrText]);

  const steps = useMemo(() => {
    if (mode === 'dp2d') return buildDp2DSteps(parsedWeights, dpObjective);
    if (mode === 'segtree') return buildSegTreeSteps(parsedSegArr, segQL, segQR);
    return buildDijkstraSteps(parsedWeights);
  }, [dpObjective, mode, parsedSegArr, parsedWeights, segQL, segQR]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx] || steps[0];
  const stepRef = useRef<StepSnapshot>(currentStep);
  const overflowRef = useRef<boolean>(simulateOverflow);
  stepRef.current = currentStep;
  overflowRef.current = simulateOverflow;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const xpAwardedRef = useRef(false);

  useEffect(() => {
    setStepIdx(0);
  }, [mode, cityWeightsText, dpObjective, segArrText, segQL, segQR]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          if (!xpAwardedRef.current) {
            xpAwardedRef.current = true;
            onEarnXP?.(25);
          }
          return 0;
        }
        return prev + 1;
      });
    }, 820);
    return () => window.clearInterval(timer);
  }, [playing, steps.length, onEarnXP]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const isSw = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040b18);
    scene.fog = new THREE.FogExp2(0x040b18, 0.025);

    const w = mount.clientWidth || 720;
    const h = mount.clientHeight || 460;
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 100);
    camera.position.set(6.8, 6.4, 7.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw && perfMode !== 'smooth',
      powerPreference: 'high-performance'
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x040b18, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
    keyLight.position.set(6, 10, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.9);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    // Cyber Circuit Floor Pedestal + Orbital Rim
    const floorTex = createCyberCityFloorTexture();
    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.1, 0.14, 64),
      [
        new THREE.MeshStandardMaterial({ color: 0x071226, metalness: 0.65, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: floorTex, roughness: 0.45, metalness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x071226, metalness: 0.65, roughness: 0.5 })
      ]
    );
    floorMesh.position.y = -0.08;
    scene.add(floorMesh);

    const floorRim = new THREE.Mesh(
      new THREE.TorusGeometry(6.82, 0.028, 10, 72),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.8 })
    );
    floorRim.rotation.x = Math.PI / 2;
    floorRim.position.y = 0;
    scene.add(floorRim);

    let pipeline: PostProcessPipeline | null = null;
    if (!isSw && perfMode !== 'smooth') {
      try {
        pipeline = createPostProcessingPipeline(renderer, scene, camera, {
          bloomIntensity: 0.42,
          luminanceThreshold: 0.8,
          enableSmaa: true
        });
        pipeline.setSize(w, h);
      } catch {
        pipeline = null;
      }
    }

    // Build 3D towers with neon EdgesGeometry wireframe trim + rooftop caps + Troika labels
    const count = mode === 'segtree' ? 15 : 25;
    const towerGeo = new THREE.BoxGeometry(0.72, 1, 0.72);
    const towerEdgeGeo = new THREE.EdgesGeometry(towerGeo);
    const capGeo = new THREE.BoxGeometry(0.76, 0.06, 0.76);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
    const towers: {
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      edgeMat: THREE.LineBasicMaterial;
      cap: THREE.Mesh;
      lbl: ReturnType<typeof createTroikaLabel>;
    }[] = [];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.15,
        metalness: 0.48,
        roughness: 0.22,
        clearcoat: 0.9
      });
      const mesh = new THREE.Mesh(towerGeo, mat);
      const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
      mesh.add(new THREE.LineSegments(towerEdgeGeo, edgeMat));
      const cap = new THREE.Mesh(capGeo, capMat);

      let tx = 0;
      let tz = 0;
      if (mode === 'segtree') {
        const level = Math.floor(Math.log2(i + 1));
        const posInLevel = i - (Math.pow(2, level) - 1);
        const levelWidth = Math.pow(2, level);
        const spacing = 8.4 / levelWidth;
        tx = (posInLevel - (levelWidth - 1) / 2) * spacing;
        tz = (level - 1.5) * 1.9;
      } else {
        const r = Math.floor(i / 5);
        const c = i % 5;
        tx = (c - 2) * 1.25;
        tz = (r - 2) * 1.25;
      }
      mesh.position.set(tx, 0.5, tz);
      cap.position.set(tx, 1.0, tz);

      const lbl = createTroikaLabel({
        text: '',
        position: [tx, 1.3, tz],
        fontSize: 0.22,
        color: 0xe2e8f0
      });
      lbl.visible = false;

      scene.add(mesh, cap, lbl);
      towers.push({ mesh, mat, edgeMat, cap, lbl });
    }

    // Optimal Path Orb traversing pathCells
    const pathOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.6 })
    );
    pathOrb.visible = false;
    scene.add(pathOrb);

    // Pro & Balanced: Active Node Neon Halo Ring + Rising Cyber-Data Particles
    let activeHalo: THREE.Mesh | null = null;
    let activeHaloOuter: THREE.Mesh | null = null;
    let dataParticles: THREE.Points | null = null;
    let particlePosArr: Float32Array | null = null;

    if (perfMode !== 'smooth') {
      const hGeo = new THREE.TorusGeometry(0.68, 0.035, 10, 48);
      const hMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: isUltra ? 0.9 : 0.65
      });
      activeHalo = new THREE.Mesh(hGeo, hMat);
      activeHalo.rotation.x = Math.PI / 2;
      scene.add(activeHalo);

      if (isUltra) {
        const hGeo2 = new THREE.TorusGeometry(0.95, 0.022, 10, 48);
        const hMat2 = new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.55
        });
        activeHaloOuter = new THREE.Mesh(hGeo2, hMat2);
        activeHaloOuter.rotation.x = Math.PI / 2;
        scene.add(activeHaloOuter);
      }

      const pCount = isUltra ? 200 : 80;
      particlePosArr = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        particlePosArr[i * 3] = (Math.random() - 0.5) * 11;
        particlePosArr[i * 3 + 1] = Math.random() * 5.5;
        particlePosArr[i * 3 + 2] = (Math.random() - 0.5) * 11;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(particlePosArr, 3));
      const pMat = new THREE.PointsMaterial({
        color: isUltra ? 0x38bdf8 : 0x10b981,
        size: isUltra ? 0.12 : 0.08,
        transparent: true,
        opacity: isUltra ? 0.8 : 0.45
      });
      dataParticles = new THREE.Points(pGeo, pMat);
      scene.add(dataParticles);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.08;
    controls.autoRotate = isUltra;
    controls.autoRotateSpeed = 0.6;
    controls.target.set(0, 1.0, 0);

    const ro = new ResizeObserver(() => {
      if (!mount) return;
      const nw = mount.clientWidth || 720;
      const nh = mount.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      pipeline?.setSize(nw, nh);
    });
    ro.observe(mount);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const s = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (s === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      if (typeof document !== 'undefined' && document.hidden) {
        clock.getDelta();
        if (isSw) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, clock.getDelta());
      const st = stepRef.current;
      const isOverflow = overflowRef.current;
      const t = clock.elapsedTime;

      floorRim.rotation.z = t * 0.1;

      for (let i = 0; i < towers.length; i++) {
        const { mesh, mat, edgeMat, cap, lbl } = towers[i];
        const targetH = Math.max(0.22, st.heights[i] ?? 0.6) * (isOverflow && i % 3 === 0 ? 1.45 : 1.0);
        mesh.scale.y = THREE.MathUtils.damp(mesh.scale.y, targetH, 8, dt);
        mesh.position.y = mesh.scale.y / 2;
        cap.position.y = mesh.scale.y + 0.03;

        const isActive = st.activeCells.includes(i);
        const isPath = st.pathCells.includes(i);
        const isVisited = st.visitedCells.includes(i);

        let lblCol = 0x94a3b8;
        if (isOverflow && isActive) {
          mat.color.setHex(0xf43f5e);
          mat.emissive.setHex(0xf43f5e);
          mat.emissiveIntensity = 0.9 + Math.sin(t * 14) * 0.4;
          edgeMat.color.setHex(0xfda4af);
          lblCol = 0xfda4af;
        } else if (isPath) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = 0.85;
          edgeMat.color.setHex(0xfef08a);
          lblCol = 0xfef08a;
        } else if (isActive) {
          mat.color.setHex(0x22d3ee);
          mat.emissive.setHex(0x06b6d4);
          mat.emissiveIntensity = 0.95;
          edgeMat.color.setHex(0xa5f3fc);
          lblCol = 0xa5f3fc;
        } else if (isVisited) {
          mat.color.setHex(0x10b981);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.42;
          edgeMat.color.setHex(0x6ee7b7);
          lblCol = 0x6ee7b7;
        } else {
          mat.color.setHex(0x1e293b);
          mat.emissive.setHex(0x0ea5e9);
          mat.emissiveIntensity = 0.12;
          edgeMat.color.setHex(0x38bdf8);
        }

        const rawStr = String(st.rawValues[i] ?? '');
        const showLbl = isActive || isPath || (mode === 'segtree' && i < 7);
        lbl.visible = showLbl;
        if (showLbl) {
          lbl.position.set(mesh.position.x, mesh.scale.y + 0.34, mesh.position.z);
          if (lbl.userData.lastColor !== lblCol) {
            lbl.color = lblCol;
            lbl.userData.lastColor = lblCol;
          }
          if (lbl.userData.lastText !== rawStr) {
            lbl.text = rawStr;
            lbl.userData.lastText = rawStr;
            lbl.sync();
          }
        }
      }

      // Optimal path traversal orb when pathCells >= 2
      if (st.pathCells.length >= 2 && mode !== 'segtree') {
        const segCount = st.pathCells.length - 1;
        const cycle = (t * 1.8) % segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(cycle));
        const frac = cycle - segIdx;
        const twA = towers[st.pathCells[segIdx]];
        const twB = towers[st.pathCells[segIdx + 1]];
        if (twA && twB) {
          pathOrb.visible = true;
          pathOrb.position.set(
            THREE.MathUtils.lerp(twA.mesh.position.x, twB.mesh.position.x, frac),
            THREE.MathUtils.lerp(twA.mesh.scale.y + 0.45, twB.mesh.scale.y + 0.45, frac),
            THREE.MathUtils.lerp(twA.mesh.position.z, twB.mesh.position.z, frac)
          );
        }
      } else {
        pathOrb.visible = false;
      }

      if (activeHalo && st.activeCells.length > 0) {
        const activeIdx = st.activeCells[0];
        const targetTower = towers[activeIdx];
        if (targetTower) {
          activeHalo.position.x += (targetTower.mesh.position.x - activeHalo.position.x) * 0.18;
          activeHalo.position.y += (targetTower.mesh.scale.y + 0.25 - activeHalo.position.y) * 0.18;
          activeHalo.position.z += (targetTower.mesh.position.z - activeHalo.position.z) * 0.18;
          activeHalo.rotation.z = t * (isUltra ? 2.4 : 1.2);
          activeHalo.scale.setScalar(1 + Math.sin(t * 5) * 0.1);
          if (activeHaloOuter) {
            activeHaloOuter.position.copy(activeHalo.position);
            activeHaloOuter.position.y -= 0.12;
            activeHaloOuter.rotation.z = -t * 1.8;
            activeHaloOuter.scale.setScalar(1 + Math.cos(t * 4) * 0.14);
          }
        }
      }
      if (dataParticles && particlePosArr) {
        const speed = isOverflow ? 2.8 : isUltra ? 1.15 : 0.65;
        for (let i = 0; i < particlePosArr.length; i += 3) {
          particlePosArr[i + 1] += dt * speed;
          if (particlePosArr[i + 1] > 5.8) {
            particlePosArr[i + 1] = 0.1;
          }
        }
        (dataParticles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      controls.update();
      updateBillboardLabels(scene, camera);
      if (pipeline) pipeline.render(dt);
      else renderer.render(scene, camera);

      if (isSw) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSw) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      pipeline?.dispose();
      floorTex?.dispose();
      scene.traverse((obj) => {
        if (obj.userData?.isBillboardLabel && typeof (obj as any).dispose === 'function') {
          (obj as any).dispose();
          return;
        }
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [mode, perfMode]);

  const complexityLabel =
    mode === 'dijkstra'
      ? 'O((V + E) log V)'
      : mode === 'dp2d'
      ? 'O(N × M)'
      : 'O(log N) / truy vấn';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] bg-[#040b18] p-3 flex flex-col gap-3 overflow-y-auto'
          : 'space-y-3'
      }
    >
      {/* Top Cyber Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-500/25 bg-[#061121] p-3 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('dijkstra')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              mode === 'dijkstra' ? 'bg-sky-500 text-slate-950' : 'bg-[#020710] border border-cyan-500/20 text-slate-200 hover:border-cyan-400/50'
            }`}
          >
            Dijkstra 3D (Đường đi ngắn nhất)
          </button>
          <button
            type="button"
            onClick={() => setMode('dp2d')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              mode === 'dp2d' ? 'bg-emerald-500 text-slate-950' : 'bg-[#020710] border border-cyan-500/20 text-slate-200 hover:border-emerald-400/50'
            }`}
          >
            Quy Hoạch Động DP 2D
          </button>
          <button
            type="button"
            onClick={() => setMode('segtree')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              mode === 'segtree' ? 'bg-violet-500 text-white' : 'bg-[#020710] border border-cyan-500/20 text-slate-200 hover:border-violet-400/50'
            }`}
          >
            Cây Phân Đoạn (Segment Tree 3D)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSimulateOverflow((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
              simulateOverflow
                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                : 'border-cyan-500/25 bg-[#020710] text-slate-300 hover:text-white'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {simulateOverflow ? 'Đang quá tải TLE!' : 'Quá tải / TLE'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl bg-[#020710] border border-cyan-500/25 px-2 text-xs font-bold text-slate-200 cursor-pointer"
            title="Bước trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 cursor-pointer"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Tạm dừng' : 'Chạy'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => (s + 1) % steps.length);
            }}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl bg-[#020710] border border-cyan-500/25 px-2 text-xs font-bold text-slate-200 cursor-pointer"
            title="Bước tiếp theo"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl bg-[#020710] border border-cyan-500/25 px-2 text-xs font-bold text-slate-200 cursor-pointer"
            title="Chạy lại"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <SimFullscreenButton
            isFullscreen={isFullscreen}
            onToggle={() => setIsFullscreen((v) => !v)}
            isEn={isEn}
          />
        </div>
      </div>

      {/* Custom INPUT_STREAM Bar */}
      <div className="rounded-2xl border border-cyan-500/25 bg-[#061121] p-3 text-xs text-slate-200 space-y-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-300">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>INPUT_STREAM · Tùy chỉnh dữ liệu thành phố 3D</span>
          </div>
          <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
            Bước {safeStepIdx + 1}/{steps.length} · {currentStep.summary}
          </span>
        </div>

        {mode !== 'segtree' ? (
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'dp2d' && (
              <div className="inline-flex rounded-lg bg-[#020710] border border-cyan-500/25 p-0.5">
                <button
                  type="button"
                  onClick={() => setDpObjective('max')}
                  className={`px-2 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    dpObjective === 'max' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Max Sum
                </button>
                <button
                  type="button"
                  onClick={() => setDpObjective('min')}
                  className={`px-2 py-1 rounded-md text-xs font-bold cursor-pointer ${
                    dpObjective === 'min' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Min Cost
                </button>
              </div>
            )}
            <label className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <span className="font-semibold text-cyan-200/85 shrink-0">Trọng số 5×5:</span>
              <input
                type="text"
                value={cityWeightsText}
                onChange={(e) => setCityWeightsText(e.target.value)}
                className={`w-full ${cyberInputCls}`}
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setCityWeightsText(
                  Array.from({ length: 25 }, () => Math.floor(Math.random() * 7) + 1).join(', ')
                )
              }
              className={`${cyberBtnCls} inline-flex items-center gap-1`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Ngẫu nhiên 5×5</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 flex-1 min-w-[180px]">
              <span className="font-semibold text-cyan-200/85 shrink-0">Mảng 8 số:</span>
              <input
                type="text"
                value={segArrText}
                onChange={(e) => setSegArrText(e.target.value)}
                className={`w-full ${cyberInputCls}`}
              />
            </label>
            <label className="flex items-center gap-1">
              <span className="text-cyan-200/85">L:</span>
              <input
                type="number"
                min={0}
                max={7}
                value={segQL}
                onChange={(e) => setSegQL(Math.max(0, Math.min(7, Number(e.target.value) || 0)))}
                className={`w-14 tabular-nums ${cyberInputCls}`}
              />
            </label>
            <label className="flex items-center gap-1">
              <span className="text-cyan-200/85">R:</span>
              <input
                type="number"
                min={0}
                max={7}
                value={segQR}
                onChange={(e) => setSegQR(Math.max(0, Math.min(7, Number(e.target.value) || 0)))}
                className={`w-14 tabular-nums ${cyberInputCls}`}
              />
            </label>
          </div>
        )}

        <input
          type="range"
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={safeStepIdx}
          onChange={(e) => {
            setPlaying(false);
            setStepIdx(Number(e.target.value));
          }}
          className="w-full accent-emerald-400 cursor-pointer"
        />
      </div>

      {/* 3D City Stage */}
      <div
        className={
          isFullscreen
            ? 'relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#040b18] flex flex-col flex-1 min-h-0'
            : 'relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#040b18] flex flex-col sm:block'
        }
      >
        <div className="relative sm:pointer-events-none sm:absolute sm:left-3 sm:top-3 z-10 w-full sm:w-auto sm:max-w-md sm:rounded-xl border-b sm:border border-cyan-500/30 bg-[#020710]/94 px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 font-bold text-cyan-300">
              <Cpu className="h-3.5 w-3.5 shrink-0" />
              {isEn ? '3D Algorithm Architecture City' : 'Thành Phố Thuật Toán 3D'}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
              {complexityLabel}
            </span>
          </div>
          <div className="mt-1.5 font-mono text-[11px] text-white">{currentStep.label}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
            <span className="text-cyan-300">■ Đang xét</span>
            <span className="text-emerald-400">■ Đã tính xong</span>
            <span className="text-amber-400">■ Đường tối ưu</span>
            <span className="text-rose-400">■ Nghẽn / TLE</span>
          </div>
        </div>

        <div
          ref={mountRef}
          className={
            isFullscreen
              ? 'flex-1 min-h-0 w-full cursor-grab active:cursor-grabbing touch-none'
              : 'h-[300px] sm:h-[400px] lg:h-[460px] w-full cursor-grab active:cursor-grabbing touch-none'
          }
        />
      </div>
    </div>
  );
};
