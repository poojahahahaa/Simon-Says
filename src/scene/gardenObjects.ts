import * as THREE from 'three';
import { GardenObjectId } from '../types/game';

export interface InteractiveStation {
  id: GardenObjectId;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  basePosition: THREE.Vector3;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  baseEmissiveIntensity: number[];
  hoverAmount: number;
  highlightAmount: number;
  activatePulse: number;
  focused: boolean;
  update: (elapsed: number, dt: number, motionScale: number, glowScale: number) => void;
}

function createContactShadow(radius: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 18, 13, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 18, 13, 0.24)');
  grad.addColorStop(1, 'rgba(10, 18, 13, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

let _magicPadTexture: THREE.CanvasTexture | null = null;

function getMagicPadTexture(): THREE.CanvasTexture {
  if (_magicPadTexture) return _magicPadTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;

  // Translucent icy-cyan glow gradient (Reference 3)
  const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 124);
  rad.addColorStop(0, 'rgba(180, 250, 255, 0.42)');
  rad.addColorStop(0.55, 'rgba(92, 224, 245, 0.34)');
  rad.addColorStop(0.84, 'rgba(116, 232, 255, 0.65)');
  rad.addColorStop(1, 'rgba(84, 200, 240, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Outer swirling arcane circles
  ctx.strokeStyle = 'rgba(218, 252, 255, 0.92)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(128, 238, 255, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner geometric petal arcs
  ctx.strokeStyle = 'rgba(225, 254, 255, 0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32, 46, a - 0.8, a + 0.8);
    ctx.stroke();
  }

  _magicPadTexture = new THREE.CanvasTexture(canvas);
  _magicPadTexture.colorSpace = THREE.SRGBColorSpace;
  return _magicPadTexture;
}

function createSelectionRing(accentHex: number, radius = 1.18): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2.2, radius * 2.2);
  const mat = new THREE.MeshBasicMaterial({
    map: getMagicPadTexture(),
    color: accentHex,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  return ring;
}

function createHitProxy(id: GardenObjectId, radius: number, height: number): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius * 1.12, radius * 1.15, height + 0.35, 14);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = (height + 0.35) * 0.5;
  mesh.layers.set(1);
  mesh.userData.objectId = id;
  return mesh;
}

function createPetalShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.28, 0.18, 0.36, 0.62, 0, 0.92);
  s.bezierCurveTo(-0.36, 0.62, -0.28, 0.18, 0, 0);
  return s;
}

