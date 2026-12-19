import * as THREE from 'three';

export interface ProceduralTextures {
  marble: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  skylineGlass: THREE.CanvasTexture;
  skylineWarm: THREE.CanvasTexture;
  royalTank: THREE.CanvasTexture;
  dollarBill: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  awningStripes: THREE.CanvasTexture;
  doomFloor: THREE.CanvasTexture;
  disposeAll: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Cream-white luxury marble courtyard tiles
  const [marbleC, mCtx] = makeCanvas(512, 512);
  mCtx.fillStyle = '#efe7d6';
  mCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const shade = (x + y) % 2 === 0 ? '#f3ece0' : '#e6dcc8';
      mCtx.fillStyle = shade;
      mCtx.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
      // Subtle marble veins
      mCtx.strokeStyle = 'rgba(165, 145, 118, 0.22)';
      mCtx.lineWidth = 2;
      mCtx.beginPath();
      mCtx.moveTo(x * 128 + 10, y * 128 + 20);
      mCtx.bezierCurveTo(x * 128 + 45, y * 128 + 55, x * 128 + 80, y * 128 + 35, x * 128 + 118, y * 128 + 105);
      mCtx.stroke();
    }
  }
  const marble = track(configureTex(marbleC, maxAniso, 8, 8));

  // 2. Asphalt road with crisp white dashes & shoulders
  const [roadC, rCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#334155';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const alpha = Math.random() * 0.14;
    rCtx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    rCtx.fillRect(px, py, 2, 2);
  }
  rCtx.fillStyle = '#e2e8f0';
  rCtx.fillRect(18, 0, 12, 512);
  rCtx.fillRect(482, 0, 12, 512);
  rCtx.fillStyle = '#facc15';
  for (let y = 0; y < 512; y += 96) {
    rCtx.fillRect(249, y + 12, 14, 52);
  }
  const roadAsphalt = track(configureTex(roadC, maxAniso, 1, 10));

  // 3. Bright sunlit manicured grass
  const [grassC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#4ea33e';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    gCtx.fillStyle = Math.random() > 0.5 ? 'rgba(134,239,172,0.18)' : 'rgba(20,83,45,0.2)';
    gCtx.fillRect(px, py, 3, 5);
  }
  const grass = track(configureTex(grassC, maxAniso, 24, 24));

  // 4. Modern blue-glass skyscraper facade
  const [skyC, sCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#cbd5e1';
  sCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 6; col++) {
      const x = col * 84 + 8;
      const y = row * 42 + 6;
      const grad = sCtx.createLinearGradient(x, y, x + 68, y + 30);
      grad.addColorStop(0, (row + col) % 5 === 0 ? '#bae6fd' : '#38bdf8');
      grad.addColorStop(1, '#1e3a5f');
      sCtx.fillStyle = grad;
      sCtx.fillRect(x, y, 68, 30);
      // Window specular streak
      sCtx.fillStyle = 'rgba(255,255,255,0.25)';
      sCtx.fillRect(x + 6, y + 3, 18, 24);
    }
  }
  const skylineGlass = track(configureTex(skyC, maxAniso, 2, 2));

  // 5. Warm cream/gold Indian luxury tower facade
  const [warmC, wCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#f5ebe0';
  wCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    wCtx.fillStyle = '#d6a45b';
    wCtx.fillRect(0, row * 51 + 44, 512, 5);
    for (let col = 0; col < 5; col++) {
      const x = col * 100 + 16;
      const y = row * 51 + 10;
      wCtx.fillStyle = '#334155';
      wCtx.fillRect(x, y, 66, 28);
      wCtx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      wCtx.fillRect(x + 4, y + 4, 26, 20);
    }
  }
  const skylineWarm = track(configureTex(warmC, maxAniso, 1, 2));

  // 6. Royal bike blue tank decal texture
  const [tankC, tCtx] = makeCanvas(512, 256);
  const tGrad = tCtx.createLinearGradient(0, 0, 0, 256);
  tGrad.addColorStop(0, '#3b82f6');
  tGrad.addColorStop(0.5, '#1d4ed8');
  tGrad.addColorStop(1, '#1e3a8a');
  tCtx.fillStyle = tGrad;
  tCtx.fillRect(0, 0, 512, 256);
  tCtx.fillStyle = '#f8fafc';
  tCtx.fillRect(0, 26, 512, 10);
  tCtx.fillRect(0, 220, 512, 10);
  tCtx.font = 'bold 74px Georgia, serif';
  tCtx.textAlign = 'center';
  tCtx.textBaseline = 'middle';
  tCtx.fillStyle = '#f8fafc';
  tCtx.fillText('ROYAL', 256, 130);
  const royalTank = track(configureTex(tankC, maxAniso, 1, 1));
  royalTank.wrapS = THREE.ClampToEdgeWrapping;
  royalTank.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Dollar bill texture ($1)
  const [billC, bCtx] = makeCanvas(256, 128);
  bCtx.fillStyle = '#15803d';
  bCtx.fillRect(0, 0, 256, 128);
  bCtx.strokeStyle = '#dcfce7';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(10, 10, 236, 108);
  bCtx.fillStyle = '#bbf7d0';
  bCtx.beginPath();
  bCtx.ellipse(128, 64, 48, 38, 0, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.fillStyle = '#14532d';
  bCtx.font = 'bold 48px Georgia, serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText('$1', 128, 66);
  const dollarBill = track(configureTex(billC, maxAniso, 1, 1));
  dollarBill.wrapS = THREE.ClampToEdgeWrapping;
  dollarBill.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Soft radial contact shadow
  const [shC, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  shGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.25)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(configureTex(shC, maxAniso, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Colorful Indian market awning stripes
  const [awC, aCtx] = makeCanvas(256, 256);
  const colors = ['#ec4899', '#ffffff', '#f59e0b', '#ffffff'];
  for (let i = 0; i < 8; i++) {
    aCtx.fillStyle = colors[i % colors.length];
    aCtx.fillRect(i * 32, 0, 32, 256);
  }
  const awningStripes = track(configureTex(awC, maxAniso, 1, 1));

  // 10. Doomsday Emerald Fortress steel plate floor
  const [dmC, dCtx] = makeCanvas(512, 512);
  dCtx.fillStyle = '#1e293b';
  dCtx.fillRect(0, 0, 512, 512);
  dCtx.strokeStyle = '#16a34a';
  dCtx.lineWidth = 5;
  dCtx.strokeRect(12, 12, 488, 488);
  dCtx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
  dCtx.lineWidth = 2;
  dCtx.beginPath();
  dCtx.arc(256, 256, 175, 0, Math.PI * 2);
  dCtx.stroke();
  dCtx.beginPath();
  dCtx.moveTo(256, 0);
  dCtx.lineTo(256, 512);
  dCtx.moveTo(0, 256);
  dCtx.lineTo(512, 256);
  dCtx.stroke();
  const doomFloor = track(configureTex(dmC, maxAniso, 2, 2));

  return {
    marble,
    roadAsphalt,
    grass,
    skylineGlass,
    skylineWarm,
    royalTank,
    dollarBill,
    contactShadow,
    awningStripes,
    doomFloor,
    disposeAll: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
