import * as THREE from 'three';

function createHandMeshGroup(
  side: -1 | 1,
  skinMat: THREE.MeshStandardMaterial,
  cuffMat: THREE.MeshStandardMaterial,
  cordMat: THREE.MeshStandardMaterial
): THREE.Group {
  const handRoot = new THREE.Group();

  // Forearm angled softly inward from bottom corner
  const armGeo = new THREE.CylinderGeometry(0.036, 0.048, 0.28, 12);
  const arm = new THREE.Mesh(armGeo, skinMat);
  arm.position.set(0, -0.15, 0.09);
  arm.rotation.x = 0.65;
  handRoot.add(arm);

  // Mossy-leather bracer cuff
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.14, 14), cuffMat);
  cuff.position.set(0, -0.16, 0.1);
  cuff.rotation.x = 0.65;
  handRoot.add(cuff);

  // Braided vine/cord wrist wraps
  for (let i = 0; i < 3; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.045 + i * 0.002, 0.0055, 8, 18), cordMat);
    wrap.position.set(0, -0.095 - i * 0.024, 0.04 + i * 0.018);
    wrap.rotation.x = Math.PI / 2 + 0.65;
    wrap.rotation.y = side * (0.12 * i);
    handRoot.add(wrap);
  }

  // Sculpted stylized palm
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.038, -0.048);
  palmShape.quadraticCurveTo(-0.052, 0.01, -0.044, 0.052);
  palmShape.quadraticCurveTo(0, 0.064, 0.044, 0.052);
  palmShape.quadraticCurveTo(0.052, 0.01, 0.038, -0.048);
  palmShape.quadraticCurveTo(0, -0.056, -0.038, -0.048);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  palmGeo.center();

  const palmPivot = new THREE.Group();
  palmPivot.position.set(0, 0, 0);
  palmPivot.rotation.set(-0.28, side * -0.78, side * 0.18);
  handRoot.add(palmPivot);

  const palmMesh = new THREE.Mesh(palmGeo, skinMat);
  palmPivot.add(palmMesh);

  // 4 Articulated Fingers + Thumb
  const fingerSpecs = [
    { x: -0.034 * side, y: 0.054, len: 0.066, splay: -0.14 * side, r: 0.01 },
    { x: -0.012 * side, y: 0.06, len: 0.076, splay: -0.04 * side, r: 0.0105 },
    { x: 0.012 * side, y: 0.057, len: 0.072, splay: 0.05 * side, r: 0.01 },
    { x: 0.033 * side, y: 0.049, len: 0.058, splay: 0.15 * side, r: 0.009 },
  ];

  fingerSpecs.forEach((f) => {
    const fBase = new THREE.Group();
    fBase.position.set(f.x, f.y, 0.002);
    fBase.rotation.z = -f.splay;
    fBase.rotation.x = 0.28;

    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.9, f.r, f.len * 0.56, 8), skinMat);
    seg1.position.y = f.len * 0.28;
    fBase.add(seg1);

    const tipGroup = new THREE.Group();
    tipGroup.position.y = f.len * 0.56;
    tipGroup.rotation.x = 0.34;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.72, f.r * 0.9, f.len * 0.44, 8), skinMat);
    seg2.position.y = f.len * 0.22;
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.74, 8, 6), skinMat);
    tipCap.position.y = f.len * 0.44;
    tipGroup.add(seg2, tipCap);

    fBase.add(tipGroup);
    palmPivot.add(fBase);
  });

  // Articulated Thumb
  const thumbBase = new THREE.Group();
  thumbBase.position.set(0.042 * -side, -0.008, 0.012);
  thumbBase.rotation.z = side * -0.62;
  thumbBase.rotation.x = 0.35;
  const tSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.0115, 0.038, 8), skinMat);
  tSeg1.position.y = 0.019;
  const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), skinMat);
  tTip.position.y = 0.038;
  thumbBase.add(tSeg1, tTip);
  palmPivot.add(thumbBase);

  return handRoot;
}

/**
 * First-person stylized 3D hands attached to the player's camera.
 * Clean, uncluttered silhouette that responds smoothly to focus, casting, listening, and celebration.
 */
export class FirstPersonHands {
  public readonly group = new THREE.Group();

  private leftHand: THREE.Group;
  private rightHand: THREE.Group;
  private castLight: THREE.PointLight;

  private castTimer = 0;
  private celebrateTimer = 0;
  private transitionTimer = 0;
  private focusAmount = 0;
  private dwellAmount = 0;
  private isListening = false;