export function buildGlowingFlower(position: THREE.Vector3): InteractiveStation {
  const group = new THREE.Group();
  group.position.copy(position);

  group.add(createContactShadow(1.05));
  const ringMesh = createSelectionRing(0xf0bd5e, 1.1);
  group.add(ringMesh);

  // Mossy stone/earth mound base
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x3b5932, roughness: 0.92 })
  );
  mound.scale.set(1.05, 0.38, 1.05);
  mound.receiveShadow = true;
  group.add(mound);

  const swayGroup = new THREE.Group();
  swayGroup.position.y = 0.16;
  group.add(swayGroup);

  // Curved woodland stem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.52, 0.04),
    new THREE.Vector3(-0.04, 1.12, -0.02),
    new THREE.Vector3(0.02, 1.62, 0.05),
  ]);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x456b38,
    roughness: 0.78,
    metalness: 0.02,
  });
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.072, 10, false), stemMat);
  stem.castShadow = true;
  swayGroup.add(stem);

  // Olive-moss leaves along the stem
  const leafGeo = new THREE.ExtrudeGeometry(createPetalShape(), {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4f7640,
    roughness: 0.65,
    metalness: 0.04,
  });

  const leftLeaf = new THREE.Mesh(leafGeo, leafMat);
  leftLeaf.position.set(-0.02, 0.52, 0);
  leftLeaf.rotation.set(0.7, 0.4, 1.05);
  leftLeaf.scale.set(0.68, 0.72, 0.68);
  leftLeaf.castShadow = true;
  swayGroup.add(leftLeaf);

  const rightLeaf = new THREE.Mesh(leafGeo, leafMat);
  rightLeaf.position.set(0.04, 0.84, 0.02);
  rightLeaf.rotation.set(0.65, -0.5, -1.0);
  rightLeaf.scale.set(0.58, 0.65, 0.58);
  rightLeaf.castShadow = true;
  swayGroup.add(rightLeaf);

  // Blossom head (warm terracotta-peach petals + golden glowing center)
  const blossomHead = new THREE.Group();
  blossomHead.position.set(0.02, 1.64, 0.05);
  blossomHead.rotation.x = 0.28;
  swayGroup.add(blossomHead);

  const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 12), stemMat);
  calyx.rotation.x = Math.PI;
  calyx.position.y = -0.12;
  blossomHead.add(calyx);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffe07d,
    emissive: new THREE.Color(0xf0b238),
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.06,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), coreMat);
  core.scale.set(1, 0.72, 1);
  core.position.y = 0.08;
  blossomHead.add(core);

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xdf885f,
    emissive: new THREE.Color(0xa64e32),
    emissiveIntensity: 0.24,
    roughness: 0.45,
    metalness: 0.02,
  });
  const petalGeo = new THREE.ExtrudeGeometry(createPetalShape(), {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });

  const petals: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.x = 1.04;
    petal.position.set(0, 0.02, 0.16);
    petal.scale.set(0.75, 0.78, 0.75);
    petal.castShadow = true;
    petalPivot.add(petal);
    blossomHead.add(petalPivot);
    petals.push(petal);
  }

  // Two small companion wildflower buds at the base (matching foreground reference flowers)
  const budOffsets: Array<[number, number, number]> = [
    [-0.44, 0.18, 0.22],
    [0.42, 0.15, 0.28],
  ];
  budOffsets.forEach(([bx, by, bz]) => {
    const budStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.45, 6), stemMat);
    budStem.position.set(bx, by + 0.18, bz);
    group.add(budStem);
    const budHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), petalMat);
    budHead.position.set(bx, by + 0.42, bz);
    group.add(budHead);
    const budCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coreMat);
    budCore.position.set(bx, by + 0.47, bz);
    group.add(budCore);
  });

  const hitMesh = createHitProxy('flower', 1.18, 2.5);
  group.add(hitMesh);

  const baseEmissiveIntensity = [0.75, 0.24];

  return {
    id: 'flower',
    group,
    hitMesh,
    ringMesh,
    basePosition: position.clone(),
    emissiveMaterials: [coreMat, petalMat],
    baseEmissiveIntensity,
    hoverAmount: 0,
    highlightAmount: 0,
    activatePulse: 0,
    focused: false,
    update(elapsed, dt, motionScale, glowScale) {
      swayGroup.rotation.z = Math.sin(elapsed * 1.35) * 0.055 * motionScale;
      swayGroup.rotation.x = Math.cos(elapsed * 1.05) * 0.035 * motionScale;

      const boost = Math.max(this.hoverAmount * 0.65, this.highlightAmount * 1.25, this.activatePulse * 1.5);
      const scaleTarget = 1 + this.hoverAmount * 0.06 + this.activatePulse * 0.14;
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scaleTarget, 10, dt));

      petals.forEach((p, idx) => {
        p.rotation.x = 1.04 - boost * 0.16 + Math.sin(elapsed * 1.9 + idx) * 0.02 * motionScale;
      });

      coreMat.emissiveIntensity = (baseEmissiveIntensity[0] + boost * 1.2) * glowScale;
      petalMat.emissiveIntensity = (baseEmissiveIntensity[1] + boost * 0.65) * glowScale;
    },
  };
}

