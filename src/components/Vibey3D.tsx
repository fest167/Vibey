import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BUST_MOODS, VIBEY_SPRITES } from '../constants';
import type { VibeyMood, VibeyState } from '../types';

interface Vibey3DProps {
  vibeyState: VibeyState;
  mood: VibeyMood;
  micLevel?: number;
  talkPulse: number;
  isMuted: boolean;
  ariaLabel: string;
  onPoke: () => void;
  onWebGLUnavailable?: () => void;
}

const HERO_ASP = 0.777262180974478;
const HERO_BULBS: [[number, number], [number, number]] = [
  [0.16338193118225192, 0.8650172798487277],
  [0.5568755475206951, 0.919340524599629],
];
const FALLBACK_BULBS: [[number, number], [number, number]] = [
  [0.34, 0.88],
  [0.66, 0.88],
];

const HU = 4.6;
const DEPTH_AMP = 1.25;

interface SpriteAsset {
  url: string;
  texture: THREE.Texture;
  depthTexture: THREE.CanvasTexture;
  aspect: number;
  bulbs: [[number, number], [number, number]];
}

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 224, 95, 0.52)');
  grad.addColorStop(0.45, 'rgba(255, 212, 70, 0.24)');
  grad.addColorStop(1, 'rgba(255, 210, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(70, 40, 34, 0.48)');
  grad.addColorStop(0.55, 'rgba(70, 40, 34, 0.22)');
  grad.addColorStop(1, 'rgba(70, 40, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSolidFallbackTexture(color: string): THREE.DataTexture {
  const data = new Uint8Array(4);
  if (color === 'gray') {
    data[0] = 102;
    data[1] = 102;
    data[2] = 102;
    data[3] = 255;
  } else {
    data[0] = 255;
    data[1] = 255;
    data[2] = 255;
    data[3] = 0;
  }
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a smooth spherical-silhouette depth map from any Vibey sprite's alpha mask
 * and locates the left/right yellow antenna bulb UV centers for additive glow halos.
 */
function buildDepthAndBulbsFromImage(
  img: HTMLImageElement,
  isHeroMain: boolean
): {
  depthTexture: THREE.CanvasTexture;
  aspect: number;
  bulbs: [[number, number], [number, number]];
} {
  const naturalW = Math.max(1, img.naturalWidth || img.width || 512);
  const naturalH = Math.max(1, img.naturalHeight || img.height || 512);
  const aspect = isHeroMain ? HERO_ASP : naturalW / naturalH;

  const W = 224;
  const H = Math.max(128, Math.round(W / Math.max(0.45, Math.min(1.6, aspect))));
  const total = W * H;

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = W;
  sampleCanvas.height = H;
  const sCtx = sampleCanvas.getContext('2d')!;
  sCtx.clearRect(0, 0, W, H);
  sCtx.drawImage(img, 0, 0, W, H);
  const imgData = sCtx.getImageData(0, 0, W, H).data;

  const fg = new Uint8Array(total);
  const dist = new Float32Array(total);

  let sumX = 0;
  let sumY = 0;
  let fgCount = 0;

  let leftSumX = 0;
  let leftSumY = 0;
  let leftWeight = 0;
  let rightSumX = 0;
  let rightSumY = 0;
  let rightWeight = 0;

  const bulbCutoffY = Math.floor(H * 0.56);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const p = idx * 4;
      const a = imgData[p + 3];
      if (a > 14) {
        fg[idx] = 1;
        dist[idx] = 1e6;
        sumX += x;
        sumY += y;
        fgCount++;

        if (!isHeroMain && y < bulbCutoffY) {
          const r = imgData[p];
          const g = imgData[p + 1];
          const b = imgData[p + 2];
          // Glowing yellow bulb heuristic: bright red+green, much lower blue
          if (r > 215 && g > 190 && b < 165 && r - b > 65 && g - b > 50) {
            const weight = (r + g - b * 2) * (a / 255);
            if (x < W * 0.48) {
              leftSumX += x * weight;
              leftSumY += y * weight;
              leftWeight += weight;
            } else {
              rightSumX += x * weight;
              rightSumY += y * weight;
              rightWeight += weight;
            }
          }
        }
      }
    }
  }

  let bulbs: [[number, number], [number, number]] = isHeroMain
    ? HERO_BULBS
    : [
        leftWeight > 800
          ? [leftSumX / leftWeight / W, 1 - leftSumY / leftWeight / H]
          : FALLBACK_BULBS[0],
        rightWeight > 800
          ? [rightSumX / rightWeight / W, 1 - rightSumY / rightWeight / H]
          : FALLBACK_BULBS[1],
      ];

  // Clamp detected bulbs into a sensible upper-frame region
  if (!isHeroMain) {
    bulbs = [
      [Math.max(0.08, Math.min(0.48, bulbs[0][0])), Math.max(0.62, Math.min(0.95, bulbs[0][1]))],
      [Math.max(0.52, Math.min(0.92, bulbs[1][0])), Math.max(0.62, Math.min(0.95, bulbs[1][1]))],
    ];
  }

  // Two-pass Chamfer (3, 4) distance transform inside foreground mask
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!fg[idx]) continue;
      let d = dist[idx];
      if (x > 0) d = Math.min(d, dist[idx - 1] + 3);
      if (y > 0) d = Math.min(d, dist[idx - W] + 3);
      if (x > 0 && y > 0) d = Math.min(d, dist[idx - W - 1] + 4);
      if (x < W - 1 && y > 0) d = Math.min(d, dist[idx - W + 1] + 4);
      dist[idx] = d;
    }
  }

  let maxD = 1;
  for (let y = H - 1; y >= 0; y--) {
    for (let x = W - 1; x >= 0; x--) {
      const idx = y * W + x;
      if (!fg[idx]) continue;
      let d = dist[idx];
      if (x < W - 1) d = Math.min(d, dist[idx + 1] + 3);
      if (y < H - 1) d = Math.min(d, dist[idx + W] + 3);
      if (x < W - 1 && y < H - 1) d = Math.min(d, dist[idx + W + 1] + 4);
      if (x > 0 && y < H - 1) d = Math.min(d, dist[idx + W - 1] + 4);
      dist[idx] = d;
      if (d > maxD) maxD = d;
    }
  }

  const cx = fgCount > 0 ? sumX / fgCount / W : 0.5;
  const cy = fgCount > 0 ? sumY / fgCount / H : 0.55;

  const height = new Float32Array(total);
  const valid = new Uint8Array(total);

  for (let y = 0; y < H; y++) {
    const ny = y / H;
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!fg[idx]) {
        height[idx] = 0.24;
        continue;
      }
      valid[idx] = 1;
      const t = Math.min(1, dist[idx] / Math.max(1, maxD * 0.72));
      const hemi = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));

      const nx = x / W;
      const dx = (nx - cx) / 0.38;
      const dy = (ny - Math.max(0.45, cy)) / 0.36;
      const dome = Math.max(0, 1 - (dx * dx + dy * dy));

      // Centered around ~0.4 so edges sit cleanly at limb plane & center pops roundly forward
      height[idx] = 0.18 + 0.60 * hemi + 0.22 * dome;
    }
  }

  // Dilate edge depth outward into transparent padding so vertex bilinear sampling stays smooth
  const nextHeight = new Float32Array(total);
  const nextValid = new Uint8Array(total);
  for (let pass = 0; pass < 8; pass++) {
    nextHeight.set(height);
    nextValid.set(valid);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const idx = y * W + x;
        if (valid[idx]) continue;
        let acc = 0;
        let n = 0;
        const n1 = idx - 1;
        const n2 = idx + 1;
        const n3 = idx - W;
        const n4 = idx + W;
        if (valid[n1]) {
          acc += height[n1];
          n++;
        }
        if (valid[n2]) {
          acc += height[n2];
          n++;
        }
        if (valid[n3]) {
          acc += height[n3];
          n++;
        }
        if (valid[n4]) {
          acc += height[n4];
          n++;
        }
        if (n > 0) {
          nextHeight[idx] = acc / n;
          nextValid[idx] = 1;
        }
      }
    }
    height.set(nextHeight);
    valid.set(nextValid);
  }

  // 3 separable 5-tap smoothing passes for buttery curved geometry
  const temp = new Float32Array(total);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        let sum = 0;
        let cnt = 0;
        for (let ox = -2; ox <= 2; ox++) {
          const sx = Math.max(0, Math.min(W - 1, x + ox));
          sum += height[row + sx];
          cnt++;
        }
        temp[row + x] = sum / cnt;
      }
    }
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        let sum = 0;
        let cnt = 0;
        for (let oy = -2; oy <= 2; oy++) {
          const sy = Math.max(0, Math.min(H - 1, y + oy));
          sum += temp[sy * W + x];
          cnt++;
        }
        height[row + x] = sum / cnt;
      }
    }
  }

  const outData = sCtx.createImageData(W, H);
  for (let i = 0; i < total; i++) {
    const v = Math.max(0, Math.min(255, Math.round(height[i] * 255)));
    const p = i * 4;
    outData.data[p] = v;
    outData.data[p + 1] = v;
    outData.data[p + 2] = v;
    outData.data[p + 3] = 255;
  }
  sCtx.putImageData(outData, 0, 0);

  const depthTexture = new THREE.CanvasTexture(sampleCanvas);
  depthTexture.minFilter = THREE.LinearFilter;
  depthTexture.magFilter = THREE.LinearFilter;
  depthTexture.needsUpdate = true;

  return { depthTexture, aspect, bulbs };
}

