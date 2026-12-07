import * as THREE from 'three';

const MAX_BURST_PARTICLES = 128;
const MAX_RIPPLES = 5;
const MAX_TRAILS = 4;

interface BurstParticle {
  active: boolean;
  age: number;
  life: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  colorHex: number;
}

interface GroundRipple {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
}

interface EnergyTrail {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  colorHex: number;
  sparkAccumulator: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _trailPos = new THREE.Vector3();

/**
 * Pooled Three.js particle bursts, expanding rune ripples, and cast/sequence energy trails
 * with zero per-frame allocation.
 */
export class InteractionEffects {
  private mesh: THREE.InstancedMesh;
  private particles: BurstParticle[] = [];
  private cursor = 0;
  private ripples: GroundRipple[] = [];
  private trails: EnergyTrail[] = [];

  constructor(scene: THREE.Scene) {
    const geo = new THREE.SphereGeometry(0.058, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_BURST_PARTICLES);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_BURST_PARTICLES; i++) {
      this.particles.push({
        active: false,
        age: 0,
        life: 1,
        px: 0,
        py: -100,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        colorHex: 0x76ecff,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0x76ecff);
      this.mesh.setColorAt(i, _color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);

    // Pooled expanding ground rings
    const ringGeo = new THREE.RingGeometry(0.68, 0.88, 36);
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x72e8f5,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(ringGeo, ringMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = 0.06;
      rMesh.visible = false;
      scene.add(rMesh);
      this.ripples.push({ mesh: rMesh, active: false, age: 0, life: 0.9 });
    }

    // Pooled flying cast / sequence arc energy orbs
    const orbGeo = new THREE.SphereGeometry(0.045, 10, 8);
    const haloGeo = new THREE.SphereGeometry(0.105, 10, 8);
    for (let i = 0; i < MAX_TRAILS; i++) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x72e8f5,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(orbGeo, coreMat), new THREE.Mesh(haloGeo, haloMat));
      group.visible = false;
      scene.add(group);
      this.trails.push({
        group,
        coreMat,
        haloMat,
        active: false,
        age: 0,
        life: 0.38,
        from: new THREE.Vector3(),
        to: new THREE.Vector3(),
        colorHex: 0x72e8f5,
        sparkAccumulator: 0,
      });
    }
  }

  private emitSpark(x: number, y: number, z: number, colorHex: number): void {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_BURST_PARTICLES;
    p.active = true;
    p.age = 0;
    p.life = 0.42 + Math.random() * 0.25;
    p.px = x + (Math.random() - 0.5) * 0.14;
    p.py = y + (Math.random() - 0.5) * 0.14;
    p.pz = z + (Math.random() - 0.5) * 0.14;
    p.vx = (Math.random() - 0.5) * 0.35;
    p.vy = 0.22 + Math.random() * 0.32;
    p.vz = (Math.random() - 0.5) * 0.35;
    p.size = 0.6 + Math.random() * 0.55;
    p.colorHex = colorHex;
  }

  public spawnCastTrail(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex = 0x72e8f5,
    duration = 0.36
  ): void {
    const slot = this.trails.find((t) => !t.active) ?? this.trails[0];
    slot.active = true;
    slot.age = 0;
    slot.life = duration;
    slot.from.copy(from);
    slot.to.copy(to);
    slot.colorHex = colorHex;
    slot.sparkAccumulator = 0;
    slot.haloMat.color.setHex(colorHex);
    slot.group.position.copy(from);
    slot.group.visible = true;
  }

  public spawnBurst(origin: THREE.Vector3, colorHex = 0xf4cf6a, count = 16, spread = 1.35): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_BURST_PARTICLES;

      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const radial = (0.35 + Math.random() * 0.78) * spread;
      p.active = true;
      p.age = 0;
      p.life = 0.75 + Math.random() * 0.45;
      p.px = origin.x + Math.cos(angle) * 0.25;
      p.py = origin.y + 0.8 + Math.random() * 0.35;
      p.pz = origin.z + Math.sin(angle) * 0.25;
      p.vx = Math.cos(angle) * radial;
      p.vy = 0.95 + Math.random() * 1.1;
      p.vz = Math.sin(angle) * radial;
      p.size = 0.75 + Math.random() * 0.65;
      p.colorHex = i % 3 === 0 ? 0x76ecff : i % 3 === 1 ? 0xffe99d : colorHex;
    }

    this.spawnRipple(origin, colorHex);
  }

  public spawnRipple(origin: THREE.Vector3, colorHex = 0x72e8f5): void {
    const slot = this.ripples.find((r) => !r.active) ?? this.ripples[0];
    slot.active = true;
    slot.age = 0;
    slot.life = 0.88;
    slot.mesh.visible = true;
    slot.mesh.position.set(origin.x, 0.06, origin.z);
    slot.mesh.scale.setScalar(0.62);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.75;
  }

  public update(dt: number, motionScale: number): void {
    // Update flying energy trails
    for (const t of this.trails) {
      if (!t.active) continue;
      t.age += dt;
      if (t.age >= t.life) {
        t.active = false;
        t.group.visible = false;
        continue;
      }
      const p = t.age / t.life;
      const eased = 1 - Math.pow(1 - p, 2);
      _trailPos.lerpVectors(t.from, t.to, eased);
      _trailPos.y += Math.sin(p * Math.PI) * 0.42;
      t.group.position.copy(_trailPos);
      const fade = Math.sin(p * Math.PI);
      t.group.scale.setScalar(0.65 + fade * 0.65);
      t.coreMat.opacity = Math.min(1, fade * 1.35);
      t.haloMat.opacity = fade * 0.55;

      t.sparkAccumulator += dt;
      if (t.sparkAccumulator >= 0.028) {
        t.sparkAccumulator = 0;
        this.emitSpark(_trailPos.x, _trailPos.y, _trailPos.z, t.colorHex);
      }
    }

    // Update burst particles
    let dirtyMatrix = false;
    let dirtyColor = false;

    for (let i = 0; i < MAX_BURST_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        dirtyMatrix = true;
        continue;
      }

      const t = p.age / p.life;
      p.px += p.vx * dt * Math.max(0.4, motionScale);
      p.py += p.vy * dt * Math.max(0.4, motionScale);
      p.pz += p.vz * dt * Math.max(0.4, motionScale);
      p.vy -= 1.05 * dt;

      const scale = p.size * Math.sin((1 - t) * Math.PI * 0.5);
      _dummy.position.set(p.px, p.py, p.pz);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);

      _color.setHex(p.colorHex);
      this.mesh.setColorAt(i, _color);
      dirtyMatrix = true;
      dirtyColor = true;
    }

    if (dirtyMatrix) this.mesh.instanceMatrix.needsUpdate = true;
    if (dirtyColor && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    for (const r of this.ripples) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      r.mesh.scale.setScalar(0.62 + t * 1.55);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.72;
    }
  }
}
