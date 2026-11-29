import * as THREE from 'three';
import { BioMaterialVault } from './bioMaterials';
import type {
  AnatomyBuildResult,
  AnatomySystemKey,
  AnatomyVisibilityConfig,
} from './bioAnatomyBuilder';
import { resolvePartVisibilityState } from './bioCameraFocus';
import { tagOrgan, tagSubOrgan } from './bioAnatomyPrimitives';

export type VertebrateSystemId =
  | 'animal_mammal'
  | 'animal_bird'
  | 'animal_amphibian'
  | 'animal_fish';

export type SandboxRegisterOrganFn = (
  id: string,
  group: THREE.Group,
  animate?: (elapsed: number, rate: number) => void
) => void;

function makeSculptedBlob(
  rx: number,
  ry: number,
  rz: number,
  segW = 22,
  segH = 16,
  deform?: (v: THREE.Vector3, n: THREE.Vector3) => void
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.copy(v).normalize();
    v.set(v.x * rx, v.y * ry, v.z * rz);
    if (deform) deform(v, n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeTube(
  pts: Array<[number, number, number]>,
  radius: number,
  tubSeg = 24,
  radSeg = 12,
  taper?: (t: number) => number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubSeg, radius, radSeg, false);
  if (!taper) return geo;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const stride = radSeg + 1;
  for (let i = 0; i <= tubSeg; i++) {
    const t = i / tubSeg;
    curve.getPointAt(t, c);
    const scale = taper(t);
    for (let j = 0; j < stride; j++) {
      const idx = i * stride + j;
      if (idx >= pos.count) break;
      v.fromBufferAttribute(pos, idx);
      v.sub(c).multiplyScalar(scale).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeFinShapeGeometry(points: Array<[number, number]>, thickness = 0.025): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.3,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

/**
 * Builds high-detail comparative vertebrate anatomical models (Mammal, Bird, Amphibian, Fish)
 * using BioMaterialVault procedural PBR tissue materials and sculpted composite geometries.
 */
export function buildVertebrateAnimalScene(
  systemId: VertebrateSystemId,
  shell: THREE.Group,
  vault: BioMaterialVault,
  isLowEnd: boolean,
  registerOrgan: SandboxRegisterOrganFn
): void {
  const seg = isLowEnd ? 16 : 24;

  const xrayShellMat = (hex: number, opacity = 0.14) =>
    vault.createUniqueMaterial('cartilage', {
      color: hex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      roughness: 0.28
    });

  // =========================================================================
  // 1. MAMMAL (RABBIT — 4-Chamber Heart, Diaphragm Lungs, Skull, Large Cecum)
  // =========================================================================
  if (systemId === 'animal_mammal') {
    const bodyShell = new THREE.Mesh(
      makeSculptedBlob(1.75, 0.85, 0.72, seg, 16, (v) => {
        if (v.x < -0.9) v.y += 0.22 * (-v.x - 0.9);
        if (v.x > 0.6) v.y -= 0.08 * (v.x - 0.6);
      }),
      xrayShellMat(0xf43f5e, 0.12)
    );
    shell.add(bodyShell);

    // Cranium + Brain + Folded Mammal Ears
    const skullG = new THREE.Group();
    const boneMat = vault.getMaterial('compact_bone', { opacity: 0.78, transparent: true });
    const brainMat = vault.getMaterial('brain_cortex');
    const pinnaMat = vault.getMaterial('skin_shell', { color: 0xf4a89c, opacity: 0.76, transparent: true });

    const skullMesh = new THREE.Mesh(
      makeSculptedBlob(0.52, 0.36, 0.31, seg, 14, (v) => {
        // Taper anteriorly (-x) toward rostrum/snout
        if (v.x < -0.1) {
          const t = Math.min(1, (-v.x - 0.1) / 0.42);
          v.y *= 1 - t * 0.48;
          v.z *= 1 - t * 0.52;
        }
      }),
      boneMat
    );
    skullMesh.position.set(-1.32, 0.48, 0);
    const cerebrum = new THREE.Mesh(makeSculptedBlob(0.24, 0.19, 0.21, 18, 12), brainMat);
    cerebrum.position.set(-1.16, 0.56, 0);
    skullG.add(skullMesh, cerebrum);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        makeSculptedBlob(0.11, 0.52, 0.045, 14, 12, (v) => {
          if (v.z > 0) v.z *= 0.35;
          v.x -= v.y * 0.22;
        }),
        pinnaMat
      );
      ear.position.set(-0.98, 1.05, side * 0.14);
      ear.rotation.z = -0.35;
      skullG.add(ear);
    }
    registerOrgan('mammal_brain_skull', skullG);

    // 4-Chamber Mammal Heart
    const mhG = new THREE.Group();
    const myoMat = vault.getMaterial('cardiac_muscle');
    const artMat = vault.getMaterial('arterial_vessel');
    const veinMat = vault.getMaterial('venous_vessel');

    const mhVent = new THREE.Mesh(
      makeSculptedBlob(0.29, 0.36, 0.26, seg, 14, (v) => {
        if (v.y < 0) {
          const t = Math.abs(v.y) / 0.36;
          v.x *= 1 - t * 0.45;
          v.z *= 1 - t * 0.35;
        }
      }),
      myoMat
    );
    mhVent.position.set(-0.46, -0.22, 0.12);
    mhVent.rotation.z = 0.25;
    const mhRA = new THREE.Mesh(makeSculptedBlob(0.13, 0.12, 0.12, 12, 10), veinMat);
    mhRA.position.set(-0.56, 0.04, 0.02);
    const mhLA = new THREE.Mesh(makeSculptedBlob(0.13, 0.12, 0.12, 12, 10), artMat);
    mhLA.position.set(-0.34, 0.05, 0.18);
    const mhAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.45, -0.02, 0.1],
          [-0.52, 0.26, 0.06],
          [-0.25, 0.34, -0.04],
          [0.35, 0.22, -0.08]
        ],
        0.055,
        18,
        8
      ),
      artMat
    );
    mhG.add(mhVent, mhRA, mhLA, mhAorta);
    registerOrgan('mammal_heart', mhG, (t, bpm) => {
      const b = Math.pow(Math.max(0, Math.sin((t * bpm * Math.PI) / 60)), 6);
      mhVent.scale.setScalar(1 - b * 0.085);
    });

    // Multi-Lobe Lungs + Ringed Trachea + Muscular Diaphragm
    const mlG = new THREE.Group();
    const lungMat = vault.getMaterial('lung_parenchyma', { opacity: 0.9, transparent: true });
    const tracheaMat = vault.getMaterial('cartilage');
    const diaMat = vault.getMaterial('skeletal_muscle', { color: 0xbe2b37 });

    const mTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.08, 0.44, 0],
          [-0.65, 0.32, 0],
          [-0.36, 0.24, 0]
        ],
        0.055,
        14,
        10
      ),
      tracheaMat
    );
    mlG.add(mTrachea);

    for (const side of [-1, 1]) {
      const lung = new THREE.Mesh(
        makeSculptedBlob(0.46, 0.29, 0.23, seg, 14, (v) => {
          if (v.x < -0.1) v.y *= 0.72;
          if (v.x > 0.25) v.x *= 0.9;
        }),
        lungMat
      );
      lung.position.set(-0.24, 0.15, side * 0.25);
      mlG.add(lung);
    }

    const diaphragm = new THREE.Mesh(
      makeSculptedBlob(0.11, 0.48, 0.44, 18, 12, (v) => {
        if (v.x > 0) v.x *= 0.25;
      }),
      diaMat
    );
    diaphragm.position.set(0.24, 0.02, 0);
    mlG.add(diaphragm);
    registerOrgan('mammal_lungs_diaphragm', mlG, (t, r) => {
      const inh = 1 + 0.055 * Math.sin(t * (r / 20));
      mlG.scale.set(1, inh, inh);
    });

    // Herbivore Stomach + Spiral Large Cecum
    const cecG = new THREE.Group();
    const giMat = vault.getMaterial('gastric_mucosa', { color: 0xe3844f });
    const cecMat = vault.getMaterial('gastric_mucosa', { color: 0xd96b27 });
    const stomach = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.24, 0.21, 16, 12),
      giMat
    );
    stomach.position.set(0.48, 0.16, 0.1);
    const cecumTube = new THREE.Mesh(
      makeTube(
        [
          [0.52, 0.08, 0.12],
          [0.92, 0.12, 0.26],
          [1.32, -0.04, 0.1],
          [1.15, -0.28, -0.22],
          [0.62, -0.34, -0.18],
          [0.45, -0.18, 0.04]
        ],
        0.165,
        36,
        12,
        (t) => 0.72 + Math.sin(t * Math.PI * 10) * 0.16
      ),
      cecMat
    );
    cecG.add(stomach, cecumTube);
    registerOrgan('mammal_cecum', cecG);
  }

  // =========================================================================
  // 2. BIRD (PIGEON — Parabronchial Lungs, 9 Air Sacs, High-BPM Heart, Keel)
  // =========================================================================
  else if (systemId === 'animal_bird') {
    const bodyShell = new THREE.Mesh(
      makeSculptedBlob(1.62, 0.92, 0.76, seg, 16, (v) => {
        if (v.x < -0.9) v.y += 0.35;
        if (v.x > 0.8) {
          v.y *= 0.45;
          v.z *= 0.45;
        }
      }),
      xrayShellMat(0x22d3ee, 0.12)
    );
    const tailFan = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [0, -0.12],
          [0.85, -0.32],
          [0.92, 0.32],
          [0, 0.12]
        ],
        0.04
      ),
      xrayShellMat(0x38bdf8, 0.18)
    );
    tailFan.rotation.x = Math.PI / 2;
    tailFan.position.set(1.68, 0.08, 0);
    shell.add(bodyShell, tailFan);

    // Rigid Parabronchial Lungs + Syrinx & Trachea
    const bLungG = new THREE.Group();
    const tracheaMat = vault.getMaterial('cartilage');
    const pLungMat = vault.getMaterial('lung_parenchyma', { color: 0xe64865 });
    const bTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.12, 0.75, 0],
          [-0.72, 0.56, 0],
          [-0.36, 0.42, 0]
        ],
        0.068,
        16,
        10
      ),
      tracheaMat
    );
    bLungG.add(bTrachea);
    for (const side of [-1, 1]) {
      const pLung = new THREE.Mesh(
        makeSculptedBlob(0.38, 0.17, 0.18, seg, 12, (v) => {
          // Dorsal costal rib impressions on avian lung
          v.y -= Math.abs(Math.sin(v.x * 16)) * 0.018;
        }),
        pLungMat
      );
      pLung.position.set(-0.15, 0.44, side * 0.24);
      bLungG.add(pLung);
    }
    registerOrgan('bird_lungs', bLungG);

    // 9 Translucent Pneumatic Air Sacs with Bellows Counter-Phase Animation
    const sacG = new THREE.Group();
    const sacMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x38bdf8,
      opacity: 0.54,
      transparent: true,
      roughness: 0.18
    });
    const sacSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.78, 0.22, 0, 0.2, 0.16, 0.16], // Interclavicular
      [-0.58, 0.14, 0.34, 0.18, 0.15, 0.15], // Cervical L
      [-0.58, 0.14, -0.34, 0.18, 0.15, 0.15], // Cervical R
      [0.06, 0.12, 0.32, 0.22, 0.17, 0.17], // Ant thoracic L
      [0.06, 0.12, -0.32, 0.22, 0.17, 0.17], // Ant thoracic R
      [0.48, 0.1, 0.35, 0.26, 0.2, 0.2], // Post thoracic L
      [0.48, 0.1, -0.35, 0.26, 0.2, 0.2], // Post thoracic R
      [0.98, 0.06, 0.28, 0.34, 0.24, 0.22], // Abdominal L
      [0.98, 0.06, -0.28, 0.34, 0.24, 0.22] // Abdominal R
    ];
    const sacMeshes: THREE.Mesh[] = [];
    sacSpecs.forEach(([x, y, z, rx, ry, rz]) => {
      const m = new THREE.Mesh(makeSculptedBlob(rx, ry, rz, 16, 12), sacMat);
      m.position.set(x, y, z);
      sacG.add(m);
      sacMeshes.push(m);
    });
    registerOrgan('bird_air_sacs', sacG, (t, rate) => {
      const phase = Math.sin(t * (rate / 12));
      sacMeshes.forEach((m, idx) => {
        const isPost = idx >= 5;
        m.scale.setScalar(1 + 0.14 * (isPost ? phase : -phase));
      });
    });

    // Large 4-Chamber Avian Heart (Right Aortic Arch)
    const bhG = new THREE.Group();
    const bHeartVent = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.38, 0.26, seg, 14, (v) => {
        if (v.y < 0) v.x *= 0.65 + (v.y + 0.38) * 0.9;
      }),
      vault.getMaterial('cardiac_muscle')
    );
    bHeartVent.position.set(-0.55, -0.15, 0);
    const bAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.54, 0.08, 0],
          [-0.64, 0.32, -0.12],
          [-0.36, 0.36, -0.16]
        ],
        0.055,
        14,
        8
      ),
      vault.getMaterial('arterial_vessel')
    );
    bhG.add(bHeartVent, bAorta);
    registerOrgan('bird_heart', bhG, (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 8))), 4);
      bHeartVent.scale.setScalar(1 - b * 0.085);
    });

    // Sculpted Keel (Carina Sterni) Bone + Pectoral Anchors
    const keelG = new THREE.Group();
    const keelBlade = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.72, 0.18],
          [0.65, 0.14],
          [0.45, -0.18],
          [-0.45, -0.34],
          [-0.78, -0.14]
        ],
        0.09
      ),
      vault.getMaterial('compact_bone')
    );
    keelBlade.position.set(-0.1, -0.66, 0);
    const coracoidL = new THREE.Mesh(
      makeTube(
        [
          [-0.68, -0.46, 0.08],
          [-0.78, -0.18, 0.26]
        ],
        0.045,
        10,
        8
      ),
      vault.getMaterial('compact_bone')
    );
    const coracoidR = coracoidL.clone();
    coracoidR.position.z = -0.34;
    keelG.add(keelBlade, coracoidL, coracoidR);
    registerOrgan('bird_keel', keelG);
  }

  // =========================================================================
  // 3. AMPHIBIAN (FROG — Cutaneous Capillary Skin, 3-Chamber Heart, Sac Lungs)
  // =========================================================================
  else if (systemId === 'animal_amphibian') {
    // Moist Vascularized Frog Skin + Hindlimb Silhouette
    const skinG = new THREE.Group();
    const skinMat = vault.createUniqueMaterial('bacterial_capsule', {
      color: 0x10b981,
      opacity: 0.36,
      transparent: true,
      roughness: 0.22
    });
    const frogTorso = new THREE.Mesh(
      makeSculptedBlob(1.48, 0.72, 0.96, seg, 16, (v) => {
        if (v.x < -0.5) v.y *= 0.82;
        if (v.y < 0) v.y *= 0.58;
      }),
      skinMat
    );
    skinG.add(frogTorso);

    // Cutaneous capillary vessels etched over dorsal skin
    const capMat = vault.getMaterial('arterial_vessel', { color: 0xe11d48 });
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        makeSculptedBlob(0.55, 0.25, 0.28, 16, 12),
        skinMat
      );
      leg.position.set(0.85, -0.22, side * 0.78);
      leg.rotation.y = side * 0.35;
      const capBranch = new THREE.Mesh(
        makeTube(
          [
            [-0.75, 0.32, side * 0.28],
            [-0.1, 0.56, side * 0.42],
            [0.65, 0.44, side * 0.35]
          ],
          0.022,
          18,
          8
        ),
        capMat
      );
      skinG.add(leg, capBranch);
    }
    registerOrgan('amph_skin', skinG);

    // 3-Chamber Amphibian Heart (2 Atria + 1 Common Ventricle + Conus Arteriosus)
    const h3G = new THREE.Group();
    const mixedMat = vault.createUniqueMaterial('cardiac_muscle', { color: 0xa855f7 });
    const vent3 = new THREE.Mesh(
      makeSculptedBlob(0.3, 0.34, 0.28, seg, 14, (v) => {
        if (v.y < 0) {
          v.x *= 0.72;
          v.z *= 0.72;
        }
      }),
      mixedMat
    );
    vent3.position.set(-0.2, -0.18, 0.12);
    const atrL = new THREE.Mesh(makeSculptedBlob(0.18, 0.16, 0.16, 14, 10), vault.getMaterial('arterial_vessel'));
    atrL.position.set(-0.36, 0.12, 0.24);
    const atrR = new THREE.Mesh(makeSculptedBlob(0.18, 0.16, 0.16, 14, 10), vault.getMaterial('venous_vessel'));
    atrR.position.set(-0.36, 0.12, -0.02);
    const conus = new THREE.Mesh(
      makeTube(
        [
          [-0.2, 0.04, 0.12],
          [-0.45, 0.28, 0.14],
          [-0.55, 0.38, 0.32]
        ],
        0.045,
        14,
        8
      ),
      mixedMat
    );
    h3G.add(vent3, atrL, atrR, conus);
    registerOrgan('amph_heart_3', h3G, (t, r) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * (r / 12))), 5);
      vent3.scale.setScalar(1 - beat * 0.085);
    });

    // Saccular Lungs + Buccal Trachea
    const plG = new THREE.Group();
    const lungMat = vault.getMaterial('lung_parenchyma', { opacity: 0.84, transparent: true });
    for (const side of [-1, 1]) {
      const sac = new THREE.Mesh(
        makeSculptedBlob(0.45, 0.26, 0.24, seg, 14, (v, n) => {
          v.addScaledVector(n, Math.sin(v.x * 16) * Math.cos(v.y * 16) * 0.012);
        }),
        lungMat
      );
      sac.position.set(0.16, 0.12, side * 0.42);
      plG.add(sac);
    }
    registerOrgan('amph_lungs', plG, (t, r) => {
      plG.scale.setScalar(1 + 0.075 * Math.sin(t * (r / 15)));
    });
  }

  // =========================================================================
  // 4. FISH (TELEOST — 2-Chamber Heart, 4 Pairs Countercurrent Gills, Swim Bladder, Lateral Line)
  // =========================================================================
  else if (systemId === 'animal_fish') {
    const fishBody = new THREE.Mesh(
      makeSculptedBlob(2.15, 0.82, 0.46, seg, 16, (v) => {
        // Streamlined fusiform profile tapering strongly at peduncle (+x)
        if (v.x > 0.4) {
          const t = (v.x - 0.4) / 1.75;
          v.y *= 1 - t * 0.72;
          v.z *= 1 - t * 0.7;
        }
        if (v.x < -1.1) {
          const t = (-v.x - 1.1) / 1.05;
          v.y *= 1 - t * 0.45;
          v.z *= 1 - t * 0.55;
        }
      }),
      xrayShellMat(0x06b6d4, 0.14)
    );
    const dorsalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.4, 0],
          [0.05, 0.62],
          [0.72, 0.28],
          [0.55, 0]
        ],
        0.028
      ),
      xrayShellMat(0x22d3ee, 0.22)
    );
    dorsalFin.position.set(0.15, 0.92, 0);

    const caudalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.35, -0.14],
          [0.45, -0.78],
          [0.25, 0],
          [0.45, 0.78],
          [-0.35, 0.14]
        ],
        0.028
      ),
      xrayShellMat(0x22d3ee, 0.24)
    );
    caudalFin.position.set(2.38, 0, 0);
    shell.add(fishBody, dorsalFin, caudalFin);

    // 2-Chamber Heart + Ventral Aorta Feeding Gills
    const fhG = new THREE.Group();
    const veinMat = vault.getMaterial('venous_vessel');
    const ventMat = vault.getMaterial('cardiac_muscle', { color: 0x3b82f6 });
    const fVent = new THREE.Mesh(makeSculptedBlob(0.24, 0.22, 0.21, 18, 12), ventMat);
    fVent.position.set(-1.12, -0.34, 0);
    const fAtrium = new THREE.Mesh(makeSculptedBlob(0.18, 0.17, 0.17, 16, 12), veinMat);
    fAtrium.position.set(-0.86, -0.24, 0);
    const ventralAorta = new THREE.Mesh(
      makeTube(
        [
          [-1.12, -0.26, 0],
          [-1.08, -0.12, 0],
          [-0.95, 0.04, 0]
        ],
        0.045,
        12,
        8
      ),
      veinMat
    );
    fhG.add(fVent, fAtrium, ventralAorta);
    registerOrgan('fish_heart_2', fhG, (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 14))), 5);
      fhG.scale.setScalar(1 - b * 0.085);
    });

    // 4 Pairs of Countercurrent Gill Arches + Filaments
    const gillG = new THREE.Group();
    const archMat = vault.getMaterial('compact_bone', { color: 0xe2e8f0 });
    const lamellaMat = vault.getMaterial('arterial_vessel', { color: 0xef4444 });
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.32 - i * 0.015, 0.022, 8, 18, Math.PI * 0.88),
          archMat
        );
        arc.position.set(-1.08 + i * 0.105, 0.05, side * 0.2);
        arc.rotation.z = -Math.PI * 0.44;
        gillG.add(arc);

        const filamentFringe = new THREE.Mesh(
          new THREE.TorusGeometry(0.345 - i * 0.015, 0.026, 8, 18, Math.PI * 0.85),
          lamellaMat
        );
        filamentFringe.position.set(-1.06 + i * 0.105, 0.05, side * 0.2);
        filamentFringe.rotation.z = -Math.PI * 0.43;
        gillG.add(filamentFringe);
      }
    }
    registerOrgan('fish_gills', gillG, (t, r) => {
      gillG.scale.z = 1 + 0.08 * Math.sin(t * (r / 14));
    });

    // Sculpted 2-Chamber Swim Bladder
    const sbG = new THREE.Group();
    const sbMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0xe0f2fe,
      opacity: 0.74,
      transparent: true,
      roughness: 0.15
    });
    const sbAnt = new THREE.Mesh(makeSculptedBlob(0.45, 0.22, 0.22, 18, 12), sbMat);
    sbAnt.position.set(-0.08, 0.28, 0);
    const sbPost = new THREE.Mesh(
      makeSculptedBlob(0.55, 0.2, 0.2, 18, 12, (v) => {
        if (v.x > 0.1) v.y *= 1 - (v.x - 0.1) * 0.5;
      }),
      sbMat
    );
    sbPost.position.set(0.62, 0.26, 0);
    sbG.add(sbAnt, sbPost);
    registerOrgan('fish_swim_bladder', sbG, (t, r) => {
      sbG.scale.setScalar(1 + 0.03 * Math.sin(t * (r / 20)));
    });

    // Bilateral Lateral Line Sensory Canals + Neuromast Nodes
    const latG = new THREE.Group();
    const canalMat = vault.getMaterial('nerve_myelin', { color: 0x22d3ee });
    for (const side of [-1, 1]) {
      const canalPts: Array<[number, number, number]> = [
        [-0.85, 0.12, side * 0.3],
        [-0.1, 0.15, side * 0.44],
        [0.8, 0.1, side * 0.35],
        [1.75, 0.03, side * 0.14]
      ];
      latG.add(new THREE.Mesh(makeTube(canalPts, 0.026, 20, 8), canalMat));
      for (const [nx, ny, nz] of canalPts) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), canalMat);
        node.position.set(nx, ny, nz);
        latG.add(node);
      }
    }
    registerOrgan('fish_lateral_line', latG);
  }
}

