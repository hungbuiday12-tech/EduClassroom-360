import * as THREE from 'three';
import type { Extra3DSceneContext, Extra3DStateGetter } from './physics3DExtraScenes';
import { createTroikaLabel } from '../../lib/three3DEnhancements';

interface CanvasTexHandle {
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

function makeCanvasTex(
  w: number,
  h: number,
  texturesToDispose: THREE.CanvasTexture[],
  drawFn?: (ctx2d: CanvasRenderingContext2D, w: number, h: number) => void
): CanvasTexHandle {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx2d = canvas.getContext('2d')!;
  ctx2d.imageSmoothingEnabled = true;
  ctx2d.imageSmoothingQuality = 'high';
  if (drawFn) drawFn(ctx2d, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  texturesToDispose.push(tex);
  return { canvas, ctx2d, tex };
}

function markInteractive(obj: THREE.Object3D, controlId: string): THREE.Object3D {
  obj.userData.interactiveControl = true;
  obj.userData.controlId = controlId;
  obj.traverse((child) => {
    child.userData.interactiveControl = true;
    child.userData.controlId = controlId;
  });
  return obj;
}

function isObjectChainVisible(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    if (cur === stopAt) break;
    cur = cur.parent;
  }
  return true;
}

function getControlId(obj: THREE.Object3D): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (typeof cur.userData?.controlId === 'string') return cur.userData.controlId;
    cur = cur.parent;
  }
  return null;
}

interface InteractiveDragSpec {
  planeNormal: THREE.Vector3;
  planeAnchorLocal: THREE.Vector3;
}

interface InteractiveBindings {
  targets: THREE.Object3D[];
  getDragSpec?: (controlId: string) => InteractiveDragSpec | null;
  onDrag?: (controlId: string, localPoint: THREE.Vector3) => void;
  onClick?: (controlId: string) => void;
}

function attachSceneInteraction(
  ctx: Extra3DSceneContext | undefined,
  group: THREE.Group,
  texturesToDispose: THREE.CanvasTexture[],
  bindings: InteractiveBindings
): void {
  const domElement = ctx?.domElement;
  const camera = ctx?.camera;
  const controls = ctx?.controls;

  const cleanups: Array<() => void> = [
    () => {
      texturesToDispose.forEach((t) => t.dispose());
    }
  ];

  if (domElement && camera && bindings.targets.length > 0) {
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane();
    const normalWorld = new THREE.Vector3();
    const anchorWorld = new THREE.Vector3();
    const hitWorld = new THREE.Vector3();
    const hitLocal = new THREE.Vector3();

    let activePointerId: number | null = null;
    let activeControlId: string | null = null;
    let activeDragSpec: InteractiveDragSpec | null = null;
    let downX = 0;
    let downY = 0;
    let moved = false;
    let savedControlsEnabled = true;

    const toNdc = (clientX: number, clientY: number): boolean => {
      const rect = domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const pickControl = (clientX: number, clientY: number): string | null => {
      if (!toNdc(clientX, clientY)) return null;
      raycaster.setFromCamera(ndc, camera);
      const visibleTargets = bindings.targets.filter((t) => isObjectChainVisible(t, group));
      if (visibleTargets.length === 0) return null;
      const hits = raycaster.intersectObjects(visibleTargets, true);
      for (let i = 0; i < hits.length; i++) {
        if (!isObjectChainVisible(hits[i].object, group)) continue;
        const id = getControlId(hits[i].object);
        if (id) return id;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.shiftKey || ev.altKey) return;
      const controlId = pickControl(ev.clientX, ev.clientY);
      if (!controlId) return;

      ev.stopPropagation();
      activePointerId = ev.pointerId;
      activeControlId = controlId;
      activeDragSpec = bindings.getDragSpec?.(controlId) ?? null;
      downX = ev.clientX;
      downY = ev.clientY;
      moved = false;

      if (controls) {
        savedControlsEnabled = controls.enabled;
        controls.enabled = false;
      }
      domElement.style.cursor = activeDragSpec ? 'grabbing' : 'pointer';
      try {
        domElement.setPointerCapture(ev.pointerId);
      } catch {
        // ignore synthetic events
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (activePointerId !== ev.pointerId || !activeControlId) return;
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5) {
        moved = true;
      }
      if (!activeDragSpec || !bindings.onDrag) return;
      if (!toNdc(ev.clientX, ev.clientY)) return;

      raycaster.setFromCamera(ndc, camera);
      group.updateMatrixWorld();
      normalWorld.copy(activeDragSpec.planeNormal).transformDirection(group.matrixWorld).normalize();
      anchorWorld.copy(activeDragSpec.planeAnchorLocal).applyMatrix4(group.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(normalWorld, anchorWorld);

      if (raycaster.ray.intersectPlane(plane, hitWorld)) {
        hitLocal.copy(hitWorld);
        group.worldToLocal(hitLocal);
        bindings.onDrag(activeControlId, hitLocal);
      }
    };

    const endPointer = (ev: PointerEvent) => {
      if (activePointerId !== ev.pointerId) return;
      const cid = activeControlId;
      const wasClick = !moved;

      activePointerId = null;
      activeControlId = null;
      activeDragSpec = null;
      if (controls) controls.enabled = savedControlsEnabled;
      domElement.style.cursor = '';

      try {
        if (domElement.hasPointerCapture(ev.pointerId)) {
          domElement.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // ignore
      }

      if (wasClick && cid && bindings.onClick) {
        bindings.onClick(cid);
      }
    };

    domElement.addEventListener('pointerdown', onPointerDown, true);
    domElement.addEventListener('pointermove', onPointerMove);
    domElement.addEventListener('pointerup', endPointer);
    domElement.addEventListener('pointercancel', endPointer);

    cleanups.push(() => {
      domElement.removeEventListener('pointerdown', onPointerDown, true);
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('pointerup', endPointer);
      domElement.removeEventListener('pointercancel', endPointer);
      if (controls && activePointerId !== null) {
        controls.enabled = savedControlsEnabled;
      }
      domElement.style.cursor = '';
    });
  }

  ctx?.registerCleanup?.(() => {
    cleanups.forEach((fn) => fn());
  });
}

function makeButtonBadge(
  label: string,
  bgHex: string,
  borderHex: string,
  width: number,
  height: number,
  texturesToDispose: THREE.CanvasTexture[]
): THREE.Mesh {
  const { tex } = makeCanvasTex(512, 256, texturesToDispose, (c, cw, ch) => {
    c.fillStyle = bgHex;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = borderHex;
    c.lineWidth = 12;
    c.strokeRect(6, 6, cw - 12, ch - 12);
    c.font = 'bold 78px "Inter", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(2, 6, 23, 0.72)';
    c.strokeText(label, cw / 2, ch / 2 + 4);
    c.fillStyle = '#f8fafc';
    c.fillText(label, cw / 2, ch / 2 + 4);
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.14, height),
    [
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 })
    ]
  );
  return mesh;
}

function makeLcdPlaque(
  width: number,
  height: number,
  texturesToDispose: THREE.CanvasTexture[]
): {
  mesh: THREE.Mesh;
  updateText: (line1: string, line2: string, accentHex?: string) => void;
} {
  const handle = makeCanvasTex(1024, 320, texturesToDispose);
  let lastKey = '';

  const updateText = (line1: string, line2: string, accentHex = '#38bdf8') => {
    const key = `${line1}|${line2}|${accentHex}`;
    if (key === lastKey) return;
    lastKey = key;
    const { ctx2d, canvas, tex } = handle;
    ctx2d.fillStyle = '#060d1b';
    ctx2d.fillRect(0, 0, canvas.width, canvas.height);
    ctx2d.strokeStyle = accentHex;
    ctx2d.lineWidth = 8;
    ctx2d.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx2d.fillStyle = accentHex;
    ctx2d.font = 'bold 64px "JetBrains Mono", monospace';
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillText(line1, canvas.width / 2, 114);
    ctx2d.fillStyle = '#e2e8f0';
    ctx2d.font = '600 44px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx2d.fillText(line2, canvas.width / 2, 224);
    tex.needsUpdate = true;
  };

  updateText('SYNAPSE LAB 3D', 'Sẵn sàng đo thực hành');

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.08),
    [
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
      new THREE.MeshBasicMaterial({ map: handle.tex, toneMapped: false }),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    ]
  );
  return { mesh: frame, updateText };
}

