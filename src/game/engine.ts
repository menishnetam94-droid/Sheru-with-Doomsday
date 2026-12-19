import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActiveDialogue,
  ASSETS,
  DOOMSDAY_LINES,
  FloatingCallout,
  GameMode,
  GamePhase,
  HudSnapshot,
  OutfitId,
  RadarPoint,
  SHERU_COMBAT_LINES,
  SHERU_DOLLAR_LINES,
  STORY_SLIDES,
  VEHICLE_SPECS,
  VehicleType,
} from './types';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  applySheruOutfit,
  CharacterRig,
  createDollarPickup,
  createDoomsdayBoss,
  createGuardEnemy,
  createHealthPickup,
  createLionCub,
  createLionessWife,
  createSheruBhai,
  createVehicle,
  VehicleRig,
} from './models';
import { BoxCollider, buildLuxuryWorld, WORLD_HALF, WorldBuildResult } from './world';
import { soundEngine } from './audio';

interface VehicleEntity {
  id: number;
  rig: VehicleRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
}

interface EnemyEntity {
  id: number;
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  isHeavy: boolean;
  alive: boolean;
  hitFlash: number;
  attackCooldown: number;
  walkPhase: number;
  knockVx: number;
  knockVz: number;
}

interface PickupEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  kind: 'dollar' | 'health';
  active: boolean;
  bobOffset: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  fromPlayer: boolean;
  damage: number;
}

interface ShockwaveEntity {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  fromPlayer: boolean;
  hitDone: boolean;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Module-scope reusable math vectors (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SheruGameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private onProgressSave: (data: {
    dollarsDelta?: number;
    score?: number;
    elapsedSec?: number;
    freeRoamUnlocked?: boolean;
  }) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private keyLight!: THREE.DirectionalLight;
  private textures!: ProceduralTextures;
  private world!: WorldBuildResult;
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private snapshotAccum = 0;

  // Game state
  private phase: GamePhase = 'title';
  private mode: GameMode = 'story';
  private cutsceneIndex = 0;
  private elapsedSec = 0;
  private sceneTime = 0;
  private chapter: 1 | 2 | 3 | 4 = 1;
  private hitStopTimer = 0;
  private camShake = 0;
  private closeCamera = false;
  private webglError: string | null = null;

  // Player state
  private sheru!: CharacterRig;
  private wife!: CharacterRig;
  private cub!: CharacterRig;
  private boss!: CharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private playerZ = -63;
  private playerYaw = 0;
  private walkPhase = 0;
  private hp = 100;
  private maxHp = 100;
  private energy = 60;
  private maxEnergy = 100;
  private dollars = 0;
  private sessionDollars = 0;
  private score = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private attackTimer = 0;
  private attackCooldown = 0;
  private invulnTimer = 0;
  private outfitId: OutfitId = 'white_gold';
  private hasCrown = false;
  private hasGlasses = true;

  // Vehicles
  private vehicles: VehicleEntity[] = [];
  private activeVehicle: VehicleEntity | null = null;
  private nearbyVehicle: VehicleEntity | null = null;

  // Enemies & Boss
  private enemies: EnemyEntity[] = [];
  private enemiesTotalInChapter = 4;
  private nextEnemyId = 1;
  private bossX = 108;
  private bossZ = 0;
  private bossYaw = -Math.PI / 2;
  private bossHp = 320;
  private bossMaxHp = 320;
  private bossPhase: 1 | 2 = 1;
  private bossAttackTimer = 2.0;
  private bossTelegraph = 0;
  private bossNextMove: 'shockwave' | 'orbs' | 'dash' = 'shockwave';
  private bossDashVx = 0;
  private bossDashVz = 0;
  private bossDashTimer = 0;
  private bossAlertHi = '';
  private bossWalkPhase = 0;
  private bossHitFlash = 0;
  private bossDefeated = false;

  // Pickups, Projectiles, Shockwaves, Particles, Objective Beacon
  private pickups: PickupEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private shockwaves: ShockwaveEntity[] = [];
  private particles: ParticleEntity[] = [];
  private beacon!: THREE.Group;

  // Shared particle/fx geometries
  private sparkGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  private projGeo = new THREE.SphereGeometry(0.42, 10, 10);
  private dollarProjGeo = new THREE.BoxGeometry(0.95, 0.52, 0.14);

  // Dialogue & Callouts
  private dialogue: ActiveDialogue | null = null;
  private dialogueTimer = 0;
  private callouts: FloatingCallout[] = [];
  private calloutIdSeq = 1;

  // Input state
  private keys = new Set<string>();
  private touchJoy = { x: 0, y: 0 };
  private touchBoost = false;
  private camOrbitYawOffset = 0;
  private camOrbitPitch = 0.3;
  private draggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDragDist = 0;

  constructor(
    container: HTMLElement,
    initialSave: {
      totalDollars: number;
      outfitId: OutfitId;
      hasCrown: boolean;
      hasGlasses: boolean;
    },
    onSnapshot: (snap: HudSnapshot) => void,
    onProgressSave: (data: {
      dollarsDelta?: number;
      score?: number;
      elapsedSec?: number;
      freeRoamUnlocked?: boolean;
    }) => void
  ) {
    this.container = container;
    this.dollars = initialSave.totalDollars;
    this.outfitId = initialSave.outfitId;
    this.hasCrown = initialSave.hasCrown;
    this.hasGlasses = initialSave.hasGlasses;
    this.onSnapshot = onSnapshot;
    this.onProgressSave = onProgressSave;

    this.initScene();
    this.bindEvents();
    this.emitSnapshot();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareGl();
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.webglError = '3D ग्राफिक्स संदर्भ अस्थायी रूप से रुक गया है। कृपया पुनः प्रयास करें।';
      this.emitSnapshot();
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.webglError = null;
      this.emitSnapshot();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7ec8f2);
    this.scene.fog = new THREE.FogExp2(0xc2e6fa, 0.0044);

    // Mandatory studio RoomEnvironment reflection on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.2, 650);
    this.camera.position.set(16, 10, -48);

    // Balanced warm/cool 3-point sunlit outdoor rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x7c9a5e, 1.05);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff4d6, 2.25);
    this.keyLight.position.set(42, 72, 26);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 10;
      this.keyLight.shadow.camera.far = 220;
      const d = 58;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rim.position.set(-55, 36, -60);
    this.scene.add(rim);

    // Procedural textures & luxury city world
    this.textures = createProceduralTextures(this.renderer);
    this.world = buildLuxuryWorld(this.scene, this.textures);

    // Actors
    this.sheru = createSheruBhai(this.textures, this.outfitId);
    applySheruOutfit(this.sheru, this.outfitId, this.hasCrown, this.hasGlasses);
    this.sheru.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.sheru.root);

    this.wife = createLionessWife(this.textures);
    this.wife.root.position.set(2.4, 0, -64.5);
    this.wife.root.rotation.y = -0.35;
    this.scene.add(this.wife.root);

    this.cub = createLionCub(this.textures);
    this.cub.root.position.set(1.3, 0, -62.7);
    this.cub.root.rotation.y = -0.15;
    this.scene.add(this.cub.root);

    this.boss = createDoomsdayBoss(this.textures);
    this.boss.root.position.set(this.bossX, 0, this.bossZ);
    this.boss.root.rotation.y = this.bossYaw;
    this.scene.add(this.boss.root);

