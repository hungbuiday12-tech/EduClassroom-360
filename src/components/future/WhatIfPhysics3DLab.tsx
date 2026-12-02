import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AlertTriangle, Atom, Camera, Orbit, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useBackgroundTheme } from '../../context/BackgroundContext';
import { MiniTelemetryChart, captureCanvasPng, exportRowsToCsv } from '../common/SimProToolkit';
import { SimFullscreenButton, useSimFullscreen } from '../common/SimFullscreenShell';
import { InlineNumericBox, NumericParamInput } from '../common/NumericParamInput';
import {
  applyRadialRingUVs,
  createPlanetTextureSet,
  createStarCoronaTexture,
  PlanetTextureSet,
} from './solar/proceduralSpaceTextures';

interface WhatIfPhysics3DLabProps {
  onEarnXP?: (xp: number) => void;
}

type PresetId = 'standard' | 'super_gravity' | 'inverse_cube' | 'slow_light_quantum';

interface SimParams {
  gravityMult: number;     // 0.2 .. 3.0
  distancePower: number;   // 1.4 .. 3.2 (real universe = 2.0)
  lightSpeedMult: number;  // 0.15 .. 2.0 (real = 1.0)
  planckMult: number;      // 0.0 .. 3.0 (macro quantum jitter)
  timeScale: number;       // 0.1 .. 4.0
}

const PRESETS: Record<PresetId, { labelVi: string; labelEn: string; params: SimParams }> = {
  standard: {
    labelVi: 'Vũ trụ Chuẩn (F ∝ 1/r²)',
    labelEn: 'Real Universe (F ∝ 1/r²)',
    params: { gravityMult: 1.0, distancePower: 2.0, lightSpeedMult: 1.0, planckMult: 0.0, timeScale: 1.0 },
  },
  super_gravity: {
    labelVi: 'Hấp dẫn Siêu cường (G × 2.5)',
    labelEn: 'Super Gravity (G × 2.5)',
    params: { gravityMult: 2.5, distancePower: 2.0, lightSpeedMult: 1.0, planckMult: 0.1, timeScale: 1.1 },
  },
  inverse_cube: {
    labelVi: 'Định luật 1/r³ (Quỹ đạo vỡ)',
    labelEn: 'Inverse-Cube 1/r³ (Unstable)',
    params: { gravityMult: 1.15, distancePower: 3.0, lightSpeedMult: 1.0, planckMult: 0.0, timeScale: 1.0 },
  },
  slow_light_quantum: {
    labelVi: 'Ánh sáng chậm & Lượng tử vĩ mô',
    labelEn: 'Slow Light & Macro Quantum',
    params: { gravityMult: 1.0, distancePower: 2.0, lightSpeedMult: 0.25, planckMult: 2.4, timeScale: 1.0 },
  },
};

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

