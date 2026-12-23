import { useMemo } from 'react';
import { getCosmicMarbleTextures, getWoodTextures } from '../worldTextures';

export function LifestyleGalaxyWorld() {
  const marbleTex = useMemo(() => getCosmicMarbleTextures(10), []);
  const woodTex = useMemo(() => getWoodTextures(2, 2), []);

  return (
    <group>
      {/* Textured Cosmic Marble Promenade */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial
          map={marbleTex.map}
          bumpMap={marbleTex.bumpMap}
          bumpScale={0.045}
          roughness={0.32}
          metalness={0.45}
        />
      </mesh>

      {/* Luminous Orbital Promenade Rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[8.5, 8.85, 64]} />
        <meshStandardMaterial color="#e879f9" emissive="#e879f9" emissiveIntensity={1.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[15, 15.35, 64]} />
        <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={1.3} />
      </mesh>

      {/* Market Stalls matching l_stall_nw, l_stall_ne, l_stall_sw */}
      {[
        { pos: [-12, 0, -8] as [number, number, number], color: '#ec4899' },
        { pos: [12, 0, -8] as [number, number, number], color: '#a855f7' },
        { pos: [-12, 0, 6] as [number, number, number], color: '#f59e0b' },
      ].map((stall, idx) => (
        <group key={idx} position={stall.pos}>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.2, 1.8, 4.2]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} color="#5e3a8c" roughness={0.6} />
          </mesh>
          {/* Counter Lip */}
          <mesh position={[0, 1.85, 0]} castShadow>
            <boxGeometry args={[6.5, 0.18, 4.5]} />
            <meshStandardMaterial color="#f3e8ff" roughness={0.4} metalness={0.2} />
          </mesh>
          {/* Corner Posts */}
          {[
            [-2.8, -1.8],
            [2.8, -1.8],
            [-2.8, 1.8],
            [2.8, 1.8],
          ].map(([px, pz], j) => (
            <mesh key={j} position={[px, 2.55, pz]} castShadow>
              <cylinderGeometry args={[0.1, 0.1, 1.4, 8]} />
              <meshStandardMaterial color="#e9d5ff" metalness={0.5} roughness={0.3} />
            </mesh>
          ))}
          {/* Awning Canopy */}
          <mesh position={[0, 3.35, 0]} castShadow>
            <boxGeometry args={[6.7, 0.48, 4.7]} />
            <meshStandardMaterial
              color={stall.color}
              emissive={stall.color}
              emissiveIntensity={0.45}
              roughness={0.45}
            />
          </mesh>
        </group>
      ))}

      {/* Central Celestial Arch (l_arch_center: [0, -2], r 2.2) */}
      <group position={[0, 0, -2]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.0, 2.3, 1.0, 32]} />
          <meshStandardMaterial color="#4c1d95" metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0, 3.3, 0]} castShadow>
          <torusGeometry args={[1.8, 0.18, 16, 40]} />
          <meshStandardMaterial color="#f472b6" emissive="#e879f9" emissiveIntensity={1.2} metalness={0.3} />
        </mesh>
        <pointLight position={[0, 3.3, 0]} color="#f472b6" intensity={4.5} distance={16} />
      </group>

      {/* Walkable North Cosmic Terrace (l_stage_n: [0, -17], rx 5.5, rz 3.5, topY 1.1) */}
      <group position={[0, 0, -17]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[11, 1.1, 7]} />
          <meshStandardMaterial map={marbleTex.map} bumpMap={marbleTex.bumpMap} bumpScale={0.04} color="#5b21b6" roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh position={[0, 1.12, 0]} receiveShadow>
          <boxGeometry args={[11.1, 0.05, 7.1]} />
          <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.28, 4.1]} receiveShadow>
          <boxGeometry args={[4.5, 0.56, 1.2]} />
          <meshStandardMaterial color="#6d28d9" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}
export default LifestyleGalaxyWorld;