  constructor() {
    this.group.position.set(0, -0.27, -0.68);

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xb68466,
      emissive: new THREE.Color(0x2c1b12),
      emissiveIntensity: 0.14,
      roughness: 0.68,
      metalness: 0.04,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x22302b,
      roughness: 0.88,
      metalness: 0.08,
    });
    const cordMat = new THREE.MeshStandardMaterial({
      color: 0xe6bf6e,
      emissive: new THREE.Color(0xc88f32),
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.18,
    });

    this.leftHand = createHandMeshGroup(-1, skinMat, cuffMat, cordMat);
    this.leftHand.position.set(-0.24, -0.02, 0.03);

    this.rightHand = createHandMeshGroup(1, skinMat, cuffMat, cordMat);
    this.rightHand.position.set(0.24, -0.02, 0.03);

    this.group.add(this.leftHand, this.rightHand);

    this.castLight = new THREE.PointLight(0x8ee6f7, 0, 1.8, 1.6);
    this.castLight.position.set(0, 0.04, -0.06);
    this.group.add(this.castLight);
  }

  public setViewportAspect(aspect: number): void {
    const narrowScale = aspect < 0.95 ? THREE.MathUtils.clamp(aspect / 0.95, 0.62, 1) : 1;
    this.group.scale.set(narrowScale, narrowScale, 1);
  }

  public setFocus(focused: boolean, dwellProgress: number): void {
    this.focusAmount = focused ? 1 : 0;
    this.dwellAmount = focused ? Math.max(0, Math.min(1, dwellProgress)) : 0;
  }

  public setListening(listening: boolean): void {
    this.isListening = listening;
  }

  public triggerSelectCast(): void {
    this.castTimer = 0.52;
  }

  public triggerCelebrate(): void {
    this.celebrateTimer = 1.05;
  }

  public triggerChapterTransition(): void {
    this.transitionTimer = 0.9;
  }

  public update(elapsed: number, dt: number, motionScale: number, glowScale: number, isTitleScreen: boolean): void {
    if (this.castTimer > 0) this.castTimer = Math.max(0, this.castTimer - dt);
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    if (this.transitionTimer > 0) this.transitionTimer = Math.max(0, this.transitionTimer - dt);

    const castArc = this.castTimer > 0 ? Math.sin((1 - this.castTimer / 0.52) * Math.PI) : 0;
    const celArc = this.celebrateTimer > 0 ? Math.sin((1 - this.celebrateTimer / 1.05) * Math.PI * 2) * 0.5 + 0.5 : 0;
    const transArc = this.transitionTimer > 0 ? Math.sin((1 - this.transitionTimer / 0.9) * Math.PI) : 0;

    const breathY = Math.sin(elapsed * 1.45) * 0.01 * motionScale;
    const swayX = Math.cos(elapsed * 0.95) * 0.007 * motionScale;

    const baseY = isTitleScreen ? -0.28 : -0.25;
    const spread = 0.24 + this.focusAmount * 0.018 + castArc * 0.032 + transArc * 0.035;
    const liftY = baseY + breathY + this.focusAmount * 0.02 + castArc * 0.04 + (this.celebrateTimer > 0 ? celArc * 0.035 : 0);
    const pushZ = -0.68 - castArc * 0.1 - this.dwellAmount * 0.03 - transArc * 0.05;

    this.group.position.y = THREE.MathUtils.damp(this.group.position.y, liftY, 8, dt);
    this.group.position.z = THREE.MathUtils.damp(this.group.position.z, pushZ, 9, dt);
    this.group.position.x = swayX;

    this.leftHand.position.x = THREE.MathUtils.damp(this.leftHand.position.x, -spread, 9, dt);
    this.rightHand.position.x = THREE.MathUtils.damp(this.rightHand.position.x, spread, 9, dt);

    const listenTilt = this.isListening ? 0.05 : 0;
    this.leftHand.rotation.z = THREE.MathUtils.damp(
      this.leftHand.rotation.z,
      0.06 + castArc * 0.18 + listenTilt,
      9,
      dt
    );
    this.rightHand.rotation.z = THREE.MathUtils.damp(
      this.rightHand.rotation.z,
      -0.06 - castArc * 0.22 - listenTilt,
      9,
      dt
    );
    this.rightHand.rotation.x = THREE.MathUtils.damp(
      this.rightHand.rotation.x,
      castArc * 0.24,
      10,
      dt
    );

    // Subtle cast flash only when actively casting or celebrating
    this.castLight.intensity = (castArc * 0.65 + (this.celebrateTimer > 0 ? celArc * 0.45 : 0)) * glowScale;
  }
}