// ---------------------------------------------------------------------------
// MODULAR RIG 1: RULER MEASURE 3D (Thước 30 cm + Bút chì + Mắt nhìn thị sai)
// ---------------------------------------------------------------------------
function createRulerRig(texturesToDispose: THREE.CanvasTexture[]) {
  const rig = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.18, 3.0),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
  );
  pad.position.set(0, 0.09, 0);
  rig.add(pad);

  // Ruler texture: 0..30 cm across width = 6.0 units (0.2 units per cm) — crisp 2048x512 HiDPI
  const { tex: rulerTex } = makeCanvasTex(2048, 512, texturesToDispose, (c, w, h) => {
    c.fillStyle = '#fef3c7';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f59e0b';
    c.fillRect(0, 0, w, 52);

    const padX = 96;
    const span = w - padX * 2;
    c.strokeStyle = '#0f172a';
    c.fillStyle = '#0f172a';
    c.font = 'bold 56px "JetBrains Mono", monospace';
    c.textAlign = 'center';

    for (let mm5 = 0; mm5 <= 60; mm5++) {
      const x = padX + (mm5 / 60) * span;
      const is5cm = mm5 % 10 === 0;
      const is1cm = mm5 % 2 === 0;
      c.lineWidth = is5cm ? 7 : is1cm ? 4.5 : 2.5;
      const tickH = is5cm ? 132 : is1cm ? 92 : 56;
      c.beginPath();
      c.moveTo(x, 52);
      c.lineTo(x, 52 + tickH);
      c.stroke();
      if (is5cm) {
        c.fillText(`${mm5 / 2}`, x, 260);
      }
    }
    c.fillStyle = '#78350f';
    c.font = 'bold 46px "Inter", "Segoe UI", system-ui, sans-serif';
    c.fillText('THƯỚC THẲNG 30 cm · ĐCNN = 0,5 cm', w / 2, 412);
  });

  const rulerSpan = 6.0;
  const rulerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.12, 0.96),
    [
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 }),
      new THREE.MeshBasicMaterial({ map: rulerTex, toneMapped: false }),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 })
    ]
  );
  rulerMesh.position.set(0, 0.24, 0.35);
  rig.add(rulerMesh);

  // Zero alignment stopper wall at x = -3.0 (0 cm mark)
  const zeroStop = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.62, 1.8),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.3 })
  );
  zeroStop.position.set(-3.06, 0.49, -0.05);
  rig.add(zeroStop);

  // Pencil assembly: anchored at x = -3.0 (0 cm)
  const pencilGroup = new THREE.Group();
  pencilGroup.position.set(-3.0, 0.42, -0.45);
  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 })
  );
  eraser.rotation.z = Math.PI / 2;
  eraser.position.x = 0.14;
  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.18, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
  );
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.x = 0.37;
  const pencilShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.0, 6),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.3, metalness: 0.15 })
  );
  pencilShaft.rotation.z = Math.PI / 2;
  const coneGroup = new THREE.Group();
  const woodCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 })
  );
  woodCone.rotation.z = -Math.PI / 2;
  woodCone.position.x = -0.2;
  const graphiteTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 })
  );
  graphiteTip.rotation.z = -Math.PI / 2;
  graphiteTip.position.x = -0.04;
  coneGroup.add(woodCone, graphiteTip);

  // Interactive glowing grip ring at pencil tip
  const pencilHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.055, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 })
  );
  pencilHandle.rotation.y = Math.PI / 2;
  pencilHandle.position.set(-0.22, 0.18, 0);
  coneGroup.add(pencilHandle);
  markInteractive(pencilGroup, 'ruler_pencil');
  pencilGroup.add(eraser, ferrule, pencilShaft, coneGroup);
  rig.add(pencilGroup);

  // Interactive 3D Eye Sensor Orb above pencil tip
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 2.25, -0.1);
  const eyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, clearcoat: 0.8 })
  );
  const eyeIris = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 })
  );
  eyeIris.position.set(0, -0.24, 0.06);
  const eyeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.045, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.55 })
  );
  eyeRing.rotation.x = Math.PI / 2;
  eyeGroup.add(eyeWhite, eyeIris, eyeRing);
  markInteractive(eyeGroup, 'ruler_eye');
  rig.add(eyeGroup);

  // Sight ray cylinder from eye down to ruler face
  const sightRayMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 });
  const sightRay = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 10), sightRayMat);
  const tickMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.24, 14),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  tickMarker.rotation.x = Math.PI;
  rig.add(sightRay, tickMarker);

  const lcd = makeLcdPlaque(3.9, 0.88, texturesToDispose);
  lcd.mesh.position.set(0, 0.36, 1.32);
  lcd.mesh.rotation.x = -0.92;
  rig.add(lcd.mesh);

  rig.add(
    createTroikaLabel({ text: 'Kéo đầu bút chì dọc thước', position: [-0.8, 1.15, -0.65], fontSize: 0.21, color: 0x7dd3fc }),
    createTroikaLabel({ text: 'Kéo Con Mắt kiểm tra góc nhìn (0°)', position: [0, 2.95, -0.1], fontSize: 0.21, color: 0x34d399 })
  );

  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpEye = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpDiff = new THREE.Vector3();

  const update = (effDt: number, lengthCm: number, eyeTiltDeg: number) => {
    const L = Math.min(30, Math.max(4, lengthCm));
    const worldLen = (L / 30) * rulerSpan;
    const shaftLen = Math.max(0.25, worldLen - 0.86);
    pencilShaft.scale.y = THREE.MathUtils.damp(pencilShaft.scale.y, shaftLen, 10, effDt);
    pencilShaft.position.x = 0.46 + pencilShaft.scale.y * 0.5;
    coneGroup.position.x = 0.46 + pencilShaft.scale.y + 0.4;

    const tipWorldX = -3.0 + worldLen;
    const tiltRad = (eyeTiltDeg * Math.PI) / 180;
    const eyeOffsetX = Math.tan(tiltRad) * 1.95;
    eyeGroup.position.x = THREE.MathUtils.damp(eyeGroup.position.x, tipWorldX + eyeOffsetX, 10, effDt);

    const isPerp = Math.abs(eyeTiltDeg) < 2;
    const errCm = Math.sin(tiltRad) * 1.4;
    const apparentCm = Math.max(0, L + errCm);
    const apparentX = -3.0 + (apparentCm / 30) * rulerSpan;

    (eyeIris.material as THREE.MeshStandardMaterial).color.setHex(isPerp ? 0x10b981 : 0xf59e0b);
    (eyeRing.material as THREE.MeshStandardMaterial).color.setHex(isPerp ? 0x34d399 : 0xf43f5e);
    sightRayMat.color.setHex(isPerp ? 0x10b981 : 0xf43f5e);

    tmpEye.copy(eyeGroup.position);
    tmpTarget.set(apparentX, 0.32, 0.12);
    tmpDiff.subVectors(tmpTarget, tmpEye);
    const rayLen = Math.max(0.1, tmpDiff.length());
    sightRay.position.copy(tmpEye).addScaledVector(tmpDiff, 0.5);
    sightRay.quaternion.setFromUnitVectors(upVec, tmpDiff.divideScalar(rayLen));
    sightRay.scale.set(1, rayLen, 1);

    tickMarker.position.set(apparentX, 0.44, 0.15);

    lcd.updateText(
      `L = ${L.toFixed(1)} cm  |  Đọc: ${apparentCm.toFixed(1)} cm`,
      isPerp ? 'Nhìn vuông góc 0° — Chính xác tuyệt đối!' : `Góc nhìn ${eyeTiltDeg >= 0 ? '+' : ''}${eyeTiltDeg.toFixed(0)}° — Sai số thị sai!`,
      isPerp ? '#34d399' : '#fbbf24'
    );
  };

  return {
    group: rig,
    targets: [pencilGroup, eyeGroup] as THREE.Object3D[],
    tipWorldXFromCm: (cm: number) => -3.0 + (cm / 30) * rulerSpan,
    update
  };
}

// ---------------------------------------------------------------------------
// MODULAR RIG 2: CYLINDER VOLUME 3D (Bình chia độ & Thả sỏi V = V2 - V1)
// ---------------------------------------------------------------------------
function createCylinderRig(
  texturesToDispose: THREE.CanvasTexture[],
  particlePool?: Extra3DSceneContext['particlePool']
) {
  const rig = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.18, 3.2),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
  );
  pad.position.set(0, 0.09, 0);
  rig.add(pad);

  // Cylinder graduation texture (0..100 mL) — crisp 1024x2048
  const { tex: scaleTex } = makeCanvasTex(1024, 2048, texturesToDispose, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const padY = 128;
    const spanY = h - padY * 2;
    for (let ml = 0; ml <= 100; ml += 2) {
      const y = h - padY - (ml / 100) * spanY;
      const is10 = ml % 10 === 0;
      const is5 = ml % 5 === 0;
      c.strokeStyle = is10 ? '#f8fafc' : 'rgba(226, 232, 240, 0.8)';
      c.lineWidth = is10 ? 9 : is5 ? 6 : 3.5;
      const tickW = is10 ? 240 : is5 ? 164 : 96;
      c.beginPath();
      c.moveTo(w * 0.5 - tickW * 0.5, y);
      c.lineTo(w * 0.5 + tickW * 0.5, y);
      c.stroke();
      if (is10 && ml > 0) {
        c.fillStyle = '#38bdf8';
        c.font = 'bold 68px "JetBrains Mono", monospace';
        c.textAlign = 'left';
        c.fillText(`${ml}`, w * 0.5 + 144, y + 22);
      }
    }
    c.fillStyle = '#fde047';
    c.font = 'bold 72px "Inter", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('mL', w * 0.5, 84);
  });

  const cylCenterX = -0.35;
  const cylBaseY = 0.34;
  const cylHeight = 3.4;
  const cylRadius = 0.78;

  const cylBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.14, 0.16, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.25 })
  );
  cylBase.position.set(cylCenterX, 0.26, 0);

  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(cylRadius, cylRadius, cylHeight, 32, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false
    })
  );
  glassWall.position.set(cylCenterX, cylBaseY + cylHeight * 0.5, 0);

  const scaleOverlay = new THREE.Mesh(
    new THREE.CylinderGeometry(cylRadius + 0.012, cylRadius + 0.012, cylHeight, 32, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  scaleOverlay.position.set(cylCenterX, cylBaseY + cylHeight * 0.5, 0);

  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(cylRadius, 0.045, 12, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.1 })
  );
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.set(cylCenterX, cylBaseY + cylHeight, 0);

  const waterCol = new THREE.Mesh(
    new THREE.CylinderGeometry(cylRadius - 0.05, cylRadius - 0.05, 1.0, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.68, roughness: 0.12 })
  );
  waterCol.position.set(cylCenterX, cylBaseY + 0.5, 0);

  const meniscusRing = new THREE.Mesh(
    new THREE.TorusGeometry(cylRadius - 0.05, 0.025, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  meniscusRing.rotation.x = Math.PI / 2;

  // Overhead gantry arm & silk thread holding stone
  const standPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 4.35, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
  );
  standPost.position.set(-1.75, 2.35, -0.45);
  const standArm = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.09, 0.12),
    new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
  );
  standArm.position.set(-1.05, 4.48, -0.2);

  const threadMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );

  // Interactive pebble (stone)
  const pebble = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.32, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      emissive: 0x1e293b,
      emissiveIntensity: 0.2,
      roughness: 0.85,
      metalness: 0.1
    })
  );
  pebble.position.set(cylCenterX, 4.0, 0);
  markInteractive(pebble, 'cyl_pebble');

  // Clickable 3D action badges on the right side
  const dropBtn = makeButtonBadge('Thả / Nhấc Sỏi', '#059669', '#34d399', 1.45, 0.62, texturesToDispose);
  dropBtn.position.set(1.75, 0.25, -0.65);
  markInteractive(dropBtn, 'cyl_toggle');

  const minusBtn = makeButtonBadge('-5 mL Sỏi', '#334155', '#64748b', 0.95, 0.56, texturesToDispose);
  minusBtn.position.set(1.45, 0.25, 0.25);
  markInteractive(minusBtn, 'cyl_minus');

  const plusBtn = makeButtonBadge('+5 mL Sỏi', '#0284c7', '#38bdf8', 0.95, 0.56, texturesToDispose);
  plusBtn.position.set(2.48, 0.25, 0.25);
  markInteractive(plusBtn, 'cyl_plus');

  const lcd = makeLcdPlaque(3.5, 0.86, texturesToDispose);
  lcd.mesh.position.set(0.35, 0.36, 1.38);
  lcd.mesh.rotation.x = -0.92;

  rig.add(
    cylBase,
    waterCol,
    meniscusRing,
    pebble,
    threadMesh,
    glassWall,
    scaleOverlay,
    lipRing,
    standPost,
    standArm,
    dropBtn,
    minusBtn,
    plusBtn,
    lcd.mesh,
    createTroikaLabel({ text: 'Kéo hoặc nhấn hòn sỏi để thả chìm', position: [cylCenterX, 4.82, 0], fontSize: 0.2, color: 0xfde047 })
  );

  let prevSub = 0;

  const update = (effDt: number, stoneMl: number, submerged: number) => {
    const vObj = Math.min(35, Math.max(5, stoneMl));
    const sub = Math.min(1, Math.max(0, submerged));
    const v1 = 40;
    const v2 = v1 + vObj * sub;

    // Height inside cylinder (usable span matches texture padding ~0.22..3.18)
    const mlToHeight = (ml: number) => 0.22 + (ml / 100) * 2.95;
    const targetWaterH = mlToHeight(v2);

    waterCol.scale.y = THREE.MathUtils.damp(waterCol.scale.y, targetWaterH, 8, effDt);
    waterCol.position.y = cylBaseY + waterCol.scale.y * 0.5;
    meniscusRing.position.set(cylCenterX, cylBaseY + waterCol.scale.y, 0);

    const pScale = 0.72 + (vObj / 35) * 0.62;
    pebble.scale.setScalar(THREE.MathUtils.damp(pebble.scale.x, pScale, 10, effDt));

    const topY = 4.02;
    const bottomY = cylBaseY + 0.34 * pScale;
    const targetPebbleY = topY - sub * (topY - bottomY);
    pebble.position.y = THREE.MathUtils.damp(pebble.position.y, targetPebbleY, 9, effDt);

    if (prevSub < 0.5 && sub >= 0.5 && particlePool) {
      for (let i = 0; i < 6; i++) {
        particlePool.spawn(
          cylCenterX + (Math.random() - 0.5) * 0.4,
          cylBaseY + 0.5,
          (Math.random() - 0.5) * 0.4,
          (Math.random() - 0.5) * 0.25,
          1.3 + Math.random() * 0.8,
          (Math.random() - 0.5) * 0.25,
          0.6,
          0.45,
          0xbae6fd
        );
      }
    }
    prevSub = sub;

    const threadLen = Math.max(0.1, 4.46 - pebble.position.y);
    threadMesh.scale.y = threadLen;
    threadMesh.position.set(cylCenterX, pebble.position.y + threadLen * 0.5, 0);

    lcd.updateText(
      `V1 = ${v1} mL  |  V2 = ${v2.toFixed(1)} mL`,
      sub > 0.85 ? `Thể tích sỏi V = V2 - V1 = ${vObj.toFixed(1)} cm³` : 'Đang treo trên cạn — Kéo/nhấn sỏi thả xuống!',
      sub > 0.85 ? '#34d399' : '#38bdf8'
    );
  };

  return {
    group: rig,
    targets: [pebble, dropBtn, minusBtn, plusBtn] as THREE.Object3D[],
    topY: 4.02,
    bottomY: 0.75,
    update
  };
}

