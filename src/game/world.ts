import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { LightingMood, WorldLandmark } from './types';

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface WorldRefs {
  group: THREE.Group;
  colliders: CircleCollider[];
  banners: THREE.Mesh[];
  smokeParticles: Array<{ mesh: THREE.Mesh; origin: THREE.Vector3; speed: number; offset: number }>;
  flameLights: Array<{ light: THREE.PointLight; baseIntensity: number; offset: number }>;
  flames: Array<{ mesh: THREE.Mesh; baseScale: number; offset: number }>;
  waterWheel: THREE.Group;
  waterMesh: THREE.Mesh;
  waterBump: THREE.CanvasTexture;
  clouds: Array<{ group: THREE.Group; speed: number; baseZ: number }>;
  birds: Array<{ group: THREE.Group; angle: number; radius: number; height: number; speed: number }>;
  motes: THREE.Points;
  skyMat: THREE.ShaderMaterial;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  coronationGlowGroup: THREE.Group;
  dispose: () => void;
}

export const LANDMARKS: WorldLandmark[] = [
  { name: 'Redbrook Village', x: -23, z: 27, radius: 18 },
  { name: 'Stone Arch Bridge', x: 0, z: 8, radius: 10 },
  { name: 'Mill Crossroads', x: -24, z: 2, radius: 11 },
  { name: 'Stonebridge Watchtower', x: 28, z: -6, radius: 14 },
  { name: 'West Grain Estates', x: -28, z: -20, radius: 14 },
  { name: 'Aldenmere Gatehouse', x: 0, z: -26, radius: 9 },
  { name: 'Castle Courtyard', x: 0, z: -38, radius: 14 },
  { name: 'High Citadel & Throne', x: 0, z: -53, radius: 12 },
];

export const ROAD_PATHS: Array<Array<[number, number]>> = [
  // Redbrook -> Bridge -> Gatehouse -> Courtyard -> Throne Dais
  [
    [-23, 28],
    [-14, 23],
    [-4, 17],
    [0, 15],
    [0, 2],
    [0, -10],
    [0, -25],
    [0, -40],
    [0, -51],
  ],
  // Bridge North -> Watchtower
  [
    [0, -1],
    [10, -3],
    [20, -6],
    [26, -7],
  ],
  // Bridge North -> Mill Crossroads
  [
    [0, -1],
    [-10, 0],
    [-20, 2],
  ],
  // Bridge North -> West Grain Estates
  [
    [0, -6],
    [-11, -12],
    [-22, -17],
    [-27, -19],
  ],
];

export function riverCenterZ(x: number): number {
  return 8.5 + Math.sin(x * 0.055) * 5.2;
}

export function groundHeightAt(x: number, z: number): number {
  let h = 0;

  h += Math.sin(x * 0.045) * 0.72 + Math.cos(z * 0.04) * 0.56;
  h += Math.sin((x + z) * 0.025) * 0.48;

  // Flatten Redbrook Village
  const dVillage = Math.hypot(x + 24, z - 27);
  if (dVillage < 20) {
    const t = THREE.MathUtils.smoothstep(dVillage, 6, 20);
    h = THREE.MathUtils.lerp(0.35, h, t);
  }

  // Flatten Watchtower Garrison
  const dWatch = Math.hypot(x - 28, z + 6);
  if (dWatch < 16) {
    const t = THREE.MathUtils.smoothstep(dWatch, 5, 16);
    h = THREE.MathUtils.lerp(1.4, h, t);
  }

  // Flatten West Estate
  const dEstate = Math.hypot(x + 28, z + 20);
  if (dEstate < 15) {
    const t = THREE.MathUtils.smoothstep(dEstate, 5, 15);
    h = THREE.MathUtils.lerp(1.2, h, t);
  }

  // Carved river channel
  const rz = riverCenterZ(x);
  const dRiver = Math.abs(z - rz);
  if (dRiver < 6.8) {
    const carve = Math.cos((dRiver / 6.8) * Math.PI * 0.5);
    h -= carve * carve * 2.4;
  }

  // Castle Ridge Plateau (north)
  if (z < -12) {
    const ramp = THREE.MathUtils.smoothstep(-z, 12, 26);
    const widthFade = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 24, 48);
    h += ramp * widthFade * 5.2;
  }

  // Upper Throne Dais terrace inside courtyard
  if (z < -42 && Math.abs(x) < 16) {
    const dais = THREE.MathUtils.smoothstep(-z, 42, 48);
    h += dais * 1.1;
  }

  // Dramatic outer valley mountain range framing horizon
  const dist = Math.hypot(x, z);
  if (dist > 48) {
    const m = THREE.MathUtils.smoothstep(dist, 48, 88);
    const peaks =
      Math.abs(Math.sin(x * 0.075 + z * 0.032)) * 10.5 +
      Math.abs(Math.cos(z * 0.068 - x * 0.042)) * 9.0 +
      5.0;
    h += m * m * peaks;
  }

  return h;
}

export function walkableHeightAt(x: number, z: number): number {
  const terrainH = groundHeightAt(x, z);
  if (Math.abs(x) < 3.4 && z > 0.2 && z < 16.8) {
    const t = (z - 0.2) / 16.6;
    const arch = Math.sin(t * Math.PI) * 1.55 + 0.58;
    return Math.max(terrainH, arch);
  }
  return terrainH;
}

export function isOnStoneSurface(x: number, z: number): boolean {
  if (Math.abs(x) < 3.4 && z > 0.2 && z < 16.8) return true;
  if (z < -26 && Math.abs(x) < 20) return true;
  return false;
}

export function getZoneName(x: number, z: number): string {
  for (const lm of LANDMARKS) {
    if (Math.hypot(x - lm.x, z - lm.z) < lm.radius) return lm.name;
  }
  return 'Aldenmere Valley';
}

