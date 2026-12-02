import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Grid,
  Navigation,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useBackgroundTheme } from '../../context/BackgroundContext';
import {
  auToSceneDistance,
  computePlanetPosition,
  distanceAUAndLightMin,
  SOLAR_PLANETS,
  yearToJulianCenturies,
} from './solar/solarEphemeris';
import {
  applyRadialRingUVs,
  createNebulaGlowTexture,
  createPlanetTextureSet,
  createSoftStarTexture,
  createStarCoronaTexture,
  PlanetTextureSet,
} from './solar/proceduralSpaceTextures';
import { captureCanvasPng } from '../common/SimProToolkit';
import { SimFullscreenButton, useSimFullscreen } from '../common/SimFullscreenShell';
import { InlineNumericBox } from '../common/NumericParamInput';

interface SolarSystem3DLabProps {
  onEarnXP?: (xp: number) => void;
}

const _targetVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpScale = new THREE.Vector3();
const _velDir = new THREE.Vector3();
const _prevPos = new THREE.Vector3();
const _trailVec = new THREE.Vector3();
const _rockColor = new THREE.Color();

function createFresnelAtmoMat(hexColor: number, intensity = 0.72): THREE.ShaderMaterial {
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
        float rim = pow(1.0 - max(0.0, dot(vNormal, viewDir)), 2.7);
        gl_FragColor = vec4(uColor, rim * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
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

export const SolarSystem3DLab: React.FC<SolarSystem3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const { perfMode } = useBackgroundTheme();
  const isEn = language === 'en';
  const isUltra = perfMode === 'ultra';
  const mountRef = useRef<HTMLDivElement>(null);

  const [epochYear, setEpochYear] = useState<number>(2026);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeSpeed, setTimeSpeed] = useState<number>(1.5);
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [showOrbits, setShowOrbits] = useState<boolean>(true);
  const [showGravityWell, setShowGravityWell] = useState<boolean>(true);
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [showSaturnRings, setShowSaturnRings] = useState<boolean>(true);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [hohmannOpen, setHohmannOpen] = useState<boolean>(false);
  const [depPlanetId, setDepPlanetId] = useState<string>('earth');
  const [arrPlanetId, setArrPlanetId] = useState<string>('mars');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  const epochYearRef = useRef<number>(epochYear);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const timeSpeedRef = useRef<number>(timeSpeed);
  const selectedIdRef = useRef<string>(selectedId);
  const showOrbitsRef = useRef<boolean>(showOrbits);
  const showGravityWellRef = useRef<boolean>(showGravityWell);
  const showVectorsRef = useRef<boolean>(showVectors);
  const showSaturnRingsRef = useRef<boolean>(showSaturnRings);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const hohmannRef = useRef<{ open: boolean; dep: string; arr: string }>({
    open: hohmannOpen,
    dep: depPlanetId,
    arr: arrPlanetId,
  });
  const xpAwardedRef = useRef<boolean>(false);
  const snapFnRef = useRef<(() => void) | null>(null);
  const camPresetFnRef = useRef<((mode: 'iso' | 'top' | 'side' | 'sun') => void) | null>(null);

  epochYearRef.current = epochYear;
  isPlayingRef.current = isPlaying;
  timeSpeedRef.current = timeSpeed;
  selectedIdRef.current = selectedId;
  showOrbitsRef.current = showOrbits;
  showGravityWellRef.current = showGravityWell;
  showVectorsRef.current = showVectors;
  showSaturnRingsRef.current = showSaturnRings;
  autoOrbitRef.current = autoOrbit;
  hohmannRef.current = { open: hohmannOpen, dep: depPlanetId, arr: arrPlanetId };

  const cameraTweenRef = useRef<{
    mode: 'none' | 'planet' | 'preset';
    presetPos: THREE.Vector3;
    presetTarget: THREE.Vector3;
  }>({
    mode: 'none',
    presetPos: new THREE.Vector3(16, 13.5, 24),
    presetTarget: new THREE.Vector3(0, 0, 0),
  });

  useEffect(() => {
    if (!xpAwardedRef.current && onEarnXP) {
      xpAwardedRef.current = true;
      onEarnXP(40);
    }
  }, [onEarnXP]);

  const hohmannStats = useMemo(() => {
    const T = yearToJulianCenturies(epochYear);
    const p1 = SOLAR_PLANETS.find((p) => p.id === depPlanetId) || SOLAR_PLANETS[2];
    const p2 = SOLAR_PLANETS.find((p) => p.id === arrPlanetId) || SOLAR_PLANETS[3];
    const r1 = computePlanetPosition(p1, T).heliocentricAU;
    const r2 = computePlanetPosition(p2, T).heliocentricAU;
    const aTrans = (r1 + r2) / 2;
    const transferYears = 0.5 * Math.pow(aTrans, 1.5);
    const transferDays = transferYears * 365.25;
    const muSunKm = 29.78 * 29.78;
    const v1 = Math.sqrt(muSunKm / Math.max(0.2, r1));
    const v2 = Math.sqrt(muSunKm / Math.max(0.2, r2));
    const vTrans1 = Math.sqrt(muSunKm * (2 / Math.max(0.2, r1) - 1 / aTrans));
    const vTrans2 = Math.sqrt(muSunKm * (2 / Math.max(0.2, r2) - 1 / aTrans));
    const deltaV = Math.abs(vTrans1 - v1) + Math.abs(v2 - vTrans2);
    return { p1, p2, aTrans, transferDays, deltaV };
  }, [depPlanetId, arrPlanetId, epochYear]);

  const telemetry = useMemo(() => {
    const T = yearToJulianCenturies(epochYear);
    const earth = computePlanetPosition(
      SOLAR_PLANETS.find((p) => p.id === 'earth')!,
      T
    );
    const activeSpec =
      SOLAR_PLANETS.find((p) => p.id === selectedId) || SOLAR_PLANETS[2];
    const activePos = computePlanetPosition(activeSpec, T);
    const rel = distanceAUAndLightMin(activePos, earth);
    return {
      spec: activeSpec,
      heliocentricAU: activePos.heliocentricAU,
      earthAU: selectedId === 'earth' ? 0 : rel.au,
      lightMin: selectedId === 'earth' ? 0 : rel.lightMin,
      speedKmS: activePos.orbitalSpeedKmS,
    };
  }, [epochYear, selectedId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(380, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030612);
    scene.fog = new THREE.FogExp2(0x030612, 0.0028);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 480);
    camera.position.set(14.5, 13.8, 23.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && perfMode !== 'smooth',
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, perfMode === 'smooth' ? 1.15 : 1.75)
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.2;
    controls.maxDistance = 135;
    controls.addEventListener('start', () => {
      cameraTweenRef.current.mode = 'none';
    });

    camPresetFnRef.current = (mode) => {
      cameraTweenRef.current.presetTarget.set(0, 0, 0);
      if (mode === 'top') {
        cameraTweenRef.current.presetPos.set(0.05, 42, 3.2);
      } else if (mode === 'side') {
        cameraTweenRef.current.presetPos.set(34, 4.2, 0.4);
      } else if (mode === 'sun') {
        cameraTweenRef.current.presetPos.set(5.8, 3.4, 8.6);
      } else {
        cameraTweenRef.current.presetPos.set(14.5, 13.8, 23.5);
      }
      cameraTweenRef.current.mode = 'preset';
    };

    snapFnRef.current = () => {
      renderer.render(scene, camera);
      captureCanvasPng(renderer.domElement, `synapse-solar-${Math.round(epochYearRef.current)}`);
    };

    const disposablesGeo: THREE.BufferGeometry[] = [];
    const disposablesMat: THREE.Material[] = [];
    const disposablesTex: THREE.Texture[] = [];

    const registerTexSet = (ts: PlanetTextureSet) => {
      ts.map.anisotropy = maxAniso;
      disposablesTex.push(ts.map);
      if (ts.bumpMap) {
        ts.bumpMap.anisotropy = maxAniso;
        disposablesTex.push(ts.bumpMap);
      }
      if (ts.cloudMap) {
        ts.cloudMap.anisotropy = maxAniso;
        disposablesTex.push(ts.cloudMap);
      }
      if (ts.ringMap) {
        ts.ringMap.anisotropy = maxAniso;
        disposablesTex.push(ts.ringMap);
      }
    };

    // 1. Balanced 3-Point Space Lighting Rig (Warm Solar Key + Cool Cosmic Hemisphere + Cyan Rim)
    const sunPoint = new THREE.PointLight(0xffe5b4, 5.4, 300, 0.22);
    scene.add(sunPoint);
    scene.add(new THREE.HemisphereLight(0x7dd3fc, 0x070b18, 0.56));
    const cosmicRim = new THREE.DirectionalLight(0x38bdf8, 0.72);
    cosmicRim.position.set(-22, 14, -24);
    scene.add(cosmicRim);

    // 2. Dynamic Spacetime Gravity-Well Surface + Wireframe Grid (What-If Universe Signature)
    const wellSegs = perfMode === 'smooth' ? 40 : isUltra ? 72 : 56;
    const wellGeo = new THREE.PlaneGeometry(102, 102, wellSegs, wellSegs);
    wellGeo.rotateX(-Math.PI / 2);
    const baseWellPos = Float32Array.from(wellGeo.attributes.position.array);
    const wellWireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: isUltra ? 0.24 : 0.19,
      depthWrite: false,
    });
    const wellSurfaceMat = new THREE.MeshBasicMaterial({
      color: 0x0c4a6e,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wellWireMesh = new THREE.Mesh(wellGeo, wellWireMat);
    const wellSurfaceMesh = new THREE.Mesh(wellGeo, wellSurfaceMat);
    wellWireMesh.position.y = -2.1;
    wellSurfaceMesh.position.y = -2.14;
    const gravityWellGroup = new THREE.Group();
    gravityWellGroup.add(wellSurfaceMesh, wellWireMesh);
    disposablesGeo.push(wellGeo);
    disposablesMat.push(wellWireMat, wellSurfaceMat);

    // Concentric AU & Habitable Goldilocks Reference Rings
    const habitableAu = auToSceneDistance(1.0);
    [
      { r: habitableAu * 0.85, col: 0x10b981, op: 0.26, thick: 0.045 },
      { r: habitableAu * 1.18, col: 0x10b981, op: 0.22, thick: 0.045 },
      { r: auToSceneDistance(5.2), col: 0x38bdf8, op: 0.18, thick: 0.05 },
      { r: auToSceneDistance(19.2), col: 0xa855f7, op: 0.16, thick: 0.06 },
      { r: auToSceneDistance(30.1), col: 0x60a5fa, op: 0.15, thick: 0.06 },
    ].forEach((specRing) => {
      const rGeo = new THREE.RingGeometry(specRing.r - specRing.thick, specRing.r + specRing.thick, 128);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: specRing.col,
        transparent: true,
        opacity: specRing.op,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.position.y = -0.06;
      gravityWellGroup.add(mesh);
      disposablesGeo.push(rGeo);
      disposablesMat.push(rMat);
    });
    scene.add(gravityWellGroup);

    // 3. Upgraded GLSL Convective Plasma Sun + Chromosphere Shell + Volumetric Corona + Magnetic Prominence Rings
    const sunUniforms = { uTime: { value: 0 } };
    const sunGeo = new THREE.SphereGeometry(1.78, 48, 36);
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
          float n1 = noise(vPos * 2.1 + vec3(uTime * 0.42, -uTime * 0.28, uTime * 0.34));
          float n2 = noise(vPos * 4.8 - vec3(uTime * 0.72));
          float n3 = noise(vPos * 9.5 + vec3(0.0, uTime * 0.9, 0.0));
          float plasma = clamp(n1 * 0.55 + n2 * 0.3 + n3 * 0.15, 0.0, 1.0);
          vec3 spot = vec3(0.75, 0.18, 0.02);
          vec3 mid = vec3(0.99, 0.58, 0.08);
          vec3 hot = vec3(1.0, 0.96, 0.74);
          vec3 col = mix(spot, mid, smoothstep(0.18, 0.56, plasma));
          col = mix(col, hot, smoothstep(0.56, 0.92, plasma));
          float rim = 1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0)));
          col += vec3(1.0, 0.74, 0.28) * pow(rim, 1.85) * 0.78;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    disposablesGeo.push(sunGeo);
    disposablesMat.push(sunMat);

    // Solar Chromosphere Fresnel Shell
    const chromoGeo = new THREE.SphereGeometry(1.96, 36, 28);
    const chromoMat = createFresnelAtmoMat(0xfb923c, 0.95);
    const chromoMesh = new THREE.Mesh(chromoGeo, chromoMat);
    scene.add(chromoMesh);
    disposablesGeo.push(chromoGeo);
    disposablesMat.push(chromoMat);

    const coronaTex = createStarCoronaTexture();
    disposablesTex.push(coronaTex);
    const coronaInnerMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coronaInner = new THREE.Sprite(coronaInnerMat);
    coronaInner.scale.set(7.6, 7.6, 1);
    scene.add(coronaInner);

    const coronaOuterMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xf97316,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coronaOuter = new THREE.Sprite(coronaOuterMat);
    coronaOuter.scale.set(13.5, 13.5, 1);
    scene.add(coronaOuter);
    disposablesMat.push(coronaInnerMat, coronaOuterMat);

    // Magnetic Solar Prominence Torus Rings (What-If Physics Signature)
    let coronaRing1: THREE.Mesh | null = null;
    let coronaRing2: THREE.Mesh | null = null;
    if (perfMode !== 'smooth') {
      const cGeo1 = new THREE.TorusGeometry(2.34, 0.036, 12, 84);
      const cMat1 = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: isUltra ? 0.56 : 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      coronaRing1 = new THREE.Mesh(cGeo1, cMat1);
      coronaRing1.rotation.x = Math.PI / 2.25;
      scene.add(coronaRing1);
      disposablesGeo.push(cGeo1);
      disposablesMat.push(cMat1);

      if (isUltra) {
        const cGeo2 = new THREE.TorusGeometry(2.74, 0.026, 12, 84);
        const cMat2 = new THREE.MeshBasicMaterial({
          color: 0xf472b6,
          transparent: true,
          opacity: 0.42,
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

    // 4. Astronomical Soft-Glow Starfield + Deep Space Nebula Clouds
    const starTex = createSoftStarTexture();
    disposablesTex.push(starTex);
    const starCount = isUltra ? 2600 : perfMode === 'balanced' ? 1500 : 750;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starPal = [
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xc7d2fe),
      new THREE.Color(0xfecdd3),
      new THREE.Color(0xffffff),
    ];
    for (let i = 0; i < starCount; i++) {
      const inBand = i % 3 !== 0;
      const r = 105 + Math.random() * 175;
      const th = Math.random() * Math.PI * 2;
      const ph = inBand
        ? Math.PI / 2 + (Math.random() - 0.5) * 0.44
        : Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = starPal[i % starPal.length];
      const bright = 0.65 + (i % 7) * 0.05;
      starCol[i * 3] = c.r * bright;
      starCol[i * 3 + 1] = c.g * bright;
      starCol[i * 3 + 2] = c.b * bright;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: isUltra ? 1.05 : 0.85,
      map: starTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      alphaTest: 0.01,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposablesGeo.push(starGeo);
    disposablesMat.push(starMat);

    // Subtle Galactic Nebula Wisps along the outer skybox
    const nebCyanTex = createNebulaGlowTexture('rgba(56, 189, 248, 0.34)', 'rgba(30, 58, 138, 0.14)');
    const nebVioletTex = createNebulaGlowTexture('rgba(168, 85, 247, 0.28)', 'rgba(49, 46, 129, 0.12)');
    disposablesTex.push(nebCyanTex, nebVioletTex);
    const nebulaCount = perfMode === 'smooth' ? 8 : 16;
    for (let i = 0; i < nebulaCount; i++) {
      const ang = (i / nebulaCount) * Math.PI * 2;
      const dist = 115 + (i % 3) * 24;
      const nebMat = new THREE.SpriteMaterial({
        map: i % 2 === 0 ? nebCyanTex : nebVioletTex,
        transparent: true,
        opacity: isUltra ? 0.22 : 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const neb = new THREE.Sprite(nebMat);
      neb.position.set(
        Math.cos(ang) * dist,
        ((i % 5) - 2) * 8,
        Math.sin(ang) * dist
      );
      const sz = 46 + (i % 4) * 14;
      neb.scale.set(sz, sz * 0.72, 1);
      scene.add(neb);
      disposablesMat.push(nebMat);
    }

    // 5. Realistic Main Asteroid Belt (subtle shaded rock fragments with per-instance tinting)
    const asteroidCount = isUltra ? 480 : perfMode === 'balanced' ? 280 : 140;
    const asteroidGeo = new THREE.DodecahedronGeometry(0.042, 0);
    const asteroidMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.15,
    });
    const asteroidMesh = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
    const rockPalette = [0x64748b, 0x78716c, 0x94a3b8, 0x8a7968];
    const asteroidData = Array.from({ length: asteroidCount }, (_, i) => {
      _rockColor.setHex(rockPalette[i % rockPalette.length]);
      asteroidMesh.setColorAt(i, _rockColor);
      return {
        r: 13.7 + ((i * 37) % 100) / 100 * 3.5,
        angle: (i * 2.39996) % (Math.PI * 2),
        speed: 0.11 + ((i * 13) % 100) / 1200,
        y: (((i * 29) % 100) / 100 - 0.5) * 0.75,
        scale: 0.45 + ((i * 19) % 100) / 145,
        rot: i * 0.7,
      };
    });
    if (asteroidMesh.instanceColor) asteroidMesh.instanceColor.needsUpdate = true;
    asteroidMesh.frustumCulled = false;
    scene.add(asteroidMesh);
    disposablesGeo.push(asteroidGeo);
    disposablesMat.push(asteroidMat);

    // 6. Planets, Fixed-UV Rings, Moons, Fresnel Atmospheres, Tangent Vectors & Orbital Trails
    const moonTex = createPlanetTextureSet('moon');
    registerTexSet(moonTex);

    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);
    const vectorGroup = new THREE.Group();
    scene.add(vectorGroup);

    const TRAIL_LEN = 46;
    const planetNodes = new Map<
      string,
      {
        spec: (typeof SOLAR_PLANETS)[number];
        holder: THREE.Group;
        body: THREE.Mesh;
        clouds?: THREE.Mesh;
        ring?: THREE.Mesh;
        moonHolder?: THREE.Group;
        velArrow: THREE.ArrowHelper;
        trailGeo: THREE.BufferGeometry;
        trailLine: THREE.Line;
        trailPts: THREE.Vector3[];
        prevWorldPos: THREE.Vector3;
        massWeight: number;
      }
    >();

    const massWeightMap: Record<string, number> = {
      mercury: 0.12,
      venus: 0.35,
      earth: 0.42,
      mars: 0.18,
      jupiter: 1.55,
      saturn: 1.05,
      uranus: 0.62,
      neptune: 0.65,
    };

    for (const spec of SOLAR_PLANETS) {
      const texSet = createPlanetTextureSet(spec.id);
      registerTexSet(texSet);

      const holder = new THREE.Group();
      const bodyGeo = new THREE.SphereGeometry(spec.radiusScene, 44, 32);
      const bodyMat = new THREE.MeshPhysicalMaterial({
        map: texSet.map,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.032,
        roughness: spec.id === 'earth' ? 0.36 : spec.id === 'jupiter' || spec.id === 'saturn' ? 0.56 : 0.72,
        metalness: 0.06,
        clearcoat: spec.id === 'earth' || spec.id === 'uranus' || spec.id === 'neptune' ? 0.28 : 0.0,
        clearcoatRoughness: 0.45,
        envMapIntensity: 0.85,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.rotation.z = THREE.MathUtils.degToRad(spec.axialTiltDeg);
      holder.add(body);
      disposablesGeo.push(bodyGeo);
      disposablesMat.push(bodyMat);

      // Rotating cloud deck for Earth
      let clouds: THREE.Mesh | undefined;
      if (texSet.cloudMap) {
        const cloudGeo = new THREE.SphereGeometry(spec.radiusScene * 1.028, 36, 26);
        const cloudMat = new THREE.MeshStandardMaterial({
          map: texSet.cloudMap,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        });
        clouds = new THREE.Mesh(cloudGeo, cloudMat);
        clouds.rotation.z = body.rotation.z;
        holder.add(clouds);
        disposablesGeo.push(cloudGeo);
        disposablesMat.push(cloudMat);
      }

      // Atmospheric Fresnel Rim Glow
      if (['venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(spec.id)) {
        const atmoColor =
          spec.id === 'earth'
            ? 0x38bdf8
            : spec.id === 'mars'
            ? 0xfb923c
            : spec.id === 'venus'
            ? 0xfde047
            : spec.colorHex;
        const atmoGeo = new THREE.SphereGeometry(spec.radiusScene * 1.12, 32, 24);
        const atmoMat = createFresnelAtmoMat(atmoColor, spec.id === 'earth' ? 0.86 : 0.54);
        const atmo = new THREE.Mesh(atmoGeo, atmoMat);
        holder.add(atmo);
        disposablesGeo.push(atmoGeo);
        disposablesMat.push(atmoMat);
      }

      // Planetary Rings with Radial UVs (Saturn Cassini Division & Uranus Ice Rings)
      let ring: THREE.Mesh | undefined;
      if ((spec.hasRings || spec.id === 'uranus') && texSet.ringMap) {
        const innerR = spec.radiusScene * (spec.id === 'uranus' ? 1.45 : 1.32);
        const outerR = spec.radiusScene * (spec.id === 'uranus' ? 1.98 : 2.52);
        const ringGeo = applyRadialRingUVs(
          new THREE.RingGeometry(innerR, outerR, 96, 2),
          innerR,
          outerR
        );
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshStandardMaterial({
          map: texSet.ringMap,
          transparent: true,
          opacity: spec.id === 'uranus' ? 0.56 : 0.94,
          side: THREE.DoubleSide,
          roughness: 0.48,
          metalness: 0.05,
          depthWrite: false,
        });
        ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.z = THREE.MathUtils.degToRad(spec.axialTiltDeg);
        holder.add(ring);
        disposablesGeo.push(ringGeo);
        disposablesMat.push(ringMat);
      }

      // Moons + Subtle Moon Orbit Guide
      let moonHolder: THREE.Group | undefined;
      if (spec.hasMoon || spec.id === 'jupiter' || spec.id === 'saturn') {
        moonHolder = new THREE.Group();
        if (spec.hasMoon) {
          const moonDist = spec.radiusScene + 0.52;
          const mGeo = new THREE.SphereGeometry(0.135, 20, 16);
          const mMat = new THREE.MeshStandardMaterial({
            map: moonTex.map,
            bumpMap: moonTex.bumpMap,
            bumpScale: 0.015,
            roughness: 0.88,
          });
          const moon = new THREE.Mesh(mGeo, mMat);
          moon.position.x = moonDist;
          moonHolder.add(moon);
          disposablesGeo.push(mGeo);
          disposablesMat.push(mMat);

          const mOrbitGeo = new THREE.RingGeometry(moonDist - 0.012, moonDist + 0.012, 48);
          mOrbitGeo.rotateX(-Math.PI / 2);
          const mOrbitMat = new THREE.MeshBasicMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          moonHolder.add(new THREE.Mesh(mOrbitGeo, mOrbitMat));
          disposablesGeo.push(mOrbitGeo);
          disposablesMat.push(mOrbitMat);
        } else if (spec.id === 'jupiter') {
          const galileanColors = [0xfde047, 0xe2e8f0, 0xcbd5e1, 0x94a3b8];
          galileanColors.forEach((col, mIdx) => {
            const mGeo = new THREE.SphereGeometry(0.085 + (mIdx === 2 ? 0.032 : 0), 14, 12);
            const mMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 });
            const m = new THREE.Mesh(mGeo, mMat);
            const ang = mIdx * 1.65;
            const dist = spec.radiusScene + 0.46 + mIdx * 0.28;
            m.position.set(Math.cos(ang) * dist, (mIdx - 1.5) * 0.04, Math.sin(ang) * dist);
            moonHolder!.add(m);
            disposablesGeo.push(mGeo);
            disposablesMat.push(mMat);
          });
        } else if (spec.id === 'saturn') {
          const tGeo = new THREE.SphereGeometry(0.145, 16, 14);
          const tMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.62 });
          const titan = new THREE.Mesh(tGeo, tMat);
          titan.position.set(spec.radiusScene * 2.82, 0.14, 0);
          moonHolder.add(titan);
          disposablesGeo.push(tGeo);
          disposablesMat.push(tMat);
        }
        holder.add(moonHolder);
      }

      const initEp = computePlanetPosition(spec, yearToJulianCenturies(epochYearRef.current));
      holder.position.set(initEp.sceneX, initEp.sceneY, initEp.sceneZ);
      scene.add(holder);

      // Velocity Tangent Vector Arrow
      const velArrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 0, 1),
        holder.position,
        1.1,
        spec.colorHex,
        0.24,
        0.13
      );
      vectorGroup.add(velArrow);

      // Luminous Motion Wake Trail
      const trailPts: THREE.Vector3[] = [];
      const periodYears = spec.orbitalPeriodDays / 365.25;
      for (let tIdx = TRAIL_LEN - 1; tIdx >= 0; tIdx--) {
        const backYear = epochYearRef.current - (tIdx / TRAIL_LEN) * Math.min(periodYears * 0.14, 1.8);
        const tp = computePlanetPosition(spec, yearToJulianCenturies(backYear));
        trailPts.push(new THREE.Vector3(tp.sceneX, tp.sceneY, tp.sceneZ));
      }
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
      const trailMat = new THREE.LineBasicMaterial({
        color: spec.colorHex,
        transparent: true,
        opacity: 0.78,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      vectorGroup.add(trailLine);
      disposablesGeo.push(trailGeo);
      disposablesMat.push(trailMat);

      planetNodes.set(spec.id, {
        spec,
        holder,
        body,
        clouds,
        ring,
        moonHolder,
        velArrow,
        trailGeo,
        trailLine,
        trailPts,
        prevWorldPos: new THREE.Vector3(initEp.sceneX, initEp.sceneY, initEp.sceneZ),
        massWeight: massWeightMap[spec.id] ?? 0.3,
      });

      // Elliptical Kepler Orbit Path
      const pts: THREE.Vector3[] = [];
      const segs = 144;
      for (let s = 0; s <= segs; s++) {
        const yr = 2000 + (s / segs) * periodYears;
        const p = computePlanetPosition(spec, yearToJulianCenturies(yr));
        pts.push(new THREE.Vector3(p.sceneX, p.sceneY, p.sceneZ));
      }
      const oGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const oMat = new THREE.LineBasicMaterial({
        color: spec.colorHex,
        transparent: true,
        opacity: 0.4,
      });
      orbitGroup.add(new THREE.Line(oGeo, oMat));
      disposablesGeo.push(oGeo);
      disposablesMat.push(oMat);
    }

    // Selected Planet Holographic Target Reticle
    const reticleGroup = new THREE.Group();
    const retRing1Geo = new THREE.TorusGeometry(1.0, 0.025, 10, 48);
    retRing1Geo.rotateX(Math.PI / 2);
    const retRing1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const retRing2Geo = new THREE.TorusGeometry(1.18, 0.016, 10, 48);
    retRing2Geo.rotateX(Math.PI / 2);
    const retRing2Mat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ret1 = new THREE.Mesh(retRing1Geo, retRing1Mat);
    const ret2 = new THREE.Mesh(retRing2Geo, retRing2Mat);
    reticleGroup.add(ret1, ret2);
    scene.add(reticleGroup);
    disposablesGeo.push(retRing1Geo, retRing2Geo);
    disposablesMat.push(retRing1Mat, retRing2Mat);

    // 7. Halley's Comet (Eccentric inclined Keplerian orbit with dynamic solar-wind ion tail!)
    const cometGroup = new THREE.Group();
    const cometCoreGeo = new THREE.SphereGeometry(0.16, 16, 12);
    const cometCoreMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    const cometCore = new THREE.Mesh(cometCoreGeo, cometCoreMat);
    const cometComaMat = new THREE.SpriteMaterial({
      map: starTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cometComa = new THREE.Sprite(cometComaMat);
    cometComa.scale.set(1.3, 1.3, 1);
    const cometTailGeo = new THREE.ConeGeometry(0.24, 2.8, 12, 1, true);
    cometTailGeo.translate(0, 1.4, 0);
    cometTailGeo.rotateX(Math.PI / 2);
    const cometTailMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cometTail = new THREE.Mesh(cometTailGeo, cometTailMat);
    cometGroup.add(cometCore, cometComa, cometTail);
    scene.add(cometGroup);
    disposablesGeo.push(cometCoreGeo, cometTailGeo);
    disposablesMat.push(cometCoreMat, cometComaMat, cometTailMat);

    // 8. Live 3D Hohmann Transfer Ellipse & Composite Spacecraft Probe
    const HOHMANN_PTS = 96;
    const hohmannGeo = new THREE.BufferGeometry();
    hohmannGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((HOHMANN_PTS + 1) * 3), 3)
    );
    const hohmannMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 });
    const hohmannLine = new THREE.Line(hohmannGeo, hohmannMat);
    hohmannLine.frustumCulled = false;
    hohmannLine.visible = false;
    scene.add(hohmannLine);
    disposablesGeo.push(hohmannGeo);
    disposablesMat.push(hohmannMat);

    const probeGroup = new THREE.Group();
    const probeBusGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.34, 14);
    const probeBusMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.18, clearcoat: 0.6 });
    const probeBus = new THREE.Mesh(probeBusGeo, probeBusMat);
    const probeDishGeo = new THREE.ConeGeometry(0.24, 0.11, 18);
    const probeDishMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.22 });
    const probeDish = new THREE.Mesh(probeDishGeo, probeDishMat);
    probeDish.position.y = 0.21;
    const probePanelGeo = new THREE.BoxGeometry(1.05, 0.022, 0.22);
    const probePanelMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      metalness: 0.5,
      roughness: 0.2,
    });
    const probePanel = new THREE.Mesh(probePanelGeo, probePanelMat);
    const probeThrusterGeo = new THREE.ConeGeometry(0.09, 0.28, 12);
    const probeThrusterMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const probeThruster = new THREE.Mesh(probeThrusterGeo, probeThrusterMat);
    probeThruster.rotation.x = Math.PI;
    probeThruster.position.y = -0.28;
    probeGroup.add(probeBus, probeDish, probePanel, probeThruster);
    probeGroup.visible = false;
    scene.add(probeGroup);
    disposablesGeo.push(probeBusGeo, probeDishGeo, probePanelGeo, probeThrusterGeo);
    disposablesMat.push(probeBusMat, probeDishMat, probePanelMat, probeThrusterMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      sunUniforms.uTime.value = elapsed;
      sunMesh.rotation.y += dt * 0.14;

      const cPulse = 7.5 + Math.sin(elapsed * 2.2) * 0.35;
      coronaInner.scale.set(cPulse, cPulse, 1);
      coronaOuter.scale.set(13.2 + Math.sin(elapsed * 1.4) * 0.65, 13.2 + Math.sin(elapsed * 1.4) * 0.65, 1);

      if (coronaRing1) {
        coronaRing1.rotation.z += dt * (isUltra ? 0.65 : 0.38);
        coronaRing1.scale.setScalar(1 + Math.sin(elapsed * 2.1) * (isUltra ? 0.05 : 0.025));
      }
      if (coronaRing2) {
        coronaRing2.rotation.z -= dt * 0.85;
        coronaRing2.rotation.y += dt * 0.28;
      }
      stars.rotation.y += dt * (isUltra ? 0.01 : 0.005);

      if (isPlayingRef.current) {
        let nextY = epochYearRef.current + dt * timeSpeedRef.current;
        if (nextY > 2100) nextY = 1800;
        if (nextY < 1800) nextY = 2100;
        epochYearRef.current = nextY;
        setEpochYear(Number(nextY.toFixed(2)));
      }

      orbitGroup.visible = showOrbitsRef.current;
      gravityWellGroup.visible = showGravityWellRef.current;
      vectorGroup.visible = showVectorsRef.current;

      const T = yearToJulianCenturies(epochYearRef.current);

      for (const spec of SOLAR_PLANETS) {
        const node = planetNodes.get(spec.id);
        if (!node) continue;
        const pos = computePlanetPosition(spec, T);
        _prevPos.copy(node.prevWorldPos);
        node.holder.position.set(pos.sceneX, pos.sceneY, pos.sceneZ);
        node.prevWorldPos.set(pos.sceneX, pos.sceneY, pos.sceneZ);

        node.body.rotation.y += dt * 0.72;
        if (node.clouds) node.clouds.rotation.y += dt * 0.94;
        if (node.ring) node.ring.visible = showSaturnRingsRef.current;
        if (node.moonHolder) node.moonHolder.rotation.y += dt * 1.95;

        // Tangent velocity vector arrow
        if (showVectorsRef.current) {
          // Compute tiny future delta position for exact Keplerian tangent regardless of pause
          const dtFuture = computePlanetPosition(spec, yearToJulianCenturies(epochYearRef.current + 0.008));
          _velDir.set(
            dtFuture.sceneX - pos.sceneX,
            dtFuture.sceneY - pos.sceneY,
            dtFuture.sceneZ - pos.sceneZ
          );
          if (_velDir.lengthSq() > 1e-8) {
            _velDir.normalize();
            node.velArrow.position.copy(node.holder.position);
            node.velArrow.setDirection(_velDir);
            const arrowLen = THREE.MathUtils.clamp(0.75 + pos.orbitalSpeedKmS * 0.038, 0.85, 2.35);
            node.velArrow.setLength(arrowLen, 0.22, 0.12);
          }

          // Smooth orbital wake behind planet at current epoch
          const periodYears = spec.orbitalPeriodDays / 365.25;
          const tAttr = node.trailGeo.attributes.position as THREE.BufferAttribute;
          for (let ti = 0; ti < TRAIL_LEN; ti++) {
            const frac = 1 - ti / (TRAIL_LEN - 1);
            const pastYr = epochYearRef.current - frac * Math.min(periodYears * 0.14, 1.8);
            const pp = computePlanetPosition(spec, yearToJulianCenturies(pastYr));
            _trailVec.set(pp.sceneX, pp.sceneY, pp.sceneZ);
            tAttr.setXYZ(ti, _trailVec.x, _trailVec.y, _trailVec.z);
          }
          tAttr.needsUpdate = true;
        }
      }

      // Live Spacetime Gravity-Well Curvature (Sun central funnel + subtle planet wells)
      if (showGravityWellRef.current) {
        const wAttr = wellGeo.attributes.position as THREE.BufferAttribute;
        const jup = planetNodes.get('jupiter')?.holder.position;
        const sat = planetNodes.get('saturn')?.holder.position;
        const ear = planetNodes.get('earth')?.holder.position;

        for (let i = 0; i < wAttr.count; i++) {
          const bx = baseWellPos[i * 3];
          const bz = baseWellPos[i * 3 + 2];
          const rSun = Math.max(1.8, Math.hypot(bx, bz));
          let yDepth = -16.5 / Math.pow(rSun, 1.05);
          if (jup) {
            const dj = Math.hypot(bx - jup.x, bz - jup.z);
            yDepth -= 1.65 / (1 + dj * dj * 0.25);
          }
          if (sat) {
            const ds = Math.hypot(bx - sat.x, bz - sat.z);
            yDepth -= 1.15 / (1 + ds * ds * 0.28);
          }
          if (ear) {
            const de = Math.hypot(bx - ear.x, bz - ear.z);
            yDepth -= 0.45 / (1 + de * de * 0.65);
          }
          wAttr.setY(i, THREE.MathUtils.clamp(yDepth, -7.2, 0.4));
        }
        wAttr.needsUpdate = true;
      }

      // Halley's Comet (perihelion 1986.11, period ~75.3 years)
      const halleyPeriod = 75.32;
      const halleyM = ((epochYearRef.current - 1986.11) / halleyPeriod) * Math.PI * 2;
      const eH = 0.92;
      let E_h = halleyM + eH * Math.sin(halleyM);
      for (let iter = 0; iter < 5; iter++) {
        E_h -= (E_h - eH * Math.sin(E_h) - halleyM) / (1 - eH * Math.cos(E_h));
      }
      const xH = 17.8 * (Math.cos(E_h) - eH);
      const zH = 17.8 * Math.sqrt(1 - eH * eH) * Math.sin(E_h);
      const rH_au = Math.hypot(xH, zH);
      const scaleH = auToSceneDistance(rH_au) / Math.max(1e-4, rH_au);
      const cX = xH * scaleH;
      const cY = Math.sin(E_h) * 3.4;
      const cZ = zH * scaleH * 0.94;
      cometGroup.position.set(cX, cY, cZ);
      // Tail points anti-sunward & grows brighter near perihelion
      const antiSun = _tmpPos.set(cX, cY, cZ).normalize();
      cometTail.lookAt(cX + antiSun.x * 4, cY + antiSun.y * 4, cZ + antiSun.z * 4);
      const nearSun = THREE.MathUtils.clamp(1.6 - rH_au * 0.14, 0.18, 1.4);
      cometTail.scale.set(0.6 + nearSun * 0.45, 0.6 + nearSun * 0.45, nearSun * 1.15);
      cometTailMat.opacity = THREE.MathUtils.clamp(nearSun * 0.42, 0.08, 0.55);

      // Update Selected Planet Target Reticle
      const selNode = planetNodes.get(selectedIdRef.current);
      if (selNode) {
        reticleGroup.visible = true;
        reticleGroup.position.copy(selNode.holder.position);
        const rScale = selNode.spec.radiusScene * 1.48 + 0.18;
        reticleGroup.scale.setScalar(rScale);
        ret1.rotation.z = elapsed * 0.9;
        ret2.rotation.z = -elapsed * 0.65;
      } else {
        reticleGroup.visible = false;
      }

      // Animate Asteroid Belt
      for (let i = 0; i < asteroidCount; i++) {
        const ad = asteroidData[i];
        const a = ad.angle + elapsed * ad.speed;
        _tmpPos.set(Math.cos(a) * ad.r, ad.y, Math.sin(a) * ad.r);
        _tmpEuler.set(elapsed * 0.55 + ad.rot, elapsed * 0.35 + ad.rot, 0);
        _tmpQuat.setFromEuler(_tmpEuler);
        _tmpScale.setScalar(ad.scale);
        _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
        asteroidMesh.setMatrixAt(i, _tmpMat);
      }
      asteroidMesh.instanceMatrix.needsUpdate = true;

      // Update Hohmann transfer arc & animated composite spacecraft probe
      const hCfg = hohmannRef.current;
      if (hCfg.open) {
        const n1 = planetNodes.get(hCfg.dep);
        const n2 = planetNodes.get(hCfg.arr);
        if (n1 && n2) {
          hohmannLine.visible = true;
          probeGroup.visible = true;
          const r1 = Math.max(2.5, n1.holder.position.length());
          const r2 = Math.max(2.5, n2.holder.position.length());
          const baseAng = Math.atan2(n1.holder.position.z, n1.holder.position.x);
          const a = (r1 + r2) / 2;
          const c = Math.abs(r2 - r1) / 2;
          const e = c / Math.max(0.1, a);
          const dirSign = r2 >= r1 ? 1 : -1;
          const posAttr = hohmannGeo.attributes.position as THREE.BufferAttribute;

          for (let i = 0; i <= HOHMANN_PTS; i++) {
            const theta = (i / HOHMANN_PTS) * Math.PI;
            const rTheta = (a * (1 - e * e)) / (1 + dirSign * e * Math.cos(theta));
            const worldAng = baseAng + theta;
            posAttr.setXYZ(i, Math.cos(worldAng) * rTheta, 0.14, Math.sin(worldAng) * rTheta);
          }
          posAttr.needsUpdate = true;

          const uProbe = ((elapsed * 0.28) % 1) * Math.PI;
          const rProbe = (a * (1 - e * e)) / (1 + dirSign * e * Math.cos(uProbe));
          const pAng = baseAng + uProbe;
          probeGroup.position.set(Math.cos(pAng) * rProbe, 0.28, Math.sin(pAng) * rProbe);
          probeGroup.rotation.y = -pAng;
        }
      } else {
        hohmannLine.visible = false;
        probeGroup.visible = false;
      }

      // Exponential Damped Camera Transitions
      if (cameraTweenRef.current.mode === 'planet') {
        const activeNode = planetNodes.get(selectedIdRef.current);
        if (activeNode) {
          _targetVec.copy(activeNode.holder.position);
          const dampTarget = 1 - Math.exp(-6.5 * dt);
          controls.target.lerp(_targetVec, dampTarget);
          const pSpec = activeNode.spec;
          const dist = pSpec.radiusScene * 4.6 + 3.2;
          _camGoal.set(_targetVec.x + dist, _targetVec.y + dist * 0.52, _targetVec.z + dist);
          camera.position.lerp(_camGoal, 1 - Math.exp(-5.0 * dt));
          if (camera.position.distanceTo(_camGoal) < 0.08) {
            cameraTweenRef.current.mode = 'none';
          }
        }
      } else if (cameraTweenRef.current.mode === 'preset') {
        const dampCam = 1 - Math.exp(-5.5 * dt);
        controls.target.lerp(cameraTweenRef.current.presetTarget, dampCam);
        camera.position.lerp(cameraTweenRef.current.presetPos, dampCam);
        if (camera.position.distanceTo(cameraTweenRef.current.presetPos) < 0.12) {
          cameraTweenRef.current.mode = 'none';
        }
      } else if (autoOrbitRef.current) {
        const ang = dt * 0.18;
        const cx = camera.position.x - controls.target.x;
        const cz = camera.position.z - controls.target.z;
        camera.position.x = controls.target.x + cx * Math.cos(ang) - cz * Math.sin(ang);
        camera.position.z = controls.target.z + cx * Math.sin(ang) + cz * Math.cos(ang);
      }

      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(1, mountRef.current.clientWidth);
      const h = Math.max(380, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      planetNodes.forEach((n) => n.velArrow.dispose());
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [perfMode, isUltra]);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] overflow-hidden bg-[#030612] text-slate-100 select-none'
          : 'relative w-full h-[560px] sm:h-[680px] rounded-xl overflow-hidden border border-slate-800 bg-[#030612] text-slate-100 select-none'
      }
    >
      {/* Isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#030612]/90 text-xs font-mono text-sky-300">
          {isEn ? 'Restoring WebGL astronomical viewport…' : 'Đang khôi phục khung cảnh 3D…'}
        </div>
      )}

      {/* Top HUD: Ephemeris Telemetry (Left) + Camera Presets & Actions (Right) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-slate-700/80 px-3.5 py-2.5 max-w-[385px] shadow-xl">
          <div className="flex items-center justify-between gap-3 text-xs font-bold text-amber-300">
            <span className="flex items-center gap-1.5 truncate">
              <Orbit className="w-4 h-4 shrink-0 text-sky-400" />
              <span className="truncate">
                {isEn ? 'Kepler J2000 Ephemeris' : 'Hệ Mặt Trời Kepler J2000'}
              </span>
            </span>
            <span className="font-mono tabular-nums text-white bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded text-[11px] shrink-0">
              {epochYear.toFixed(1)}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-300 font-mono">
            <span className="font-sans font-semibold text-sky-300">
              {isEn ? telemetry.spec.nameEn : telemetry.spec.nameVi.split(' (')[0]}
            </span>
            <span className="text-slate-600">·</span>
            <span className="tabular-nums text-slate-400">
              {isEn ? 'Tilt' : 'Nghiêng'} {telemetry.spec.axialTiltDeg.toFixed(1)}°
            </span>
            <span className="text-slate-600">·</span>
            <span className="tabular-nums text-slate-400">
              T = {(telemetry.spec.orbitalPeriodDays / 365.25).toFixed(2)}y
            </span>
          </div>

          <div className="mt-2 pt-1.5 border-t border-slate-800/90 grid grid-cols-3 gap-2.5 text-[11px] font-mono tabular-nums text-slate-300">
            <div>
              <div className="text-[10px] font-sans text-slate-400">
                {isEn ? 'Sun Dist' : 'Cách Mặt Trời'}
              </div>
              <div className="font-bold text-sky-300">{telemetry.heliocentricAU.toFixed(3)} AU</div>
            </div>
            <div>
              <div className="text-[10px] font-sans text-slate-400">
                {isEn ? 'Light Time' : 'Ánh sáng'}
              </div>
              <div className="font-bold text-amber-300">{telemetry.lightMin.toFixed(1)} min</div>
            </div>
            <div>
              <div className="text-[10px] font-sans text-slate-400">
                {isEn ? 'Velocity' : 'Vận tốc'}
              </div>
              <div className="font-bold text-emerald-300">{telemetry.speedKmS.toFixed(1)} km/s</div>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {/* Camera Angle Presets (Matching What-If Space Sandbox) */}
            <div className="hidden sm:flex items-center gap-1 rounded-lg bg-slate-950/90 border border-slate-700/80 p-1">
              {(['iso', 'top', 'side', 'sun'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => camPresetFnRef.current?.(m)}
                  className="px-2 py-1 rounded text-[10px] font-mono font-bold uppercase text-slate-200 hover:bg-sky-500/20 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                autoOrbit
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:border-sky-400'
              }`}
              title={isEn ? 'Auto rotate camera' : 'Tự động xoay camera'}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isEn ? 'Orbit' : 'Tự xoay'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHohmannOpen((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hohmannOpen
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-950/90 border-slate-700 text-emerald-300 hover:border-emerald-400'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isEn ? 'Hohmann Transfer' : 'Quỹ đạo Hohmann'}</span>
            </button>

            <button
              type="button"
              onClick={() => snapFnRef.current?.()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700 hover:border-sky-400 text-sky-300 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="PNG Snapshot"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>

            <SimFullscreenButton
              isFullscreen={isFullscreen}
              onToggle={() => setIsFullscreen((v) => !v)}
              isEn={isEn}
              compact
            />
          </div>

          {hohmannOpen && (
            <div className="w-64 rounded-xl bg-slate-950/95 border border-emerald-500/45 p-2.5 text-[11px] space-y-2 shadow-2xl">
              <div className="font-bold text-emerald-300 flex items-center justify-between">
                <span>{isEn ? 'Hohmann Mission Planner' : 'Tính toán Chuyển quỹ đạo'}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={depPlanetId}
                  onChange={(e) => setDepPlanetId(e.target.value)}
                  className="rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-[11px] text-white"
                >
                  {SOLAR_PLANETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isEn ? p.nameEn : p.nameVi.split(' (')[0]}
                    </option>
                  ))}
                </select>
                <select
                  value={arrPlanetId}
                  onChange={(e) => setArrPlanetId(e.target.value)}
                  className="rounded bg-slate-900 border border-slate-700 px-1.5 py-1 text-[11px] text-white"
                >
                  {SOLAR_PLANETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isEn ? p.nameEn : p.nameVi.split(' (')[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-0.5 font-mono text-[10px] tabular-nums text-slate-300 pt-1 border-t border-slate-800">
                <div className="flex justify-between">
                  <span>a_trans:</span>
                  <span className="text-sky-300 font-bold">{hohmannStats.aTrans.toFixed(2)} AU</span>
                </div>
                <div className="flex justify-between">
                  <span>{isEn ? 'Flight Time:' : 'Thời gian bay:'}</span>
                  <span className="text-amber-300 font-bold">
                    {Math.round(hohmannStats.transferDays)} d ({(hohmannStats.transferDays / 30.4).toFixed(1)} mo)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total Δv:</span>
                  <span className="text-emerald-300 font-bold">{hohmannStats.deltaV.toFixed(2)} km/s</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center ${
          isFullscreen ? 'bottom-3 w-[min(940px,95%)]' : 'bottom-3 w-[min(860px,94%)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 px-3 py-1 rounded-t-lg bg-slate-950/92 border border-b-0 border-slate-700/85 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer hover:text-amber-300 whitespace-nowrap"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? (isEn ? 'Show Controls' : 'Mở điều khiển') : isEn ? 'Hide Controls' : 'Thu gọn'}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-slate-950/92 border border-slate-700/80 p-3 space-y-2.5 shadow-2xl">
            {/* Planet Fly-To Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              {SOLAR_PLANETS.map((planet) => {
                const active = selectedId === planet.id;
                return (
                  <button
                    key={planet.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(planet.id);
                      cameraTweenRef.current.mode = 'planet';
                    }}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: `#${planet.colorHex.toString(16).padStart(6, '0')}` }}
                    />
                    <span>{isEn ? planet.nameEn : planet.nameVi.split(' (')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Playback + Editable Year & Speed Inputs + Layer Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? (isEn ? 'Pause' : 'Tạm dừng') : isEn ? 'Play' : 'Chạy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEpochYear(2026);
                    epochYearRef.current = 2026;
                    cameraTweenRef.current.mode = 'preset';
                    cameraTweenRef.current.presetTarget.set(0, 0, 0);
                    cameraTweenRef.current.presetPos.set(14.5, 13.8, 23.5);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>2026</span>
                </button>
              </div>

              {/* Editable Year + Slider */}
              <div className="flex-1 min-w-[180px] flex items-center gap-2">
                <span className="text-[11px] font-mono tabular-nums text-slate-400">1800</span>
                <input
                  type="range"
                  min={1800}
                  max={2100}
                  step={0.25}
                  value={epochYear}
                  onChange={(e) => {
                    const y = Number(e.target.value);
                    setEpochYear(y);
                    epochYearRef.current = y;
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <InlineNumericBox
                  value={epochYear}
                  min={1800}
                  max={2100}
                  step={0.5}
                  precision={1}
                  ariaLabel={isEn ? 'Epoch year' : 'Năm thiên văn'}
                  onChange={(y) => {
                    setEpochYear(y);
                    epochYearRef.current = y;
                  }}
                />
              </div>

              {/* Speed Presets + Layer Toggles */}
              <div className="flex flex-wrap items-center gap-1">
                {[0.5, 1.5, 6].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setTimeSpeed(spd)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                      Math.abs(timeSpeed - spd) < 0.05
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {spd}y/s
                  </button>
                ))}
                <InlineNumericBox
                  value={timeSpeed}
                  min={-25}
                  max={25}
                  step={0.5}
                  precision={1}
                  suffix="y/s"
                  ariaLabel={isEn ? 'Simulation speed' : 'Tốc độ năm/giây'}
                  onChange={(spd) => setTimeSpeed(spd)}
                />
                <button
                  type="button"
                  onClick={() => setShowGravityWell((v) => !v)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    showGravityWell
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/45'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                  title={isEn ? 'Spacetime gravity well grid' : 'Lưới cong không-thời gian'}
                >
                  <Grid className="w-3 h-3" />
                  <span>{isEn ? 'Spacetime' : 'Không-thời gian'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOrbits((v) => !v)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    showOrbits
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isEn ? 'Orbits' : 'Quỹ đạo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVectors((v) => !v)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    showVectors
                      ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                  title={isEn ? 'Velocity tangent arrows & trails' : 'Vector vận tốc & vệt quỹ đạo'}
                >
                  <ArrowUpRight className="w-3 h-3" />
                  <span>Vector</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaturnRings((v) => !v)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    showSaturnRings
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isEn ? 'Rings' : 'Vành đai'}</span>
                </button>
              </div>
            </div>

            {/* Historic Astronomical Epoch Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80 text-[11px]">
              <span className="text-slate-400 font-semibold">{isEn ? 'Epochs:' : 'Mốc lịch sử:'}</span>
              {(
                [
                  { yr: 1977.65, label: 'Voyager Grand Tour (1977)' },
                  { yr: 1986.11, label: 'Halley Comet (1986)' },
                  { yr: 2026.0, label: 'J2026 Present' },
                  { yr: 2035.7, label: 'Mars Opposition (2035)' },
                ] as const
              ).map((ep) => (
                <button
                  key={ep.yr}
                  type="button"
                  onClick={() => {
                    setEpochYear(ep.yr);
                    epochYearRef.current = ep.yr;
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-200 font-mono text-[10px] cursor-pointer whitespace-nowrap"
                >
                  {ep.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
