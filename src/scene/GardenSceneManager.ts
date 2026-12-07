import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GardenObjectId, GameScreenState, LevelId, VisualIntensity } from '../types/game';
import { FirstPersonHands } from './firstPersonHands';
import { buildForestEnvironment, ForestEnvironment } from './forestEnvironment';
import {
  buildFireflyStation,
  buildFloatingLeaf,
  buildFountainStation,
  buildGlowingFlower,
  buildMagicalMushroom,
  InteractiveStation,
} from './gardenObjects';
import { InteractionEffects } from './interactionEffects';

export interface GardenSceneCallbacks {
  onSelectObject: (id: GardenObjectId) => void;
  onHoverObject: (id: GardenObjectId | null) => void;
  onDwellProgress: (progress: number, targetId: GardenObjectId | null) => void;
}

const STATION_ACCENT_HEX: Record<GardenObjectId, number> = {
  flower: 0xf4c764,
  firefly: 0xffe073,
  mushroom: 0x76e8ff,
  fountain: 0x76ecff,
  leaf: 0x8be89a,
};

const EYE_HEIGHT = 1.68;

const _center = new THREE.Vector2(0, 0);
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _fogTarget = new THREE.Color();
const _orbWorldPos = new THREE.Vector3();
const _stationAimTarget = new THREE.Vector3();

export class GardenSceneManager {
  private container: HTMLElement;
  private callbacks: GardenSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private environment!: ForestEnvironment;
  private hands!: FirstPersonHands;
  private effects!: InteractionEffects;

  private stations = new Map<GardenObjectId, InteractiveStation>();
  private hitMeshes: THREE.Mesh[] = [];
  private hoveredId: GardenObjectId | null = null;
  private focusedId: GardenObjectId | null = null;

  private screenState: GameScreenState = 'title';
  private activeLevel: LevelId = 1;
  private visualIntensity: VisualIntensity = 'balanced';
  private reducedMotion = false;
  private modalOpen = false;

  // Gaze dwell state
  private canDwellSelect = false;
  private gazeDwellEnabled = true;
  private gazeDwellMs = 950;
  private dwellTargetId: GardenObjectId | null = null;
  private dwellElapsedMs = 0;
  private dwellFiredForTarget = false;

  // Sequence cue tracking
  private cueTargetId: GardenObjectId | null = null;
  private lastCuePos = new THREE.Vector3(0, 1.35, 0.9);

  // First-person look & gentle clearing stride state
  private pointerNormX = 0;
  private pointerNormY = 0;
  private yaw = 0;
  private pitch = -0.14;
  private targetYaw = 0;
  private targetPitch = -0.14;
  private playerPos = new THREE.Vector3(0, EYE_HEIGHT, 1.85);
  private pressedKeys = new Set<string>();
  private celebrateTimer = 0;

