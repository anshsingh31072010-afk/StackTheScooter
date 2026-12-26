import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { RankId } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloakMesh: THREE.Mesh;
  furCollar: THREE.Group;
  swordGroup: THREE.Group;
  shieldGroup: THREE.Group;
  pauldrons: THREE.Group;
  helmGroup: THREE.Group;
  crownGroup: THREE.Group;
  tassets: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial;
  secondaryMat: THREE.MeshStandardMaterial;
  cloakMat: THREE.MeshStandardMaterial;
  bladeMat: THREE.MeshStandardMaterial;
  guardMat: THREE.MeshStandardMaterial;
  shadowDisc: THREE.Mesh;
  animTime: number;
  attackProgress: number;
  hitFlash: number;
  isDead: boolean;
  deathProgress: number;
}

export interface CharacterBuildOptions {
  tunicColor: number;
  cloakColor?: number;
  hairColor?: number;
  skinColor?: number;
  armorTier?: number; // 0=cloth, 1=chainmail/leather, 2=steel plate, 3=gilded knight, 4=royal/duke lord
  hasWeapon?: boolean;
  hasShield?: boolean;
  isKing?: boolean;
  scale?: number;
  isBearded?: boolean;
  isWoman?: boolean;
  roleVariant?: 'player' | 'elder' | 'smith' | 'bailiff' | 'captain' | 'lady' | 'lord' | 'chancellor' | 'duke' | 'smuggler' | 'enemy';
  textures: ProceduralTextureSet;
}

const SKIN_DEFAULT = 0xd6ad8d;
const BOOT_COLOR = 0x2a1d14;
const IRON_COLOR = 0x9aa4af;
const DARK_IRON = 0x3b4048;
const GOLD_COLOR = 0xd1ab4f;

// Sculpted double-edged medieval sword blade via ExtrudeGeometry
function createSwordBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.036, 0);
  shape.lineTo(0.036, 0);
  shape.lineTo(0.025, 0.88);
  shape.lineTo(0, 1.08);
  shape.lineTo(-0.025, 0.88);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0.14, -0.007);
  return geo;
}

// Sculpted curved medieval heater/kite shield via ExtrudeGeometry
function createHeaterShieldGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0.34);
  s.lineTo(0.24, 0.34);
  s.quadraticCurveTo(0.26, 0.02, 0.18, -0.18);
  s.quadraticCurveTo(0.08, -0.34, 0, -0.42);
  s.quadraticCurveTo(-0.08, -0.34, -0.18, -0.18);
  s.quadraticCurveTo(-0.26, 0.02, -0.24, 0.34);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  // Slight gentle wrap curve along X so it cradles the forearm naturally
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setZ(i, z - x * x * 1.1);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sculpted anatomical torso via LatheGeometry
function createTorsoLathe(isWoman: boolean): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = isWoman
    ? [
        new THREE.Vector2(0.01, -0.16),
        new THREE.Vector2(0.18, -0.12),
        new THREE.Vector2(0.16, 0.04),
        new THREE.Vector2(0.22, 0.22),
        new THREE.Vector2(0.25, 0.38),
        new THREE.Vector2(0.19, 0.5),
        new THREE.Vector2(0.09, 0.55),
      ]
    : [
        new THREE.Vector2(0.01, -0.14),
        new THREE.Vector2(0.22, -0.1),
        new THREE.Vector2(0.21, 0.04),
        new THREE.Vector2(0.265, 0.22),
        new THREE.Vector2(0.31, 0.38),
        new THREE.Vector2(0.28, 0.5),
        new THREE.Vector2(0.11, 0.56),
      ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.06, 1.0, 0.72); // realistic oval human cross-section
  return geo;
}

// Sculpted skirt / surcoat / gown
function createSurcoatLathe(isWoman: boolean, isLongRobe: boolean): THREE.BufferGeometry {
  const h = isWoman || isLongRobe ? -0.78 : -0.44;
  const rBot = isWoman ? 0.44 : isLongRobe ? 0.36 : 0.31;
  const pts = [
    new THREE.Vector2(rBot, h),
    new THREE.Vector2(THREE.MathUtils.lerp(rBot, 0.22, 0.45), h * 0.55),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, 0.08),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.05, 1.0, isWoman ? 0.92 : 0.76);
  return geo;
}

