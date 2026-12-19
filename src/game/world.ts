import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { VehicleType } from './types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface VehicleSpawnSpec {
  type: VehicleType;
  x: number;
  z: number;
  yaw: number;
}

export interface WorldBuildResult {
  colliders: BoxCollider[];
  vehicleSpawns: VehicleSpawnSpec[];
  dollarSpawns: Array<[number, number]>;
  healthSpawns: Array<[number, number]>;
  fountainDrops: THREE.Mesh[];
  doomRings: THREE.Mesh[];
  arenaCenter: THREE.Vector3;
  mansionCenter: THREE.Vector3;
  marketCenter: THREE.Vector3;
  plazaCenter: THREE.Vector3;
}

export const WORLD_HALF = 135;

export function buildLuxuryWorld(scene: THREE.Scene, textures: ProceduralTextures): WorldBuildResult {
  const colliders: BoxCollider[] = [];
  const fountainDrops: THREE.Mesh[] = [];
  const doomRings: THREE.Mesh[] = [];

  const addBoxCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  };

  // --- SKY & DISTANT OCEAN / HORIZON ---
  const oceanGeo = new THREE.PlaneGeometry(1100, 1100);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.25,
    metalness: 0.15,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.6;
  scene.add(ocean);

  // Main sunlit grass island
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 2 + 24, 2, WORLD_HALF * 2 + 24), groundMat);
  ground.position.y = -1.0;
  ground.receiveShadow = true;
  scene.add(ground);

  // Soft coastal sand border
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xead4a8, roughness: 0.9 });
  const beach = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 2 + 44, 1.4, WORLD_HALF * 2 + 44), sandMat);
  beach.position.y = -1.35;
  scene.add(beach);

  // --- MAIN ROADS (4-lane cross boulevard + perimeter loop) ---
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.roadAsphalt,
    roughness: 0.82,
    metalness: 0.05,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });

  const makeRoad = (x: number, z: number, w: number, d: number, rotTex = false) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat.clone());
    if (rotTex) {
      r.rotation.x = -Math.PI / 2;
      r.rotation.z = Math.PI / 2;
      const m = r.material as THREE.MeshStandardMaterial;
      m.map = textures.roadAsphalt.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(1, Math.max(2, Math.round(d / 20)));
    } else {
      r.rotation.x = -Math.PI / 2;
      const m = r.material as THREE.MeshStandardMaterial;
      m.map = textures.roadAsphalt.clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(1, Math.max(2, Math.round(d / 20)));
    }
    r.position.set(x, 0.03, z);
    r.receiveShadow = true;
    scene.add(r);
  };

  // North-South grand boulevard
  makeRoad(0, 12, 16, 178, false);
  // East-West grand avenue (from market to Doomsday Fortress!)
  makeRoad(0, 0, 16, 210, true);
  // Secondary south avenue
  makeRoad(0, 68, 12, 150, true);

  // Central Plaza Intersection paving
  const plazaSlab = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.08, 26),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 })
  );
  plazaSlab.position.set(0, 0.01, 0);
  plazaSlab.receiveShadow = true;
  scene.add(plazaSlab);

  // Golden lion statue plinth at center edge
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xf5b82e, roughness: 0.22, metalness: 0.92, clearcoat: 0.4 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.45, metalness: 0.05 });

  // --- NORTH: SHERU BHAI'S LUXURY MANSION COMPOUND (matching user screenshot!) ---
  const mansionCenter = new THREE.Vector3(0, 0, -76);
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(74, 0.12, 54), marbleMat);
  courtyard.position.set(0, 0.02, -84);
  courtyard.receiveShadow = true;
  scene.add(courtyard);

  // Main Mansion Villa (White & Cream with golden trim & glowing glass)
  const villaMat = new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.42 });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.72,
    clearcoat: 0.9,
  });

  const villaBase = new THREE.Mesh(new THREE.BoxGeometry(38, 11, 18), villaMat);
  villaBase.position.set(0, 5.5, -100);
  villaBase.castShadow = true;
  villaBase.receiveShadow = true;
  addBoxCollider(0, -100, 38, 18);

  const villaUpper = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 14), villaMat);
  villaUpper.position.set(-2, 14.5, -100);
  villaUpper.castShadow = true;

  const villaRoof = new THREE.Mesh(new THREE.BoxGeometry(34, 0.9, 17), goldMat);
  villaRoof.position.set(-2, 18.8, -100);

  const villaBalcony = new THREE.Mesh(new THREE.BoxGeometry(40, 0.65, 20), marbleMat);
  villaBalcony.position.set(0, 10.6, -100);

  // Large golden-framed mansion windows
  for (let i = -2; i <= 2; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.8, 0.4), windowGlassMat);
    win.position.set(i * 6.8, 4.4, -90.85);
    scene.add(win);
    if (i >= -2 && i <= 1) {
      const winUp = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.5, 0.4), windowGlassMat);
      winUp.position.set(i * 6.2 + 1.1, 14.4, -92.85);
      scene.add(winUp);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 0.5), goldMat);
  door.position.set(0, 2.6, -90.8);
  scene.add(villaBase, villaUpper, villaRoof, villaBalcony, door);

  // Turquoise circular fountain (right in front of mansion like screenshot!)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.08, -76);
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 1.0, 24), villaMat);
  fRim.position.y = 0.5;
  fRim.castShadow = true;
  fRim.receiveShadow = true;
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 6.4, 0.72, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, roughness: 0.1, metalness: 0.2, emissive: 0x0891b2, emissiveIntensity: 0.22 })
  );
  fWater.position.y = 0.6;
  const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 3.2, 12), villaMat);
  fStem.position.y = 1.9;
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.1, 0.6, 18), villaMat);
  fBowl.position.y = 3.2;
  const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 2.2, 10), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 }));
  fJet.position.y = 4.4;
  fountainGroup.add(fRim, fWater, fStem, fBowl, fJet);
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
    );
    drop.userData = { angle: (i / 8) * Math.PI * 2, phase: i * 0.4 };
    fountainGroup.add(drop);
    fountainDrops.push(drop);
  }
  scene.add(fountainGroup);
  addBoxCollider(0, -76, 12, 12);

  // Sparkling side swimming pool
  const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 12), villaMat);
  poolFrame.position.set(-24, 0.16, -74);
  const poolWater = new THREE.Mesh(
    new THREE.BoxGeometry(14.2, 0.3, 10.2),
    new THREE.MeshPhysicalMaterial({ color: 0x00d8f6, roughness: 0.08, emissive: 0x0284c7, emissiveIntensity: 0.18 })
  );
  poolWater.position.set(-24, 0.18, -74);
  scene.add(poolFrame, poolWater);

  // Mansion perimeter walls + black iron gate opening south
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1e7d2, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.85 });
  const addWall = (x: number, z: number, w: number, d: number, h = 4.2) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    wall.position.set(x, h / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    addBoxCollider(x, z, w, d);
  };
  addWall(-24, -57, 26, 1.5);
  addWall(24, -57, 26, 1.5);
  addWall(-37, -84, 1.5, 55);
  addWall(37, -84, 1.5, 55);
  addWall(0, -111, 75, 1.5);

  // Golden Gate Pillars
  [-11, 11].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.2, 2.4), wallMat);
    pillar.position.set(gx, 3.1, -57);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 12), goldMat);
    cap.position.set(gx, 6.8, -57);
    scene.add(pillar, cap);
  });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, 0.8), ironMat);
  arch.position.set(0, 5.8, -57);
  scene.add(arch);

  // --- LUXURY CITY SKYSCRAPERS ---
  const glassTowerMat = new THREE.MeshPhysicalMaterial({
    map: textures.skylineGlass,
    roughness: 0.2,
    metalness: 0.55,
    clearcoat: 0.7,
  });
  const warmTowerMat = new THREE.MeshStandardMaterial({
    map: textures.skylineWarm,
    roughness: 0.58,
    metalness: 0.1,
  });

  const buildings: Array<{ x: number; z: number; w: number; d: number; h: number; glass: boolean; goldCap?: boolean }> = [
    // North-West & North-East city frame
    { x: -66, z: -64, w: 22, d: 22, h: 38, glass: true, goldCap: true },
    { x: -66, z: -30, w: 20, d: 20, h: 28, glass: false },
    { x: 66, z: -66, w: 24, d: 22, h: 46, glass: true, goldCap: true },
    { x: 62, z: -34, w: 18, d: 18, h: 24, glass: false },
    // South-West Market Backdrop
    { x: -72, z: 32, w: 20, d: 22, h: 22, glass: false },
    { x: -46, z: 34, w: 16, d: 18, h: 16, glass: false },
    { x: -68, z: 96, w: 26, d: 20, h: 34, glass: true },
    // South-East Towers
    { x: 42, z: 40, w: 18, d: 18, h: 30, glass: true, goldCap: true },
    { x: 72, z: 46, w: 22, d: 20, h: 26, glass: false },
    { x: 62, z: 98, w: 24, d: 20, h: 40, glass: true, goldCap: true },
    // West flank skyscrapers
    { x: -92, z: -12, w: 22, d: 24, h: 44, glass: true },
    { x: -96, z: 40, w: 20, d: 20, h: 30, glass: false },
  ];

  buildings.forEach((b) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(b.w + 4, 0.25, b.d + 4), sidewalkMat);
    pad.position.set(b.x, 0.1, b.z);
    pad.receiveShadow = true;
    scene.add(pad);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.glass ? glassTowerMat : warmTowerMat);
    mesh.position.set(b.x, b.h / 2, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (b.goldCap) {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 1.4, b.d + 0.8), goldMat);
      crown.position.set(b.x, b.h + 0.6, b.z);
      scene.add(crown);
    }
    addBoxCollider(b.x, b.z, b.w, b.d);
  });

  // --- COLORFUL INDIAN MARKET STALLS (South-West Boulevard, Chapter 1 location) ---
  const marketCenter = new THREE.Vector3(-34, 0, 18);
  const awningMat = new THREE.MeshStandardMaterial({ map: textures.awningStripes, roughness: 0.78 });
  const stallWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
  const stallPositions: Array<[number, number]> = [
    [-22, 16],
    [-32, 16],
    [-42, 16],
    [-22, -16],
    [-32, -16],
  ];
  stallPositions.forEach(([sx, sz]) => {
    const stall = new THREE.Group();
    stall.position.set(sx, 0, sz);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.3, 3.2), stallWoodMat);
    counter.position.y = 0.65;
    counter.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 4.0), awningMat);
    roof.position.y = 3.1;
    roof.rotation.x = sz > 0 ? -0.18 : 0.18;
    roof.castShadow = true;
    [-2.5, 2.5].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 6), stallWoodMat);
      post.position.set(px, 1.55, 0);
      stall.add(post);
    });
    scene.add(stall);
    addBoxCollider(sx, sz, 5.6, 3.4);
  });

  // --- CENTRAL PLAZA (Chapter 2 Raid area) ---
  const plazaCenter = new THREE.Vector3(0, 0, 32);
  const monument = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.5, 16), marbleMat);
  monument.position.set(-18, 0.75, 42);
  const dollarStat = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.32, 10, 20), goldMat);
  dollarStat.position.set(-18, 3.0, 42);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.0, 0.35), goldMat);
  bar.position.set(-18, 3.0, 42);
  scene.add(monument, dollarStat, bar);

  // --- EAST: DOOMSDAY'S EMERALD FORTRESS & BOSS ARENA (Chapter 3!) ---
  const arenaCenter = new THREE.Vector3(98, 0, 0);
  const doomFloorMat = new THREE.MeshStandardMaterial({
    map: textures.doomFloor,
    roughness: 0.42,
    metalness: 0.65,
  });
  const doomSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.8 });
  const doomGlowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });

  const arenaBase = new THREE.Mesh(new THREE.CylinderGeometry(26, 29, 0.6, 12), doomFloorMat);
  arenaBase.position.set(arenaCenter.x, 0.12, arenaCenter.z);
  arenaBase.receiveShadow = true;
  scene.add(arenaBase);

  // Glowing perimeter energy pillars (leaving wide entrance on West facing the road)
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    // Skip West entrance gap (angle near Math.PI)
    if (Math.abs(Math.cos(angle) + 1) < 0.28) continue;
    const px = arenaCenter.x + Math.cos(angle) * 24.5;
    const pz = arenaCenter.z + Math.sin(angle) * 24.5;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 10, 6), doomSteelMat);
    pillar.position.set(px, 5.0, pz);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), doomGlowMat);
    cap.position.set(px, 11.2, pz);
    scene.add(pillar, cap);
    addBoxCollider(px, pz, 2.4, 2.4);
  }

  // Tall menacing fortress arch behind Doomsday (East side)
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 20, 3.2), doomSteelMat);
  archLeft.position.set(121, 10, -8);
  const archRight = archLeft.clone();
  archRight.position.z = 8;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 22), doomSteelMat);
  archTop.position.set(121, 20, 0);
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.45, 10, 28), doomGlowMat);
  portalRing.position.set(121, 10.5, 0);
  portalRing.rotation.y = Math.PI / 2;
  doomRings.push(portalRing);
  scene.add(archLeft, archRight, archTop, portalRing);

  // Subtle entrance floor chevron ring
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.16, 6, 32), doomGlowMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(arenaCenter.x, 0.48, arenaCenter.z);
  doomRings.push(innerRing);
  scene.add(innerRing);

  // --- INSTANCED PALM TREES (Rich sunlit tropical luxury city feel!) ---
  const palmPositions: Array<[number, number]> = [
    [-16, -64], [16, -64], [-30, -64], [30, -64],
    [-12, -46], [12, -46], [-12, -30], [12, -30],
    [-12, 24], [12, 24], [-12, 46], [12, 46],
    [-40, 82], [-20, 82], [0, 82], [20, 82], [40, 82],
    [-25, 98], [25, 98], [0, 104],
    [28, -14], [48, -14], [28, 14], [48, 14],
    [-58, 14], [-80, 14], [-58, -14], [-80, -14],
    // Outer natural grove perimeter
    [-112, -90], [-112, -40], [-112, 20], [-112, 75],
    [112, -90], [112, -55], [112, 65], [112, 95],
    [-65, -118], [-25, -122], [25, -122], [65, -118],
    [-60, 120], [0, 124], [60, 120],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.46, 6.8, 7);
  trunkGeo.translate(0, 3.4, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x85583a, roughness: 0.92 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  trunkInst.castShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(2.5, 0);
  crownGeo.scale(1.3, 0.45, 1.3);
  crownGeo.translate(0, 7.1, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
  const leafInst = new THREE.InstancedMesh(crownGeo, leafMat, palmPositions.length);
  leafInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  palmPositions.forEach(([px, pz], i) => {
    const s = 0.85 + (i % 5) * 0.08;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    leafInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.32 + ((i % 4) - 2) * 0.015, 0.65, 0.42 + (i % 3) * 0.04);
    leafInst.setColorAt(i, tint);
  });
  trunkInst.computeBoundingSphere();
  leafInst.computeBoundingSphere();
  scene.add(trunkInst, leafInst);

  // --- INSTANCED STREET LAMPS ---
  const lampCoords: Array<[number, number]> = [
    [-9.5, -42], [9.5, -42], [-9.5, -18], [9.5, -18],
    [-9.5, 18], [9.5, 18], [-9.5, 42], [9.5, 42],
    [26, -9.5], [26, 9.5], [52, -9.5], [52, 9.5],
    [-26, -9.5], [-26, 9.5], [-52, -9.5], [-52, 9.5],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 6.2, 6);
  poleGeo.translate(0, 3.1, 0);
  const poleInst = new THREE.InstancedMesh(poleGeo, ironMat, lampCoords.length);
  const bulbGeo = new THREE.SphereGeometry(0.34, 8, 8);
  bulbGeo.translate(0, 6.3, 0);
  const bulbInst = new THREE.InstancedMesh(
    bulbGeo,
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    lampCoords.length
  );
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  scene.add(poleInst, bulbInst);

  // --- DISTANT COASTAL HILLS (Natural Outdoor Perimeter!) ---
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3f8f47, roughness: 0.95 });
  const hillCoords: Array<[number, number, number]> = [
    [-195, -150, 48], [0, -205, 58], [190, -145, 52],
    [215, 30, 50], [185, 165, 56], [-18, 210, 52], [-195, 155, 54], [-210, 10, 44],
  ];
  hillCoords.forEach(([hx, hz, hr]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 12, 10), hillMat);
    hill.scale.set(1.6, 0.55, 1.3);
    hill.position.set(hx, -8, hz);
    scene.add(hill);
  });

  // --- VEHICLE SPAWNS (matching screenshot courtyard & street!) ---
  const vehicleSpawns: VehicleSpawnSpec[] = [
    { type: 'royal_bike', x: -3.8, z: -64, yaw: 0.25 },
    { type: 'supercar', x: 18, z: -68, yaw: -0.6 },
    { type: 'convertible', x: -16, z: -66, yaw: 0.5 },
    { type: 'auto', x: -14, z: 22, yaw: Math.PI / 2 },
    { type: 'royal_bike', x: 46, z: 4, yaw: Math.PI / 2 },
  ];

  // --- DOLLAR PICKUPS across the city ---
  const dollarSpawns: Array<[number, number]> = [
    [0, -48], [0, -34], [0, -20],
    [-14, 0], [-28, 0], [-44, 0],
    [0, 16], [0, 32], [0, 52],
    [22, 0], [38, 0], [56, 0], [72, 0],
    [-22, 68], [22, 68], [0, 88],
    [-26, -86], [26, -86],
    [88, -14], [88, 14], [108, -12], [108, 12],
  ];

  const healthSpawns: Array<[number, number]> = [
    [-28, 22], [0, 44], [64, 0], [82, -12], [82, 12],
  ];

  return {
    colliders,
    vehicleSpawns,
    dollarSpawns,
    healthSpawns,
    fountainDrops,
    doomRings,
    arenaCenter,
    mansionCenter,
    marketCenter,
    plazaCenter,
  };
}
