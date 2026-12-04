import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Camera,
  Car,
  Cpu,
  Eraser,
  Flag,
  Gamepad2,
  Pause,
  Play,
  Plus,
  Radar,
  RotateCcw,
  Sparkles,
  Target
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SimFullscreenButton, useSimFullscreen } from '../common/SimFullscreenShell';

interface AutonomousLidar3DLabProps {
  onEarnXP?: (xp: number) => void;
}

type TrackPreset = 'circuit' | 'maze' | 'dynamic' | 'custom';
type CameraPreset = 'orbit' | 'chase' | 'top';
type GradeMode = 'cap2' | 'cap3';

interface BoxObstacle {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  dynamic?: boolean;
  vx?: number;
  vz?: number;
  baseX?: number;
  baseZ?: number;
}

const ARENA_HALF = 16;

function createPresetObstacles(preset: TrackPreset): BoxObstacle[] {
  if (preset === 'circuit') {
    return [
      { x: 0, z: 0, w: 7, d: 2.2, h: 1.8 },
      { x: -7.5, z: -6.5, w: 2.6, d: 2.6, h: 2.2 },
      { x: 7.5, z: 6.5, w: 2.6, d: 2.6, h: 2.2 },
      { x: -8, z: 6, w: 2.2, d: 4.5, h: 1.7 },
      { x: 8, z: -6, w: 2.2, d: 4.5, h: 1.7 }
    ];
  }
  if (preset === 'maze') {
    return [
      { x: -6, z: -4, w: 2, d: 11, h: 2.0 },
      { x: 0, z: 4, w: 2, d: 11, h: 2.0 },
      { x: 6.5, z: -4.5, w: 2, d: 10.5, h: 2.0 },
      { x: 11, z: 5, w: 5.5, d: 1.8, h: 1.8 },
      { x: -11, z: 7, w: 5, d: 1.8, h: 1.8 }
    ];
  }
  if (preset === 'dynamic') {
    return [
      { x: -4.5, z: 0, w: 2.2, d: 2.2, h: 1.9, dynamic: true, vx: 0, vz: 3.4, baseX: -4.5, baseZ: 0 },
      { x: 4.5, z: 0, w: 2.2, d: 2.2, h: 1.9, dynamic: true, vx: 0, vz: -3.4, baseX: 4.5, baseZ: 0 },
      { x: 0, z: -5.5, w: 2.2, d: 2.2, h: 1.9, dynamic: true, vx: 3.8, vz: 0, baseX: 0, baseZ: -5.5 },
      { x: 0, z: 5.5, w: 2.2, d: 2.2, h: 1.9, dynamic: true, vx: -3.8, vz: 0, baseX: 0, baseZ: 5.5 }
    ];
  }
  return [
    { x: -3, z: -2, w: 2.4, d: 2.4, h: 1.8 },
    { x: 4, z: 3, w: 2.4, d: 2.4, h: 1.8 }
  ];
}

function rayIntersectAABB2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  maxDist: number,
  boxes: BoxObstacle[]
): number {
  let closest = maxDist;

  // Check arena walls (+/- ARENA_HALF)
  if (Math.abs(dx) > 1e-6) {
    const tRight = (ARENA_HALF - ox) / dx;
    if (tRight > 0 && tRight < closest) closest = tRight;
    const tLeft = (-ARENA_HALF - ox) / dx;
    if (tLeft > 0 && tLeft < closest) closest = tLeft;
  }
  if (Math.abs(dz) > 1e-6) {
    const tBottom = (ARENA_HALF - oz) / dz;
    if (tBottom > 0 && tBottom < closest) closest = tBottom;
    const tTop = (-ARENA_HALF - oz) / dz;
    if (tTop > 0 && tTop < closest) closest = tTop;
  }

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const minX = b.x - b.w / 2;
    const maxX = b.x + b.w / 2;
    const minZ = b.z - b.d / 2;
    const maxZ = b.z + b.d / 2;

    let tmin = 0;
    let tmax = closest;

    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) continue;
    } else {
      const invD = 1 / dx;
      let t1 = (minX - ox) * invD;
      let t2 = (maxX - ox) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) continue;
    } else {
      const invD = 1 / dz;
      let t1 = (minZ - oz) * invD;
      let t2 = (maxZ - oz) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin > 0 && tmin < closest) {
      closest = tmin;
    }
  }

  return closest;
}