/**
 * Full multi-layer Vertebrate Anatomy Explorer builder returning AnatomyBuildResult
 * with Skin, Skeletal, Muscular, Nervous, Sensory, Circulatory, Respiratory, Digestive & Urinary layers,
 * per-organ/sub-organ selection, X/Y/Z clipping readiness, and independent Skin/Muscle/Bone opacity control.
 */
export function buildVertebrateAnatomyExplorer(
  systemId: VertebrateSystemId,
  vault: BioMaterialVault,
  isLowEnd = false
): AnatomyBuildResult {
  const root = new THREE.Group();
  root.name = `vertebrate_anatomy_explorer_${systemId}`;

  const segHi = isLowEnd ? 18 : 26;
  const segMed = isLowEnd ? 12 : 18;

  const skinGroup = new THREE.Group();
  skinGroup.name = 'layer_skin';

  const systemGroups: Record<AnatomySystemKey, THREE.Group> = {
    skeletal: new THREE.Group(),
    muscular: new THREE.Group(),
    circulatory: new THREE.Group(),
    respiratory: new THREE.Group(),
    digestive: new THREE.Group(),
    nervous: new THREE.Group(),
    urinary: new THREE.Group(),
    endocrine: new THREE.Group(),
    lymphatic: new THREE.Group(),
    reproductive: new THREE.Group(),
    sensory: new THREE.Group(),
  };

  Object.entries(systemGroups).forEach(([k, g]) => {
    g.name = `layer_${k}`;
    root.add(g);
  });
  root.add(skinGroup);

  const organGroups = new Map<string, THREE.Group>();
  const subOrganGroups = new Map<string, THREE.Object3D>();
  const interactables: THREE.Object3D[] = [];
  const animCallbacks: Array<(elapsed: number, rate: number) => void> = [];

  // Unique layer materials for independent slider translucency
  const skinColorMap: Record<VertebrateSystemId, number> = {
    animal_mammal: 0xf4c2b8,
    animal_bird: 0xbae6fd,
    animal_amphibian: 0x34d399,
    animal_fish: 0x67e8f9,
  };
  const skinMat = vault.createUniqueMaterial('skin_shell', {
    color: skinColorMap[systemId],
    opacity: 0.18,
    transparent: true,
    side: THREE.FrontSide,
    roughness: systemId === 'animal_amphibian' || systemId === 'animal_fish' ? 0.22 : 0.52,
  });
  const boneMat = vault.createUniqueMaterial('compact_bone', {
    opacity: 0.92,
    transparent: true,
  });
  const cartilageMat = vault.createUniqueMaterial('cartilage', {
    opacity: 0.88,
    transparent: true,
  });
  const muscleMat = vault.createUniqueMaterial('skeletal_muscle', {
    opacity: 0.48,
    transparent: true,
  });

  const cardiacMat = vault.createUniqueMaterial('cardiac_muscle');
  const arteryMat = vault.createUniqueMaterial('arterial_vessel');
  const veinMat = vault.createUniqueMaterial('venous_vessel');
  const lungMat = vault.createUniqueMaterial('lung_parenchyma', {
    opacity: 0.9,
    transparent: true,
  });
  const liverMat = vault.createUniqueMaterial('liver_parenchyma');
  const stomachMat = vault.createUniqueMaterial('gastric_mucosa', { color: 0xe3844f });
  const intestineMat = vault.createUniqueMaterial('gastric_mucosa', { color: 0xd97736 });
  const brainMat = vault.createUniqueMaterial('brain_cortex');
  const nerveMat = vault.createUniqueMaterial('nerve_myelin');
  const kidneyMat = vault.createUniqueMaterial('renal_cortex');
  const eyeCorneaMat = vault.createUniqueMaterial('lipid_membrane', {
    color: 0x0f172a,
    roughness: 0.12,
  });
  const eyeScleraMat = vault.createUniqueMaterial('compact_bone', {
    color: 0xf8fafc,
    roughness: 0.25,
  });

  // Grounding pedestal inside scene
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.8, 0.08, 40),
    new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.42, metalness: 0.3 })
  );
  pedestal.position.y = -1.38;
  pedestal.receiveShadow = true;
  root.add(pedestal);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.64, 0.015, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.3, metalness: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.34;
  root.add(ring);

  const registerLayeredGroup = (
    id: string,
    label: string,
    sysKey: AnatomySystemKey,
    group: THREE.Group,
    explodeDir: [number, number, number],
    animate?: (t: number, rate: number) => void
  ) => {
    tagOrgan(group, id, label, sysKey);
    group.userData.explodeDir = explodeDir;
    systemGroups[sysKey].add(group);
    organGroups.set(id, group);
    interactables.push(group);
    if (animate) animCallbacks.push(animate);
    return group;
  };

  // Helper: articulated vertebral column along a 3D curve
  const buildVertebrae = (
    targetGrp: THREE.Group,
    pts: Array<[number, number, number]>,
    count: number,
    rad: number,
    spineHeight: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.9, rad, 0.085, 10), boneMat);
      body.position.copy(p);
      body.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      targetGrp.add(body);

      const spinous = new THREE.Mesh(new THREE.BoxGeometry(0.032, spineHeight, 0.028), boneMat);
      spinous.position.copy(p).add(new THREE.Vector3(0, spineHeight * 0.55, 0));
      spinous.rotation.z = -0.28;
      targetGrp.add(spinous);
    }
  };

  // Helper: bilateral eyeball assembly
  const addEyePair = (targetGrp: THREE.Group, x: number, y: number, z: number, r: number) => {
    for (const side of [-1, 1]) {
      const eyeG = new THREE.Group();
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), eyeScleraMat);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 12, 10), eyeCorneaMat);
      pupil.position.set(-r * 0.35, 0, side * r * 0.45);
      eyeG.add(sclera, pupil);
      eyeG.position.set(x, y, side * z);
      targetGrp.add(eyeG);
    }
  };

  // =========================================================================
  // 1. MAMMAL (RABBIT — 4-Chamber Heart, Diaphragm, Skeleton, Muscles, Cecum)
  // =========================================================================
  if (systemId === 'animal_mammal') {
    const torsoShell = new THREE.Mesh(
      makeSculptedBlob(1.68, 0.82, 0.68, segHi, 16, (v) => {
        if (v.x < -0.85) v.y += 0.24 * (-v.x - 0.85);
        if (v.x > 0.65) v.y -= 0.06 * (v.x - 0.65);
      }),
      skinMat
    );
    const headShell = new THREE.Mesh(
      makeSculptedBlob(0.56, 0.39, 0.35, segMed, 14, (v) => {
        if (v.x < -0.1) {
          const t = Math.min(1, (-v.x - 0.1) / 0.46);
          v.y *= 1 - t * 0.42;
          v.z *= 1 - t * 0.45;
        }
      }),
      skinMat
    );
    headShell.position.set(-1.38, 0.5, 0);
    const tailShell = new THREE.Mesh(makeSculptedBlob(0.2, 0.2, 0.18, 12, 10), skinMat);
    tailShell.position.set(1.66, -0.02, 0);
    skinGroup.add(torsoShell, headShell, tailShell);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        makeSculptedBlob(0.11, 0.54, 0.048, 14, 12, (v) => {
          if (v.z > 0) v.z *= 0.38;
          v.x -= v.y * 0.22;
        }),
        skinMat
      );
      ear.position.set(-0.98, 1.06, side * 0.14);
      ear.rotation.z = -0.35;
      const hindLegSkin = new THREE.Mesh(makeSculptedBlob(0.46, 0.34, 0.22, 14, 12), skinMat);
      hindLegSkin.position.set(0.95, -0.58, side * 0.44);
      const foreLegSkin = new THREE.Mesh(makeSculptedBlob(0.22, 0.42, 0.16, 12, 10), skinMat);
      foreLegSkin.position.set(-0.82, -0.56, side * 0.34);
      skinGroup.add(ear, hindLegSkin, foreLegSkin);
    }

    // SKELETAL SYSTEM
    const skelG = new THREE.Group();
    const skull = new THREE.Mesh(
      makeSculptedBlob(0.5, 0.33, 0.29, segHi, 14, (v) => {
        if (v.x < -0.08) {
          const t = Math.min(1, (-v.x - 0.08) / 0.42);
          v.y *= 1 - t * 0.48;
          v.z *= 1 - t * 0.52;
        }
      }),
      boneMat
    );
    skull.position.set(-1.35, 0.49, 0);
    const mandible = new THREE.Mesh(
      makeTube(
        [
          [-1.12, 0.3, 0.12],
          [-1.48, 0.26, 0.06],
          [-1.72, 0.3, 0],
          [-1.48, 0.26, -0.06],
          [-1.12, 0.3, -0.12],
        ],
        0.042,
        14,
        8
      ),
      boneMat
    );
    skelG.add(skull, mandible);

    buildVertebrae(
      skelG,
      [
        [-1.08, 0.46, 0],
        [-0.55, 0.42, 0],
        [0.15, 0.52, 0],
        [0.85, 0.46, 0],
        [1.48, 0.12, 0],
      ],
      19,
      0.055,
      0.09
    );

    // Curved ribcage (9 pairs) + sternum
    for (let i = 0; i < 9; i++) {
      const rx = -0.78 + i * 0.12;
      const archR = 0.32 + Math.sin((i / 8) * Math.PI) * 0.15;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(
          makeTube(
            [
              [rx, 0.44, side * 0.05],
              [rx + 0.02, 0.22, side * archR],
              [rx + 0.04, -0.18, side * (archR * 0.72)],
              [rx + 0.05, -0.44, side * 0.05],
            ],
            0.022,
            12,
            6
          ),
          boneMat
        );
        skelG.add(rib);
      }
    }
    const sternum = new THREE.Mesh(makeTube([[-0.76, -0.42, 0], [0.22, -0.44, 0]], 0.036, 10, 8), cartilageMat);
    skelG.add(sternum);

    // Forelimbs, Pelvis & Powerful Hindlimbs
    for (const side of [-1, 1]) {
      const scapula = new THREE.Mesh(makeSculptedBlob(0.18, 0.28, 0.03, 12, 10), boneMat);
      scapula.position.set(-0.74, 0.18, side * 0.34);
      scapula.rotation.z = -0.35;
      const foreLimb = new THREE.Mesh(
        makeTube(
          [
            [-0.78, 0.04, side * 0.34],
            [-0.64, -0.42, side * 0.34],
            [-0.86, -0.88, side * 0.33],
            [-1.02, -0.94, side * 0.33],
          ],
          0.044,
          14,
          8
        ),
        boneMat
      );
      const pelvis = new THREE.Mesh(makeSculptedBlob(0.32, 0.15, 0.12, 12, 10), boneMat);
      pelvis.position.set(1.06, 0.16, side * 0.24);
      pelvis.rotation.z = -0.42;
      const hindLimb = new THREE.Mesh(
        makeTube(
          [
            [1.04, 0.12, side * 0.34],
            [0.74, -0.46, side * 0.42],
            [1.18, -0.88, side * 0.42],
            [0.62, -0.96, side * 0.4],
          ],
          0.052,
          16,
          8
        ),
        boneMat
      );
      skelG.add(scapula, foreLimb, pelvis, hindLimb);
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Thỏ (Sọ · Lồng ngực · Chi)', 'skeletal', skelG, [0, 0, -0.55]);

    // MUSCULAR SYSTEM
    const muscG = new THREE.Group();
    const dorsalMuscle = new THREE.Mesh(makeSculptedBlob(1.05, 0.38, 0.48, segMed, 12), muscleMat);
    dorsalMuscle.position.set(0.12, 0.28, 0);
    muscG.add(dorsalMuscle);
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(makeSculptedBlob(0.45, 0.28, 0.24, 14, 10), muscleMat);
      pec.position.set(-0.56, -0.22, side * 0.28);
      const thigh = new THREE.Mesh(makeSculptedBlob(0.46, 0.36, 0.24, 14, 10), muscleMat);
      thigh.position.set(0.92, -0.25, side * 0.42);
      thigh.rotation.z = 0.28;
      muscG.add(pec, thigh);
    }
    registerLayeredGroup('animal_muscles', 'Hệ Cơ Vân Thỏ', 'muscular', muscG, [0, 0, 0.55]);

    // NERVOUS & SENSORY
    const neuroG = new THREE.Group();
    const cerebrum = new THREE.Mesh(makeSculptedBlob(0.24, 0.18, 0.2, 18, 12), brainMat);
    cerebrum.position.set(-1.2, 0.57, 0);
    const cerebellum = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.14, 14, 10), brainMat);
    cerebellum.position.set(-0.98, 0.52, 0);
    const spinalCord = new THREE.Mesh(
      makeTube(
        [
          [-0.95, 0.48, 0],
          [-0.2, 0.46, 0],
          [0.65, 0.5, 0],
          [1.38, 0.18, 0],
        ],
        0.03,
        20,
        8
      ),
      nerveMat
    );
    neuroG.add(cerebrum, cerebellum, spinalCord);
    registerLayeredGroup('animal_brain_nervous', 'Não bộ & Tủy sống Thỏ', 'nervous', neuroG, [-0.35, 0.6, 0]);

    const sensG = new THREE.Group();
    addEyePair(sensG, -1.42, 0.56, 0.22, 0.085);
    registerLayeredGroup('animal_sensory', 'Mắt & Thính giác Thỏ', 'sensory', sensG, [-0.55, 0.35, 0.3]);

    // CIRCULATORY: 4-Chamber Heart + Left Aortic Arch + Vena Cava
    const mhG = new THREE.Group();
    const mhVent = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.34, 0.24, segHi, 14, (v) => {
        if (v.y < 0) {
          const t = Math.abs(v.y) / 0.34;
          v.x *= 1 - t * 0.42;
          v.z *= 1 - t * 0.32;
        }
      }),
      cardiacMat
    );
    mhVent.position.set(-0.46, -0.18, 0.1);
    mhVent.rotation.z = 0.25;
    const mhRA = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.11, 12, 10), veinMat);
    mhRA.position.set(-0.56, 0.06, 0);
    const mhLA = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.11, 12, 10), arteryMat);
    mhLA.position.set(-0.34, 0.08, 0.16);
    const mhAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.45, 0.02, 0.1],
          [-0.54, 0.28, 0.12],
          [-0.25, 0.34, 0.04],
          [0.9, 0.28, -0.02],
        ],
        0.048,
        20,
        8
      ),
      arteryMat
    );
    const mhCava = new THREE.Mesh(
      makeTube(
        [
          [0.95, 0.14, -0.12],
          [-0.25, 0.12, -0.12],
          [-0.56, 0.04, -0.02],
        ],
        0.042,
        16,
        8
      ),
      veinMat
    );
    mhG.add(mhVent, mhRA, mhLA, mhAorta, mhCava);
    registerLayeredGroup('mammal_heart', 'Tim 4 Ngăn Hoàn Chỉnh (Thú)', 'circulatory', mhG, [-0.2, -0.35, 0.65], (t, bpm) => {
      const b = Math.pow(Math.max(0, Math.sin((t * bpm * Math.PI) / 60)), 6);
      mhVent.scale.setScalar(1 - b * 0.085);
    });

    // RESPIRATORY: Trachea + Lungs + Diaphragm
    const mlG = new THREE.Group();
    const mTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.08, 0.44, 0],
          [-0.65, 0.32, 0],
          [-0.36, 0.24, 0],
        ],
        0.052,
        14,
        10
      ),
      cartilageMat
    );
    mlG.add(mTrachea);
    for (const side of [-1, 1]) {
      const lung = new THREE.Mesh(
        makeSculptedBlob(0.45, 0.28, 0.22, segHi, 14, (v) => {
          if (v.x < -0.1) v.y *= 0.72;
        }),
        lungMat
      );
      lung.position.set(-0.24, 0.16, side * 0.24);
      mlG.add(lung);
    }
    const diaphragm = new THREE.Mesh(
      makeSculptedBlob(0.11, 0.45, 0.42, 18, 12, (v) => {
        if (v.x > 0) v.x *= 0.25;
      }),
      vault.createUniqueMaterial('skeletal_muscle', { color: 0xbe2b37 })
    );
    diaphragm.position.set(0.24, 0.02, 0);
    mlG.add(diaphragm);
    registerLayeredGroup('mammal_lungs_diaphragm', 'Phổi Phế Nang & Cơ Hoành', 'respiratory', mlG, [0, 0.42, 0.3], (t, r) => {
      const inh = 1 + 0.05 * Math.sin(t * (r / 20));
      mlG.scale.set(1, inh, inh);
    });

    // DIGESTIVE: Liver + Stomach + Large Spiral Cecum
    const cecG = new THREE.Group();
    const liver = new THREE.Mesh(makeSculptedBlob(0.28, 0.34, 0.3, 16, 12), liverMat);
    liver.position.set(0.36, 0.14, -0.08);
    const stomach = new THREE.Mesh(makeSculptedBlob(0.26, 0.22, 0.2, 16, 12), stomachMat);
    stomach.position.set(0.5, 0.15, 0.12);
    const cecumTube = new THREE.Mesh(
      makeTube(
        [
          [0.54, 0.06, 0.12],
          [0.92, 0.1, 0.24],
          [1.3, -0.05, 0.08],
          [1.12, -0.28, -0.2],
          [0.64, -0.32, -0.16],
          [0.46, -0.16, 0.04],
        ],
        0.155,
        32,
        12,
        (t) => 0.72 + Math.sin(t * Math.PI * 10) * 0.16
      ),
      intestineMat
    );
    cecG.add(liver, stomach, cecumTube);
    registerLayeredGroup('mammal_cecum', 'Gan, Dạ dày & Manh tràng Thú', 'digestive', cecG, [0.55, -0.25, 0.35]);

    // URINARY: Kidneys
    const urG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.16, 0.1, 0.1, 12, 10), kidneyMat);
      k.position.set(0.75 + (side > 0 ? 0.06 : 0), 0.28, side * 0.22);
      urG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Đôi Thận & Tiết niệu', 'urinary', urG, [0.4, 0.1, -0.45]);
  }

  // =========================================================================
  // 2. BIRD (PIGEON — 9 Air Sacs, Parabronchi Lungs, High-BPM Heart, Keel, Wings)
  // =========================================================================
  else if (systemId === 'animal_bird') {
    const bodyShell = new THREE.Mesh(
      makeSculptedBlob(1.56, 0.88, 0.72, segHi, 16, (v) => {
        if (v.x < -0.85) v.y += 0.36;
        if (v.x > 0.78) {
          v.y *= 0.46;
          v.z *= 0.46;
        }
      }),
      skinMat
    );
    const headShell = new THREE.Mesh(makeSculptedBlob(0.38, 0.34, 0.28, segMed, 12), skinMat);
    headShell.position.set(-1.35, 0.85, 0);
    const beakShell = new THREE.Mesh(
      makeTube(
        [
          [-1.58, 0.84, 0],
          [-1.92, 0.8, 0],
        ],
        0.09,
        10,
        8,
        (t) => Math.max(0.12, 1 - t * 0.88)
      ),
      cartilageMat
    );
    const tailFan = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [0, -0.14],
          [0.92, -0.36],
          [0.98, 0.36],
          [0, 0.14],
        ],
        0.036
      ),
      skinMat
    );
    tailFan.rotation.x = Math.PI / 2;
    tailFan.position.set(1.68, 0.1, 0);
    skinGroup.add(bodyShell, headShell, beakShell, tailFan);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        makeFinShapeGeometry(
          [
            [-0.45, 0],
            [0.2, 0.18],
            [1.1, 0.88],
            [0.85, 0.05],
          ],
          0.03
        ),
        skinMat
      );
      wing.rotation.x = side * (Math.PI / 2 - 0.18);
      wing.position.set(0.05, 0.34, side * 0.65);
      skinGroup.add(wing);
    }

    // SKELETAL (Keel + Skull + S-Neck + Synsacrum Ribs + Wing/Leg Bones)
    const keelG = new THREE.Group();
    const birdSkull = new THREE.Mesh(makeSculptedBlob(0.32, 0.26, 0.22, segMed, 12), boneMat);
    birdSkull.position.set(-1.34, 0.85, 0);
    const bonyBeak = new THREE.Mesh(
      makeTube(
        [
          [-1.55, 0.84, 0],
          [-1.88, 0.8, 0],
        ],
        0.075,
        10,
        8,
        (t) => Math.max(0.1, 1 - t * 0.9)
      ),
      boneMat
    );
    keelG.add(birdSkull, bonyBeak);

    buildVertebrae(
      keelG,
      [
        [-1.18, 0.78, 0],
        [-0.95, 0.56, 0],
        [-0.42, 0.54, 0],
        [0.45, 0.48, 0],
        [1.35, 0.14, 0],
      ],
      18,
      0.048,
      0.075
    );

    const keelBlade = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.72, 0.18],
          [0.65, 0.14],
          [0.45, -0.18],
          [-0.45, -0.34],
          [-0.78, -0.14],
        ],
        0.085
      ),
      boneMat
    );
    keelBlade.position.set(-0.1, -0.62, 0);
    keelG.add(keelBlade);

    for (const side of [-1, 1]) {
      const coracoid = new THREE.Mesh(
        makeTube(
          [
            [-0.68, -0.44, side * 0.08],
            [-0.78, -0.14, side * 0.26],
          ],
          0.042,
          10,
          8
        ),
        boneMat
      );
      const wingBone = new THREE.Mesh(
        makeTube(
          [
            [-0.42, 0.26, side * 0.34],
            [-0.08, 0.35, side * 0.88],
            [0.65, 0.38, side * 1.15],
          ],
          0.036,
          14,
          8
        ),
        boneMat
      );
      const legBone = new THREE.Mesh(
        makeTube(
          [
            [0.35, 0.1, side * 0.25],
            [0.2, -0.58, side * 0.28],
            [0.38, -1.1, side * 0.26],
            [0.14, -1.16, side * 0.26],
          ],
          0.034,
          12,
          8
        ),
        boneMat
      );
      keelG.add(coracoid, wingBone, legBone);
    }
    registerLayeredGroup('bird_keel', 'Bộ xương & Xương Ức Lưỡi Hái (Keel)', 'skeletal', keelG, [0, -0.45, -0.45]);

    // MUSCULAR: Hypertrophied Pectoralis Flight Muscles
    const bMuscG = new THREE.Group();
    for (const side of [-1, 1]) {
      const pecMajor = new THREE.Mesh(makeSculptedBlob(0.76, 0.38, 0.28, segMed, 12), muscleMat);
      pecMajor.position.set(-0.16, -0.42, side * 0.24);
      const wingMusc = new THREE.Mesh(makeSculptedBlob(0.32, 0.14, 0.42, 12, 10), muscleMat);
      wingMusc.position.set(-0.2, 0.28, side * 0.62);
      bMuscG.add(pecMajor, wingMusc);
    }
    registerLayeredGroup('animal_muscles', 'Cơ Ngực Kéo Cánh Bay (Chim)', 'muscular', bMuscG, [0, -0.25, 0.55]);

    // NERVOUS & SENSORY
    const bNeuroG = new THREE.Group();
    const bBrain = new THREE.Mesh(makeSculptedBlob(0.2, 0.16, 0.17, 16, 12), brainMat);
    bBrain.position.set(-1.3, 0.88, 0);
    const bSpinal = new THREE.Mesh(
      makeTube(
        [
          [-1.15, 0.82, 0],
          [-0.85, 0.58, 0],
          [0.1, 0.52, 0],
          [1.15, 0.24, 0],
        ],
        0.028,
        18,
        8
      ),
      nerveMat
    );
    bNeuroG.add(bBrain, bSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não bộ & Tiểu não Thăng bằng Bay', 'nervous', bNeuroG, [-0.3, 0.6, 0]);

    const bSensG = new THREE.Group();
    addEyePair(bSensG, -1.42, 0.9, 0.16, 0.088);
    registerLayeredGroup('animal_sensory', 'Thị giác Sắc nét Chim', 'sensory', bSensG, [-0.5, 0.4, 0.25]);

    // RESPIRATORY: Parabronchial Lungs + 9 Air Sacs
    const bLungG = new THREE.Group();
    const bTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.12, 0.75, 0],
          [-0.72, 0.56, 0],
          [-0.36, 0.42, 0],
        ],
        0.062,
        16,
        10
      ),
      cartilageMat
    );
    bLungG.add(bTrachea);
    for (const side of [-1, 1]) {
      const pLung = new THREE.Mesh(
        makeSculptedBlob(0.38, 0.17, 0.18, segHi, 12, (v) => {
          v.y -= Math.abs(Math.sin(v.x * 16)) * 0.018;
        }),
        lungMat
      );
      pLung.position.set(-0.15, 0.44, side * 0.24);
      bLungG.add(pLung);
    }
    registerLayeredGroup('bird_lungs', 'Phổi Ống Khí Cố Định (Parabronchi)', 'respiratory', bLungG, [0, 0.55, -0.35]);

    const sacG = new THREE.Group();
    const sacMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x38bdf8,
      opacity: 0.56,
      transparent: true,
      roughness: 0.18,
    });
    const sacSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.78, 0.22, 0, 0.2, 0.16, 0.16],
      [-0.58, 0.14, 0.34, 0.18, 0.15, 0.15],
      [-0.58, 0.14, -0.34, 0.18, 0.15, 0.15],
      [0.06, 0.12, 0.32, 0.22, 0.17, 0.17],
      [0.06, 0.12, -0.32, 0.22, 0.17, 0.17],
      [0.48, 0.1, 0.35, 0.26, 0.2, 0.2],
      [0.48, 0.1, -0.35, 0.26, 0.2, 0.2],
      [0.98, 0.06, 0.28, 0.34, 0.24, 0.22],
      [0.98, 0.06, -0.28, 0.34, 0.24, 0.22],
    ];
    const sacMeshes: THREE.Mesh[] = [];
    sacSpecs.forEach(([x, y, z, rx, ry, rz]) => {
      const m = new THREE.Mesh(makeSculptedBlob(rx, ry, rz, 16, 12), sacMat);
      m.position.set(x, y, z);
      sacG.add(m);
      sacMeshes.push(m);
    });
    registerLayeredGroup('bird_air_sacs', 'Hệ 9 Túi Khí Bễ Thổi 1 Chiều', 'respiratory', sacG, [0.55, 0.18, 0.4], (t, rate) => {
      const phase = Math.sin(t * (rate / 12));
      sacMeshes.forEach((m, idx) => {
        const isPost = idx >= 5;
        m.scale.setScalar(1 + 0.14 * (isPost ? phase : -phase));
      });
    });

    // CIRCULATORY: 4-Chamber Avian Heart + Right Aortic Arch
    const bhG = new THREE.Group();
    const bHeartVent = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.36, 0.25, segHi, 14, (v) => {
        if (v.y < 0) v.x *= 0.65 + (v.y + 0.36) * 0.9;
      }),
      cardiacMat
    );
    bHeartVent.position.set(-0.55, -0.14, 0);
    const bAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.54, 0.08, 0],
          [-0.64, 0.32, -0.14],
          [-0.36, 0.36, -0.18],
          [0.6, 0.32, -0.05],
        ],
        0.052,
        18,
        8
      ),
      arteryMat
    );
    bhG.add(bHeartVent, bAorta);
    registerLayeredGroup('bird_heart', 'Tim 4 Ngăn Nhịp Cao & Cung Chủ Phải', 'circulatory', bhG, [-0.5, -0.25, 0.55], (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 8))), 4);
      bHeartVent.scale.setScalar(1 - b * 0.085);
    });

    // DIGESTIVE & URINARY (Crop, Gizzard, Liver, Kidneys)
    const bDigG = new THREE.Group();
    const crop = new THREE.Mesh(makeSculptedBlob(0.18, 0.18, 0.16, 14, 10), stomachMat);
    crop.position.set(-0.88, 0.2, 0.04);
    const bLiver = new THREE.Mesh(makeSculptedBlob(0.26, 0.24, 0.24, 14, 10), liverMat);
    bLiver.position.set(0.18, 0.02, -0.06);
    const gizzard = new THREE.Mesh(makeSculptedBlob(0.24, 0.22, 0.2, 16, 12), vault.createUniqueMaterial('skeletal_muscle', { color: 0xb91c1c }));
    gizzard.position.set(0.38, -0.1, 0.08);
    const bIntestine = new THREE.Mesh(
      makeTube(
        [
          [0.45, -0.18, 0.08],
          [0.75, -0.22, -0.12],
          [1.05, -0.1, 0.12],
          [1.3, 0.02, 0],
        ],
        0.075,
        18,
        8
      ),
      intestineMat
    );
    bDigG.add(crop, bLiver, gizzard, bIntestine);
    registerLayeredGroup('animal_digestive', 'Diều, Mề Cơ & Ống Tiêu hóa Chim', 'digestive', bDigG, [0.35, -0.35, 0.35]);

    const bUrG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.24, 0.08, 0.09, 12, 10), kidneyMat);
      k.position.set(0.75, 0.28, side * 0.16);
      bUrG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Thận 3 Thùy (Không bóng đái)', 'urinary', bUrG, [0.4, 0.2, -0.45]);
  }

  // =========================================================================
  // 3. AMPHIBIAN (FROG — Cutaneous Capillaries, 3-Chamber Heart, Urostyle)
  // =========================================================================
  else if (systemId === 'animal_amphibian') {
    const frogTorso = new THREE.Mesh(
      makeSculptedBlob(1.42, 0.68, 0.92, segHi, 16, (v) => {
        if (v.x < -0.5) v.y *= 0.82;
        if (v.y < 0) v.y *= 0.58;
      }),
      skinMat
    );
    skinGroup.add(frogTorso);
    for (const side of [-1, 1]) {
      const hindSkin = new THREE.Mesh(makeSculptedBlob(0.54, 0.24, 0.27, 16, 12), skinMat);
      hindSkin.position.set(0.82, -0.2, side * 0.74);
      hindSkin.rotation.y = side * 0.35;
      const foreSkin = new THREE.Mesh(makeSculptedBlob(0.22, 0.28, 0.16, 12, 10), skinMat);
      foreSkin.position.set(-0.68, -0.25, side * 0.56);
      skinGroup.add(hindSkin, foreSkin);
    }

    // SKELETAL (Wide Skull + Short Spine + Urostyle + Jumping Hindlimbs)
    const aSkelG = new THREE.Group();
    const fSkull = new THREE.Mesh(
      makeSculptedBlob(0.48, 0.22, 0.44, segMed, 12, (v) => {
        if (v.x < -0.1) v.z *= 1 - (-v.x - 0.1) * 0.6;
      }),
      boneMat
    );
    fSkull.position.set(-1.05, 0.24, 0);
    aSkelG.add(fSkull);
    buildVertebrae(
      aSkelG,
      [
        [-0.75, 0.26, 0],
        [0, 0.32, 0],
        [0.48, 0.24, 0],
      ],
      8,
      0.048,
      0.06
    );
    const urostyle = new THREE.Mesh(makeTube([[0.48, 0.24, 0], [1.15, 0.08, 0]], 0.036, 10, 8), boneMat);
    aSkelG.add(urostyle);
    for (const side of [-1, 1]) {
      const fLeg = new THREE.Mesh(
        makeTube(
          [
            [-0.58, 0.04, side * 0.4],
            [-0.75, -0.35, side * 0.56],
            [-0.95, -0.45, side * 0.58],
          ],
          0.038,
          10,
          8
        ),
        boneMat
      );
      const hLeg = new THREE.Mesh(
        makeTube(
          [
            [0.85, 0.1, side * 0.26],
            [0.35, -0.14, side * 0.72],
            [1.12, -0.32, side * 0.78],
            [0.72, -0.46, side * 0.82],
          ],
          0.046,
          14,
          8
        ),
        boneMat
      );
      aSkelG.add(fLeg, hLeg);
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Ếch (Xương cùng Urostyle & Chi bật)', 'skeletal', aSkelG, [0, 0, -0.5]);

    // MUSCULAR: Hindlimb Jumping Muscles
    const aMuscG = new THREE.Group();
    const trunkMusc = new THREE.Mesh(makeSculptedBlob(0.85, 0.28, 0.58, segMed, 12), muscleMat);
    trunkMusc.position.set(0.05, 0.12, 0);
    aMuscG.add(trunkMusc);
    for (const side of [-1, 1]) {
      const thighMusc = new THREE.Mesh(makeSculptedBlob(0.46, 0.22, 0.22, 14, 10), muscleMat);
      thighMusc.position.set(0.75, -0.18, side * 0.68);
      thighMusc.rotation.y = side * 0.35;
      aMuscG.add(thighMusc);
    }
    registerLayeredGroup('animal_muscles', 'Cơ Đùi Bật Nhảy (Ếch)', 'muscular', aMuscG, [0, 0, 0.5]);

    // NERVOUS & SENSORY (Dorsal Eyes + Circular Tympanum Eardrums)
    const aNeuroG = new THREE.Group();
    const aBrain = new THREE.Mesh(makeSculptedBlob(0.24, 0.12, 0.16, 14, 10), brainMat);
    aBrain.position.set(-0.98, 0.28, 0);
    const aSpinal = new THREE.Mesh(makeTube([[-0.82, 0.26, 0], [0.55, 0.26, 0]], 0.028, 14, 8), nerveMat);
    aNeuroG.add(aBrain, aSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não & Tủy sống Lưỡng cư', 'nervous', aNeuroG, [-0.35, 0.55, 0]);

    const aSensG = new THREE.Group();
    addEyePair(aSensG, -1.04, 0.38, 0.28, 0.095);
    for (const side of [-1, 1]) {
      const tympanum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18),
        vault.createUniqueMaterial('lipid_membrane', { color: 0xfde047 })
      );
      tympanum.rotation.x = Math.PI / 2;
      tympanum.position.set(-0.78, 0.26, side * 0.44);
      aSensG.add(tympanum);
    }
    registerLayeredGroup('animal_sensory', 'Mắt Lồi & Màng Nhĩ Ếch', 'sensory', aSensG, [-0.45, 0.35, 0.35]);

    // CIRCULATORY: 3-Chamber Heart
    const h3G = new THREE.Group();
    const mixedMat = vault.createUniqueMaterial('cardiac_muscle', { color: 0xa855f7 });
    const vent3 = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.32, 0.26, segHi, 14, (v) => {
        if (v.y < 0) {
          v.x *= 0.72;
          v.z *= 0.72;
        }
      }),
      mixedMat
    );
    vent3.position.set(-0.22, -0.14, 0.1);
    const atrL = new THREE.Mesh(makeSculptedBlob(0.16, 0.15, 0.15, 14, 10), arteryMat);
    atrL.position.set(-0.36, 0.12, 0.24);
    const atrR = new THREE.Mesh(makeSculptedBlob(0.16, 0.15, 0.15, 14, 10), veinMat);
    atrR.position.set(-0.36, 0.12, -0.04);
    const conus = new THREE.Mesh(
      makeTube(
        [
          [-0.22, 0.04, 0.1],
          [-0.45, 0.24, 0.12],
          [-0.55, 0.32, 0.28],
        ],
        0.042,
        14,
        8
      ),
      mixedMat
    );
    h3G.add(vent3, atrL, atrR, conus);
    registerLayeredGroup('amph_heart_3', 'Tim 3 Ngăn Máu Pha (2 Tâm Nhĩ · 1 Thất)', 'circulatory', h3G, [0, -0.25, 0.65], (t, r) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * (r / 12))), 5);
      vent3.scale.setScalar(1 - beat * 0.085);
    });

    // RESPIRATORY: Saccular Lungs + Cutaneous Capillary Plexus
    const plG = new THREE.Group();
    for (const side of [-1, 1]) {
      const sac = new THREE.Mesh(
        makeSculptedBlob(0.42, 0.24, 0.22, segHi, 14, (v, n) => {
          v.addScaledVector(n, Math.sin(v.x * 16) * Math.cos(v.y * 16) * 0.012);
        }),
        lungMat
      );
      sac.position.set(0.16, 0.12, side * 0.42);
      plG.add(sac);
    }
    registerLayeredGroup('amph_lungs', 'Đôi Phổi Túi Đơn Giản (Ếch)', 'respiratory', plG, [-0.45, 0.35, 0.25], (t, r) => {
      plG.scale.setScalar(1 + 0.07 * Math.sin(t * (r / 15)));
    });

    const cutaG = new THREE.Group();
    const capMat = vault.createUniqueMaterial('arterial_vessel', { color: 0x10b981 });
    for (const side of [-1, 1]) {
      const capBranch = new THREE.Mesh(
        makeTube(
          [
            [-0.75, 0.28, side * 0.3],
            [-0.1, 0.52, side * 0.44],
            [0.65, 0.4, side * 0.36],
          ],
          0.025,
          18,
          8
        ),
        capMat
      );
      const capLat = new THREE.Mesh(
        makeTube(
          [
            [-0.45, 0.2, side * 0.56],
            [0.2, 0.24, side * 0.68],
            [0.85, 0.12, side * 0.45],
          ],
          0.018,
          16,
          8
        ),
        arteryMat
      );
      cutaG.add(capBranch, capLat);
    }
    registerLayeredGroup('amph_skin', 'Mạng Mao Mạch Hô Hấp Qua Da Ẩm', 'respiratory', cutaG, [0, 0.62, 0]);

    // DIGESTIVE & URINARY
    const aDigG = new THREE.Group();
    const aLiver = new THREE.Mesh(makeSculptedBlob(0.28, 0.22, 0.26, 14, 10), liverMat);
    aLiver.position.set(0.05, -0.05, -0.12);
    const aStomach = new THREE.Mesh(makeSculptedBlob(0.26, 0.18, 0.18, 14, 10), stomachMat);
    aStomach.position.set(0.32, -0.08, 0.18);
    const aGut = new THREE.Mesh(
      makeTube(
        [
          [0.42, -0.1, 0.18],
          [0.72, -0.16, -0.08],
          [0.98, -0.08, 0.06],
        ],
        0.072,
        16,
        8
      ),
      intestineMat
    );
    aDigG.add(aLiver, aStomach, aGut);
    registerLayeredGroup('animal_digestive', 'Gan, Dạ dày & Ruột Ếch', 'digestive', aDigG, [0.4, -0.3, 0.35]);

    const aUrG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.22, 0.08, 0.08, 12, 10), kidneyMat);
      k.position.set(0.45, 0.15, side * 0.18);
      aUrG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Đôi Thận Giữa & Bàng quang Tái hấp thu', 'urinary', aUrG, [0.35, 0.1, -0.4]);
  }

  // =========================================================================
  // 4. FISH (TELEOST — 2-Chamber Heart, 4 Gills, Swim Bladder, Myomeres, Lateral Line)
  // =========================================================================
  else {
    const fishBody = new THREE.Mesh(
      makeSculptedBlob(2.12, 0.8, 0.45, segHi, 16, (v) => {
        if (v.x > 0.4) {
          const t = (v.x - 0.4) / 1.72;
          v.y *= 1 - t * 0.72;
          v.z *= 1 - t * 0.7;
        }
        if (v.x < -1.08) {
          const t = (-v.x - 1.08) / 1.04;
          v.y *= 1 - t * 0.44;
          v.z *= 1 - t * 0.54;
        }
      }),
      skinMat
    );
    const dorsalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.4, 0],
          [0.05, 0.6],
          [0.7, 0.26],
          [0.54, 0],
        ],
        0.026
      ),
      skinMat
    );
    dorsalFin.position.set(0.15, 0.88, 0);
    const caudalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.35, -0.14],
          [0.45, -0.76],
          [0.24, 0],
          [0.45, 0.76],
          [-0.35, 0.14],
        ],
        0.026
      ),
      skinMat
    );
    caudalFin.position.set(2.35, 0, 0);
    skinGroup.add(fishBody, dorsalFin, caudalFin);

    // SKELETAL (Skull + Operculum + Spine + Fine Pleural Ribs + Fin Rays)
    const fSkelG = new THREE.Group();
    const fishSkull = new THREE.Mesh(
      makeSculptedBlob(0.45, 0.34, 0.25, segMed, 12, (v) => {
        if (v.x < -0.1) {
          const t = (-v.x - 0.1) / 0.35;
          v.y *= 1 - t * 0.5;
          v.z *= 1 - t * 0.55;
        }
      }),
      boneMat
    );
    fishSkull.position.set(-1.55, 0.08, 0);
    fSkelG.add(fishSkull);
    buildVertebrae(
      fSkelG,
      [
        [-1.12, 0.14, 0],
        [-0.2, 0.2, 0],
        [0.85, 0.12, 0],
        [1.92, 0.02, 0],
      ],
      22,
      0.04,
      0.16
    );
    for (let i = 0; i < 11; i++) {
      const rx = -0.72 + i * 0.13;
      const depth = 0.44 * (1 - i / 14);
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(
          makeTube(
            [
              [rx, 0.16, side * 0.04],
              [rx + 0.04, -depth * 0.4, side * 0.22],
              [rx + 0.08, -depth, side * 0.08],
            ],
            0.015,
            8,
            6
          ),
          boneMat
        );
        fSkelG.add(rib);
      }
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Cá Xương (Sọ · Cột sống · Xương dăm)', 'skeletal', fSkelG, [0, 0, -0.45]);

    // MUSCULAR (Segmented W-shaped Myomeres)
    const fMuscG = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const mx = -0.45 + i * 0.32;
      const scale = 1 - i * 0.095;
      for (const side of [-1, 1]) {
        const myo = new THREE.Mesh(makeSculptedBlob(0.15 * scale, 0.46 * scale, 0.16 * scale, 12, 10), muscleMat);
        myo.position.set(mx, 0.05, side * 0.22 * scale);
        myo.rotation.z = 0.25;
        fMuscG.add(myo);
      }
    }
    registerLayeredGroup('animal_muscles', 'Khối Cơ Đoạn Myomere Bơi Đẩy', 'muscular', fMuscG, [0, 0, 0.45]);

    // NERVOUS & SENSORY (Brain + Eyes + Lateral Line)
    const fNeuroG = new THREE.Group();
    const fBrain = new THREE.Mesh(makeSculptedBlob(0.24, 0.14, 0.15, 14, 10), brainMat);
    fBrain.position.set(-1.38, 0.18, 0);
    const fSpinal = new THREE.Mesh(makeTube([[-1.2, 0.18, 0], [1.65, 0.04, 0]], 0.024, 18, 8), nerveMat);
    fNeuroG.add(fBrain, fSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não & Tủy sống Cá', 'nervous', fNeuroG, [-0.3, 0.5, 0]);

    const latG = new THREE.Group();
    const canalMat = vault.createUniqueMaterial('nerve_myelin', { color: 0x22d3ee });
    addEyePair(latG, -1.62, 0.14, 0.19, 0.095);
    for (const side of [-1, 1]) {
      const canalPts: Array<[number, number, number]> = [
        [-0.85, 0.12, side * 0.3],
        [-0.1, 0.15, side * 0.44],
        [0.8, 0.1, side * 0.35],
        [1.75, 0.03, side * 0.14],
      ];
      latG.add(new THREE.Mesh(makeTube(canalPts, 0.026, 20, 8), canalMat));
      for (const [nx, ny, nz] of canalPts) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), canalMat);
        node.position.set(nx, ny, nz);
        latG.add(node);
      }
    }
    registerLayeredGroup('fish_lateral_line', 'Đường Bên Cảm Nhận Sóng Nước & Mắt Cá', 'sensory', latG, [0.4, 0.1, 0.5]);

    // CIRCULATORY: 2-Chamber Heart + Ventral & Dorsal Aorta
    const fhG = new THREE.Group();
    const fVent = new THREE.Mesh(makeSculptedBlob(0.23, 0.21, 0.2, 18, 12), vault.createUniqueMaterial('cardiac_muscle', { color: 0x3b82f6 }));
    fVent.position.set(-1.12, -0.34, 0);
    const fAtrium = new THREE.Mesh(makeSculptedBlob(0.17, 0.16, 0.16, 16, 12), veinMat);
    fAtrium.position.set(-0.86, -0.24, 0);
    const ventralAorta = new THREE.Mesh(
      makeTube(
        [
          [-1.12, -0.26, 0],
          [-1.08, -0.12, 0],
          [-0.95, 0.04, 0],
        ],
        0.045,
        12,
        8
      ),
      veinMat
    );
    const dorsalAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.92, 0.14, 0],
          [0.15, 0.15, 0],
          [1.45, 0.04, 0],
        ],
        0.034,
        16,
        8
      ),
      arteryMat
    );
    fhG.add(fVent, fAtrium, ventralAorta, dorsalAorta);
    registerLayeredGroup('fish_heart_2', 'Tim 2 Ngăn Tuần Hoàn Đơn (Cá)', 'circulatory', fhG, [-0.55, -0.4, 0.4], (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 14))), 5);
      fVent.scale.setScalar(1 - b * 0.09);
    });

    // RESPIRATORY: 4 Pairs of Countercurrent Gill Arches
    const gillG = new THREE.Group();
    const archMat = vault.createUniqueMaterial('compact_bone', { color: 0xe2e8f0 });
    const lamellaMat = vault.createUniqueMaterial('arterial_vessel', { color: 0xef4444 });
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.31 - i * 0.015, 0.02, 8, 18, Math.PI * 0.88),
          archMat
        );
        arc.position.set(-1.08 + i * 0.105, 0.05, side * 0.2);
        arc.rotation.z = -Math.PI * 0.44;
        gillG.add(arc);

        const filamentFringe = new THREE.Mesh(
          new THREE.TorusGeometry(0.335 - i * 0.015, 0.025, 8, 18, Math.PI * 0.85),
          lamellaMat
        );
        filamentFringe.position.set(-1.06 + i * 0.105, 0.05, side * 0.2);
        filamentFringe.rotation.z = -Math.PI * 0.43;
        gillG.add(filamentFringe);
      }
    }
    registerLayeredGroup('fish_gills', '4 Đôi Cung Mang & Phiến Mang Ngược Dòng', 'respiratory', gillG, [-0.45, 0.35, 0.55], (t, r) => {
      gillG.scale.z = 1 + 0.08 * Math.sin(t * (r / 14));
    });

    // DIGESTIVE & HYDROSTATIC: Swim Bladder + GI Tract
    const sbG = new THREE.Group();
    const sbMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0xe0f2fe,
      opacity: 0.78,
      transparent: true,
      roughness: 0.15,
    });
    const sbAnt = new THREE.Mesh(makeSculptedBlob(0.45, 0.21, 0.21, 18, 12), sbMat);
    sbAnt.position.set(-0.08, 0.28, 0);
    const sbPost = new THREE.Mesh(
      makeSculptedBlob(0.55, 0.19, 0.19, 18, 12, (v) => {
        if (v.x > 0.1) v.y *= 1 - (v.x - 0.1) * 0.5;
      }),
      sbMat
    );
    sbPost.position.set(0.62, 0.26, 0);
    sbG.add(sbAnt, sbPost);
    registerLayeredGroup('fish_swim_bladder', 'Bong Bóng Khí Thủy Tĩnh 2 Ngăn', 'digestive', sbG, [0.25, 0.55, 0], (t, r) => {
      sbG.scale.setScalar(1 + 0.03 * Math.sin(t * (r / 20)));
    });

    const fDigG = new THREE.Group();
    const fLiver = new THREE.Mesh(makeSculptedBlob(0.24, 0.18, 0.18, 14, 10), liverMat);
    fLiver.position.set(-0.56, -0.14, 0.06);
    const fStomach = new THREE.Mesh(makeSculptedBlob(0.32, 0.18, 0.18, 14, 10), stomachMat);
    fStomach.position.set(-0.22, -0.16, -0.05);
    const fGut = new THREE.Mesh(makeTube([[-0.1, -0.18, 0], [0.55, -0.26, 0.06], [0.95, -0.22, 0]], 0.068, 14, 8), intestineMat);
    fDigG.add(fLiver, fStomach, fGut);
    registerLayeredGroup('animal_digestive', 'Gan, Dạ dày & Ruột Cá', 'digestive', fDigG, [0.1, -0.45, 0.35]);

    const fUrG = new THREE.Group();
    const ribbonKidney = new THREE.Mesh(makeTube([[-0.55, 0.42, 0], [0.85, 0.35, 0]], 0.048, 14, 8), kidneyMat);
    fUrG.add(ribbonKidney);
    registerLayeredGroup('animal_kidneys', 'Thận Dải Lưng & Điều hòa Thẩm thấu', 'urinary', fUrG, [0.2, 0.35, -0.35]);
  }

  // Register any sub-organ anchor tags if present
  organGroups.forEach((grp, id) => {
    grp.traverse((child) => {
      if (child !== grp && child.userData.focusAnchorFor) {
        subOrganGroups.set(String(child.userData.focusAnchorFor), child);
      }
    });
    if (!subOrganGroups.has(id)) {
      tagSubOrgan(grp, id, id, String(grp.userData.partLabel || id), grp.userData.systemKey as AnatomySystemKey);
    }
  });

  const allOrganIds = Array.from(organGroups.keys());
  const allSelectableIds = Array.from(new Set([...allOrganIds, ...subOrganGroups.keys()]));

  const applyState = (cfg: AnatomyVisibilityConfig, simTime: number, bpm = 72) => {
    const exp = cfg.explode;

    const sOpacity = cfg.xray ? Math.min(0.14, cfg.skinOpacity) : cfg.skinOpacity;
    skinGroup.visible = sOpacity > 0.02 && !cfg.isolatedPartId;
    skinMat.opacity = sOpacity;
    skinMat.transparent = true;
    skinMat.depthWrite = sOpacity > 0.72;

    const mOpacity = cfg.xray ? Math.min(0.16, cfg.muscleOpacity) : cfg.muscleOpacity;
    muscleMat.opacity = mOpacity;
    muscleMat.transparent = mOpacity < 0.99;
    muscleMat.depthWrite = mOpacity > 0.72;

    const bOpacity = cfg.xray ? Math.min(0.28, cfg.boneOpacity) : cfg.boneOpacity;
    boneMat.opacity = bOpacity;
    boneMat.transparent = bOpacity < 0.99;
    boneMat.depthWrite = bOpacity > 0.72;

    lungMat.opacity = cfg.xray ? 0.34 : 0.88;

    // Run live physiological heartbeat/breathing/swimming-bladder animations
    for (const cb of animCallbacks) {
      cb(simTime, bpm);
    }

    // Explode each registered organ cleanly along its anatomical direction
    for (const [orgId, grp] of organGroups.entries()) {
      const dir = (grp.userData.explodeDir as [number, number, number]) || [0, 0, 0];
      grp.position.set(dir[0] * exp * 0.95, dir[1] * exp * 0.95, dir[2] * exp * 0.95);

      const sysKey = grp.userData.systemKey as AnatomySystemKey;
      const sysOn = cfg.enabledSystems[sysKey];
      const decision = resolvePartVisibilityState(orgId, {
        allPartIds: allSelectableIds,
        hiddenPartIds: cfg.hiddenPartIds,
        isolatedPartId: cfg.isolatedPartId,
      });

      const isolatedMatchesGroup = cfg.isolatedPartId === orgId;
      grp.visible = Boolean(sysOn && decision.visible);
      if (sysKey === 'muscular' && mOpacity <= 0.02 && !isolatedMatchesGroup) {
        grp.visible = false;
      }
      if (sysKey === 'skeletal' && bOpacity <= 0.02 && !isolatedMatchesGroup) {
        grp.visible = false;
      }

      const isHighlighted = Boolean(cfg.highlightedPartId) && cfg.highlightedPartId === orgId;

      grp.traverse((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (!m || !('opacity' in m)) return;
        if (m.userData.__origOpacity === undefined) {
          m.userData.__origOpacity = m.opacity;
          m.userData.__origTransparent = m.transparent;
          m.userData.__origEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
          m.userData.__origEmissiveInt = m.emissiveIntensity ?? 0;
        }
        const isManagedLayerMat = m === muscleMat || m === boneMat || m === lungMat || m === skinMat;

        if (decision.dimmed) {
          m.transparent = true;
          m.opacity = Math.min(m.opacity, 0.14);
          m.depthWrite = false;
        } else if (!isManagedLayerMat) {
          m.transparent = Boolean(m.userData.__origTransparent);
          m.opacity = Number(m.userData.__origOpacity ?? 1);
          m.depthWrite = !m.transparent || m.opacity > 0.72;
        }

        if (m.emissive) {
          if (isHighlighted) {
            m.emissive.setHex(0x14b8a6);
            m.emissiveIntensity = 0.24 + Math.sin(simTime * 4) * 0.08;
          } else {
            m.emissive.setHex(Number(m.userData.__origEmissiveHex ?? 0x000000));
            m.emissiveIntensity = Number(m.userData.__origEmissiveInt ?? 0);
          }
        }
      });
    }
  };

  return {
    root,
    interactables,
    systemGroups,
    skinGroup,
    organGroups,
    subOrganGroups,
    replaceOrganWithGltf: () => false,
    restoreProceduralOrgan: () => false,
    hasGltfOverride: () => false,
    applyState,
  };
}

