import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { WorldMission, WorldPortal } from './universeData';

interface InteractiveObjectProps {
  mission: WorldMission;
  isNear: boolean;
  isCompleted: boolean;
  isMl: boolean;
  onSelect: (mission: WorldMission) => void;
}

export function InteractiveMissionObject({
  mission,
  isNear,
  isCompleted,
  isMl,
  onSelect,
}: InteractiveObjectProps) {
  const floatRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatRef.current) {
      floatRef.current.position.y = Math.sin(t * 2.4 + mission.position[0]) * 0.14;
      floatRef.current.rotation.y = t * 0.7;
    }
    if (ringRef.current) {
      const pulse = isNear ? 1.15 + Math.sin(t * 5) * 0.1 : 1 + Math.sin(t * 2.5) * 0.06;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const accent = isCompleted ? '#10b981' : isNear ? '#fde047' : '#f59e0b';

  return (
    <group
      position={mission.position}
      onClick={(e) => {
        e.stopPropagation();
        if (isNear) onSelect(mission);
      }}
    >
      {/* Glowing ground interaction ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.05, 1.35, 32]} />
        <meshBasicMaterial color={accent} transparent opacity={isNear ? 0.85 : 0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* Playable 3D Object / NPC */}
      <group ref={floatRef}>
        {mission.objectType === 'wallet' && (
          <group position={[0, 0.25, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.16, 0.42]} />
              <meshStandardMaterial color="#8b4513" roughness={0.6} />
            </mesh>
            <mesh position={[0.18, 0.09, 0]}>
              <boxGeometry args={[0.2, 0.04, 0.14]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        )}

        {mission.objectType === 'crystal' && (
          <mesh position={[0, 0.95, 0]} castShadow>
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color={isCompleted ? '#34d399' : '#38bdf8'}
              emissive={isCompleted ? '#10b981' : '#0284c7'}
              emissiveIntensity={0.85}
              roughness={0.18}
              metalness={0.3}
            />
          </mesh>
        )}

        {mission.objectType === 'terminal' && (
          <group position={[0, 0.75, 0]}>
            <mesh castShadow position={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.35, 0.45, 0.8, 16]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh castShadow position={[0, 0.28, 0]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.95, 0.6, 0.1]} />
              <meshStandardMaterial
                color="#0f172a"
                emissive={isCompleted ? '#10b981' : '#38bdf8'}
                emissiveIntensity={0.7}
                roughness={0.2}
              />
            </mesh>
          </group>
        )}

        {mission.objectType === 'book' && (
          <group position={[0, 0.85, 0]}>
            <mesh castShadow position={[0, -0.42, 0]}>
              <cylinderGeometry args={[0.35, 0.48, 0.85, 12]} />
              <meshStandardMaterial color="#d6b88d" roughness={0.7} />
            </mesh>
            <mesh castShadow position={[0, 0.12, 0]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.85, 0.14, 0.62]} />
              <meshStandardMaterial
                color="#065f46"
                emissive={isCompleted ? '#10b981' : '#fbbf24'}
                emissiveIntensity={0.3}
                roughness={0.5}
              />
            </mesh>
          </group>
        )}

        {mission.objectType === 'scales' && (
          <group position={[0, 0.75, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.07, 0.22, 1.3, 12]} />
              <meshStandardMaterial color="#eab308" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh castShadow position={[0, 0.55, 0]}>
              <boxGeometry args={[1.15, 0.08, 0.08]} />
              <meshStandardMaterial color="#facc15" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[-0.5, 0.28, 0]}>
              <cylinderGeometry args={[0.25, 0.2, 0.08, 16]} />
              <meshStandardMaterial color="#fde047" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.5, 0.2, 0]}>
              <cylinderGeometry args={[0.25, 0.2, 0.08, 16]} />
              <meshStandardMaterial color="#fde047" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        )}

        {mission.objectType === 'lantern' && (
          <group position={[0, 0.8, 0]}>
            <mesh castShadow position={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.12, 0.22, 0.8, 10]} />
              <meshStandardMaterial color="#78350f" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <dodecahedronGeometry args={[0.35, 0]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive={isCompleted ? '#34d399' : '#f59e0b'}
                emissiveIntensity={1.25}
                roughness={0.2}
              />
            </mesh>
          </group>
        )}

        {mission.objectType === 'npc' && (
          <group position={[0, 0.72, 0]}>
            {/* Friendly stylized NPC companion figure */}
            <mesh castShadow position={[0, -0.1, 0]}>
              <capsuleGeometry args={[0.32, 0.55, 10, 16]} />
              <meshStandardMaterial color={isCompleted ? '#10b981' : '#f97316'} roughness={0.7} />
            </mesh>
            <mesh castShadow position={[0, 0.55, 0]}>
              <sphereGeometry args={[0.28, 18, 16]} />
              <meshStandardMaterial color="#fde68a" roughness={0.65} />
            </mesh>
            <mesh position={[-0.1, 0.58, 0.24]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color="#1f2937" />
            </mesh>
            <mesh position={[0.1, 0.58, 0.24]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color="#1f2937" />
            </mesh>
          </group>
        )}
      </group>

      {/* Overhead Floating Prompt / Marker */}
      <Html position={[0, 2.05, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap shadow-md border transition-all ${
            isNear
              ? 'bg-amber-400 text-[#3b2110] border-white scale-105'
              : isCompleted
                ? 'bg-emerald-900/85 text-emerald-100 border-emerald-400/50'
                : 'bg-slate-900/80 text-white border-white/25'
          }`}
        >
          {isNear
            ? isMl
              ? `[E] ${mission.npcOrObjectMl}`
              : `[E] ${mission.npcOrObjectEn}`
            : isCompleted
              ? `✓ ${isMl ? mission.titleMl : mission.titleEn}`
              : isMl
                ? mission.titleMl
                : mission.titleEn}
        </div>
      </Html>
    </group>
  );
}

interface PortalGateProps {
  portal: WorldPortal;
  isNear: boolean;
  isUnlocked: boolean;
  isMl: boolean;
  onEnter: (portal: WorldPortal) => void;
}

export function PortalGate({ portal, isNear, isUnlocked, isMl, onEnter }: PortalGateProps) {
  const torusRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (torusRef.current) {
      torusRef.current.rotation.z = state.clock.elapsedTime * 0.8;
    }
  });

  return (
    <group
      position={[portal.x, 0, portal.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (isNear) onEnter(portal);
      }}
    >
      {/* Portal Pillars & Arch */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[2.1, 2.4, 0.2, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh ref={torusRef} position={[0, 2.2, 0]} castShadow>
        <torusGeometry args={[1.65, 0.16, 16, 36]} />
        <meshStandardMaterial
          color={isUnlocked ? portal.color : '#64748b'}
          emissive={isUnlocked ? portal.color : '#334155'}
          emissiveIntensity={isNear ? 1.4 : 0.75}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <circleGeometry args={[1.5, 28]} />
        <meshBasicMaterial
          color={isUnlocked ? portal.color : '#475569'}
          transparent
          opacity={isNear ? 0.36 : 0.18}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Html position={[0, 4.35, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap border shadow-sm ${
            isNear
              ? 'bg-white text-slate-900 border-amber-400'
              : 'bg-slate-900/80 text-white border-white/25'
          }`}
        >
          {isUnlocked
            ? isNear
              ? `[E] ${isMl ? portal.labelMl : portal.labelEn}`
              : isMl
                ? portal.labelMl
                : portal.labelEn
            : isMl
              ? '🔒 കൂടുതൽ XP നേടി തുറക്കൂ'
              : '🔒 Earn XP to Unlock'}
        </div>
      </Html>
    </group>
  );
}

export function WorldSkyDome({
  topColor,
  bottomColor,
  isNight,
  particleColor,
  highQuality,
}: {
  topColor: string;
  bottomColor: string;
  isNight: boolean;
  particleColor: string;
  highQuality: boolean;
}) {
  const skyTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.65, bottomColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [topColor, bottomColor]);

  return (
    <group>
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[120, 24, 16]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      <Sparkles
        count={highQuality ? 95 : 40}
        scale={[52, 16, 52]}
        position={[0, 8, 0]}
        size={isNight ? 3.2 : 2.1}
        speed={0.35}
        color={particleColor}
      />
    </group>
  );
}