export const AutonomousLidar3DLab: React.FC<AutonomousLidar3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [fullscreen, setFullscreen] = useState(false);
  useSimFullscreen(fullscreen, () => setFullscreen(false));

  const [trackPreset, setTrackPreset] = useState<TrackPreset>('circuit');
  const [gradeMode, setGradeMode] = useState<GradeMode>('cap2');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('orbit');
  const [running, setRunning] = useState(true);
  const [manualDrive, setManualDrive] = useState(false);
  const [placeMode, setPlaceMode] = useState(false);

  // Tunable AI & Sensor Parameters
  const [carSpeed, setCarSpeed] = useState(6.2);
  const [lidarRange, setLidarRange] = useState(11.5);
  const [lidarFovDeg, setLidarFovDeg] = useState(200);
  const [kpGain, setKpGain] = useState(1.65);
  const [goalWeight, setGoalWeight] = useState(0.95);

  // Live Telemetry State
  const [telemetry, setTelemetry] = useState({
    minDist: 10.0,
    steer: 0,
    goals: 0,
    collisions: 0,
    sectors: [1, 1, 1, 1, 1] // 5 normalized sector proximity [0..1]
  });

  // Mutable simulation ref
  const simRef = useRef({
    carX: -11.5,
    carZ: 9.5,
    yaw: -Math.PI / 4,
    speed: 0,
    steer: 0,
    goalX: 11.5,
    goalZ: -9.5,
    goals: 0,
    collisions: 0,
    t: 0,
    obstacles: createPresetObstacles('circuit'),
    keys: { up: false, down: false, left: false, right: false },
    scanReadings: new Array(25).fill(11.5) as number[]
  });

  // Parameter sync ref for animation loop
  const cfgRef = useRef({
    running,
    manualDrive,
    carSpeed,
    lidarRange,
    lidarFovDeg,
    kpGain,
    goalWeight,
    cameraPreset,
    placeMode
  });
  cfgRef.current = {
    running,
    manualDrive,
    carSpeed,
    lidarRange,
    lidarFovDeg,
    kpGain,
    goalWeight,
    cameraPreset,
    placeMode
  };

  // Sync obstacle meshes callback ref
  const rebuildObstaclesMeshRef = useRef<(() => void) | null>(null);

  const resetVehicle = useCallback((preset?: TrackPreset) => {
    const p = preset ?? trackPreset;
    simRef.current.carX = -11.5;
    simRef.current.carZ = 9.5;
    simRef.current.yaw = -Math.PI / 4;
    simRef.current.goalX = 11.5;
    simRef.current.goalZ = -9.5;
    simRef.current.collisions = 0;
    simRef.current.obstacles = createPresetObstacles(p);
    rebuildObstaclesMeshRef.current?.();
  }, [trackPreset]);

  const selectPreset = (p: TrackPreset) => {
    setTrackPreset(p);
    resetVehicle(p);
  };

  // Keyboard listener for manual WASD drive
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') simRef.current.keys.up = true;
      if (k === 's' || e.key === 'ArrowDown') simRef.current.keys.down = true;
      if (k === 'a' || e.key === 'ArrowLeft') simRef.current.keys.left = true;
      if (k === 'd' || e.key === 'ArrowRight') simRef.current.keys.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') simRef.current.keys.up = false;
      if (k === 's' || e.key === 'ArrowDown') simRef.current.keys.down = false;
      if (k === 'a' || e.key === 'ArrowLeft') simRef.current.keys.left = false;
      if (k === 'd' || e.key === 'ArrowRight') simRef.current.keys.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Main Three.js WebGL Stage
  useEffect(() => {
    const mount = stageMountRef.current;
    if (!mount) return;

    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(360, mount.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040916');
    scene.fog = new THREE.FogExp2('#040916', 0.015);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 22, 24);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minDistance = 8;
    controls.maxDistance = 48;

    // Lighting
    const hemi = new THREE.HemisphereLight('#7dd3fc', '#0f172a', 0.85);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight('#ffffff', 1.35);
    dir.position.set(14, 26, 12);
    dir.castShadow = true;
    scene.add(dir);

    // Arena Floor + Cyber Grid
    const floorGeo = new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#071123',
      roughness: 0.78,
      metalness: 0.18
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(ARENA_HALF * 2, 16, '#0284c7', '#1e293b');
    gridHelper.position.y = 0.02;
    scene.add(gridHelper);

    // Arena Outer Barrier Glow Walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.28,
      roughness: 0.4
    });
    const wallSpecs: Array<[number, number, number, number]> = [
      [0, ARENA_HALF + 0.3, ARENA_HALF * 2 + 1, 0.6],
      [0, -ARENA_HALF - 0.3, ARENA_HALF * 2 + 1, 0.6],
      [ARENA_HALF + 0.3, 0, 0.6, ARENA_HALF * 2],
      [-ARENA_HALF - 0.3, 0, 0.6, ARENA_HALF * 2]
    ];
    wallSpecs.forEach(([wx, wz, ww, wd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.9, wd), wallMat);
      m.position.set(wx, 0.45, wz);
      scene.add(m);
    });

    // Dynamic Obstacle Container Group
    const obstaclesGroup = new THREE.Group();
    scene.add(obstaclesGroup);
    const obstacleMeshes: THREE.Mesh[] = [];

    const staticObsMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: '#0284c7',
      emissiveIntensity: 0.22,
      roughness: 0.45,
      metalness: 0.35
    });
    const dynObsMat = new THREE.MeshStandardMaterial({
      color: '#7c2d12',
      emissive: '#f97316',
      emissiveIntensity: 0.5,
      roughness: 0.35
    });

    const rebuildObstacles = () => {
      while (obstaclesGroup.children.length > 0) {
        const ch = obstaclesGroup.children[0] as THREE.Mesh;
        ch.geometry.dispose();
        obstaclesGroup.remove(ch);
      }
      obstacleMeshes.length = 0;
      simRef.current.obstacles.forEach((b) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, b.h, b.d),
          b.dynamic ? dynObsMat : staticObsMat
        );
        mesh.position.set(b.x, b.h / 2, b.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // Subtle glowing top rim
        const edges = new THREE.EdgesGeometry(mesh.geometry);
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: b.dynamic ? '#fb923c' : '#38bdf8', transparent: true, opacity: 0.65 })
        );
        mesh.add(line);

        obstaclesGroup.add(mesh);
        obstacleMeshes.push(mesh);
      });
    };
    rebuildObstaclesMeshRef.current = rebuildObstacles;
    rebuildObstacles();

    // Target Goal Beacon
    const goalGroup = new THREE.Group();
    const goalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 12, 32),
      new THREE.MeshBasicMaterial({ color: '#10b981' })
    );
    goalRing.rotation.x = Math.PI / 2;
    goalRing.position.y = 0.12;
    const goalPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 3.2, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    goalPillar.position.y = 1.6;
    goalGroup.add(goalRing, goalPillar);
    scene.add(goalGroup);

    // Composite Autonomous Cyber Vehicle
    const carGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 2.3),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.65, roughness: 0.28 })
    );
    bodyMesh.position.y = 0.48;
    bodyMesh.castShadow = true;
    carGroup.add(bodyMesh);

    const canopyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.36, 1.15),
      new THREE.MeshStandardMaterial({
        color: '#0284c7',
        emissive: '#0ea5e9',
        emissiveIntensity: 0.42,
        roughness: 0.2
      })
    );
    canopyMesh.position.set(0, 0.85, -0.1);
    carGroup.add(canopyMesh);

    const lidarTurret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.85 })
    );
    lidarTurret.position.set(0, 1.14, 0.1);
    carGroup.add(lidarTurret);

    // Headlight glow strip at front (+Z in local car frame)
    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    frontStrip.position.set(0, 0.5, 1.16);
    carGroup.add(frontStrip);

    // 4 Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
    const wheels: THREE.Mesh[] = [];
    [
      [-0.75, 0.28, 0.72],
      [0.75, 0.28, 0.72],
      [-0.75, 0.28, -0.72],
      [0.75, 0.28, -0.72]
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      carGroup.add(w);
      wheels.push(w);
    });
    scene.add(carGroup);

    // LiDAR Ray Fan + Hit Points
    const RAY_COUNT = 25;
    const rayPositions = new Float32Array(RAY_COUNT * 2 * 3);
    const rayColors = new Float32Array(RAY_COUNT * 2 * 3);
    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute('position', new THREE.BufferAttribute(rayPositions, 3));
    rayGeo.setAttribute('color', new THREE.BufferAttribute(rayColors, 3));
    const rayLines = new THREE.LineSegments(
      rayGeo,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })
    );
    scene.add(rayLines);

    const hitPositions = new Float32Array(RAY_COUNT * 3);
    const hitColors = new Float32Array(RAY_COUNT * 3);
    const hitGeo = new THREE.BufferGeometry();
    hitGeo.setAttribute('position', new THREE.BufferAttribute(hitPositions, 3));
    hitGeo.setAttribute('color', new THREE.BufferAttribute(hitColors, 3));
    const hitPoints = new THREE.Points(
      hitGeo,
      new THREE.PointsMaterial({ size: 0.34, vertexColors: true })
    );
    scene.add(hitPoints);

    // Click on floor to add/remove custom blocks
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const onCanvasClick = (ev: MouseEvent) => {
      if (!cfgRef.current.placeMode) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(floorMesh);
      if (hits.length === 0) return;
      const pt = hits[0].point;
      if (Math.abs(pt.x) > ARENA_HALF - 1.5 || Math.abs(pt.z) > ARENA_HALF - 1.5) return;

      // Check if clicking near an existing obstacle -> remove it
      const existingIdx = simRef.current.obstacles.findIndex(
        (b) => Math.hypot(b.x - pt.x, b.z - pt.z) < Math.max(b.w, b.d) * 0.75
      );
      if (existingIdx !== -1) {
        simRef.current.obstacles.splice(existingIdx, 1);
      } else {
        simRef.current.obstacles.push({
          x: Number(pt.x.toFixed(1)),
          z: Number(pt.z.toFixed(1)),
          w: 2.2,
          d: 2.2,
          h: 1.8
        });
      }
      rebuildObstacles();
    };
    renderer.domElement.addEventListener('click', onCanvasClick);

    const onResize = () => {
      if (!mount) return;
      const nw = Math.max(320, mount.clientWidth);
      const nh = Math.max(360, mount.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    let lastTime = performance.now();
    let frameCount = 0;
    let raf = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const cfg = cfgRef.current;
      const s = simRef.current;

      if (cfg.running) {
        s.t += dt;

        // Move dynamic obstacles
        s.obstacles.forEach((ob, idx) => {
          if (ob.dynamic && ob.baseX !== undefined && ob.baseZ !== undefined) {
            ob.x = ob.baseX + Math.sin(s.t * 1.15 + idx) * (ob.vx ? 6.5 : 0);
            ob.z = ob.baseZ + Math.sin(s.t * 1.15 + idx) * (ob.vz ? 6.5 : 0);
            if (obstacleMeshes[idx]) {
              obstacleMeshes[idx].position.x = ob.x;
              obstacleMeshes[idx].position.z = ob.z;
            }
          }
        });

        // LiDAR Scan Raycast
        const fovRad = (cfg.lidarFovDeg * Math.PI) / 180;
        const startAng = s.yaw - fovRad / 2;
        const lidarOriginY = 1.14;
        let minDist = cfg.lidarRange;
        let leftClear = 0;
        let rightClear = 0;
        let centerClear = 0;

        for (let i = 0; i < RAY_COUNT; i++) {
          const frac = i / (RAY_COUNT - 1);
          const ang = startAng + frac * fovRad;
          // Car forward vector is (sin(yaw), cos(yaw)) so angle=0 points +Z
          const dx = Math.sin(ang);
          const dz = Math.cos(ang);
          const dist = rayIntersectAABB2D(s.carX, s.carZ, dx, dz, cfg.lidarRange, s.obstacles);
          s.scanReadings[i] = dist;
          if (dist < minDist) minDist = dist;

          if (frac < 0.38) rightClear += dist;
          else if (frac > 0.62) leftClear += dist;
          else centerClear += dist;

          // Update ray & hit geometry
          const hx = s.carX + dx * dist;
          const hz = s.carZ + dz * dist;

          const baseIdx = i * 6;
          rayPositions[baseIdx] = s.carX;
          rayPositions[baseIdx + 1] = lidarOriginY;
          rayPositions[baseIdx + 2] = s.carZ;
          rayPositions[baseIdx + 3] = hx;
          rayPositions[baseIdx + 4] = 0.65;
          rayPositions[baseIdx + 5] = hz;

          const dangerRatio = 1 - Math.min(1, dist / cfg.lidarRange);
          const rCol = dangerRatio > 0.65 ? 0.98 : dangerRatio > 0.35 ? 0.98 : 0.13;
          const gCol = dangerRatio > 0.65 ? 0.25 : dangerRatio > 0.35 ? 0.75 : 0.85;
          const bCol = dangerRatio > 0.65 ? 0.35 : dangerRatio > 0.35 ? 0.15 : 0.93;

          rayColors[baseIdx] = 0.13;
          rayColors[baseIdx + 1] = 0.83;
          rayColors[baseIdx + 2] = 0.93;
          rayColors[baseIdx + 3] = rCol;
          rayColors[baseIdx + 4] = gCol;
          rayColors[baseIdx + 5] = bCol;

          const pIdx = i * 3;
          hitPositions[pIdx] = hx;
          hitPositions[pIdx + 1] = 0.65;
          hitPositions[pIdx + 2] = hz;
          hitColors[pIdx] = rCol;
          hitColors[pIdx + 1] = gCol;
          hitColors[pIdx + 2] = bCol;
        }
        rayGeo.attributes.position.needsUpdate = true;
        rayGeo.attributes.color.needsUpdate = true;
        hitGeo.attributes.position.needsUpdate = true;
        hitGeo.attributes.color.needsUpdate = true;

        // Steering Control (Manual vs Autonomous Neural/PID)
        const nSide = Math.max(1, Math.floor(RAY_COUNT * 0.38));
        const nCenter = Math.max(1, RAY_COUNT - nSide * 2);
        const avgL = leftClear / nSide / cfg.lidarRange;
        const avgR = rightClear / nSide / cfg.lidarRange;
        const avgC = centerClear / nCenter / cfg.lidarRange;

        let targetSteer = 0;
        let throttle = cfg.carSpeed;

        if (cfg.manualDrive) {
          throttle = s.keys.up ? cfg.carSpeed : s.keys.down ? -cfg.carSpeed * 0.6 : 0;
          targetSteer = (s.keys.left ? 1 : 0) - (s.keys.right ? 1 : 0);
        } else {
          // Autonomous Steering: Obstacle repulsion + Goal attraction
          const toGoalX = s.goalX - s.carX;
          const toGoalZ = s.goalZ - s.carZ;
          const desiredYaw = Math.atan2(toGoalX, toGoalZ);
          let yawErr = desiredYaw - s.yaw;
          while (yawErr > Math.PI) yawErr -= Math.PI * 2;
          while (yawErr < -Math.PI) yawErr += Math.PI * 2;

          const avoidSteer = (avgL - avgR) * cfg.kpGain * 2.1;
          const emergencySteer = avgC < 0.38 ? (avgL >= avgR ? 1.45 : -1.45) : 0;
          const goalSteer = Math.sin(yawErr) * cfg.goalWeight * (avgC > 0.4 ? 1.0 : 0.2);

          targetSteer = Math.max(-2.4, Math.min(2.4, avoidSteer + emergencySteer + goalSteer));
          throttle = cfg.carSpeed * (0.45 + 0.55 * avgC);
        }

        s.steer += (targetSteer - s.steer) * Math.min(1, dt * 8);
        s.yaw += s.steer * dt * (throttle >= 0 ? 1 : -1);

        const nx = s.carX + Math.sin(s.yaw) * throttle * dt;
        const nz = s.carZ + Math.cos(s.yaw) * throttle * dt;

        // Collision check with arena walls & AABBs
        let hit = Math.abs(nx) > ARENA_HALF - 1.15 || Math.abs(nz) > ARENA_HALF - 1.15;
        if (!hit) {
          for (let i = 0; i < s.obstacles.length; i++) {
            const b = s.obstacles[i];
            if (Math.abs(nx - b.x) < b.w / 2 + 0.8 && Math.abs(nz - b.z) < b.d / 2 + 0.8) {
              hit = true;
              break;
            }
          }
        }

        if (hit) {
          s.collisions += 1;
          s.yaw += avgL >= avgR ? 0.95 : -0.95;
          s.carX -= Math.sin(s.yaw) * 0.45;
          s.carZ -= Math.cos(s.yaw) * 0.45;
        } else {
          s.carX = nx;
          s.carZ = nz;
        }

        // Check Goal Reached
        if (Math.hypot(s.goalX - s.carX, s.goalZ - s.carZ) < 1.85) {
          s.goals += 1;
          onEarnXP?.(15);
          // Pick next safe goal far from current car & obstacles
          for (let attempt = 0; attempt < 24; attempt++) {
            const gx = (Math.random() * 2 - 1) * (ARENA_HALF - 3);
            const gz = (Math.random() * 2 - 1) * (ARENA_HALF - 3);
            const clearObs = s.obstacles.every(
              (b) => Math.hypot(b.x - gx, b.z - gz) > Math.max(b.w, b.d) * 0.75 + 1.5
            );
            if (clearObs && Math.hypot(gx - s.carX, gz - s.carZ) > 9) {
              s.goalX = gx;
              s.goalZ = gz;
              break;
            }
          }
        }

        wheels.forEach((w) => {
          w.rotation.x += throttle * dt * 2.5;
        });

        // Periodic React telemetry + 2D Polar Radar draw
        frameCount++;
        if (frameCount % 3 === 0) {
          const sec = [0, 0, 0, 0, 0];
          const per = Math.floor(RAY_COUNT / 5);
          for (let k = 0; k < 5; k++) {
            let sum = 0;
            for (let j = 0; j < per; j++) {
              sum += s.scanReadings[k * per + j];
            }
            sec[k] = Number((sum / per / cfg.lidarRange).toFixed(2));
          }
          setTelemetry({
            minDist: Number(minDist.toFixed(2)),
            steer: Number(s.steer.toFixed(2)),
            goals: s.goals,
            collisions: s.collisions,
            sectors: sec
          });
        }
      }

      // Sync 3D meshes
      carGroup.position.set(s.carX, 0, s.carZ);
      carGroup.rotation.y = s.yaw;
      lidarTurret.rotation.y += dt * 9;
      goalGroup.position.set(s.goalX, 0, s.goalZ);
      goalRing.rotation.z += dt * 1.8;

      // Camera Preset Follow
      if (cfg.cameraPreset === 'chase') {
        const camDist = 7.5;
        const targetCamX = s.carX - Math.sin(s.yaw) * camDist;
        const targetCamZ = s.carZ - Math.cos(s.yaw) * camDist;
        camera.position.lerp(new THREE.Vector3(targetCamX, 4.8, targetCamZ), 0.12);
        controls.target.lerp(new THREE.Vector3(s.carX + Math.sin(s.yaw) * 2.5, 0.8, s.carZ + Math.cos(s.yaw) * 2.5), 0.15);
      } else if (cfg.cameraPreset === 'top') {
        camera.position.lerp(new THREE.Vector3(0, 34, 0.01), 0.12);
        controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.15);
      }

      // Draw 2D Polar Radar Canvas
      const rc = radarCanvasRef.current;
      if (rc) {
        const rctx = rc.getContext('2d');
        if (rctx) {
          const RW = rc.width;
          const RH = rc.height;
          const cx = RW / 2;
          const cy = RH * 0.62;
          const maxR = RH * 0.52;
          rctx.clearRect(0, 0, RW, RH);
          rctx.fillStyle = '#040a17';
          rctx.fillRect(0, 0, RW, RH);

          [0.33, 0.66, 1].forEach((rFrac) => {
            rctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
            rctx.lineWidth = 1;
            rctx.beginPath();
            rctx.arc(cx, cy, maxR * rFrac, 0, Math.PI * 2);
            rctx.stroke();
          });

          const fovRad = (cfg.lidarFovDeg * Math.PI) / 180;
          for (let i = 0; i < RAY_COUNT; i++) {
            const frac = i / (RAY_COUNT - 1);
            const relAng = -Math.PI / 2 - fovRad / 2 + frac * fovRad;
            const dNorm = Math.min(1, s.scanReadings[i] / cfg.lidarRange);
            const px = cx + Math.cos(relAng) * maxR * dNorm;
            const py = cy + Math.sin(relAng) * maxR * dNorm;
            rctx.strokeStyle = dNorm < 0.3 ? 'rgba(244,63,94,0.65)' : 'rgba(34,211,238,0.45)';
            rctx.lineWidth = 1.2;
            rctx.beginPath();
            rctx.moveTo(cx, cy);
            rctx.lineTo(px, py);
            rctx.stroke();
            rctx.fillStyle = dNorm < 0.3 ? '#fb7185' : '#34d399';
            rctx.beginPath();
            rctx.arc(px, py, 2.2, 0, Math.PI * 2);
            rctx.fill();
          }
          // Car dot
          rctx.fillStyle = '#fbbf24';
          rctx.beginPath();
          rctx.arc(cx, cy, 4, 0, Math.PI * 2);
          rctx.fill();
        }
      }

      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('click', onCanvasClick);
      controls.dispose();
      renderer.dispose();
    };
  }, [onEarnXP]);

  return (
    <div
      ref={containerRef}
      className={
        fullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] bg-slate-950 p-3 flex flex-col gap-2.5 overflow-y-auto'
          : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060c1b] p-3.5 space-y-3 shadow-sm'
      }
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-xs font-extrabold whitespace-nowrap shrink-0">
            <Radar className="w-3.5 h-3.5" />
            <span>{isEn ? 'Autonomous LiDAR 3D' : 'Xe Tự Hành & LiDAR 3D'}</span>
          </div>

          {/* Grade Level Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => setGradeMode('cap2')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                gradeMode === 'cap2'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isEn ? 'Middle School (Cấp 2)' : 'Cấp 2 · Cơ bản'}
            </button>
            <button
              type="button"
              onClick={() => setGradeMode('cap3')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                gradeMode === 'cap3'
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isEn ? 'High School (Neural/PID)' : 'Cấp 3 · Neural / PID'}
            </button>
          </div>
        </div>

        {/* Camera & Sim Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['orbit', 'chase', 'top'] as const).map((cam) => (
            <button
              key={cam}
              type="button"
              onClick={() => setCameraPreset(cam)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                cameraPreset === cam
                  ? 'bg-sky-500/20 border-sky-400 text-sky-700 dark:text-sky-200'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Camera className="w-3 h-3" />
              <span>{cam === 'orbit' ? '3D Tự do' : cam === 'chase' ? 'Theo xe' : 'Radar trên cao'}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{running ? 'Tạm dừng' : 'Chạy xe'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetVehicle()}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-400 cursor-pointer"
            title="Đặt lại vị trí xe"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <SimFullscreenButton
            isFullscreen={fullscreen}
            onToggle={() => setFullscreen((f) => !f)}
            isEn={isEn}
          />
        </div>
      </div>

      {/* Main Layout: 3D Stage + Telemetry/Control Sidebar */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3 ${fullscreen ? 'flex-1 min-h-0' : ''}`}>
        {/* 3D WebGL Arena */}
        <div className="lg:col-span-8 relative rounded-lg overflow-hidden border border-slate-800 bg-[#040916]">
          <div
            ref={stageMountRef}
            className={`w-full ${fullscreen ? 'h-[72vh]' : 'h-[430px] sm:h-[470px]'}`}
          />

          {/* Top-Left Live HUD Metrics */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            <div className="px-2.5 py-1 rounded bg-slate-950/85 border border-cyan-500/35 text-[11px] font-mono tabular-nums text-cyan-200">
              LiDAR Min: <strong className={telemetry.minDist < 2.2 ? 'text-rose-400' : 'text-emerald-400'}>{telemetry.minDist} m</strong>
            </div>
            <div className="px-2.5 py-1 rounded bg-slate-950/85 border border-emerald-500/35 text-[11px] font-mono tabular-nums text-emerald-300">
              <Flag className="w-3 h-3 inline mr-1" />
              Đích: <strong>{telemetry.goals}</strong>
            </div>
            <div className="px-2.5 py-1 rounded bg-slate-950/85 border border-rose-500/35 text-[11px] font-mono tabular-nums text-rose-300">
              Va chạm: <strong>{telemetry.collisions}</strong>
            </div>
          </div>

          {/* Bottom-Left Track Presets + Interactive Block Placer */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 bg-slate-950/85 border border-slate-800 rounded p-1">
              {(
                [
                  { id: 'circuit', label: 'Đường đua Số 8' },
                  { id: 'maze', label: 'Mê cung Đô thị' },
                  { id: 'dynamic', label: 'Vật cản Di động' },
                  { id: 'custom', label: 'Sa bàn Trống' }
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  className={`px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                    trackPreset === p.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaceMode((m) => !m)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  placeMode
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:border-amber-400'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{placeMode ? 'Đang đặt vật cản (Click sàn)' : 'Đặt/Xóa vật cản'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  simRef.current.obstacles = [];
                  rebuildObstaclesMeshRef.current?.();
                }}
                className="p-1.5 rounded bg-slate-950/90 border border-slate-700 text-slate-300 hover:text-rose-400 cursor-pointer"
                title="Xóa toàn bộ chướng ngại vật"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Control & Telemetry Deck */}
        <div className="lg:col-span-4 space-y-3">
          {/* Polar Radar Readout */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isEn ? 'Live 2D Polar LiDAR Scan' : 'Bản Đồ Quét Tia LiDAR 2D'}</span>
              </span>
              <span className="font-mono text-[10px] text-cyan-500 tabular-nums">
                Steer: {telemetry.steer > 0 ? '←' : telemetry.steer < 0 ? '→' : '↑'} {Math.abs(telemetry.steer).toFixed(2)}
              </span>
            </div>
            <canvas
              ref={radarCanvasRef}
              width={280}
              height={138}
              className="w-full h-[138px] rounded border border-slate-700/80 block"
            />
          </div>

          {/* Cấp 3: Live Neural / PID Decision Diagram */}
          {gradeMode === 'cap3' && (
            <div className="rounded-lg border border-indigo-400/35 bg-indigo-500/5 dark:bg-indigo-950/30 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300">
                <span className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Mạng Cảm Biến → Lái Neural / PID</span>
                </span>
                <span className="font-mono text-[10px]">5 Ray → Steer</span>
              </div>
              <svg viewBox="0 0 240 82" className="w-full h-20">
                {telemetry.sectors.map((val, idx) => {
                  const y1 = 10 + idx * 15;
                  const outY = telemetry.steer > 0.15 ? 24 : telemetry.steer < -0.15 ? 58 : 41;
                  return (
                    <g key={idx}>
                      <line
                        x1="28"
                        y1={y1}
                        x2="120"
                        y2={idx < 2 ? 22 : idx > 2 ? 60 : 41}
                        stroke={val < 0.35 ? '#f43f5e' : '#38bdf8'}
                        strokeOpacity={0.25 + (1 - val) * 0.7}
                        strokeWidth={1 + (1 - val) * 1.8}
                      />
                      <circle cx="24" cy={y1} r="4.5" fill={val < 0.35 ? '#fb7185' : '#22d3ee'} />
                      <line x1="120" y1={idx < 2 ? 22 : idx > 2 ? 60 : 41} x2="210" y2={outY} stroke="#a78bfa" strokeOpacity="0.45" strokeWidth="1.2" />
                    </g>
                  );
                })}
                {[22, 41, 60].map((hy, i) => (
                  <circle key={i} cx="120" cy={hy} r="6" fill="#1e293b" stroke="#818cf8" strokeWidth="1.8" />
                ))}
                {[
                  { y: 24, label: 'Trái', active: telemetry.steer > 0.15 },
                  { y: 41, label: 'Thẳng', active: Math.abs(telemetry.steer) <= 0.15 },
                  { y: 58, label: 'Phải', active: telemetry.steer < -0.15 }
                ].map((o) => (
                  <g key={o.label}>
                    <circle cx="206" cy={o.y} r="6" fill={o.active ? '#34d399' : '#0f172a'} stroke="#34d399" strokeWidth="1.5" />
                    <text x="216" y={o.y + 3} fill="#cbd5e1" fontSize="8" fontFamily="monospace">{o.label}</text>
                  </g>
                ))}
              </svg>
            </div>
          )}

          {/* Sensor & AI Sliders */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-800">
              <span className="font-extrabold flex items-center gap-1.5 text-slate-800 dark:text-white">
                <Car className="w-3.5 h-3.5 text-cyan-400" />
                <span>{manualDrive ? 'Chế độ Lái Tay (WASD)' : 'Tự Hành AI'}</span>
              </span>
              <button
                type="button"
                onClick={() => setManualDrive((m) => !m)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                  manualDrive
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                }`}
              >
                <Gamepad2 className="w-3 h-3" />
                <span>{manualDrive ? 'Bật lại AI' : 'Tự lái WASD'}</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-mono text-[11px] tabular-nums">
                <span>Tốc độ tối đa</span>
                <span className="font-bold text-cyan-500">{carSpeed.toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min={2.5}
                max={11}
                step={0.5}
                value={carSpeed}
                onChange={(e) => setCarSpeed(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-mono text-[11px] tabular-nums">
                <span>Góc quét LiDAR (FOV)</span>
                <span className="font-bold text-cyan-500">{lidarFovDeg}°</span>
              </div>
              <input
                type="range"
                min={90}
                max={300}
                step={10}
                value={lidarFovDeg}
                onChange={(e) => setLidarFovDeg(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between font-mono text-[11px] tabular-nums">
                <span>Tầm xa tia LiDAR</span>
                <span className="font-bold text-cyan-500">{lidarRange.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={5}
                max={16}
                step={0.5}
                value={lidarRange}
                onChange={(e) => setLidarRange(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>

            {gradeMode === 'cap3' && (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>Độ nhạy né vật cản (Kp)</span>
                    <span className="font-bold text-indigo-400">{kpGain.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3.2}
                    step={0.05}
                    value={kpGain}
                    onChange={(e) => setKpGain(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span>Trọng số bám Đích</span>
                    <span className="font-bold text-indigo-400">{goalWeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.05}
                    value={goalWeight}
                    onChange={(e) => setGoalWeight(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
              </>
            )}

            {manualDrive && (
              <div className="pt-1 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onPointerDown={() => (simRef.current.keys.up = true)}
                  onPointerUp={() => (simRef.current.keys.up = false)}
                  onPointerLeave={() => (simRef.current.keys.up = false)}
                  className="px-4 py-1 rounded bg-slate-800 text-white text-xs font-mono cursor-pointer"
                >
                  W / ↑
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => (simRef.current.keys.left = true)}
                    onPointerUp={() => (simRef.current.keys.left = false)}
                    onPointerLeave={() => (simRef.current.keys.left = false)}
                    className="px-3 py-1 rounded bg-slate-800 text-white text-xs font-mono cursor-pointer"
                  >
                    A / ←
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (simRef.current.keys.down = true)}
                    onPointerUp={() => (simRef.current.keys.down = false)}
                    onPointerLeave={() => (simRef.current.keys.down = false)}
                    className="px-3 py-1 rounded bg-slate-800 text-white text-xs font-mono cursor-pointer"
                  >
                    S / ↓
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => (simRef.current.keys.right = true)}
                    onPointerUp={() => (simRef.current.keys.right = false)}
                    onPointerLeave={() => (simRef.current.keys.right = false)}
                    className="px-3 py-1 rounded bg-slate-800 text-white text-xs font-mono cursor-pointer"
                  >
                    D / →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