export function buildFireflyStation(position: THREE.Vector3): InteractiveStation {
  const group = new THREE.Group();
  group.position.copy(position);

  group.add(createContactShadow(1.0));
  const ringMesh = createSelectionRing(0xf5ca5c, 1.06);
  group.add(ringMesh);

  // Moss-covered woodland stump / branch perch
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c24,
    roughness: 0.88,
    metalness: 0.02,
  });
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.58, 12), woodMat);
  stump.position.y = 0.29;
  stump.castShadow = true;
  stump.receiveShadow = true;
  group.add(stump);

  const mossCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x50753c, roughness: 0.92 })
  );
  mossCap.position.y = 0.52;
  mossCap.scale.set(1.05, 0.42, 1.05);
  group.add(mossCap);

  // Curved mossy twig perch
  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.5, 0),
    new THREE.Vector3(-0.24, 1.0, 0.05),
    new THREE.Vector3(-0.04, 1.38, 0.02),
    new THREE.Vector3(0.18, 1.48, 0),
  ]);
  const twig = new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 14, 0.045, 8, false), woodMat);
  twig.castShadow = true;
  group.add(twig);

  // Enchanted Firefly hovering gently above the mossy perch
  const fireflyPivot = new THREE.Group();
  fireflyPivot.position.set(0.12, 1.48, 0.14);
  fireflyPivot.rotation.y = -0.35;
  group.add(fireflyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x452f1d,
    roughness: 0.48,
    metalness: 0.08,
  });
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bodyMat);
  thorax.scale.set(1.12, 0.95, 0.95);
  thorax.position.x = 0.1;
  fireflyPivot.add(thorax);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), bodyMat);
  head.position.set(0.27, 0.04, 0);
  fireflyPivot.add(head);

  // Golden curved antennae
  const antMat = new THREE.MeshStandardMaterial({ color: 0xe6bb5e, roughness: 0.35 });
  const antGeo = new THREE.CylinderGeometry(0.013, 0.017, 0.22, 6);
  const antL = new THREE.Mesh(antGeo, antMat);
  antL.position.set(0.32, 0.17, -0.05);
  antL.rotation.set(-0.25, 0, -0.45);
  const antR = new THREE.Mesh(antGeo, antMat);
  antR.position.set(0.32, 0.17, 0.05);
  antR.rotation.set(0.25, 0, -0.45);
  fireflyPivot.add(antL, antR);

  // Warm golden glowing abdomen
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: new THREE.Color(0xf7be42),
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.04,
  });
  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), lanternMat);
  abdomen.scale.set(1.3, 1.0, 1.0);
  abdomen.position.set(-0.14, -0.02, 0);
  fireflyPivot.add(abdomen);

  // Soft golden wings
  const wingGeo = new THREE.ExtrudeGeometry(createPetalShape(), {
    depth: 0.01,
    bevelEnabled: false,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff2bf,
    emissive: new THREE.Color(0xe6c86e),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(0.06, 0.14, -0.05);
  leftWing.rotation.set(-1.05, 0.22, 0.38);
  leftWing.scale.set(0.52, 0.68, 0.52);
  fireflyPivot.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.06, 0.14, 0.05);
  rightWing.rotation.set(1.05, -0.22, 0.38);
  rightWing.scale.set(0.52, 0.68, 0.52);
  fireflyPivot.add(rightWing);

  // Local warm golden light pool around the firefly
  const glowLight = new THREE.PointLight(0xffd770, 1.2, 4.5, 1.6);
  glowLight.position.set(0, 1.35, 0.2);
  group.add(glowLight);

  const hitMesh = createHitProxy('firefly', 1.15, 2.3);
  group.add(hitMesh);

  const baseEmissiveIntensity = [1.15, 0.45];

  return {
    id: 'firefly',
    group,
    hitMesh,
    ringMesh,
    basePosition: position.clone(),
    emissiveMaterials: [lanternMat, wingMat],
    baseEmissiveIntensity,
    hoverAmount: 0,
    highlightAmount: 0,
    activatePulse: 0,
    focused: false,
    update(elapsed, dt, motionScale, glowScale) {
      const floatX = Math.sin(elapsed * 1.3) * 0.14 * motionScale;
      const floatY = Math.sin(elapsed * 2.1) * 0.11 * motionScale;
      const floatZ = Math.cos(elapsed * 1.1) * 0.12 * motionScale;
      fireflyPivot.position.set(0.12 + floatX, 1.48 + floatY, 0.14 + floatZ);
      fireflyPivot.rotation.y = -0.35 + Math.sin(elapsed * 0.9) * 0.3 * motionScale;

      const flap = Math.sin(elapsed * 14) * 0.22 * Math.max(0.2, motionScale);
      leftWing.rotation.x = -1.05 - flap;
      rightWing.rotation.x = 1.05 + flap;

      const boost = Math.max(this.hoverAmount * 0.75, this.highlightAmount * 1.5, this.activatePulse * 1.7);
      lanternMat.emissiveIntensity = (baseEmissiveIntensity[0] + boost * 1.4) * glowScale;
      wingMat.emissiveIntensity = (baseEmissiveIntensity[1] + boost * 0.8) * glowScale;
      glowLight.intensity = (1.1 + boost * 1.4) * glowScale;

      const scaleTarget = 1 + this.hoverAmount * 0.07 + this.activatePulse * 0.15;
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scaleTarget, 10, dt));
    },
  };
}