    // Spawn vehicles
    this.spawnVehicles();
    // Spawn pickups
    this.spawnPickups();

    // Objective beacon pillar
    this.beacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 42, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf5b82e,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 21;
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.2, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.25;
    this.beacon.add(beam, baseRing);
    this.beacon.visible = false;
    this.scene.add(this.beacon);

    // Pre-warm shaders once on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private spawnVehicles(): void {
    this.vehicles.forEach((v) => this.scene.remove(v.rig.root));
    this.vehicles = [];
    this.activeVehicle = null;
    this.world.vehicleSpawns.forEach((sp, idx) => {
      const rig = createVehicle(sp.type, this.textures);
      rig.root.position.set(sp.x, 0, sp.z);
      rig.root.rotation.y = sp.yaw;
      this.scene.add(rig.root);
      this.vehicles.push({
        id: idx + 1,
        rig,
        x: sp.x,
        z: sp.z,
        yaw: sp.yaw,
        speed: 0,
        steerAngle: 0,
        wheelSpin: 0,
      });
    });
  }

  private spawnPickups(): void {
    this.pickups.forEach((p) => this.scene.remove(p.mesh));
    this.pickups = [];
    this.world.dollarSpawns.forEach(([x, z], i) => {
      const mesh = createDollarPickup(this.textures);
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, x, z, kind: 'dollar', active: true, bobOffset: i * 0.6 });
    });
    this.world.healthSpawns.forEach(([x, z], i) => {
      const mesh = createHealthPickup();
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, x, z, kind: 'health', active: true, bobOffset: i * 0.9 });
    });
  }

  private clearEnemies(): void {
    this.enemies.forEach((e) => this.scene.remove(e.rig.root));
    this.enemies = [];
  }

  private clearEffects(): void {
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
    this.shockwaves = [];
    this.particles.forEach((pt) => this.scene.remove(pt.mesh));
    this.particles = [];
  }

  private spawnChapterEnemies(chapter: 1 | 2): void {
    this.clearEnemies();
    if (chapter === 1) {
      const coords: Array<[number, number, boolean]> = [
        [-10, 8, false],
        [-22, 6, false],
        [-16, -6, false],
        [-30, 0, true],
      ];
      this.enemiesTotalInChapter = coords.length;
      coords.forEach(([x, z, heavy]) => {
        const rig = createGuardEnemy(this.textures, heavy);
        rig.root.position.set(x, 0, z);
        this.scene.add(rig.root);
        this.enemies.push({
          id: this.nextEnemyId++,
          rig,
          x,
          z,
          yaw: 0,
          hp: heavy ? 75 : 48,
          maxHp: heavy ? 75 : 48,
          isHeavy: heavy,
          alive: true,
          hitFlash: 0,
          attackCooldown: 1.0 + Math.random() * 0.8,
          walkPhase: Math.random() * 6,
          knockVx: 0,
          knockVz: 0,
        });
      });
    } else {
      const coords: Array<[number, number, boolean]> = [
        [24, -8, false],
        [34, 8, false],
        [44, -6, true],
        [52, 10, true],
        [60, -2, false],
        [68, 4, true],
      ];
      this.enemiesTotalInChapter = coords.length;
      coords.forEach(([x, z, heavy]) => {
        const rig = createGuardEnemy(this.textures, heavy);
        rig.root.position.set(x, 0, z);
        this.scene.add(rig.root);
        this.enemies.push({
          id: this.nextEnemyId++,
          rig,
          x,
          z,
          yaw: -Math.PI / 2,
          hp: heavy ? 90 : 58,
          maxHp: heavy ? 90 : 58,
          isHeavy: heavy,
          alive: true,
          hitFlash: 0,
          attackCooldown: 0.9 + Math.random() * 0.8,
          walkPhase: Math.random() * 6,
          knockVx: 0,
          knockVz: 0,
        });
      });
    }
  }

  // --- PUBLIC CONTROLS (called from React UI / TouchControls) ---

  public startCutscene(): void {
    soundEngine.unlock();
    this.cutsceneIndex = 0;
    this.phase = 'cutscene';
    this.updateCutsceneSlideAudio();
    this.emitSnapshot();
  }

  public nextCutsceneSlide(): void {
    soundEngine.unlock();
    if (this.cutsceneIndex < STORY_SLIDES.length - 1) {
      this.cutsceneIndex += 1;
      this.updateCutsceneSlideAudio();
      this.emitSnapshot();
    } else {
      this.startGame('story');
    }
  }

  public getCutsceneIndex(): number {
    return this.cutsceneIndex;
  }

  private updateCutsceneSlideAudio(): void {
    const slide = STORY_SLIDES[this.cutsceneIndex];
    if (slide) {
      soundEngine.speakHindi(slide.dialogueHi, slide.speakerHi === 'डूम्सडे', true);
    }
  }

  public startGame(mode: GameMode): void {
    soundEngine.unlock();
    this.mode = mode;
    this.phase = 'playing';
    this.elapsedSec = 0;
    this.sessionDollars = 0;
    this.score = 0;
    this.hp = this.maxHp;
    this.energy = 65;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.invulnTimer = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerZ = -63;
    this.playerYaw = 0;
    this.camOrbitYawOffset = 0;
    this.activeVehicle = null;
    this.sheru.root.visible = true;
    this.sheru.root.position.set(this.playerX, 0, this.playerZ);

    this.clearEffects();
    this.spawnVehicles();
    this.spawnPickups();

    // Boss reset
    this.bossX = 108;
    this.bossZ = 0;
    this.bossHp = this.bossMaxHp;
    this.bossPhase = 1;
    this.bossDefeated = false;
    this.bossAttackTimer = 1.8;
    this.bossTelegraph = 0;
    this.bossAlertHi = '';
    this.boss.root.position.set(this.bossX, 0, this.bossZ);
    this.boss.root.rotation.y = -Math.PI / 2;
    this.boss.root.visible = mode === 'story';

    if (mode === 'story') {
      this.chapter = 1;
      this.wife.root.visible = false; // Taken / blocked near Doomsday's zone until rescue!
      this.cub.root.visible = true;
      this.cub.root.position.set(3, 0, -68);
      this.spawnChapterEnemies(1);
      this.showDialogue(
        'शेरू भाई',
        'एक डॉलर! नीली रॉयल बाइक या सुपरकार उठाओ और बाज़ार में डूम्सडे के चमचों को सबक सिखाओ!',
        'hero',
        ASSETS.sheruMansion,
        4.6
      );
    } else {
      this.chapter = 4;
      this.clearEnemies();
      this.wife.root.visible = true;
      this.wife.root.position.set(2.8, 0, -66);
      this.cub.root.visible = true;
      this.cub.root.position.set(1.6, 0, -64.2);
      this.showDialogue(
        'शेरू भाई',
        'अरे वाह एक डॉलर! आज पूरा शहर अपना है — जो गाड़ी मन करे चलाओ!',
        'dollar',
        ASSETS.familyPoster,
        3.8
      );
    }

    this.emitSnapshot();
  }

  public setPaused(paused: boolean): void {
    if (this.phase === 'playing' && paused) {
      this.phase = 'paused';
      soundEngine.stopEngine();
      this.emitSnapshot();
    } else if (this.phase === 'paused' && !paused) {
      this.phase = 'playing';
      this.lastTimeMs = performance.now();
      this.emitSnapshot();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.activeVehicle = null;
    this.sheru.root.visible = true;
    this.playerX = 0;
    this.playerZ = -63;
    this.playerY = 0;
    this.sheru.root.position.set(0, 0, -63);
    this.wife.root.visible = true;
    this.wife.root.position.set(2.4, 0, -64.5);
    this.cub.root.visible = true;
    this.cub.root.position.set(1.3, 0, -62.7);
    this.clearEnemies();
    this.clearEffects();
    this.beacon.visible = false;
    soundEngine.stopEngine();
    this.emitSnapshot();
  }

  public setOutfit(outfitId: OutfitId, hasCrown: boolean, hasGlasses: boolean): void {
    this.outfitId = outfitId;
    this.hasCrown = hasCrown;
    this.hasGlasses = hasGlasses;
    applySheruOutfit(this.sheru, outfitId, hasCrown, hasGlasses);
    this.emitSnapshot();
  }

  public setDollarsTotal(total: number): void {
    this.dollars = total;
    this.emitSnapshot();
  }

  public toggleCameraView(): void {
    this.closeCamera = !this.closeCamera;
  }

  public setTouchJoystick(x: number, y: number): void {
    this.touchJoy.x = THREE.MathUtils.clamp(x, -1, 1);
    this.touchJoy.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchBoost(active: boolean): void {
    this.touchBoost = active;
  }

  public triggerJump(): void {
    soundEngine.unlock();
    if (this.phase !== 'playing') return;
    if (this.activeVehicle) return;
    if (this.playerY <= 0.05) {
      this.playerVy = 11.4;
      soundEngine.playJump();
    }
  }

  public triggerAttack(): void {
    soundEngine.unlock();
    if (this.phase !== 'playing' || this.activeVehicle) return;
    if (this.attackCooldown > 0) return;

    this.comboCount = this.comboTimer > 0 ? (this.comboCount % 3) + 1 : 1;
    this.comboTimer = 1.05;
    this.attackTimer = 0.28;
    this.attackCooldown = 0.26;
    soundEngine.playPunch(this.comboCount);

    const isHeavyKick = this.comboCount === 3;
    const damage = isHeavyKick ? 34 : 20;
    const range = isHeavyKick ? 4.4 : 3.6;
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);

    // Slight forward lunge
    this.playerX += fwdX * 0.55;
    this.playerZ += fwdZ * 0.55;

    let hitSomething = false;
    // Hit guards
    this.enemies.forEach((e) => {
      if (!e.alive) return;
      const dx = e.x - this.playerX;
      const dz = e.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist <= range) {
        const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
        if (dot > -0.25) {
          this.damageEnemy(e, damage, fwdX * 10, fwdZ * 10);
          hitSomething = true;
        }
      }
    });

    // Hit Doomsday boss in Chapter 3
    if (this.chapter === 3 && !this.bossDefeated) {
      const dx = this.bossX - this.playerX;
      const dz = this.bossZ - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist <= range + 1.1) {
        this.damageBoss(damage);
        hitSomething = true;
      }
    }

    if (hitSomething) {
      this.energy = Math.min(this.maxEnergy, this.energy + 10);
      this.camShake = Math.max(this.camShake, isHeavyKick ? 0.55 : 0.26);
      this.hitStopTimer = isHeavyKick ? 0.055 : 0.025;
      if (Math.random() < 0.28) {
        const line = SHERU_COMBAT_LINES[Math.floor(Math.random() * SHERU_COMBAT_LINES.length)];
        this.showDialogue('शेरू भाई', line, 'hero', ASSETS.sheruMansion, 2.3);
      }
    }
  }

  public triggerGoldenRoar(): void {
    soundEngine.unlock();
    if (this.phase !== 'playing') return;
    if (this.energy < 35) {
      this.pushCallout('ऊर्जा कम है!', '#facc15', 50, 42);
      return;
    }
    if (this.activeVehicle) {
      // Allow exiting blast or horn boost
      this.triggerHorn();
      return;
    }
    this.energy -= 35;
    soundEngine.playGoldenRoar();
    this.camShake = 0.72;
    this.showDialogue('शेरू भाई', 'एक डॉलर!! शेरू भाई की गोल्डन दहाड़!', 'dollar', ASSETS.familyPoster, 2.6);
    this.spawnShockwave(this.playerX, this.playerZ, 13.5, 22, true);
    this.spawnBurst(this.playerX, 1.8, this.playerZ, 0xfacc15, 18);

    // Fire 5 spinning Golden Dollar projectiles in a fan
    for (let i = -2; i <= 2; i++) {
      const a = this.playerYaw + i * 0.22;
      const mat = new THREE.MeshBasicMaterial({ map: this.textures.dollarBill, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.dollarProjGeo, mat);
      mesh.position.set(this.playerX, 1.6, this.playerZ);
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        x: this.playerX,
        y: 1.6,
        z: this.playerZ,
        vx: Math.sin(a) * 26,
        vz: Math.cos(a) * 26,
        life: 1.4,
        fromPlayer: true,
        damage: 28,
      });
    }
  }

  public triggerHorn(): void {
    soundEngine.unlock();
    if (this.activeVehicle) {
      soundEngine.playHorn();
      this.pushCallout('पों-पों! एक डॉलर!', '#facc15', 50, 38);
      // Horn startles nearby guards!
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
        if (d < 9) {
          this.damageEnemy(e, 14, (e.x - this.playerX) * 2.2, (e.z - this.playerZ) * 2.2);
        }
      });
    }
  }

  public triggerEnterExitVehicle(): void {
    soundEngine.unlock();
    if (this.phase !== 'playing') return;

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      this.activeVehicle = null;
      this.playerX = v.x - Math.cos(v.yaw) * (VEHICLE_SPECS[v.rig.type].radius + 1.2);
      this.playerZ = v.z + Math.sin(v.yaw) * (VEHICLE_SPECS[v.rig.type].radius + 1.2);
      this.playerY = 0;
      this.sheru.root.visible = true;
      this.sheru.root.position.set(this.playerX, 0, this.playerZ);
      soundEngine.stopEngine();
      this.emitSnapshot();
      return;
    }

    if (this.nearbyVehicle) {
      this.activeVehicle = this.nearbyVehicle;
      this.sheru.root.visible = false;
      soundEngine.playHorn();
      const spec = VEHICLE_SPECS[this.activeVehicle.rig.type];
      this.showDialogue(
        'शेरू भाई',
        `${spec.nameHi} तैयार! एक डॉलर की रफ़्तार से डूम्सडे की तरफ़!`,
        'hero',
        this.activeVehicle.rig.type === 'royal_bike' ? ASSETS.familyRide3d : ASSETS.sheruMansion,
        2.5
      );
      this.emitSnapshot();
    }
  }

  public respawnAtMansion(): void {
    this.startGame(this.mode);
  }

  // --- INTERNAL COMBAT & FX ---

  private damageEnemy(e: EnemyEntity, dmg: number, kx: number, kz: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.16;
    e.knockVx = kx;
    e.knockVz = kz;
    this.spawnBurst(e.x, 1.5, e.z, 0xfacc15, 7);
    this.pushCallout(`-${dmg}`, '#fef08a', 45 + Math.random() * 14, 34 + Math.random() * 10);

    if (e.hp <= 0 && e.alive) {
      e.alive = false;
      this.score += e.isHeavy ? 180 : 100;
      this.scene.remove(e.rig.root);
      this.spawnBurst(e.x, 1.4, e.z, 0x22c55e, 14);
      // Drop a dollar!
      const mesh = createDollarPickup(this.textures);
      mesh.position.set(e.x, 0, e.z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, x: e.x, z: e.z, kind: 'dollar', active: true, bobOffset: 0 });
      this.checkChapterProgress();
    }
  }

  private damageBoss(dmg: number): void {
    if (this.bossDefeated) return;
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.16;
    this.score += dmg * 2;
    this.spawnBurst(this.bossX, 2.2, this.bossZ, 0x4ade80, 10);
    this.pushCallout(`-${dmg}`, '#4ade80', 48 + Math.random() * 10, 30);

    if (this.bossPhase === 1 && this.bossHp > 0 && this.bossHp <= this.bossMaxHp * 0.5) {
      this.bossPhase = 2;
      this.bossAlertHi = 'सावधान! डूम्सडे क्रोधित हो गया!';
      soundEngine.playBossBoom();
      this.spawnShockwave(this.bossX, this.bossZ, 18, 16, false);
      this.showDialogue(
        'डूम्सडे',
        'बहुत हुआ शेरू! अब देख मेरी असली ताकत!',
        'villain',
        ASSETS.doomsdayPortrait,
        3.4
      );
    }

    if (this.bossHp <= 0) {
      this.bossDefeated = true;
      this.boss.root.visible = false;
      this.score += 1500;
      this.dollars += 10;
      this.sessionDollars += 10;
      this.spawnBurst(this.bossX, 2.6, this.bossZ, 0xfacc15, 36);
      this.spawnBurst(this.bossX, 2.0, this.bossZ, 0x4ade80, 26);
      soundEngine.playVictory();
      soundEngine.stopEngine();

      // Reunite family!
      this.wife.root.visible = true;
      this.wife.root.position.set(this.playerX + 2.2, 0, this.playerZ + 1.0);
      this.wife.root.rotation.y = Math.atan2(this.playerX - this.wife.root.position.x, this.playerZ - this.wife.root.position.z);
      this.cub.root.visible = true;
      this.cub.root.position.set(this.playerX - 1.8, 0, this.playerZ + 1.2);
      this.cub.root.rotation.y = Math.atan2(this.playerX - this.cub.root.position.x, this.playerZ - this.cub.root.position.z);

      this.chapter = 4;
      this.phase = 'victory';
      this.onProgressSave({
        dollarsDelta: this.sessionDollars,
        score: this.score,
        elapsedSec: this.elapsedSec,
        freeRoamUnlocked: true,
      });
      this.showDialogue(
        'शेरू भाई',
        'जीत गए! एक डॉलर की कसम, अपने परिवार के लिए डूम्सडे को धूल चटा दी!',
        'family',
        ASSETS.familyPoster,
        5.0
      );
      this.emitSnapshot();
    }
  }

  private damagePlayer(dmg: number): void {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.65;
    this.camShake = Math.max(this.camShake, 0.45);
    soundEngine.playHitPlayer();
    this.pushCallout(`-${dmg}`, '#f87171', 50, 48);

    if (this.hp <= 0) {
      this.phase = 'defeat';
      soundEngine.stopEngine();
      this.onProgressSave({ dollarsDelta: this.sessionDollars, score: this.score });
      this.emitSnapshot();
    }
  }

  private checkChapterProgress(): void {
    const alive = this.enemies.filter((e) => e.alive).length;
    if (this.chapter === 1 && alive === 0) {
      this.chapter = 2;
      this.score += 300;
      this.spawnChapterEnemies(2);
      this.showDialogue(
        'डूम्सडे',
        'चालाक शेरू! मेरे सेंट्रल प्लाज़ा के भारी गार्ड्स को पार करके दिखा!',
        'villain',
        ASSETS.doomsdayPortrait,
        4.2
      );
      this.pushCallout('अध्याय 2 शुरू!', '#facc15', 50, 26);
    } else if (this.chapter === 2 && alive === 0) {
      this.chapter = 3;
      this.score += 500;
      this.showDialogue(
        'शेरू भाई',
        'रास्ता साफ़! अब पूर्व दिशा में डूम्सडे के किले पर सीधा हमला — एक डॉलर!',
        'hero',
        ASSETS.sheruMansion,
        4.5
      );
      this.pushCallout('अंतिम पड़ाव: डूम्सडे एरिना!', '#4ade80', 50, 26);
    }
  }

  private spawnShockwave(x: number, z: number, maxRadius: number, speed: number, fromPlayer: boolean): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1.15, 28),
      new THREE.MeshBasicMaterial({
        color: fromPlayer ? 0xfacc15 : 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.35, z);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      x,
      z,
      radius: 1,
      maxRadius,
      speed,
      fromPlayer,
      hitDone: false,
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 8.5;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 3.5 + Math.random() * 7.5,
        vz: Math.sin(a) * spd,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
  }

  private showDialogue(
    speaker: string,
    text: string,
    tone: ActiveDialogue['tone'],
    portrait: string,
    durationSec: number
  ): void {
    this.dialogue = { speaker, text, tone, portrait };
    this.dialogueTimer = durationSec;
    soundEngine.speakHindi(text, tone === 'villain', false);
  }

  private pushCallout(text: string, color: string, xPercent: number, yPercent: number): void {
    const id = this.calloutIdSeq++;
    this.callouts.push({ id, text, color, xPercent, yPercent });
    if (this.callouts.length > 6) this.callouts.shift();
    window.setTimeout(() => {
      this.callouts = this.callouts.filter((c) => c.id !== id);
    }, 900);
  }

  // --- COLLISION HELPER ---
  private resolveCollisions(x: number, z: number, radius: number): [number, number] {
    let rx = THREE.MathUtils.clamp(x, -WORLD_HALF + radius + 2, WORLD_HALF - radius - 2);
    let rz = THREE.MathUtils.clamp(z, -WORLD_HALF + radius + 2, WORLD_HALF - radius - 2);
    const cols: BoxCollider[] = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const closestX = THREE.MathUtils.clamp(rx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, c.minZ, c.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          rx = c.minX - radius;
        }
      }
    }
    return [rx, rz];
  }

  // --- MAIN UPDATE LOOP ---

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync?.(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync?.(sync);
          this.frameId = window.setTimeout(() => this.tick(), 75);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTimeMs) / 1000));
    this.lastTimeMs = now;
    this.sceneTime += rawDt;

    // Ambient fountain & Doomsday portal rings animation
    this.world.fountainDrops.forEach((d) => {
      const phase = ((this.sceneTime * 1.9 + (d.userData.phase as number)) % 1.0);
      const r = 0.8 + phase * 3.8;
      const y = 3.2 + Math.sin(phase * Math.PI) * 2.1 - phase * 1.9;
      const a = d.userData.angle as number;
      d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    this.world.doomRings.forEach((ring, i) => {
      if (i === 0) ring.rotation.z += rawDt * 0.9;
      else ring.rotation.z -= rawDt * 0.45;
    });

    if (this.phase === 'title') {
      // Majestic circling camera showcase of Mansion, Fountain, Family & Vehicles
      const angle = this.sceneTime * 0.16;
      const camX = Math.sin(angle) * 24;
      const camZ = -70 + Math.cos(angle) * 22;
      _camTargetPos.set(camX, 8.8 + Math.sin(angle * 2) * 1.1, camZ);
      _camLookTarget.set(0, 2.2, -74);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * rawDt));
      this.camera.lookAt(_camLookTarget);
      // Idle gentle bounce on Sheru
      this.sheru.body.position.y = Math.sin(this.sceneTime * 2.2) * 0.05;
      this.wife.body.position.y = Math.sin(this.sceneTime * 2.1 + 1) * 0.04;
      this.cub.body.position.y = Math.abs(Math.sin(this.sceneTime * 3.4)) * 0.12;
      this.beacon.visible = false;
    } else if (this.phase === 'cutscene') {
      const slide = STORY_SLIDES[this.cutsceneIndex] || STORY_SLIDES[0];
      _camTargetPos.set(slide.camPos[0], slide.camPos[1], slide.camPos[2]);
      _camLookTarget.set(slide.camLook[0], slide.camLook[1], slide.camLook[2]);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-2.8 * rawDt));
      this.camera.lookAt(_camLookTarget);
      this.boss.head.rotation.y = Math.sin(this.sceneTime * 1.6) * 0.25;
      this.beacon.visible = false;
    } else if (this.phase === 'playing') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
      } else {
        this.elapsedSec += rawDt;
        this.updatePlaying(rawDt);
      }
    } else if (this.phase === 'victory') {
      // Celebratory orbit around reunited Sheru family
      const a = this.sceneTime * 0.55;
      this.camera.position.set(
        this.playerX + Math.sin(a) * 9.5,
        4.2,
        this.playerZ + Math.cos(a) * 9.5
      );
      this.camera.lookAt(this.playerX, 1.8, this.playerZ);
      this.sheru.body.position.y = Math.abs(Math.sin(this.sceneTime * 4)) * 0.22;
      this.wife.body.position.y = Math.abs(Math.sin(this.sceneTime * 4 + 0.8)) * 0.15;
      this.cub.body.position.y = Math.abs(Math.sin(this.sceneTime * 6)) * 0.35;
      this.beacon.visible = false;
    }

    // Shadow frustum follows player for razor-sharp shadows everywhere
    this.keyLight.position.set(this.playerX + 42, 72, this.playerZ + 26);
    this.keyLight.target.position.set(this.playerX, 0, this.playerZ);

    // Update particles always (so victory sparks animate too!)
    this.updateParticles(rawDt);

    this.renderer.render(this.scene, this.camera);

    // Throttled HUD snapshot updates (~12 Hz)
    this.snapshotAccum += rawDt;
    if (this.snapshotAccum >= 0.085) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }

    this.scheduleNextFrame();
  }

  private updatePlaying(dt: number): void {
    // Timers
    if (this.attackTimer > 0) this.attackTimer -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.dialogueTimer > 0) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) this.dialogue = null;
    }
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 3.8);

    // Read unified input (PC + Touch Joystick)
    let inputX = this.touchJoy.x;
    let inputY = -this.touchJoy.y; // +1 forward
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY -= 1;
    const mag = Math.hypot(inputX, inputY);
    if (mag > 1) {
      inputX /= mag;
      inputY /= mag;
    }
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost;

    if (this.activeVehicle) {
      this.updateDriving(dt, inputX, inputY, boost);
    } else {
      this.updateOnFoot(dt, inputX, inputY, boost);
    }

    // Find nearest vehicle for Enter prompt
    let bestV: VehicleEntity | null = null;
    let bestDist = Infinity;
    for (const v of this.vehicles) {
      if (v === this.activeVehicle) continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      const spec = VEHICLE_SPECS[v.rig.type];
      if (d < spec.enterDist && d < bestDist) {
        bestDist = d;
        bestV = v;
      }
    }
    this.nearbyVehicle = bestV;

    // Pickups (Dollars & Health)
    for (const p of this.pickups) {
      if (!p.active) continue;
      p.mesh.rotation.y += dt * 2.1;
      p.mesh.position.y = Math.sin(this.sceneTime * 3.2 + p.bobOffset) * 0.2;
      const d = Math.hypot(p.x - this.playerX, p.z - this.playerZ);
      if (d < (this.activeVehicle ? 3.2 : 2.1)) {
        p.active = false;
        p.mesh.visible = false;
        if (p.kind === 'dollar') {
          this.dollars += 1;
          this.sessionDollars += 1;
          this.score += 50;
          this.energy = Math.min(this.maxEnergy, this.energy + 8);
          soundEngine.playDollar();
          this.spawnBurst(p.x, 1.3, p.z, 0xfacc15, 8);
          this.pushCallout('+1 डॉलर!', '#4ade80', 50, 38);
          this.onProgressSave({ dollarsDelta: 1 });
          if (Math.random() < 0.45 && !this.dialogue) {
            const line = SHERU_DOLLAR_LINES[Math.floor(Math.random() * SHERU_DOLLAR_LINES.length)];
            this.showDialogue('शेरू भाई', line, 'dollar', ASSETS.familyPoster, 2.2);
          }
        } else {
          this.hp = Math.min(this.maxHp, this.hp + 38);
          soundEngine.playDollar();
          this.spawnBurst(p.x, 1.2, p.z, 0xf87171, 10);
          this.pushCallout('+38 स्वास्थ्य!', '#fca5a5', 50, 38);
        }
      }
    }

    // Update enemies AI
    this.updateEnemies(dt);
    // Update Doomsday Boss AI in Chapter 3
    if (this.chapter === 3 && !this.bossDefeated) {
      this.updateBoss(dt);
    }
    // Update projectiles & shockwaves
    this.updateProjectilesAndShockwaves(dt);
    // Update objective beacon
    this.updateBeacon();
    // Update smooth chase camera
    this.updateCamera(dt, boost);
  }

  private updateOnFoot(dt: number, inputX: number, inputY: number, sprint: boolean): void {
    soundEngine.stopEngine();

    // Camera-relative movement direction
    const camAngle = this.playerYaw + Math.PI + this.camOrbitYawOffset;
    _v1.set(this.camera.position.x - this.playerX, 0, this.camera.position.z - this.playerZ);
    // Forward is away from camera
    const fwdX = -_v1.x;
    const fwdZ = -_v1.z;
    const fl = Math.hypot(fwdX, fwdZ) || 1;
    const nfX = fwdX / fl;
    const nfZ = fwdZ / fl;
    const rightX = -nfZ;
    const rightZ = nfX;
    void camAngle;

    const moveX = nfX * inputY + rightX * inputX;
    const moveZ = nfZ * inputY + rightZ * inputX;
    const moveMag = Math.hypot(moveX, moveZ);

    const speed = (sprint ? 14.5 : 9.8) * Math.min(1, moveMag);
    if (moveMag > 0.08) {
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));

      const nx = this.playerX + (moveX / moveMag) * speed * dt;
      const nz = this.playerZ + (moveZ / moveMag) * speed * dt;
      [this.playerX, this.playerZ] = this.resolveCollisions(nx, nz, 0.8);
      this.walkPhase += dt * (sprint ? 14 : 9.5);
    } else {
      this.walkPhase *= 0.9;
    }

    // Gravity & Jump
    if (this.playerY > 0 || this.playerVy > 0) {
      this.playerVy -= 28 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
      }
    }

    // Apply transform & limb animations
    this.sheru.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.sheru.root.rotation.y = this.playerYaw;
    const swing = Math.sin(this.walkPhase) * (moveMag > 0.08 ? 0.65 : 0.04);
    this.sheru.leftLeg.rotation.x = swing;
    this.sheru.rightLeg.rotation.x = -swing;

    if (this.attackTimer > 0) {
      const p = 1 - this.attackTimer / 0.28;
      if (this.comboCount === 3) {
        // Spinning golden kick!
        this.sheru.rightLeg.rotation.x = -1.35;
        this.sheru.leftArm.rotation.x = -0.8;
        this.sheru.rightArm.rotation.x = -0.8;
        this.sheru.body.rotation.y = p * Math.PI * 2;
      } else {
        this.sheru.body.rotation.y = 0;
        const punchArm = this.comboCount % 2 === 1 ? this.sheru.rightArm : this.sheru.leftArm;
        const otherArm = this.comboCount % 2 === 1 ? this.sheru.leftArm : this.sheru.rightArm;
        punchArm.rotation.x = -Math.PI * 0.58 * Math.sin(p * Math.PI);
        otherArm.rotation.x = 0.3;
      }
    } else {
      this.sheru.body.rotation.y = 0;
      this.sheru.leftArm.rotation.x = -swing * 0.8;
      this.sheru.rightArm.rotation.x = swing * 0.8;
    }

    // Subtle tail sway
    if (this.sheru.tail) {
      this.sheru.tail.rotation.y = Math.sin(this.sceneTime * 4.5) * 0.28;
    }

    // Blink briefly when invulnerable
    this.sheru.body.visible = this.invulnTimer <= 0 || Math.floor(this.sceneTime * 18) % 2 === 0;
  }

  private updateDriving(dt: number, inputX: number, inputY: number, boost: boolean): void {
    const v = this.activeVehicle!;
    const spec = VEHICLE_SPECS[v.rig.type];
    const topSpeed = spec.maxSpeed * (boost ? 1.28 : 1.0);

    if (inputY > 0.05) {
      v.speed += spec.accel * inputY * (boost ? 1.45 : 1.0) * dt;
    } else if (inputY < -0.05) {
      v.speed += spec.accel * 1.15 * inputY * dt;
    } else {
      // Natural rolling friction
      v.speed *= Math.exp(-2.8 * dt);
    }
    if (this.keys.has('Space')) {
      v.speed *= Math.exp(-6.5 * dt);
    }
    v.speed = THREE.MathUtils.clamp(v.speed, -topSpeed * 0.42, topSpeed);

    const steerFactor = Math.min(1, Math.abs(v.speed) / 4.5);
    const dirSign = v.speed >= -0.2 ? 1 : -1;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, -inputX * steerFactor, 9, dt);
    v.yaw += v.steerAngle * spec.turnSpeed * dirSign * dt;

    const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
    const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
    const [rx, rz] = this.resolveCollisions(nx, nz, spec.radius);
    if (Math.hypot(rx - nx, rz - nz) > 0.05) {
      v.speed *= 0.4; // Bump slows vehicle cleanly
    }
    v.x = rx;
    v.z = rz;
    v.rig.root.position.set(v.x, 0, v.z);
    v.rig.root.rotation.y = v.yaw;

    // Bike leans into turns; cars tilt subtly
    const targetLean = v.rig.type === 'royal_bike' ? -inputX * steerFactor * 0.34 : inputX * steerFactor * 0.06;
    v.rig.bodyTilt.rotation.z = THREE.MathUtils.damp(v.rig.bodyTilt.rotation.z, targetLean, 10, dt);

    // Wheel rotation
    v.wheelSpin += (v.speed / 0.42) * dt;
    v.rig.wheels.forEach((w) => {
      w.rotation.x = v.wheelSpin;
    });

    // Ram enemies when speeding!
    if (Math.abs(v.speed) > 8.5) {
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = Math.hypot(e.x - v.x, e.z - v.z);
        if (d < spec.radius + 1.0) {
          this.damageEnemy(e, 45, Math.sin(v.yaw) * 16, Math.cos(v.yaw) * 16);
          this.camShake = Math.max(this.camShake, 0.38);
        }
      });
      if (this.chapter === 3 && !this.bossDefeated) {
        const db = Math.hypot(this.bossX - v.x, this.bossZ - v.z);
        if (db < spec.radius + 2.2) {
          this.damageBoss(30);
          v.speed *= -0.45;
          this.camShake = Math.max(this.camShake, 0.55);
        }
      }
    }

    // Sync player position with vehicle
    this.playerX = v.x;
    this.playerZ = v.z;
    this.playerYaw = v.yaw;
    soundEngine.updateEngine(true, v.speed / spec.maxSpeed, v.rig.type === 'royal_bike');
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;

      // Apply knockback decay
      if (Math.hypot(e.knockVx, e.knockVz) > 0.2) {
        const [kx, kz] = this.resolveCollisions(e.x + e.knockVx * dt, e.z + e.knockVz * dt, 0.8);
        e.x = kx;
        e.z = kz;
        e.knockVx *= Math.exp(-7 * dt);
        e.knockVz *= Math.exp(-7 * dt);
      }

      const dx = this.playerX - e.x;
      const dz = this.playerZ - e.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 28 && dist > 2.2) {
        const spd = e.isHeavy ? 4.4 : 5.4;
        const [nx, nz] = this.resolveCollisions(e.x + (dx / dist) * spd * dt, e.z + (dz / dist) * spd * dt, 0.8);
        e.x = nx;
        e.z = nz;
        e.yaw = Math.atan2(dx, dz);
        e.walkPhase += dt * 8.5;
        const sw = Math.sin(e.walkPhase) * 0.55;
        e.rig.leftLeg.rotation.x = sw;
        e.rig.rightLeg.rotation.x = -sw;
        e.rig.leftArm.rotation.x = -sw * 0.7;
        e.rig.rightArm.rotation.x = sw * 0.7;
      } else if (dist <= 2.5) {
        e.yaw = Math.atan2(dx, dz);
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.isHeavy ? 1.5 : 1.25;
          e.rig.rightArm.rotation.x = -1.2;
          this.damagePlayer(e.isHeavy ? 11 : 7);
        }
      }

      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.rotation.y = e.yaw;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.rig.body.scale.setScalar(1.06);
      } else {
        e.rig.body.scale.setScalar(1.0);
      }

      if (e.rig.hpBarFill && e.rig.hpBarGroup) {
        e.rig.hpBarGroup.lookAt(this.camera.position);
        const ratio = Math.max(0.01, e.hp / e.maxHp);
        e.rig.hpBarFill.scale.x = ratio;
        (e.rig.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(
          ratio > 0.5 ? 0x22c55e : ratio > 0.25 ? 0xfacc15 : 0xef4444
        );
      }
    }
  }

  private updateBoss(dt: number): void {
    const dx = this.playerX - this.bossX;
    const dz = this.playerZ - this.bossZ;
    const dist = Math.hypot(dx, dz);
    this.bossYaw = Math.atan2(dx, dz);

    // Only engage once Sheru enters near the fortress
    if (dist > 44) {
      this.bossAlertHi = '';
      this.boss.root.position.set(this.bossX, 0, this.bossZ);
      this.boss.root.rotation.y = this.bossYaw;
      return;
    }

    if (this.bossDashTimer > 0) {
      this.bossDashTimer -= dt;
      const [bx, bz] = this.resolveCollisions(this.bossX + this.bossDashVx * dt, this.bossZ + this.bossDashVz * dt, 1.8);
      this.bossX = bx;
      this.bossZ = bz;
      if (dist < 3.0) {
        this.damagePlayer(this.bossPhase === 2 ? 18 : 13);
        this.bossDashTimer = 0;
      }
    } else if (this.bossTelegraph > 0) {
      this.bossTelegraph -= dt;
      this.boss.leftArm.rotation.x = -2.2;
      this.boss.rightArm.rotation.x = -2.2;
      if (this.bossTelegraph <= 0) {
        this.boss.leftArm.rotation.x = 0;
        this.boss.rightArm.rotation.x = 0;
        if (this.bossNextMove === 'shockwave') {
          this.bossAlertHi = '';
          soundEngine.playBossBoom();
          this.spawnShockwave(this.bossX, this.bossZ, 22, this.bossPhase === 2 ? 18 : 13, false);
          this.camShake = Math.max(this.camShake, 0.52);
        } else if (this.bossNextMove === 'orbs') {
          this.bossAlertHi = '';
          const count = this.bossPhase === 2 ? 3 : 2;
          for (let i = 0; i < count; i++) {
            const spread = (i - (count - 1) / 2) * 0.24;
            const a = this.bossYaw + spread;
            const mat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
            const orb = new THREE.Mesh(this.projGeo, mat);
            orb.position.set(this.bossX, 2.0, this.bossZ);
            this.scene.add(orb);
            this.projectiles.push({
              mesh: orb,
              x: this.bossX,
              y: 2.0,
              z: this.bossZ,
              vx: Math.sin(a) * (this.bossPhase === 2 ? 21 : 16),
              vz: Math.cos(a) * (this.bossPhase === 2 ? 21 : 16),
              life: 2.2,
              fromPlayer: false,
              damage: 14,
            });
          }
          soundEngine.playBossBoom();
        } else {
          this.bossAlertHi = '';
          this.bossDashVx = (dx / (dist || 1)) * 22;
          this.bossDashVz = (dz / (dist || 1)) * 22;
          this.bossDashTimer = 0.55;
        }
      }
    } else {
      // Stalk player slowly
      if (dist > 4.2) {
        const spd = this.bossPhase === 2 ? 6.4 : 4.8;
        const [bx, bz] = this.resolveCollisions(this.bossX + (dx / dist) * spd * dt, this.bossZ + (dz / dist) * spd * dt, 1.8);
        this.bossX = bx;
        this.bossZ = bz;
        this.bossWalkPhase += dt * 7;
        const sw = Math.sin(this.bossWalkPhase) * 0.5;
        this.boss.leftLeg.rotation.x = sw;
        this.boss.rightLeg.rotation.x = -sw;
      }

      this.bossAttackTimer -= dt;
      if (this.bossAttackTimer <= 0) {
        this.bossAttackTimer = this.bossPhase === 2 ? 2.5 : 3.4;
        const moves: Array<'shockwave' | 'orbs' | 'dash'> = ['shockwave', 'orbs', 'dash'];
        this.bossNextMove = moves[Math.floor(Math.random() * moves.length)];
        this.bossTelegraph = 0.72;
        this.bossAlertHi =
          this.bossNextMove === 'shockwave'
            ? 'कूदो! ग्रीन शॉकवेव आ रहा है!'
            : this.bossNextMove === 'orbs'
              ? 'साइड में हटो! एनर्जी गोले!'
              : 'बचो! डूम्सडे का डैश अटैक!';
        if (Math.random() < 0.35) {
          const line = DOOMSDAY_LINES[Math.floor(Math.random() * DOOMSDAY_LINES.length)];
          this.showDialogue('डूम्सडे', line, 'villain', ASSETS.doomsdayPortrait, 2.8);
        }
      }
    }

    // Keep boss roughly inside Arena East zone
    this.bossX = THREE.MathUtils.clamp(this.bossX, 72, 120);
    this.bossZ = THREE.MathUtils.clamp(this.bossZ, -25, 25);

    this.boss.root.position.set(this.bossX, 0, this.bossZ);
    this.boss.root.rotation.y = this.bossYaw;
    if (this.boss.cape) {
      this.boss.cape.rotation.x = 0.16 + Math.sin(this.sceneTime * 4) * 0.08;
    }
    if (this.bossHitFlash > 0) {
      this.bossHitFlash -= dt;
      this.boss.body.scale.setScalar(1.07);
    } else {
      this.boss.body.scale.setScalar(this.bossPhase === 2 ? 1.08 : 1.0);
    }
  }

  private updateProjectilesAndShockwaves(dt: number): void {
    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += dt * 10;

      let remove = p.life <= 0;
      if (!remove && p.fromPlayer) {
        this.enemies.forEach((e) => {
          if (e.alive && Math.hypot(e.x - p.x, e.z - p.z) < 1.8) {
            this.damageEnemy(e, p.damage, p.vx * 0.35, p.vz * 0.35);
            remove = true;
          }
        });
        if (!remove && this.chapter === 3 && !this.bossDefeated && Math.hypot(this.bossX - p.x, this.bossZ - p.z) < 2.6) {
          this.damageBoss(p.damage);
          remove = true;
        }
      } else if (!remove && !p.fromPlayer) {
        if (Math.hypot(this.playerX - p.x, this.playerZ - p.z) < 1.65 && this.playerY < 1.6) {
          this.damagePlayer(p.damage);
          remove = true;
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += s.speed * dt;
      s.mesh.scale.setScalar(s.radius);
      const mat = s.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - s.radius / s.maxRadius);

      if (s.fromPlayer && !s.hitDone) {
        this.enemies.forEach((e) => {
          if (e.alive && Math.hypot(e.x - s.x, e.z - s.z) < s.radius + 0.8) {
            this.damageEnemy(e, 42, (e.x - s.x) * 2.5, (e.z - s.z) * 2.5);
          }
        });
        if (this.chapter === 3 && !this.bossDefeated && Math.hypot(this.bossX - s.x, this.bossZ - s.z) < s.radius + 1.5) {
          this.damageBoss(45);
          s.hitDone = true;
        }
      } else if (!s.fromPlayer && !s.hitDone) {
        const dp = Math.hypot(this.playerX - s.x, this.playerZ - s.z);
        if (Math.abs(dp - s.radius) < 1.3 && this.playerY < 1.3) {
          this.damagePlayer(15);
          s.hitDone = true;
        }
      }

      if (s.radius >= s.maxRadius) {
        this.scene.remove(s.mesh);
        mat.dispose();
        s.mesh.geometry.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 18 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.1, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private getObjectiveTarget(): THREE.Vector3 | null {
    if (this.chapter === 1 || this.chapter === 2) {
      let nearest: EnemyEntity | null = null;
      let bd = Infinity;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
        if (d < bd) {
          bd = d;
          nearest = e;
        }
      }
      if (nearest) return _v2.set(nearest.x, 0, nearest.z);
    }
    if (this.chapter === 3 && !this.bossDefeated) {
      return _v2.set(this.bossX, 0, this.bossZ);
    }
    return null;
  }

  private updateBeacon(): void {
    if (this.phase !== 'playing' || this.mode === 'free_roam') {
      this.beacon.visible = false;
      return;
    }
    const target = this.getObjectiveTarget();
    if (!target) {
      this.beacon.visible = false;
      return;
    }
    this.beacon.visible = true;
    this.beacon.position.set(target.x, 0, target.z);
    const beamMat = (this.beacon.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    beamMat.color.setHex(this.chapter === 3 ? 0x22c55e : 0xf5b82e);
    const ringMat = (this.beacon.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    ringMat.color.setHex(this.chapter === 3 ? 0x4ade80 : 0xfacc15);
    this.beacon.children[1].scale.setScalar(1 + Math.sin(this.sceneTime * 4) * 0.18);
  }

  private updateCamera(dt: number, boost: boolean): void {
    const yaw = this.playerYaw + this.camOrbitYawOffset;
    const baseDist = this.activeVehicle ? (this.closeCamera ? 9.5 : 13.5) : this.closeCamera ? 6.5 : 9.6;
    const speedRatio = this.activeVehicle ? Math.abs(this.activeVehicle.speed) / 36 : 0;
    const height = this.activeVehicle ? 4.8 : 4.2 + this.camOrbitPitch * 4.5;

    _camTargetPos.set(
      this.playerX - Math.sin(yaw) * (baseDist + speedRatio * 2.2),
      this.playerY + height,
      this.playerZ - Math.cos(yaw) * (baseDist + speedRatio * 2.2)
    );
    _camLookTarget.set(
      this.playerX + Math.sin(yaw) * 3.0,
      this.playerY + (this.activeVehicle ? 1.5 : 2.1),
      this.playerZ + Math.cos(yaw) * 3.0
    );

    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 2.5);
      _camTargetPos.x += (Math.random() - 0.5) * this.camShake * 1.1;
      _camTargetPos.y += (Math.random() - 0.5) * this.camShake * 0.8;
    }

    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-8.5 * dt));
    this.camera.lookAt(_camLookTarget);

    // Subtle dynamic FOV boost when speeding
    const targetFov = 56 + speedRatio * 10 + (boost && this.activeVehicle ? 4 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.2) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    // Gently re-center camera orbit behind vehicle when driving forward without dragging
    if (this.activeVehicle && !this.draggingCam && Math.abs(this.activeVehicle.speed) > 4) {
      this.camOrbitYawOffset = THREE.MathUtils.damp(this.camOrbitYawOffset, 0, 2.5, dt);
    }
  }

  private emitSnapshot(): void {
    const alive = this.enemies.filter((e) => e.alive).length;
    const target = this.getObjectiveTarget();
    const objDist = target ? Math.round(Math.hypot(target.x - this.playerX, target.z - this.playerZ)) : 0;

    let chapterTitleHi = 'फ्री रोम: लक्ज़री शहर';
    let objectiveHi = 'पूरे शहर में घूमें, वाहन चलाएं और एक डॉलर बटोरें!';
    if (this.chapter === 1 && this.mode === 'story') {
      chapterTitleHi = 'अध्याय 1: बाज़ार की गश्त';
      objectiveHi = `डूम्सडे के स्काउट गार्ड्स को हराएं (${alive} बाकी)`;
    } else if (this.chapter === 2 && this.mode === 'story') {
      chapterTitleHi = 'अध्याय 2: सेंट्रल प्लाज़ा धावा';
      objectiveHi = `भारी गार्ड्स को पराजित करें (${alive} बाकी)`;
    } else if (this.chapter === 3 && this.mode === 'story') {
      chapterTitleHi = 'अध्याय 3: डूम्सडे से महायुद्ध';
      objectiveHi = objDist > 34 ? 'पूर्व में डूम्सडे के किले तक पहुंचें' : 'डूम्सडे को हराकर पत्नी को बचाएं!';
    }

    const radarPoints: RadarPoint[] = [];
    radarPoints.push({ x: this.world.mansionCenter.x, z: this.world.mansionCenter.z, kind: 'mansion' });
    this.vehicles.forEach((v) => {
      if (v !== this.activeVehicle) radarPoints.push({ x: v.x, z: v.z, kind: 'vehicle' });
    });
    this.enemies.forEach((e) => {
      if (e.alive) radarPoints.push({ x: e.x, z: e.z, kind: 'guard' });
    });
    if (this.chapter === 3 && !this.bossDefeated && this.mode === 'story') {
      radarPoints.push({ x: this.bossX, z: this.bossZ, kind: 'boss' });
    }
    if (target) {
      radarPoints.push({ x: target.x, z: target.z, kind: 'objective' });
    }
    this.pickups.forEach((p) => {
      if (p.active && p.kind === 'dollar') radarPoints.push({ x: p.x, z: p.z, kind: 'dollar' });
    });

    const bossDist = Math.hypot(this.bossX - this.playerX, this.bossZ - this.playerZ);

    this.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      dollars: this.dollars,
      sessionDollars: this.sessionDollars,
      score: Math.round(this.score),
      comboCount: this.comboCount,
      chapter: this.chapter,
      chapterTitleHi,
      objectiveHi,
      objectiveDistM: objDist,
      enemiesAlive: alive,
      enemiesTotal: this.enemiesTotalInChapter,
      bossHp: Math.round(this.bossHp),
      bossMaxHp: this.bossMaxHp,
      bossNameHi: this.bossPhase === 2 ? 'डूम्सडे (क्रोध रूप)' : 'डूम्सडे — ग्रीन मास्क विलेन',
      bossPhase: this.bossPhase,
      bossAlertHi: this.bossAlertHi,
      bossVisible: this.chapter === 3 && !this.bossDefeated && bossDist < 48 && this.phase === 'playing',
      inVehicle: this.activeVehicle ? this.activeVehicle.rig.type : null,
      vehicleNameHi: this.activeVehicle ? VEHICLE_SPECS[this.activeVehicle.rig.type].nameHi : '',
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.4) : 0,
      nearbyVehicleNameHi: this.nearbyVehicle ? VEHICLE_SPECS[this.nearbyVehicle.rig.type].nameHi : null,
      nearbyVehicleType: this.nearbyVehicle ? this.nearbyVehicle.rig.type : null,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      elapsedSec: Math.round(this.elapsedSec),
      dialogue: this.dialogue,
      radarPoints,
      callouts: [...this.callouts],
      webglError: this.webglError,
      outfitId: this.outfitId,
      hasCrown: this.hasCrown,
      hasGlasses: this.hasGlasses,
    });
  }

  // --- DOM EVENTS ---

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (e.code === 'Space' && !e.repeat) this.triggerJump();
    if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) this.triggerEnterExitVehicle();
    if (e.code === 'KeyJ' && !e.repeat) this.triggerAttack();
    if (e.code === 'KeyQ' && !e.repeat) this.triggerGoldenRoar();
    if (e.code === 'KeyH' && !e.repeat) this.triggerHorn();
    if (e.code === 'KeyC' && !e.repeat) this.toggleCameraView();
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.draggingCam = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDragDist = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.draggingCam || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDragDist += Math.hypot(dx, dy);
    this.camOrbitYawOffset -= dx * 0.0065;
    this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch + dy * 0.004, 0.08, 0.72);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (
      this.draggingCam &&
      this.pointerDragDist < 9 &&
      e.target === this.renderer.domElement &&
      e.pointerType === 'mouse' &&
      !this.activeVehicle
    ) {
      this.triggerAttack();
    }
    this.draggingCam = false;
  };

  private onResize = (): void => {
    if (!this.container || this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    soundEngine.stopEngine();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.textures.disposeAll();
    this.sparkGeo.dispose();
    this.projGeo.dispose();
    this.dollarProjGeo.dispose();
    this.renderer.dispose();
  }
}