export function applyLightingMood(world: WorldRefs, mood: LightingMood) {
  const presets: Record<
    LightingMood,
    {
      sunColor: number;
      sunInt: number;
      sunPos: [number, number, number];
      hemiSky: number;
      hemiGround: number;
      hemiInt: number;
      fogColor: number;
      fogDensity: number;
      zenith: number;
      horizon: number;
    }
  > = {
    morning: {
      sunColor: 0xfff0d4,
      sunInt: 2.35,
      sunPos: [50, 34, 34],
      hemiSky: 0x9ec0de,
      hemiGround: 0x5c5742,
      hemiInt: 0.92,
      fogColor: 0xc9d7de,
      fogDensity: 0.0074,
      zenith: 0x4374a6,
      horizon: 0xe0e6e7,
    },
    afternoon: {
      sunColor: 0xffdea6,
      sunInt: 2.6,
      sunPos: [-45, 36, 42],
      hemiSky: 0x98b7d6,
      hemiGround: 0x62503b,
      hemiInt: 0.88,
      fogColor: 0xc8c2ae,
      fogDensity: 0.0068,
      zenith: 0x3e6694,
      horizon: 0xe7d2b2,
    },
    golden: {
      sunColor: 0xffc375,
      sunInt: 2.85,
      sunPos: [-58, 22, 26],
      hemiSky: 0xb7a6c4,
      hemiGround: 0x5e442f,
      hemiInt: 0.86,
      fogColor: 0xd4b58f,
      fogDensity: 0.0072,
      zenith: 0x3f4c7a,
      horizon: 0xf0cfa0,
    },
    dawn: {
      sunColor: 0xf5bfa1,
      sunInt: 2.25,
      sunPos: [56, 18, -28],
      hemiSky: 0x8ea2c2,
      hemiGround: 0x463f3a,
      hemiInt: 0.82,
      fogColor: 0xb6b2b6,
      fogDensity: 0.0082,
      zenith: 0x354366,
      horizon: 0xd8c1c1,
    },
    dusk: {
      sunColor: 0xffae66,
      sunInt: 2.45,
      sunPos: [-58, 16, -24],
      hemiSky: 0x7b81a8,
      hemiGround: 0x42332a,
      hemiInt: 0.8,
      fogColor: 0xa48c80,
      fogDensity: 0.008,
      zenith: 0x283154,
      horizon: 0xda9b72,
    },
  };
  const p = presets[mood];
  world.sunLight.color.setHex(p.sunColor);
  world.sunLight.intensity = p.sunInt;
  world.sunLight.position.set(...p.sunPos);
  world.hemiLight.color.setHex(p.hemiSky);
  world.hemiLight.groundColor.setHex(p.hemiGround);
  world.hemiLight.intensity = p.hemiInt;
  world.fog.color.setHex(p.fogColor);
  world.fog.density = p.fogDensity;
  world.skyMat.uniforms.topColor.value.setHex(p.zenith);
  world.skyMat.uniforms.bottomColor.value.setHex(p.horizon);
  world.skyMat.uniforms.sunDir.value.set(...p.sunPos).normalize();
}

