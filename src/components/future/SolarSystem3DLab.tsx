import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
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
  computePlanetPosition,
  distanceAUAndLightMin,
  SOLAR_PLANETS,
  yearToJulianCenturies,
} from './solar/solarEphemeris';
import {
  createPlanetTextureSet,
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

function createFresnelAtmoMat(hexColor: number, intensity = 0.65): THREE.ShaderMaterial {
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
  });
}

export const SolarSystem3DLab: React.FC<SolarSystem3DLabProps> = ({ onEarnXP }) => {
  const { language } = useLanguage();
  const { perfMode } = useBackgroundTheme();
  const isEn = language === 'en';
  const mountRef = useRef<HTMLDivElement>(null);

  const [epochYear, setEpochYear] = useState<number>(2026);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeSpeed, setTimeSpeed] = useState<number>(1.5);
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [showOrbits, setShowOrbits] = useState<boolean>(true);
  const [showSaturnRings, setShowSaturnRings] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [hohmannOpen, setHohmannOpen] = useState<boolean>(false);
  const [depPlanetId, setDepPlanetId] = useState<string>('earth');
  const [arrPlanetId, setArrPlanetId] = useState<string>('mars');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  const epochYearRef = useRef<number>(epochYear);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const timeSpeedRef = useRef<number>(timeSpeed);
  const selectedIdRef = useRef<string>(selectedId);
  const showOrbitsRef = useRef<boolean>(showOrbits);
  const showSaturnRingsRef = useRef<boolean>(showSaturnRings);
  const hohmannRef = useRef<{ open: boolean; dep: string; arr: string }>({
    open: hohmannOpen,
    dep: depPlanetId,
    arr: arrPlanetId,
  });
  const xpAwardedRef = useRef<boolean>(false);
  const snapFnRef = useRef<(() => void) | null>(null);

  epochYearRef.current = epochYear;
  isPlayingRef.current = isPlaying;
  timeSpeedRef.current = timeSpeed;
  selectedIdRef.current = selectedId;
  showOrbitsRef.current = showOrbits;
  showSaturnRingsRef.current = showSaturnRings;
  hohmannRef.current = { open: hohmannOpen, dep: depPlanetId, arr: arrPlanetId };

  const cameraTweenRef = useRef<{ active: boolean }>({ active: false });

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

    const isSoftwareGl = (() => {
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
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(380, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040b);
    scene.fog = new THREE.FogExp2(0x02040b, 0.0042);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 460);
    camera.position.set(16, 13.5, 24);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && perfMode !== 'smooth',
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, perfMode === 'smooth' ? 1.15 : 1.5)
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 130;
    controls.addEventListener('start', () => {
      cameraTweenRef.current.active = false;
    });

    snapFnRef.current = () => {
      renderer.render(scene, camera);
      captureCanvasPng(renderer.domElement, `synapse-solar-${Math.round(epochYearRef.current)}`);
    };

    const disposablesTex: THREE.Texture[] = [];
    const registerTexSet = (ts: PlanetTextureSet) => {
      disposablesTex.push(ts.map);
      if (ts.bumpMap) disposablesTex.push(ts.bumpMap);
      if (ts.cloudMap) disposablesTex.push(ts.cloudMap);
      if (ts.ringMap) disposablesTex.push(ts.ringMap);
    };

    // Lighting rig (Solar key + deep space cool rim)
    const sunPoint = new THREE.PointLight(0xfff1d6, 4.2, 260, 0.3);
    scene.add(sunPoint);
    scene.add(new THREE.HemisphereLight(0x38bdf8, 0x090d1a, 0.44));

    // GLSL animated convective plasma Sun shader
    const sunUniforms = { uTime: { value: 0 } };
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
          float n = noise(vPos * 1.9 + vec3(uTime * 0.45, uTime * 0.3, -uTime * 0.35));
          float n2 = noise(vPos * 4.2 - vec3(uTime * 0.72));
          float plasma = clamp(n * 0.62 + n2 * 0.38, 0.0, 1.0);
          vec3 col = mix(vec3(0.95, 0.32, 0.04), vec3(1.0, 0.94, 0.6), plasma);
          float rim = 1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0)));
          col += vec3(1.0, 0.68, 0.25) * pow(rim, 2.0) * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(1.75, 40, 32), sunMat);
    scene.add(sunMesh);

    const coronaTex = createStarCoronaTexture();
    disposablesTex.push(coronaTex);
    const coronaSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coronaSprite.scale.set(7.4, 7.4, 1);
    scene.add(coronaSprite);

    // Subtle ecliptic coordinate grid rings
    const eclipticGroup = new THREE.Group();
    [6, 12, 20, 30, 42].forEach((r) => {
      const ringGeo = new THREE.RingGeometry(r - 0.025, r + 0.025, 128);
      ringGeo.rotateX(-Math.PI / 2);
      eclipticGroup.add(
        new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            color: 0x1e293b,
            transparent: true,
            opacity: 0.32,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
    });
    scene.add(eclipticGroup);

    // Multi-Spectral Starfield + Milky Way Band
    const starCount = perfMode === 'ultra' ? 2200 : perfMode === 'balanced' ? 1400 : 700;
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
      const inBand = i % 3 === 0;
      const r = 95 + Math.random() * 165;
      const th = Math.random() * Math.PI * 2;
      const ph = inBand
        ? Math.PI / 2 + (Math.random() - 0.5) * 0.38
        : Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = starPal[i % starPal.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.34,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
      })
    );
    scene.add(stars);

    // Main Asteroid Belt (between Mars ~1.52 AU and Jupiter ~5.2 AU -> scene radius ~13.8 to 17.5)
    const asteroidCount = perfMode === 'ultra' ? 420 : perfMode === 'balanced' ? 240 : 120;
    const asteroidMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88, metalness: 0.12 }),
      asteroidCount
    );
    const asteroidData = Array.from({ length: asteroidCount }, (_, i) => ({
      r: 13.6 + ((i * 37) % 100) / 100 * 3.6,
      angle: ((i * 2.39996) % (Math.PI * 2)),
      speed: 0.14 + ((i * 13) % 100) / 1000,
      y: (((i * 29) % 100) / 100 - 0.5) * 0.9,
      scale: 0.55 + ((i * 19) % 100) / 110,
      rot: i * 0.7,
    }));
    scene.add(asteroidMesh);

    const moonTex = createPlanetTextureSet('moon');
    registerTexSet(moonTex);

    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const planetNodes = new Map<
      string,
      {
        holder: THREE.Group;
        body: THREE.Mesh;
        clouds?: THREE.Mesh;
        ring?: THREE.Mesh;
        moonHolder?: THREE.Group;
      }
    >();

    for (const spec of SOLAR_PLANETS) {
      const texSet = createPlanetTextureSet(spec.id);
      registerTexSet(texSet);

      const holder = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        map: texSet.map,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.03,
        roughness: spec.id === 'earth' ? 0.42 : 0.65,
        metalness: 0.08,
      });
      const body = new THREE.Mesh(new THREE.SphereGeometry(spec.radiusScene, 36, 28), bodyMat);
      body.rotation.z = THREE.MathUtils.degToRad(spec.axialTiltDeg);
      holder.add(body);

      // Rotating cloud deck for Earth
      let clouds: THREE.Mesh | undefined;
      if (texSet.cloudMap) {
        clouds = new THREE.Mesh(
          new THREE.SphereGeometry(spec.radiusScene * 1.028, 32, 24),
          new THREE.MeshStandardMaterial({
            map: texSet.cloudMap,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
          })
        );
        clouds.rotation.z = body.rotation.z;
        holder.add(clouds);
      }

      // Atmospheric Fresnel glow for planets with atmospheres
      if (['venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(spec.id)) {
        const atmoColor =
          spec.id === 'earth'
            ? 0x38bdf8
            : spec.id === 'mars'
            ? 0xfb923c
            : spec.id === 'venus'
            ? 0xfde047
            : spec.colorHex;
        const atmo = new THREE.Mesh(
          new THREE.SphereGeometry(spec.radiusScene * 1.11, 28, 22),
          createFresnelAtmoMat(atmoColor, spec.id === 'earth' ? 0.78 : 0.46)
        );
        holder.add(atmo);
      }

      // Planetary rings (Saturn + Uranus)
      let ring: THREE.Mesh | undefined;
      if ((spec.hasRings || spec.id === 'uranus') && texSet.ringMap) {
        const innerMul = spec.id === 'uranus' ? 1.45 : 1.32;
        const outerMul = spec.id === 'uranus' ? 1.95 : 2.48;
        const ringGeo = new THREE.RingGeometry(spec.radiusScene * innerMul, spec.radiusScene * outerMul, 64);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshStandardMaterial({
          map: texSet.ringMap,
          transparent: true,
          opacity: spec.id === 'uranus' ? 0.52 : 0.92,
          side: THREE.DoubleSide,
          roughness: 0.55,
          depthWrite: false,
        });
        ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.z = THREE.MathUtils.degToRad(spec.axialTiltDeg);
        holder.add(ring);
      }

      // Moons (Earth's Moon + Jupiter's 4 Galilean Moons + Saturn's Titan)
      let moonHolder: THREE.Group | undefined;
      if (spec.hasMoon || spec.id === 'jupiter' || spec.id === 'saturn') {
        moonHolder = new THREE.Group();
        if (spec.hasMoon) {
          const moon = new THREE.Mesh(
            new THREE.SphereGeometry(0.13, 18, 14),
            new THREE.MeshStandardMaterial({
              map: moonTex.map,
              bumpMap: moonTex.bumpMap,
              bumpScale: 0.015,
              roughness: 0.88,
            })
          );
          moon.position.x = spec.radiusScene + 0.48;
          moonHolder.add(moon);
        } else if (spec.id === 'jupiter') {
          const galileanColors = [0xfde047, 0xe2e8f0, 0xcbd5e1, 0x94a3b8];
          galileanColors.forEach((col, mIdx) => {
            const m = new THREE.Mesh(
              new THREE.SphereGeometry(0.08 + (mIdx === 2 ? 0.03 : 0), 12, 10),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
            );
            const ang = mIdx * 1.6;
            const dist = spec.radiusScene + 0.45 + mIdx * 0.28;
            m.position.set(Math.cos(ang) * dist, (mIdx - 1.5) * 0.05, Math.sin(ang) * dist);
            moonHolder!.add(m);
          });
        } else if (spec.id === 'saturn') {
          const titan = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 14, 12),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 })
          );
          titan.position.set(spec.radiusScene * 2.75, 0.14, 0);
          moonHolder.add(titan);
        }
        holder.add(moonHolder);
      }

      scene.add(holder);
      planetNodes.set(spec.id, { holder, body, clouds, ring, moonHolder });

      // Elliptical Kepler orbit path
      const pts: THREE.Vector3[] = [];
      const periodYears = spec.orbitalPeriodDays / 365.25;
      const segs = 128;
      for (let s = 0; s <= segs; s++) {
        const yr = 2000 + (s / segs) * periodYears;
        const p = computePlanetPosition(spec, yearToJulianCenturies(yr));
        pts.push(new THREE.Vector3(p.sceneX, p.sceneY, p.sceneZ));
      }
      const orbitLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: spec.colorHex,
          transparent: true,
          opacity: 0.36,
        })
      );
      orbitGroup.add(orbitLine);
    }

    // Live 3D Hohmann Transfer Ellipse & Spacecraft Probe
    const HOHMANN_PTS = 96;
    const hohmannGeo = new THREE.BufferGeometry();
    hohmannGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((HOHMANN_PTS + 1) * 3), 3)
    );
    const hohmannLine = new THREE.Line(
      hohmannGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 })
    );
    hohmannLine.frustumCulled = false;
    hohmannLine.visible = false;
    scene.add(hohmannLine);

    const probeGroup = new THREE.Group();
    const probeBus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
    );
    const probeDish = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.25 })
    );
    probeDish.position.y = 0.2;
    const probePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.02, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
    );
    probeGroup.add(probeBus, probeDish, probePanel);
    probeGroup.visible = false;
    scene.add(probeGroup);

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
      const cPulse = 7.3 + Math.sin(elapsed * 2.2) * 0.35;
      coronaSprite.scale.set(cPulse, cPulse, 1);

      if (isPlayingRef.current) {
        let nextY = epochYearRef.current + dt * timeSpeedRef.current;
        if (nextY > 2100) nextY = 1800;
        if (nextY < 1800) nextY = 2100;
        epochYearRef.current = nextY;
        setEpochYear(Number(nextY.toFixed(2)));
      }

      orbitGroup.visible = showOrbitsRef.current;
      eclipticGroup.visible = showOrbitsRef.current;
      const T = yearToJulianCenturies(epochYearRef.current);

      for (const spec of SOLAR_PLANETS) {
        const node = planetNodes.get(spec.id);
        if (!node) continue;
        const pos = computePlanetPosition(spec, T);
        node.holder.position.set(pos.sceneX, pos.sceneY, pos.sceneZ);
        node.body.rotation.y += dt * 0.72;
        if (node.clouds) node.clouds.rotation.y += dt * 0.92;
        if (node.ring) node.ring.visible = showSaturnRingsRef.current;
        if (node.moonHolder) node.moonHolder.rotation.y += dt * 1.95;
      }

      // Animate Asteroid Belt
      for (let i = 0; i < asteroidCount; i++) {
        const ad = asteroidData[i];
        const a = ad.angle + elapsed * ad.speed;
        _tmpPos.set(Math.cos(a) * ad.r, ad.y, Math.sin(a) * ad.r);
        _tmpEuler.set(elapsed * 0.6 + ad.rot, elapsed * 0.4 + ad.rot, 0);
        _tmpQuat.setFromEuler(_tmpEuler);
        _tmpScale.setScalar(ad.scale);
        _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
        asteroidMesh.setMatrixAt(i, _tmpMat);
      }
      asteroidMesh.instanceMatrix.needsUpdate = true;

      // Update Hohmann transfer arc & animated probe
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
            const rTheta =
              (a * (1 - e * e)) /
              (1 + dirSign * e * Math.cos(theta));
            const worldAng = baseAng + theta;
            posAttr.setXYZ(i, Math.cos(worldAng) * rTheta, 0.12, Math.sin(worldAng) * rTheta);
          }
          posAttr.needsUpdate = true;

          const uProbe = ((elapsed * 0.28) % 1) * Math.PI;
          const rProbe =
            (a * (1 - e * e)) /
            (1 + dirSign * e * Math.cos(uProbe));
          const pAng = baseAng + uProbe;
          probeGroup.position.set(Math.cos(pAng) * rProbe, 0.25, Math.sin(pAng) * rProbe);
          probeGroup.rotation.y = -pAng;
        }
      } else {
        hohmannLine.visible = false;
        probeGroup.visible = false;
      }

      if (cameraTweenRef.current.active) {
        const activeNode = planetNodes.get(selectedIdRef.current);
        if (activeNode) {
          _targetVec.copy(activeNode.holder.position);
          controls.target.lerp(_targetVec, 1 - Math.exp(-6 * dt));
          const pSpec = SOLAR_PLANETS.find((p) => p.id === selectedIdRef.current);
          const dist = (pSpec?.radiusScene ?? 0.5) * 4.5 + 3.0;
          _camGoal.set(_targetVec.x + dist, _targetVec.y + dist * 0.55, _targetVec.z + dist);
          camera.position.lerp(_camGoal, 1 - Math.exp(-5 * dt));
          if (camera.position.distanceTo(_camGoal) < 0.08) {
            cameraTweenRef.current.active = false;
          }
        }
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
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposablesTex.forEach((t) => t.dispose());
      envRT.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [perfMode]);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] overflow-hidden bg-[#02040b] text-slate-100 select-none'
          : 'relative w-full h-[560px] sm:h-[680px] rounded-xl overflow-hidden border border-slate-800 bg-[#02040b] text-slate-100 select-none'
      }
    >
      {/* Isolated WebGL mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Ephemeris Header & Telemetry */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto rounded-lg bg-slate-950/90 border border-slate-700/80 px-3 py-2 max-w-[350px]">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <Orbit className="w-4 h-4 shrink-0" />
            <span>
              {isEn ? 'Kepler J2000 Solar Ephemeris' : 'Hệ Mặt Trời Kepler J2000'} ·{' '}
              <span className="font-mono tabular-nums text-white">{epochYear.toFixed(1)}</span>
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums text-slate-300">
            <div>
              <div className="text-[10px] text-slate-400">{isEn ? 'Sun Dist' : 'Cách Mặt Trời'}</div>
              <div className="font-bold text-sky-300">{telemetry.heliocentricAU.toFixed(3)} AU</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">{isEn ? 'Light Time' : 'Ánh sáng'}</div>
              <div className="font-bold text-amber-300">{telemetry.lightMin.toFixed(1)} min</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">{isEn ? 'Velocity' : 'Vận tốc'}</div>
              <div className="font-bold text-emerald-300">{telemetry.speedKmS.toFixed(1)} km/s</div>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHohmannOpen((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hohmannOpen
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-950/88 border-slate-700 text-emerald-300 hover:border-emerald-400'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isEn ? 'Hohmann Transfer' : 'Quỹ đạo Hohmann'}</span>
            </button>
            <button
              type="button"
              onClick={() => snapFnRef.current?.()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:border-sky-400 text-sky-300 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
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
            <div className="w-64 rounded-lg bg-slate-950/94 border border-emerald-500/40 p-2.5 text-[11px] space-y-2 shadow-xl">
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
              <div className="space-y-0.5 font-mono text-[10px] text-slate-300 pt-1 border-t border-slate-800">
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

      {/* Collapsible Bottom Dock — Centered with safe clearance above/between corner widgets */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center ${
          isFullscreen
            ? 'bottom-3 w-[min(940px,95%)]'
            : 'bottom-3 w-[min(780px,92%)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 px-3 py-1 rounded-t-lg bg-slate-900/95 border border-b-0 border-slate-700 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer hover:text-amber-300"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? (isEn ? 'Show Controls' : 'Mở điều khiển') : isEn ? 'Hide Controls' : 'Thu gọn'}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-slate-950/92 border border-slate-700/80 p-3 space-y-2.5 shadow-2xl">
            {/* Planet Fly-To Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {SOLAR_PLANETS.map((planet) => {
                const active = selectedId === planet.id;
                return (
                  <button
                    key={planet.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(planet.id);
                      cameraTweenRef.current.active = true;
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

            {/* Playback + Editable Year & Speed Inputs + Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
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
                    cameraTweenRef.current.active = true;
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>2026</span>
                </button>
              </div>

              {/* Editable Year + Slider */}
              <div className="flex-1 min-w-[200px] flex items-center gap-2">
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

              {/* Speed Presets + Custom Numeric Speed Input + Toggles */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[0.5, 1.5, 6].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setTimeSpeed(spd)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold cursor-pointer ${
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
                  onClick={() => setShowOrbits((v) => !v)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    showOrbits ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isEn ? 'Orbits' : 'Quỹ đạo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaturnRings((v) => !v)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    showSaturnRings ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400'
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
                  { yr: 1986.1, label: 'Halley Comet (1986)' },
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
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-slate-200 font-mono text-[10px] cursor-pointer"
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