// Sculpted helmet (sallet / barbute shape)
function createHelmGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.205, -0.02),
    new THREE.Vector2(0.215, 0.08),
    new THREE.Vector2(0.21, 0.2),
    new THREE.Vector2(0.175, 0.3),
    new THREE.Vector2(0.11, 0.36),
    new THREE.Vector2(0.01, 0.385),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(0.95, 1.0, 1.08);
  return geo;
}

export function buildCharacterRig(opts: CharacterBuildOptions): CharacterRig {
  const {
    tunicColor,
    cloakColor = 0x1d2d47,
    hairColor = 0x3b2a1e,
    skinColor = SKIN_DEFAULT,
    armorTier = 0,
    hasWeapon = true,
    hasShield = false,
    isKing = false,
    scale = 1,
    isBearded = false,
    isWoman = false,
    roleVariant = 'player',
    textures,
  } = opts;

  const isLongRobe = roleVariant === 'elder' || roleVariant === 'chancellor';
  const isDuke = roleVariant === 'duke';
  const isSmith = roleVariant === 'smith';

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.9;
  root.add(bodyGroup);

  const torsoMat = new THREE.MeshStandardMaterial({
    color: tunicColor,
    bumpMap: armorTier === 1 ? textures.chainmailBump : armorTier === 0 ? textures.fabricBump : undefined,
    bumpScale: armorTier === 1 ? 0.08 : 0.025,
    map: armorTier === 1 ? textures.chainmailAlbedo : undefined,
    roughness: armorTier >= 2 ? 0.28 : armorTier === 1 ? 0.45 : 0.82,
    metalness: armorTier >= 2 ? 0.78 : armorTier === 1 ? 0.55 : 0.04,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: isDuke ? DARK_IRON : 0x453528,
    map: textures.leatherAlbedo,
    roughness: isDuke ? 0.34 : 0.78,
    metalness: isDuke ? 0.76 : 0.08,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: BOOT_COLOR,
    map: textures.leatherAlbedo,
    roughness: 0.78,
    metalness: 0.06,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.66,
    metalness: 0.0,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.86,
    metalness: 0.02,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: isDuke ? DARK_IRON : IRON_COLOR,
    roughness: 0.24,
    metalness: 0.9,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: GOLD_COLOR,
    roughness: 0.22,
    metalness: 0.94,
  });

  const cloakMat = new THREE.MeshStandardMaterial({
    color: cloakColor,
    bumpMap: textures.fabricBump,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    roughness: 0.16,
    metalness: 0.96,
  });

  const guardMat = armorTier >= 3 || isKing ? goldMat : steelMat;

  const ermineMat = new THREE.MeshStandardMaterial({
    color: 0xefe9dc,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Ground contact shadow
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 1.32),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.035;
  root.add(shadowDisc);

  // ── LEGS (Anatomical thigh, knee cop, tapered calf, cuffed boot) ──
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.84, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.092, 0.44, 12),
      armorTier >= 2 ? steelMat : secondaryMat
    );
    thigh.scale.set(0.95, 1, 1.05);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    // Knee cop (poleyn) for armored fighters
    if (armorTier >= 2) {
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), armorTier >= 3 ? goldMat : steelMat);
      knee.position.set(0, -0.43, 0.055);
      knee.scale.set(0.95, 0.9, 0.72);
      leg.add(knee);
    }

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.072, 0.42, 12),
      armorTier >= 2 ? steelMat : bootMat
    );
    shin.position.y = -0.62;
    shin.castShadow = true;
    leg.add(shin);

    // Folded boot cuff
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 6, 12), bootMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.46;
    leg.add(cuff);

    // Sculpted rounded boot foot
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 6, 10), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.05, 1.0, 0.72);
    foot.position.set(0, -0.8, 0.065);
    foot.castShadow = true;
    leg.add(foot);

    return leg;
  };
  const leftLeg = makeLeg(-0.145);
  const rightLeg = makeLeg(0.145);
  root.add(leftLeg, rightLeg);

  // ── TORSO (Sculpted LatheGeometry Cuirass / Gown) ──
  const torso = new THREE.Mesh(createTorsoLathe(isWoman), torsoMat);
  torso.position.y = 0.02;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Surcoat / Dress / Robe
  const surcoat = new THREE.Mesh(
    createSurcoatLathe(isWoman, isLongRobe),
    isWoman || isLongRobe ? torsoMat : secondaryMat
  );
  surcoat.position.y = 0.0;
  surcoat.castShadow = true;
  surcoat.receiveShadow = true;
  bodyGroup.add(surcoat);

  // Blacksmith heavy leather apron
  if (isSmith) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.06), bootMat);
    apron.position.set(0, -0.08, 0.21);
    apron.rotation.x = -0.05;
    apron.castShadow = true;
    bodyGroup.add(apron);
  }

  // Gorget collar & neck trim
  const gorget = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.036, 8, 16),
    armorTier >= 2 ? (armorTier >= 3 ? goldMat : steelMat) : secondaryMat
  );
  gorget.rotation.x = Math.PI / 2 + 0.12;
  gorget.scale.set(1.06, 0.88, 1);
  gorget.position.set(0, 0.55, 0.01);
  bodyGroup.add(gorget);

  // Chancellor gold chain of office
  if (roleVariant === 'chancellor') {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 20), goldMat);
    chain.rotation.x = Math.PI / 2 + 0.42;
    chain.position.set(0, 0.44, 0.1);
    bodyGroup.add(chain);
    const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.052), goldMat);
    medallion.position.set(0, 0.3, 0.25);
    bodyGroup.add(medallion);
  }

  // Leather belt with ornate buckle & side pouch
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.032, 8, 18), bootMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.78, 1);
  belt.position.set(0, 0.03, 0);
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.045), goldMat);
  buckle.position.set(0, 0.03, 0.2);
  bodyGroup.add(buckle);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.07), bootMat);
  pouch.position.set(0.23, -0.04, 0.08);
  bodyGroup.add(pouch);

  // Tassets (armored hip plates for knights/barons/kings)
  const tassets = new THREE.Group();
  [-0.22, 0.22].forEach((tx, idx) => {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.038),
      armorTier >= 3 ? goldMat : steelMat
    );
    plate.position.set(tx, -0.1, 0.15);
    plate.rotation.y = idx === 0 ? 0.55 : -0.55;
    plate.rotation.x = -0.14;
    plate.castShadow = true;
    tassets.add(plate);
  });
  tassets.visible = armorTier >= 2;
  bodyGroup.add(tassets);

  // Curved flowing cape / cloak with ermine fur collar
  const cloakShape = new THREE.Shape();
  cloakShape.moveTo(-0.32, 0);
  cloakShape.lineTo(0.32, 0);
  cloakShape.quadraticCurveTo(0.46, -0.55, 0.5, -1.16);
  cloakShape.quadraticCurveTo(0, -1.24, -0.5, -1.16);
  cloakShape.quadraticCurveTo(-0.46, -0.55, -0.32, 0);
  const cloakGeo = new THREE.ShapeGeometry(cloakShape, 8);
  const cPos = cloakGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    cPos.setZ(i, Math.cos(x * 7.5) * 0.04 - Math.abs(y) * 0.06);
  }
  cloakGeo.computeVertexNormals();
  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.set(0, 0.54, -0.18);
  cloakMesh.rotation.x = 0.16;
  cloakMesh.castShadow = true;
  cloakMesh.visible = armorTier >= 1 || isLongRobe || isKing || roleVariant === 'lady';
  bodyGroup.add(cloakMesh);

  // Fur / Ermine mantle collar (Baron / Protector / King / Lord / Chancellor)
  const furCollar = new THREE.Group();
  const collarTorus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.072, 10, 20), ermineMat);
  collarTorus.rotation.x = Math.PI / 2 + 0.08;
  collarTorus.scale.set(1.18, 0.85, 0.85);
  collarTorus.position.set(0, 0.54, -0.02);
  collarTorus.castShadow = true;
  furCollar.add(collarTorus);
  [-0.22, 0.22].forEach((cx) => {
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat);
    clasp.position.set(cx, 0.51, 0.16);
    furCollar.add(clasp);
  });
  furCollar.visible = armorTier >= 3 || isKing || roleVariant === 'lord';
  bodyGroup.add(furCollar);

  // Sculpted layered shoulder Pauldrons
  const pauldrons = new THREE.Group();
  [-0.36, 0.36].forEach((px, idx) => {
    const side = idx === 0 ? -1 : 1;
    const main = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      armorTier >= 3 && !isDuke ? goldMat : steelMat
    );
    main.position.set(px, 0.46, 0);
    main.scale.set(1.12, 0.88, 1.12);
    main.rotation.z = side * -0.24;
    main.castShadow = true;
    pauldrons.add(main);

    const lowerRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.022, 6, 14),
      armorTier >= 3 ? goldMat : steelMat
    );
    lowerRim.rotation.x = Math.PI / 2;
    lowerRim.rotation.y = side * 0.28;
    lowerRim.position.set(px + side * 0.02, 0.39, 0);
    pauldrons.add(lowerRim);
  });
  pauldrons.visible = armorTier >= 2;
  bodyGroup.add(pauldrons);

  // ── HEAD (Sculpted oval cranium, jawline, nose, ears, hair, beard) ──
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.6, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.14, 10), skinMat);
  neck.position.y = 0.01;
  headGroup.add(neck);

  // Cranium + tapered jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), skinMat);
  head.position.y = 0.19;
  head.scale.set(0.88, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.075, 0.1, 10), skinMat);
  jaw.position.set(0, 0.095, 0.045);
  jaw.scale.set(0.95, 1, 0.9);
  headGroup.add(jaw);

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 5), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.175, 0.172);
  headGroup.add(nose);

  // Ears
  [-0.145, 0.145].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), skinMat);
    ear.scale.set(0.5, 1.1, 0.75);
    ear.position.set(ex, 0.185, -0.01);
    headGroup.add(ear);
  });

  // Eyes & Brows
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1814, roughness: 0.25 });
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 });
  [-0.056, 0.056].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    eye.position.set(ex, 0.205, 0.152);
    headGroup.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.016), browMat);
    brow.position.set(ex, 0.232, 0.155);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGroup.add(brow);
  });

  // Layered realistic hair volume
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairTop.scale.set(0.92, 1.02, 1.02);
  hairTop.position.set(0, 0.21, -0.018);
  hairTop.rotation.x = -0.22;
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  // Back hair flow / lady braid
  const hairBack = new THREE.Mesh(
    isWoman ? new THREE.CylinderGeometry(0.055, 0.03, 0.42, 8) : new THREE.BoxGeometry(0.24, 0.16, 0.12),
    hairMat
  );
  hairBack.position.set(0, isWoman ? 0.04 : 0.14, -0.145);
  hairBack.rotation.x = 0.22;
  headGroup.add(hairBack);

  // Lady gold circlet
  if (isWoman) {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 20), goldMat);
    circlet.rotation.x = Math.PI / 2 - 0.12;
    circlet.position.set(0, 0.275, 0.005);
    headGroup.add(circlet);
  }

  // Sculpted beard & mustache
  if (isBearded) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hairMat);
    beard.scale.set(0.96, 1.25, 0.72);
    beard.position.set(0, 0.085, 0.095);
    headGroup.add(beard);
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.04), hairMat);
    mustache.position.set(0, 0.132, 0.155);
    headGroup.add(mustache);
  }

  // Sculpted Knight Sallet / Barbute Helmet with crest plume
  const helmGroup = new THREE.Group();
  const helmShell = new THREE.Mesh(createHelmGeometry(), steelMat);
  helmShell.position.set(0, 0.09, -0.01);
  helmShell.castShadow = true;
  helmGroup.add(helmShell);
  const helmTrim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 8, 18), goldMat);
  helmTrim.rotation.x = Math.PI / 2;
  helmTrim.scale.set(0.95, 1.05, 1);
  helmTrim.position.set(0, 0.19, 0);
  helmGroup.add(helmTrim);
  const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.035), isDuke ? goldMat : steelMat);
  visorBar.position.set(0, 0.17, 0.195);
  helmGroup.add(visorBar);

  // Flowing helmet plume crest
  const plumeMat = new THREE.MeshStandardMaterial({
    color: isDuke ? 0x6e1313 : 0x8a2422,
    roughness: 0.85,
  });
  const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 8), plumeMat);
  plume.rotation.x = Math.PI * 0.42;
  plume.position.set(0, 0.43, -0.09);
  helmGroup.add(plume);

  // Winged horns for Duke Morrick boss silhouette
  if (isDuke) {
    [-0.18, 0.18].forEach((hx, i) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 6), goldMat);
      horn.position.set(hx, 0.34, 0);
      horn.rotation.z = i === 0 ? 0.55 : -0.55;
      helmGroup.add(horn);
    });
  }
  helmGroup.visible = armorTier >= 2 && !isKing && !isWoman && roleVariant !== 'elder' && roleVariant !== 'chancellor';
  headGroup.add(helmGroup);

  // Royal Arched Filigree Crown (with velvet cap & gems)
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.32, 0);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 8, 24), goldMat);
  band.rotation.x = Math.PI / 2;
  crownGroup.add(band);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x7d191f, roughness: 0.88 })
  );
  cap.position.y = -0.01;
  crownGroup.add(cap);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 5), goldMat);
    pt.position.set(Math.sin(a) * 0.165, 0.068, Math.cos(a) * 0.165);
    crownGroup.add(pt);
    if (i % 2 === 0) {
      const jewel = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.022),
        new THREE.MeshStandardMaterial({
          color: i % 4 === 0 ? 0xb52121 : 0x26549c,
          roughness: 0.12,
          metalness: 0.35,
        })
      );
      jewel.position.set(Math.sin(a) * 0.188, 0.004, Math.cos(a) * 0.188);
      crownGroup.add(jewel);
    }
  }
  const crownOrb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), goldMat);
  crownOrb.position.y = 0.155;
  crownGroup.add(crownOrb);
  crownGroup.visible = isKing;
  headGroup.add(crownGroup);

  // ── ARMS (Upper arm, elbow joint, forearm bracer, gauntlet hand) ──
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 0.45, 0);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.072, 0.3, 10),
      armorTier >= 2 ? steelMat : torsoMat
    );
    upper.position.y = -0.14;
    upper.castShadow = true;
    arm.add(upper);

    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.074, 8, 8),
      armorTier >= 2 ? steelMat : secondaryMat
    );
    elbow.position.y = -0.29;
    arm.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.06, 0.28, 10),
      armorTier >= 2 ? steelMat : secondaryMat
    );
    forearm.position.y = -0.43;
    forearm.castShadow = true;
    arm.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 10, 8),
      armorTier >= 2 ? steelMat : skinMat
    );
    hand.position.y = -0.58;
    arm.add(hand);

    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // ── SCULPTED LONGSWORD ──
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.58, 0.05);
  swordGroup.rotation.x = Math.PI * 0.4;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.24, 10), bootMat);
  swordGroup.add(grip);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.044), guardMat);
  pommel.position.y = -0.135;
  swordGroup.add(pommel);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.048), guardMat);
  guard.position.y = 0.125;
  swordGroup.add(guard);
  // Quillon end-caps
  [-0.17, 0.17].forEach((qx) => {
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), guardMat);
    q.position.set(qx, 0.125, 0);
    swordGroup.add(q);
  });
  const blade = new THREE.Mesh(createSwordBladeGeometry(), bladeMat);
  blade.castShadow = true;
  swordGroup.add(blade);
  swordGroup.visible = hasWeapon;
  rightArm.add(swordGroup);

  // Role props: Elder's gnarled walking staff / Blacksmith's hammer
  if (roleVariant === 'elder') {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.036, 2.05, 8),
      new THREE.MeshStandardMaterial({ map: textures.barkAlbedo, roughness: 0.94 })
    );
    staff.position.set(0, -0.25, 0.16);
    staff.castShadow = true;
    rightArm.add(staff);
  }
  if (isSmith) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), bootMat);
    handle.position.set(0, -0.58, 0.16);
    handle.rotation.x = Math.PI * 0.44;
    const headM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.24), steelMat);
    headM.position.set(0, 0.3, 0);
    handle.add(headM);
    rightArm.add(handle);
  }

  // ── SCULPTED CURVED HEATER SHIELD ──
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.08, -0.34, 0.2);
  shieldGroup.rotation.y = -0.22;
  const shieldMesh = new THREE.Mesh(
    createHeaterShieldGeometry(),
    new THREE.MeshStandardMaterial({
      map: textures.shieldCrest,
      roughness: 0.42,
      metalness: 0.28,
    })
  );
  shieldMesh.castShadow = true;
  shieldGroup.add(shieldMesh);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), goldMat);
  boss.scale.set(1, 1, 0.42);
  boss.position.set(0, 0.04, 0.042);
  shieldGroup.add(boss);
  shieldGroup.visible = hasShield;
  leftArm.add(shieldGroup);

  root.scale.setScalar(scale);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cloakMesh,
    furCollar,
    swordGroup,
    shieldGroup,
    pauldrons,
    helmGroup,
    crownGroup,
    tassets,
    torsoMat,
    secondaryMat,
    cloakMat,
    bladeMat,
    guardMat,
    shadowDisc,
    animTime: Math.random() * 10,
    attackProgress: 0,
    hitFlash: 0,
    isDead: false,
    deathProgress: 0,
  };
}