function createFresnelAtmoMaterial(hexColor: number, intensity = 0.72): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, viewDir)), 2.8);
        gl_FragColor = vec4(uColor, fresnel * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export const WhatIfPhysics3DLab: React.FC<WhatIfPhysics3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const { perfMode } = useBackgroundTheme();
  const isEn = language === 'en';
  const isUltra = perfMode === 'ultra';

  const [preset, setPreset] = useState<PresetId>('standard');
  const [params, setParams] = useState<SimParams>(PRESETS.standard.params);
  const [running, setRunning] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [telemetry, setTelemetry] = useState({
    speed: 2.25,
    radius: 2.7,
    status: 'stable' as 'stable' | 'collapse' | 'escape' | 'quantum',
  });
  const [orbitLog, setOrbitLog] = useState<{ t: number; speed: number; radius: number }[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<SimParams>(params);
  const runningRef = useRef<boolean>(running);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const camPresetFnRef = useRef<((mode: 'iso' | 'top' | 'side') => void) | null>(null);
  const snapFnRef = useRef<(() => void) | null>(null);
  paramsRef.current = params;
  runningRef.current = running;
  autoOrbitRef.current = autoOrbit;

  const xpAwardedRef = useRef(false);

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    setParams(PRESETS[id].params);
    setResetTick((t) => t + 1);
    if (!xpAwardedRef.current && id !== 'standard') {
      xpAwardedRef.current = true;
      onEarnXP?.(25);
    }
  };

  const consequence = useMemo(() => {
    if (Math.abs(params.distancePower - 2.0) >= 0.45) {
      return isEn
        ? 'Bertrand’s Theorem broken! Closed stable orbits only exist for 1/r² (and Hooke’s r). With 1/r³, planets inevitably spiral into the star or escape into deep space.'
        : 'Định lý Bertrand bị phá vỡ! Quỹ đạo khép kín bền vững chỉ tồn tại khi lực tỉ lệ nghịch 1/r². Với 1/r³, hành tinh chắc chắn sẽ lao vào Mặt Trời hoặc văng mất vào không gian.';
    }
    if (params.gravityMult >= 2.0) {
      return isEn
        ? 'Extreme Gravity (G ≥ 2×): Stars burn fuel 10× faster, orbits shrink violently, and rocky planets suffer catastrophic tidal heating.'
        : 'Hấp dẫn siêu cường (G ≥ 2×): Ngôi sao đốt nhiên liệu nhanh gấp 10 lần, quỹ đạo bị kéo sập mạnh và các hành tinh đá bị nung chảy bởi lực thủy triều.';
    }
    if (params.planckMult >= 1.2 || params.lightSpeedMult <= 0.45) {
      return isEn
        ? 'Macroscopic Quantum & Slow Light: Relativistic Doppler rings warp spacetime around fast bodies, while large Planck constant h causes macroscopic position uncertainty (Heisenberg jitter).'
        : 'Lượng tử vĩ mô & Ánh sáng chậm: Nón ánh sáng tương đối tính bẻ cong mạnh quanh hành tinh, đồng thời hằng số Planck h lớn khiến ngay cả hành tinh cũng bị nhòe vị trí theo nguyên lý bất định Heisenberg.';
    }
    return isEn
      ? 'Real Universe Constants: Inverse-square gravity (1/r²) produces stable Keplerian ellipses, allowing planets to maintain habitable zones for billions of years.'
      : 'Hằng số Vũ trụ chuẩn: Lực hấp dẫn tỉ lệ 1/r² tạo ra quỹ đạo elip Kepler ổn định hàng tỷ năm, là điều kiện tiên quyết để hình thành sự sống.';
  }, [isEn, params]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const isSw = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030611);
    scene.fog = new THREE.FogExp2(0x030611, 0.018);

    const w = mount.clientWidth || 720;
    const h = mount.clientHeight || 460;
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 160);
    camera.position.set(0.6, 7.0, 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw && perfMode !== 'smooth',
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, perfMode === 'smooth' ? 1.15 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x090e1c, 0.55));
    const starLight = new THREE.PointLight(0xffdf9e, 7.5, 48, 0.45);
    scene.add(starLight);
    const rimFill = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimFill.position.set(-8, 6, -10);
    scene.add(rimFill);

    const disposablesGeo: THREE.BufferGeometry[] = [];
    const disposablesMat: THREE.Material[] = [];
    const disposablesTex: THREE.Texture[] = [];

    const registerTexSet = (ts: PlanetTextureSet) => {
      disposablesTex.push(ts.map);
      if (ts.bumpMap) disposablesTex.push(ts.bumpMap);
      if (ts.cloudMap) disposablesTex.push(ts.cloudMap);
      if (ts.ringMap) disposablesTex.push(ts.ringMap);
    };

    // 1. Dynamic Spacetime Gravity-Well Surface + Wireframe
    const wellSegs = perfMode === 'smooth' ? 28 : 44;
    const wellGeo = new THREE.PlaneGeometry(20, 20, wellSegs, wellSegs);
    wellGeo.rotateX(-Math.PI / 2);
    const baseGridPos = Float32Array.from(wellGeo.attributes.position.array);
    const wellWireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const wellSurfaceMat = new THREE.MeshBasicMaterial({
      color: 0x0c4a6e,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wellWireMesh = new THREE.Mesh(wellGeo, wellWireMat);
    const wellSurfaceMesh = new THREE.Mesh(wellGeo, wellSurfaceMat);
    wellWireMesh.position.y = -1.35;
    wellSurfaceMesh.position.y = -1.37;
    scene.add(wellSurfaceMesh, wellWireMesh);
    disposablesGeo.push(wellGeo);
    disposablesMat.push(wellWireMat, wellSurfaceMat);

    // Subtle concentric gravitational reference rings
    [2.7, 4.1, 5.5].forEach((rad, i) => {
      const refGeo = new THREE.RingGeometry(rad - 0.014, rad + 0.014, 96);
      refGeo.rotateX(-Math.PI / 2);
      const refMat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x38bdf8 : i === 1 ? 0x10b981 : 0xa855f7,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const refMesh = new THREE.Mesh(refGeo, refMat);
      scene.add(refMesh);
      disposablesGeo.push(refGeo);
      disposablesMat.push(refMat);
    });

    // 2. GLSL Animated Convective Plasma Central Star + Volumetric Corona Sprite
    const sunUniforms = { uTime: { value: 0 }, uHeat: { value: 1.0 } };
    const sunGeo = new THREE.SphereGeometry(0.95, 36, 28);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: sunUniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uHeat;
        varying vec3 vNormal;
        varying vec3 vPos;
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }
        void main() {
          float n1 = noise(vPos * 2.4 + vec3(uTime * 0.4, -uTime * 0.3, uTime * 0.35));
          float n2 = noise(vPos * 5.2 - vec3(uTime * 0.75));
          float plasma = clamp(n1 * 0.62 + n2 * 0.38, 0.0, 1.0);
          vec3 coolCol = mix(vec3(0.92, 0.25, 0.04), vec3(1.0, 0.9, 0.45), plasma);
          vec3 hotCol = mix(vec3(0.45, 0.72, 1.0), vec3(1.0, 0.98, 0.92), plasma);
          vec3 col = mix(coolCol, hotCol, clamp((uHeat - 1.0) * 0.45, 0.0, 0.85));
          float rim = 1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0)));
          col += vec3(1.0, 0.72, 0.28) * pow(rim, 2.0) * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    disposablesGeo.push(sunGeo);
    disposablesMat.push(sunMat);

    const coronaTex = createStarCoronaTexture();
    disposablesTex.push(coronaTex);
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coronaSprite = new THREE.Sprite(coronaMat);
    coronaSprite.scale.set(4.1, 4.1, 1);
    scene.add(coronaSprite);
    disposablesMat.push(coronaMat);

    // Optional magnetic prominence rings on Balanced / Ultra
    let coronaRing1: THREE.Mesh | null = null;
    let coronaRing2: THREE.Mesh | null = null;
    if (perfMode !== 'smooth') {
      const cGeo1 = new THREE.TorusGeometry(1.26, 0.024, 12, 72);
      const cMat1 = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: isUltra ? 0.62 : 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      coronaRing1 = new THREE.Mesh(cGeo1, cMat1);
      coronaRing1.rotation.x = Math.PI / 2.3;
      scene.add(coronaRing1);
      disposablesGeo.push(cGeo1);
      disposablesMat.push(cMat1);

      if (isUltra) {
        const cGeo2 = new THREE.TorusGeometry(1.52, 0.018, 12, 72);
        const cMat2 = new THREE.MeshBasicMaterial({
          color: 0xf472b6,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        coronaRing2 = new THREE.Mesh(cGeo2, cMat2);
        coronaRing2.rotation.x = -Math.PI / 3;
        coronaRing2.rotation.y = Math.PI / 5;
        scene.add(coronaRing2);
        disposablesGeo.push(cGeo2);
        disposablesMat.push(cMat2);
      }
    }

    // 3. Multi-Spectral Starfield Backdrop
    const starCount = isUltra ? 1100 : perfMode === 'balanced' ? 520 : 240;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xc7d2fe),
      new THREE.Color(0xfecdd3),
    ];
    for (let i = 0; i < starCount; i++) {
      const rad = 18 + Math.random() * 48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = rad * Math.cos(phi);
      starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      const c = palette[i % palette.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: isUltra ? 0.22 : 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);
    disposablesGeo.push(starGeo);
    disposablesMat.push(starMat);

    // 4. Relativistic Light-Cone Horizon Ring
    const coneGeo = new THREE.TorusGeometry(2.15, 0.032, 14, 72);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lightRing = new THREE.Mesh(coneGeo, coneMat);
    lightRing.rotation.x = Math.PI / 2;
    scene.add(lightRing);
    disposablesGeo.push(coneGeo);
    disposablesMat.push(coneMat);

    // 5. Procedural Textured Planets + Clouds + Fresnel Rim + Moons + Rings + Quantum Shells + Velocity Vectors
    interface Body {
      holder: THREE.Group;
      planetMesh: THREE.Mesh;
      cloudMesh?: THREE.Mesh;
      moonPivot?: THREE.Group;
      quantumShell: THREE.Mesh;
      velArrow: THREE.ArrowHelper;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      initPos: THREE.Vector3;
      initVel: THREE.Vector3;
      trailGeo: THREE.BufferGeometry;
      trailLine: THREE.Line;
      trailPts: THREE.Vector3[];
    }

    const bodySpecs = [
      { id: 'habitable_ocean', r: 2.7, v: 2.25, size: 0.34, color: 0x38bdf8, hasMoon: true, hasRing: false },
      { id: 'rocky_ice', r: 4.1, v: 1.82, size: 0.39, color: 0x2dd4bf, hasMoon: false, hasRing: false },
      { id: 'gas_ringed', r: 5.5, v: 1.56, size: 0.31, color: 0xa855f7, hasMoon: false, hasRing: true },
    ] as const;

    const moonTexSet = createPlanetTextureSet('moon');
    registerTexSet(moonTexSet);

    const bodies: Body[] = bodySpecs.map((spec, idx) => {
      const texSet = createPlanetTextureSet(spec.id);
      registerTexSet(texSet);

      const holder = new THREE.Group();
      const geo = new THREE.SphereGeometry(spec.size, 32, 24);
      const mat = new THREE.MeshStandardMaterial({
        map: texSet.map,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.025,
        roughness: spec.id === 'habitable_ocean' ? 0.45 : 0.65,
        metalness: 0.08,
      });
      const planetMesh = new THREE.Mesh(geo, mat);
      planetMesh.rotation.z = 0.25;
      holder.add(planetMesh);
      disposablesGeo.push(geo);
      disposablesMat.push(mat);

      // Atmospheric Fresnel Rim
      const atmoGeo = new THREE.SphereGeometry(spec.size * 1.12, 24, 18);
      const atmoMat = createFresnelAtmoMaterial(spec.color, 0.78);
      const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
      holder.add(atmoMesh);
      disposablesGeo.push(atmoGeo);
      disposablesMat.push(atmoMat);

      let cloudMesh: THREE.Mesh | undefined;
      if (texSet.cloudMap) {
        const cGeo = new THREE.SphereGeometry(spec.size * 1.035, 28, 20);
        const cMat = new THREE.MeshStandardMaterial({
          map: texSet.cloudMap,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        cloudMesh = new THREE.Mesh(cGeo, cMat);
        holder.add(cloudMesh);
        disposablesGeo.push(cGeo);
        disposablesMat.push(cMat);
      }

      if (spec.hasRing && texSet.ringMap) {
        const innerR = spec.size * 1.38;
        const outerR = spec.size * 2.25;
        const rGeo = applyRadialRingUVs(new THREE.RingGeometry(innerR, outerR, 64), innerR, outerR);
        rGeo.rotateX(-Math.PI / 2);
        const rMat = new THREE.MeshStandardMaterial({
          map: texSet.ringMap,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.4,
          depthWrite: false,
        });
        const rMesh = new THREE.Mesh(rGeo, rMat);
        rMesh.rotation.z = 0.38;
        holder.add(rMesh);
        disposablesGeo.push(rGeo);
        disposablesMat.push(rMat);
      }

      let moonPivot: THREE.Group | undefined;
      if (spec.hasMoon) {
        moonPivot = new THREE.Group();
        const mGeo = new THREE.SphereGeometry(0.09, 16, 12);
        const mMat = new THREE.MeshStandardMaterial({
          map: moonTexSet.map,
          bumpMap: moonTexSet.bumpMap,
          bumpScale: 0.015,
          roughness: 0.88,
        });
        const mMesh = new THREE.Mesh(mGeo, mMat);
        mMesh.position.set(spec.size + 0.32, 0.04, 0);
        moonPivot.add(mMesh);
        holder.add(moonPivot);
        disposablesGeo.push(mGeo);
        disposablesMat.push(mMat);
      }

      // Macroscopic Quantum Wavefunction Uncertainty Ghost Shell
      const qGeo = new THREE.SphereGeometry(spec.size * 1.45, 20, 14);
      const qMat = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        wireframe: true,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const quantumShell = new THREE.Mesh(qGeo, qMat);
      holder.add(quantumShell);
      disposablesGeo.push(qGeo);
      disposablesMat.push(qMat);

      // Velocity vector tangent arrow
      const velArrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(),
        0.7,
        spec.color,
        0.18,
        0.11
      );
      scene.add(velArrow);

      const angle = idx * 2.1;
      const initPos = new THREE.Vector3(Math.cos(angle) * spec.r, 0, Math.sin(angle) * spec.r);
      const initVel = new THREE.Vector3(-Math.sin(angle) * spec.v, 0, Math.cos(angle) * spec.v);
      holder.position.copy(initPos);
      scene.add(holder);

      const trailGeo = new THREE.BufferGeometry();
      const trailMat = new THREE.LineBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.72,
      });
      disposablesGeo.push(trailGeo);
      disposablesMat.push(trailMat);
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      scene.add(trailLine);

      return {
        holder,
        planetMesh,
        cloudMesh,
        moonPivot,
        quantumShell,
        velArrow,
        pos: initPos.clone(),
        vel: initVel.clone(),
        initPos,
        initVel,
        trailGeo,
        trailLine,
        trailPts: [initPos.clone()],
      };
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.8;
    controls.maxDistance = 26;

    camPresetFnRef.current = (mode) => {
      if (mode === 'top') {
        camera.position.set(0.01, 14.2, 0.8);
      } else if (mode === 'side') {
        camera.position.set(12.2, 1.8, 0.2);
      } else {
        camera.position.set(0.6, 7.0, 10.6);
      }
      controls.target.set(0, 0, 0);
      controls.update();
    };
    snapFnRef.current = () => {
      renderer.render(scene, camera);
      captureCanvasPng(renderer.domElement, `synapse-whatif-${preset}`);
    };

    const ro = new ResizeObserver(() => {
      if (!mount) return;
      const nw = mount.clientWidth || 720;
      const nh = mount.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(mount);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let telemetryTimer = 0;
    const _acc = new THREE.Vector3();
    const _vNorm = new THREE.Vector3();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const rawDt = Math.min(0.04, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const p = paramsRef.current;
      const dt = rawDt * p.timeScale;

      sunUniforms.uTime.value = elapsed;
      sunUniforms.uHeat.value = p.gravityMult;
      sunMesh.rotation.y += rawDt * 0.35;

      const coronaScale = 3.85 + p.gravityMult * 0.35 + Math.sin(elapsed * 2.5) * 0.14;
      coronaSprite.scale.set(coronaScale, coronaScale, 1);

      if (coronaRing1) {
        coronaRing1.rotation.z += rawDt * (isUltra ? 0.9 : 0.45);
        coronaRing1.scale.setScalar(1 + Math.sin(elapsed * 2.4) * (isUltra ? 0.07 : 0.03));
      }
      if (coronaRing2) {
        coronaRing2.rotation.z -= rawDt * 1.15;
        coronaRing2.rotation.y += rawDt * 0.35;
      }
      starPoints.rotation.y += rawDt * (isUltra ? 0.035 : 0.015);

      // Update live gravitational funnel curvature on grid vertices
      const wAttr = wellGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wAttr.count; i++) {
        const bx = baseGridPos[i * 3];
        const bz = baseGridPos[i * 3 + 2];
        const r = Math.max(1.05, Math.hypot(bx, bz));
        const depth = -p.gravityMult * (3.2 / Math.pow(r, Math.max(0.65, p.distancePower - 0.65)));
        wAttr.setY(i, THREE.MathUtils.clamp(depth, -4.6, 1.2));
      }
      wAttr.needsUpdate = true;
      wellWireMat.color.setHex(
        Math.abs(p.distancePower - 2.0) > 0.45 ? 0xf59e0b : p.gravityMult > 1.8 ? 0xf43f5e : 0x38bdf8
      );

      // Relativistic light-cone ring
      const ringScale = Math.max(0.5, Math.min(2.6, 1.0 / Math.max(0.25, p.lightSpeedMult)));
      lightRing.scale.setScalar(THREE.MathUtils.lerp(lightRing.scale.x, ringScale, 0.08));
      coneMat.color.setHex(p.lightSpeedMult < 0.5 ? 0xf43f5e : 0x38bdf8);

      if (runningRef.current) {
        const GM = 13.8 * p.gravityMult;
        for (const b of bodies) {
          const r = Math.max(0.75, b.pos.length());
          const accMag = GM / Math.pow(r, p.distancePower);
          _acc.copy(b.pos).normalize().multiplyScalar(-accMag);

          if (p.lightSpeedMult < 0.9) {
            const v2 = b.vel.lengthSq();
            const c2 = Math.pow(4.2 * p.lightSpeedMult, 2);
            const gammaBoost = 1 + Math.min(2.5, v2 / Math.max(0.5, c2));
            _acc.multiplyScalar(gammaBoost);
          }

          b.vel.addScaledVector(_acc, dt);
          b.pos.addScaledVector(b.vel, dt);

          if (b.pos.length() < 0.95 || b.pos.length() > 14) {
            b.pos.copy(b.initPos);
            b.vel.copy(b.initVel);
            b.trailPts = [b.pos.clone()];
          }

          const jitter = p.planckMult * 0.14;
          b.holder.position.set(
            b.pos.x + (Math.random() - 0.5) * jitter,
            b.pos.y + (Math.random() - 0.5) * jitter,
            b.pos.z + (Math.random() - 0.5) * jitter
          );
          b.planetMesh.rotation.y += rawDt * 1.1;
          if (b.cloudMesh) b.cloudMesh.rotation.y += rawDt * 1.45;
          if (b.moonPivot) b.moonPivot.rotation.y += rawDt * 2.4;

          // Macroscopic quantum probability cloud visibility
          const qMat = b.quantumShell.material as THREE.MeshBasicMaterial;
          if (p.planckMult > 0.15) {
            qMat.opacity = Math.min(0.45, p.planckMult * 0.15);
            const qScale = 1 + p.planckMult * 0.35 + Math.sin(elapsed * 8 + b.pos.x) * 0.08;
            b.quantumShell.scale.setScalar(qScale);
            b.quantumShell.rotation.y += rawDt * 2.5;
          } else {
            qMat.opacity = 0;
          }

          // Update tangent velocity arrow
          const vMag = b.vel.length();
          if (vMag > 0.05) {
            _vNorm.copy(b.vel).divideScalar(vMag);
            b.velArrow.position.copy(b.holder.position);
            b.velArrow.setDirection(_vNorm);
            b.velArrow.setLength(THREE.MathUtils.clamp(vMag * 0.36, 0.35, 1.35), 0.16, 0.1);
          }

          b.trailPts.push(b.pos.clone());
          if (b.trailPts.length > 110) b.trailPts.shift();
          b.trailGeo.setFromPoints(b.trailPts);
        }

        telemetryTimer += rawDt;
        if (telemetryTimer > 0.25) {
          telemetryTimer = 0;
          const b0 = bodies[0];
          const r0 = b0.pos.length();
          const v0 = b0.vel.length();
          const status =
            p.planckMult >= 1.2
              ? 'quantum'
              : r0 < 1.65
              ? 'collapse'
              : r0 > 7.5
              ? 'escape'
              : 'stable';
          setTelemetry({ speed: +v0.toFixed(2), radius: +r0.toFixed(2), status });
          setOrbitLog((prev) => [
            ...prev.slice(-47),
            { t: Number(clock.elapsedTime.toFixed(1)), speed: +v0.toFixed(2), radius: +r0.toFixed(2) },
          ]);
        }
      }

      if (autoOrbitRef.current) {
        const ang = rawDt * 0.32;
        const cx = camera.position.x - controls.target.x;
        const cz = camera.position.z - controls.target.z;
        camera.position.x = controls.target.x + cx * Math.cos(ang) - cz * Math.sin(ang);
        camera.position.z = controls.target.z + cx * Math.sin(ang) + cz * Math.cos(ang);
      }

      controls.update();
      renderer.render(scene, camera);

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
      bodies.forEach((b) => b.velArrow.dispose());
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [resetTick, perfMode]);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] bg-[#040712] p-3 flex flex-col gap-3 overflow-hidden'
          : 'space-y-4 pb-12'
      }
    >
      {/* Preset & Playback Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/92 p-3 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => applyPreset(id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                preset === id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {isEn ? PRESETS[id].labelEn : PRESETS[id].labelVi}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 p-1 text-[11px] font-mono">
            {([0.25, 0.5, 1, 2] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setParams((p) => ({ ...p, timeScale: sp }))}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                  Math.abs(params.timeScale - sp) < 0.05 ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                {sp}x
              </button>
            ))}
            <InlineNumericBox
              value={params.timeScale}
              min={0.1}
              max={4.0}
              step={0.1}
              precision={2}
              suffix="x"
              ariaLabel="Time Scale"
              onChange={(val) => setParams((p) => ({ ...p, timeScale: val }))}
              className="ml-0.5 border-slate-600 bg-slate-950"
            />
          </div>
          <button
            type="button"
            onClick={() => setAutoOrbit((o) => !o)}
            className={`min-h-[38px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
              autoOrbit
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Orbit' : 'Tự xoay'}</span>
          </button>
          <button
            type="button"
            onClick={() => snapFnRef.current?.()}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-sky-300 hover:border-sky-400 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? (isEn ? 'Pause' : 'Tạm dừng') : isEn ? 'Resume' : 'Chạy tiếp'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOrbitLog([]);
              setResetTick((t) => t + 1);
            }}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isEn ? 'Reset' : 'Đặt lại'}
          </button>
          <SimFullscreenButton
            isFullscreen={isFullscreen}
            onToggle={() => setIsFullscreen((v) => !v)}
            isEn={isEn}
          />
        </div>
      </div>

      {/* Main 3D Stage + Constant Control Panel */}
      <div
        className={
          isFullscreen
            ? 'grid grid-cols-1 gap-3 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden'
            : 'grid grid-cols-1 gap-4 lg:grid-cols-12'
        }
      >
        {/* 3D Viewport */}
        <div className={isFullscreen ? 'lg:col-span-8 flex flex-col gap-3 min-h-0 h-full' : 'lg:col-span-8 space-y-3'}>
          <div
            className={
              isFullscreen
                ? 'relative overflow-hidden rounded-2xl border border-slate-800 bg-[#030611] flex flex-col flex-1 min-h-0'
                : 'relative overflow-hidden rounded-2xl border border-slate-800 bg-[#030611] flex flex-col sm:block'
            }
          >
            {/* Telemetry HUD */}
            <div className="relative sm:pointer-events-none sm:absolute sm:left-3 sm:top-3 z-10 sm:rounded-xl border-b sm:border border-slate-700/80 bg-slate-950/92 px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                <Orbit className="h-3.5 w-3.5 shrink-0" />
                <span>What-If Physics Sandbox 3D</span>
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-300">
                F = G·M·m / r^{params.distancePower.toFixed(2)} · G = {params.gravityMult.toFixed(2)}× · c = {params.lightSpeedMult.toFixed(2)}c
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
                <span className="text-slate-400">v = {telemetry.speed} km/s</span>
                <span className="text-slate-400">r = {telemetry.radius} AU</span>
                <span
                  className={`font-bold ${
                    telemetry.status === 'stable'
                      ? 'text-emerald-400'
                      : telemetry.status === 'quantum'
                      ? 'text-violet-400'
                      : 'text-rose-400'
                  }`}
                >
                  {telemetry.status === 'stable'
                    ? isEn ? 'Stable' : 'Ổn định'
                    : telemetry.status === 'quantum'
                    ? isEn ? 'Quantum Chaos' : 'Hỗn loạn lượng tử'
                    : telemetry.status === 'collapse'
                    ? isEn ? 'Orbital Collapse!' : 'Sụp đổ quỹ đạo!'
                    : isEn ? 'Cosmic Escape!' : 'Thoát ly vũ trụ!'}
                </span>
              </div>
            </div>

            {/* Camera Angle Presets Top-Right */}
            <div className="hidden sm:flex items-center gap-1 absolute right-3 top-3 z-10">
              {(['iso', 'top', 'side'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => camPresetFnRef.current?.(m)}
                  className="px-2 py-1 rounded-md bg-slate-950/90 border border-slate-700 hover:border-sky-400 text-[10px] font-mono font-bold uppercase text-slate-200 cursor-pointer"
                >
                  {m}
                </button>
              ))}
            </div>

            <div
              ref={mountRef}
              className={
                isFullscreen
                  ? 'flex-1 min-h-0 w-full cursor-grab active:cursor-grabbing touch-none'
                  : 'h-[320px] sm:h-[420px] lg:h-[470px] w-full cursor-grab active:cursor-grabbing touch-none'
              }
            />
          </div>

          <MiniTelemetryChart
            title={isEn ? 'Live Orbital Kinematics Telemetry' : 'Dao động ký Quỹ đạo Thời gian thực'}
            darkSurface={true}
            height={86}
            onExportCsv={() =>
              exportRowsToCsv(
                `whatif-orbit-${preset}`,
                ['Time (s)', 'Speed (km/s)', 'Radius (AU)', 'G', 'Exponent n', 'c'],
                orbitLog.map((pt) => [
                  pt.t,
                  pt.speed,
                  pt.radius,
                  params.gravityMult,
                  params.distancePower,
                  params.lightSpeedMult,
                ])
              )
            }
            series={[
              { id: 'v', label: 'v', unit: 'km/s', color: '#38bdf8', values: orbitLog.map((d) => d.speed) },
              { id: 'r', label: 'r', unit: 'AU', color: '#fbbf24', values: orbitLog.map((d) => d.radius) },
            ]}
          />
        </div>

        {/* Direct Numeric Inputs + Sliders & Physical Analysis */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/92 p-4 lg:col-span-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Atom className="h-4 w-4 text-sky-400" />
                {isEn ? 'Break Natural Constants' : 'Phá vỡ Hằng số Tự nhiên'}
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {isEn ? 'Type or drag' : 'Nhập số / kéo'}
              </span>
            </div>

            <NumericParamInput
              label={isEn ? 'Gravity Constant (G)' : 'Hằng số Hấp dẫn (G)'}
              value={params.gravityMult}
              min={0.2}
              max={3.0}
              step={0.05}
              precision={2}
              unit="×"
              accentClassName="accent-sky-500"
              valueClassName="text-sky-300"
              onChange={(val) => setParams((p) => ({ ...p, gravityMult: val }))}
            />

            <NumericParamInput
              label={isEn ? 'Distance Power (1/rⁿ)' : 'Số mũ khoảng cách (1/rⁿ)'}
              value={params.distancePower}
              min={1.4}
              max={3.2}
              step={0.02}
              precision={2}
              accentClassName="accent-amber-500"
              valueClassName="text-amber-300"
              onChange={(val) => setParams((p) => ({ ...p, distancePower: val }))}
            />

            <NumericParamInput
              label={isEn ? 'Speed of Light (c)' : 'Tốc độ Ánh sáng (c)'}
              value={params.lightSpeedMult}
              min={0.15}
              max={2.0}
              step={0.05}
              precision={2}
              unit="c"
              accentClassName="accent-rose-500"
              valueClassName="text-rose-300"
              onChange={(val) => setParams((p) => ({ ...p, lightSpeedMult: val }))}
            />

            <NumericParamInput
              label={isEn ? 'Macro Planck Constant (h)' : 'Hằng số Planck vĩ mô (h)'}
              value={params.planckMult}
              min={0}
              max={3.0}
              step={0.1}
              precision={2}
              unit="×"
              accentClassName="accent-violet-500"
              valueClassName="text-violet-300"
              onChange={(val) => setParams((p) => ({ ...p, planckMult: val }))}
            />
          </div>

          {/* Scientific Consequence Box */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-300">
              {telemetry.status === 'stable' ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {isEn ? 'Physical Consequence' : 'Hệ quả Vật lí khi đổi định luật'}
            </div>
            {consequence}
          </div>
        </div>
      </div>
    </div>
  );
};