// ---------------------------------------------------------------------------
// MODULAR RIG 3: MASS BALANCE 3D (Cân đồng hồ 0-5kg & Cân Rô-béc-van)
// ---------------------------------------------------------------------------
function createMassBalanceRig(texturesToDispose: THREE.CanvasTexture[]) {
  const rig = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.18, 4.2),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
  );
  pad.position.set(0, 0.09, 0);
  rig.add(pad);

  // Sleek stepped plinth under scale body so dial is elevated cleanly above front LCD
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.24, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 })
  );
  plinth.position.set(0, 0.3, -0.42);
  rig.add(plinth);

  // --- SUB-MODEL A: DIAL SPRING SCALE (Cân Đồng Hồ 0-5 kg) ---
  const dialGroup = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 1.65, 1.55),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.3, roughness: 0.32 })
  );
  body.position.set(0, 1.24, -0.42);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.23, 0.45, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.2 })
  );
  neck.position.set(0, 2.26, -0.42);

  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.05, 0.12, 36),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
  );
  platter.position.set(0, 2.52, -0.42);
  markInteractive(platter, 'mass_platter');

  const { tex: dialTex } = makeCanvasTex(1024, 1024, texturesToDispose, (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.46;
    c.fillStyle = '#eef2f7';
    c.beginPath();
    c.arc(cx, cy, r + 14, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 12;
    c.stroke();

    // Inner subtle ring
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy, r - 115, 0, Math.PI * 2);
    c.stroke();

    // 0..5 kg spanning 297 degrees (-90° start clockwise)
    for (let tenth = 0; tenth <= 50; tenth++) {
      const frac = tenth / 50;
      const ang = -Math.PI * 0.5 + frac * Math.PI * 1.65;
      const isKg = tenth % 10 === 0;
      const isHalf = tenth % 5 === 0;
      const rOuter = r - 18;
      const rInner = isKg ? r - 92 : isHalf ? r - 64 : r - 40;
      c.strokeStyle = isKg ? '#dc2626' : '#0f172a';
      c.lineWidth = isKg ? 10 : isHalf ? 6 : 3.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      c.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      c.stroke();
      if (isKg && tenth < 50) {
        c.fillStyle = '#0f172a';
        c.font = 'bold 72px "JetBrains Mono", monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`${tenth / 10}`, cx + Math.cos(ang) * (r - 152), cy + Math.sin(ang) * (r - 152));
      }
    }
    c.fillStyle = '#0369a1';
    c.font = 'bold 54px "Inter", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('kg · GHĐ 5 kg', cx, cy + 148);
  });

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.71, 48),
    new THREE.MeshBasicMaterial({ map: dialTex, toneMapped: false })
  );
  dialFace.position.set(0, 1.26, 0.365);
  const dialRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.73, 0.055, 16, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.25 })
  );
  dialRim.position.set(0, 1.26, 0.365);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 1.26, 0.395);
  const needleArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.56, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.25 })
  );
  needleArm.position.y = 0.25;
  const needleHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.05, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  needleHub.rotation.x = Math.PI / 2;
  needlePivot.add(needleArm, needleHub);

  // Up to 10 stacked brass weights (0.5 kg increments)
  const dialWeights: THREE.Group[] = [];
  const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.2 });
  for (let i = 0; i < 10; i++) {
    const wg = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.24, 20), brassMat);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 14), brassMat);
    knob.position.y = 0.16;
    wg.add(cyl, knob);
    const col = i % 3;
    const row = Math.floor(i / 3);
    wg.position.set((col - 1) * 0.48, 2.7 + row * 0.26, -0.42 + ((i % 2) - 0.5) * 0.25);
    markInteractive(wg, 'mass_platter');
    dialWeights.push(wg);
    dialGroup.add(wg);
  }

  dialGroup.add(body, neck, platter, dialFace, dialRim, needlePivot);
  rig.add(dialGroup);

  // --- SUB-MODEL B: ROBERVAL TWO-PAN BALANCE (Cân Rô-béc-van) ---
  const robGroup = new THREE.Group();
  const robBase = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.26, 1.35),
    new THREE.MeshPhysicalMaterial({ color: 0x78350f, roughness: 0.55 })
  );
  robBase.position.set(0, 0.54, -0.42);
  const robPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 1.68, 24),
    brassMat
  );
  robPillar.position.set(0, 1.48, -0.42);

  const robScaleBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.38, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  robScaleBoard.position.set(0, 1.44, -0.22);

  const robBeamPivot = new THREE.Group();
  robBeamPivot.position.set(0, 2.3, -0.42);
  const robBeam = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.12, 0.18),
    brassMat
  );
  const robNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.85, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  robNeedle.position.set(0, -0.42, 0.2);

  const leftPanGroup = new THREE.Group();
  leftPanGroup.position.set(-1.75, 0.08, 0);
  const leftPanDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.62, 0.08, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  leftPanDish.position.y = 0.25;
  const leftStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 14), brassMat);
  leftStem.position.y = 0.12;
  const sampleBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.55, 0.65),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.15 })
  );
  sampleBlock.position.y = 0.56;
  markInteractive(leftPanGroup, 'mass_platter');
  leftPanGroup.add(leftStem, leftPanDish, sampleBlock);

  const rightPanGroup = new THREE.Group();
  rightPanGroup.position.set(1.75, 0.08, 0);
  const rightPanDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.62, 0.08, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  rightPanDish.position.y = 0.25;
  const rightStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 14), brassMat);
  rightStem.position.y = 0.12;
  markInteractive(rightPanGroup, 'mass_platter');
  rightPanGroup.add(rightStem, rightPanDish);

  const robWeights: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const wg = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 18), brassMat);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.07, 14), brassMat);
    knob.position.y = 0.14;
    wg.add(cyl, knob);
    const col = i % 3;
    const row = Math.floor(i / 3);
    wg.position.set((col - 1) * 0.36, 0.38 + row * 0.22, ((i % 2) - 0.5) * 0.2);
    robWeights.push(wg);
    rightPanGroup.add(wg);
  }

  robBeamPivot.add(robBeam, robNeedle, leftPanGroup, rightPanGroup);
  robGroup.add(robBase, robPillar, robScaleBoard, robBeamPivot);
  rig.add(robGroup);

  // Interactive 3D button dock positioned cleanly to left & right flanks (zero LCD/dial overlap!)
  const minusBtn = makeButtonBadge('-0.5 kg', '#1e293b', '#94a3b8', 1.18, 0.58, texturesToDispose);
  minusBtn.position.set(-2.65, 0.25, 1.25);
  markInteractive(minusBtn, 'mass_minus');

  const plus05Btn = makeButtonBadge('+0.5 kg', '#b45309', '#fde68a', 1.18, 0.58, texturesToDispose);
  plus05Btn.position.set(2.65, 0.25, 1.25);
  markInteractive(plus05Btn, 'mass_plus05');

  const plus10Btn = makeButtonBadge('+1.0 kg', '#9a3412', '#fdba74', 1.18, 0.58, texturesToDispose);
  plus10Btn.position.set(2.65, 0.25, 0.45);
  markInteractive(plus10Btn, 'mass_plus10');

  const modeBtn = makeButtonBadge('Đổi loại cân', '#0369a1', '#7dd3fc', 1.48, 0.58, texturesToDispose);
  modeBtn.position.set(-2.65, 0.25, 0.45);
  markInteractive(modeBtn, 'mass_mode');

  // Sleek low-profile tilted front LCD readout completely clear of the dial and flank buttons
  const lcd = makeLcdPlaque(3.4, 0.84, texturesToDispose);
  lcd.mesh.position.set(0, 0.36, 1.48);
  lcd.mesh.rotation.x = -0.96;

  rig.add(minusBtn, plus05Btn, plus10Btn, modeBtn, lcd.mesh);

  let settleWave = 0;
  let lastMass = -1;

  const update = (effDt: number, massKg: number, balanceType: number) => {
    const m = Math.min(5.0, Math.max(0.5, Math.round(massKg * 2) / 2));
    const isRob = balanceType >= 1.5;
    dialGroup.visible = !isRob;
    robGroup.visible = isRob;

    if (Math.abs(m - lastMass) > 0.05) {
      settleWave = 1.0;
      lastMass = m;
    }
    settleWave = THREE.MathUtils.damp(settleWave, 0, 4.5, effDt);
    const weightCount = Math.max(1, Math.min(10, Math.round(m / 0.5)));

    // Dial spring scale animation
    const targetNeedleZ = -(m / 5.0) * Math.PI * 1.65;
    needlePivot.rotation.z = THREE.MathUtils.damp(needlePivot.rotation.z, targetNeedleZ, 9, effDt);
    const depress = (m / 5.0) * 0.14;
    platter.position.y = THREE.MathUtils.damp(platter.position.y, 2.52 - depress, 10, effDt);
    dialWeights.forEach((wg, idx) => {
      wg.visible = idx < weightCount;
      const row = Math.floor(idx / 3);
      wg.position.y = platter.position.y + 0.18 + row * 0.26;
    });

    // Roberval balance animation (oscillates slightly on load change then levels to 0!)
    const tilt = settleWave * 0.12 * Math.sin(performance.now() * 0.012);
    robBeamPivot.rotation.z = THREE.MathUtils.damp(robBeamPivot.rotation.z, tilt, 10, effDt);
    leftPanGroup.rotation.z = -robBeamPivot.rotation.z;
    rightPanGroup.rotation.z = -robBeamPivot.rotation.z;
    const sScale = 0.65 + (m / 5.0) * 0.65;
    sampleBlock.scale.setScalar(THREE.MathUtils.damp(sampleBlock.scale.x, sScale, 9, effDt));
    sampleBlock.position.y = 0.29 + 0.28 * sampleBlock.scale.y;
    robWeights.forEach((wg, idx) => {
      wg.visible = idx < weightCount;
    });

    lcd.updateText(
      `m = ${m.toFixed(1)} kg  (${(m * 1000).toFixed(0)} g)`,
      isRob ? 'Cân Rô-béc-van · Thăng bằng tại vạch 0' : 'Cân Đồng Hồ · GHĐ 5 kg · ĐCNN 0,1 kg',
      isRob ? '#fbbf24' : '#34d399'
    );
  };

  return {
    group: rig,
    targets: [platter, leftPanGroup, rightPanGroup, minusBtn, plus05Btn, plus10Btn, modeBtn, ...dialWeights] as THREE.Object3D[],
    update
  };
}