export function applyRankAppearanceToPlayer(rig: CharacterRig, rank: RankId, weaponTier: number) {
  rig.swordGroup.visible = weaponTier > 0;
  rig.shieldGroup.visible = weaponTier > 0;

  switch (rank) {
    case RankId.Freeman:
      rig.torsoMat.color.setHex(0x6e5b42);
      rig.torsoMat.roughness = 0.86;
      rig.torsoMat.metalness = 0.04;
      rig.secondaryMat.color.setHex(0x473626);
      rig.cloakMesh.visible = false;
      rig.furCollar.visible = false;
      rig.pauldrons.visible = false;
      rig.tassets.visible = false;
      rig.helmGroup.visible = false;
      rig.crownGroup.visible = false;
      rig.bladeMat.color.setHex(0xb8c0c9);
      break;
    case RankId.Squire:
      rig.torsoMat.color.setHex(0x2d486e);
      rig.torsoMat.roughness = 0.46;
      rig.torsoMat.metalness = 0.48;
      rig.cloakMesh.visible = true;
      rig.cloakMat.color.setHex(0x1e324d);
      rig.furCollar.visible = false;
      rig.pauldrons.visible = false;
      rig.tassets.visible = false;
      rig.helmGroup.visible = false;
      rig.crownGroup.visible = false;
      rig.bladeMat.color.setHex(0xcbd3dc);
      break;
    case RankId.Knight:
      rig.torsoMat.color.setHex(0x9aa6b3);
      rig.torsoMat.roughness = 0.24;
      rig.torsoMat.metalness = 0.86;
      rig.cloakMesh.visible = true;
      rig.cloakMat.color.setHex(0x1a3254);
      rig.furCollar.visible = false;
      rig.pauldrons.visible = true;
      rig.tassets.visible = true;
      rig.helmGroup.visible = true;
      rig.crownGroup.visible = false;
      rig.bladeMat.color.setHex(0xdee5ec);
      break;
    case RankId.Baron:
      rig.torsoMat.color.setHex(0x702427);
      rig.torsoMat.roughness = 0.32;
      rig.torsoMat.metalness = 0.65;
      rig.cloakMesh.visible = true;
      rig.cloakMat.color.setHex(0x6e1a1d);
      rig.furCollar.visible = true;
      rig.pauldrons.visible = true;
      rig.tassets.visible = true;
      rig.helmGroup.visible = true;
      rig.crownGroup.visible = false;
      rig.bladeMat.color.setHex(0xe8ecf0);
      break;
    case RankId.Protector:
      rig.torsoMat.color.setHex(0x243652);
      rig.torsoMat.roughness = 0.26;
      rig.torsoMat.metalness = 0.72;
      rig.cloakMesh.visible = true;
      rig.cloakMat.color.setHex(0x7c1b1e);
      rig.furCollar.visible = true;
      rig.pauldrons.visible = true;
      rig.tassets.visible = true;
      rig.helmGroup.visible = false;
      rig.crownGroup.visible = false;
      rig.bladeMat.color.setHex(0xf2e7ca);
      break;
    case RankId.King:
      rig.torsoMat.color.setHex(0x1e304f);
      rig.torsoMat.roughness = 0.28;
      rig.torsoMat.metalness = 0.68;
      rig.cloakMesh.visible = true;
      rig.cloakMat.color.setHex(0x87181f);
      rig.furCollar.visible = true;
      rig.pauldrons.visible = true;
      rig.tassets.visible = true;
      rig.helmGroup.visible = false;
      rig.crownGroup.visible = true;
      rig.bladeMat.color.setHex(0xf7ecd0);
      break;
  }

  const s = weaponTier >= 4 ? 1.16 : weaponTier >= 2 ? 1.07 : 1.0;
  rig.swordGroup.scale.set(1, s, 1);
}

