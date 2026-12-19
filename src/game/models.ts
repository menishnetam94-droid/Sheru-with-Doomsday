import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { OUTFITS, OutfitId, VehicleType } from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail?: THREE.Group;
  suitMeshes?: THREE.Mesh[];
  accentMeshes?: THREE.Mesh[];
  tieMesh?: THREE.Mesh;
  crown?: THREE.Group;
  glasses?: THREE.Group;
  cape?: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  hpBarFill?: THREE.Mesh;
  hpBarGroup?: THREE.Group;
}

export interface VehicleRig {
  root: THREE.Group;
  bodyTilt: THREE.Group;
  wheels: THREE.Object3D[];
  headlightMeshes: THREE.Mesh[];
  type: VehicleType;
  shadowMesh: THREE.Mesh;
  riderAnchor: THREE.Vector3;
  passengerAnchor?: THREE.Vector3;
}

function makeContactShadow(tex: THREE.CanvasTexture, w: number, h: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}

function makeFloatingHpBar(width = 1.4): { group: THREE.Group; fill: THREE.Mesh } {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  const fillGeo = new THREE.PlaneGeometry(width - 0.08, 0.1);
  fillGeo.translate((width - 0.08) / 2, 0, 0);
  const fill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
  );
  fill.position.set(-(width - 0.08) / 2, 0, 0.01);
  group.add(bg, fill);
  return { group, fill };
}

