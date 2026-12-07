import * as THREE from 'three';
import { LevelId } from '../types/game';

const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

export interface ForestEnvironment {
  update: (
    elapsed: number,
    dt: number,
    activeLevel: LevelId,
    motionScale: number,
    glowScale: number,
    celebrating?: boolean
  ) => void;
}

function createBarkTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2a221d';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 5;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(13, 18, 22, 0.65)' : 'rgba(72, 62, 50, 0.35)';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(42, 92, 84, 0.32)' : 'rgba(54, 86, 54, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + Math.random() * 8, 12 + Math.random() * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createForestFloorTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#122220';
  ctx.fillRect(0, 0, 512, 512);

  const centerGrad = ctx.createRadialGradient(256, 270, 20, 256, 270, 240);
  centerGrad.addColorStop(0, '#274437');
  centerGrad.addColorStop(0.55, '#19302c');
  centerGrad.addColorStop(1, '#0b181d');
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.4 + Math.random() * 3.6;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(58, 114, 84, 0.22)'
        : i % 4 === 1
        ? 'rgba(18, 34, 42, 0.3)'
        : i % 4 === 2
        ? 'rgba(66, 98, 96, 0.16)'
        : 'rgba(84, 68, 48, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createSkyTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0b0e26'); // Starry indigo zenith (Ref 5)
  grad.addColorStop(0.32, '#162544'); // Midnight violet-blue
  grad.addColorStop(0.62, '#13313d'); // Deep misty forest blue-teal (Ref 1)
  grad.addColorStop(1, '#0b1922');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft cosmic nebula wisps in upper hemisphere
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * 512 + Math.random() * 32;
    const y = 18 + Math.random() * 72;
    const rad = ctx.createRadialGradient(x, y, 2, x, y, 48);
    rad.addColorStop(0, i % 2 === 0 ? 'rgba(138, 114, 232, 0.18)' : 'rgba(92, 212, 235, 0.14)');
    rad.addColorStop(1, 'rgba(14, 24, 48, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(x - 50, y - 50, 100, 100);
  }

  // Crisp subtle stars overhead
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 118;
    const size = 0.6 + Math.random() * 1.4;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(168, 236, 255, 0.78)' : 'rgba(240, 242, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createLightShaftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  hGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0, 'rgba(255,255,255,0.05)');
  vGrad.addColorStop(0.32, 'rgba(255,255,255,0.95)');
  vGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalSwirlTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;

  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  bg.addColorStop(0, 'rgba(220, 252, 255, 0.85)');
  bg.addColorStop(0.38, 'rgba(92, 224, 245, 0.42)');
  bg.addColorStop(0.75, 'rgba(130, 108, 232, 0.22)');
  bg.addColorStop(1, 'rgba(20, 40, 68, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(170, 244, 255, 0.82)';
  ctx.lineWidth = 3;
  for (let r = 40; r <= 112; r += 24) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 1.6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAncientTree(
  x: number,
  z: number,
  scale: number,
  branchSide: number,
  barkMat: THREE.MeshStandardMaterial,
  mossMat: THREE.MeshStandardMaterial,
  vineMat: THREE.MeshStandardMaterial,
  canopyMat: THREE.MeshStandardMaterial,
  runeMat: THREE.MeshStandardMaterial
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  // Tapered gnarled trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.28, 12.5, 14), barkMat);
  trunk.position.y = 6.0;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Buttress roots gripping the mossy slope
  for (let r = 0; r < 5; r++) {
    const angle = (r / 5) * Math.PI * 2 + 0.35;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.8, 1.35, Math.sin(angle) * 0.8),
      new THREE.Vector3(Math.cos(angle) * 1.4, 0.52, Math.sin(angle) * 1.4),
      new THREE.Vector3(Math.cos(angle) * 2.15, -0.05, Math.sin(angle) * 2.15),
    ]);
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 12, 0.24, 8, false), barkMat);
    rootMesh.castShadow = true;
    tree.add(rootMesh);
  }

  // Luminous cyan bark vein / spirit rune strip (Reference 5 inspiration)
  const runeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(branchSide * -0.78, 1.2, 0.55),
    new THREE.Vector3(branchSide * -0.7, 2.7, 0.52),
    new THREE.Vector3(branchSide * -0.62, 4.1, 0.44),
  ]);
  const runeVein = new THREE.Mesh(new THREE.TubeGeometry(runeCurve, 12, 0.032, 6, false), runeMat);
  tree.add(runeVein);

  // Twisting overhead arch branch framing the canopy (Reference 1)
  if (branchSide !== 0) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.6, 0),
      new THREE.Vector3(branchSide * 2.2, 6.7, 0.2),
      new THREE.Vector3(branchSide * 4.6, 7.2, -0.2),
    ]);
    const archBranch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.24, 8, false), barkMat);
    archBranch.castShadow = true;
    tree.add(archBranch);

    // Moss cushions along the branch
    const branchMoss = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mossMat);
    branchMoss.scale.set(2.4, 0.38, 0.75);
    branchMoss.position.set(branchSide * 2.4, 6.95, 0.15);
    tree.add(branchMoss);
  }

  // Spiral hanging vines
  const vinePts: THREE.Vector3[] = [];
  for (let t = 0; t <= 16; t++) {
    const frac = t / 16;
    const ang = frac * Math.PI * 3.0;
    const rad = 0.98 - frac * 0.28;
    vinePts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.8 + frac * 7.8, Math.sin(ang) * rad));
  }
  tree.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 24, 0.055, 6, false), vineMat)
  );

  // Overhead layered canopy puffs
  for (let c = 0; c < 4; c++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (c % 2) * 0.6, 12, 10), canopyMat);
    puff.scale.set(1.35, 0.76, 1.2);
    puff.position.set((c - 1.5) * 1.15, 8.6 + (c % 2) * 1.0, c % 2 === 0 ? -0.4 : 0.5);
    tree.add(puff);
  }

  return tree;
}