export function updateCharacterAnimation(
  rig: CharacterRig,
  dt: number,
  speedRatio: number,
  isBlocking: boolean,
  isWindingUp: boolean
) {
  rig.animTime += dt * (1 + speedRatio * 7.2);

  if (rig.isDead) {
    rig.deathProgress = Math.min(1, rig.deathProgress + dt * 2.2);
    rig.bodyGroup.rotation.x = -rig.deathProgress * (Math.PI * 0.48);
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(0.9, 0.25, rig.deathProgress);
    rig.shadowDisc.scale.setScalar(THREE.MathUtils.lerp(1, 1.48, rig.deathProgress));
    return;
  }

  if (rig.hitFlash > 0) {
    rig.hitFlash = Math.max(0, rig.hitFlash - dt * 5);
    rig.torsoMat.emissive.setHex(0xaa3020);
    rig.torsoMat.emissiveIntensity = rig.hitFlash * 0.8;
  } else {
    rig.torsoMat.emissiveIntensity = 0;
  }

  const swing = Math.sin(rig.animTime) * 0.56 * speedRatio;
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;

  const bob = Math.abs(Math.sin(rig.animTime)) * 0.062 * speedRatio + Math.sin(rig.animTime * 0.65) * 0.015;
  rig.bodyGroup.position.y = 0.9 + bob;
  rig.bodyGroup.rotation.x = speedRatio * 0.085;

  // Natural subtle head breathing gaze
  rig.headGroup.rotation.y = Math.sin(rig.animTime * 0.35) * 0.05 * (1 - speedRatio);

  if (rig.cloakMesh.visible) {
    rig.cloakMesh.rotation.x = 0.14 + speedRatio * 0.48 + Math.sin(rig.animTime * 1.1) * 0.07;
  }

  if (rig.attackProgress > 0) {
    rig.attackProgress = Math.max(0, rig.attackProgress - dt * 3.1);
    const p = 1 - rig.attackProgress;
    if (p < 0.3) {
      const t = p / 0.3;
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(-0.2, -1.9, t);
      rig.rightArm.rotation.y = THREE.MathUtils.lerp(0, -0.52, t);
      rig.bodyGroup.rotation.y = THREE.MathUtils.lerp(0, -0.28, t);
    } else {
      const t = (p - 0.3) / 0.7;
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(-1.9, 0.76, Math.min(1, t * 1.6));
      rig.rightArm.rotation.y = THREE.MathUtils.lerp(-0.52, 0.68, Math.min(1, t * 1.6));
      rig.bodyGroup.rotation.y = THREE.MathUtils.lerp(-0.28, 0.28, Math.min(1, t * 1.4));
    }
  } else if (isWindingUp) {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.15, 10, dt);
    rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, -0.35, 10, dt);
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rig.bodyGroup.rotation.y, -0.32, 8, dt);
  } else {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -swing * 0.72, 10, dt);
    rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, 0, 10, dt);
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rig.bodyGroup.rotation.y, 0, 10, dt);
  }

  if (isBlocking) {
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -1.02, 14, dt);
    rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.36, 14, dt);
    rig.shieldGroup.rotation.y = THREE.MathUtils.damp(rig.shieldGroup.rotation.y, -0.04, 14, dt);
  } else {
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, swing * 0.62, 10, dt);
    rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0, 10, dt);
    rig.shieldGroup.rotation.y = THREE.MathUtils.damp(rig.shieldGroup.rotation.y, -0.22, 10, dt);
  }
}
