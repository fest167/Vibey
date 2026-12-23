import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VibeyAnimState } from './universeData';

interface VibeyMaster3DProps {
  animState: VibeyAnimState;
  antennaBoost?: number;
  castShadow?: boolean;
}

function createPlushFurTextures(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Soft peach base with lighter cream belly patch in front (+Z maps to U=0.5, V=0.45)
  const bg = cCtx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#f7bc8f');
  bg.addColorStop(0.55, '#f5b282');
  bg.addColorStop(1, '#ee9f6e');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, size, size);

  // Belly highlight centered around UV (0.5, 0.56)
  const belly = cCtx.createRadialGradient(
    size * 0.5,
    size * 0.58,
    size * 0.04,
    size * 0.5,
    size * 0.58,
    size * 0.28
  );
  belly.addColorStop(0, 'rgba(255, 226, 198, 0.85)');
  belly.addColorStop(0.6, 'rgba(252, 206, 170, 0.45)');
  belly.addColorStop(1, 'rgba(245, 178, 130, 0)');
  cCtx.fillStyle = belly;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine plush fur strokes for soft fluffy surface detail
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 5;
    const angle = -Math.PI / 2 + (rand() - 0.5) * 0.45;
    const light = rand() > 0.45;
    cCtx.strokeStyle = light ? 'rgba(255, 232, 210, 0.26)' : 'rgba(222, 136, 92, 0.22)';
    cCtx.lineWidth = 1.1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    cCtx.stroke();

    const bv = light ? 185 : 95;
    bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    bCtx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

function createHaloSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
  grad.addColorStop(0, 'rgba(255, 236, 120, 0.92)');
  grad.addColorStop(0.42, 'rgba(255, 214, 70, 0.42)');
  grad.addColorStop(1, 'rgba(255, 200, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Master 3D VIBEY character preserving exact proportions, peach plush fur,
 * two glowing yellow-tipped antennae, dark eyes with specular catchlights,
 * gentle curved smile, rosy cheeks, and rounded arms & legs with zero clothes or accessories.
 */
export function VibeyMaster3D({
  animState,
  antennaBoost = 0,
  castShadow = true,
}: VibeyMaster3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftAntRef = useRef<THREE.Group>(null);
  const rightAntRef = useRef<THREE.Group>(null);
  const eyeLeftRef = useRef<THREE.Group>(null);
  const eyeRightRef = useRef<THREE.Group>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const { colorMap, bumpMap } = useMemo(() => createPlushFurTextures(), []);
  const haloTex = useMemo(() => createHaloSpriteTexture(), []);

  // Curved geometry for the two exact antennae
  const { leftCurveGeo, rightCurveGeo } = useMemo(() => {
    const leftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.08, 0.19, 0.02),
      new THREE.Vector3(-0.22, 0.36, 0.04),
    ]);
    const rightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, 0.19, 0.02),
      new THREE.Vector3(0.22, 0.36, 0.04),
    ]);
    return {
      leftCurveGeo: new THREE.TubeGeometry(leftCurve, 14, 0.036, 10, false),
      rightCurveGeo: new THREE.TubeGeometry(rightCurve, 14, 0.036, 10, false),
    };
  }, []);

  // Gentle curved smile & eyebrow arcs
  const { smileGeo, browGeo } = useMemo(() => {
    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125, 0.035, 0),
      new THREE.Vector3(-0.055, -0.02, 0.015),
      new THREE.Vector3(0, -0.035, 0.02),
      new THREE.Vector3(0.055, -0.02, 0.015),
      new THREE.Vector3(0.125, 0.035, 0),
    ]);
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.055, 0, 0),
      new THREE.Vector3(0, 0.022, 0.008),
      new THREE.Vector3(0.055, 0, 0),
    ]);
    return {
      smileGeo: new THREE.TubeGeometry(smileCurve, 16, 0.014, 8, false),
      browGeo: new THREE.TubeGeometry(browCurve, 10, 0.01, 6, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      colorMap.dispose();
      bumpMap.dispose();
      haloTex.dispose();
      leftCurveGeo.dispose();
      rightCurveGeo.dispose();
      smileGeo.dispose();
      browGeo.dispose();
    };
  }, [colorMap, bumpMap, haloTex, leftCurveGeo, rightCurveGeo, smileGeo, browGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const lerp = Math.min(1, delta * 11);

    const body = bodyRef.current;
    const lArm = leftArmRef.current;
    const rArm = rightArmRef.current;
    const lLeg = leftLegRef.current;
    const rLeg = rightLegRef.current;
    const lAnt = leftAntRef.current;
    const rAnt = rightAntRef.current;
    if (!body || !lArm || !rArm || !lLeg || !rLeg || !lAnt || !rAnt) return;

    // Periodic gentle blink
    const blinkCycle = t % 4.2;
    const eyeScaleY = blinkCycle > 4.04 ? 0.14 : 1;
    if (eyeLeftRef.current) eyeLeftRef.current.scale.y = THREE.MathUtils.lerp(eyeLeftRef.current.scale.y, eyeScaleY, 0.45);
    if (eyeRightRef.current) eyeRightRef.current.scale.y = THREE.MathUtils.lerp(eyeRightRef.current.scale.y, eyeScaleY, 0.45);

    let bodyY = 0.72;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let scaleY = 1;
    let scaleXZ = 1;

    let lArmX = 0;
    let lArmZ = 0.28;
    let rArmX = 0;
    let rArmZ = -0.28;

    let lLegX = 0;
    let rLegX = 0;
    let legY = 0.14;

    let antSwayX = Math.sin(t * 2.2) * 0.06;
    let antSwayZ = Math.cos(t * 1.9) * 0.04;

    if (animState === 'idle') {
      bodyY = 0.72 + Math.sin(t * 2.2) * 0.022;
      scaleY = 1 + Math.sin(t * 2.2) * 0.018;
      scaleXZ = 1 - Math.sin(t * 2.2) * 0.01;
      lArmZ = 0.28 + Math.sin(t * 2.2) * 0.04;
      rArmZ = -0.28 - Math.sin(t * 2.2) * 0.04;
    } else if (animState === 'walk') {
      const stride = Math.sin(t * 8.5);
      bodyY = 0.72 + Math.abs(stride) * 0.055;
      bodyPitch = 0.08;
      bodyRoll = stride * 0.045;
      lLegX = stride * 0.48;
      rLegX = -stride * 0.48;
      lArmX = -stride * 0.42;
      rArmX = stride * 0.42;
      antSwayX = -0.1 + Math.sin(t * 8.5) * 0.14;
    } else if (animState === 'run') {
      const stride = Math.sin(t * 13.5);
      bodyY = 0.73 + Math.abs(stride) * 0.095;
      bodyPitch = 0.16;
      bodyRoll = stride * 0.065;
      lLegX = stride * 0.72;
      rLegX = -stride * 0.72;
      lArmX = -stride * 0.65;
      rArmX = stride * 0.65;
      lArmZ = 0.42;
      rArmZ = -0.42;
      antSwayX = -0.18 + Math.sin(t * 13.5) * 0.22;
    } else if (animState === 'jump') {
      bodyY = 0.78;
      bodyPitch = -0.06;
      scaleY = 1.07;
      scaleXZ = 0.95;
      lArmZ = 1.05;
      rArmZ = -1.05;
      lLegX = 0.36;
      rLegX = 0.36;
      antSwayX = 0.22;
    } else if (animState === 'wave') {
      bodyY = 0.73 + Math.sin(t * 4) * 0.025;
      bodyRoll = -0.05;
      rArmZ = -1.55 + Math.sin(t * 9.5) * 0.38;
      rArmX = 0.22;
      lArmZ = 0.35;
      antSwayZ = Math.sin(t * 6) * 0.12;
    } else if (animState === 'sit') {
      bodyY = 0.54;
      scaleY = 0.94;
      scaleXZ = 1.05;
      lLegX = -1.1;
      rLegX = -1.1;
      legY = 0.1;
      lArmX = -0.25;
      rArmX = -0.25;
      antSwayX = Math.sin(t * 1.4) * 0.04;
    } else if (animState === 'interact') {
      const hop = Math.abs(Math.sin(t * 10));
      bodyY = 0.74 + hop * 0.12;
      scaleY = 1 + hop * 0.06;
      lArmZ = 1.1 + hop * 0.35;
      rArmZ = -1.1 - hop * 0.35;
      antSwayX = Math.sin(t * 12) * 0.22;
    }

    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, lerp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyPitch, lerp);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bodyRoll, lerp);
    body.scale.set(
      THREE.MathUtils.lerp(body.scale.x, scaleXZ, lerp),
      THREE.MathUtils.lerp(body.scale.y, scaleY, lerp),
      THREE.MathUtils.lerp(body.scale.z, scaleXZ, lerp)
    );

    lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, lArmX, lerp);
    lArm.rotation.z = THREE.MathUtils.lerp(lArm.rotation.z, lArmZ, lerp);
    rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, rArmX, lerp);
    rArm.rotation.z = THREE.MathUtils.lerp(rArm.rotation.z, rArmZ, lerp);

    lLeg.rotation.x = THREE.MathUtils.lerp(lLeg.rotation.x, lLegX, lerp);
    rLeg.rotation.x = THREE.MathUtils.lerp(rLeg.rotation.x, rLegX, lerp);
    lLeg.position.y = THREE.MathUtils.lerp(lLeg.position.y, legY, lerp);
    rLeg.position.y = THREE.MathUtils.lerp(rLeg.position.y, legY, lerp);

    lAnt.rotation.x = THREE.MathUtils.lerp(lAnt.rotation.x, antSwayX, lerp);
    lAnt.rotation.z = THREE.MathUtils.lerp(lAnt.rotation.z, antSwayZ, lerp);
    rAnt.rotation.x = THREE.MathUtils.lerp(rAnt.rotation.x, antSwayX, lerp);
    rAnt.rotation.z = THREE.MathUtils.lerp(rAnt.rotation.z, -antSwayZ, lerp);

    if (bulbMatRef.current) {
      const pulse = 1.1 + Math.sin(t * 3.5) * 0.25 + antennaBoost * 0.9;
      bulbMatRef.current.emissiveIntensity = pulse;
    }
  });

  const plushMaterialProps = {
    map: colorMap,
    bumpMap,
    bumpScale: 0.025,
    roughness: 0.88,
    metalness: 0.02,
  };

  return (
    <group ref={rootRef}>
      {/* Main Round Plush Body + Face + Antennae + Arms */}
      <group ref={bodyRef} position={[0, 0.72, 0]}>
        {/* Rotate torso so UV belly highlight faces +Z forward */}
        <mesh
          castShadow={castShadow}
          receiveShadow
          scale={[0.64, 0.68, 0.6]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <sphereGeometry args={[1, 36, 28]} />
          <meshStandardMaterial {...plushMaterialProps} />
        </mesh>

        {/* Left & Right Glossy Dark Eyes with White Specular Catchlights */}
        <group ref={eyeLeftRef} position={[-0.2, 0.14, 0.54]}>
          <mesh>
            <sphereGeometry args={[0.078, 18, 16]} />
            <meshStandardMaterial color="#18100c" roughness={0.14} metalness={0.08} />
          </mesh>
          <mesh position={[0.024, 0.028, 0.062]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-0.022, -0.024, 0.065]}>
            <sphereGeometry args={[0.01, 8, 8]} />
            <meshBasicMaterial color="#fff8e7" />
          </mesh>
        </group>

        <group ref={eyeRightRef} position={[0.2, 0.14, 0.54]}>
          <mesh>
            <sphereGeometry args={[0.078, 18, 16]} />
            <meshStandardMaterial color="#18100c" roughness={0.14} metalness={0.08} />
          </mesh>
          <mesh position={[0.024, 0.028, 0.062]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-0.022, -0.024, 0.065]}>
            <sphereGeometry args={[0.01, 8, 8]} />
            <meshBasicMaterial color="#fff8e7" />
          </mesh>
        </group>

        {/* Soft Gentle Eyebrows */}
        <mesh geometry={browGeo} position={[-0.2, 0.27, 0.52]} rotation={[0, -0.22, 0.12]}>
          <meshStandardMaterial color="#8c5438" roughness={0.8} />
        </mesh>
        <mesh geometry={browGeo} position={[0.2, 0.27, 0.52]} rotation={[0, 0.22, -0.12]}>
          <meshStandardMaterial color="#8c5438" roughness={0.8} />
        </mesh>

        {/* Tiny Peach Nose */}
        <mesh position={[0, 0.08, 0.595]} scale={[1.2, 0.85, 0.8]}>
          <sphereGeometry args={[0.026, 12, 10]} />
          <meshStandardMaterial color="#e0886b" roughness={0.65} />
        </mesh>

        {/* Gentle Curved Smile + Rosy Cheeks */}
        <mesh geometry={smileGeo} position={[0, 0.005, 0.575]}>
          <meshStandardMaterial color="#59281d" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.015, 0.572]} scale={[1.1, 0.75, 0.4]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial color="#f28482" roughness={0.75} />
        </mesh>

        {/* Rosy Pink Cheeks */}
        <mesh position={[-0.31, 0.02, 0.48]} rotation={[0, -0.45, 0]} scale={[1.25, 0.9, 0.35]}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshStandardMaterial color="#f28683" roughness={0.92} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0.31, 0.02, 0.48]} rotation={[0, 0.45, 0]} scale={[1.25, 0.9, 0.35]}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshStandardMaterial color="#f28683" roughness={0.92} transparent opacity={0.82} />
        </mesh>

        {/* Exactly Two Curved Peach Antennae with Glowing Yellow Spherical Tips */}
        <group ref={leftAntRef} position={[-0.14, 0.62, 0.04]}>
          <mesh geometry={leftCurveGeo} castShadow={castShadow}>
            <meshStandardMaterial color="#f1a676" roughness={0.85} />
          </mesh>
          <group position={[-0.22, 0.38, 0.04]}>
            <mesh>
              <sphereGeometry args={[0.105, 18, 16]} />
              <meshStandardMaterial
                ref={bulbMatRef}
                color="#ffe670"
                emissive="#ffd038"
                emissiveIntensity={1.2}
                roughness={0.28}
              />
            </mesh>
            <sprite scale={[0.48, 0.48, 1]}>
              <spriteMaterial map={haloTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        </group>

        <group ref={rightAntRef} position={[0.14, 0.62, 0.04]}>
          <mesh geometry={rightCurveGeo} castShadow={castShadow}>
            <meshStandardMaterial color="#f1a676" roughness={0.85} />
          </mesh>
          <group position={[0.22, 0.38, 0.04]}>
            <mesh>
              <sphereGeometry args={[0.105, 18, 16]} />
              <meshStandardMaterial
                color="#ffe670"
                emissive="#ffd038"
                emissiveIntensity={1.2}
                roughness={0.28}
              />
            </mesh>
            <sprite scale={[0.48, 0.48, 1]}>
              <spriteMaterial map={haloTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        </group>

        {/* Small Rounded Plush Arms */}
        <group ref={leftArmRef} position={[-0.56, -0.05, 0.05]}>
          <mesh castShadow={castShadow} position={[-0.08, -0.1, 0.06]} scale={[0.88, 1.32, 0.88]}>
            <sphereGeometry args={[0.145, 16, 14]} />
            <meshStandardMaterial color="#f5b180" roughness={0.88} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.56, -0.05, 0.05]}>
          <mesh castShadow={castShadow} position={[0.08, -0.1, 0.06]} scale={[0.88, 1.32, 0.88]}>
            <sphereGeometry args={[0.145, 16, 14]} />
            <meshStandardMaterial color="#f5b180" roughness={0.88} />
          </mesh>
        </group>
      </group>

      {/* Stubby Rounded Peach Legs / Feet */}
      <group ref={leftLegRef} position={[-0.24, 0.14, 0.05]}>
        <mesh castShadow={castShadow} position={[0, -0.04, 0.04]} scale={[1.05, 0.82, 1.25]}>
          <sphereGeometry args={[0.145, 16, 12]} />
          <meshStandardMaterial color="#efa372" roughness={0.88} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.24, 0.14, 0.05]}>
        <mesh castShadow={castShadow} position={[0, -0.04, 0.04]} scale={[1.05, 0.82, 1.25]}>
          <sphereGeometry args={[0.145, 16, 12]} />
          <meshStandardMaterial color="#efa372" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}