/**
 * Adorable stylized glowing mushroom forest spirit (inspired by Reference 4).
 */
function buildSproutlingCreature(): {
  group: THREE.Group;
  capMat: THREE.MeshStandardMaterial;
  update: (elapsed: number, motionScale: number, glowScale: number, celebrating: boolean) => void;
} {
  const group = new THREE.Group();
  group.position.set(-1.12, 0, -4.65);
  group.rotation.y = 0.26;

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe3e8ba, roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xd9e064,
    emissive: new THREE.Color(0xc5db46),
    emissiveIntensity: 0.75,
    roughness: 0.35,
  });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x35583a, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161d19, roughness: 0.2 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Plump friendly body
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyMat);
  belly.scale.set(1.0, 1.1, 0.95);
  belly.position.y = 0.28;
  belly.castShadow = true;
  group.add(belly);

  // Mossy leaf collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.47;
  group.add(collar);

  // Cute large expressive eyes with catchlights
  const eyeGeo = new THREE.SphereGeometry(0.052, 10, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.095, 0.31, 0.245);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.095, 0.31, 0.245);

  const catchGeo = new THREE.SphereGeometry(0.017, 6, 6);
  const catchL = new THREE.Mesh(catchGeo, catchMat);
  catchL.position.set(-0.08, 0.328, 0.288);
  const catchR = new THREE.Mesh(catchGeo, catchMat);
  catchR.position.set(0.11, 0.328, 0.288);
  group.add(eyeL, eyeR, catchL, catchR);

  // Tiny stubby arms
  const armGeo = new THREE.CylinderGeometry(0.032, 0.025, 0.18, 8);
  const armL = new THREE.Mesh(armGeo, bodyMat);
  armL.position.set(-0.27, 0.28, 0.06);
  armL.rotation.z = 0.72;
  const armR = new THREE.Mesh(armGeo, bodyMat);
  armR.position.set(0.27, 0.28, 0.06);
  armR.rotation.z = -0.72;
  group.add(armL, armR);

  // Glowing spotted mushroom cap hat
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    capMat
  );
  cap.scale.set(1.12, 0.85, 1.12);
  cap.position.y = 0.46;
  cap.castShadow = true;
  group.add(cap);

  const spotMat = new THREE.MeshStandardMaterial({ color: 0xf9f3d2, roughness: 0.4 });
  const spots: Array<[number, number, number]> = [
    [-0.18, 0.74, 0.22],
    [0.2, 0.72, 0.19],
    [0.02, 0.81, -0.18],
  ];
  spots.forEach(([sx, sy, sz]) => {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), spotMat);
    spot.scale.set(1.1, 0.55, 1.1);
    spot.position.set(sx, sy, sz);
    group.add(spot);
  });

  return {
    group,
    capMat,
    update(elapsed, motionScale, glowScale, celebrating) {
      const hop = celebrating ? Math.abs(Math.sin(elapsed * 7)) * 0.16 : Math.sin(elapsed * 2.1) * 0.035 * motionScale;
      group.position.y = hop;
      group.rotation.z = Math.sin(elapsed * 1.6) * 0.055 * motionScale;
      armL.rotation.z = 0.72 + (celebrating ? Math.sin(elapsed * 10) * 0.45 : Math.sin(elapsed * 2.2) * 0.12 * motionScale);
      armR.rotation.z = -0.72 - (celebrating ? Math.sin(elapsed * 10) * 0.45 : Math.sin(elapsed * 2.2) * 0.12 * motionScale);
      capMat.emissiveIntensity = (celebrating ? 1.25 : 0.72) * glowScale;
    },
  };
}

