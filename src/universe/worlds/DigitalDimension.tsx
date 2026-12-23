import { useMemo } from 'react';
import { getCyberTileTextures, getFacadeWindowTextures } from '../worldTextures';

export function DigitalDimensionWorld() {
  const floorTex = useMemo(() => getCyberTileTextures(14), []);
  const towerTex = useMemo(() => getFacadeWindowTextures('#13223f', '#38bdf8', 2, 5), []);
  const towerTex2 = useMemo(() => getFacadeWindowTextures('#18193e', '#a855f7', 2, 5), []);

  return (
    <group>
      {/* Textured Metallic Cyber Plaza Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial
          map={floorTex.map}
          bumpMap={floorTex.bumpMap}
          bumpScale={0.05}
          roughness={0.35}
          metalness={0.55}
        />
      </mesh>

      {/* Concentric Neon Light Channels */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[7, 7.25, 64]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[15.5, 15.75, 64]} />
        <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.3} />
      </mesh>

      {/* NW Cyber Skyscraper (d_tower_nw: [-14, -12], rx 3.2, rz 3.2) */}
      <group position={[-14, 0, -12]}>
        <mesh position={[0, 7, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 14, 6.2]} />
          <meshStandardMaterial
            map={towerTex.map}
            bumpMap={towerTex.bumpMap}
            bumpScale={0.06}
            metalness={0.65}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 14.3, 0]} castShadow>
          <boxGeometry args={[5.0, 0.7, 5.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 15.6, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 2.6, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2} />
        </mesh>
        <mesh position={[0, 10, 0]}>
          <boxGeometry args={[6.45, 0.25, 6.45]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* NE Cyber Skyscraper (d_tower_ne: [14, -12], rx 3.2, rz 3.2) */}
      <group position={[14, 0, -12]}>
        <mesh position={[0, 8, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 16, 6.2]} />
          <meshStandardMaterial
            map={towerTex2.map}
            bumpMap={towerTex2.bumpMap}
            bumpScale={0.06}
            metalness={0.65}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 16.3, 0]} castShadow>
          <boxGeometry args={[5.0, 0.7, 5.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 12, 0]}>
          <boxGeometry args={[6.45, 0.28, 6.45]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.9} />
        </mesh>
      </group>

      {/* Center Holographic Data Monolith (d_holo_center: [0, -4], r 2.3) */}
      <group position={[0, 0, -4]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.0, 2.35, 0.9, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[1.65, 1.85, 0.2, 32]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <octahedronGeometry args={[1.35, 0]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#0ea5e9"
            emissiveIntensity={1.2}
            roughness={0.12}
            metalness={0.5}
          />
        </mesh>
        <mesh position={[0, 3.2, 0]} rotation={[0.6, 0.4, 0]}>
          <torusGeometry args={[1.95, 0.06, 12, 40]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0, 3.5, 0]} color="#38bdf8" intensity={5} distance={16} />
      </group>

      {/* East Neon Bench (d_bench_e: [10, 4], rx 1.8, rz 0.9) */}
      <group position={[10, 0, 4]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 0.5, 1.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.65, -0.65]} castShadow>
          <boxGeometry args={[3.5, 0.45, 0.16]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.63, 0]}>
          <boxGeometry args={[3.54, 0.07, 1.64]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* West Relay Pylon (d_gate_w: [-13, 5], rx 2.0, rz 2.0) */}
      <group position={[-13, 0, 5]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 4.4, 3.8]} />
          <meshStandardMaterial
            map={towerTex2.map}
            bumpMap={towerTex2.bumpMap}
            bumpScale={0.04}
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 4.7, 0]}>
          <torusGeometry args={[1.4, 0.14, 14, 32]} />
          <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* Elevated Walkable North Cyber Deck (d_deck_n: [0, -18], rx 6, rz 3.5, topY 1.2) */}
      <group position={[0, 0, -18]}>
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[12, 1.2, 7]} />
          <meshStandardMaterial
            map={floorTex.map}
            bumpMap={floorTex.bumpMap}
            bumpScale={0.04}
            metalness={0.55}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 1.22, 0]} receiveShadow>
          <boxGeometry args={[12.1, 0.05, 7.1]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.3, 4.1]} receiveShadow>
          <boxGeometry args={[4.5, 0.6, 1.2]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* Cyber Street Light Pillars around Plaza */}
      {[
        [-7, 10],
        [7, 10],
        [-16, -2],
        [16, -2],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 4.4, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 4.5, 0]}>
            <sphereGeometry args={[0.25, 12, 12]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
export default DigitalDimensionWorld;