export function createSheruBhai(textures: ProceduralTextures, outfitId: OutfitId = 'white_gold'): CharacterRig {
  const outfit = OUTFITS.find((o) => o.id === outfitId) || OUTFITS[0];
  const root = new THREE.Group();
  const shadowMesh = makeContactShadow(textures.contactShadow, 1.9, 1.9);
  root.add(shadowMesh);

  const body = new THREE.Group();
  body.position.y = 0;
  root.add(body);

  const suitMat = new THREE.MeshStandardMaterial({
    color: outfit.suitColor,
    roughness: 0.45,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: outfit.accentColor,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.4,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: outfit.shirtColor, roughness: 0.65 });
  const tieMat = new THREE.MeshStandardMaterial({ color: outfit.tieColor, roughness: 0.35, metalness: 0.35 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.8 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xf8f5ef, roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25, metalness: 0.4 });

  const suitMeshes: THREE.Mesh[] = [];
  const accentMeshes: THREE.Mesh[] = [];

  // Legs
  const createLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.84, 12), suitMat);
    thigh.position.y = -0.42;
    thigh.castShadow = true;
    suitMeshes.push(thigh);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.78, 0.06), accentMat);
    stripe.position.set(xOffset > 0 ? 0.14 : -0.14, -0.42, 0);
    accentMeshes.push(stripe);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.38), shoeMat);
    shoe.position.set(0, -0.84, 0.07);
    shoe.castShadow = true;

    leg.add(thigh, stripe, shoe);
    return leg;
  };
  const leftLeg = createLeg(-0.22);
  const rightLeg = createLeg(0.22);
  body.add(leftLeg, rightLeg);

  // Torso (broad billionaire silhouette)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.98, 12), suitMat);
  torso.position.y = 1.4;
  torso.scale.set(1.12, 1, 0.78);
  torso.castShadow = true;
  suitMeshes.push(torso);
  body.add(torso);

  // Inner shirt V + tie + gold chain
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.08), shirtMat);
  shirt.position.set(0, 1.56, 0.31);
  body.add(shirt);

  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 4), tieMat);
  tie.rotation.z = Math.PI;
  tie.position.set(0, 1.52, 0.36);
  body.add(tie);

  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.06), accentMat);
  lapelL.position.set(-0.18, 1.56, 0.34);
  lapelL.rotation.z = -0.22;
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.18;
  lapelR.rotation.z = 0.22;
  accentMeshes.push(lapelL, lapelR);
  body.add(lapelL, lapelR);

  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 8, 20, Math.PI), accentMat);
  goldChain.rotation.z = Math.PI;
  goldChain.rotation.x = 0.35;
  goldChain.position.set(0, 1.72, 0.29);
  accentMeshes.push(goldChain);
  body.add(goldChain);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.1, 14), darkMat);
  belt.scale.set(1.08, 1, 0.76);
  belt.position.y = 0.96;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), accentMat);
  buckle.position.set(0, 0.96, 0.28);
  accentMeshes.push(buckle);
  body.add(belt, buckle);

  // Arms
  const createArm = (xOffset: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 1.76, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.76, 10), suitMat);
    sleeve.position.y = -0.34;
    sleeve.castShadow = true;
    suitMeshes.push(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.08, 10), accentMat);
    cuff.position.y = -0.68;
    accentMeshes.push(cuff);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), furMat);
    fist.position.y = -0.8;
    fist.castShadow = true;

    arm.add(sleeve, cuff, fist);
    return arm;
  };
  const leftArm = createArm(-0.56);
  const rightArm = createArm(0.56);
  body.add(leftArm, rightArm);

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 1.0, -0.28);
  const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.7, 8), furMat);
  tailShaft.rotation.x = -1.1;
  tailShaft.position.set(0, -0.1, -0.3);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), maneMat);
  tailTuft.position.set(0, -0.25, -0.62);
  tail.add(tailShaft, tailTuft);
  body.add(tail);

  // Lion Head + Lush White Mane
  const head = new THREE.Group();
  head.position.set(0, 2.24, 0.04);
  body.add(head);

  const maneCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), maneMat);
  maneCore.scale.set(1.08, 1.15, 0.94);
  maneCore.position.set(0, 0.06, -0.1);
  maneCore.castShadow = true;
  head.add(maneCore);

  // Sculpted mane spikes ring
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 6), maneMat);
    tuft.position.set(Math.cos(angle) * 0.38, Math.sin(angle) * 0.4 + 0.06, -0.05);
    tuft.rotation.z = angle - Math.PI / 2;
    tuft.rotation.x = -0.3;
    head.add(tuft);
  }

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 14), furMat);
  face.scale.set(0.95, 1.0, 1.08);
  face.position.set(0, 0.02, 0.14);
  face.castShadow = true;
  head.add(face);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), new THREE.MeshStandardMaterial({ color: 0xf5deb3, roughness: 0.72 }));
  snout.position.set(0, -0.08, 0.4);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.09, 4), new THREE.MeshStandardMaterial({ color: 0x3b1d14, roughness: 0.4 }));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.52);
  head.add(snout, nose);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.095, 8, 8);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(-0.28, 0.34, 0.04);
  const earR = earL.clone();
  earR.position.x = 0.28;
  head.add(earL, earR);

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.12, 0.11, 0.41);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.12;
  head.add(eyeL, eyeR);

  // Cool black billionaire sunglasses
  const glasses = new THREE.Group();
  const lensGeo = new THREE.BoxGeometry(0.16, 0.095, 0.04);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x09090b, roughness: 0.08, metalness: 0.9, clearcoat: 1 });
  const lensL = new THREE.Mesh(lensGeo, lensMat);
  lensL.position.set(-0.12, 0.11, 0.45);
  const lensR = lensL.clone();
  lensR.position.x = 0.12;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.03), accentMat);
  bridge.position.set(0, 0.12, 0.455);
  glasses.add(lensL, lensR, bridge);
  head.add(glasses);

  // Royal Golden Crown (optional toggle)
  const crown = new THREE.Group();
  crown.position.set(0, 0.46, 0.08);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.12, 12), accentMat);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), accentMat);
    spike.position.set(Math.cos(a) * 0.18, 0.12, Math.sin(a) * 0.18);
    crown.add(spike);
  }
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.05),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.6, roughness: 0.15 })
  );
  gem.position.set(0, 0.04, 0.21);
  crown.add(gem);
  crown.visible = false;
  head.add(crown);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    suitMeshes,
    accentMeshes,
    tieMesh: tie,
    crown,
    glasses,
    shadowMesh,
  };
}