export function buildMagicalMushroom(position: THREE.Vector3): InteractiveStation {
  const group = new THREE.Group();
  group.position.copy(position);

  group.add(createContactShadow(1.12));
  const ringMesh = createSelectionRing(0xe3b15e, 1.12);
  group.add(ringMesh);

  // Moss bed base
  const mossBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.86, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x456637, roughness: 0.92 })
  );
  mossBed.position.y = 0.08;
  mossBed.receiveShadow = true;
  group.add(mossBed);

  // Stalk profile
  const stalkPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.28, 0.26),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.25, 1.02),
    new THREE.Vector2(0.0, 1.05),
  ];
  const stalkGeo = new THREE.LatheGeometry(stalkPoints, 20);
  const stalkMat = new THREE.MeshStandardMaterial({
    color: 0xe2d5b8,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Warm russet-amber woodland cap (matching earthy storybook palette)
  const capPoints = [
    new THREE.Vector2(0.0, 1.48),
    new THREE.Vector2(0.38, 1.44),
    new THREE.Vector2(0.74, 1.24),
    new THREE.Vector2(0.88, 0.98),
    new THREE.Vector2(0.78, 0.92),
    new THREE.Vector2(0.22, 0.98),
    new THREE.Vector2(0.0, 1.02),
  ];
  const capGeo = new THREE.LatheGeometry(capPoints, 24);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xc26e45,
    emissive: new THREE.Color(0x7a3d1f),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.03,
  });

  // Bioluminescent warm-gold underside gills
  const gillMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: new THREE.Color(0xf0b548),
    emissiveIntensity: 0.78,
    roughness: 0.35,
  });

  const mainMush = new THREE.Group();
  mainMush.position.y = 0.12;
  group.add(mainMush);

  const stalk = new THREE.Mesh(stalkGeo, stalkMat);
  stalk.castShadow = true;
  stalk.receiveShadow = true;
  mainMush.add(stalk);

  const cap = new THREE.Mesh(capGeo, capMat);
  cap.castShadow = true;
  mainMush.add(cap);

  const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.24, 0.06, 20), gillMat);
  gills.position.y = 0.96;
  mainMush.add(gills);

  // Warm cream cap spots
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xf2e8cf, roughness: 0.55 });
  const spotCoords: Array<[number, number, number, number]> = [
    [0.38, 1.32, 0.28, 0.13],
    [-0.42, 1.26, 0.22, 0.11],
    [0.12, 1.4, -0.35, 0.12],
    [-0.2, 1.18, -0.52, 0.1],
    [0.52, 1.14, -0.22, 0.09],
  ];
  const spotGeo = new THREE.SphereGeometry(1, 10, 8);
  spotCoords.forEach(([x, y, z, r]) => {
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.position.set(x, y, z);
    spot.scale.set(r, r * 0.55, r);
    spot.lookAt(0, 0.9, 0);
    mainMush.add(spot);
  });

  // Companion woodland baby mushrooms
  const baby1 = new THREE.Group();
  baby1.position.set(0.62, 0.1, 0.34);
  baby1.scale.setScalar(0.42);
  baby1.rotation.z = -0.14;
  baby1.add(new THREE.Mesh(stalkGeo, stalkMat), new THREE.Mesh(capGeo, capMat));
  group.add(baby1);

  const baby2 = new THREE.Group();
  baby2.position.set(-0.56, 0.1, 0.28);
  baby2.scale.setScalar(0.32);
  baby2.rotation.z = 0.18;
  baby2.add(new THREE.Mesh(stalkGeo, stalkMat), new THREE.Mesh(capGeo, capMat));
  group.add(baby2);

  const hitMesh = createHitProxy('mushroom', 1.15, 2.0);
  group.add(hitMesh);

  const baseEmissiveIntensity = [0.78, 0.22];

  return {
    id: 'mushroom',
    group,
    hitMesh,
    ringMesh,
    basePosition: position.clone(),
    emissiveMaterials: [gillMat, capMat],
    baseEmissiveIntensity,
    hoverAmount: 0,
    highlightAmount: 0,
    activatePulse: 0,
    focused: false,
    update(elapsed, dt, motionScale, glowScale) {
      const breathe = 1 + Math.sin(elapsed * 1.8) * 0.024 * motionScale;
      mainMush.scale.set(breathe, 1 / Math.sqrt(breathe), breathe);

      const boost = Math.max(this.hoverAmount * 0.7, this.highlightAmount * 1.35, this.activatePulse * 1.5);
      gillMat.emissiveIntensity = (baseEmissiveIntensity[0] + boost * 1.2) * glowScale;
      capMat.emissiveIntensity = (baseEmissiveIntensity[1] + boost * 0.55) * glowScale;

      const scaleTarget = 1 + this.hoverAmount * 0.06 + this.activatePulse * 0.14;
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scaleTarget, 10, dt));
    },
  };
}