  private clearingLight!: THREE.PointLight;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fogExp!: THREE.FogExp2;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: GardenSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1d26);
    this.fogExp = new THREE.FogExp2(0x0d1d26, 0.038);
    this.scene.fog = this.fogExp;

    // First-person camera with close near plane for foreground stylized hands
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.05, 130);
    this.camera.position.set(0, EYE_HEIGHT, 2.35);
    this.camera.lookAt(0, 1.5, -5.0);
    this.scene.add(this.camera);

    this.raycaster.layers.set(1);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.34;
    pmrem.dispose();

    this.setupLighting();
    this.environment = buildForestEnvironment(this.scene, this.renderer, this.isSoftwareGl);
    this.buildInteractiveStations();

    // First-person hands attached directly to the camera
    this.hands = new FirstPersonHands();
    this.hands.setViewportAspect(width / height);
    this.camera.add(this.hands.group);

    this.effects = new InteractionEffects(this.scene);

    if (!this.isSoftwareGl) {
      this.setupPostProcessing(width, height);
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.startLoop();
  }

  private setupPostProcessing(width: number, height: number): void {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.34, // Subtle ethereal bloom on fireflies, sigil orb, and portals
      0.48,
      0.78
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0x5282ad, 0x0b181b, 0.84);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xcbe5ff, 1.38);
    this.sunLight.position.set(4.5, 13.0, 5.0);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 32;
    const d = 9.0;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0x63d5eb, 0.56);
    rim.position.set(-7, 6, -9);
    this.scene.add(rim);

    // Warm golden clearing heart contrasting the cool midnight-blue forest
    this.clearingLight = new THREE.PointLight(0xffce70, 2.25, 17, 1.35);
    this.clearingLight.position.set(0, 2.9, -2.2);
    this.scene.add(this.clearingLight);
  }

  private buildInteractiveStations(): void {
    // Semi-circular enchanted clearing arc directly reachable by first-person center gaze
    const builders: Array<[GardenObjectId, (p: THREE.Vector3) => InteractiveStation, THREE.Vector3]> = [
      ['flower', buildGlowingFlower, new THREE.Vector3(-3.35, 0, -1.95)],
      ['firefly', buildFireflyStation, new THREE.Vector3(-1.8, 0, -3.15)],
      ['mushroom', buildMagicalMushroom, new THREE.Vector3(0.05, 0, -3.55)],
      ['fountain', buildFountainStation, new THREE.Vector3(1.95, 0, -3.05)],
      ['leaf', buildFloatingLeaf, new THREE.Vector3(3.35, 0, -1.85)],
    ];

    builders.forEach(([id, buildFn, pos]) => {
      const station = buildFn(pos);
      this.scene.add(station.group);
      this.stations.set(id, station);
      this.hitMeshes.push(station.hitMesh);
    });
  }

  public setScreenState(state: GameScreenState): void {
    const prev = this.screenState;
    this.screenState = state;

    if (state === 'playing' && prev !== 'playing') {
      this.playerPos.set(0, EYE_HEIGHT, 1.85);
      if (prev === 'title' || prev === 'map') {
        this.targetYaw = 0;
        this.targetPitch = -0.14;
      }
      this.hands.setListening(true);
    } else if (state !== 'playing') {
      this.hands.setListening(false);
      this.resetDwellState();
    }

    this.updateCursorStyle();
  }

  public setActiveLevel(levelId: LevelId): void {
    if (this.activeLevel !== levelId) {
      this.activeLevel = levelId;
      this.hands.triggerChapterTransition();
    }
  }

  public setVisualIntensity(intensity: VisualIntensity): void {
    this.visualIntensity = intensity;
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.resetDwellState();
    }
    this.updateCursorStyle();
  }

  public setDwellConfig(canDwell: boolean, enabled: boolean, dwellMs: number): void {
    const prevCan = this.canDwellSelect;
    this.canDwellSelect = canDwell;
    this.gazeDwellEnabled = enabled;
    this.gazeDwellMs = Math.max(400, dwellMs);
    if (!canDwell || (canDwell && !prevCan)) {
      this.resetDwellState();
    }
  }

  public triggerChapterTransition(): void {
    this.hands.triggerChapterTransition();
  }

  public setFocusedObject(id: GardenObjectId | null): void {
    this.focusedId = id;
    this.stations.forEach((station, key) => {
      station.focused = key === id;
    });

    // Gently orient first-person gaze toward keyboard-focused friend
    if (id && this.screenState === 'playing') {
      const target = this.stations.get(id);
      if (target) {
        const dx = target.basePosition.x - this.playerPos.x;
        const dz = target.basePosition.z - this.playerPos.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        this.targetYaw = THREE.MathUtils.clamp(desiredYaw, -0.88, 0.88);
        this.targetPitch = -0.14;
      }
    }
  }

  public setCueHighlight(id: GardenObjectId | null): void {
    if (id && id !== this.cueTargetId) {
      const target = this.stations.get(id);
      if (target) {
        _stationAimTarget.copy(target.basePosition).setY(1.05);
        this.effects.spawnCastTrail(this.lastCuePos, _stationAimTarget, STATION_ACCENT_HEX[id], 0.34);
        this.lastCuePos.copy(_stationAimTarget);
      }
    } else if (!id) {
      this.lastCuePos.set(this.playerPos.x, 1.35, this.playerPos.z - 0.85);
    }
    this.cueTargetId = id;
  }

  public setExplorerListening(listening: boolean): void {
    this.hands.setListening(listening);
  }

  public triggerObjectPulse(id: GardenObjectId): void {
    const station = this.stations.get(id);
    if (station) {
      station.activatePulse = 1.0;
      this.hands.triggerSelectCast();
      this.hands.group.getWorldPosition(_orbWorldPos);
      _stationAimTarget.copy(station.basePosition).setY(1.0);
      this.effects.spawnCastTrail(_orbWorldPos, _stationAimTarget, STATION_ACCENT_HEX[id], 0.34);
      this.effects.spawnRipple(station.basePosition, STATION_ACCENT_HEX[id]);
    }
  }

  public triggerSuccessBurst(id?: GardenObjectId): void {
    this.hands.triggerCelebrate();
    this.celebrateTimer = 1.35;
    if (id) {
      const station = this.stations.get(id);
      if (station) {
        this.effects.spawnBurst(station.basePosition, STATION_ACCENT_HEX[id], 18, 1.4);
        return;
      }
    }
    const centerSpot = new THREE.Vector3(0, 0.35, -3.4);
    this.effects.spawnBurst(centerSpot, 0x76ecff, 18, 1.25);
  }

  private resetDwellState(): void {
    this.dwellTargetId = null;
    this.dwellElapsedMs = 0;
    this.dwellFiredForTarget = false;
    this.callbacks.onDwellProgress(0, null);
  }

  private updateCursorStyle(): void {
    const dom = this.renderer.domElement;
    if (this.screenState === 'playing' && !this.modalOpen) {
      dom.style.cursor = 'none';
    } else {
      dom.style.cursor = 'default';
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd'].includes(k)) {
      this.pressedKeys.add(k);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.key.toLowerCase());
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private onContextRestored = (): void => {
    if (!this.disposed) {
      this.startLoop();
    }
  };

  private updatePointerFromEvent(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNormX = THREE.MathUtils.clamp(_pointer.x, -1, 1);
    this.pointerNormY = THREE.MathUtils.clamp(_pointer.y, -1, 1);
  }

  private onPointerMove = (e: PointerEvent): void => {
    this.updatePointerFromEvent(e);
    if (this.screenState === 'playing' && !this.modalOpen) {
      // Natural smooth first-person head steering across the enchanted clearing
      this.targetYaw = -this.pointerNormX * 0.88;
      this.targetPitch = this.pointerNormY * 0.24 - 0.14;
    }
  };

  private onPointerLeave = (): void => {
    if (this.hoveredId !== null) {
      this.hoveredId = null;
      this.callbacks.onHoverObject(null);
    }
    this.resetDwellState();
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing' || this.modalOpen) return;
    this.updatePointerFromEvent(e);

    // First prioritize center-reticle target; fall back to direct pointer hit for touch/click convenience
    this.raycaster.setFromCamera(_center, this.camera);
    let hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length === 0) {
      this.raycaster.setFromCamera(_pointer, this.camera);
      hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    }

    if (hits.length > 0) {
      const id = hits[0].object.userData.objectId as GardenObjectId;
      this.dwellFiredForTarget = true;
      this.triggerObjectPulse(id);
      this.callbacks.onSelectObject(id);
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.hands.setViewportAspect(width / height);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateScene(elapsed, dt);

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.updateScene(0, 0.016);
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateScene(elapsed: number, dt: number): void {
    const baseMotion = this.reducedMotion
      ? 0.1
      : this.visualIntensity === 'calm'
      ? 0.45
      : this.visualIntensity === 'lively'
      ? 1.15
      : 0.85;

    const motionScale = this.activeLevel === 3 ? baseMotion * 0.6 : baseMotion;
    const glowScale =
      this.visualIntensity === 'calm'
        ? 0.78
        : this.visualIntensity === 'lively'
        ? 1.24
        : 1.0;

    if (this.bloomPass) {
      this.bloomPass.strength = 0.32 * glowScale;
    }

    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    }

    // Per-level atmospheric midnight-blue / teal / violet mood
    if (this.activeLevel === 1) {
      _fogTarget.setHex(0x0d1d26);
      this.sunLight.color.setHex(0xd4e8ff);
      this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, 1.42, 3, dt);
      this.clearingLight.color.setHex(0xffcf72);
      this.clearingLight.intensity = THREE.MathUtils.damp(this.clearingLight.intensity, 2.3, 3, dt);
    } else if (this.activeLevel === 2) {
      _fogTarget.setHex(0x091622);
      this.sunLight.color.setHex(0x9ce8ff);
      this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, 1.25, 3, dt);
      this.clearingLight.color.setHex(0x7ae8ff);
      this.clearingLight.intensity = THREE.MathUtils.damp(this.clearingLight.intensity, 2.4, 3, dt);
    } else if (this.activeLevel === 3) {
      _fogTarget.setHex(0x0e2124);
      this.sunLight.color.setHex(0xb8efe4);
      this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, 1.32, 3, dt);
      this.clearingLight.color.setHex(0xdcc88a);
      this.clearingLight.intensity = THREE.MathUtils.damp(this.clearingLight.intensity, 1.85, 3, dt);
    } else {
      _fogTarget.setHex(0x111530);
      this.sunLight.color.setHex(0xc4baff);
      this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, 1.38, 3, dt);
      this.clearingLight.color.setHex(0x82eaff);
      this.clearingLight.intensity = THREE.MathUtils.damp(this.clearingLight.intensity, 2.45, 3, dt);
    }
    this.fogExp.color.lerp(_fogTarget, Math.min(1, dt * 3));
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_fogTarget, Math.min(1, dt * 3));
    }

    // First-person camera & optional gentle WASD clearing step
    const camDamp = this.isSoftwareGl ? 10 : 6.2;
    if (this.screenState === 'title') {
      const swayYaw = Math.sin(elapsed * 0.22) * 0.14 * motionScale;
      const swayPitch = -0.05 + Math.sin(elapsed * 0.18) * 0.025 * motionScale;
      this.yaw = THREE.MathUtils.damp(this.yaw, swayYaw, camDamp, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, swayPitch, camDamp, dt);
      _targetCamPos.set(Math.sin(elapsed * 0.16) * 0.22 * motionScale, EYE_HEIGHT, 2.35);
    } else if (this.screenState === 'map') {
      this.yaw = THREE.MathUtils.damp(this.yaw, 0, camDamp, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, -0.22, camDamp, dt);
      _targetCamPos.set(0, 2.75, 3.6);
    } else {
      if (this.screenState === 'playing' && !this.modalOpen) {
        const moveSpeed = 1.65;
        let stepX = 0;
        let stepZ = 0;
        if (this.pressedKeys.has('a')) stepX -= 1;
        if (this.pressedKeys.has('d')) stepX += 1;
        if (this.pressedKeys.has('w')) stepZ -= 1;
        if (this.pressedKeys.has('s')) stepZ += 1;
        if (stepX !== 0 || stepZ !== 0) {
          this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + stepX * moveSpeed * dt, -1.65, 1.65);
          this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + stepZ * moveSpeed * dt, 0.55, 2.55);
        }
      }
      this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, camDamp, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, camDamp, dt);
      const bob = (this.pressedKeys.size > 0 ? Math.sin(elapsed * 6.5) * 0.022 : Math.sin(elapsed * 1.1) * 0.008) * motionScale;
      _targetCamPos.set(this.playerPos.x, EYE_HEIGHT + bob, this.playerPos.z);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, camDamp, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, camDamp, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, camDamp, dt);

    _lookDir.set(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    );
    _targetLookAt.copy(this.camera.position).add(_lookDir);
    this.camera.lookAt(_targetLookAt);

    // Center-screen gaze raycast & adjustable dwell selection
    let dwellProgress = 0;
    let gazedId: GardenObjectId | null = null;
    if (this.screenState === 'playing' && !this.modalOpen) {
      this.raycaster.setFromCamera(_center, this.camera);
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      gazedId = hits.length > 0 ? (hits[0].object.userData.objectId as GardenObjectId) : null;

      if (gazedId !== this.hoveredId) {
        this.hoveredId = gazedId;
        this.callbacks.onHoverObject(gazedId);
      }

      if (this.canDwellSelect && this.gazeDwellEnabled && gazedId) {
        if (gazedId !== this.dwellTargetId) {
          this.dwellTargetId = gazedId;
          this.dwellElapsedMs = 0;
          this.dwellFiredForTarget = false;
        }
        if (!this.dwellFiredForTarget) {
          this.dwellElapsedMs += dt * 1000;
          dwellProgress = Math.min(1, this.dwellElapsedMs / this.gazeDwellMs);
          this.callbacks.onDwellProgress(dwellProgress, gazedId);
          if (dwellProgress >= 1) {
            this.dwellFiredForTarget = true;
            this.triggerObjectPulse(gazedId);
            this.callbacks.onSelectObject(gazedId);
          }
        } else {
          this.callbacks.onDwellProgress(0, null);
        }
      } else {
        if (this.dwellTargetId !== null || this.dwellElapsedMs > 0) {
          this.resetDwellState();
        }
      }
    }

    const anyFocused = Boolean(gazedId || this.focusedId);
    this.hands.setFocus(anyFocused, dwellProgress);
    this.hands.update(elapsed, dt, motionScale, glowScale, this.screenState === 'title');

    this.environment.update(
      elapsed,
      dt,
      this.activeLevel,
      motionScale,
      glowScale,
      this.celebrateTimer > 0
    );
    this.effects.update(dt, motionScale);

    this.stations.forEach((station, id) => {
      const isHovered = this.hoveredId === id || this.focusedId === id;
      const isCued = this.cueTargetId === id;

      station.hoverAmount = THREE.MathUtils.damp(station.hoverAmount, isHovered ? 1 : 0, 10, dt);
      station.highlightAmount = THREE.MathUtils.damp(station.highlightAmount, isCued ? 1 : 0, 10, dt);
      station.activatePulse = Math.max(0, station.activatePulse - dt * 1.9);

      // Reference 3 translucent swirling magical ground disc
      const ringMat = station.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = Math.max(
        0.22 * glowScale,
        station.hoverAmount * 0.72,
        station.highlightAmount * 0.95,
        station.activatePulse * 0.85
      );
      station.ringMesh.rotation.z +=
        dt * (0.28 + station.hoverAmount * 0.75 + station.highlightAmount * 1.1) * Math.max(0.25, motionScale);
      station.ringMesh.scale.setScalar(
        1 + station.hoverAmount * 0.08 + station.highlightAmount * 0.16 + station.activatePulse * 0.2
      );

      station.update(elapsed, dt, motionScale, glowScale);
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    if (this.composer) {
      this.composer.dispose();
    }
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
