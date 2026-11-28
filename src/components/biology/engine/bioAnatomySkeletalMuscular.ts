import * as THREE from 'three';
import type { BioMaterialVault } from './bioMaterials';
import type { AnatomySystemKey } from './bioAnatomyBuilder';
import {
  buildSculptedLobeGeometry,
  buildTube,
  tagOrgan,
  tagSubOrgan
} from './bioAnatomyPrimitives';

export interface SkeletalMuscularBuildOutput {
  skeletalGroup: THREE.Group;
  muscularGroup: THREE.Group;
  skullMandibleGroup: THREE.Group;
  spineRibcageGroup: THREE.Group;
  pelvisLimbsGroup: THREE.Group;
  pectoralCoreGroup: THREE.Group;
  limbMusclesGroup: THREE.Group;
}

export function buildSkeletalAndMuscularSystems(params: {
  vault: BioMaterialVault;
  boneMat: THREE.MeshPhysicalMaterial;
  cartilageMat: THREE.MeshPhysicalMaterial;
  muscleMat: THREE.MeshPhysicalMaterial;
  systemGroups: Record<AnatomySystemKey, THREE.Group>;
  organGroups: Map<string, THREE.Group>;
  subOrganGroups: Map<string, THREE.Object3D>;
  interactables: THREE.Object3D[];
  segMed: number;
}): SkeletalMuscularBuildOutput {
  const {
    vault,
    boneMat,
    cartilageMat,
    muscleMat,
    systemGroups,
    organGroups,
    subOrganGroups,
    interactables,
    segMed
  } = params;

  const tendonMat = vault.getMaterial('cartilage', { color: 0xe2e8f0, roughness: 0.42 });

  // =========================================================
  // 2. SKELETAL SYSTEM (Skull+Mandible, 24-Vertebra Spine+12-Rib Cage, Pelvis+Detailed Limbs)
  // =========================================================
  const skeletalGroup = new THREE.Group();
  systemGroups.skeletal.add(skeletalGroup);
  organGroups.set('skeletal_frame', skeletalGroup);

  // 2A. Skull & Mandible (with orbital depressions, zygomatic arches, nasal ridge, maxilla, teeth silhouette)
  const skullMandibleGroup = new THREE.Group();
  skeletalGroup.add(skullMandibleGroup);

  const cranium = new THREE.Mesh(
    buildSculptedLobeGeometry(0.185, 0.21, 0.225, segMed + 4, segMed, (v, n) => {
      // Narrow lower facial skeleton anteriorly
      if (v.y < -0.02 && v.z > 0.02) {
        v.z *= 0.86;
        v.x *= 0.74;
      }
      // Occipital bulge
      if (v.y > 0.02 && v.z < -0.02) v.z *= 1.08;
      // Carve distinct bilateral eye orbit depressions anteriorly
      if (n.z > 0.55 && Math.abs(v.x) > 0.026 && Math.abs(v.x) < 0.092 && v.y > -0.03 && v.y < 0.055) {
        v.z -= 0.038;
      }
      // Nasal bridge + piriform recess
      if (n.z > 0.7 && Math.abs(v.x) < 0.024 && v.y > -0.055 && v.y < 0.025) {
        v.z += v.y > -0.015 ? 0.022 : -0.02;
      }
    }),
    boneMat
  );
  cranium.position.set(0, 1.455, -0.005);
  skullMandibleGroup.add(cranium);

  // Zygomatic cheekbones + Orbital rims + Maxilla tooth arcade
  for (const side of [-1, 1]) {
    const zygoma = new THREE.Mesh(
      buildTube(
        [
          [side * 0.088, 1.41, 0.135],
          [side * 0.135, 1.41, 0.08],
          [side * 0.145, 1.415, 0.01]
        ],
        0.015,
        10,
        7
      ),
      boneMat
    );
    const orbitRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 16), boneMat);
    orbitRim.position.set(side * 0.056, 1.445, 0.165);
    orbitRim.rotation.y = side * 0.18;
    skullMandibleGroup.add(zygoma, orbitRim);
  }

  const maxillaArch = new THREE.Mesh(
    buildTube(
      [
        [-0.062, 1.335, 0.095],
        [-0.042, 1.33, 0.155],
        [0, 1.328, 0.172],
        [0.042, 1.33, 0.155],
        [0.062, 1.335, 0.095]
      ],
      0.014,
      14,
      8
    ),
    tendonMat
  );
  const mandible = new THREE.Mesh(
    buildTube(
      [
        [-0.105, 1.365, 0.01],
        [-0.098, 1.255, 0.05],
        [-0.065, 1.225, 0.13],
        [0, 1.215, 0.162],
        [0.065, 1.225, 0.13],
        [0.098, 1.255, 0.05],
        [0.105, 1.365, 0.01]
      ],
      0.021,
      20,
      8,
      (t) => 0.8 + Math.sin(t * Math.PI) * 0.35
    ),
    boneMat
  );
  skullMandibleGroup.add(maxillaArch, mandible);
  tagSubOrgan(
    skullMandibleGroup,
    'skull_mandible',
    'skeletal_frame',
    'Hộp sọ & Xương hàm dưới',
    'skeletal',
    subOrganGroups
  );

  // 2B. Spine (24 Vertebrae + Sacrum) & 12-Pair Ribcage + Sternum
  const spineRibcageGroup = new THREE.Group();
  skeletalGroup.add(spineRibcageGroup);

  const vertebraBodyGeo = buildSculptedLobeGeometry(0.048, 0.022, 0.044, 12, 8, (v) => {
    if (v.z < -0.012) v.x *= 0.62;
  });
  const spinousGeo = buildSculptedLobeGeometry(0.012, 0.016, 0.036, 8, 6, (v) => {
    if (v.z < 0) v.y -= 0.01;
  });
  const transverseGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.095, 6);
  transverseGeo.rotateZ(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.012, 12);

  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = -0.11 + t * 1.31; // L5 up to C1
    const sCurve = Math.sin(t * Math.PI * 2.1) * 0.038;
    const zCurve = sCurve - 0.135;
    const scaleFactor = i < 6 ? 1.15 - i * 0.02 : i < 18 ? 0.96 : 0.76;

    const vert = new THREE.Mesh(vertebraBodyGeo, boneMat);
    vert.position.set(0, y, zCurve);
    vert.scale.setScalar(scaleFactor);

    const spinous = new THREE.Mesh(spinousGeo, boneMat);
    spinous.position.set(0, y - 0.004, zCurve - 0.044 * scaleFactor);
    spinous.scale.setScalar(scaleFactor);

    const trans = new THREE.Mesh(transverseGeo, boneMat);
    trans.position.set(0, y, zCurve - 0.024 * scaleFactor);
    trans.scale.setScalar(scaleFactor);

    spineRibcageGroup.add(vert, spinous, trans);

    if (i < 23) {
      const disc = new THREE.Mesh(discGeo, cartilageMat);
      disc.position.set(0, y + 0.028, zCurve);
      disc.scale.setScalar(scaleFactor);
      spineRibcageGroup.add(disc);
    }
  }

  const sacrum = new THREE.Mesh(
    buildSculptedLobeGeometry(0.096, 0.132, 0.048, 14, 10, (v) => {
      if (v.y < 0) {
        const t = Math.abs(v.y) / 0.132;
        v.x *= 1 - t * 0.72;
      }
      v.z -= 0.015;
    }),
    boneMat
  );
  sacrum.position.set(0, -0.185, -0.13);
  spineRibcageGroup.add(sacrum);

  // Sculpted anatomical sternum (Manubrium + Body + Xiphoid process)
  const manubrium = new THREE.Mesh(
    buildSculptedLobeGeometry(0.056, 0.068, 0.02, 12, 10, (v) => {
      if (v.y > 0) v.x *= 1.18;
      if (v.y < 0) v.x *= 0.66;
    }),
    boneMat
  );
  manubrium.position.set(0, 0.79, 0.215);
  manubrium.rotation.x = -0.15;

  const sternumBody = new THREE.Mesh(
    buildSculptedLobeGeometry(0.036, 0.165, 0.018, 12, 10, (v) => {
      if (v.y < -0.1) v.x *= 0.62;
    }),
    boneMat
  );
  sternumBody.position.set(0, 0.58, 0.242);
  sternumBody.rotation.x = -0.09;

  const xiphoid = new THREE.Mesh(
    buildSculptedLobeGeometry(0.018, 0.042, 0.012, 10, 8, (v) => {
      if (v.y < 0) {
        v.x *= 0.35;
        v.z *= 0.45;
      }
    }),
    cartilageMat
  );
  xiphoid.position.set(0, 0.39, 0.252);
  spineRibcageGroup.add(manubrium, sternumBody, xiphoid);

  // 11 visible rib pairs (7 true, 3 false curving into costal arch, 2 floating ribs)
  for (let r = 0; r < 11; r++) {
    const frac = r / 10;
    const yRear = 0.87 - frac * 0.62;
    const yFront = yRear - 0.1;
    const width = 0.24 + Math.sin(frac * Math.PI * 0.88) * 0.165;
    const depth = 0.205 + Math.sin(frac * Math.PI * 0.92) * 0.072;

    for (const side of [-1, 1]) {
      if (r < 9) {
        const ribPts: Array<[number, number, number]> = [
          [side * 0.04, yRear, -0.135],
          [side * (width * 0.76), yRear - 0.025, -0.06],
          [side * width, (yRear + yFront) * 0.5, 0.065],
          [side * (width * 0.58), yFront, depth]
        ];
        spineRibcageGroup.add(new THREE.Mesh(buildTube(ribPts, 0.0135, 16, 8), boneMat));

        const costStart: [number, number, number] = [side * (width * 0.58), yFront, depth];
        const costEnd: [number, number, number] =
          r < 6
            ? [side * 0.038, yFront + 0.025, 0.238]
            : [side * (0.045 + (r - 5) * 0.05), 0.41 + (6 - r) * 0.01, 0.235];
        spineRibcageGroup.add(new THREE.Mesh(buildTube([costStart, costEnd], 0.0115, 8, 7), cartilageMat));
      } else {
        // Floating ribs 11–12
        const floatPts: Array<[number, number, number]> = [
          [side * 0.04, yRear, -0.13],
          [side * (width * 0.62), yRear - 0.03, -0.05],
          [side * (width * 0.78), yFront - 0.02, 0.05]
        ];
        spineRibcageGroup.add(new THREE.Mesh(buildTube(floatPts, 0.011, 10, 7), boneMat));
      }
    }
  }
  tagSubOrgan(
    spineRibcageGroup,
    'spine_ribcage',
    'skeletal_frame',
    'Cột sống & Lồng ngực',
    'skeletal',
    subOrganGroups
  );

  // 2C. Pelvis, Scapulae, Clavicles, Limb Long Bones, Patella, Hands & Feet
  const pelvisLimbsGroup = new THREE.Group();
  skeletalGroup.add(pelvisLimbsGroup);

  for (const side of [-1, 1]) {
    // S-shaped Clavicle
    const clavicle = new THREE.Mesh(
      buildTube(
        [
          [side * 0.045, 0.84, 0.21],
          [side * 0.19, 0.865, 0.155],
          [side * 0.34, 0.845, 0.07],
          [side * 0.445, 0.83, -0.01]
        ],
        0.017,
        14,
        8
      ),
      boneMat
    );
    // Dorsal Triangular Scapula + Scapular Spine
    const scapula = new THREE.Mesh(
      buildSculptedLobeGeometry(0.105, 0.135, 0.018, 12, 10, (v) => {
        if (v.y < 0) {
          const t = Math.abs(v.y) / 0.135;
          v.x *= 1 - t * 0.65;
        }
      }),
      boneMat
    );
    scapula.position.set(side * 0.265, 0.69, -0.185);
    scapula.rotation.y = side * -0.24;

    // Pelvic Ilium Wing + Ischial/Pubic Arch
    const ilium = new THREE.Mesh(
      buildSculptedLobeGeometry(0.145, 0.165, 0.095, 14, 12, (v) => {
        if (v.y < 0) v.x *= 0.68;
        if (v.y > 0.08) v.z *= 1.15;
      }),
      boneMat
    );
    ilium.position.set(side * 0.205, -0.125, -0.025);
    ilium.rotation.z = side * -0.34;
    ilium.rotation.y = side * 0.22;

    const pubicRamus = new THREE.Mesh(
      buildTube(
        [
          [side * 0.19, -0.2, 0.02],
          [side * 0.11, -0.27, 0.105],
          [0, -0.25, 0.125]
        ],
        0.022,
        10,
        8
      ),
      boneMat
    );

    // Humerus (with proximal head & distal condyles) + parallel Radius/Ulna + Hand Metacarpals
    const humeralHead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), cartilageMat);
    humeralHead.position.set(side * 0.46, 0.79, -0.005);
    const humerus = new THREE.Mesh(
      buildTube(
        [
          [side * 0.46, 0.785, -0.005],
          [side * 0.54, 0.52, -0.015],
          [side * 0.615, 0.26, 0.01]
        ],
        0.025,
        12,
        8,
        (t) => 1.1 - Math.sin(t * Math.PI) * 0.22
      ),
      boneMat
    );
    const radius = new THREE.Mesh(
      buildTube(
        [
          [side * 0.625, 0.245, 0.022],
          [side * 0.685, -0.03, 0.045]
        ],
        0.015,
        10,
        7
      ),
      boneMat
    );
    const ulna = new THREE.Mesh(
      buildTube(
        [
          [side * 0.6, 0.25, -0.008],
          [side * 0.655, -0.03, 0.012]
        ],
        0.014,
        10,
        7
      ),
      boneMat
    );
    // Metacarpal rays
    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(
        buildTube(
          [
            [side * 0.675, -0.05, 0.03 + f * 0.018],
            [side * 0.71, -0.18, 0.035 + f * 0.024]
          ],
          0.008,
          6,
          6
        ),
        boneMat
      );
      pelvisLimbsGroup.add(finger);
    }

    // Femur (head + neck + shaft + condyles) + Patella + Tibia & Fibula + Foot arch
    const femoralHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), cartilageMat);
    femoralHead.position.set(side * 0.19, -0.23, -0.01);
    const femur = new THREE.Mesh(
      buildTube(
        [
          [side * 0.19, -0.23, -0.01],
          [side * 0.255, -0.27, 0.0],
          [side * 0.23, -0.62, 0.02],
          [side * 0.21, -0.89, 0.01]
        ],
        0.034,
        14,
        8,
        (t) => 1.08 - Math.sin(t * Math.PI) * 0.2
      ),
      boneMat
    );
    const patella = new THREE.Mesh(buildSculptedLobeGeometry(0.028, 0.032, 0.018, 10, 8, () => {}), boneMat);
    patella.position.set(side * 0.21, -0.9, 0.062);

    const tibia = new THREE.Mesh(
      buildTube(
        [
          [side * 0.205, -0.93, 0.012],
          [side * 0.205, -1.56, 0.0]
        ],
        0.026,
        12,
        8
      ),
      boneMat
    );
    const fibula = new THREE.Mesh(
      buildTube(
        [
          [side * 0.242, -0.95, -0.01],
          [side * 0.238, -1.56, -0.01]
        ],
        0.012,
        10,
        7
      ),
      boneMat
    );
    const footBones = new THREE.Mesh(
      buildTube(
        [
          [side * 0.21, -1.61, -0.025],
          [side * 0.21, -1.66, 0.05],
          [side * 0.21, -1.68, 0.155]
        ],
        0.024,
        10,
        8,
        (t) => 1.1 - t * 0.4
      ),
      boneMat
    );

    pelvisLimbsGroup.add(
      clavicle,
      scapula,
      ilium,
      pubicRamus,
      humeralHead,
      humerus,
      radius,
      ulna,
      femoralHead,
      femur,
      patella,
      tibia,
      fibula,
      footBones
    );
  }
  tagSubOrgan(
    pelvisLimbsGroup,
    'pelvis_limbs',
    'skeletal_frame',
    'Khung chậu & Xương Tứ chi',
    'skeletal',
    subOrganGroups
  );

  tagOrgan(skeletalGroup, 'skeletal_frame', 'Bộ xương (Sọ · Lồng ngực · Cột sống)', 'skeletal');
  interactables.push(skeletalGroup);

  // =========================================================
  // 3. MUSCULAR SYSTEM (Neck SCM, Trapezius, Pectorals, Abs, Lats, Delts, Biceps, Quads, Calves)
  // =========================================================
  const muscularGroup = new THREE.Group();
  systemGroups.muscular.add(muscularGroup);
  organGroups.set('muscular_system', muscularGroup);

  const pectoralCoreGroup = new THREE.Group();
  const limbMusclesGroup = new THREE.Group();
  muscularGroup.add(pectoralCoreGroup, limbMusclesGroup);

  // Linea alba central abdominal tendon
  const lineaAlba = new THREE.Mesh(
    buildTube(
      [
        [0, 0.48, 0.238],
        [0, 0.22, 0.24],
        [0, -0.08, 0.215]
      ],
      0.011,
      10,
      6
    ),
    tendonMat
  );
  pectoralCoreGroup.add(lineaAlba);

  for (const side of [-1, 1]) {
    // Neck Sternocleidomastoid
    const scm = new THREE.Mesh(
      buildTube(
        [
          [side * 0.11, 1.24, -0.03],
          [side * 0.065, 1.04, 0.065],
          [side * 0.025, 0.87, 0.195]
        ],
        0.024,
        10,
        8
      ),
      muscleMat
    );

    // Pectoralis Major fan
    const pec = new THREE.Mesh(
      buildSculptedLobeGeometry(0.185, 0.145, 0.076, 16, 12, (v) => {
        if (v.x * side < 0) v.z *= 0.82;
        if (v.y < -0.05) v.z *= 0.72;
      }),
      muscleMat
    );
    pec.position.set(side * 0.185, 0.68, 0.215);
    pec.rotation.y = side * -0.24;

    // Dorsal Trapezius & Latissimus Dorsi
    const trap = new THREE.Mesh(
      buildSculptedLobeGeometry(0.16, 0.19, 0.045, 14, 10, (v) => {
        if (v.y > 0) v.x *= 0.45;
      }),
      muscleMat
    );
    trap.position.set(side * 0.13, 0.84, -0.185);
    trap.rotation.z = side * 0.24;

    const lat = new THREE.Mesh(
      buildSculptedLobeGeometry(0.175, 0.22, 0.055, 14, 10, (v) => {
        if (v.y < 0) v.x *= 0.62;
      }),
      muscleMat
    );
    lat.position.set(side * 0.19, 0.46, -0.165);
    lat.rotation.y = side * 0.28;

    // External Oblique flank
    const oblique = new THREE.Mesh(
      buildSculptedLobeGeometry(0.085, 0.195, 0.115, 12, 10, () => {}),
      muscleMat
    );
    oblique.position.set(side * 0.265, 0.2, 0.08);
    oblique.rotation.z = side * -0.08;

    pectoralCoreGroup.add(scm, pec, trap, lat, oblique);

    // 4 pairs of Rectus Abdominis segments
    for (let row = 0; row < 4; row++) {
      const ab = new THREE.Mesh(
        buildSculptedLobeGeometry(0.084, 0.062, 0.048, 10, 8, () => {}),
        muscleMat
      );
      ab.position.set(side * 0.088, 0.43 - row * 0.135, 0.215 - row * 0.008);
      pectoralCoreGroup.add(ab);
    }

    // Limb Muscles: Deltoid, Biceps, Forearm Flexors, Gluteus, Quadriceps, Calves
    const deltoid = new THREE.Mesh(
      buildSculptedLobeGeometry(0.108, 0.148, 0.108, 14, 12, (v) => {
        if (v.y < 0) {
          v.x *= 0.62;
          v.z *= 0.62;
        }
      }),
      muscleMat
    );
    deltoid.position.set(side * 0.48, 0.74, 0.0);
    deltoid.rotation.z = side * 0.22;

    const bicep = new THREE.Mesh(
      buildSculptedLobeGeometry(0.068, 0.175, 0.072, 12, 10, () => {}),
      muscleMat
    );
    bicep.position.set(side * 0.56, 0.46, 0.015);
    bicep.rotation.z = side * 0.18;

    const forearmMuscle = new THREE.Mesh(
      buildSculptedLobeGeometry(0.056, 0.16, 0.058, 12, 10, (v) => {
        if (v.y < 0) {
          v.x *= 0.58;
          v.z *= 0.58;
        }
      }),
      muscleMat
    );
    forearmMuscle.position.set(side * 0.64, 0.12, 0.025);
    forearmMuscle.rotation.z = side * 0.16;

    const gluteus = new THREE.Mesh(
      buildSculptedLobeGeometry(0.145, 0.155, 0.115, 14, 12, () => {}),
      muscleMat
    );
    gluteus.position.set(side * 0.175, -0.19, -0.145);

    const quad = new THREE.Mesh(
      buildSculptedLobeGeometry(0.118, 0.325, 0.128, 14, 12, (v) => {
        if (v.y < 0) v.x *= 0.74;
      }),
      muscleMat
    );
    quad.position.set(side * 0.225, -0.52, 0.035);

    const calf = new THREE.Mesh(
      buildSculptedLobeGeometry(0.076, 0.215, 0.088, 12, 10, (v) => {
        if (v.y < 0) {
          v.x *= 0.55;
          v.z *= 0.55;
        }
      }),
      muscleMat
    );
    calf.position.set(side * 0.22, -1.16, -0.028);

    limbMusclesGroup.add(deltoid, bicep, forearmMuscle, gluteus, quad, calf);
  }

  tagSubOrgan(
    pectoralCoreGroup,
    'pectoral_core_muscles',
    'muscular_system',
    'Cơ Thân mình (Ngực, Bụng & Lưng)',
    'muscular',
    subOrganGroups
  );
  tagSubOrgan(
    limbMusclesGroup,
    'limb_muscles',
    'muscular_system',
    'Cơ Tứ chi (Vai, Tay & Đùi – Bắp chân)',
    'muscular',
    subOrganGroups
  );
  tagOrgan(muscularGroup, 'muscular_system', 'Hệ Cơ bắp (Ngực · Vai · Bụng · Tứ chi)', 'muscular');
  interactables.push(muscularGroup);

  return {
    skeletalGroup,
    muscularGroup,
    skullMandibleGroup,
    spineRibcageGroup,
    pelvisLimbsGroup,
    pectoralCoreGroup,
    limbMusclesGroup
  };
}