export function buildFountainStation(position: THREE.Vector3): InteractiveStation {
  const group = new THREE.Group();
  group.position.copy(position);

  group.add(createContactShadow(1.35));
  const ringMesh = createSelectionRing(0x9bcab8, 1.32);
  group.add(ringMesh);

  // Mossy weathered forest stone basin
  const basinPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(1.1, 0.32),
    new THREE.Vector2(1.05, 0.42),
    new THREE.Vector2(0.92, 0.42),
    new THREE.Vector2(0.88, 0.16),
    new THREE.Vector2(0.0, 0.16),
  ];
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6f705e,
    roughness: 0.88,
    metalness: 0.04,
  });
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPoints, 28), stoneMat);
  basin.castShadow = true;
  basin.receiveShadow = true;
  group.add(basin);

  // Moss cushions clinging to outer stone rim
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4b6e39, roughness: 0.92 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mossMat);
    patch.scale.set(1.2, 0.45, 0.85);
    patch.position.set(Math.cos(a) * 1.02, 0.34, Math.sin(a) * 1.02);
    group.add(patch);
  }

  // Carved forest spring pedestal
  const pedPoints = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(0.3, 0.16),
    new THREE.Vector2(0.2, 0.48),
    new THREE.Vector2(0.18, 0.92),
    new THREE.Vector2(0.46, 1.02),
    new THREE.Vector2(0.42, 1.1),
    new THREE.Vector2(0.12, 1.06),
    new THREE.Vector2(0.08, 1.32),
    new THREE.Vector2(0.0, 1.35),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPoints, 20), stoneMat);
  pedestal.castShadow = true;
  group.add(pedestal);

  // Tranquil misty sage-teal water reflecting warm golden light
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x4c877c,
    emissive: new THREE.Color(0x28544c),
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 28), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.34;
  group.add(waterDisc);

  const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), waterMat);
  upperWater.rotation.x = -Math.PI / 2;
  upperWater.position.y = 1.07;
  group.add(upperWater);

  // Pooled animated water droplets
  const dropletCount = 16;
  const dropletGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const dropletMat = new THREE.MeshStandardMaterial({
    color: 0xd9f0e6,
    emissive: new THREE.Color(0x9bd4be),
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  const droplets = new THREE.InstancedMesh(dropletGeo, dropletMat, dropletCount);
  droplets.frustumCulled = false;
  group.add(droplets);

  const dummy = new THREE.Object3D();
  const hitMesh = createHitProxy('fountain', 1.32, 1.9);
  group.add(hitMesh);

  const baseEmissiveIntensity = [0.42, 0.55];

  return {
    id: 'fountain',
    group,
    hitMesh,
    ringMesh,
    basePosition: position.clone(),
    emissiveMaterials: [waterMat, dropletMat],
    baseEmissiveIntensity,
    hoverAmount: 0,
    highlightAmount: 0,
    activatePulse: 0,
    focused: false,
    update(elapsed, dt, motionScale, glowScale) {
      const boost = Math.max(this.hoverAmount * 0.65, this.highlightAmount * 1.3, this.activatePulse * 1.45);
      waterMat.emissiveIntensity = (baseEmissiveIntensity[0] + boost * 0.75) * glowScale;
      dropletMat.emissiveIntensity = (baseEmissiveIntensity[1] + boost * 0.95) * glowScale;

      const speed = 0.72 + boost * 0.6;
      for (let i = 0; i < dropletCount; i++) {
        const phase = (elapsed * speed + i / dropletCount) % 1;
        const angle = (i / dropletCount) * Math.PI * 2;
        const radius = 0.08 + phase * 0.62;
        const arcY = 1.36 + (1 - Math.pow(phase * 2 - 1, 2)) * (0.48 + boost * 0.25) - phase * 0.95;
        dummy.position.set(
          Math.cos(angle) * radius,
          Math.max(0.35, arcY),
          Math.sin(angle) * radius
        );
        const s = (1 - phase * 0.45) * (0.8 + motionScale * 0.2);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        droplets.setMatrixAt(i, dummy.matrix);
      }
      droplets.instanceMatrix.needsUpdate = true;

      const scaleTarget = 1 + this.hoverAmount * 0.05 + this.activatePulse * 0.1;
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scaleTarget, 10, dt));
    },
  };
}