// ---------------------------------------------------------------------------
// MODULAR RIG 4: STOPWATCH 3D (Đồng hồ bấm giây Cơ-Điện tử)
// ---------------------------------------------------------------------------
function createStopwatchRig(texturesToDispose: THREE.CanvasTexture[]) {
  const rig = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.18, 3.2),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
  );
  pad.position.set(0, 0.09, 0);
  rig.add(pad);

  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.42, 1.35),
    new THREE.MeshPhysicalMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
  );
  stand.position.set(0, 0.38, 0);
  rig.add(stand);

  const watchGroup = new THREE.Group();
  watchGroup.position.set(0, 2.05, 0);
  watchGroup.rotation.x = -0.15;

  const caseMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, 0.38, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.16 })
  );
  caseMesh.rotation.x = Math.PI / 2;

  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.4, 0.08, 16, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.25 })
  );
  bezel.position.z = 0.19;

  const { tex: dialTex } = makeCanvasTex(1024, 1024, texturesToDispose, (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.44;
    c.fillStyle = '#090e1c';
    c.beginPath();
    c.arc(cx, cy, r + 14, 0, Math.PI * 2);
    c.fill();

    for (let s5 = 0; s5 < 300; s5++) {
      const ang = -Math.PI / 2 + (s5 / 300) * Math.PI * 2;
      const is5s = s5 % 25 === 0;
      const is1s = s5 % 5 === 0;
      const rOut = r - 10;
      const rIn = is5s ? r - 58 : is1s ? r - 38 : r - 20;
      c.strokeStyle = is5s ? '#fbbf24' : is1s ? '#e2e8f0' : 'rgba(148,163,184,0.45)';
      c.lineWidth = is5s ? 6 : is1s ? 3 : 1.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      c.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      c.stroke();

      if (is5s) {
        const secNum = s5 / 5;
        c.fillStyle = '#f8fafc';
        c.font = 'bold 42px monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`${secNum === 0 ? 60 : secNum}`, cx + Math.cos(ang) * (r - 96), cy + Math.sin(ang) * (r - 96));
      }
    }

    // Inner minute sub-dial
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy - 135, 110, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#38bdf8';
    c.font = 'bold 26px monospace';
    c.textAlign = 'center';
    c.fillText('PHÚT', cx, cy - 185);
    c.fillStyle = '#94a3b8';
    c.font = 'bold 28px system-ui, sans-serif';
    c.fillText('SYNAPSE CHRONO · 0.01s', cx, cy + 165);
  });

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(1.3, 48),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  dialFace.position.z = 0.2;

  const secPivot = new THREE.Group();
  secPivot.position.set(0, 0, 0.235);
  const secHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.08, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.45 })
  );
  secHand.position.y = 0.42;
  const centerPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 })
  );
  centerPin.rotation.x = Math.PI / 2;
  secPivot.add(secHand, centerPin);

  const minPivot = new THREE.Group();
  minPivot.position.set(0, 0.34, 0.22);
  const minHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.22, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
  );
  minHand.position.y = 0.09;
  minPivot.add(minHand);

  // Interactive Start/Pause Crown Button (Top-Center)
  const startBtnMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    metalness: 0.4,
    roughness: 0.25
  });
  const startBtn = new THREE.Group();
  startBtn.position.set(0, 1.62, 0);
  const startCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.28, 20), startBtnMat);
  const startNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.22, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.8 })
  );
  startNeck.position.y = -0.18;
  startBtn.add(startCap, startNeck);
  markInteractive(startBtn, 'watch_start');

  // Interactive Reset Button (Top-Right 40°)
  const resetBtn = new THREE.Group();
  resetBtn.position.set(1.06, 1.24, 0);
  resetBtn.rotation.z = -0.68;
  const resetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.24, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.3, metalness: 0.45 })
  );
  const resetNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.8 })
  );
  resetNeck.position.y = -0.16;
  resetBtn.add(resetCap, resetNeck);
  markInteractive(resetBtn, 'watch_reset');

  watchGroup.add(caseMesh, bezel, dialFace, secPivot, minPivot, startBtn, resetBtn);

  const lcd = makeLcdPlaque(2.8, 0.78, texturesToDispose);
  lcd.mesh.position.set(0, 0.36, 1.15);
  lcd.mesh.rotation.x = -0.92;

  rig.add(
    watchGroup,
    lcd.mesh,
    createTroikaLabel({ text: 'Nhấn Bắt đầu / Tạm dừng', position: [-0.15, 4.05, 0], fontSize: 0.2, color: 0x34d399 }),
    createTroikaLabel({ text: 'Reset 0', position: [1.7, 3.35, 0], fontSize: 0.2, color: 0xfbbf24 })
  );

  let watchSec = 0;
  let lastResetVal = 0;
  let lastLcdStamp = -1;

  const resetTimer = () => {
    watchSec = 0;
    lastLcdStamp = -1;
  };

  const update = (effDt: number, runningFlag: number, resetCounter: number) => {
    if (Math.abs(resetCounter - lastResetVal) > 0.01) {
      watchSec = 0;
      lastResetVal = resetCounter;
    }
    const isRunning = runningFlag >= 0.5;
    if (isRunning) {
      watchSec += effDt;
    }

    startBtnMat.color.setHex(isRunning ? 0xef4444 : 0x10b981);
    startBtnMat.emissive.setHex(isRunning ? 0x991b1b : 0x059669);
    startCap.position.y = THREE.MathUtils.damp(startCap.position.y, isRunning ? -0.04 : 0.02, 16, effDt);

    secPivot.rotation.z = -(watchSec / 60) * Math.PI * 2;
    minPivot.rotation.z = -(watchSec / 1800) * Math.PI * 2;

    const stamp = Math.floor(watchSec * 20);
    if (stamp !== lastLcdStamp) {
      lastLcdStamp = stamp;
      const mins = Math.floor(watchSec / 60);
      const secs = watchSec % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
      lcd.updateText(
        timeStr,
        isRunning ? 'ĐANG BẤM GIỜ — Nhấn đỉnh để Dừng' : 'TẠM DỪNG — Nhấn đỉnh để Chạy / Vàng để Reset',
        isRunning ? '#34d399' : '#fbbf24'
      );
    }
  };

  return {
    group: rig,
    targets: [startBtn, resetBtn] as THREE.Object3D[],
    resetTimer,
    update
  };
}