export function buildKingdomWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): WorldRefs {
  const group = new THREE.Group();
  scene.add(group);

  const colliders: CircleCollider[] = [];
  const banners: THREE.Mesh[] = [];
  const smokeParticles: WorldRefs['smokeParticles'] = [];
  const flameLights: WorldRefs['flameLights'] = [];
  const flames: WorldRefs['flames'] = [];
  const clouds: WorldRefs['clouds'] = [];
  const birds: WorldRefs['birds'] = [];

  // Shared PBR Materials with bump maps
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.22,
    roughness: 0.88,
    metalness: 0.04,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.2,
    color: 0x7e7970,
    roughness: 0.9,
    metalness: 0.04,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleAlbedo,
    bumpMap: textures.cobbleBump,
    bumpScale: 0.16,
    roughness: 0.84,
    metalness: 0.04,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: textures.plasterAlbedo,
    bumpMap: textures.fabricBump,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.02,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.12,
    roughness: 0.86,
    metalness: 0.04,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    bumpMap: textures.barkBump,
    bumpScale: 0.18,
    roughness: 0.95,
    metalness: 0.02,
  });
  const thatchMat = new THREE.MeshStandardMaterial({
    map: textures.thatchAlbedo,
    roughness: 0.95,
    metalness: 0.01,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    map: textures.slateAlbedo,
    bumpMap: textures.slateBump,
    bumpScale: 0.14,
    roughness: 0.56,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd1ab4f,
    roughness: 0.24,
    metalness: 0.92,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x383c42,
    roughness: 0.38,
    metalness: 0.86,
  });
  const bannerRoyalMat = new THREE.MeshStandardMaterial({
    map: textures.bannerRoyal,
    bumpMap: textures.fabricBump,
    bumpScale: 0.04,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const bannerIronMat = new THREE.MeshStandardMaterial({
    map: textures.bannerIron,
    bumpMap: textures.fabricBump,
    bumpScale: 0.04,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const glowWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd58f,
    emissive: 0xff9d33,
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });
  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: 0x7d191f,
    bumpMap: textures.fabricBump,
    bumpScale: 0.05,
    roughness: 0.88,
  });

  // ── 1. ATMOSPHERIC SKY DOME WITH SUN SCATTERING ─────────────────────
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3e6694) },
      bottomColor: { value: new THREE.Color(0xe7d2b2) },
      sunDir: { value: new THREE.Vector3(-45, 36, 42).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y * 1.4, 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, pow(h, 0.68));
        float sunDot = max(dot(vWorldDir, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.88, 0.62) * pow(sunDot, 22.0) * 0.42;
        col += vec3(1.0, 0.96, 0.82) * smoothstep(0.9965, 0.999, sunDot) * 1.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(220, 28, 18), skyMat));

  // Soft layered drifting clouds
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xf4eee2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(6 + (p % 2) * 3.2, 10, 8), cloudMat);
      m.scale.set(1.6, 0.36, 1.15);
      m.position.set((p - puffs / 2) * 5.8, (p % 2) * 1.4, (Math.sin(p * 2.4) * 2.8));
      cg.add(m);
    }
    const baseZ = -110 + (i / 12) * 210;
    cg.position.set((Math.sin(i * 4.2) * 95), 48 + (i % 4) * 7, baseZ);
    group.add(cg);
    clouds.push({ group: cg, speed: 0.8 + (i % 3) * 0.45, baseZ });
  }

  const fog = new THREE.FogExp2(0xc8c2ae, 0.0068);
  scene.fog = fog;
  scene.background = fog.color;

  const hemiLight = new THREE.HemisphereLight(0x98b7d6, 0x62503b, 0.88);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdea6, 2.6);
  sunLight.position.set(-45, 36, 42);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 175;
    const d = 62;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
  }
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x94b5d6, 0.6);
  rimLight.position.set(48, 22, -58);
  scene.add(rimLight);

  // ── 2. TERRAIN WITH BIOME VERTEX SHADING ────────────────────────────
  const terrainSize = 190;
  const segs = 124;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const rz = riverCenterZ(x);
    const dRiver = Math.abs(z - rz);
    if (dRiver < 5.0 && !(Math.abs(x) < 3.6 && z > 0 && z < 16.5)) {
      col.setHex(0x8a795c);
    } else if (y > 14) {
      col.setHex(0x8f8e88); // misty high mountain stone
    } else if (y > 9.0) {
      col.setHex(0x6e6f65); // rocky ridge
    } else if (y > 4.2) {
      col.setHex(0x637645); // highland turf
    } else {
      const patch = Math.sin(x * 0.14) * Math.cos(z * 0.12);
      col.setHex(patch > 0.2 ? 0x7b8f50 : 0x677d46);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: textures.grassAlbedo,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.01,
    })
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // ── 3. SMOOTH TERRAIN-HUGGING ROAD RIBBONS ──────────────────────────
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    roughness: 0.95,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  ROAD_PATHS.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([x, z]) => new THREE.Vector3(x, walkableHeightAt(x, z) + 0.04, z))
    );
    const samples = 36;
    const width = 2.15;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const perpX = -tan.z;
      const perpZ = tan.x;
      const len = Math.hypot(perpX, perpZ) || 1;
      const nx = (perpX / len) * width;
      const nz = (perpZ / len) * width;
      positions.push(p.x - nx, walkableHeightAt(p.x - nx, p.z - nz) + 0.05, p.z - nz);
      positions.push(p.x + nx, walkableHeightAt(p.x + nx, p.z + nz) + 0.05, p.z + nz);
      uvs.push(0, t * 4, 1, t * 4);
      if (i < samples) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(rGeo, roadMat);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);
  });

  // ── 4. ANIMATED RIPPLING RIVER ──────────────────────────────────────
  const waterGeo = new THREE.PlaneGeometry(180, 14.5, 56, 6);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const z = wPos.getZ(i);
    wPos.setZ(i, z + riverCenterZ(x));
  }
  waterGeo.computeVertexNormals();
  const waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: 0x2e5c70,
      bumpMap: textures.waterBump,
      bumpScale: 0.24,
      roughness: 0.14,
      metalness: 0.68,
      transparent: true,
      opacity: 0.88,
    })
  );
  waterMesh.position.y = -0.56;
  group.add(waterMesh);

  // Reusable helpers
  const addBanner = (x: number, z: number, height: number, mat: THREE.Material, yOverride?: number) => {
    const y = yOverride !== undefined ? yOverride : groundHeightAt(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, height, 8), woodMat);
    pole.position.set(x, y + height / 2, z);
    pole.castShadow = true;
    group.add(pole);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), goldMat);
    finial.position.set(x, y + height + 0.1, z);
    group.add(finial);
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), woodMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(x, y + height - 0.35, z);
    group.add(cross);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 2.45, 2, 4), mat);
    cloth.position.set(x, y + height - 1.6, z + 0.06);
    cloth.castShadow = true;
    group.add(cloth);
    banners.push(cloth);
  };

  const addBrazier = (x: number, z: number, yOverride?: number, withLight = false) => {
    const y = yOverride !== undefined ? yOverride : groundHeightAt(x, z);
    const base = new THREE.Group();
    base.position.set(x, y, z);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 0.25, 8), ironMat);
    foot.position.y = 0.12;
    base.add(foot);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.05, 8), ironMat);
    stand.position.y = 0.68;
    stand.castShadow = true;
    base.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.3, 8), ironMat);
    bowl.position.y = 1.28;
    base.add(bowl);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.66, 7),
      new THREE.MeshBasicMaterial({ color: 0xffaa38 })
    );
    flame.position.y = 1.62;
    base.add(flame);
    flames.push({ mesh: flame, baseScale: 1, offset: Math.random() * 10 });
    if (withLight) {
      const pl = new THREE.PointLight(0xff9b38, 9, 17, 1.8);
      pl.position.y = 1.95;
      base.add(pl);
      flameLights.push({ light: pl, baseIntensity: 9, offset: Math.random() * 10 });
    }
    group.add(base);
  };

  const addSmokeSource = (x: number, y: number, z: number) => {
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xe0dad0, transparent: true, opacity: 0.34 });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.45 + i * 0.15, 7, 7), smokeMat);
      puff.position.set(x, y + i * 1.1, z);
      group.add(puff);
      smokeParticles.push({
        mesh: puff,
        origin: new THREE.Vector3(x, y, z),
        speed: 1.0 + Math.random() * 0.5,
        offset: i * 1.25 + Math.random(),
      });
    }
  };

  const addCart = (x: number, z: number, rotY: number) => {
    const y = groundHeightAt(x, z);
    const cart = new THREE.Group();
    cart.position.set(x, y, z);
    cart.rotation.y = rotY;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 3.1), woodMat);
    bed.position.y = 0.85;
    bed.castShadow = true;
    cart.add(bed);
    [-0.95, 0.95].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 3.1), woodMat);
      rail.position.set(sx, 1.22, 0);
      cart.add(rail);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 14), woodMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(sx * 1.14, 0.62, 0);
      wheel.castShadow = true;
      cart.add(wheel);
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), woodMat);
        sp.rotation.x = (s / 4) * Math.PI;
        sp.position.set(sx * 1.14, 0.62, 0);
        cart.add(sp);
      }
    });
    // Grain sacks in wagon
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xbda77a, roughness: 0.94 });
    [-0.45, 0.35].forEach((sx, i) => {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), sackMat);
      sack.scale.set(1.05, 0.72, 1.25);
      sack.position.set(sx, 1.18, i === 0 ? -0.5 : 0.45);
      cart.add(sack);
    });
    group.add(cart);
    colliders.push({ x, z, r: 1.8 });
  };

  // ── 5. DETAILED JETTIE-FLOOR MEDIEVAL COTTAGES & MANOR ──────────────
  const addCottage = (x: number, z: number, rotY: number, w = 6.2, d = 4.8, isManor = false) => {
    const y = groundHeightAt(x, z);
    const house = new THREE.Group();
    house.position.set(x, y, z);
    house.rotation.y = rotY;

    // Ground contact skirt shadow
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 3.2, d + 3.2),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.45 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.06;
    house.add(pad);

    // Stone lower floor / foundation
    const baseH = isManor ? 2.6 : 1.9;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w, baseH, d),
      isManor ? stoneMat : darkStoneMat
    );
    base.position.y = baseH / 2 - 0.1;
    base.castShadow = true;
    base.receiveShadow = true;
    house.add(base);

    // Overhanging jettied upper timber floor!
    const upperW = isManor ? w : w + 0.55;
    const upperD = isManor ? d : d + 0.55;
    const upperH = isManor ? 2.8 : 2.3;
    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(upperW, upperH, upperD),
      isManor ? stoneMat : plasterMat
    );
    upper.position.y = baseH - 0.1 + upperH / 2;
    upper.castShadow = true;
    upper.receiveShadow = true;
    house.add(upper);

    // Corner oak beams along upper story
    [-upperW / 2, upperW / 2].forEach((bx) => {
      [-upperD / 2, upperD / 2].forEach((bz) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, upperH + 0.1, 0.24), woodMat);
        beam.position.set(bx, upper.position.y, bz);
        house.add(beam);
      });
    });

    // Steep gabled roof with overhanging eaves
    const roofH = isManor ? 3.5 : 2.85;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-upperD / 2 - 0.72, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo(upperD / 2 + 0.72, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: upperW + 1.15, bevelEnabled: false });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-(upperW + 1.15) / 2, baseH - 0.12 + upperH, 0);
    const roof = new THREE.Mesh(roofGeo, isManor ? slateMat : thatchMat);
    roof.castShadow = true;
    roof.receiveShadow = true;
    house.add(roof);

    // Timber ridgepole along crest
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, upperW + 1.35, 6), woodMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = baseH - 0.12 + upperH + roofH;
    house.add(ridge);

    // Recessed arched oak door with stone surround
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.25, 0.28), stoneMat);
    frame.position.set(0, 1.02, d / 2 + 0.04);
    house.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.95, 0.2), woodMat);
    door.position.set(0, 0.94, d / 2 + 0.12);
    house.add(door);

    // Shuttered warm-lit upper windows
    [-1.75, 1.75].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 0.14), glowWindowMat);
      win.position.set(wx, baseH + 1.15, upperD / 2 + 0.04);
      house.add(win);
      [-0.5, 0.5].forEach((shx) => {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.08), woodMat);
        shutter.position.set(wx + shx, baseH + 1.15, upperD / 2 + 0.08);
        house.add(shutter);
      });
    });

    // Tapered stone chimney + pot
    const chH = roofH + 2.4;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.05, chH, 1.05), stoneMat);
    chimney.position.set(upperW * 0.3, baseH + upperH + roofH * 0.45, -upperD * 0.25);
    chimney.castShadow = true;
    house.add(chimney);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0x7d4c36, roughness: 0.9 }));
    pot.position.set(upperW * 0.3, baseH + upperH + roofH + 1.25, -upperD * 0.25);
    house.add(pot);

    group.add(house);
    colliders.push({ x, z, r: Math.max(w, d) * 0.54 });

    const smokePos = new THREE.Vector3(upperW * 0.3, baseH + upperH + roofH + 1.65, -upperD * 0.25);
    smokePos.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(house.position);
    addSmokeSource(smokePos.x, smokePos.y, smokePos.z);
  };

  // Redbrook Village layout
  addCottage(-28, 34, 0.28);
  addCottage(-14, 24, -1.2);
  addCottage(-34, 28, 1.15);
  addCottage(-14, 38, -2.4, 5.6, 4.4);
  addCart(-18, 30, 0.65);

  // Market stall with striped cloth awning
  {
    const sx = -23;
    const sz = 23.2;
    const sy = groundHeightAt(sx, sz);
    const stall = new THREE.Group();
    stall.position.set(sx, sy, sz);
    stall.rotation.y = 0.18;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.4), woodMat);
    counter.position.y = 0.48;
    counter.castShadow = true;
    stall.add(counter);
    [-1.55, 1.55].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), woodMat);
      p.position.set(px, 1.25, -0.5);
      stall.add(p);
    });
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x8d352d, bumpMap: textures.fabricBump, roughness: 0.9 })
    );
    awning.position.set(0, 2.48, 0.15);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    stall.add(awning);
    group.add(stall);
    colliders.push({ x: sx, z: sz, r: 1.7 });
  }

  // Timber pasture fences bordering village lane
  for (let i = 0; i < 6; i++) {
    const fx = -36 - i * 1.4;
    const fz = 30.5;
    const fy = groundHeightAt(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 6), woodMat);
    post.position.set(fx, fy + 0.62, fz);
    post.castShadow = true;
    group.add(post);
    if (i < 5) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.08), woodMat);
      rail.position.set(fx - 0.7, fy + 0.95, fz);
      group.add(rail);
      const rail2 = rail.clone();
      rail2.position.y = fy + 0.52;
      group.add(rail2);
    }
  }

  // Blacksmith forge pavilion
  {
    const fx = -32;
    const fz = 21;
    const fy = groundHeightAt(fx, fz);
    const forge = new THREE.Group();
    forge.position.set(fx, fy, fz);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.28, 4.5), slateMat);
    roof.position.y = 3.2;
    roof.rotation.x = 0.16;
    roof.castShadow = true;
    forge.add(roof);
    [-2.6, 2.6].forEach((px) => {
      [-1.85, 1.85].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6), woodMat);
        post.position.set(px, 1.6, pz);
        post.castShadow = true;
        forge.add(post);
      });
    });
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 1.5), stoneMat);
    hearth.position.set(-1.4, 0.7, -0.75);
    forge.add(hearth);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.2, 4), darkStoneMat);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(-1.4, 2.55, -0.75);
    forge.add(hood);
    const coals = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.28, 0.95),
      new THREE.MeshBasicMaterial({ color: 0xff6e24 })
    );
    coals.position.set(-1.4, 1.4, -0.75);
    forge.add(coals);
    const forgeLight = new THREE.PointLight(0xff7728, 12, 14, 1.8);
    forgeLight.position.set(-1.4, 2.1, -0.5);
    forge.add(forgeLight);
    flameLights.push({ light: forgeLight, baseIntensity: 12, offset: 2.1 });
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.65, 0.42), ironMat);
    anvil.position.set(1.2, 0.55, 0.35);
    anvil.castShadow = true;
    forge.add(anvil);
    group.add(forge);
    colliders.push({ x: fx - 1.4, z: fz - 0.75, r: 1.6 });
  }

  // Village well
  {
    const wx = -22;
    const wz = 29;
    const wy = groundHeightAt(wx, wz);
    const well = new THREE.Group();
    well.position.set(wx, wy, wz);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.0, 14), stoneMat);
    ring.position.y = 0.48;
    ring.castShadow = true;
    well.add(ring);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 4), thatchMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 2.7;
    well.add(cap);
    [-0.95, 0.95].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.25, 6), woodMat);
      p.position.set(px, 1.42, 0);
      well.add(p);
    });
    group.add(well);
    colliders.push({ x: wx, z: wz, r: 1.4 });
  }

  // Swaying wheat field rows
  {
    const wheatMat = new THREE.MeshStandardMaterial({ color: 0xc9a84a, roughness: 0.92 });
    const wheatGeo = new THREE.ConeGeometry(0.32, 0.95, 5);
    const count = 120;
    const inst = new THREE.InstancedMesh(wheatGeo, wheatMat, count);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < 10; r++) {
      for (let k = 0; k < 12; k++) {
        const wx = -46 + k * 0.95;
        const wz = 17 + r * 1.0;
        dummy.position.set(wx, groundHeightAt(wx, wz) + 0.4, wz);
        dummy.scale.set(0.95, 0.8 + Math.random() * 0.5, 0.95);
        dummy.rotation.y = Math.random() * 2;
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.computeBoundingSphere();
    group.add(inst);
  }

  addBrazier(-19, 24, undefined, true);
  addBrazier(-25, 31);

  // ── 6. REAL ARCHED STONE BRIDGE (ExtrudeGeometry twin arches!) ───────
  {
    const bridge = new THREE.Group();
    const archShape = new THREE.Shape();
    archShape.moveTo(-8.4, -2.5);
    archShape.lineTo(-8.4, 0.9);
    archShape.quadraticCurveTo(0, 2.8, 8.4, 0.9);
    archShape.lineTo(8.4, -2.5);
    archShape.lineTo(5.2, -2.5);
    archShape.absarc(2.6, -1.9, 2.1, 0, Math.PI, false);
    archShape.lineTo(-0.5, -2.5);
    archShape.absarc(-3.1, -1.9, 2.1, 0, Math.PI, false);
    archShape.closePath();
    const bridgeSideGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 6.6,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
    });
    bridgeSideGeo.rotateY(Math.PI / 2);
    bridgeSideGeo.translate(-3.3, 0.1, 8.5);
    const bridgeBody = new THREE.Mesh(bridgeSideGeo, stoneMat);
    bridgeBody.castShadow = true;
    bridgeBody.receiveShadow = true;
    bridge.add(bridgeBody);

    // Parapet walls with coping caps
    [-3.15, 3.15].forEach((px) => {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 16.8), stoneMat);
      parapet.position.set(px, 2.2, 8.5);
      parapet.castShadow = true;
      bridge.add(parapet);
    });
    // Cobble deck strip
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.25, 16.6), cobbleMat);
    deck.position.set(0, 1.85, 8.5);
    deck.receiveShadow = true;
    bridge.add(deck);
    group.add(bridge);

    for (let pz = 2; pz <= 15; pz += 3) {
      colliders.push({ x: -3.55, z: pz, r: 0.55 });
      colliders.push({ x: 3.55, z: pz, r: 0.55 });
    }
    addBrazier(-3.1, 16.2, 2.6, true);
    addBrazier(3.1, 0.8, 2.6, true);
  }

  // ── 7. RIVER MILL WITH DOCK & WATERWHEEL ────────────────────────────
  const waterWheel = new THREE.Group();
  {
    const mx = -25;
    const mz = 4.2;
    addCottage(mx, mz, 0.05, 5.8, 4.4, false);
    const my = groundHeightAt(mx, mz);
    waterWheel.position.set(mx, my + 0.95, mz + 2.7);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.14, 8, 20), woodMat);
    waterWheel.add(rim);
    for (let i = 0; i < 10; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 0.58), woodMat);
      spoke.rotation.z = (i / 10) * Math.PI;
      waterWheel.add(spoke);
    }
    group.add(waterWheel);
  }

  // ── 8. STONEBRIDGE WATCHTOWER GARRISON & ARCHERY RANGE ──────────────
  {
    const wx = 29;
    const wz = -10;
    const wy = groundHeightAt(wx, wz);
    const tower = new THREE.Group();
    tower.position.set(wx, wy, wz);
    // Battered base skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 3.0, 4), darkStoneMat);
    skirt.rotation.y = Math.PI / 4;
    skirt.position.y = 1.2;
    tower.add(skirt);

    const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 13.0, 6.2), stoneMat);
    body.position.y = 7.4;
    body.castShadow = true;
    body.receiveShadow = true;
    tower.add(body);

    // Timber hoardings overhanging top of watchtower
    const hoarding = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.2, 7.6), woodMat);
    hoarding.position.y = 14.3;
    hoarding.castShadow = true;
    tower.add(hoarding);
    const tRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 3.6, 4), slateMat);
    tRoof.rotation.y = Math.PI / 4;
    tRoof.position.y = 17.2;
    tRoof.castShadow = true;
    tower.add(tRoof);
    group.add(tower);
    colliders.push({ x: wx, z: wz, r: 4.1 });

    // Archery target with painted rings
    const targetGroup = new THREE.Group();
    targetGroup.position.set(34.5, groundHeightAt(34.5, -5.5), -5.5);
    targetGroup.rotation.y = -1.2;
    const tFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.25, 16),
      new THREE.MeshStandardMaterial({ map: textures.targetAlbedo, roughness: 0.9 })
    );
    tFace.rotation.x = Math.PI / 2;
    tFace.position.y = 1.25;
    targetGroup.add(tFace);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), woodMat);
    stand.position.y = 0.7;
    targetGroup.add(stand);
    group.add(targetGroup);

    // Barracks tent
    const tx = 20;
    const tz = -12;
    const tent = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 3.2, 4),
      new THREE.MeshStandardMaterial({ color: 0xbfaf92, bumpMap: textures.fabricBump, roughness: 0.9 })
    );
    tent.rotation.y = Math.PI / 4;
    tent.position.set(tx, groundHeightAt(tx, tz) + 1.6, tz);
    tent.castShadow = true;
    group.add(tent);
    colliders.push({ x: tx, z: tz, r: 2.3 });

    addBanner(24.8, -4.5, 6.4, bannerRoyalMat);
    addBrazier(25.2, -7.2, undefined, true);
  }

  // ── 9. WEST GRAIN ESTATES / LORD VANE'S MANOR ───────────────────────
  addCottage(-30, -23, 0.65, 9.2, 6.4, true);
  addBanner(-23.5, -18.5, 6.0, bannerIronMat);
  addBrazier(-25, -16, undefined, true);
  addCart(-23, -24, -0.45);

  // ── 10. CASTLE CITADEL OF ALDENMERE (Gothic Portal, Buttresses & Canopy Throne) ──
  const citadelY = groundHeightAt(0, -38);
  {
    const castle = new THREE.Group();
    castle.position.set(0, citadelY, -38);

    const courtyard = new THREE.Mesh(new THREE.BoxGeometry(35, 0.5, 33), cobbleMat);
    courtyard.position.set(0, -0.08, -2);
    courtyard.receiveShadow = true;
    castle.add(courtyard);

    // Crimson royal carpet runner straight up to the throne dais!
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 23), velvetRedMat);
    carpet.position.set(0, 0.2, -3.5);
    carpet.receiveShadow = true;
    castle.add(carpet);

    // Twin gatehouse towers with Gothic arched lintel
    [-6.6, 6.6].forEach((tx) => {
      const gt = new THREE.Mesh(new THREE.BoxGeometry(6.2, 14.2, 6.2), stoneMat);
      gt.position.set(tx, 6.7, 12);
      gt.castShadow = true;
      gt.receiveShadow = true;
      castle.add(gt);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.7, 6.4, 4), slateMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(tx, 17.0, 12);
      cap.castShadow = true;
      castle.add(cap);
      const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), goldMat);
      fin.position.set(tx, 20.5, 12);
      castle.add(fin);
      colliders.push({ x: tx, z: -26, r: 3.7 });
    });

    // Gothic pointed arch portal between gatehouse towers
    const portalShape = new THREE.Shape();
    portalShape.moveTo(-4.0, 0);
    portalShape.lineTo(-4.0, 12.2);
    portalShape.lineTo(4.0, 12.2);
    portalShape.lineTo(4.0, 0);
    portalShape.lineTo(2.9, 0);
    portalShape.lineTo(2.9, 5.2);
    portalShape.quadraticCurveTo(2.8, 7.6, 0, 8.6);
    portalShape.quadraticCurveTo(-2.8, 7.6, -2.9, 5.2);
    portalShape.lineTo(-2.9, 0);
    portalShape.closePath();
    const portalGeo = new THREE.ExtrudeGeometry(portalShape, { depth: 4.4, bevelEnabled: false });
    portalGeo.translate(0, 0, 9.8);
    const portal = new THREE.Mesh(portalGeo, stoneMat);
    portal.castShadow = true;
    castle.add(portal);

    // Iron portcullis grate bars
    for (let bx = -2.4; bx <= 2.4; bx += 0.6) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 6), ironMat);
      bar.position.set(bx, 7.2, 12.0);
      castle.add(bar);
    }

    // Curtain walls with alternating crenellations
    [-16.5, 16.5].forEach((wx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 9.6, 28), stoneMat);
      wall.position.set(wx, 4.4, -1);
      wall.castShadow = true;
      wall.receiveShadow = true;
      castle.add(wall);
      for (let wz = -13; wz <= 11; wz += 3.2) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 1.6), stoneMat);
        m.position.set(wx + (wx > 0 ? 0.9 : -0.9), 9.85, wz);
        castle.add(m);
      }
      for (let wz = -12; wz <= 12; wz += 4) {
        colliders.push({ x: wx, z: -38 + wz, r: 2.0 });
      }
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.7, 16.5, 14), stoneMat);
      turret.position.set(wx, 8.0, -14);
      turret.castShadow = true;
      castle.add(turret);
      const tRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6.8, 14), slateMat);
      tRoof.position.set(wx, 19.6, -14);
      tRoof.castShadow = true;
      castle.add(tRoof);
    });

    [-12.8, 12.8].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(7.5, 9.0, 2.8), stoneMat);
      sw.position.set(sx, 4.2, 12);
      sw.castShadow = true;
      castle.add(sw);
      colliders.push({ x: sx, z: -26, r: 2.4 });
    });

    // Grand Central Keep with buttresses, lancet windows & sovereign spire
    const keepBody = new THREE.Mesh(new THREE.BoxGeometry(23, 23, 14.5), stoneMat);
    keepBody.position.set(0, 11.1, -27.2);
    keepBody.castShadow = true;
    keepBody.receiveShadow = true;
    castle.add(keepBody);

    [-10.5, -3.5, 3.5, 10.5].forEach((bx) => {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.4, 21, 2.2), darkStoneMat);
      buttress.position.set(bx, 10.0, -19.8);
      buttress.castShadow = true;
      castle.add(buttress);
    });

    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(16.8, 9.6, 4), slateMat);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.scale.set(1.16, 1, 0.72);
    keepRoof.position.set(0, 27.4, -27.2);
    keepRoof.castShadow = true;
    castle.add(keepRoof);

    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 15, 14), darkStoneMat);
    spireBase.position.set(0, 29.5, -27.2);
    castle.add(spireBase);
    const spireCap = new THREE.Mesh(new THREE.ConeGeometry(4.1, 10.5, 14), slateMat);
    spireCap.position.set(0, 42.0, -27.2);
    castle.add(spireCap);
    const spireFinial = new THREE.Mesh(new THREE.OctahedronGeometry(1.05), goldMat);
    spireFinial.position.set(0, 47.8, -27.2);
    castle.add(spireFinial);

    // Tall glowing Gothic lancet windows
    [-6.6, 0, 6.6].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 5.2, 0.35), glowWindowMat);
      win.position.set(wx, 12.6, -19.85);
      castle.add(win);
    });

    // Pillared Royal Throne Dais & Canopy Baldachin
    const daisSteps = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.75, 8.0), darkStoneMat);
    daisSteps.position.set(0, 1.15, -16.8);
    daisSteps.receiveShadow = true;
    castle.add(daisSteps);

    const daisTop = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.85, 5.6), stoneMat);
    daisTop.position.set(0, 1.85, -18.2);
    daisTop.receiveShadow = true;
    castle.add(daisTop);

    // Canopy columns around throne
    [-2.8, 2.8].forEach((px) => {
      [-16.2, -19.4].forEach((pz) => {
        const colM = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.6, 10), goldMat);
        colM.position.set(px, 4.9, pz);
        castle.add(colM);
      });
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 4.0), velvetRedMat);
    canopy.position.set(0, 7.8, -17.8);
    castle.add(canopy);
    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 4.2), goldMat);
    canopyTrim.position.set(0, 7.55, -17.8);
    castle.add(canopyTrim);

    // Carved Iron & Gold Royal Throne
    const throneGroup = new THREE.Group();
    throneGroup.position.set(0, 2.3, -18.5);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.4), ironMat);
    seat.position.y = 0.45;
    throneGroup.add(seat);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 1.15), velvetRedMat);
    cushion.position.y = 0.98;
    throneGroup.add(cushion);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.95, 3.4, 0.35), ironMat);
    back.position.set(0, 1.95, -0.55);
    throneGroup.add(back);
    const crownEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), goldMat);
    crownEmblem.position.set(0, 3.8, -0.45);
    throneGroup.add(crownEmblem);
    castle.add(throneGroup);

    group.add(castle);
  }

  addBanner(-5.8, -28.5, 8.0, bannerRoyalMat, citadelY + 0.15);
  addBanner(5.8, -28.5, 8.0, bannerRoyalMat, citadelY + 0.15);
  addBanner(-11.5, -45, 7.6, bannerRoyalMat, citadelY + 0.2);
  addBanner(11.5, -45, 7.6, bannerRoyalMat, citadelY + 0.2);
  addBrazier(-4.6, -24.0, citadelY - 0.5, true);
  addBrazier(4.6, -24.0, citadelY - 0.5, true);
  addBrazier(-5.8, -48.5, citadelY + 1.0, true);
  addBrazier(5.8, -48.5, citadelY + 1.0, true);

  const coronationGlowGroup = new THREE.Group();
  [-8.5, -4.5, 4.5, 8.5].forEach((bx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 8.4, 6), goldMat);
    pole.position.set(bx, citadelY + 4.4, -44);
    coronationGlowGroup.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.8), bannerRoyalMat);
    flag.position.set(bx, citadelY + 6.95, -43.9);
    coronationGlowGroup.add(flag);
    banners.push(flag);
  });
  coronationGlowGroup.visible = false;
  group.add(coronationGlowGroup);

  // ── 11. ORGANIC MULTI-PART FOREST (NO TOY CONES OR SPHERES!) ────────
  const rng = (seed: number) => {
    const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };

  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 });

  const trees: Array<{ x: number; z: number; scale: number; isPine: boolean; seed: number }> = [];
  for (let i = 0; i < 160; i++) {
    const a = rng(i * 3.1) * Math.PI * 2;
    const r = 18 + rng(i * 7.7) * 60;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(z - riverCenterZ(x)) < 7.6) continue;
    if (Math.hypot(x + 24, z - 27) < 16) continue;
    if (Math.hypot(x - 28, z + 6) < 13) continue;
    if (Math.hypot(x + 28, z + 20) < 12) continue;
    if (z < -20 && Math.abs(x) < 25) continue;
    if (Math.abs(x) < 6 && z > -24 && z < 34) continue;
    if (x > -48 && x < -31 && z > 15 && z < 30) continue;
    trees.push({ x, z, scale: 0.8 + rng(i * 11.3) * 0.72, isPine: rng(i * 5.9) > 0.45, seed: i });
  }

  const pines = trees.filter((t) => t.isPine);
  const oaks = trees.filter((t) => !t.isPine);

  // Tapered bark trunk for all trees
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.42, 4.2, 8), barkMat, trees.length);
  trunkInst.castShadow = !isSoftwareGl;

  // Oaks: 5 organic overlapping flattened leaf boughs per tree!
  const oakClustersPerTree = 5;
  const oakFoliageGeo = new THREE.IcosahedronGeometry(1.55, 1);
  const oakFoliageInst = new THREE.InstancedMesh(oakFoliageGeo, leafMat, Math.max(1, oaks.length * oakClustersPerTree));
  oakFoliageInst.castShadow = !isSoftwareGl;

  // Pines: 4 layered ragged drooping tiers per tree!
  const pineTiersPerTree = 4;
  const pineTierGeo = new THREE.ConeGeometry(2.1, 2.5, 9, 1);
  const pineTierInst = new THREE.InstancedMesh(pineTierGeo, pineLeafMat, Math.max(1, pines.length * pineTiersPerTree));
  pineTierInst.castShadow = !isSoftwareGl;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let tIdx = 0;
  let oIdx = 0;
  let pIdx = 0;

  oaks.forEach((t) => {
    const y = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, y + 1.9 * t.scale, t.z);
    dummy.scale.setScalar(t.scale);
    dummy.rotation.set(0, rng(t.seed * 2.1) * 6, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(tIdx++, dummy.matrix);

    const isAutumn = rng(t.seed * 17.3) > 0.72;
    const baseHue = isAutumn ? 0.08 + rng(t.seed) * 0.04 : 0.24 + (rng(t.seed * 4.4) - 0.5) * 0.06;
    const baseSat = isAutumn ? 0.52 : 0.34;

    const offsets = [
      [0, 4.3, 0, 1.15, 0.72, 1.15],
      [1.15, 3.85, 0.65, 0.92, 0.65, 0.9],
      [-1.05, 3.9, -0.55, 0.95, 0.62, 0.92],
      [0.45, 4.05, -1.1, 0.86, 0.6, 0.88],
      [-0.65, 4.85, 0.35, 0.88, 0.68, 0.85],
    ];
    offsets.forEach(([ox, oy, oz, sx, sy, sz], k) => {
      dummy.position.set(t.x + ox * t.scale, y + oy * t.scale, t.z + oz * t.scale);
      dummy.scale.set(sx * t.scale, sy * t.scale, sz * t.scale);
      dummy.rotation.set(rng(t.seed + k) * 0.4, rng(t.seed * k) * 4, rng(t.seed - k) * 0.4);
      dummy.updateMatrix();
      oakFoliageInst.setMatrixAt(oIdx, dummy.matrix);
      tint.setHSL(baseHue + (k - 2) * 0.012, baseSat, 0.24 + k * 0.025 + rng(t.seed + k) * 0.04);
      oakFoliageInst.setColorAt(oIdx, tint);
      oIdx++;
    });

    if (Math.hypot(t.x, t.z) < 48) colliders.push({ x: t.x, z: t.z, r: 0.65 * t.scale });
  });

  pines.forEach((t) => {
    const y = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, y + 2.0 * t.scale, t.z);
    dummy.scale.set(t.scale * 0.85, t.scale * 1.15, t.scale * 0.85);
    dummy.rotation.set(0, rng(t.seed * 3.1) * 6, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(tIdx++, dummy.matrix);

    const hBase = 0.31 + (rng(t.seed * 13.7) - 0.5) * 0.04;
    for (let tier = 0; tier < pineTiersPerTree; tier++) {
      const sXZ = (1.15 - tier * 0.22) * t.scale;
      const sY = (1.05 - tier * 0.1) * t.scale;
      dummy.position.set(t.x, y + (2.8 + tier * 1.45) * t.scale, t.z);
      dummy.scale.set(sXZ, sY, sXZ);
      dummy.rotation.set(0, rng(t.seed + tier * 5) * Math.PI, 0);
      dummy.updateMatrix();
      pineTierInst.setMatrixAt(pIdx, dummy.matrix);
      tint.setHSL(hBase, 0.33, 0.16 + tier * 0.032 + rng(t.seed + tier) * 0.025);
      pineTierInst.setColorAt(pIdx, tint);
      pIdx++;
    }
    if (Math.hypot(t.x, t.z) < 48) colliders.push({ x: t.x, z: t.z, r: 0.62 * t.scale });
  });

  trunkInst.computeBoundingSphere();
  oakFoliageInst.computeBoundingSphere();
  pineTierInst.computeBoundingSphere();
  if (oakFoliageInst.instanceColor) oakFoliageInst.instanceColor.needsUpdate = true;
  if (pineTierInst.instanceColor) pineTierInst.instanceColor.needsUpdate = true;
  group.add(trunkInst, oakFoliageInst, pineTierInst);

  // Low shrubs & boulders scattered organically
  const shrubGeo = new THREE.IcosahedronGeometry(0.75, 1);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, leafMat, 64);
  for (let i = 0; i < 64; i++) {
    const x = (rng(i * 31.4) - 0.5) * 90;
    const z = (rng(i * 27.9) - 0.5) * 85;
    if (Math.abs(x) < 6 && z > -24 && z < 20) continue;
    const s = 0.6 + rng(i * 14.2) * 0.85;
    dummy.position.set(x, groundHeightAt(x, z) + s * 0.28, z);
    dummy.scale.set(s * 1.25, s * 0.68, s * 1.1);
    dummy.rotation.y = rng(i) * 6;
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.26 + rng(i) * 0.05, 0.32, 0.2 + rng(i * 3) * 0.08);
    shrubInst.setColorAt(i, tint);
  }
  shrubInst.computeBoundingSphere();
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  group.add(shrubInst);

  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 1), darkStoneMat, 36);
  for (let i = 0; i < 36; i++) {
    const x = (rng(i * 21.1) - 0.5) * 108;
    const z = (rng(i * 19.7) - 0.5) * 96;
    if (Math.abs(x) < 12 && Math.abs(z) < 30) continue;
    const s = 0.65 + rng(i * 8.3) * 1.15;
    dummy.position.set(x, groundHeightAt(x, z) + s * 0.28, z);
    dummy.scale.set(s * 1.3, s * 0.68, s);
    dummy.rotation.set(rng(i) * 2, rng(i * 2) * 2, 0);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // Birds & golden motes
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x262421, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const bGroup = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), birdMat);
    lw.position.x = -0.45;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), birdMat);
    rw.position.x = 0.45;
    bGroup.add(lw, rw);
    group.add(bGroup);
    birds.push({
      group: bGroup,
      angle: (i / 7) * Math.PI * 2,
      radius: 17 + i * 5.0,
      height: 22 + (i % 3) * 4.5,
      speed: 0.14 + (i % 2) * 0.05,
    });
  }

  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 90;
    motePos[i * 3 + 1] = 1 + Math.random() * 16;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 95;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xffe29e, size: 0.22, transparent: true, opacity: 0.52, depthWrite: false })
  );
  group.add(motes);

  return {
    group,
    colliders,
    banners,
    smokeParticles,
    flameLights,
    flames,
    waterWheel,
    waterMesh,
    waterBump: textures.waterBump,
    clouds,
    birds,
    motes,
    skyMat,
    sunLight,
    hemiLight,
    rimLight,
    fog,
    coronationGlowGroup,
    dispose: () => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
      scene.remove(group);
      scene.remove(sunLight, hemiLight, rimLight);
    },
  };
}