function createReliefMaterial(
  initialMap: THREE.Texture,
  initialDepth: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: initialMap },
      uDepth: { value: initialDepth },
      uAmp: { value: DEPTH_AMP },
      uOp: { value: 0 },
      uBust: { value: 0 },
      uTime: { value: 0 },
      uBreath: { value: 0 },
      uHeadSway: { value: 0 },
      uHeadNod: { value: 0 },
      uSpeakAmp: { value: 0 },
      uPokeWave: { value: 0 },
      uGlowBoost: { value: 0.4 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vDepth;
      uniform sampler2D uDepth;
      uniform float uAmp;
      uniform float uTime;
      uniform float uBreath;
      uniform float uHeadSway;
      uniform float uHeadNod;
      uniform float uSpeakAmp;
      uniform float uPokeWave;
      void main() {
        vUv = uv;
        float depthVal = texture2D(uDepth, uv).r;
        vDepth = depthVal;
        vec3 p = position;

        // Base 3D relief extrusion
        p.z += (depthVal - 0.4) * uAmp;

        // Fluffy tummy breathing & jelly poke ripple
        float bellyMask = exp(-pow((uv.y - 0.36) * 3.1, 2.0));
        float pokeRipple = sin(uv.y * 14.0 - uTime * 18.0) * uPokeWave * 0.032 * bellyMask;
        p.z += (uBreath * 0.075 + uPokeWave * 0.04) * bellyMask + pokeRipple;
        p.x *= 1.0 + (uBreath * 0.032 - uPokeWave * 0.03) * bellyMask;

        // Secondary springy head & antenna sway
        float headMask = smoothstep(0.54, 0.95, uv.y);
        p.x += uHeadSway * 0.075 * headMask;
        p.z += uHeadNod * 0.055 * headMask;

        // Subtle vocal pulse around cheeks/chest when speaking
        float speakMask = exp(-pow((uv.y - 0.56) * 4.5, 2.0));
        p.z += uSpeakAmp * 0.042 * speakMask;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying float vDepth;
      uniform sampler2D uMap;
      uniform sampler2D uDepth;
      uniform float uOp;
      uniform float uBust;
      uniform float uGlowBoost;
      void main() {
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.04) discard;
        float edgeMask = 1.0;
        if (uBust > 0.5) {
          float bottomFade = smoothstep(0.0, 0.14, vUv.y);
          float sideFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          edgeMask = bottomFade * sideFade;
        }
        float alpha = c.a * uOp * edgeMask;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(c.rgb, alpha);
      }
    `,
  });
}

export function Vibey3D({
  vibeyState,
  mood,
  micLevel = 0,
  talkPulse,
  ariaLabel,
  onPoke,
  onWebGLUnavailable,
}: Vibey3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const stateRef = useRef({
    vibeyState,
    mood,
    micLevel,
    talkPulse,
    pokeTime: -10,
  });

  const onPokeRef = useRef(onPoke);
  onPokeRef.current = onPoke;

  const onUnavailableRef = useRef(onWebGLUnavailable);
  onUnavailableRef.current = onWebGLUnavailable;

  const lastTalkPulseRef = useRef(talkPulse);
  const talkPulseTimeRef = useRef(-10);

  // Ref hook allowing prop effect to request sprite cross-fades cleanly inside active WebGL context
  const requestSpriteChangeRef = useRef<((targetMood: VibeyMood) => void) | null>(null);

  useEffect(() => {
    stateRef.current.vibeyState = vibeyState;
    stateRef.current.mood = mood;
    stateRef.current.micLevel = micLevel;
    stateRef.current.talkPulse = talkPulse;
    if (talkPulse !== lastTalkPulseRef.current) {
      lastTalkPulseRef.current = talkPulse;
      talkPulseTimeRef.current = performance.now() / 1000;
    }
    if (vibeyState === 'poked') {
      stateRef.current.pokeTime = performance.now() / 1000;
    }
    requestSpriteChangeRef.current?.(mood);
  }, [vibeyState, mood, micLevel, talkPulse]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackFailed(true);
      onUnavailableRef.current?.();
      return;
    }

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

    // Character root group matching Vibey 3D.html coordinates
    const grp = new THREE.Group();
    grp.position.set(0, HU * 0.5, 0);
    scene.add(grp);

    const fallbackMap = track(createSolidFallbackTexture('clear'));
    const fallbackDepth = track(createSolidFallbackTexture('gray'));

    // Shared high-resolution 220x300 relief plane (exact match to Vibey 3D.html)
    const reliefGeo = track(new THREE.PlaneGeometry(1, 1, 220, 300));
    const layers = [0, 1].map(() => {
      const mat = track(createReliefMaterial(fallbackMap, fallbackDepth));
      const mesh = new THREE.Mesh(reliefGeo, mat);
      mesh.scale.set(HU * HERO_ASP, HU, 1);
      mesh.visible = false;
      grp.add(mesh);
      return { mesh, mat, opacity: 0, aspect: HERO_ASP };
    });

    // Additive yellow glow halos behind Vibey's two antenna bulbs
    const glowTex = track(createGlowTexture());
    const glows = [0, 1].map(() => {
      const mat = track(
        new THREE.SpriteMaterial({
          map: glowTex,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0,
        })
      );
      const sprite = new THREE.Sprite(mat);
      sprite.scale.setScalar(1.7);
      sprite.visible = false;
      grp.add(sprite);
      return { sprite, mat };
    });

    // Soft warm ground contact shadow matching Vibey 3D.html
    const shadowTex = track(createShadowTexture());
    const shadowGeo = track(new THREE.PlaneGeometry(HU * HERO_ASP * 1.15, 1.15));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      })
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, 0.02, 0);
    shadowMesh.rotation.x = -Math.PI / 2;
    scene.add(shadowMesh);

    // Asset cache & cross-fade controller across all Vibey moods
    const assetCache = new Map<string, SpriteAsset>();
    const pendingLoads = new Map<string, Promise<SpriteAsset | null>>();
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);

    let activeSlot = 0;
    let activeUrl = '';
    let desiredUrl = '';
    let targetBulbs: [[number, number], [number, number]] = HERO_BULBS;
    const currentBulbs: [[number, number], [number, number]] = [
      [HERO_BULBS[0][0], HERO_BULBS[0][1]],
      [HERO_BULBS[1][0], HERO_BULBS[1][1]],
    ];
    let activeAspect = HERO_ASP;
    let disposed = false;

    const loadSpriteAsset = (url: string): Promise<SpriteAsset | null> => {
      const cached = assetCache.get(url);
      if (cached) return Promise.resolve(cached);
      const existing = pendingLoads.get(url);
      if (existing) return existing;

      const promise = new Promise<SpriteAsset | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (disposed) {
            resolve(null);
            return;
          }
          const isHeroMain = url === VIBEY_SPRITES.main;
          const tex = track(new THREE.Texture(img));
          tex.anisotropy = maxAnisotropy;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;

          const { depthTexture, aspect, bulbs } = buildDepthAndBulbsFromImage(img, isHeroMain);
          track(depthTexture);

          const asset: SpriteAsset = {
            url,
            texture: tex,
            depthTexture,
            aspect,
            bulbs,
          };
          assetCache.set(url, asset);
          resolve(asset);
        };
        img.onerror = () => {
          resolve(null);
        };
        img.src = url;
      });

      pendingLoads.set(url, promise);
      return promise;
    };

    const activateAsset = (asset: SpriteAsset, targetMood: VibeyMood) => {
      if (disposed) return;
      if (activeUrl === asset.url) {
        layers[activeSlot].mat.uniforms.uBust.value = BUST_MOODS.has(targetMood) ? 1 : 0;
        return;
      }

      const nextSlot = activeUrl === '' ? 0 : 1 - activeSlot;
      const layer = layers[nextSlot];
      layer.mat.uniforms.uMap.value = asset.texture;
      layer.mat.uniforms.uDepth.value = asset.depthTexture;
      layer.mat.uniforms.uBust.value = BUST_MOODS.has(targetMood) ? 1 : 0;
      layer.mesh.scale.set(HU * asset.aspect, HU, 1);
      layer.aspect = asset.aspect;
      if (activeUrl === '') {
        layer.opacity = 1;
        layer.mat.uniforms.uOp.value = 1;
        layer.mesh.visible = true;
      } else {
        layer.opacity = Math.max(layer.opacity, 0.01);
        layer.mesh.visible = true;
      }

      activeSlot = nextSlot;
      activeUrl = asset.url;
      activeAspect = asset.aspect;
      targetBulbs = asset.bulbs;
    };

    const switchToMood = (targetMood: VibeyMood) => {
      const url = VIBEY_SPRITES[targetMood] || VIBEY_SPRITES.main;
      desiredUrl = url;
      const cached = assetCache.get(url);
      if (cached) {
        activateAsset(cached, targetMood);
        return;
      }
      void loadSpriteAsset(url).then((asset) => {
        if (asset && !disposed && desiredUrl === url) {
          activateAsset(asset, stateRef.current.mood);
        }
      });
    };

    requestSpriteChangeRef.current = switchToMood;

    // Load initial mood immediately, then warm common state sprites in background
    switchToMood(stateRef.current.mood);
    const warmupMoods: VibeyMood[] = [
      'main',
      'listening',
      'standing',
      'happy',
      'smile',
      'wink',
      'surprised',
      'sad',
      'sleeping',
      'reading',
      'cozy',
    ];
    const warmupTimer = window.setTimeout(() => {
      for (const m of warmupMoods) {
        const u = VIBEY_SPRITES[m];
        if (u && !assetCache.has(u)) {
          void loadSpriteAsset(u);
        }
      }
    }, 350);

    // Responsive camera framing
    const updateSize = () => {
      if (!container) return;
      const w = Math.max(120, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      const aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;

      const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
      const fitWidthZ = 4.35 / Math.max(0.48, aspect) / (2 * halfTan);
      const camZ = Math.max(10.8, fitWidthZ);

      camera.position.set(0, HU * 0.56, camZ);
      camera.lookAt(0, HU * 0.5, 0);
      camera.updateProjectionMatrix();
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    // Pointer drag-to-tilt + tap-to-poke + subtle cursor gaze
    let drag = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let hoverYaw = 0;
    let hoverPitch = 0;
    let curYaw = 0;
    let velYaw = 0;
    let curPitch = 0;
    let velPitch = 0;
    let curRoll = 0;
    let velRoll = 0;
    let curPosX = 0;
    let velPosX = 0;
    let curPosY = HU * 0.5;
    let velPosY = 0;
    let curScaleX = 1;
    let curScaleY = 1;
    let curScaleZ = 1;
    let curMic = 0;
    let curHeadSway = 0;
    let curHeadNod = 0;
    let curSpeakAmp = 0;

    const stepSpring = (
      val: number,
      vel: number,
      target: number,
      stiffness: number,
      damping: number,
      dt: number
    ): [number, number] => {
      const accel = (target - val) * stiffness - vel * damping;
      const nextVel = vel + accel * dt;
      const nextVal = val + nextVel * dt;
      return [nextVal, nextVel];
    };

    const handlePointerDown = (e: PointerEvent) => {
      drag = true;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        movedDist += Math.hypot(dx, dy);
        targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.006, -0.75, 0.75);
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.004, -0.35, 0.35);
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
        const ny = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
        hoverYaw = nx * 0.14;
        hoverPitch = ny * 0.08;
      }
    };

    const finishDrag = (e: PointerEvent, allowPoke: boolean) => {
      const wasDrag = drag;
      drag = false;
      targetYaw = 0;
      targetPitch = 0;
      renderer.domElement.style.cursor = 'grab';
      try {
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      if (wasDrag && allowPoke && movedDist < 9 && Math.hypot(e.clientX - startX, e.clientY - startY) < 9) {
        stateRef.current.pokeTime = performance.now() / 1000;
        onPokeRef.current();
      }
    };

    const handlePointerUp = (e: PointerEvent) => finishDrag(e, true);
    const handlePointerCancel = (e: PointerEvent) => finishDrag(e, false);
    const handlePointerLeave = () => {
      hoverYaw = 0;
      hoverPitch = 0;
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let rafId = 0;
    let prevTime = performance.now() / 1000;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const t = nowMs / 1000;
      const dt = Math.min(0.05, Math.max(0.001, t - prevTime));
      prevTime = t;

      const { vibeyState: st, micLevel: mic, pokeTime } = stateRef.current;
      const pulseAge = Math.max(0, t - talkPulseTimeRef.current);
      const talkPulseBoost = pulseAge < 0.34 ? Math.sin((pulseAge / 0.34) * Math.PI) : 0;

      const pokeAge = t - pokeTime;
      const pokeActive = pokeAge >= 0 && pokeAge < 0.75;
      const pokeWave = pokeActive ? Math.exp(-pokeAge * 4.5) * Math.sin(pokeAge * 24) : 0;

      curMic = THREE.MathUtils.lerp(curMic, THREE.MathUtils.clamp(mic, 0, 1), Math.min(1, dt * 16));

      const isSleepy = st === 'sleepy';
      const isHappy = st === 'happy';
      const isTalking = st === 'talking' || talkPulseBoost > 0.05;
      const isListening = st === 'listening';
      const isThinking = st === 'thinking';

      // Motion goals: multi-harmonic free body movement + responsive state choreography
      const motionScale = calm ? 0.25 : 1;
      let goalYaw = !drag
        ? (Math.sin(t * 0.58) * 0.16 + Math.sin(t * 1.19) * 0.06) * motionScale + hoverYaw
        : targetYaw;
      let goalPitch = drag ? targetPitch : hoverPitch + Math.sin(t * 0.92) * 0.025 * motionScale;
      let goalRoll = !drag ? Math.sin(t * 0.67) * 0.032 * motionScale : -targetYaw * 0.08;
      let goalX = !drag ? Math.sin(t * 0.52) * 0.075 * motionScale : 0;
      let goalY = HU * 0.5;
      let goalScaleX = 1;
      let goalScaleY = 1;
      let goalScaleZ = 1;
      let breathVal = Math.sin(t * 2.1) * 0.55 * motionScale;
      let speakAmpGoal = 0;
      let glowBoostGoal = 0.4;

      if (!drag) {
        if (isSleepy) {
          goalYaw = Math.sin(t * 0.42) * 0.055 * motionScale;
          goalPitch = 0.12 + Math.sin(t * 0.85) * 0.035 * motionScale;
          goalRoll = Math.sin(t * 0.38) * 0.025 * motionScale;
          goalX = Math.sin(t * 0.3) * 0.025 * motionScale;
          goalY = HU * 0.5 - 0.14;
          const breath = Math.sin(t * 1.05) * 0.034 * motionScale;
          breathVal = Math.sin(t * 1.05) * 0.9 * motionScale;
          goalScaleY = 1 + breath;
          goalScaleX = 1 - breath * 0.45;
          glowBoostGoal = 0.15;
        } else if (isHappy) {
          const hop = Math.abs(Math.sin(t * 7.2)) * 0.36 * motionScale;
          const stretch = Math.sin(t * 14.4) * 0.058 * motionScale;
          goalY = HU * 0.5 + hop;
          goalX = Math.sin(t * 3.6) * 0.11 * motionScale;
          goalYaw = Math.sin(t * 3.6) * 0.28 * motionScale + hoverYaw * 0.5;
          goalRoll = Math.sin(t * 7.2) * 0.095 * motionScale;
          goalScaleY = 1 + stretch;
          goalScaleX = 1 - stretch * 0.55;
          breathVal = Math.sin(t * 6.0) * 0.65 * motionScale;
          glowBoostGoal = 0.95;
        } else if (isTalking) {
          const speechEnv = Math.max(talkPulseBoost, 0.45 + 0.55 * Math.abs(Math.sin(t * 10.5)));
          const hop = Math.abs(Math.sin(t * 8.4)) * 0.14 * speechEnv * motionScale;
          const stretch = Math.sin(t * 12.6) * 0.05 * speechEnv * motionScale;
          goalY = HU * 0.5 + hop;
          goalX = Math.sin(t * 2.4) * 0.055 * motionScale;
          goalYaw = (Math.sin(t * 4.2) * 0.21 + Math.sin(t * 1.8) * 0.06) * motionScale + hoverYaw * 0.5;
          goalPitch = Math.sin(t * 6.5) * 0.05 * motionScale + hoverPitch * 0.5;
          goalRoll = Math.sin(t * 5.8) * 0.052 * motionScale;
          goalScaleY = 1 + stretch;
          goalScaleX = 1 - stretch * 0.55;
          goalScaleZ = 1 + speechEnv * 0.045;
          speakAmpGoal = speechEnv * motionScale;
          glowBoostGoal = 0.72 + speechEnv * 0.25;
        } else if (isListening) {
          const micBounce = curMic * 0.26;
          const breath = Math.sin(t * 3.0) * 0.022 * motionScale;
          goalYaw = Math.sin(t * 1.1) * 0.13 * motionScale + hoverYaw * 0.6;
          goalPitch = -0.085 + hoverPitch * 0.5;
          goalRoll = Math.sin(t * 1.35) * 0.035 * motionScale;
          goalX = Math.sin(t * 0.85) * 0.035 * motionScale;
          goalY = HU * 0.5 + micBounce + breath * 0.4;
          goalScaleY = 1.028 + micBounce * 0.18 + breath;
          goalScaleX = 0.99 + micBounce * 0.12;
          glowBoostGoal = 0.8 + curMic * 0.35;
        } else if (isThinking) {
          goalYaw = (Math.sin(t * 1.25) * 0.25 + Math.sin(t * 0.55) * 0.08) * motionScale + hoverYaw * 0.5;
          goalPitch = 0.065 + Math.sin(t * 1.7) * 0.042 * motionScale;
          goalRoll = 0.095 + Math.sin(t * 1.4) * 0.05 * motionScale;
          goalX = Math.sin(t * 0.95) * 0.065 * motionScale;
          goalY = HU * 0.5 + Math.sin(t * 1.9) * 0.06 * motionScale;
          glowBoostGoal = 0.65;
        } else {
          // Organic idle figure-8 float, breathing, and occasional playful peek tilt
          const breath = Math.sin(t * 2.1) * 0.02 * motionScale;
          const peekWave = Math.pow(Math.max(0, Math.sin(t * 0.38)), 6.0);
          goalRoll += peekWave * 0.075 * motionScale;
          goalY = HU * 0.5 + (Math.sin(t * 1.35) * 0.042 + Math.cos(t * 0.78) * 0.018) * motionScale;
          goalScaleY = 1 + breath;
          goalScaleX = 1 - breath * 0.5;
        }
      }

      if (pokeActive) {
        goalY += Math.max(0, Math.sin(pokeAge * 10)) * 0.28 * Math.exp(-pokeAge * 2.4);
        goalScaleY *= 1 - pokeWave * 0.17;
        goalScaleX *= 1 + pokeWave * 0.13;
        goalRoll += pokeWave * 0.15;
        glowBoostGoal = 1.0;
      }

      // Spring-damper integration for natural weight, bounce, and drag-release inertia
      const rotStiff = drag ? 180 : 95;
      const rotDamp = drag ? 22 : 13.5;
      [curYaw, velYaw] = stepSpring(curYaw, velYaw, goalYaw, rotStiff, rotDamp, dt);
      [curPitch, velPitch] = stepSpring(curPitch, velPitch, goalPitch, rotStiff, rotDamp, dt);
      [curRoll, velRoll] = stepSpring(curRoll, velRoll, goalRoll, 110, 14, dt);
      [curPosX, velPosX] = stepSpring(curPosX, velPosX, goalX, 110, 15, dt);
      [curPosY, velPosY] = stepSpring(curPosY, velPosY, goalY, 145, 16, dt);

      const scaleBlend = Math.min(1, dt * 12);
      curScaleX = THREE.MathUtils.lerp(curScaleX, goalScaleX, scaleBlend);
      curScaleY = THREE.MathUtils.lerp(curScaleY, goalScaleY, scaleBlend);
      curScaleZ = THREE.MathUtils.lerp(curScaleZ, goalScaleZ, scaleBlend);

      // Secondary head/antenna lag driven by angular velocity + gentle sway
      const headSwayGoal = THREE.MathUtils.clamp(-velYaw * 0.16 - velRoll * 0.2 + Math.sin(t * 1.9) * 0.08 * motionScale, -0.65, 0.65);
      const headNodGoal = THREE.MathUtils.clamp(velPitch * 0.15 - velPosY * 0.08, -0.55, 0.55);
      curHeadSway = THREE.MathUtils.lerp(curHeadSway, headSwayGoal, Math.min(1, dt * 10));
      curHeadNod = THREE.MathUtils.lerp(curHeadNod, headNodGoal, Math.min(1, dt * 10));
      curSpeakAmp = THREE.MathUtils.lerp(curSpeakAmp, speakAmpGoal, Math.min(1, dt * 18));

      grp.position.set(curPosX, curPosY, 0);
      grp.rotation.set(curPitch, curYaw, curRoll);
      grp.scale.set(curScaleX, curScaleY, curScaleZ);

      // Smooth cross-fade & organic shader uniform updates
      const fadeStep = Math.min(1, dt * 10);
      for (let i = 0; i < 2; i++) {
        const layer = layers[i];
        const targetOp = i === activeSlot ? 1 : 0;
        layer.opacity = THREE.MathUtils.lerp(layer.opacity, targetOp, fadeStep);
        if (Math.abs(layer.opacity - targetOp) < 0.005) layer.opacity = targetOp;
        const u = layer.mat.uniforms;
        u.uOp.value = layer.opacity;
        u.uTime.value = t;
        u.uBreath.value = breathVal;
        u.uHeadSway.value = curHeadSway;
        u.uHeadNod.value = curHeadNod;
        u.uSpeakAmp.value = curSpeakAmp;
        u.uPokeWave.value = pokeWave;
        u.uGlowBoost.value = THREE.MathUtils.lerp(u.uGlowBoost.value, glowBoostGoal, Math.min(1, dt * 8));
        layer.mesh.visible = layer.opacity > 0.01;
      }

      // Smoothly position and pulse additive yellow antenna glows
      const activeLayerOp = layers[activeSlot].opacity;
      const activeWU = HU * activeAspect;
      for (let i = 0; i < 2; i++) {
        currentBulbs[i][0] = THREE.MathUtils.lerp(currentBulbs[i][0], targetBulbs[i][0], Math.min(1, dt * 8));
        currentBulbs[i][1] = THREE.MathUtils.lerp(currentBulbs[i][1], targetBulbs[i][1], Math.min(1, dt * 8));

        let gOp = 0.85 + Math.sin(t * 3 + i) * 0.12;
        let gScale = 1.7;

        if (isSleepy) {
          gOp = 0.25 + Math.sin(t * 1.2 + i) * 0.06;
          gScale = 1.25;
        } else if (isThinking) {
          const wave = i === 0 ? Math.sin(t * 6.5) : -Math.sin(t * 6.5);
          gOp = 0.4 + Math.max(0, wave) * 0.72;
          gScale = 1.45 + Math.max(0, wave) * 0.42;
        } else if (isTalking) {
          const talkWave = Math.abs(Math.sin(t * 10.5 + i * 1.3));
          gOp = 0.75 + talkWave * 0.42 + talkPulseBoost * 0.2;
          gScale = 1.65 + talkWave * 0.35 + talkPulseBoost * 0.25;
        } else if (isListening) {
          gOp = 0.88 + curMic * 0.35;
          gScale = 1.72 + curMic * 0.45;
        } else if (isHappy || pokeActive) {
          gOp = 1.0;
          gScale = 2.05;
        }

        const glow = glows[i];
        glow.sprite.position.set(
          (currentBulbs[i][0] - 0.5) * activeWU + curHeadSway * 0.075 * activeWU,
          (currentBulbs[i][1] - 0.5) * HU,
          -0.12 + curHeadNod * 0.055
        );
        glow.sprite.scale.setScalar(gScale);
        glow.mat.opacity = Math.min(1, activeLayerOp * gOp);
        glow.sprite.visible = glow.mat.opacity > 0.01;
      }

      // Dynamic floor shadow tracks hop elevation
      const hopDelta = Math.max(0, curPosY - HU * 0.5);
      const shadowScale = Math.max(0.68, 1 - hopDelta * 0.45) * (isSleepy ? 1.08 : 1);
      shadowMesh.position.x = curPosX * 0.85;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = Math.max(0.45, 0.92 - hopDelta * 0.6);

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.clearTimeout(warmupTimer);
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      requestSpriteChangeRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackFailed) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPoke();
        }
      }}
      className="w-full h-full select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70 rounded-full"
    />
  );
}
