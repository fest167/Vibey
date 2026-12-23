import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const cache = new Map<string, PbrTextureSet>();

function seededRand(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function getGrassTextures(repeat = 10, tint: 'meadow' | 'twilight' = 'meadow'): PbrTextureSet {
  const key = `grass_${repeat}_${tint}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = tint === 'meadow' ? '#5ea44f' : '#3e6e4d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7a7a7a';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(tint === 'meadow' ? 101 : 202);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 4 + rand() * 7;
    const shade = rand();
    if (tint === 'meadow') {
      cCtx.strokeStyle =
        shade > 0.6
          ? 'rgba(134, 212, 102, 0.55)'
          : shade > 0.25
            ? 'rgba(72, 144, 62, 0.55)'
            : 'rgba(190, 224, 114, 0.35)';
    } else {
      cCtx.strokeStyle =
        shade > 0.55 ? 'rgba(92, 152, 108, 0.5)' : 'rgba(42, 86, 62, 0.55)';
    }
    cCtx.lineWidth = 1.4;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + (rand() - 0.5) * 3, y - h);
    cCtx.stroke();

    const bv = Math.round(110 + shade * 115);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + (rand() - 0.5) * 3, y - h);
    bCtx.stroke();
  }

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeat, repeat, true),
    bumpMap: finalizeTexture(bCan, repeat, repeat, false),
  };
  cache.set(key, out);
  return out;
}

export function getCobbleTextures(repeatX = 3, repeatY = 14): PbrTextureSet {
  const key = `cobble_${repeatX}_${repeatY}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#b49a78';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(303);
  const rows = 8;
  const cols = 6;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;
      const tone = 205 + Math.round((rand() - 0.5) * 32);
      cCtx.fillStyle = `rgb(${tone}, ${tone - 22}, ${tone - 52})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 7);
      cCtx.fill();

      const bt = 195 + Math.round((rand() - 0.5) * 35);
      bCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 7);
      bCtx.fill();
    }
  }

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bCan, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

export function getCyberTileTextures(repeat = 14): PbrTextureSet {
  const key = `cyber_${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#0d172b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Metallic panel bevels + glowing cyan circuit lines
  cCtx.strokeStyle = '#1e3a5f';
  cCtx.lineWidth = 4;
  cCtx.strokeRect(4, 4, size - 8, size - 8);
  cCtx.strokeRect(4, 4, size / 2 - 4, size / 2 - 4);
  cCtx.strokeRect(size / 2, size / 2, size / 2 - 4, size / 2 - 4);

  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.moveTo(0, size * 0.25);
  cCtx.lineTo(size * 0.35, size * 0.25);
  cCtx.lineTo(size * 0.45, size * 0.45);
  cCtx.lineTo(size, size * 0.45);
  cCtx.stroke();

  bCtx.strokeStyle = '#c8c8c8';
  bCtx.lineWidth = 5;
  bCtx.strokeRect(4, 4, size - 8, size - 8);
  bCtx.strokeRect(size / 2, 4, size / 2 - 4, size / 2 - 4);

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeat, repeat, true),
    bumpMap: finalizeTexture(bCan, repeat, repeat, false),
  };
  cache.set(key, out);
  return out;
}

export function getFacadeWindowTextures(
  baseHex: string,
  windowGlowHex: string,
  repeatX = 2,
  repeatY = 4
): PbrTextureSet {
  const key = `facade_${baseHex}_${windowGlowHex}_${repeatX}_${repeatY}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#a0a0a0';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * 64 + 12;
      const y = r * 64 + 14;
      cCtx.fillStyle = windowGlowHex;
      cCtx.fillRect(x, y, 40, 36);
      cCtx.strokeStyle = 'rgba(255,255,255,0.25)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x, y, 40, 36);

      bCtx.fillStyle = '#404040';
      bCtx.fillRect(x, y, 40, 36);
    }
  }

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bCan, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

export function getSandstoneTileTextures(repeat = 8): PbrTextureSet {
  const key = `sandstone_${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#e7d2ad';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(505);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * 64 + 2;
      const y = r * 64 + 2;
      const v = 228 + Math.round((rand() - 0.5) * 20);
      cCtx.fillStyle = `rgb(${v}, ${v - 20}, ${v - 54})`;
      cCtx.fillRect(x, y, 60, 60);
      cCtx.strokeStyle = 'rgba(130, 100, 60, 0.25)';
      cCtx.strokeRect(x, y, 60, 60);

      bCtx.fillStyle = `rgb(${165 + Math.round((rand() - 0.5) * 30)},165,165)`;
      bCtx.fillRect(x, y, 60, 60);
    }
  }

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeat, repeat, true),
    bumpMap: finalizeTexture(bCan, repeat, repeat, false),
  };
  cache.set(key, out);
  return out;
}

export function getCosmicMarbleTextures(repeat = 9): PbrTextureSet {
  const key = `cosmic_${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#251545';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(707);
  for (let i = 0; i < 45; i++) {
    cCtx.strokeStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.24)' : 'rgba(129, 140, 248, 0.22)';
    cCtx.lineWidth = 1.5 + rand() * 2;
    cCtx.beginPath();
    cCtx.moveTo(rand() * size, rand() * size);
    cCtx.bezierCurveTo(
      rand() * size,
      rand() * size,
      rand() * size,
      rand() * size,
      rand() * size,
      rand() * size
    );
    cCtx.stroke();
  }
  cCtx.strokeStyle = 'rgba(244, 114, 182, 0.32)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(2, 2, size - 4, size - 4);
  bCtx.strokeStyle = '#d0d0d0';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(2, 2, size - 4, size - 4);

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeat, repeat, true),
    bumpMap: finalizeTexture(bCan, repeat, repeat, false),
  };
  cache.set(key, out);
  return out;
}

export function getWoodTextures(repeatX = 2, repeatY = 2): PbrTextureSet {
  const key = `wood_${repeatX}_${repeatY}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#8b522c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(909);
  for (let y = 0; y < size; y += 6) {
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(65, 34, 16, 0.25)' : 'rgba(184, 118, 66, 0.2)';
    cCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = rand() > 0.5 ? '#666666' : '#a8a8a8';
    bCtx.fillRect(0, y, size, 2);
  }

  const out: PbrTextureSet = {
    map: finalizeTexture(cCan, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bCan, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}
