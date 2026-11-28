import * as THREE from 'three';
import type { BioMaterialVault } from './bioMaterials';
import type { AnatomySystemKey } from './bioAnatomyBuilder';
import {
  buildSculptedLobeGeometry,
  buildTube,
  tagOrgan,
  tagSubOrgan
} from './bioAnatomyPrimitives';

export interface VisceraBuildOutput {
  heartCluster: THREE.Group;
  respGroup: THREE.Group;
  liverGroup: THREE.Group;
  giGroup: THREE.Group;
}

export function buildHumanVisceraAndNeuroVascular(params: {
  vault: BioMaterialVault;
  boneMat: THREE.MeshPhysicalMaterial;
  cartilageMat: THREE.MeshPhysicalMaterial;
  muscleMat: THREE.MeshPhysicalMaterial;
  cardiacMat: THREE.MeshPhysicalMaterial;
  arteryMat: THREE.MeshPhysicalMaterial;
  veinMat: THREE.MeshPhysicalMaterial;
  lungMat: THREE.MeshPhysicalMaterial;
  liverMat: THREE.MeshPhysicalMaterial;
  stomachMat: THREE.MeshPhysicalMaterial;
  intestineMat: THREE.MeshPhysicalMaterial;
  colonMat: THREE.MeshPhysicalMaterial;
  gallMat: THREE.MeshPhysicalMaterial;
  brainMat: THREE.MeshPhysicalMaterial;
  nerveMat: THREE.MeshPhysicalMaterial;
  kidneyMat: THREE.MeshPhysicalMaterial;
  bladderMat: THREE.MeshPhysicalMaterial;
  endocrineMat: THREE.MeshPhysicalMaterial;
  systemGroups: Record<AnatomySystemKey, THREE.Group>;
  organGroups: Map<string, THREE.Group>;
  subOrganGroups: Map<string, THREE.Object3D>;
  interactables: THREE.Object3D[];
  segHi: number;
  segMed: number;
}): VisceraBuildOutput {
  const {
    vault,
    boneMat,
    cartilageMat,
    muscleMat,
    cardiacMat,
    arteryMat,
    veinMat,
    lungMat,
    liverMat,
    stomachMat,
    intestineMat,
    colonMat,
    gallMat,
    brainMat,
    nerveMat,
    kidneyMat,
    bladderMat,
    endocrineMat,
    systemGroups,
    organGroups,
    subOrganGroups,
    interactables,
    segHi,
    segMed
  } = params;

  // =========================================================
  // 4. NERVOUS SYSTEM (Cerebrum, Cerebellum, Brainstem, Spinal Cord + Plexuses)
  // =========================================================
  const brainGroup = new THREE.Group();
  systemGroups.nervous.add(brainGroup);
  organGroups.set('brain_nervous', brainGroup);

  const cerebrumGrp = new THREE.Group();
  cerebrumGrp.userData.focusAnchorFor = 'brain_nervous';
  brainGroup.add(cerebrumGrp);

  for (const side of [-1, 1]) {
    const hemiGeo = buildSculptedLobeGeometry(0.102, 0.135, 0.178, segHi, segMed, (v, n) => {
      if (v.x * side < 0) v.x *= 0.16;
      const gyri = Math.sin(n.y * 16 + n.z * 12) * Math.cos(n.x * 14 - n.z * 10) * 0.0085;
      v.addScaledVector(n, gyri);
      // Temporal lobe bulge
      if (v.y < -0.02 && v.z > -0.04 && v.z < 0.09) v.x += side * 0.018;
      // Lateral Sylvian sulcus crease
      if (Math.abs(v.y + 0.02 - v.z * 0.35) < 0.018 && v.x * side > 0.04) {
        v.x -= side * 0.009;
      }
    });
    const hemi = new THREE.Mesh(hemiGeo, brainMat);
    hemi.position.set(side * 0.05, 1.485, -0.005);
    cerebrumGrp.add(hemi);
  }
  tagSubOrgan(cerebrumGrp, 'cerebrum', 'brain_nervous', 'Đại não (Cerebrum)', 'nervous', subOrganGroups);

  const cerebellumGrp = new THREE.Group();
  const cerebellum = new THREE.Mesh(
    buildSculptedLobeGeometry(0.118, 0.068, 0.082, 20, 14, (v, n) => {
      const folia = Math.sin(n.y * 32) * 0.0045;
      v.addScaledVector(n, folia);
      if (Math.abs(v.x) < 0.02) v.z -= 0.008;
    }),
    vault.getMaterial('brain_cortex', { color: 0xc9827a })
  );
  cerebellum.position.set(0, 1.34, -0.105);
  cerebellumGrp.add(cerebellum);
  brainGroup.add(cerebellumGrp);
  tagSubOrgan(cerebellumGrp, 'cerebellum', 'brain_nervous', 'Tiểu não (Cerebellum)', 'nervous', subOrganGroups);

  const brainstemGrp = new THREE.Group();
  const stemMat = vault.getMaterial('nerve_myelin', { color: 0xf1d3a1 });
  const stemTube = new THREE.Mesh(
    buildTube(
      [
        [0, 1.41, -0.03],
        [0, 1.34, -0.05],
        [0, 1.24, -0.075]
      ],
      0.024,
      14,
      10
    ),
    stemMat
  );
  const pons = new THREE.Mesh(buildSculptedLobeGeometry(0.032, 0.028, 0.028, 12, 10, () => {}), stemMat);
  pons.position.set(0, 1.355, -0.038);
  brainstemGrp.add(stemTube, pons);
  brainGroup.add(brainstemGrp);
  tagSubOrgan(brainstemGrp, 'brainstem', 'brain_nervous', 'Thân não (Cầu não & Hành não)', 'nervous', subOrganGroups);

  const spinalCordGrp = new THREE.Group();
  const spinalCord = new THREE.Mesh(
    buildTube(
      [
        [0, 1.25, -0.075],
        [0, 1.08, -0.115],
        [0, 0.72, -0.14],
        [0, 0.25, -0.11],
        [0, -0.12, -0.13]
      ],
      0.017,
      28,
      10
    ),
    nerveMat
  );
  spinalCordGrp.add(spinalCord);

  for (const side of [-1, 1]) {
    // Brachial plexus + ulnar/median arm nerves
    const brachial = new THREE.Mesh(
      buildTube(
        [
          [0, 0.9, -0.12],
          [side * 0.22, 0.81, -0.05],
          [side * 0.48, 0.68, -0.01],
          [side * 0.56, 0.42, 0.0],
          [side * 0.65, 0.06, 0.025]
        ],
        0.0085,
        18,
        6
      ),
      nerveMat
    );
    // Thoracic intercostal nerve branches
    for (let ic = 0; ic < 4; ic++) {
      const yIc = 0.75 - ic * 0.12;
      const icNerve = new THREE.Mesh(
        buildTube(
          [
            [0, yIc, -0.13],
            [side * 0.24, yIc - 0.03, -0.03],
            [side * 0.26, yIc - 0.07, 0.14]
          ],
          0.0045,
          10,
          5
        ),
        nerveMat
      );
      spinalCordGrp.add(icNerve);
    }
    // Sciatic + tibial leg nerve
    const sciatic = new THREE.Mesh(
      buildTube(
        [
          [0, -0.08, -0.12],
          [side * 0.16, -0.22, -0.06],
          [side * 0.21, -0.62, -0.02],
          [side * 0.21, -1.02, -0.01],
          [side * 0.21, -1.48, 0.0]
        ],
        0.0095,
        18,
        6
      ),
      nerveMat
    );
    spinalCordGrp.add(brachial, sciatic);
  }
  brainGroup.add(spinalCordGrp);
  tagSubOrgan(
    spinalCordGrp,
    'spinal_cord',
    'brain_nervous',
    'Tủy sống & Dây thần kinh ngoại biên',
    'nervous',
    subOrganGroups
  );

  tagOrgan(brainGroup, 'brain_nervous', 'Não bộ & Hệ Thần kinh', 'nervous');
  interactables.push(brainGroup);

  // =========================================================
  // 5. CIRCULATORY SYSTEM (Heart 4 Chambers + Coronaries, Aortic/Arterial Tree, Venous Tree)
  // =========================================================
  const heartGroup = new THREE.Group();
  systemGroups.circulatory.add(heartGroup);
  organGroups.set('heart_circulatory', heartGroup);

  const heartCluster = new THREE.Group();
  heartCluster.userData.focusAnchorFor = 'heart_circulatory';
  heartCluster.position.set(0.052, 0.585, 0.088);
  heartGroup.add(heartCluster);

  const ventricularCone = new THREE.Mesh(
    buildSculptedLobeGeometry(0.112, 0.142, 0.102, segHi, segMed, (v) => {
      if (v.y < 0) {
        const t = Math.abs(v.y) / 0.142;
        v.x = v.x * (1 - t * 0.56) + t * 0.044;
        v.z = v.z * (1 - t * 0.54) + t * 0.026;
      }
      v.z -= Math.exp(-Math.pow(v.x * 13, 2)) * 0.014;
    }),
    cardiacMat
  );
  const rightAtrium = new THREE.Mesh(
    buildSculptedLobeGeometry(0.06, 0.066, 0.058, 14, 12, (v) => {
      if (v.z > 0.01 && v.x > 0) v.z += 0.014; // right auricle
    }),
    veinMat
  );
  rightAtrium.position.set(-0.072, 0.082, 0.01);

  const leftAtrium = new THREE.Mesh(
    buildSculptedLobeGeometry(0.06, 0.06, 0.058, 14, 12, (v) => {
      if (v.z > 0.01 && v.x > 0) v.x += 0.014; // left auricle
    }),
    cardiacMat
  );
  leftAtrium.position.set(0.054, 0.092, -0.018);

  // Coronary arteries (LAD & LCX) embracing anterior interventricular sulcus
  const corMat = vault.getMaterial('arterial_vessel', { color: 0xfb7185 });
  const lad = new THREE.Mesh(
    buildTube(
      [
        [0.01, 0.055, 0.088],
        [0.006, 0.0, 0.102],
        [0.028, -0.072, 0.088],
        [0.045, -0.125, 0.05]
      ],
      0.007,
      14,
      7,
      (t) => 1 - t * 0.55
    ),
    corMat
  );
  const lcx = new THREE.Mesh(
    buildTube(
      [
        [0.01, 0.055, 0.088],
        [0.068, 0.038, 0.065],
        [0.096, 0.005, 0.01]
      ],
      0.006,
      10,
      6
    ),
    corMat
  );
  heartCluster.add(ventricularCone, rightAtrium, leftAtrium, lad, lcx);
  tagSubOrgan(
    heartCluster,
    'heart_chambers',
    'heart_circulatory',
    'Khối Buồng Tim & Động mạch vành',
    'circulatory',
    subOrganGroups
  );

  // 5B. Aortic Arch + Systemic Arterial Tree
  const aorticGroup = new THREE.Group();
  const aorta = new THREE.Mesh(
    buildTube(
      [
        [0.04, 0.65, 0.082],
        [0.03, 0.815, 0.06],
        [0.078, 0.865, 0.0],
        [0.048, 0.72, -0.072],
        [0.02, 0.3, -0.062],
        [0.015, -0.05, -0.042]
      ],
      0.025,
      28,
      10
    ),
    arteryMat
  );
  aorticGroup.add(aorta);

  // Carotid, Subclavian/Brachial/Radial, Renal & Femoral Arteries
  for (const side of [-1, 1]) {
    const carotid = new THREE.Mesh(
      buildTube(
        [
          [0.042, 0.835, 0.035],
          [side * 0.058, 1.06, 0.01],
          [side * 0.058, 1.33, 0.0]
        ],
        0.0105,
        14,
        8
      ),
      arteryMat
    );
    const brachialArt = new THREE.Mesh(
      buildTube(
        [
          [0.045, 0.835, 0.025],
          [side * 0.28, 0.82, 0.02],
          [side * 0.51, 0.65, 0.005],
          [side * 0.615, 0.25, 0.018],
          [side * 0.665, -0.02, 0.035]
        ],
        0.009,
        18,
        7,
        (t) => 1 - t * 0.35
      ),
      arteryMat
    );
    const femoralArt = new THREE.Mesh(
      buildTube(
        [
          [0.015, -0.05, -0.042],
          [side * 0.135, -0.22, 0.02],
          [side * 0.19, -0.78, 0.028],
          [side * 0.2, -1.42, 0.018]
        ],
        0.0115,
        18,
        8,
        (t) => 1 - t * 0.35
      ),
      arteryMat
    );
    aorticGroup.add(carotid, brachialArt, femoralArt);
  }
  heartGroup.add(aorticGroup);
  tagSubOrgan(
    aorticGroup,
    'aortic_arch',
    'heart_circulatory',
    'Động mạch chủ & Động mạch lớn',
    'circulatory',
    subOrganGroups
  );

  // 5C. Venous Tree & Pulmonary Trunk
  const venousGroup = new THREE.Group();
  const venaCava = new THREE.Mesh(
    buildTube(
      [
        [-0.06, 0.89, 0.04],
        [-0.048, 0.68, 0.06],
        [-0.04, 0.25, -0.04],
        [-0.03, -0.05, -0.03]
      ],
      0.023,
      22,
      10
    ),
    veinMat
  );
  const pulmTrunk = new THREE.Mesh(
    buildTube(
      [
        [0.012, 0.655, 0.118],
        [0.028, 0.76, 0.06],
        [-0.14, 0.74, 0.018]
      ],
      0.018,
      16,
      8
    ),
    veinMat
  );
  const pulmRight = new THREE.Mesh(
    buildTube(
      [
        [0.028, 0.76, 0.06],
        [0.14, 0.74, 0.015]
      ],
      0.014,
      10,
      7
    ),
    veinMat
  );
  venousGroup.add(venaCava, pulmTrunk, pulmRight);

  for (const side of [-1, 1]) {
    const jugular = new THREE.Mesh(
      buildTube(
        [
          [-0.05, 0.87, 0.03],
          [side * 0.078, 1.05, 0.018],
          [side * 0.075, 1.32, 0.005]
        ],
        0.0095,
        12,
        7
      ),
      veinMat
    );
    const brachialVein = new THREE.Mesh(
      buildTube(
        [
          [-0.05, 0.86, 0.025],
          [side * 0.3, 0.805, 0.015],
          [side * 0.535, 0.62, 0.015],
          [side * 0.63, 0.24, 0.025],
          [side * 0.68, -0.02, 0.04]
        ],
        0.0085,
        16,
        7
      ),
      veinMat
    );
    const femoralVein = new THREE.Mesh(
      buildTube(
        [
          [-0.03, -0.05, -0.03],
          [side * 0.165, -0.24, 0.01],
          [side * 0.215, -0.8, 0.01],
          [side * 0.218, -1.42, 0.0]
        ],
        0.0105,
        18,
        8
      ),
      veinMat
    );
    venousGroup.add(jugular, brachialVein, femoralVein);
  }
  heartGroup.add(venousGroup);
  tagSubOrgan(
    venousGroup,
    'vena_cava_vessels',
    'heart_circulatory',
    'Tĩnh mạch chủ & Thân Phổi',
    'circulatory',
    subOrganGroups
  );

  tagOrgan(heartGroup, 'heart_circulatory', 'Tim 4 ngăn & Hệ Tuần hoàn', 'circulatory');
  interactables.push(heartGroup);

  // =========================================================
  // 6. RESPIRATORY SYSTEM (Larynx + C-Ring Trachea, Right 3-Lobe Lung, Left 2-Lobe Lung, Diaphragm)
  // =========================================================
  const respGroup = new THREE.Group();
  systemGroups.respiratory.add(respGroup);
  organGroups.set('lungs_respiratory', respGroup);

  const tracheaGrp = new THREE.Group();
  const larynx = new THREE.Mesh(
    buildSculptedLobeGeometry(0.038, 0.036, 0.038, 14, 10, (v) => {
      if (v.z > 0.01) v.z += 0.014 * (1 - Math.abs(v.x) * 20);
    }),
    cartilageMat
  );
  larynx.position.set(0, 1.07, 0.042);

  const trachea = new THREE.Mesh(
    buildTube(
      [
        [0, 1.09, 0.04],
        [0, 0.91, 0.038],
        [0, 0.77, 0.028]
      ],
      0.025,
      16,
      12
    ),
    cartilageMat
  );
  tracheaGrp.add(larynx, trachea);

  for (let i = 0; i < 10; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 7, 16, Math.PI * 1.5), boneMat);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = -Math.PI * 0.25;
    ring.position.set(0, 0.79 + i * 0.027, 0.036);
    tracheaGrp.add(ring);
  }
  for (const side of [-1, 1]) {
    const bronchus = new THREE.Mesh(
      buildTube(
        [
          [0, 0.775, 0.028],
          [side * 0.125, 0.695, 0.018],
          [side * 0.215, 0.615, 0.008]
        ],
        0.016,
        12,
        8,
        (t) => 1 - t * 0.25
      ),
      cartilageMat
    );
    tracheaGrp.add(bronchus);
  }
  respGroup.add(tracheaGrp);
  tagSubOrgan(
    tracheaGrp,
    'trachea_bronchi',
    'lungs_respiratory',
    'Khí quản & Phế quản',
    'respiratory',
    subOrganGroups
  );

  // Right Lung (-x in viewer facing forward: 3 lobes with horizontal + oblique fissures)
  const rightLungGrp = new THREE.Group();
  const rightLungMesh = new THREE.Mesh(
    buildSculptedLobeGeometry(0.165, 0.268, 0.172, segHi, segMed, (v) => {
      if (v.y > 0) {
        const apexT = v.y / 0.268;
        v.x *= 1 - apexT * 0.44;
        v.z *= 1 - apexT * 0.35;
      }
      if (v.y < -0.14) v.y += 0.052 * (1 - Math.hypot(v.x, v.z) * 2.2);
      // Oblique & horizontal interlobar fissures
      const obliqueDist = Math.abs(v.y - (-0.03 + v.z * 0.55));
      if (obliqueDist < 0.02) {
        const d = (1 - obliqueDist / 0.02) * 0.09;
        v.x *= 1 - d;
        v.z *= 1 - d;
      }
      const horizDist = Math.abs(v.y - 0.045);
      if (v.z > 0 && horizDist < 0.015) {
        v.x *= 1 - (1 - horizDist / 0.015) * 0.08;
      }
    }),
    lungMat
  );
  rightLungMesh.position.set(-0.205, 0.615, 0.01);
  rightLungGrp.add(rightLungMesh);
  respGroup.add(rightLungGrp);
  tagSubOrgan(rightLungGrp, 'right_lung', 'lungs_respiratory', 'Phổi phải (3 thùy)', 'respiratory', subOrganGroups);

  // Left Lung (+x in viewer facing forward: 2 lobes with oblique fissure & medial cardiac notch)
  const leftLungGrp = new THREE.Group();
  const leftLungMesh = new THREE.Mesh(
    buildSculptedLobeGeometry(0.156, 0.265, 0.168, segHi, segMed, (v) => {
      if (v.y > 0) {
        const apexT = v.y / 0.265;
        v.x *= 1 - apexT * 0.44;
        v.z *= 1 - apexT * 0.35;
      }
      if (v.y < -0.14) v.y += 0.048 * (1 - Math.hypot(v.x, v.z) * 2.2);
      if (v.x < -0.015 && v.y < 0.04 && v.z > -0.02) {
        v.x += 0.058; // cardiac notch
      }
      const obliqueDist = Math.abs(v.y - (-0.025 + v.z * 0.55));
      if (obliqueDist < 0.02) {
        const d = (1 - obliqueDist / 0.02) * 0.09;
        v.x *= 1 - d;
        v.z *= 1 - d;
      }
    }),
    lungMat
  );
  leftLungMesh.position.set(0.205, 0.615, 0.01);
  leftLungGrp.add(leftLungMesh);
  respGroup.add(leftLungGrp);
  tagSubOrgan(leftLungGrp, 'left_lung', 'lungs_respiratory', 'Phổi trái (2 thùy)', 'respiratory', subOrganGroups);

  const diaphragmGrp = new THREE.Group();
  const diaphragm = new THREE.Mesh(
    buildSculptedLobeGeometry(0.325, 0.068, 0.185, 20, 12, (v) => {
      if (v.y < 0) v.y *= 0.22;
      // Right dome slightly elevated above liver
      if (v.x < -0.04) v.y += 0.015;
    }),
    muscleMat
  );
  diaphragm.position.set(0, 0.345, 0.02);
  diaphragmGrp.add(diaphragm);
  respGroup.add(diaphragmGrp);
  tagSubOrgan(diaphragmGrp, 'diaphragm', 'lungs_respiratory', 'Cơ hoành', 'respiratory', subOrganGroups);

  tagOrgan(respGroup, 'lungs_respiratory', 'Phổi & Khí quản (Hệ Hô hấp)', 'respiratory');
  interactables.push(respGroup);

  // =========================================================
  // 7. DIGESTIVE SYSTEM (Liver & Gallbladder, Esophagus, J-Stomach, Small & Haustrated Large Intestine)
  // =========================================================
  const liverGroup = new THREE.Group();
  systemGroups.digestive.add(liverGroup);
  organGroups.set('liver_gallbladder', liverGroup);

  const liverMesh = new THREE.Mesh(
    buildSculptedLobeGeometry(0.22, 0.125, 0.15, segHi, segMed, (v) => {
      if (v.x > 0) {
        const t = v.x / 0.22;
        v.y *= 1 - t * 0.56;
        v.z *= 1 - t * 0.34;
      }
      if (v.y < 0) v.y *= 0.64;
      // Falciform ligament groove
      if (Math.abs(v.x - 0.03) < 0.018 && v.z > 0.02) v.z -= 0.015;
    }),
    liverMat
  );
  liverMesh.position.set(-0.11, 0.265, 0.075);
  liverMesh.rotation.z = 0.14;
  liverGroup.add(liverMesh);

  const gallbladderGrp = new THREE.Group();
  const gallbladder = new THREE.Mesh(
    buildSculptedLobeGeometry(0.032, 0.056, 0.032, 12, 10, (v) => {
      if (v.y > 0) {
        v.x *= 0.52;
        v.z *= 0.52;
      }
    }),
    gallMat
  );
  gallbladder.position.set(-0.135, 0.165, 0.132);
  gallbladder.rotation.z = -0.35;
  const bileDuct = new THREE.Mesh(
    buildTube(
      [
        [-0.125, 0.19, 0.12],
        [-0.085, 0.17, 0.09],
        [-0.04, 0.155, 0.06]
      ],
      0.006,
      10,
      6
    ),
    gallMat
  );
  gallbladderGrp.add(gallbladder, bileDuct);
  liverGroup.add(gallbladderGrp);
  tagSubOrgan(
    gallbladderGrp,
    'gallbladder',
    'liver_gallbladder',
    'Túi mật & Ống mật chủ',
    'digestive',
    subOrganGroups
  );
  tagOrgan(liverGroup, 'liver_gallbladder', 'Gan & Túi mật', 'digestive');
  interactables.push(liverGroup);

  const giGroup = new THREE.Group();
  systemGroups.digestive.add(giGroup);
  organGroups.set('stomach_intestines', giGroup);

  const esophagusGrp = new THREE.Group();
  const esophagus = new THREE.Mesh(
    buildTube(
      [
        [0, 1.07, -0.022],
        [0, 0.65, -0.032],
        [0.048, 0.36, 0.012]
      ],
      0.018,
      16,
      8
    ),
    stomachMat
  );
  esophagusGrp.add(esophagus);
  giGroup.add(esophagusGrp);
  tagSubOrgan(esophagusGrp, 'esophagus', 'stomach_intestines', 'Thực quản', 'digestive', subOrganGroups);

  const stomachGrp = new THREE.Group();
  const stomach = new THREE.Mesh(
    buildTube(
      [
        [0.05, 0.34, 0.03],
        [0.165, 0.295, 0.09],
        [0.145, 0.18, 0.122],
        [0.02, 0.15, 0.092],
        [-0.045, 0.19, 0.05]
      ],
      0.068,
      22,
      14,
      (t) => 0.44 + Math.sin(t * Math.PI) * 0.74
    ),
    stomachMat
  );
  stomachGrp.add(stomach);
  giGroup.add(stomachGrp);
  tagSubOrgan(stomachGrp, 'stomach', 'stomach_intestines', 'Dạ dày (Gaster)', 'digestive', subOrganGroups);

  const smallIntGrp = new THREE.Group();
  const siPts: Array<[number, number, number]> = [];
  for (let k = 0; k <= 30; k++) {
    const t = k / 30;
    siPts.push([
      Math.sin(t * Math.PI * 6.8) * 0.112,
      0.085 - t * 0.225,
      0.062 + Math.cos(t * Math.PI * 5.2) * 0.038
    ]);
  }
  smallIntGrp.add(new THREE.Mesh(buildTube(siPts, 0.027, 56, 10), intestineMat));
  giGroup.add(smallIntGrp);
  tagSubOrgan(smallIntGrp, 'small_intestine', 'stomach_intestines', 'Ruột non', 'digestive', subOrganGroups);

  const largeIntGrp = new THREE.Group();
  const colonCurvePts: Array<[number, number, number]> = [
    [-0.172, -0.14, 0.05],
    [-0.182, 0.075, 0.06],
    [0.0, 0.105, 0.1],
    [0.182, 0.082, 0.06],
    [0.172, -0.15, 0.03],
    [0.038, -0.22, 0.0]
  ];
  const largeIntestine = new THREE.Mesh(
    buildTube(colonCurvePts, 0.041, 44, 12, (t) => 1 + Math.sin(t * Math.PI * 24) * 0.14),
    colonMat
  );
  // Vermiform appendix at cecum base (-x lower right quadrant)
  const appendix = new THREE.Mesh(
    buildTube(
      [
        [-0.172, -0.165, 0.048],
        [-0.145, -0.205, 0.042],
        [-0.12, -0.22, 0.02]
      ],
      0.011,
      10,
      7,
      (t) => 1 - t * 0.35
    ),
    colonMat
  );
  largeIntGrp.add(largeIntestine, appendix);
  giGroup.add(largeIntGrp);
  tagSubOrgan(
    largeIntGrp,
    'large_intestine',
    'stomach_intestines',
    'Ruột già (Đại tràng & Ruột thừa)',
    'digestive',
    subOrganGroups
  );

  tagOrgan(giGroup, 'stomach_intestines', 'Dạ dày, Ruột non & Ruột già', 'digestive');
  interactables.push(giGroup);

  // =========================================================
  // 8. URINARY SYSTEM (Bilateral Kidneys + Renal Vessels + Ureters, Bladder)
  // =========================================================
  const urinaryGroup = new THREE.Group();
  systemGroups.urinary.add(urinaryGroup);
  organGroups.set('kidneys_urinary', urinaryGroup);

  const kidneysGrp = new THREE.Group();
  for (const side of [-1, 1]) {
    const kidneyGeo = buildSculptedLobeGeometry(0.062, 0.095, 0.05, 16, 14, (v) => {
      if (v.x * side < 0 && Math.abs(v.y) < 0.045) v.x += side * 0.025;
    });
    const kidney = new THREE.Mesh(kidneyGeo, kidneyMat);
    const ky = side === -1 ? 0.12 : 0.15;
    kidney.position.set(side * 0.135, ky, -0.055);
    kidney.rotation.z = side * -0.18;

    const renalArt = new THREE.Mesh(
      buildTube(
        [
          [0.015, ky + 0.01, -0.055],
          [side * 0.1, ky + 0.005, -0.055]
        ],
        0.0085,
        8,
        6
      ),
      arteryMat
    );
    const renalVein = new THREE.Mesh(
      buildTube(
        [
          [-0.025, ky - 0.005, -0.042],
          [side * 0.1, ky - 0.008, -0.045]
        ],
        0.0085,
        8,
        6
      ),
      veinMat
    );
    const ureter = new THREE.Mesh(
      buildTube(
        [
          [side * 0.105, ky - 0.02, -0.045],
          [side * 0.085, -0.06, -0.03],
          [side * 0.035, -0.2, 0.04]
        ],
        0.009,
        16,
        8
      ),
      cartilageMat
    );
    kidneysGrp.add(kidney, renalArt, renalVein, ureter);
  }
  urinaryGroup.add(kidneysGrp);
  tagSubOrgan(kidneysGrp, 'kidneys', 'kidneys_urinary', 'Thận & Niệu quản', 'urinary', subOrganGroups);

  const bladderGrp = new THREE.Group();
  const bladder = new THREE.Mesh(
    buildSculptedLobeGeometry(0.068, 0.062, 0.062, 14, 12, () => {}),
    bladderMat
  );
  bladder.position.set(0, -0.22, 0.065);
  bladderGrp.add(bladder);
  urinaryGroup.add(bladderGrp);
  tagSubOrgan(bladderGrp, 'bladder', 'kidneys_urinary', 'Bàng quang', 'urinary', subOrganGroups);

  tagOrgan(urinaryGroup, 'kidneys_urinary', 'Hệ Tiết niệu (Thận · Niệu quản · Bàng quang)', 'urinary');
  interactables.push(urinaryGroup);

  // =========================================================
  // 9. ENDOCRINE SYSTEM (Thyroid + Adrenals, Lobulated Pancreas)
  // =========================================================
  const endocrineGroup = new THREE.Group();
  systemGroups.endocrine.add(endocrineGroup);
  organGroups.set('endocrine_glands', endocrineGroup);

  const thyroidGrp = new THREE.Group();
  for (const side of [-1, 1]) {
    const lobe = new THREE.Mesh(buildSculptedLobeGeometry(0.026, 0.044, 0.024, 12, 10, () => {}), endocrineMat);
    lobe.position.set(side * 0.032, 0.99, 0.052);
    const adrenal = new THREE.Mesh(
      buildSculptedLobeGeometry(0.034, 0.024, 0.026, 12, 10, (v) => {
        if (v.y < 0) v.y *= 0.35;
        if (v.y > 0) {
          v.x *= 0.65;
          v.z *= 0.65;
        }
      }),
      endocrineMat
    );
    adrenal.position.set(side * 0.13, side === -1 ? 0.215 : 0.24, -0.055);
    thyroidGrp.add(lobe, adrenal);
  }
  thyroidGrp.add(
    new THREE.Mesh(
      buildTube(
        [
          [-0.03, 0.985, 0.058],
          [0, 0.985, 0.068],
          [0.03, 0.985, 0.058]
        ],
        0.012,
        10,
        8
      ),
      endocrineMat
    )
  );
  endocrineGroup.add(thyroidGrp);
  tagSubOrgan(thyroidGrp, 'thyroid', 'endocrine_glands', 'Tuyến giáp & Thượng thận', 'endocrine', subOrganGroups);

  const pancreasGrp = new THREE.Group();
  const pancreas = new THREE.Mesh(
    buildTube(
      [
        [-0.045, 0.178, 0.032],
        [0.04, 0.21, 0.02],
        [0.155, 0.235, -0.01]
      ],
      0.033,
      16,
      10,
      (t) => (1.18 - t * 0.56) * (1 + Math.sin(t * Math.PI * 10) * 0.08)
    ),
    endocrineMat
  );
  pancreasGrp.add(pancreas);
  endocrineGroup.add(pancreasGrp);
  tagSubOrgan(pancreasGrp, 'pancreas', 'endocrine_glands', 'Tuyến tụy (Pancreas)', 'endocrine', subOrganGroups);

  tagOrgan(endocrineGroup, 'endocrine_glands', 'Tuyến Nội tiết (Giáp · Thượng thận · Tụy)', 'endocrine');
  interactables.push(endocrineGroup);

  // =========================================================
  // 10. LYMPHATIC & IMMUNE SYSTEM (Spleen, Thymus + Nodes + Thoracic Duct)
  // =========================================================
  const lymphaticGroup = new THREE.Group();
  systemGroups.lymphatic.add(lymphaticGroup);
  organGroups.set('lymphatic_immune', lymphaticGroup);

  const lymphVesselMat = vault.getMaterial('bacterial_capsule', { color: 0x34d399, roughness: 0.32 });
  const spleenMat = vault.getMaterial('liver_parenchyma', { color: 0x6d1b3b, roughness: 0.34 });
  const thymusMat = vault.getMaterial('endocrine_gland', { color: 0xfbbf77, roughness: 0.44 });

  const thymusGrp = new THREE.Group();
  for (const side of [-1, 1]) {
    const thymusLobe = new THREE.Mesh(
      buildSculptedLobeGeometry(0.028, 0.055, 0.022, 12, 10, (v) => {
        if (v.y > 0) v.x *= 0.65;
      }),
      thymusMat
    );
    thymusLobe.position.set(side * 0.024, 0.74, 0.135);
    thymusLobe.rotation.z = side * -0.18;
    thymusGrp.add(thymusLobe);
  }
  const thoracicDuct = new THREE.Mesh(
    buildTube(
      [
        [0.01, 0.06, -0.05],
        [0.015, 0.45, -0.06],
        [0.025, 0.78, -0.03],
        [-0.035, 0.89, 0.02]
      ],
      0.0085,
      18,
      8
    ),
    lymphVesselMat
  );
  thymusGrp.add(thoracicDuct);

  const nodeGeo = buildSculptedLobeGeometry(0.016, 0.021, 0.014, 10, 8, () => {});
  for (const side of [-1, 1]) {
    const chains: Array<[number, number, number]> = [
      [side * 0.075, 1.09, 0.035],
      [side * 0.085, 1.02, 0.03],
      [side * 0.31, 0.72, 0.03],
      [side * 0.35, 0.67, 0.02],
      [side * 0.135, -0.19, 0.075],
      [side * 0.155, -0.24, 0.07]
    ];
    for (const [nx, ny, nz] of chains) {
      const node = new THREE.Mesh(nodeGeo, lymphVesselMat);
      node.position.set(nx, ny, nz);
      thymusGrp.add(node);
    }
    const axVessel = new THREE.Mesh(
      buildTube(
        [
          [0.01, 0.84, 0.02],
          [side * 0.18, 0.78, 0.03],
          [side * 0.34, 0.68, 0.02]
        ],
        0.006,
        12,
        6
      ),
      lymphVesselMat
    );
    const ingVessel = new THREE.Mesh(
      buildTube(
        [
          [0.01, 0.05, -0.04],
          [side * 0.09, -0.1, 0.03],
          [side * 0.15, -0.25, 0.07]
        ],
        0.0065,
        12,
        6
      ),
      lymphVesselMat
    );
    thymusGrp.add(axVessel, ingVessel);
  }
  lymphaticGroup.add(thymusGrp);
  tagSubOrgan(thymusGrp, 'thymus', 'lymphatic_immune', 'Tuyến ức & Hệ Bạch huyết', 'lymphatic', subOrganGroups);

  const spleenGrp = new THREE.Group();
  const spleen = new THREE.Mesh(
    buildSculptedLobeGeometry(0.06, 0.09, 0.05, 16, 12, (v) => {
      if (v.x < 0) v.x *= 0.48;
      v.z -= Math.sin((v.y / 0.09) * Math.PI) * 0.012;
    }),
    spleenMat
  );
  spleen.position.set(0.195, 0.28, -0.015);
  spleen.rotation.set(0.12, -0.25, -0.28);
  spleenGrp.add(spleen);
  lymphaticGroup.add(spleenGrp);
  tagSubOrgan(spleenGrp, 'spleen', 'lymphatic_immune', 'Lá lách (Splen)', 'lymphatic', subOrganGroups);

  tagOrgan(lymphaticGroup, 'lymphatic_immune', 'Hệ Miễn dịch (Tuyến ức · Lách · Hạch bạch huyết)', 'lymphatic');
  interactables.push(lymphaticGroup);

  // =========================================================
  // 11. REPRODUCTIVE SYSTEM (Educational Pelvic Anatomy)
  // =========================================================
  const reproductiveGroup = new THREE.Group();
  systemGroups.reproductive.add(reproductiveGroup);
  organGroups.set('reproductive_pelvic', reproductiveGroup);

  const reproMat = vault.getMaterial('gastric_mucosa', { color: 0xd9468f, roughness: 0.36 });
  const ovaryMat = vault.getMaterial('endocrine_gland', { color: 0xf4a261, roughness: 0.4 });

  const uterus = new THREE.Mesh(
    buildSculptedLobeGeometry(0.056, 0.072, 0.044, 14, 12, (v) => {
      if (v.y < 0) {
        const t = Math.abs(v.y) / 0.072;
        v.x *= 1 - t * 0.45;
        v.z *= 1 - t * 0.35;
      }
    }),
    reproMat
  );
  uterus.position.set(0, -0.175, 0.015);
  uterus.rotation.x = 0.42;
  reproductiveGroup.add(uterus);

  for (const side of [-1, 1]) {
    const tube = new THREE.Mesh(
      buildTube(
        [
          [side * 0.038, -0.13, 0.03],
          [side * 0.09, -0.115, 0.01],
          [side * 0.125, -0.145, -0.015]
        ],
        0.009,
        14,
        8,
        (t) => 0.8 + t * 0.45
      ),
      reproMat
    );
    const ovary = new THREE.Mesh(buildSculptedLobeGeometry(0.024, 0.018, 0.016, 12, 10, () => {}), ovaryMat);
    ovary.position.set(side * 0.115, -0.16, -0.012);
    reproductiveGroup.add(tube, ovary);
  }
  tagOrgan(reproductiveGroup, 'reproductive_pelvic', 'Hệ Sinh sản (Tử cung · Ống dẫn · Buồng trứng)', 'reproductive');
  interactables.push(reproductiveGroup);

  // =========================================================
  // 12. SENSORY ORGANS (Eyes Seated in Orbits, Optic Chiasm, Inner Ear Cochlea)
  // =========================================================
  const sensoryGroup = new THREE.Group();
  systemGroups.sensory.add(sensoryGroup);
  organGroups.set('sensory_organs', sensoryGroup);

  const scleraMat = vault.getMaterial('compact_bone', { color: 0xf8fafc, roughness: 0.2 });
  const irisMat = vault.getMaterial('lipid_membrane', { color: 0x0284c7, roughness: 0.18 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
  const cochleaMat = vault.getMaterial('cartilage', { color: 0x7dd3fc, roughness: 0.25 });

  for (const side of [-1, 1]) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.056, 1.445, 0.155);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), scleraMat);
    const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.007, 16), irisMat);
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 0.025;
    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.009, 14), pupilMat);
    pupil.rotation.x = Math.PI / 2;
    pupil.position.z = 0.026;
    eyeGrp.add(sclera, iris, pupil);

    const opticNerve = new THREE.Mesh(
      buildTube(
        [
          [side * 0.056, 1.445, 0.125],
          [side * 0.028, 1.435, 0.06],
          [0, 1.425, 0.025]
        ],
        0.007,
        10,
        8
      ),
      nerveMat
    );

    const cochleaPts: Array<[number, number, number]> = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      const ang = t * Math.PI * 4;
      const r = 0.021 * (1 - t * 0.72);
      cochleaPts.push([side * (0.168 + t * 0.018), 1.415 + Math.sin(ang) * r, -0.015 + Math.cos(ang) * r]);
    }
    const cochlea = new THREE.Mesh(buildTube(cochleaPts, 0.0048, 18, 6), cochleaMat);
    const semiLoop = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0032, 8, 16), cochleaMat);
    semiLoop.position.set(side * 0.164, 1.438, -0.028);
    semiLoop.rotation.y = Math.PI / 2;

    const vestibNerve = new THREE.Mesh(
      buildTube(
        [
          [side * 0.16, 1.418, -0.02],
          [side * 0.088, 1.405, -0.035],
          [side * 0.02, 1.388, -0.045]
        ],
        0.0052,
        8,
        6
      ),
      nerveMat
    );

    sensoryGroup.add(eyeGrp, opticNerve, cochlea, semiLoop, vestibNerve);
  }
  tagOrgan(sensoryGroup, 'sensory_organs', 'Cơ quan Giác quan (Mắt · Dây thị giác · Ốc tai)', 'sensory');
  interactables.push(sensoryGroup);

  return {
    heartCluster,
    respGroup,
    liverGroup,
    giGroup
  };
}
