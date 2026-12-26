import * as THREE from 'three';

export interface ProceduralTextureSet {
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  plasterAlbedo: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  thatchAlbedo: THREE.CanvasTexture;
  slateAlbedo: THREE.CanvasTexture;
  slateBump: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  roadAlbedo: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  chainmailAlbedo: THREE.CanvasTexture;
  chainmailBump: THREE.CanvasTexture;
  leatherAlbedo: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  targetAlbedo: THREE.CanvasTexture;
  bannerRoyal: THREE.CanvasTexture;
  bannerIron: THREE.CanvasTexture;
  shieldCrest: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 4;
  const rand = seededRandom(1418);

  // 1. Weathered Ashlar Stone Masonry (albedo + bump)
  const [stoneC, sCtx] = makeCanvas(512, 512);
  const [stoneBC, sbCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#47433d';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#202020';
  sbCtx.fillRect(0, 0, 512, 512);

  const rows = 10;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 42;
    let x = -offset;
    while (x < 512) {
      const w = 58 + Math.floor(rand() * 52);
      const base = 114 + Math.floor((rand() - 0.5) * 38);
      const warm = Math.floor((rand() - 0.3) * 18);
      const moss = rand() > 0.72 ? 12 : 0;
      sCtx.fillStyle = `rgb(${base + warm - moss * 0.4}, ${base + Math.floor(warm * 0.6) + moss * 0.5}, ${base - 8 - moss * 0.3})`;
      sCtx.beginPath();
      sCtx.roundRect(x + 2.5, r * rowH + 2.5, w - 5, rowH - 5, 3);
      sCtx.fill();

      // Subtle bevel edge lighting
      sCtx.fillStyle = 'rgba(255,248,230,0.11)';
      sCtx.fillRect(x + 4, r * rowH + 3, w - 8, 4);
      sCtx.fillStyle = 'rgba(18,16,14,0.22)';
      sCtx.fillRect(x + 4, (r + 1) * rowH - 6, w - 8, 4);

      const bv = 165 + Math.floor((rand() - 0.5) * 70);
      sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sbCtx.beginPath();
      sbCtx.roundRect(x + 3, r * rowH + 3, w - 6, rowH - 6, 3);
      sbCtx.fill();
      x += w;
    }
  }
  for (let i = 0; i < 4200; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const a = rand() * 0.16;
    sCtx.fillStyle = rand() > 0.45 ? `rgba(255,248,232,${a})` : `rgba(22,20,17,${a})`;
    sCtx.fillRect(gx, gy, 2, 2);
    sbCtx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a * 1.4})` : `rgba(0,0,0,${a * 1.4})`;
    sbCtx.fillRect(gx, gy, 2, 2);
  }
  const stoneAlbedo = configureTexture(stoneC, true, maxAniso, 2, 2);
  const stoneBump = configureTexture(stoneBC, false, maxAniso, 2, 2);

  // 2. Cobblestone courtyard (albedo + bump)
  const [cobC, cCtx] = makeCanvas(512, 512);
  const [cobBC, cbCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#3b372f';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#181818';
  cbCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    let x = (r % 2) * -16;
    while (x < 512) {
      const w = 24 + rand() * 20;
      const h = 26 + rand() * 4;
      const v = 104 + Math.floor((rand() - 0.5) * 34);
      const warm = Math.floor((rand() - 0.4) * 14);
      cCtx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.6)}, ${v - 9})`;
      cCtx.beginPath();
      cCtx.roundRect(x + 2, y + 2, w - 4, h - 4, 7);
      cCtx.fill();
      cCtx.fillStyle = 'rgba(255,246,228,0.1)';
      cCtx.fillRect(x + 5, y + 3, w - 10, 3);

      const bv = 175 + Math.floor((rand() - 0.5) * 55);
      cbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cbCtx.beginPath();
      cbCtx.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 7);
      cbCtx.fill();
      x += w;
    }
  }
  const cobbleAlbedo = configureTexture(cobC, true, maxAniso, 6, 6);
  const cobbleBump = configureTexture(cobBC, false, maxAniso, 6, 6);

  // 3. Half-timber cottage plaster with realistic age staining
  const [plC, pCtx] = makeCanvas(512, 512);
  const pGrad = pCtx.createLinearGradient(0, 0, 0, 512);
  pGrad.addColorStop(0, '#cfc3ab');
  pGrad.addColorStop(0.75, '#dcd2bd');
  pGrad.addColorStop(1, '#a99d83');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    pCtx.fillStyle = rand() > 0.5 ? 'rgba(110,94,70,0.09)' : 'rgba(255,249,235,0.11)';
    pCtx.fillRect(rand() * 512, rand() * 512, 3 + rand() * 3, 3 + rand() * 3);
  }
  // Aged oak timber beams
  const drawBeam = (x: number, y: number, w: number, h: number) => {
    pCtx.fillStyle = '#36261a';
    pCtx.fillRect(x, y, w, h);
    pCtx.fillStyle = 'rgba(255,220,175,0.07)';
    pCtx.fillRect(x, y, w, Math.min(4, h));
    pCtx.fillStyle = 'rgba(0,0,0,0.3)';
    pCtx.fillRect(x, y + h - 4, w, 4);
  };
  drawBeam(0, 0, 512, 30);
  drawBeam(0, 240, 512, 26);
  drawBeam(0, 482, 512, 30);
  drawBeam(0, 0, 28, 512);
  drawBeam(242, 0, 26, 512);
  drawBeam(484, 0, 28, 512);
  pCtx.strokeStyle = '#36261a';
  pCtx.lineWidth = 22;
  pCtx.beginPath();
  pCtx.moveTo(22, 248);
  pCtx.lineTo(188, 22);
  pCtx.moveTo(490, 248);
  pCtx.lineTo(324, 22);
  pCtx.moveTo(22, 488);
  pCtx.lineTo(120, 260);
  pCtx.moveTo(490, 488);
  pCtx.lineTo(392, 260);
  pCtx.stroke();
  const plasterAlbedo = configureTexture(plC, true, maxAniso, 1, 1);

  // 4. Aged Oak Wood Planks (albedo + bump)
  const [wC, wCtx] = makeCanvas(512, 512);
  const [wBC, wbCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#473020';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#252525';
  wbCtx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 8; p++) {
    const py = p * 64;
    const tone = (rand() - 0.5) * 22;
    wCtx.fillStyle = `rgb(${94 + tone}, ${66 + tone * 0.72}, ${42 + tone * 0.5})`;
    wCtx.fillRect(0, py + 2, 512, 60);
    wbCtx.fillStyle = '#bcbcbc';
    wbCtx.fillRect(0, py + 2, 512, 60);
    for (let g = 0; g < 65; g++) {
      const gy = py + 3 + rand() * 58;
      wCtx.fillStyle = rand() > 0.45 ? 'rgba(26,16,8,0.16)' : 'rgba(190,145,98,0.09)';
      wCtx.fillRect(0, gy, 512, 1.5 + rand());
      wbCtx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.14)';
      wbCtx.fillRect(0, gy, 512, 1.5);
    }
    // Iron nails
    wCtx.fillStyle = '#262422';
    wCtx.beginPath();
    wCtx.arc(20, py + 32, 3, 0, Math.PI * 2);
    wCtx.arc(492, py + 32, 3, 0, Math.PI * 2);
    wCtx.fill();
  }
  const woodAlbedo = configureTexture(wC, true, maxAniso, 2, 1);
  const woodBump = configureTexture(wBC, false, maxAniso, 2, 1);

  // 5. Furrowed Tree Bark (albedo + bump)
  const [bkC, bkCtx] = makeCanvas(256, 256);
  const [bkBC, bkbCtx] = makeCanvas(256, 256);
  bkCtx.fillStyle = '#3f3023';
  bkCtx.fillRect(0, 0, 256, 256);
  bkbCtx.fillStyle = '#505050';
  bkbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const w = 2 + rand() * 6;
    const l = 35 + rand() * 80;
    const y = rand() * 256;
    const v = 50 + Math.floor(rand() * 38);
    bkCtx.fillStyle = `rgb(${v + 12}, ${v}, ${v - 10})`;
    bkCtx.fillRect(x, y, w, l);
    const bv = rand() > 0.5 ? 210 : 30;
    bkbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bkbCtx.fillRect(x, y, w, l);
  }
  const barkAlbedo = configureTexture(bkC, true, maxAniso, 1, 2);
  const barkBump = configureTexture(bkBC, false, maxAniso, 1, 2);

  // 6. Layered Thatch Straw Roof
  const [tC, tCtx] = makeCanvas(512, 512);
  tCtx.fillStyle = '#735c36';
  tCtx.fillRect(0, 0, 512, 512);
  for (let layer = 0; layer < 8; layer++) {
    const ly = layer * 64;
    tCtx.fillStyle = 'rgba(20,14,6,0.28)';
    tCtx.fillRect(0, ly + 56, 512, 8);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = ly + rand() * 44;
      const len = 18 + rand() * 28;
      const c = 112 + Math.floor((rand() - 0.5) * 48);
      tCtx.strokeStyle = `rgb(${c + 28}, ${c + 8}, ${c - 38})`;
      tCtx.lineWidth = 1.8;
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.lineTo(x + (rand() - 0.5) * 6, y + len);
      tCtx.stroke();
    }
  }
  const thatchAlbedo = configureTexture(tC, true, maxAniso, 2, 2);

  // 7. Slate Shingle Roof (albedo + bump)
  const [slC, slCtx] = makeCanvas(512, 512);
  const [slBC, slbCtx] = makeCanvas(512, 512);
  slCtx.fillStyle = '#252c36';
  slCtx.fillRect(0, 0, 512, 512);
  slbCtx.fillStyle = '#222222';
  slbCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    const off = (r % 2) * 16;
    for (let x = -off; x < 512; x += 32) {
      const v = 54 + Math.floor((rand() - 0.5) * 24);
      slCtx.fillStyle = `rgb(${v - 4}, ${v + 5}, ${v + 18})`;
      slCtx.fillRect(x + 1.5, y + 1, 29, 28);
      slCtx.fillStyle = 'rgba(255,255,255,0.06)';
      slCtx.fillRect(x + 1.5, y + 1, 29, 4);
      slbCtx.fillStyle = `rgb(${165 + Math.floor((rand() - 0.5) * 50)}, ${165}, ${165})`;
      slbCtx.fillRect(x + 2, y + 2, 28, 27);
    }
  }
  const slateAlbedo = configureTexture(slC, true, maxAniso, 2, 2);
  const slateBump = configureTexture(slBC, false, maxAniso, 2, 2);

  // 8. Rich Meadow Grass with wildflowers & organic soil flecks
  const [grC, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#4e5f36';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 80 + Math.floor((rand() - 0.5) * 44);
    const r = Math.floor(g * 0.84 + (rand() - 0.5) * 18);
    const b = Math.floor(g * 0.5 + (rand() - 0.5) * 14);
    gCtx.fillStyle = `rgba(${r},${g},${b},0.48)`;
    gCtx.fillRect(x, y, 2 + rand() * 5, 4 + rand() * 7);
  }
  for (let i = 0; i < 140; i++) {
    gCtx.fillStyle = rand() > 0.45 ? 'rgba(232,216,142,0.55)' : 'rgba(242,238,224,0.45)';
    gCtx.beginPath();
    gCtx.arc(rand() * 512, rand() * 512, 1.5, 0, Math.PI * 2);
    gCtx.fill();
  }
  const grassAlbedo = configureTexture(grC, true, maxAniso, 18, 18);

  // 9. Rutted Dirt & Pebble Road
  const [rdC, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#8b775a';
  rCtx.fillRect(0, 0, 256, 256);
  // Subtle darker wheel ruts
  rCtx.fillStyle = 'rgba(72,56,38,0.28)';
  rCtx.fillRect(58, 0, 34, 256);
  rCtx.fillRect(164, 0, 34, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 115 + Math.floor((rand() - 0.5) * 50);
    rCtx.fillStyle = `rgba(${v + 12}, ${v}, ${v - 24}, 0.45)`;
    rCtx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 3, 2 + rand() * 3);
  }
  const roadAlbedo = configureTexture(rdC, true, maxAniso, 1, 14);

  // 10. Animated Water Ripple Bump
  const [waC, waCtx] = makeCanvas(256, 256);
  waCtx.fillStyle = '#808080';
  waCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rw = 16 + rand() * 36;
    const grad = waCtx.createLinearGradient(x - rw, y, x + rw, y);
    grad.addColorStop(0, 'rgba(128,128,128,0)');
    grad.addColorStop(0.5, rand() > 0.5 ? 'rgba(220,220,220,0.45)' : 'rgba(50,50,50,0.45)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    waCtx.fillStyle = grad;
    waCtx.fillRect(x - rw, y, rw * 2, 3 + rand() * 5);
  }
  const waterBump = configureTexture(waC, false, maxAniso, 10, 2);

  // 11. Interlocking Chainmail Texture (albedo + bump)
  const [cmC, cmCtx] = makeCanvas(256, 256);
  const [cmBC, cmbCtx] = makeCanvas(256, 256);
  cmCtx.fillStyle = '#2c3138';
  cmCtx.fillRect(0, 0, 256, 256);
  cmbCtx.fillStyle = '#181818';
  cmbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) {
    const off = (Math.floor(y / 10) % 2) * 5;
    for (let x = -off; x < 264; x += 10) {
      cmCtx.strokeStyle = '#9ea7b2';
      cmCtx.lineWidth = 2;
      cmCtx.beginPath();
      cmCtx.arc(x, y, 4.5, 0, Math.PI * 2);
      cmCtx.stroke();
      cmbCtx.strokeStyle = '#dcdcdc';
      cmbCtx.lineWidth = 2.2;
      cmbCtx.beginPath();
      cmbCtx.arc(x, y, 4.5, 0, Math.PI * 2);
      cmbCtx.stroke();
    }
  }
  const chainmailAlbedo = configureTexture(cmC, true, maxAniso, 2, 2);
  const chainmailBump = configureTexture(cmBC, false, maxAniso, 2, 2);

  // 12. Leather & Cloth Weave Bump
  const [ltC, ltCtx] = makeCanvas(256, 256);
  ltCtx.fillStyle = '#573a25';
  ltCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    ltCtx.fillStyle = rand() > 0.5 ? 'rgba(255,215,175,0.06)' : 'rgba(18,10,4,0.12)';
    ltCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }
  const leatherAlbedo = configureTexture(ltC, true, maxAniso, 1, 1);

  const [fbC, fbCtx] = makeCanvas(128, 128);
  fbCtx.fillStyle = '#808080';
  fbCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    fbCtx.fillStyle = 'rgba(200,200,200,0.28)';
    fbCtx.fillRect(0, y, 128, 1.5);
    fbCtx.fillStyle = 'rgba(50,50,50,0.28)';
    fbCtx.fillRect(y, 0, 1.5, 128);
  }
  const fabricBump = configureTexture(fbC, false, maxAniso, 4, 4);

  // 13. Archery Target Texture
  const [tgC, tgCtx] = makeCanvas(256, 256);
  tgCtx.fillStyle = '#c4ab77';
  tgCtx.fillRect(0, 0, 256, 256);
  [
    [110, '#f0e7d5'],
    [82, '#243c5e'],
    [54, '#a3332d'],
    [26, '#d9b14a'],
  ].forEach(([r, col]) => {
    tgCtx.fillStyle = col as string;
    tgCtx.beginPath();
    tgCtx.arc(128, 128, r as number, 0, Math.PI * 2);
    tgCtx.fill();
  });
  const targetAlbedo = configureTexture(tgC, true, maxAniso, 1, 1);
  targetAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  targetAlbedo.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Royal Aldenmere Banner
  const [bnC, bCtx] = makeCanvas(256, 512);
  bCtx.fillStyle = '#182c4a';
  bCtx.fillRect(0, 0, 256, 512);
  bCtx.strokeStyle = '#d4ae52';
  bCtx.lineWidth = 14;
  bCtx.strokeRect(18, 18, 220, 476);
  bCtx.lineWidth = 3;
  bCtx.strokeRect(34, 34, 188, 444);
  bCtx.fillStyle = '#d4ae52';
  bCtx.beginPath();
  bCtx.moveTo(62, 236);
  bCtx.lineTo(78, 160);
  bCtx.lineTo(106, 198);
  bCtx.lineTo(128, 138);
  bCtx.lineTo(150, 198);
  bCtx.lineTo(178, 160);
  bCtx.lineTo(194, 236);
  bCtx.closePath();
  bCtx.fill();
  bCtx.fillRect(68, 244, 120, 18);
  bCtx.beginPath();
  bCtx.moveTo(128, 290);
  bCtx.lineTo(164, 340);
  bCtx.lineTo(128, 390);
  bCtx.lineTo(92, 340);
  bCtx.closePath();
  bCtx.fill();
  const bannerRoyal = configureTexture(bnC, true, maxAniso, 1, 1);
  bannerRoyal.wrapS = THREE.ClampToEdgeWrapping;
  bannerRoyal.wrapT = THREE.ClampToEdgeWrapping;

  // 15. Iron House Banner
  const [biC, biCtx] = makeCanvas(256, 512);
  biCtx.fillStyle = '#521515';
  biCtx.fillRect(0, 0, 256, 512);
  biCtx.strokeStyle = '#a4abb5';
  biCtx.lineWidth = 12;
  biCtx.strokeRect(18, 18, 220, 476);
  biCtx.fillStyle = '#c2c8d1';
  biCtx.beginPath();
  biCtx.moveTo(128, 102);
  biCtx.lineTo(144, 148);
  biCtx.lineTo(138, 305);
  biCtx.lineTo(118, 305);
  biCtx.lineTo(112, 148);
  biCtx.closePath();
  biCtx.fill();
  biCtx.fillRect(84, 305, 88, 18);
  biCtx.fillRect(118, 323, 20, 58);
  const bannerIron = configureTexture(biC, true, maxAniso, 1, 1);
  bannerIron.wrapS = THREE.ClampToEdgeWrapping;
  bannerIron.wrapT = THREE.ClampToEdgeWrapping;

  // 16. Heraldic Shield Crest
  const [shC, shCtx] = makeCanvas(256, 256);
  shCtx.fillStyle = '#182c4a';
  shCtx.fillRect(0, 0, 256, 256);
  shCtx.strokeStyle = '#d4ae52';
  shCtx.lineWidth = 18;
  shCtx.strokeRect(10, 10, 236, 236);
  shCtx.fillStyle = '#d4ae52';
  shCtx.beginPath();
  shCtx.moveTo(128, 42);
  shCtx.lineTo(182, 128);
  shCtx.lineTo(128, 214);
  shCtx.lineTo(74, 128);
  shCtx.closePath();
  shCtx.fill();
  shCtx.fillStyle = '#182c4a';
  shCtx.beginPath();
  shCtx.moveTo(128, 76);
  shCtx.lineTo(156, 128);
  shCtx.lineTo(128, 180);
  shCtx.lineTo(100, 128);
  shCtx.closePath();
  shCtx.fill();
  // Diagonal crimson ribbon
  shCtx.strokeStyle = '#992c27';
  shCtx.lineWidth = 10;
  shCtx.beginPath();
  shCtx.moveTo(30, 30);
  shCtx.lineTo(226, 226);
  shCtx.stroke();
  const shieldCrest = configureTexture(shC, true, maxAniso, 1, 1);
  shieldCrest.wrapS = THREE.ClampToEdgeWrapping;
  shieldCrest.wrapT = THREE.ClampToEdgeWrapping;

  // 17. Contact shadow radial gradient
  const [csC, csCtx] = makeCanvas(128, 128);
  const grad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 10, 12, 0.62)');
  grad.addColorStop(0.55, 'rgba(10, 10, 12, 0.28)');
  grad.addColorStop(1, 'rgba(10, 10, 12, 0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  const all = [
    stoneAlbedo,
    stoneBump,
    cobbleAlbedo,
    cobbleBump,
    plasterAlbedo,
    woodAlbedo,
    woodBump,
    barkAlbedo,
    barkBump,
    thatchAlbedo,
    slateAlbedo,
    slateBump,
    grassAlbedo,
    roadAlbedo,
    waterBump,
    chainmailAlbedo,
    chainmailBump,
    leatherAlbedo,
    fabricBump,
    targetAlbedo,
    bannerRoyal,
    bannerIron,
    shieldCrest,
    contactShadow,
  ];

  return {
    stoneAlbedo,
    stoneBump,
    cobbleAlbedo,
    cobbleBump,
    plasterAlbedo,
    woodAlbedo,
    woodBump,
    barkAlbedo,
    barkBump,
    thatchAlbedo,
    slateAlbedo,
    slateBump,
    grassAlbedo,
    roadAlbedo,
    waterBump,
    chainmailAlbedo,
    chainmailBump,
    leatherAlbedo,
    fabricBump,
    targetAlbedo,
    bannerRoyal,
    bannerIron,
    shieldCrest,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