export function applySheruOutfit(rig: CharacterRig, outfitId: OutfitId, hasCrown: boolean, hasGlasses: boolean): void {
  const outfit = OUTFITS.find((o) => o.id === outfitId) || OUTFITS[0];
  rig.suitMeshes?.forEach((m) => {
    (m.material as THREE.MeshStandardMaterial).color.setHex(outfit.suitColor);
  });
  rig.accentMeshes?.forEach((m) => {
    (m.material as THREE.MeshStandardMaterial).color.setHex(outfit.accentColor);
  });
  if (rig.tieMesh) {
    (rig.tieMesh.material as THREE.MeshStandardMaterial).color.setHex(outfit.tieColor);
  }
  if (rig.crown) rig.crown.visible = hasCrown;
  if (rig.glasses) rig.glasses.visible = hasGlasses;
}

export function createLionessWife(textures: ProceduralTextures): CharacterRig {
  const root = new THREE.Group();
  const shadowMesh = makeContactShadow(textures.contactShadow, 1.5, 1.5);
  root.add(shadowMesh);
  const body = new THREE.Group();
  root.add(body);

  const dressMat = new THREE.MeshStandardMaterial({ color: 0xe6a86e, roughness: 0.52, metalness: 0.18 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.25, metalness: 0.85 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xe8c49a, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x7c3e20, roughness: 0.75 });

  // Flowing saree gown skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.15, 14), dressMat);
  skirt.position.y = 0.58;
  skirt.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 18), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.08;
  body.add(skirt, trim);

  // Upper blouse & dupatta drape
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.62, 12), dressMat);
  torso.position.y = 1.42;
  torso.castShadow = true;
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 16), goldMat);
  necklace.rotation.x = Math.PI / 2.2;
  necklace.position.set(0, 1.66, 0.08);
  body.add(torso, necklace);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.62, 0);
  const laMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.62, 8), furMat);
  laMesh.position.y = -0.28;
  const bangleL = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 10), goldMat);
  bangleL.rotation.x = Math.PI / 2;
  bangleL.position.y = -0.46;
  leftArm.add(laMesh, bangleL);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.62, 0);
  const raMesh = laMesh.clone();
  const bangleR = bangleL.clone();
  rightArm.add(raMesh, bangleR);
  body.add(leftArm, rightArm);

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  const head = new THREE.Group();
  head.position.set(0, 1.98, 0.02);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), furMat);
  face.castShadow = true;
  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), hairMat);
  hairBun.position.set(0, 0.16, -0.1);
  hairBun.scale.set(1.15, 0.9, 1.0);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0xf7e3c9, roughness: 0.72 }));
  snout.position.set(0, -0.06, 0.22);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshStandardMaterial({ color: 0x451a1a, roughness: 0.4 }));
  nose.position.set(0, -0.02, 0.31);
  const eyeGeo = new THREE.SphereGeometry(0.034, 8, 8);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.09, 0.06, 0.22);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  const earringL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), goldMat);
  earringL.position.set(-0.26, -0.02, 0);
  const earringR = earringL.clone();
  earringR.position.x = 0.26;
  head.add(face, hairBun, snout, nose, eyeL, eyeR, earringL, earringR);
  body.add(head);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, shadowMesh };
}

export function createLionCub(textures: ProceduralTextures): CharacterRig {
  const rig = createSheruBhai(textures, 'white_gold');
  rig.root.scale.setScalar(0.52);
  if (rig.glasses) rig.glasses.visible = false;
  if (rig.crown) rig.crown.visible = false;
  return rig;
}