export function buildForestEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): ForestEnvironment {
  // 1. Starry Midnight-Blue Sky Dome (Reference 1 & 5)
  const skyTex = createSkyTexture(renderer);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(78, 28, 18),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const barkTex = createBarkTexture(renderer);
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x264b3b, roughness: 0.92 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x2f5f47, roughness: 0.8 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x102725, roughness: 0.9 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x8ef2ff,
    emissive: new THREE.Color(0x3ad5f0),
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });

  // 2. Mossy Forest Floor
  const floorTex = createForestFloorTexture(renderer);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(42, 48),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.01,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);

  // 3. Winding Mossy Stepping Path leading from player spawn toward the ancient portal arch (Reference 1)
  const pathCoords: Array<[number, number, number]> = [
    [0.05, 0.01, 1.3],
    [-0.18, 0.01, 0.2],
    [0.12, 0.01, -0.95],
    [-0.1, 0.01, -2.05],
    [0.2, 0.01, -3.2],
    [-0.08, 0.01, -4.35],
    [0.14, 0.01, -5.5],
    [-0.05, 0.01, -6.65],
    [0.05, 0.01, -7.7],
  ];
  const stoneGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.06, 9);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3f4c49, roughness: 0.92 });
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, pathCoords.length);
  stones.receiveShadow = true;
  pathCoords.forEach(([x, y, z], i) => {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, i * 0.72, 0);
    const s = 0.85 + (i % 3) * 0.16;
    _dummy.scale.set(s, 1, s * 0.8);
    _dummy.updateMatrix();
    stones.setMatrixAt(i, _dummy.matrix);
  });
  stones.computeBoundingSphere();
  scene.add(stones);

  // 4. Colossal Ancient Trees flanking the enchanted corridor (Reference 1)
  scene.add(
    buildAncientTree(-6.8, -1.8, 1.15, 1, barkMat, mossMat, vineMat, canopyMat, runeMat),
    buildAncientTree(6.9, -1.6, 1.18, -1, barkMat, mossMat, vineMat, canopyMat, runeMat),
    buildAncientTree(-5.9, -6.4, 1.02, 1, barkMat, mossMat, vineMat, canopyMat, runeMat),
    buildAncientTree(6.0, -6.2, 1.05, -1, barkMat, mossMat, vineMat, canopyMat, runeMat)
  );

  // Distant silhouette forest trunks creating deep layered perspective
  const bgTrunkGeo = new THREE.CylinderGeometry(0.36, 0.65, 16, 10);
  const bgTrunkMat = new THREE.MeshStandardMaterial({ color: 0x0f1a20, roughness: 0.96 });
  const bgTrunks = new THREE.InstancedMesh(bgTrunkGeo, bgTrunkMat, 22);
  for (let i = 0; i < 22; i++) {
    const angle = Math.PI * 0.08 + (i / 21) * Math.PI * 0.84;
    const dist = 10.5 + (i % 4) * 3.9;
    _dummy.position.set(Math.cos(angle + Math.PI) * dist, 7.2, Math.sin(angle + Math.PI) * dist - 2.0);
    _dummy.rotation.set(((i % 3) - 1) * 0.03, i * 0.4, (i % 2 === 0 ? 1 : -1) * 0.025);
    const w = 0.75 + (i % 5) * 0.22;
    _dummy.scale.set(w, 1, w);
    _dummy.updateMatrix();
    bgTrunks.setMatrixAt(i, _dummy.matrix);
  }
  bgTrunks.computeBoundingSphere();
  scene.add(bgTrunks);

  // 5. Layered Ferns & Mossy Undergrowth Bushes (Reference 1)
  const bushGeo = new THREE.SphereGeometry(0.95, 10, 8);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const bushCount = 36;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  const bushShades = [0x142c28, 0x1a3830, 0x23493a, 0x102226];
  for (let i = 0; i < bushCount; i++) {
    const angle = Math.PI * 0.04 + (i / (bushCount - 1)) * Math.PI * 0.92;
    const dist = 6.8 + (i % 3) * 1.45;
    _dummy.position.set(Math.cos(angle + Math.PI) * dist, 0.35 + (i % 2) * 0.16, Math.sin(angle + Math.PI) * dist - 1.5);
    _dummy.rotation.set(0, i * 0.7, 0);
    const sx = 0.9 + (i % 4) * 0.25;
    _dummy.scale.set(sx, sx * 0.68, sx);
    _dummy.updateMatrix();
    bushes.setMatrixAt(i, _dummy.matrix);
    _tint.setHex(bushShades[i % bushShades.length]);
    bushes.setColorAt(i, _tint);
  }
  bushes.computeBoundingSphere();
  scene.add(bushes);

  // Fern blades along the pathway borders
  const fernGeo = new THREE.ConeGeometry(0.18, 0.78, 5);
  const fernMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const fernCount = 44;
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  const fernShades = [0x245441, 0x2c6449, 0x1e453b];
  for (let i = 0; i < fernCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 1.6 - (i / fernCount) * 9.5;
    const x = side * (2.4 + (i % 4) * 0.85);
    _dummy.position.set(x, 0.22, z);
    _dummy.rotation.set(0.55 + (i % 3) * 0.12, i * 1.1, side * -0.45);
    _dummy.scale.set(1.2, 0.9 + (i % 3) * 0.2, 0.35);
    _dummy.updateMatrix();
    ferns.setMatrixAt(i, _dummy.matrix);
    _tint.setHex(fernShades[i % fernShades.length]);
    ferns.setColorAt(i, _tint);
  }
  ferns.computeBoundingSphere();
  scene.add(ferns);

  // 6. Bioluminescent Cyan, Amber & Selective Violet Mushrooms along banks (Reference 1 & 5)
  const bioClusters: Array<[number, number, number, number]> = [
    [-3.6, -0.6, 0x67ebff, 0x2db9e0],
    [-4.8, -2.8, 0xa87eff, 0x6b45c9], // Subtle violet accent (Ref 1/5)
    [3.8, -0.8, 0x67ebff, 0x2db9e0],
    [4.9, -3.2, 0xffca64, 0xd88826], // Warm amber mushroom cluster
    [-2.9, -6.2, 0x67ebff, 0x2db9e0],
    [2.8, -6.4, 0x9c78f0, 0x6440bd],
  ];
  const bioStemMat = new THREE.MeshStandardMaterial({ color: 0xbfd8dc, roughness: 0.65 });
  const bioMats: THREE.MeshStandardMaterial[] = [];
  bioClusters.forEach(([bx, bz, col, em]) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    const capMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(em),
      emissiveIntensity: 1.05,
      roughness: 0.35,
    });
    bioMats.push(capMat);
    for (let m = 0; m < 3; m++) {
      const s = 0.65 + m * 0.22;
      const ox = (m - 1) * 0.22;
      const oz = (m % 2) * 0.16;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.045 * s, 0.28 * s, 7), bioStemMat);
      stem.position.set(ox, 0.14 * s, oz);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        capMat
      );
      cap.position.set(ox, 0.26 * s, oz);
      g.add(stem, cap);
    }
    scene.add(g);
  });

  // 7. Ancient Stone Pillars with Warm Orange Torchlight & Central Tree-Root Portal Arch (Reference 4 & 5)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -8.8);
  scene.add(portalGroup);

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, -0.1, 0),
    new THREE.Vector3(-1.95, 2.55, 0.1),
    new THREE.Vector3(0, 3.85, 0),
    new THREE.Vector3(1.95, 2.55, 0.1),
    new THREE.Vector3(2.35, -0.1, 0),
  ]);
  const portalArchMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 28, 0.46, 10, false), barkMat);
  portalArchMesh.castShadow = true;
  portalGroup.add(portalArchMesh);

  // Luminous cyan rune veins flanking the ancient gateway
  const portalRuneCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.9, 0.4, 0.38),
    new THREE.Vector3(-1.65, 2.2, 0.38),
  ]);
  const portalRuneCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.9, 0.4, 0.38),
    new THREE.Vector3(1.65, 2.2, 0.38),
  ]);
  portalGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(portalRuneCurveL, 10, 0.045, 6, false), runeMat),
    new THREE.Mesh(new THREE.TubeGeometry(portalRuneCurveR, 10, 0.045, 6, false), runeMat)
  );

  // Swirling translucent portal energy veil inside the arch
  const portalSwirlTex = createPortalSwirlTexture();
  const portalVeilMat = new THREE.MeshBasicMaterial({
    map: portalSwirlTex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const portalVeil = new THREE.Mesh(new THREE.CircleGeometry(1.85, 28), portalVeilMat);
  portalVeil.position.set(0, 1.9, -0.1);
  portalGroup.add(portalVeil);

  // Ancient stone pillars with warm amber torchlight sconces (Reference 4 warm/cool contrast)
  const torchLights: THREE.PointLight[] = [];
  const torchFlames: THREE.Mesh[] = [];
  const pillarStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4447, roughness: 0.9 });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0.92,
  });
  [-2.8, 2.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.95, 8), pillarStoneMat);
    pillar.position.set(px, 0.96, -7.2);
    pillar.castShadow = true;
    scene.add(pillar);

    const torchStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 6), barkMat);
    torchStem.position.set(px, 2.1, -7.2);
    scene.add(torchStem);

    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), flameMat);
    flame.scale.set(0.85, 1.45, 0.85);
    flame.position.set(px, 2.38, -7.2);
    scene.add(flame);
    torchFlames.push(flame);

    const torchLight = new THREE.PointLight(0xff9c42, 1.75, 7.5, 1.6);
    torchLight.position.set(px, 2.48, -6.95);
    scene.add(torchLight);
    torchLights.push(torchLight);
  });

  // 8. Volumetric Forest Light Shafts (God Rays, Reference 1)
  const shaftTex = createLightShaftTexture();
  const shaftMat = new THREE.MeshBasicMaterial({
    map: shaftTex,
    color: 0xaad9f5,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const shaftSpecs: Array<[number, number, number, number]> = [
    [-2.5, 3.6, -4.4, -0.24],
    [-0.1, 4.1, -6.0, -0.15],
    [2.5, 3.8, -4.6, -0.2],
    [-1.2, 3.7, -2.6, -0.22],
  ];
  const shafts: THREE.Mesh[] = [];
  shaftSpecs.forEach(([sx, sy, sz, rotZ]) => {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 9.8), shaftMat);
    shaft.position.set(sx, sy, sz);
    shaft.rotation.z = rotZ;
    shaft.rotation.y = 0.15;
    scene.add(shaft);
    shafts.push(shaft);
  });

  // 9. Whimsical Sproutling Mushroom Spirit + Forest Wisps (Reference 4 & 5)
  const sproutling = buildSproutlingCreature();
  scene.add(sproutling.group);

  const wisps: Array<{ group: THREE.Group; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const wispMat = new THREE.MeshStandardMaterial({
    color: 0xd9f7ff,
    emissive: new THREE.Color(0x6ee7f2),
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const wispHaloMat = new THREE.MeshBasicMaterial({
    color: 0x76ecff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  [
    [-1.55, 2.75, -6.5],
    [1.65, 2.55, -6.6],
  ].forEach(([wx, wy, wz], idx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), wispMat);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), wispHaloMat);
    wg.add(body, halo);
    scene.add(wg);
    wisps.push({ group: wg, baseX: wx, baseY: wy, baseZ: wz, phase: idx * 2.1 });
  });

  // 10. Level 4 Floating Isles + Translucent Cyan Portal Rings (Reference 3 & 4)
  const floatingIslesGroup = new THREE.Group();
  floatingIslesGroup.position.y = -9;
  scene.add(floatingIslesGroup);

  const floatingIsles: Array<{
    group: THREE.Group;
    portalRing: THREE.Mesh;
    baseY: number;
    phase: number;
  }> = [];
  const isleSpecs: Array<[number, number, number, number]> = [
    [-3.5, 3.2, -5.8, 0.96],
    [3.6, 3.35, -5.8, 1.04],
    [0, 3.05, -6.9, 1.2],
  ];
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x323d46, roughness: 0.9, flatShading: true });
  const islePortalMat = new THREE.MeshBasicMaterial({
    map: portalSwirlTex,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  isleSpecs.forEach(([ix, iy, iz, ir], idx) => {
    const isle = new THREE.Group();
    isle.position.set(ix, iy, iz);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(ir, ir * 0.94, 0.24, 16), mossMat);
    const under = new THREE.Mesh(new THREE.ConeGeometry(ir * 0.88, ir * 1.15, 9), rockMat);
    under.rotation.x = Math.PI;
    under.position.y = -ir * 0.6;

    // Translucent cyan crystal & floating magical portal ring on each island
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0x9cf4ff,
        emissive: new THREE.Color(0x4be2f7),
        emissiveIntensity: 1.3,
        roughness: 0.15,
      })
    );
    crystal.position.set(0, 0.45, 0);

    const portalRing = new THREE.Mesh(new THREE.PlaneGeometry(ir * 1.65, ir * 1.65), islePortalMat);
    portalRing.rotation.x = -Math.PI / 2;
    portalRing.position.set(0, 0.14, 0);

    isle.add(top, under, crystal, portalRing);
    floatingIslesGroup.add(isle);
    floatingIsles.push({ group: isle, portalRing, baseY: iy, phase: idx * 1.7 });
  });

  // 11. Ambient Golden & Cyan Forest Fireflies
  const maxFireflies = 52;
  const fireflyGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const ambientFireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, maxFireflies);
  ambientFireflies.frustumCulled = false;
  const fireflyData: Array<{
    x: number;
    y: number;
    z: number;
    speed: number;
    phase: number;
    radius: number;
    hex: number;
  }> = [];
  for (let i = 0; i < maxFireflies; i++) {
    const angle = (i / maxFireflies) * Math.PI * 2;
    const rad = 1.6 + (i % 12) * 0.65;
    fireflyData.push({
      x: Math.cos(angle) * rad,
      y: 0.45 + (i % 8) * 0.55,
      z: Math.sin(angle) * rad - 3.6,
      speed: 0.3 + (i % 5) * 0.11,
      phase: i * 0.91,
      radius: 0.3 + (i % 4) * 0.14,
      hex: i % 4 === 0 ? 0x76ecff : 0xfcd773,
    });
  }
  scene.add(ambientFireflies);

  let floatingIsleReveal = 0;

  return {
    update(elapsed, dt, activeLevel, motionScale, glowScale, celebrating = false) {
      // Reveal Level 4 floating islands smoothly & promptly
      if (activeLevel === 4 && floatingIsleReveal < 0.78) {
        floatingIsleReveal = 0.78;
      }
      floatingIsleReveal = THREE.MathUtils.damp(
        floatingIsleReveal,
        activeLevel === 4 ? 1 : 0,
        isSoftwareGl ? 9 : 4.2,
        dt
      );
      floatingIslesGroup.position.y = (1 - floatingIsleReveal) * -9;
      for (const isle of floatingIsles) {
        isle.group.position.y = isle.baseY + Math.sin(elapsed * 0.55 + isle.phase) * 0.24 * motionScale;
        isle.portalRing.rotation.z += dt * 0.55 * Math.max(0.25, motionScale);
      }

      // Per-level light shaft tint & portal energy
      if (activeLevel === 1) {
        shaftMat.color.setHex(0xffe19c); // Warm golden sunbeams
        shaftMat.opacity = 0.28 * glowScale;
        portalVeilMat.opacity = 0.34 * glowScale;
      } else if (activeLevel === 2) {
        shaftMat.color.setHex(0x7be6ff); // Deep blue & glowing cyan trail
        shaftMat.opacity = 0.32 * glowScale;
        portalVeilMat.opacity = 0.52 * glowScale;
      } else if (activeLevel === 3) {
        shaftMat.color.setHex(0x88dfc8); // Serene sage-teal clearing
        shaftMat.opacity = 0.24 * glowScale;
        portalVeilMat.opacity = 0.42 * glowScale;
      } else {
        shaftMat.color.setHex(0xb8a6ff); // Starry violet-cyan astral glow
        shaftMat.opacity = 0.36 * glowScale;
        portalVeilMat.opacity = 0.75 * glowScale;
      }
      portalVeil.rotation.z += dt * 0.25 * Math.max(0.25, motionScale);

      // Gentle torch flicker
      for (let i = 0; i < torchLights.length; i++) {
        const flicker = 1 + Math.sin(elapsed * 5.2 + i * 2.3) * 0.08 * motionScale;
        torchLights[i].intensity = 1.65 * flicker * glowScale;
        torchFlames[i].scale.set(0.85, 1.38 * flicker, 0.85);
      }

      // Adorable Sproutling creature + wisps
      sproutling.update(elapsed, motionScale, glowScale, celebrating);
      for (const w of wisps) {
        w.group.position.set(
          w.baseX + Math.sin(elapsed * 0.55 + w.phase) * 0.28 * motionScale,
          w.baseY + Math.cos(elapsed * 0.8 + w.phase) * 0.18 * motionScale,
          w.baseZ
        );
      }

      // Ambient fireflies
      const baseCount = motionScale < 0.5 ? 16 : motionScale > 1.0 ? 52 : 34;
      const activeCount =
        activeLevel === 3
          ? Math.max(10, Math.round(baseCount * 0.48))
          : activeLevel === 2
          ? Math.min(52, Math.round(baseCount * 1.25))
          : baseCount;

      for (let i = 0; i < fireflyData.length; i++) {
        if (i >= activeCount) {
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0.001);
        } else {
          const f = fireflyData[i];
          _dummy.position.set(
            f.x + Math.sin(elapsed * f.speed + f.phase) * f.radius * motionScale,
            f.y + Math.cos(elapsed * f.speed * 1.15 + f.phase) * 0.24 * motionScale,
            f.z + Math.cos(elapsed * f.speed + f.phase) * f.radius * motionScale
          );
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.2 + f.phase);
          _dummy.scale.setScalar(twinkle * glowScale);
          _tint.setHex(activeLevel === 2 && i % 2 === 0 ? 0x76ecff : f.hex);
          ambientFireflies.setColorAt(i, _tint);
        }
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        ambientFireflies.setMatrixAt(i, _dummy.matrix);
      }
      ambientFireflies.instanceMatrix.needsUpdate = true;
      if (ambientFireflies.instanceColor) ambientFireflies.instanceColor.needsUpdate = true;

      // Subtle bio mushroom pulse
      for (let i = 0; i < bioMats.length; i++) {
        bioMats[i].emissiveIntensity = (0.95 + Math.sin(elapsed * 1.5 + i) * 0.15 * motionScale) * glowScale;
      }
    },
  };
}