export function buildFloatingLeaf(position: THREE.Vector3): InteractiveStation {
  const group = new THREE.Group();
  group.position.copy(position);

  group.add(createContactShadow(1.05));
  const ringMesh = createSelectionRing(0xa9cf7c, 1.12);
  group.add(ringMesh);

  // Mossy log plinth beneath the floating leaf
  const logBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.74, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: 0x573923, roughness: 0.9 })
  );
  logBase.position.y = 0.13;
  logBase.receiveShadow = true;
  logBase.castShadow = true;
  group.add(logBase);

  const mossTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.65, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x4c703a, roughness: 0.92 })
  );
  mossTop.position.y = 0.26;
  group.add(mossTop);

  // Floating woodland leaf
  const leafPivot = new THREE.Group();
  leafPivot.position.y = 0.92;
  group.add(leafPivot);

  const shape = new THREE.Shape();
  shape.moveTo(0, -0.68);
  shape.bezierCurveTo(0.58, -0.52, 0.68, 0.18, 0.32, 0.62);
  shape.bezierCurveTo(0.12, 0.85, 0.02, 0.95, 0, 1.02);
  shape.bezierCurveTo(-0.02, 0.95, -0.12, 0.85, -0.32, 0.62);
  shape.bezierCurveTo(-0.68, 0.18, -0.58, -0.52, 0, -0.68);

  const leafGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.025,
    bevelSegments: 2,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x5b8744,
    emissive: new THREE.Color(0x2f4f24),
    emissiveIntensity: 0.25,
    roughness: 0.48,
    metalness: 0.03,
  });

  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.rotation.x = -Math.PI / 2 + 0.18;
  leafMesh.castShadow = true;
  leafPivot.add(leafMesh);

  const veinMat = new THREE.MeshStandardMaterial({
    color: 0xaac97d,
    emissive: new THREE.Color(0x6e9445),
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 1.4, 8), veinMat);
  vein.rotation.x = Math.PI / 2 + 0.18;
  vein.position.set(0, 0.06, -0.1);
  leafPivot.add(vein);

  // Golden morning dewdrop sitting on the leaf
  const dewMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6e6a6,
    emissive: new THREE.Color(0xdcb44e),
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
  });
  const dewdrop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 14), dewMat);
  dewdrop.scale.set(1.15, 0.78, 1.15);
  dewdrop.position.set(0.16, 0.14, 0.08);
  leafPivot.add(dewdrop);

  const hitMesh = createHitProxy('leaf', 1.15, 1.9);
  group.add(hitMesh);

  const baseEmissiveIntensity = [0.25, 0.35];

  return {
    id: 'leaf',
    group,
    hitMesh,
    ringMesh,
    basePosition: position.clone(),
    emissiveMaterials: [leafMat, veinMat],
    baseEmissiveIntensity,
    hoverAmount: 0,
    highlightAmount: 0,
    activatePulse: 0,
    focused: false,
    update(elapsed, dt, motionScale, glowScale) {
      leafPivot.position.y = 0.92 + Math.sin(elapsed * 1.55) * 0.1 * motionScale;
      leafPivot.rotation.z = Math.sin(elapsed * 1.1) * 0.075 * motionScale;
      leafPivot.rotation.x = Math.cos(elapsed * 0.95) * 0.055 * motionScale;

      const boost = Math.max(this.hoverAmount * 0.65, this.highlightAmount * 1.35, this.activatePulse * 1.45);
      leafMat.emissiveIntensity = (baseEmissiveIntensity[0] + boost * 0.8) * glowScale;
      veinMat.emissiveIntensity = (baseEmissiveIntensity[1] + boost * 0.95) * glowScale;

      const scaleTarget = 1 + this.hoverAmount * 0.06 + this.activatePulse * 0.14;
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scaleTarget, 10, dt));
    },
  };
}