export function createDoomsdayBoss(textures: ProceduralTextures): CharacterRig {
  const root = new THREE.Group();
  const shadowMesh = makeContactShadow(textures.contactShadow, 3.0, 3.0);
  root.add(shadowMesh);

  const body = new THREE.Group();
  root.add(body);

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, metalness: 0.05 });
  const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.82 });
  const steelMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.92, clearcoat: 0.35 });
  const darkArmorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.78 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Heavy Armored Legs
  const makeLeg = (x: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, 1.15, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 1.0, 10), darkArmorMat);
    thigh.position.y = -0.5;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.3), steelMat);
    knee.position.set(0, -0.52, 0.12);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.52), steelMat);
    boot.position.set(0, -1.02, 0.08);
    boot.castShadow = true;
    leg.add(thigh, knee, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.32);
  const rightLeg = makeLeg(0.32);
  body.add(leftLeg, rightLeg);

  // Imposing Tunic & Armored Torso
  const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 1.32, 12), cloakMat);
  tunic.scale.set(1.15, 1, 0.85);
  tunic.position.y = 1.72;
  tunic.castShadow = true;
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.56), darkArmorMat);
  chestPlate.position.set(0, 1.9, 0.14);
  chestPlate.castShadow = true;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), glowMat);
  core.position.set(0, 1.94, 0.44);
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), steelMat);
  shoulderL.position.set(-0.68, 2.26, 0);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 0.68;
  body.add(tunic, chestPlate, core, shoulderL, shoulderR);

  // Flowing Green Cape
  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 2.25, 0.08),
    darkGreenMat
  );
  cape.position.set(0, 1.4, -0.45);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  body.add(cape);

  // Armored Arms + Glowing Gauntlets
  const makeArm = (x: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(x, 2.18, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.92, 10), darkGreenMat);
    upper.position.y = -0.4;
    upper.castShadow = true;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.36), steelMat);
    gauntlet.position.y = -0.9;
    gauntlet.castShadow = true;
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.14), glowMat);
    knuckle.position.set(0, -1.06, 0.16);
    arm.add(upper, gauntlet, knuckle);
    return arm;
  };
  const leftArm = makeArm(-0.78);
  const rightArm = makeArm(0.78);
  body.add(leftArm, rightArm);

  // Iconic Hooded Metallic Silver Mask Head
  const head = new THREE.Group();
  head.position.set(0, 2.75, 0.05);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.88, 12), cloakMat);
  hood.position.set(0, 0.08, -0.04);
  hood.castShadow = true;
  const hoodTop = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), cloakMat);
  hoodTop.position.set(0, 0.44, -0.05);

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.48), steelMat);
  mask.position.set(0, 0.02, 0.18);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.24), darkArmorMat);
  brow.position.set(0, 0.18, 0.36);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), darkArmorMat);
  jaw.position.set(0, -0.22, 0.32);

  const eyeGeo = new THREE.BoxGeometry(0.14, 0.075, 0.05);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.14, 0.08, 0.43);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  head.add(hood, hoodTop, mask, brow, jaw, eyeL, eyeR);
  body.add(head);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, cape, shadowMesh };
}

export function createGuardEnemy(textures: ProceduralTextures, isHeavy = false): CharacterRig {
  const root = new THREE.Group();
  const s = isHeavy ? 1.18 : 1.0;
  root.scale.setScalar(s);
  const shadowMesh = makeContactShadow(textures.contactShadow, 1.5, 1.5);
  root.add(shadowMesh);

  const body = new THREE.Group();
  root.add(body);

  const armorMat = new THREE.MeshStandardMaterial({
    color: isHeavy ? 0x1e293b : 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isHeavy ? 0x22c55e : 0x15803d,
    roughness: 0.35,
    metalness: 0.3,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: isHeavy ? 0xef4444 : 0x4ade80,
    emissive: isHeavy ? 0xdc2626 : 0x16a34a,
    emissiveIntensity: 1.5,
  });

  const makeLeg = (x: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.85, 0);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.82, 8), armorMat);
    l.position.y = -0.41;
    l.castShadow = true;
    leg.add(l);
    return leg;
  };
  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.42), armorMat);
  torso.position.y = 1.3;
  torso.castShadow = true;
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.46), trimMat);
  chestBand.position.y = 1.48;
  body.add(torso, chestBand);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.62, 0);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.68, 8), armorMat);
  armL.position.y = -0.32;
  leftArm.add(armL);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.62, 0);
  const armR = armL.clone();
  const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 6), visorMat);
  baton.rotation.x = Math.PI / 2.2;
  baton.position.set(0, -0.62, 0.25);
  rightArm.add(armR, baton);
  body.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 2.02, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), armorMat);
  helmet.castShadow = true;
  const ears = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), armorMat);
  ears.position.set(-0.18, 0.26, 0);
  const earR = ears.clone();
  earR.position.x = 0.18;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.16), visorMat);
  visor.position.set(0, 0.02, 0.22);
  head.add(helmet, ears, earR, visor);
  body.add(head);

  const { group: hpBarGroup, fill: hpBarFill } = makeFloatingHpBar(1.3);
  hpBarGroup.position.set(0, 2.65, 0);
  root.add(hpBarGroup);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, shadowMesh, hpBarGroup, hpBarFill };
}