// ---------------------------------------------------------------------------
// MODULAR RIG 5: THERMOMETER 3D (Nhiệt kế chất lỏng + Đèn cồn + Nước đá)
// ---------------------------------------------------------------------------
function createThermometerRig(
  texturesToDispose: THREE.CanvasTexture[],
  particlePool?: Extra3DSceneContext['particlePool']
) {
  const rig = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.18, 3.2),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
  );
  pad.position.set(0, 0.09, 0);
  rig.add(pad);

  // Thermometer board texture: 0..100°C on left, 32..212°F on right — crisp 1024x2048
  const { tex: thermTex } = makeCanvasTex(1024, 2048, texturesToDispose, (c, w, h) => {
    c.fillStyle = '#eef2f7';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#334155';
    c.lineWidth = 18;
    c.strokeRect(10, 10, w - 20, h - 20);

    c.fillStyle = '#0f172a';
    c.font = 'bold 78px "Inter", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('°C', 190, 136);
    c.fillStyle = '#0284c7';
    c.fillText('°F', w - 190, 136);

    const botY = h - 240;
    const topY = 240;
    const spanY = botY - topY;
    for (let deg = 0; deg <= 100; deg += 2) {
      const y = botY - (deg / 100) * spanY;
      const is10 = deg % 10 === 0;
      c.strokeStyle = deg === 42 ? '#ef4444' : '#0f172a';
      c.lineWidth = deg === 42 ? 10 : is10 ? 8 : 4;

      c.beginPath();
      c.moveTo(w * 0.5 - 48, y);
      c.lineTo(w * 0.5 - (is10 ? 156 : 96), y);
      c.stroke();

      c.beginPath();
      c.moveTo(w * 0.5 + 48, y);
      c.lineTo(w * 0.5 + (is10 ? 156 : 96), y);
      c.stroke();

      if (is10) {
        c.fillStyle = deg === 100 ? '#dc2626' : deg === 0 ? '#0284c7' : '#0f172a';
        c.font = 'bold 60px "JetBrains Mono", monospace';
        c.textAlign = 'right';
        c.fillText(`${deg}`, w * 0.5 - 184, y + 20);

        c.fillStyle = '#0369a1';
        c.textAlign = 'left';
        c.fillText(`${Math.round(deg * 1.8 + 32)}`, w * 0.5 + 184, y + 20);
      }
    }
  });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 3.2, 0.14),
    [
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
      new THREE.MeshBasicMaterial({ map: thermTex, toneMapped: false }),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 })
    ]
  );
  board.position.set(0, 2.38, -0.1);
  rig.add(board);

  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 2.75, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, roughness: 0.08, depthWrite: false })
  );
  glassTube.position.set(0, 2.15, 0.06);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4, roughness: 0.15 })
  );
  bulb.position.set(0, 0.72, 0.06);

  const liquidCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 1.0, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.2 })
  );
  liquidCol.position.set(0, 1.2, 0.06);

  // Interactive slider collar on the thermometer column
  const dragCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.05, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55 })
  );
  dragCollar.rotation.x = Math.PI / 2;
  dragCollar.position.set(0, 1.6, 0.06);
  markInteractive(dragCollar, 'therm_drag');

  // Beaker around bulb
  const beaker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.85, 24, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.3, depthWrite: false })
  );
  beaker.position.set(0, 0.6, 0.06);
  const waterInBeaker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.58, 22),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
  );
  waterInBeaker.position.set(0, 0.48, 0.06);

  // Left: Interactive Ice Block Dish (-10°C cool button)
  const iceGroup = new THREE.Group();
  iceGroup.position.set(-2.05, 0.25, 0.1);
  const iceDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.52, 0.14, 22),
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.3 })
  );
  for (let i = 0; i < 3; i++) {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.38),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.82, roughness: 0.1 })
    );
    cube.position.set((i - 1) * 0.26, 0.25 + (i % 2) * 0.14, (i === 1 ? -0.14 : 0.1));
    cube.rotation.set(i * 0.2, i * 0.5, 0.1);
    iceGroup.add(cube);
  }
  const iceBadge = makeButtonBadge('-10°C Đá lạnh', '#0284c7', '#7dd3fc', 1.32, 0.5, texturesToDispose);
  iceBadge.position.set(0, 0.02, 0.82);
  iceGroup.add(iceDish, iceBadge);
  markInteractive(iceGroup, 'therm_cool');

  // Right: Interactive Alcohol Burner (+10°C heat button)
  const burnerGroup = new THREE.Group();
  burnerGroup.position.set(2.05, 0.25, 0.1);
  const burnerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.52, 22),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72, roughness: 0.15 })
  );
  burnerBody.position.y = 0.26;
  const burnerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.18, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.2 })
  );
  burnerCap.position.y = 0.58;
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.52, 16),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
  );
  flameMesh.position.y = 0.9;
  const heatBadge = makeButtonBadge('+10°C Đèn cồn', '#dc2626', '#fb923c', 1.32, 0.5, texturesToDispose);
  heatBadge.position.set(0, 0.02, 0.82);
  burnerGroup.add(burnerBody, burnerCap, flameMesh, heatBadge);
  markInteractive(burnerGroup, 'therm_heat');

  const lcd = makeLcdPlaque(3.4, 0.84, texturesToDispose);
  lcd.mesh.position.set(0, 0.35, 1.44);
  lcd.mesh.rotation.x = -0.94;

  rig.add(
    waterInBeaker,
    beaker,
    liquidCol,
    bulb,
    glassTube,
    dragCollar,
    iceGroup,
    burnerGroup,
    lcd.mesh,
    createTroikaLabel({ text: 'Kéo vòng vàng trên ống đo', position: [0, 4.18, 0], fontSize: 0.2, color: 0xfde047 })
  );

  let steamCd = 0;

  const update = (effDt: number, tempC: number, sourceMode: number) => {
    const T = Math.min(100, Math.max(0, tempC));
    // Matches board texture 0°C -> y ~ 1.15, 100°C -> y ~ 3.55 (bulb top at y = 0.75)
    const targetTopY = 1.15 + (T / 100) * 2.4;
    const targetColH = Math.max(0.35, targetTopY - 0.72);
    liquidCol.scale.y = THREE.MathUtils.damp(liquidCol.scale.y, targetColH, 8, effDt);
    liquidCol.position.y = 0.72 + liquidCol.scale.y * 0.5;
    dragCollar.position.y = 0.72 + liquidCol.scale.y;

    const waterMat = waterInBeaker.material as THREE.MeshPhysicalMaterial;
    if (T < 25) waterMat.color.setHex(0x38bdf8);
    else if (T < 60) waterMat.color.setHex(0xf59e0b);
    else waterMat.color.setHex(0xef4444);

    const flameActive = sourceMode >= 0.5 || T > 45;
    flameMesh.visible = sourceMode >= 0.5 || T > 37;
    if (flameMesh.visible) {
      const pulse = 1 + Math.sin(performance.now() * 0.015) * 0.14;
      flameMesh.scale.setScalar((flameActive ? 1.1 : 0.65) * pulse);
    }

    steamCd -= effDt;
    if (T >= 80 && steamCd <= 0 && particlePool) {
      steamCd = 0.22;
      particlePool.spawn(
        (Math.random() - 0.5) * 0.6,
        1.05,
        0.06 + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.18,
        1.1,
        (Math.random() - 0.5) * 0.18,
        0.75,
        0.65,
        0xe2e8f0
      );
    }

    const tempF = (T * 1.8 + 32).toFixed(1);
    const tempK = (T + 273).toFixed(0);
    lcd.updateText(
      `T = ${T.toFixed(0)}°C  |  ${tempF}°F  |  ${tempK} K`,
      T > 42 ? 'Vượt 42°C — Chỉ dùng nhiệt kế rượu/thủy ngân phòng TN!' : 'Nhấn Đèn cồn (+10°C) hoặc Đá lạnh (-10°C)',
      T > 42 ? '#fb7185' : T < 15 ? '#38bdf8' : '#34d399'
    );
  };

  return {
    group: rig,
    targets: [dragCollar, iceGroup, burnerGroup] as THREE.Object3D[],
    minY: 1.15,
    maxY: 3.55,
    update
  };
}

