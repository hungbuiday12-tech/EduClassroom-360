import * as THREE from 'three';

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise2D(x * freq, y * freq, seed + i * 17);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export function applyRadialRingUVs(
  geo: THREE.RingGeometry,
  innerR: number,
  outerR: number
): THREE.RingGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const span = Math.max(1e-5, outerR - innerR);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = THREE.MathUtils.clamp((r - innerR) / span, 0, 1);
    const v = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

export function createSoftStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.32)');
    grad.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNebulaGlowTexture(
  coreRgba = 'rgba(56, 189, 248, 0.45)',
  midRgba = 'rgba(99, 102, 241, 0.16)'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0.0, coreRgba);
    grad.addColorStop(0.42, midRgba);
    grad.addColorStop(1.0, 'rgba(2, 6, 23, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStarCoronaTexture(
  innerColor = 'rgba(255, 248, 220, 1)',
  midColor = 'rgba(251, 191, 36, 0.55)',
  outerColor = 'rgba(249, 115, 22, 0.0)'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0.0, innerColor);
    grad.addColorStop(0.24, midColor);
    grad.addColorStop(0.58, 'rgba(245, 158, 11, 0.16)');
    grad.addColorStop(1.0, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRingTexture(variant: 'saturn' | 'uranus' | 'ice'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    if (variant === 'saturn') {
      grad.addColorStop(0.0, 'rgba(226, 200, 148, 0.0)');
      grad.addColorStop(0.12, 'rgba(182, 156, 118, 0.28)');
      grad.addColorStop(0.24, 'rgba(248, 224, 175, 0.9)');
      grad.addColorStop(0.41, 'rgba(225, 192, 138, 0.78)');
      grad.addColorStop(0.46, 'rgba(24, 22, 20, 0.06)'); // Cassini Division
      grad.addColorStop(0.52, 'rgba(24, 22, 20, 0.06)');
      grad.addColorStop(0.56, 'rgba(244, 218, 166, 0.88)');
      grad.addColorStop(0.76, 'rgba(214, 184, 132, 0.62)');
      grad.addColorStop(0.82, 'rgba(30, 26, 22, 0.1)'); // Encke gap
      grad.addColorStop(0.87, 'rgba(236, 210, 165, 0.48)');
      grad.addColorStop(1.0, 'rgba(220, 190, 140, 0.0)');
    } else if (variant === 'uranus') {
      grad.addColorStop(0.0, 'rgba(125, 211, 252, 0.0)');
      grad.addColorStop(0.32, 'rgba(165, 243, 252, 0.34)');
      grad.addColorStop(0.52, 'rgba(56, 189, 248, 0.48)');
      grad.addColorStop(0.78, 'rgba(165, 243, 252, 0.24)');
      grad.addColorStop(1.0, 'rgba(125, 211, 252, 0.0)');
    } else {
      grad.addColorStop(0.0, 'rgba(196, 181, 253, 0.0)');
      grad.addColorStop(0.32, 'rgba(167, 139, 250, 0.65)');
      grad.addColorStop(0.54, 'rgba(56, 189, 248, 0.35)');
      grad.addColorStop(0.78, 'rgba(192, 132, 252, 0.52)');
      grad.addColorStop(1.0, 'rgba(196, 181, 253, 0.0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 32);

    // Subtle radial ringlets
    const rng = seededRandom(variant === 'saturn' ? 101 : 202);
    for (let x = 24; x < 492; x += 2) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, 0, 1, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCraters(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  count: number,
  seed: number,
  darkRim = 'rgba(40,42,48,0.42)',
  lightRim = 'rgba(226,232,240,0.28)'
) {
  const rng = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const cx = rng() * w;
    const cy = 14 + rng() * (h - 28);
    const r = 3 + rng() * 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = darkRim;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - r * 0.14, cy - r * 0.14, r * 0.92, 0, Math.PI * 2);
    ctx.strokeStyle = lightRim;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (bumpCtx) {
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bumpCtx.fillStyle = 'rgba(40,40,40,0.6)';
      bumpCtx.fill();
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
      bumpCtx.strokeStyle = 'rgba(235,235,235,0.5)';
      bumpCtx.lineWidth = 1.3;
      bumpCtx.stroke();
    }
  }
}

export function createPlanetTextureSet(id: string): PlanetTextureSet {
  const w = 768;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, w, h);

  let cloudMap: THREE.CanvasTexture | undefined;
  let ringMap: THREE.CanvasTexture | undefined;
  let hasBump = false;

  if (id === 'earth' || id === 'habitable_ocean') {
    hasBump = true;
    const img = ctx.createImageData(w, h);
    const bImg = bumpCtx.createImageData(w, h);
    const seed = id === 'earth' ? 42 : 99;
    for (let y = 0; y < h; y++) {
      const lat = Math.abs((y / h) * 2 - 1);
      for (let x = 0; x < w; x++) {
        // Wrap seam smoothly using angle on cylinder
        const ang = (x / w) * Math.PI * 2;
        const nx = Math.cos(ang) * 2.1 + 3.0;
        const nz = Math.sin(ang) * 2.1 + 3.0;
        const ny = (y / h) * 3.6;
        const n = fbm2D(nx + ny * 0.35, nz + ny * 0.85, seed, 5);
        const detail = fbm2D(nx * 3.2, ny * 3.2 + nz, seed + 71, 3);
        const idx = (y * w + x) * 4;

        let r = 14;
        let g = 74;
        let b = 158;
        let bumpVal = 90;

        if (lat > 0.84 + (detail - 0.5) * 0.1) {
          // Polar ice caps
          r = 238;
          g = 246;
          b = 255;
          bumpVal = 175;
        } else if (n > 0.51) {
          // Continents
          const elev = (n - 0.51) / 0.49;
          bumpVal = Math.min(255, Math.round(135 + elev * 115));
          if (elev < 0.1) {
            // Coastal sandy/olive shelf
            r = 164;
            g = 178;
            b = 112;
          } else if (elev < 0.45 && lat < 0.36 && detail > 0.52) {
            // Desert / savanna belts
            r = 194;
            g = 166;
            b = 108;
          } else if (elev > 0.68) {
            // Mountain highlands / snow ridges
            r = 156;
            g = 152;
            b = 148;
          } else {
            // Lush emerald forests
            r = Math.round(34 + detail * 48);
            g = Math.round(115 + elev * 45);
            b = Math.round(52 + detail * 28);
          }
        } else {
          // Deep to shallow ocean gradient
          const depth = n / 0.51;
          r = Math.round(10 + depth * 26);
          g = Math.round(42 + depth * 88);
          b = Math.round(108 + depth * 102);
        }

        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;

        bImg.data[idx] = bumpVal;
        bImg.data[idx + 1] = bumpVal;
        bImg.data[idx + 2] = bumpVal;
        bImg.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    bumpCtx.putImageData(bImg, 0, 0);

    // Separate rotating cloud layer
    const cCanv = document.createElement('canvas');
    cCanv.width = w;
    cCanv.height = h;
    const cCtx = cCanv.getContext('2d')!;
    const cImg = cCtx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ang = (x / w) * Math.PI * 2;
        const n = fbm2D(Math.cos(ang) * 2.8 + 7, Math.sin(ang) * 2.8 + (y / h) * 4.5, 333, 4);
        const alpha = n > 0.52 ? Math.min(235, Math.round(((n - 0.52) / 0.48) * 320)) : 0;
        const idx = (y * w + x) * 4;
        cImg.data[idx] = 248;
        cImg.data[idx + 1] = 252;
        cImg.data[idx + 2] = 255;
        cImg.data[idx + 3] = alpha;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    cloudMap = new THREE.CanvasTexture(cCanv);
    cloudMap.colorSpace = THREE.SRGBColorSpace;
  } else if (id === 'mars' || id === 'rocky_ice') {
    hasBump = true;
    const isIce = id === 'rocky_ice';
    const img = ctx.createImageData(w, h);
    const bImg = bumpCtx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const lat = Math.abs((y / h) * 2 - 1);
      for (let x = 0; x < w; x++) {
        const ang = (x / w) * Math.PI * 2;
        const n = fbm2D(Math.cos(ang) * 2.4 + 2, Math.sin(ang) * 2.4 + (y / h) * 3.8, isIce ? 121 : 88, 5);
        const idx = (y * w + x) * 4;
        let r: number, g: number, b: number;
        if (lat > 0.87) {
          r = 236;
          g = 242;
          b = 248;
        } else if (isIce) {
          r = Math.round(92 + n * 100);
          g = Math.round(168 + n * 75);
          b = Math.round(215 + n * 40);
        } else {
          r = Math.round(135 + n * 95);
          g = Math.round(58 + n * 58);
          b = Math.round(32 + n * 35);
        }
        const bv = Math.round(95 + n * 130);
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    bumpCtx.putImageData(bImg, 0, 0);
    drawCraters(ctx, bumpCtx, w, h, 42, isIce ? 15 : 29);
  } else if (id === 'mercury' || id === 'moon') {
    hasBump = true;
    const img = ctx.createImageData(w, h);
    const bImg = bumpCtx.createImageData(w, h);
    const seed = id === 'mercury' ? 7 : 19;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ang = (x / w) * Math.PI * 2;
        const n = fbm2D(Math.cos(ang) * 2.8 + 4, Math.sin(ang) * 2.8 + (y / h) * 4.0, seed, 4);
        const tone = Math.round((id === 'mercury' ? 110 : 128) + n * 78);
        const idx = (y * w + x) * 4;
        img.data[idx] = tone + (id === 'mercury' ? 8 : 0);
        img.data[idx + 1] = tone;
        img.data[idx + 2] = tone - (id === 'mercury' ? 4 : 0);
        img.data[idx + 3] = 255;
        const bv = Math.round(90 + n * 130);
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    bumpCtx.putImageData(bImg, 0, 0);
    drawCraters(ctx, bumpCtx, w, h, 85, seed + 100);
  } else if (id === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#d6b672');
    grad.addColorStop(0.28, '#f0d797');
    grad.addColorStop(0.5, '#f6e3ad');
    grad.addColorStop(0.75, '#e2be76');
    grad.addColorStop(1.0, '#c8a35c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 40; i++) {
      const y = (i / 40) * h;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,220,0.22)' : 'rgba(180,120,40,0.16)';
      ctx.lineWidth = 4 + (i % 5);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y + Math.sin((x / w) * Math.PI * 4 + i * 0.7) * 7;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  } else if (id === 'jupiter') {
    const bandColors = [
      '#9d8469',
      '#d8c3a5',
      '#b87a4b',
      '#efe2cf',
      '#a85a32',
      '#f4eadc',
      '#c58c5d',
      '#e5d3bc',
      '#8f5236',
      '#dcc7ad',
      '#987a5e'
    ];
    for (let y = 0; y < h; y++) {
      const t = (y / h) * (bandColors.length - 1);
      const i0 = Math.floor(t);
      const frac = t - i0;
      const c0 = new THREE.Color(bandColors[i0]);
      const c1 = new THREE.Color(bandColors[Math.min(bandColors.length - 1, i0 + 1)]);
      c0.lerp(c1, frac);
      ctx.fillStyle = `#${c0.getHexString()}`;
      ctx.fillRect(0, y, w, 1);
    }
    // Turbulent zonal chevrons
    for (let b = 0; b < 26; b++) {
      const yy = 18 + (b / 26) * (h - 36);
      ctx.strokeStyle = b % 2 === 0 ? 'rgba(255,244,225,0.2)' : 'rgba(120,52,24,0.18)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) {
        const dy = Math.sin((x / w) * Math.PI * 8 + b) * 3.5;
        if (x === 0) ctx.moveTo(x, yy + dy);
        else ctx.lineTo(x, yy + dy);
      }
      ctx.stroke();
    }
    // Great Red Spot
    const grsX = w * 0.62;
    const grsY = h * 0.62;
    const grsGrad = ctx.createRadialGradient(grsX, grsY, 3, grsX, grsY, 26);
    grsGrad.addColorStop(0.0, '#c24124');
    grsGrad.addColorStop(0.55, '#dc5f36');
    grsGrad.addColorStop(0.85, '#f2a279');
    grsGrad.addColorStop(1.0, 'rgba(229, 211, 188, 0)');
    ctx.save();
    ctx.translate(grsX, grsY);
    ctx.scale(1.45, 0.82);
    ctx.translate(-grsX, -grsY);
    ctx.fillStyle = grsGrad;
    ctx.beginPath();
    ctx.arc(grsX, grsY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (id === 'saturn') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#b5a17a');
    grad.addColorStop(0.2, '#e5cf9c');
    grad.addColorStop(0.38, '#f4e3b8');
    grad.addColorStop(0.55, '#d9bf89');
    grad.addColorStop(0.75, '#ecd7a6');
    grad.addColorStop(1.0, '#a89470');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let y = 12; y < h - 12; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,248,225,0.14)' : 'rgba(130,104,64,0.12)';
      ctx.fillRect(0, y, w, 3);
    }
    ringMap = createRingTexture('saturn');
  } else if (id === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#67d4e6');
    grad.addColorStop(0.35, '#99eef7');
    grad.addColorStop(0.5, '#b8f5fb');
    grad.addColorStop(0.7, '#7ce3ef');
    grad.addColorStop(1.0, '#5ac6da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ringMap = createRingTexture('uranus');
  } else if (id === 'neptune' || id === 'gas_ringed') {
    const isViolet = id === 'gas_ringed';
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isViolet) {
      grad.addColorStop(0.0, '#4c1d95');
      grad.addColorStop(0.3, '#8b5cf6');
      grad.addColorStop(0.5, '#c4b5fd');
      grad.addColorStop(0.75, '#7c3aed');
      grad.addColorStop(1.0, '#3b0764');
    } else {
      grad.addColorStop(0.0, '#1e3a8a');
      grad.addColorStop(0.3, '#2563eb');
      grad.addColorStop(0.52, '#3b82f6');
      grad.addColorStop(0.75, '#1d4ed8');
      grad.addColorStop(1.0, '#172554');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(224,242,254,0.22)';
      ctx.fillRect((i * 47) % w, 30 + ((i * 23) % (h - 60)), 52, 3);
    }
    if (isViolet) ringMap = createRingTexture('ice');
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  let bumpMap: THREE.CanvasTexture | undefined;
  if (hasBump) {
    bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
  }

  return { map, bumpMap, cloudMap, ringMap };
}