export function createVehicle(type: VehicleType, textures: ProceduralTextures): VehicleRig {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);
  const wheels: THREE.Object3D[] = [];
  const headlightMeshes: THREE.Mesh[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.92 });
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.15, metalness: 0.96, clearcoat: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.5,
    clearcoat: 1,
    transparent: true,
    opacity: 0.72,
  });

  const makeWheel = (radius: number, width: number, x: number, y: number, z: number): THREE.Group => {
    const w = new THREE.Group();
    w.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    w.add(tire, rim);
    bodyTilt.add(w);
    wheels.push(w);
    return w;
  };

  if (type === 'royal_bike') {
    const shadowMesh = makeContactShadow(textures.contactShadow, 1.5, 3.0);
    root.add(shadowMesh);

    makeWheel(0.46, 0.22, 0, 0.46, 1.08);
    makeWheel(0.46, 0.24, 0, 0.46, -1.04);

    // Engine & chassis frame
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.92), chromeMat);
    engine.position.set(0, 0.68, -0.05);
    engine.castShadow = true;
    bodyTilt.add(engine);

    // Blue ROYAL Tank with custom decal
    const tankMat = new THREE.MeshPhysicalMaterial({
      map: textures.royalTank,
      roughness: 0.22,
      metalness: 0.68,
      clearcoat: 0.95,
    });
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.98), tankMat);
    tank.position.set(0, 1.06, 0.24);
    tank.castShadow = true;
    bodyTilt.add(tank);

    // Seat
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 1.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    seat.position.set(0, 0.94, -0.62);
    bodyTilt.add(seat);

    // Front forks & handlebar
    const forkGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8);
    const forkL = new THREE.Mesh(forkGeo, chromeMat);
    forkL.position.set(-0.18, 0.9, 0.92);
    forkL.rotation.x = -0.35;
    const forkR = forkL.clone();
    forkR.position.x = 0.18;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.06, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.42, 0.66);
    bodyTilt.add(forkL, forkR, bar);

    // Round classic headlight
    const headHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.18, 12), chromeMat);
    headHousing.rotation.x = Math.PI / 2;
    headHousing.position.set(0, 1.18, 1.0);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), lampMat);
    lamp.position.set(0, 1.18, 1.1);
    headlightMeshes.push(lamp);
    bodyTilt.add(headHousing, lamp);

    // Exhaust pipe
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 1.4, 8), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0.32, 0.42, -0.45);
    bodyTilt.add(pipe);

    return {
      root,
      bodyTilt,
      wheels,
      headlightMeshes,
      type,
      shadowMesh,
      riderAnchor: new THREE.Vector3(0, 0.28, -0.25),
      passengerAnchor: new THREE.Vector3(0, 0.34, -0.85),
    };
  }

  if (type === 'supercar') {
    const shadowMesh = makeContactShadow(textures.contactShadow, 3.2, 5.4);
    root.add(shadowMesh);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.18,
      metalness: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    makeWheel(0.42, 0.34, -1.08, 0.42, 1.45);
    makeWheel(0.42, 0.34, 1.08, 0.42, 1.45);
    makeWheel(0.45, 0.38, -1.08, 0.45, -1.4);
    makeWheel(0.45, 0.38, 1.08, 0.45, -1.4);

    // Low wedge chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 4.7), paintMat);
    lower.position.y = 0.62;
    lower.castShadow = true;
    lower.receiveShadow = true;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 1.8), paintMat);
    hood.position.set(0, 0.88, 1.2);
    hood.rotation.x = 0.14;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.54, 1.9), glassMat);
    cabin.position.set(0, 1.18, -0.15);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 1.25), paintMat);
    roof.position.set(0, 1.46, -0.22);

    // Rear spoiler wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.48), tireMat);
    wing.position.set(0, 1.28, -2.18);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.2), tireMat);
    strutL.position.set(-0.65, 1.08, -2.12);
    const strutR = strutL.clone();
    strutR.position.x = 0.65;

    // LED headlights & taillights
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), lampMat);
    hlL.position.set(-0.72, 0.72, 2.34);
    const hlR = hlL.clone();
    hlR.position.x = 0.72;
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.08), tailMat);
    tl.position.set(0, 0.76, -2.35);
    headlightMeshes.push(hlL, hlR);

    bodyTilt.add(lower, hood, cabin, roof, wing, strutL, strutR, hlL, hlR, tl);
    return {
      root,
      bodyTilt,
      wheels,
      headlightMeshes,
      type,
      shadowMesh,
      riderAnchor: new THREE.Vector3(-0.35, 0.0, -0.1),
    };
  }

  if (type === 'convertible') {
    const shadowMesh = makeContactShadow(textures.contactShadow, 3.2, 5.5);
    root.add(shadowMesh);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.28,
      clearcoat: 1.0,
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });

    makeWheel(0.44, 0.32, -1.08, 0.44, 1.48);
    makeWheel(0.44, 0.32, 1.08, 0.44, 1.48);
    makeWheel(0.44, 0.32, -1.08, 0.44, -1.42);
    makeWheel(0.44, 0.32, 1.08, 0.44, -1.42);

    const bodyBox = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.86, 4.85), paintMat);
    bodyBox.position.y = 0.8;
    bodyBox.castShadow = true;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.12), chromeMat);
    grille.position.set(0, 0.76, 2.43);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.54, 0.08), glassMat);
    windshield.position.set(0, 1.45, 0.72);
    windshield.rotation.x = -0.45;
    const interior = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.32, 2.0), leatherMat);
    interior.position.set(0, 1.15, -0.35);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), lampMat);
    hlL.position.set(-0.78, 0.88, 2.43);
    const hlR = hlL.clone();
    hlR.position.x = 0.78;
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.08), tailMat);
    tl.position.set(0, 0.88, -2.42);
    headlightMeshes.push(hlL, hlR);

    bodyTilt.add(bodyBox, grille, windshield, interior, hlL, hlR, tl);
    return {
      root,
      bodyTilt,
      wheels,
      headlightMeshes,
      type,
      shadowMesh,
      riderAnchor: new THREE.Vector3(-0.35, 0.2, -0.15),
    };
  }

  // Indian Green-and-Yellow Auto-Rickshaw
  const shadowMesh = makeContactShadow(textures.contactShadow, 2.3, 3.6);
  root.add(shadowMesh);
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.12 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.08 });

  makeWheel(0.32, 0.22, 0, 0.32, 1.15);
  makeWheel(0.34, 0.24, -0.78, 0.34, -0.82);
  makeWheel(0.34, 0.24, 0.78, 0.34, -0.82);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.82, 2.5), greenMat);
  lower.position.set(0, 0.74, -0.05);
  lower.castShadow = true;
  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.92, 0.75), yellowMat);
  frontNose.position.set(0, 0.84, 1.05);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.26, 2.7), yellowMat);
  canopy.position.set(0, 2.02, 0.05);
  canopy.castShadow = true;
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.08), glassMat);
  ws.position.set(0, 1.56, 1.32);

  const pGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6);
  const p1 = new THREE.Mesh(pGeo, tireMat);
  p1.position.set(-0.7, 1.56, -1.1);
  const p2 = p1.clone();
  p2.position.x = 0.7;
  const p3 = p1.clone();
  p3.position.set(-0.68, 1.56, 1.24);
  const p4 = p3.clone();
  p4.position.x = 0.68;

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lampMat);
  lamp.position.set(0, 0.84, 1.46);
  headlightMeshes.push(lamp);

  bodyTilt.add(lower, frontNose, canopy, ws, p1, p2, p3, p4, lamp);
  return {
    root,
    bodyTilt,
    wheels,
    headlightMeshes,
    type,
    shadowMesh,
    riderAnchor: new THREE.Vector3(0, 0.25, 0.1),
  };
}

export function createDollarPickup(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const billMat = new THREE.MeshStandardMaterial({
    map: textures.dollarBill,
    emissive: 0x16a34a,
    emissiveIntensity: 0.28,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  const bill = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.06), billMat);
  bill.position.y = 1.05;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.045, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 })
  );
  ring.position.y = 1.05;
  g.add(bill, ring);
  return g;
}

export function createHealthPickup(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.24), mat);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.24), mat);
  v.position.y = 1.05;
  h.position.y = 1.05;
  g.add(v, h);
  return g;
}