// ---------------------------------------------------------------------------
// MAIN DISPATCHER
// ---------------------------------------------------------------------------
export function buildMiddleSchool3DScene(
  mode: string,
  group: THREE.Group,
  getParams: Extra3DStateGetter,
  getElapsed: () => number,
  ctx?: Extra3DSceneContext
): ((effDt: number) => void) | null {
  const texturesToDispose: THREE.CanvasTexture[] = [];

  switch (mode) {
    // A. STANDALONE RULER 3D
    case 'ruler_measure_3d': {
      const rig = createRulerRig(texturesToDispose);
      group.add(rig.group);

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: rig.targets,
        getDragSpec: (cid) => {
          if (cid === 'ruler_pencil' || cid === 'ruler_eye') {
            return { planeNormal: new THREE.Vector3(0, 1, 0), planeAnchorLocal: new THREE.Vector3(0, 0.45, 0) };
          }
          return null;
        },
        onDrag: (cid, localPt) => {
          if (cid === 'ruler_pencil') {
            const rawCm = ((localPt.x + 3.0) / 6.0) * 30;
            const snapped = Math.min(30, Math.max(4, Math.round(rawCm * 2) / 2));
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: snapped }));
          } else if (cid === 'ruler_eye') {
            const { p1: lenCm } = getParams();
            const tipX = rig.tipWorldXFromCm(lenCm);
            const rawDeg = (Math.atan2(localPt.x - tipX, 1.95) * 180) / Math.PI;
            const snappedDeg = Math.min(30, Math.max(-30, Math.round(rawDeg / 5) * 5));
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: snappedDeg }));
          }
        },
        onClick: (cid) => {
          if (cid === 'ruler_eye') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: 0 }));
          }
        }
      });

      return (effDt) => {
        const { p1, p2 } = getParams();
        rig.update(effDt, p1, p2);
      };
    }

    // B. STANDALONE GRADUATED CYLINDER 3D
    case 'cylinder_volume_3d': {
      const rig = createCylinderRig(texturesToDispose, ctx?.particlePool);
      group.add(rig.group);

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: rig.targets,
        getDragSpec: (cid) =>
          cid === 'cyl_pebble'
            ? { planeNormal: new THREE.Vector3(0, 0, 1), planeAnchorLocal: new THREE.Vector3(0, 2.0, 0) }
            : null,
        onDrag: (cid, localPt) => {
          if (cid !== 'cyl_pebble') return;
          const frac = Math.min(1, Math.max(0, (rig.topY - localPt.y) / (rig.topY - rig.bottomY)));
          const snapped = Number(frac.toFixed(1));
          ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: snapped }));
        },
        onClick: (cid) => {
          if (cid === 'cyl_pebble' || cid === 'cyl_toggle') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: prev.p2 >= 0.5 ? 0 : 1 }));
          } else if (cid === 'cyl_minus') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: Math.max(5, prev.p1 - 5) }));
          } else if (cid === 'cyl_plus') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: Math.min(35, prev.p1 + 5) }));
          }
        }
      });

      return (effDt) => {
        const { p1, p2 } = getParams();
        rig.update(effDt, p1, p2);
      };
    }

    // C. STANDALONE MASS BALANCE 3D (Dial & Roberval)
    case 'mass_balance_3d': {
      const rig = createMassBalanceRig(texturesToDispose);
      group.add(rig.group);

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: rig.targets,
        onClick: (cid) => {
          if (cid === 'mass_platter' || cid === 'mass_plus05') {
            ctx?.onUpdateParams?.((prev) => ({
              ...prev,
              p1: prev.p1 >= 5.0 ? 0.5 : Math.min(5.0, Math.round((prev.p1 + 0.5) * 2) / 2)
            }));
          } else if (cid === 'mass_plus10') {
            ctx?.onUpdateParams?.((prev) => ({
              ...prev,
              p1: Math.min(5.0, Math.round((prev.p1 + 1.0) * 2) / 2)
            }));
          } else if (cid === 'mass_minus') {
            ctx?.onUpdateParams?.((prev) => ({
              ...prev,
              p1: Math.max(0.5, Math.round((prev.p1 - 0.5) * 2) / 2)
            }));
          } else if (cid === 'mass_mode') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: prev.p2 >= 1.5 ? 1 : 2 }));
          }
        }
      });

      return (effDt) => {
        const { p1, p2 } = getParams();
        rig.update(effDt, p1, p2);
      };
    }

    // D. STANDALONE STOPWATCH 3D
    case 'stopwatch_3d': {
      const rig = createStopwatchRig(texturesToDispose);
      group.add(rig.group);

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: rig.targets,
        onClick: (cid) => {
          if (cid === 'watch_start') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: prev.p1 >= 0.5 ? 0 : 1 }));
          } else if (cid === 'watch_reset') {
            rig.resetTimer();
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: (prev.p2 + 1) % 11 }));
          }
        }
      });

      return (effDt) => {
        const { p1, p2 } = getParams();
        rig.update(effDt, p1, p2);
      };
    }

    // E. STANDALONE THERMOMETER 3D
    case 'thermometer_3d': {
      const rig = createThermometerRig(texturesToDispose, ctx?.particlePool);
      group.add(rig.group);

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: rig.targets,
        getDragSpec: (cid) =>
          cid === 'therm_drag'
            ? { planeNormal: new THREE.Vector3(0, 0, 1), planeAnchorLocal: new THREE.Vector3(0, 2.0, 0.06) }
            : null,
        onDrag: (cid, localPt) => {
          if (cid !== 'therm_drag') return;
          const frac = Math.min(1, Math.max(0, (localPt.y - rig.minY) / (rig.maxY - rig.minY)));
          const temp = Math.round((frac * 100) / 2) * 2;
          ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: temp, p2: 0 }));
        },
        onClick: (cid) => {
          if (cid === 'therm_heat') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: Math.min(100, Math.round(prev.p1 + 10)), p2: 1 }));
          } else if (cid === 'therm_cool') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p1: Math.max(0, Math.round(prev.p1 - 10)), p2: -1 }));
          }
        }
      });

      return (effDt) => {
        const { p1, p2 } = getParams();
        rig.update(effDt, p1, p2);
      };
    }

    // 1. SINGLE-TOOL SWITCHER BENCH (Only renders 1 selected instrument at center-stage!)
    case 'measurement_bench_3d': {
      const rulerRig = createRulerRig(texturesToDispose);
      const cylRig = createCylinderRig(texturesToDispose, ctx?.particlePool);
      const thermRig = createThermometerRig(texturesToDispose, ctx?.particlePool);
      const massRig = createMassBalanceRig(texturesToDispose);
      const watchRig = createStopwatchRig(texturesToDispose);

      // Tool 3: Standalone Hooke Spring Dynamometer inside bench
      const hookeRig = new THREE.Group();
      const hookePad = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.18, 3.0),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      hookePad.position.set(0, 0.09, 0);
      const hPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 3.8, 16),
        new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
      );
      hPost.position.set(-1.1, 2.0, -0.35);
      const hArm = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.12, 0.16),
        new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7 })
      );
      hArm.position.set(-0.45, 3.85, -0.15);
      const hPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const u = i / 72;
        const a = u * Math.PI * 2 * 6;
        hPts.push(new THREE.Vector3(Math.cos(a) * 0.2, -u * 1.0, Math.sin(a) * 0.2));
      }
      const hSpring = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hPts), 64, 0.04, 8, false),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.2 })
      );
      hSpring.position.set(0.1, 3.78, 0);
      const hWeight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.45, 0.65, 22),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.28 })
      );
      hWeight.position.set(0.1, 2.1, 0);
      markInteractive(hWeight, 'bench_hooke_weight');
      const hLcd = makeLcdPlaque(3.0, 0.82, texturesToDispose);
      hLcd.mesh.position.set(0, 0.55, 1.25);
      hLcd.mesh.rotation.x = -0.35;
      hookeRig.add(
        hookePad,
        hPost,
        hArm,
        hSpring,
        hWeight,
        hLcd.mesh,
        createTroikaLabel({ text: 'Nhấn quả nặng để đổi khối lượng (P = 10m)', position: [0.1, 4.35, 0], fontSize: 0.2, color: 0xfde047 })
      );

      group.add(rulerRig.group, cylRig.group, hookeRig, thermRig.group, massRig.group, watchRig.group);

      let benchCylSub = 1;
      let benchMassMode = 1;
      let benchWatchRun = 1;

      const allTargets: THREE.Object3D[] = [
        ...rulerRig.targets,
        ...cylRig.targets,
        hWeight,
        ...thermRig.targets,
        ...massRig.targets,
        ...watchRig.targets
      ];

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: allTargets,
        getDragSpec: (cid) => {
          if (cid === 'ruler_pencil') {
            return { planeNormal: new THREE.Vector3(0, 1, 0), planeAnchorLocal: new THREE.Vector3(0, 0.45, 0) };
          }
          if (cid === 'cyl_pebble' || cid === 'therm_drag') {
            return { planeNormal: new THREE.Vector3(0, 0, 1), planeAnchorLocal: new THREE.Vector3(0, 2.0, 0) };
          }
          return null;
        },
        onDrag: (cid, localPt) => {
          if (cid === 'ruler_pencil') {
            const cm = Math.min(30, Math.max(4, Math.round((((localPt.x + 3.0) / 6.0) * 30) * 2) / 2));
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.round(cm) }));
          } else if (cid === 'cyl_pebble') {
            benchCylSub = localPt.y < 2.4 ? 1 : 0;
          } else if (cid === 'therm_drag') {
            const frac = Math.min(1, Math.max(0, (localPt.y - thermRig.minY) / (thermRig.maxY - thermRig.minY)));
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.max(1, Math.round(frac * 30)) }));
          }
        },
        onClick: (cid) => {
          if (cid === 'cyl_pebble' || cid === 'cyl_toggle') {
            benchCylSub = benchCylSub >= 0.5 ? 0 : 1;
          } else if (cid === 'cyl_minus') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.max(1, prev.p2 - 4) }));
          } else if (cid === 'cyl_plus') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.min(30, prev.p2 + 4) }));
          } else if (cid === 'bench_hooke_weight') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: prev.p2 >= 26 ? 4 : Math.min(30, prev.p2 + 6) }));
          } else if (cid === 'therm_heat') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.min(30, prev.p2 + 3) }));
          } else if (cid === 'therm_cool') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.max(1, prev.p2 - 3) }));
          } else if (cid === 'mass_platter' || cid === 'mass_plus05') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: prev.p2 >= 28 ? 3 : Math.min(30, prev.p2 + 3) }));
          } else if (cid === 'mass_plus10') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.min(30, prev.p2 + 6) }));
          } else if (cid === 'mass_minus') {
            ctx?.onUpdateParams?.((prev) => ({ ...prev, p2: Math.max(1, prev.p2 - 3) }));
          } else if (cid === 'mass_mode') {
            benchMassMode = benchMassMode === 1 ? 2 : 1;
          } else if (cid === 'watch_start') {
            benchWatchRun = benchWatchRun === 1 ? 0 : 1;
          } else if (cid === 'watch_reset') {
            watchRig.resetTimer();
          }
        }
      });

      return (effDt) => {
        const { p1: toolIdxRaw, p2: sample } = getParams();
        const active = Math.max(1, Math.min(6, Math.round(toolIdxRaw)));
        rulerRig.group.visible = active === 1;
        cylRig.group.visible = active === 2;
        hookeRig.visible = active === 3;
        thermRig.group.visible = active === 4;
        massRig.group.visible = active === 5;
        watchRig.group.visible = active === 6;

        if (active === 1) {
          rulerRig.update(effDt, Math.max(4, sample), 0);
        } else if (active === 2) {
          cylRig.update(effDt, Math.min(35, Math.max(5, sample)), benchCylSub);
        } else if (active === 3) {
          const mKg = Number((0.5 + (sample / 30) * 4.5).toFixed(1));
          const stretch = 0.75 + (mKg / 5.0) * 1.25;
          hSpring.scale.y = THREE.MathUtils.damp(hSpring.scale.y, stretch, 8, effDt);
          hWeight.scale.setScalar(0.75 + (mKg / 5.0) * 0.45);
          hWeight.position.y = 3.78 - hSpring.scale.y - 0.34 * hWeight.scale.y;
          hLcd.updateText(`m = ${mKg.toFixed(1)} kg  |  P = ${(mKg * 10).toFixed(0)} N`, 'Lực kế lò xo đo trọng lượng vật', '#fbbf24');
        } else if (active === 4) {
          const tempC = Math.round((sample / 30) * 100);
          thermRig.update(effDt, tempC, tempC > 50 ? 1 : 0);
        } else if (active === 5) {
          const mKg = Math.round((0.5 + (sample / 30) * 4.5) * 2) / 2;
          massRig.update(effDt, mKg, benchMassMode);
        } else if (active === 6) {
          watchRig.update(effDt, benchWatchRun, 0);
        }
      };
    }

    // 2. THERMAL EXPANSION 3D (Quả cầu – Vòng kim loại & Băng kép)
    case 'thermal_expansion_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.24, 3.4),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.12, 0);
      group.add(bench);

      // Stand + Iron ring
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.14, 3.4, 16),
        new THREE.MeshPhysicalMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
      );
      post.position.set(-2.1, 1.82, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.08, 16, 40),
        new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-1.1, 1.65, 0);
      const ringArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.1, 0.12),
        new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7 })
      );
      ringArm.position.set(-1.85, 1.65, 0);
      group.add(post, ring, ringArm);

      // Brass sphere
      const ballMat = new THREE.MeshPhysicalMaterial({
        color: 0xd97706,
        emissive: 0x991b1b,
        emissiveIntensity: 0.0,
        metalness: 0.85,
        roughness: 0.2
      });
      const brassBall = new THREE.Mesh(new THREE.SphereGeometry(0.64, 32, 24), ballMat);
      brassBall.position.set(-1.1, 2.55, 0);
      group.add(brassBall);

      // Burner flame beneath
      const burner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.42, 0.5, 18),
        new THREE.MeshPhysicalMaterial({ color: 0x334155, metalness: 0.65 })
      );
      burner.position.set(-1.1, 0.48, 0);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.65, 16),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
      );
      flame.position.set(-1.1, 1.0, 0);
      group.add(burner, flame);

      // Right: Bimetallic strip + bell contact
      const stripClamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.6, 0.6),
        new THREE.MeshPhysicalMaterial({ color: 0x475569, metalness: 0.6 })
      );
      stripClamp.position.set(0.75, 1.85, 0);
      const stripPivot = new THREE.Group();
      stripPivot.position.set(0.9, 1.85, 0);
      const brassLayer = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.08, 0.45),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
      );
      brassLayer.position.set(1.05, 0.04, 0);
      const steelLayer = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.08, 0.45),
        new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.28 })
      );
      steelLayer.position.set(1.05, -0.04, 0);
      stripPivot.add(brassLayer, steelLayer);

      const contactLed = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.4 })
      );
      contactLed.position.set(2.9, 1.1, 0);
      group.add(stripClamp, stripPivot, contactLed);

      group.add(
        createTroikaLabel({ text: 'Quả cầu đồng & Vòng sắt', position: [-1.1, 3.45, 0], fontSize: 0.24, color: 0xfde047 }),
        createTroikaLabel({ text: 'Băng kép Đồng – Thép', position: [2.0, 2.55, 0], fontSize: 0.24, color: 0x38bdf8 })
      );

      return (effDt) => {
        const { p1: tempC, p2: sens } = getParams();
        const tNorm = Math.max(0, (tempC - 20) / 160);
        const expandScale = 1 + tNorm * 0.24;
        brassBall.scale.setScalar(THREE.MathUtils.damp(brassBall.scale.x, expandScale, 6, effDt));
        ballMat.emissiveIntensity = tNorm * 0.75;

        const passesRing = tempC < 75;
        const t = getElapsed();
        const targetY = passesRing ? 1.65 + Math.sin(t * 2.2) * 0.65 : 2.34;
        brassBall.position.y = THREE.MathUtils.damp(brassBall.position.y, targetY, 6, effDt);
        flame.scale.setScalar(0.5 + tNorm * 0.9 + Math.sin(t * 14) * 0.08);

        const bendAngle = -tNorm * 0.36 * sens;
        stripPivot.rotation.z = THREE.MathUtils.damp(stripPivot.rotation.z, bendAngle, 6, effDt);
        const closed = bendAngle < -0.24;
        (contactLed.material as THREE.MeshStandardMaterial).color.setHex(closed ? 0x10b981 : 0xef4444);
        (contactLed.material as THREE.MeshStandardMaterial).emissive.setHex(closed ? 0x059669 : 0x7f1d1d);
      };
    }

    // 3. PLANE MIRROR 3D (Gương phẳng · Tia tới / Tia phản xạ & Ảnh ảo)
    case 'plane_mirror_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.22, 4.6),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.2 })
      );
      bench.position.set(0, 0.11, 0);
      group.add(bench);

      // Mirror stand on X = 0
      const mirrorGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.7, 3.6),
        new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, metalness: 0.92, roughness: 0.06, clearcoat: 1.0 })
      );
      mirrorGlass.position.set(0, 1.57, 0);
      const mirrorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.26, 3.8),
        new THREE.MeshPhysicalMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
      );
      mirrorFrame.position.set(0, 0.32, 0);
      group.add(mirrorGlass, mirrorFrame);

      // Normal line at Z = 0, Y = 1.4
      const normalBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 4.6, 10),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
      );
      normalBar.rotation.z = Math.PI / 2;
      normalBar.position.set(0, 1.4, 0);
      group.add(normalBar);

      // Incident & Reflected laser beams
      const incBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1, 12),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      const refBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1, 12),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      group.add(incBeam, refBeam);

      // Real candle object (-X) & Virtual Ghost candle (+X)
      const makeCandle = (isVirtual: boolean) => {
        const g = new THREE.Group();
        const wax = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.2, 1.1, 18),
          new THREE.MeshPhysicalMaterial({
            color: isVirtual ? 0xa855f7 : 0x38bdf8,
            transparent: isVirtual,
            opacity: isVirtual ? 0.45 : 0.95,
            roughness: 0.35
          })
        );
        wax.position.y = 0.55;
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.35, 14),
          new THREE.MeshBasicMaterial({ color: isVirtual ? 0xc084fc : 0xfacc15, transparent: isVirtual, opacity: isVirtual ? 0.6 : 1 })
        );
        tip.position.y = 1.28;
        g.add(wax, tip);
        return g;
      };
      const realObj = makeCandle(false);
      realObj.position.set(-1.6, 0.22, -0.8);
      const virtObj = makeCandle(true);
      virtObj.position.set(1.6, 0.22, -0.8);
      group.add(realObj, virtObj);

      group.add(
        createTroikaLabel({ text: 'Gương phẳng', position: [0, 3.15, 0], fontSize: 0.26, color: 0x7dd3fc }),
        createTroikaLabel({ text: 'Vật sáng AB', position: [-1.8, 1.9, -0.8], fontSize: 0.22, color: 0x38bdf8 }),
        createTroikaLabel({ text: "Ảnh ảo A'B'", position: [1.8, 1.9, -0.8], fontSize: 0.22, color: 0xd8b4fe })
      );

      const up = new THREE.Vector3(0, 1, 0);
      const tmp = new THREE.Vector3();
      const hitVec = new THREE.Vector3(-0.08, 1.4, 0);
      const srcVec = new THREE.Vector3();
      const dstVec = new THREE.Vector3();
      const setSeg = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
        tmp.subVectors(b, a);
        const len = tmp.length();
        mesh.position.copy(a).addScaledVector(tmp, 0.5);
        mesh.quaternion.setFromUnitVectors(up, tmp.divideScalar(len));
        mesh.scale.set(1, len, 1);
      };

      return (effDt) => {
        const { p1: angleDeg, p2: dist } = getParams();
        const rad = (angleDeg * Math.PI) / 180;
        srcVec.set(-0.08 - Math.cos(rad) * 2.6, 1.4, -Math.sin(rad) * 2.6);
        dstVec.set(-0.08 - Math.cos(rad) * 2.6, 1.4, Math.sin(rad) * 2.6);
        setSeg(incBeam, srcVec, hitVec);
        setSeg(refBeam, hitVec, dstVec);

        realObj.position.x = THREE.MathUtils.damp(realObj.position.x, -dist, 8, effDt);
        virtObj.position.x = THREE.MathUtils.damp(virtObj.position.x, dist, 8, effDt);
      };
    }

    // 4. LEVER & PULLEY 3D (Đòn bẩy Moment lực + Ròng rọc động)
    case 'lever_pulley_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(7.8, 0.24, 3.6),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.12, 0);
      group.add(bench);

      // Left/Center: Lever Fulcrum & Tilting Beam
      const fulcrum = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.35, 3),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.28 })
      );
      fulcrum.position.set(-1.3, 0.9, 0);
      const beamGroup = new THREE.Group();
      beamGroup.position.set(-1.3, 1.62, 0);
      const beamBar = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.14, 0.28),
        new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      const loadLeft = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.55, 0.55),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      loadLeft.position.set(-1.0, 0.35, 0);
      const pullRight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.45, 20),
        new THREE.MeshPhysicalMaterial({ color: 0x10b981, metalness: 0.55, roughness: 0.25 })
      );
      pullRight.position.set(1.8, 0.3, 0);
      beamGroup.add(beamBar, loadLeft, pullRight);
      group.add(fulcrum, beamGroup);

      // Right: Movable Pulley Gantry
      const gantryPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 3.5, 14),
        new THREE.MeshPhysicalMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
      );
      gantryPost.position.set(2.55, 1.95, -0.45);
      const gantryBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.14, 0.2),
        new THREE.MeshPhysicalMaterial({ color: 0x475569, metalness: 0.75 })
      );
      gantryBar.position.set(2.55, 3.65, 0);
      const pulleyWheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.16, 26),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.2 })
      );
      pulleyWheel.rotation.x = Math.PI / 2;
      pulleyWheel.position.set(2.55, 1.9, 0);
      const pulleyWeight = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.56, 0.56),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3 })
      );
      pulleyWeight.position.set(2.55, 1.15, 0);
      group.add(gantryPost, gantryBar, pulleyWheel, pulleyWeight);

      group.add(
        createTroikaLabel({ text: 'Đòn bẩy (F₁·d₁ = F₂·d₂)', position: [-1.3, 2.75, 0], fontSize: 0.25, color: 0x7dd3fc }),
        createTroikaLabel({ text: 'Ròng rọc động (F = P/2)', position: [2.55, 4.05, 0], fontSize: 0.24, color: 0x34d399 })
      );

      return (effDt) => {
        const { p1: d1, p2: weightN } = getParams();
        const t = getElapsed();
        pullRight.position.x = THREE.MathUtils.damp(pullRight.position.x, Math.min(1.95, d1 * 0.7), 8, effDt);
        loadLeft.scale.setScalar(0.75 + (weightN / 120) * 0.65);
        beamGroup.rotation.z = Math.sin(t * 1.4) * 0.08;

        const lift = 0.28 * Math.sin(t * 1.6);
        pulleyWheel.position.y = 2.0 + lift;
        pulleyWheel.rotation.z -= effDt * Math.cos(t * 1.6) * 2.2;
        pulleyWeight.position.y = 1.2 + lift;
      };
    }

    // 5. HYDRAULIC PRESS 3D (Bình thông nhau & Máy ép Pascal)
    case 'hydraulic_press_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.24, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.12, 0);
      group.add(bench);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.34,
        roughness: 0.1,
        depthWrite: false
      });
      const oilMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.74,
        roughness: 0.15
      });

      // Connecting base pipe
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.48, 0.9), glassMat);
      pipe.position.set(0, 0.48, 0);
      const oilPipe = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.38, 0.8), oilMat);
      oilPipe.position.set(0, 0.48, 0);
      group.add(oilPipe, pipe);

      // Left small cylinder (S1)
      const cyl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.5, 24, 1, true), glassMat);
      cyl1.position.set(-1.6, 1.72, 0);
      const oil1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.5, 22), oilMat);
      oil1.position.set(-1.6, 1.25, 0);
      const piston1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.24, 22),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
      );
      piston1.position.set(-1.6, 2.05, 0);
      group.add(oil1, cyl1, piston1);

      // Right large cylinder (S2)
      const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.5, 28, 1, true), glassMat);
      cyl2.position.set(1.2, 1.72, 0);
      const oil2 = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 1.5, 26), oilMat);
      oil2.position.set(1.2, 1.25, 0);
      const piston2 = new THREE.Mesh(
        new THREE.CylinderGeometry(1.09, 1.09, 0.28, 26),
        new THREE.MeshPhysicalMaterial({ color: 0x10b981, metalness: 0.85, roughness: 0.2 })
      );
      piston2.position.set(1.2, 2.05, 0);
      const carLoad = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.72, 1.0),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.35 })
      );
      carLoad.position.set(1.2, 2.55, 0);
      group.add(oil2, cyl2, piston2, carLoad);

      group.add(
        createTroikaLabel({ text: 'Pít-tông nhỏ (S₁, f)', position: [-1.6, 3.25, 0], fontSize: 0.24, color: 0xfde047 }),
        createTroikaLabel({ text: 'Pít-tông lớn (S₂, F)', position: [1.2, 3.55, 0], fontSize: 0.25, color: 0x34d399 })
      );

      return (effDt) => {
        const { p1: fPress, p2: areaRatio } = getParams();
        const t = getElapsed();
        const stroke = (0.35 + 0.35 * Math.sin(t * 2.0)) * (fPress / 100);
        const h1 = 1.6 - stroke * 0.75;
        const h2 = 1.45 + (stroke * 0.75) / Math.max(2, areaRatio);

        oil1.scale.y = THREE.MathUtils.damp(oil1.scale.y, h1 / 1.5, 8, effDt);
        oil1.position.y = 0.5 + oil1.scale.y * 0.75;
        piston1.position.y = 0.5 + oil1.scale.y * 1.5 + 0.12;

        const rScale = 0.72 + (areaRatio / 10) * 0.55;
        cyl2.scale.x = cyl2.scale.z = oil2.scale.x = oil2.scale.z = piston2.scale.x = piston2.scale.z = THREE.MathUtils.damp(cyl2.scale.x, rScale, 6, effDt);

        oil2.scale.y = THREE.MathUtils.damp(oil2.scale.y, h2 / 1.5, 8, effDt);
        oil2.position.y = 0.5 + oil2.scale.y * 0.75;
        piston2.position.y = 0.5 + oil2.scale.y * 1.5 + 0.14;
        carLoad.position.y = piston2.position.y + 0.5;
      };
    }

    // 6. HOOKE FORCES & FRICTION 3D (Lực kế lò xo & Khối trượt có ma sát — tương tác kéo/nhấn quả nặng)
    case 'hooke_forces_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(7.0, 0.24, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.12, 0);
      group.add(bench);

      // Left: Vertical dynamometer gantry + coil spring + hanging mass
      const standMat = new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 16), standMat);
      post.position.set(-2.0, 2.0, -0.5);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.12), standMat);
      arm.position.set(-1.55, 3.75, -0.25);
      group.add(post, arm);

      const springMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 });
      const springPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const u = i / 72;
        const a = u * Math.PI * 2 * 6;
        springPts.push(new THREE.Vector3(Math.cos(a) * 0.16, -u * 1.0, Math.sin(a) * 0.16));
      }
      const springCoil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 64, 0.032, 8, false),
        springMat
      );
      springCoil.position.set(-1.25, 3.68, 0);
      const hangBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.65, 0.65),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.25 })
      );
      hangBox.position.set(-1.25, 2.2, 0);
      markInteractive(hangBox, 'hooke_weight');
      group.add(springCoil, hangBox);

      // Right: Wooden/Ice friction ramp & sliding block
      const track = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.16, 1.3),
        new THREE.MeshPhysicalMaterial({ color: 0x78350f, roughness: 0.75 })
      );
      track.position.set(1.65, 0.32, 0);
      const slideBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.55, 0.75),
        new THREE.MeshPhysicalMaterial({ color: 0x6366f1, roughness: 0.35 })
      );
      slideBlock.position.set(1.65, 0.68, 0);
      group.add(track, slideBlock);

      group.add(
        createTroikaLabel({ text: 'Lực kế lò xo (Nhấn quả nặng đổi m)', position: [-1.25, 4.15, 0], fontSize: 0.22, color: 0x7dd3fc }),
        createTroikaLabel({ text: 'Lực ma sát trượt F_ms', position: [1.65, 1.75, 0], fontSize: 0.24, color: 0xfda4af })
      );

      attachSceneInteraction(ctx, group, texturesToDispose, {
        targets: [hangBox],
        onClick: () => {
          ctx?.onUpdateParams?.((prev) => ({
            ...prev,
            p1: prev.p1 >= 5.0 ? 0.5 : Math.min(5.0, Math.round((prev.p1 + 0.5) * 2) / 2)
          }));
        }
      });

      return (effDt) => {
        const { p1: massKg, p2: muVal } = getParams();
        const t = getElapsed();
        const stretch = 0.75 + (massKg / 5.0) * 1.15;
        springCoil.scale.y = THREE.MathUtils.damp(springCoil.scale.y, stretch, 8, effDt);
        hangBox.scale.setScalar(0.72 + (massKg / 5.0) * 0.52);
        hangBox.position.y = 3.68 - springCoil.scale.y - 0.32 * hangBox.scale.y;

        const ampSlide = Math.max(0.18, 1.0 - muVal * 1.4);
        slideBlock.position.x = 1.65 + Math.sin(t * 1.8) * ampSlide;
      };
    }

    // 7. SHADOW & ECLIPSE 3D (Truyền thẳng ánh sáng, Bóng tối – Nửa tối, Nhật thực – Nguyệt thực)
    case 'shadow_eclipse_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 0.22, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0x090e1c, roughness: 0.8 })
      );
      bench.position.set(0, 0.11, 0);
      group.add(bench);

      const sunSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9 })
      );
      sunSphere.position.set(-2.8, 1.65, 0);

      const obstacleSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.45 })
      );
      obstacleSphere.position.set(0, 1.65, 0);

      const screenPlane = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.7, 2.5),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 })
      );
      screenPlane.position.set(2.95, 1.65, 0);

      const umbraSpot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24),
        new THREE.MeshBasicMaterial({ color: 0x020617 })
      );
      umbraSpot.rotation.z = Math.PI / 2;
      umbraSpot.position.set(2.86, 1.65, 0);

      const penumbraRing = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.95, 28),
        new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      penumbraRing.rotation.y = Math.PI / 2;
      penumbraRing.position.set(2.85, 1.65, 0);

      const rayCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 1.25, 5.7, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
      );
      rayCone.rotation.z = Math.PI / 2;
      rayCone.position.set(0.05, 1.65, 0);

      group.add(sunSphere, obstacleSphere, screenPlane, umbraSpot, penumbraRing, rayCone);
      group.add(
        createTroikaLabel({ text: 'Nguồn sáng (Mặt Trời)', position: [-2.8, 2.65, 0], fontSize: 0.23, color: 0xfde047 }),
        createTroikaLabel({ text: 'Vật cản sáng', position: [0, 2.5, 0], fontSize: 0.23, color: 0x7dd3fc }),
        createTroikaLabel({ text: 'Vùng Bóng tối & Nửa tối', position: [2.75, 3.25, 0], fontSize: 0.23, color: 0xf8fafc })
      );

      return (effDt) => {
        const { p1: objOffset, p2: sunScale } = getParams();
        obstacleSphere.position.x = THREE.MathUtils.damp(obstacleSphere.position.x, objOffset, 8, effDt);
        sunSphere.scale.setScalar(0.65 + sunScale * 0.45);
        const distRatio = Math.max(0.3, (2.95 - obstacleSphere.position.x) / 3.0);
        const uSize = Math.max(0.15, 1.25 - sunScale * 0.45 - distRatio * 0.25);
        umbraSpot.scale.set(uSize, 1, uSize);
        penumbraRing.scale.setScalar(0.8 + distRatio * 0.45);
      };
    }

    // 8. MAGNET & COMPASS 3D (Nam châm, Đường sức từ không gian & Kim la bàn)
    case 'magnet_compass_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.22, 3.6),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.11, 0);
      group.add(bench);

      const magN = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.45, 0.6),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      magN.position.set(-0.7, 0.85, 0);
      const magS = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.45, 0.6),
        new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.35 })
      );
      magS.position.set(0.7, 0.85, 0);
      group.add(magN, magS);

      // 3D magnetic field loops around the bar magnet
      const loopMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotX) => {
        const torus = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.025, 8, 36, Math.PI), loopMat);
        torus.position.set(0, 0.85, 0);
        torus.rotation.x = rotX;
        group.add(torus);
      });

      // Compass needles arranged around magnet
      const compassGroup = new THREE.Group();
      const needleGeo = new THREE.ConeGeometry(0.11, 0.42, 8);
      const needles: { g: THREE.Group; baseYaw: number }[] = [];
      const spots: [number, number, number][] = [
        [0, 1.45, 0],
        [0, -1.45, 0],
        [-2.3, 0, Math.PI],
        [2.3, 0, Math.PI]
      ];
      spots.forEach(([sx, sz, yaw]) => {
        const ng = new THREE.Group();
        ng.position.set(sx, 0.55, sz);
        const nTip = new THREE.Mesh(needleGeo, new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        nTip.rotation.z = -Math.PI / 2;
        nTip.position.x = 0.21;
        const sTip = new THREE.Mesh(needleGeo, new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        sTip.rotation.z = Math.PI / 2;
        sTip.position.x = -0.21;
        ng.add(nTip, sTip);
        compassGroup.add(ng);
        needles.push({ g: ng, baseYaw: yaw });
      });
      group.add(compassGroup);

      group.add(
        createTroikaLabel({ text: 'Cực Bắc (N)', position: [-0.9, 1.55, 0], fontSize: 0.24, color: 0xfca5a5 }),
        createTroikaLabel({ text: 'Cực Nam (S)', position: [0.9, 1.55, 0], fontSize: 0.24, color: 0x93c5fd }),
        createTroikaLabel({ text: 'Kim La Bàn & Từ Phổ 3D', position: [0, 2.55, 0], fontSize: 0.25, color: 0x7dd3fc })
      );

      return (effDt) => {
        const { p1: flip, p2: strength } = getParams();
        const t = getElapsed();
        const flipped = flip < 0;
        magN.position.x = flipped ? 0.7 : -0.7;
        magS.position.x = flipped ? -0.7 : 0.7;
        needles.forEach((n, idx) => {
          const targetYaw = n.baseYaw + (flipped ? Math.PI : 0) + Math.sin(t * 2 + idx) * (0.08 / Math.max(0.4, strength));
          n.g.rotation.y = THREE.MathUtils.damp(n.g.rotation.y, targetYaw, 6, effDt);
        });
      };
    }

    // 9. ELECTROMAGNET & ELECTRIC BELL 3D (Nam châm điện & Chuông điện)
    case 'electromagnet_bell_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.22, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.11, 0);
      group.add(bench);

      // Solenoid coil + Iron core
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 1.9, 18),
        new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
      );
      core.rotation.z = Math.PI / 2;
      core.position.set(-0.6, 1.45, 0);
      const coil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.4, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.25 })
      );
      coil.rotation.z = Math.PI / 2;
      coil.position.set(-0.6, 1.45, 0);

      // Armature hammer & brass gong bell
      const hammerArm = new THREE.Group();
      hammerArm.position.set(0.85, 0.45, 0);
      const armRod = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.55, 0.08),
        new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.8 })
      );
      armRod.position.y = 0.78;
      const striker = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.25 })
      );
      striker.position.set(0, 1.55, 0);
      hammerArm.add(armRod, striker);

      const gong = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18, side: THREE.DoubleSide })
      );
      gong.rotation.z = -Math.PI / 2;
      gong.position.set(2.0, 1.95, 0);

      group.add(core, coil, hammerArm, gong);
      group.add(
        createTroikaLabel({ text: 'Cuộn dây lõi sắt (Nam châm điện)', position: [-0.7, 2.3, 0], fontSize: 0.23, color: 0xfbbf24 }),
        createTroikaLabel({ text: 'Chuông điện rung liên hồi', position: [1.85, 2.95, 0], fontSize: 0.23, color: 0xfde047 })
      );

      return (effDt) => {
        const { p1: currentA, p2: turns } = getParams();
        const t = getElapsed();
        const power = (currentA * turns) / 150;
        const targetRot = currentA > 0.2 ? Math.sin(t * (10 + power * 8)) * 0.28 : 0.15;
        hammerArm.rotation.z = THREE.MathUtils.damp(hammerArm.rotation.z, targetRot, 14, effDt);
        gong.scale.setScalar(1 + Math.abs(Math.sin(t * 20)) * (currentA > 0.2 ? 0.03 : 0));
      };
    }

    // 10. HEAT TRANSFER 3D (Dẫn nhiệt – Đối lưu – Bức xạ nhiệt)
    case 'heat_transfer_3d': {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.22, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.2 })
      );
      bench.position.set(0, 0.11, 0);
      group.add(bench);

      // Left: Conduction copper bar with glowing heat gradient
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.22, 0.26),
        new THREE.MeshPhysicalMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.25 })
      );
      bar.position.set(-1.75, 1.55, 0);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.55, 14),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flame.position.set(-2.75, 1.05, 0);
      group.add(bar, flame);

      // Right: Convection glass beaker + circulating thermal spheres
      const glassBeaker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 1.9, 24, 1, true),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.34, depthWrite: false })
      );
      glassBeaker.position.set(1.5, 1.35, 0);
      const waterCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 1.5, 22),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.42 })
      );
      waterCyl.position.set(1.5, 1.15, 0);
      group.add(waterCyl, glassBeaker);

      const convDots: THREE.Mesh[] = [];
      for (let i = 0; i < 10; i++) {
        const d = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 10, 10),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xef4444 : 0x38bdf8 })
        );
        convDots.push(d);
        group.add(d);
      }

      group.add(
        createTroikaLabel({ text: 'Dẫn nhiệt (Thanh kim loại)', position: [-1.75, 2.3, 0], fontSize: 0.23, color: 0xfdba74 }),
        createTroikaLabel({ text: 'Đối lưu chất lỏng 3D', position: [1.5, 2.65, 0], fontSize: 0.23, color: 0x7dd3fc })
      );

      return () => {
        const { p1: heatPct, p2: modeVal } = getParams();
        const t = getElapsed();
        const rate = 0.6 + (heatPct / 100) * 1.8;
        flame.scale.setScalar(0.75 + (heatPct / 100) * 0.55 + Math.sin(t * 10) * 0.06);
        convDots.forEach((dot, idx) => {
          const ang = t * rate + (idx / convDots.length) * Math.PI * 2;
          const side = idx % 2 === 0 ? 1 : -1;
          dot.position.set(
            1.5 + side * Math.sin(ang) * 0.58,
            1.15 - Math.cos(ang) * 0.58,
            Math.sin(ang * 2 + idx) * 0.25
          );
          (dot.material as THREE.MeshBasicMaterial).color.setHex(
            Math.cos(ang) > 0 ? 0x38bdf8 : modeVal >= 2.5 ? 0xfacc15 : 0xef4444
          );
        });
      };
    }

    default:
      return null;
  }
}
