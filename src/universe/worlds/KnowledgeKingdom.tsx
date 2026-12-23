import { useMemo } from 'react';
import {
  getFacadeWindowTextures,
  getSandstoneTileTextures,
  getWoodTextures,
} from '../worldTextures';

export function KnowledgeKingdomWorld() {
  const stoneFloor = useMemo(() => getSandstoneTileTextures(10), []);
  const libraryWall = useMemo(() => getFacadeWindowTextures('#efe0c2', '#065f46', 4, 2), []);
  const woodTex = useMemo(() => getWoodTextures(2, 2), []);

  return (
    <group>
      {/* Textured Sandstone Plaza Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial
          map={stoneFloor.map}
          bumpMap={stoneFloor.bumpMap}
          bumpScale={0.055}
          roughness={0.82}
        />
      </mesh>

      {/* Emerald Courtyard Carpet Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[5.5, 42]} />
        <meshStandardMaterial color="#065f46" roughness={0.78} />
      </mesh>

      {/* Tranquil Reflection Pool (k_pool_center: [0, 2], rx 3.4, rz 2.4) */}
      <group position={[0, 0, 2]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.8, 0.44, 4.8]} />
          <meshStandardMaterial map={stoneFloor.map} bumpMap={stoneFloor.bumpMap} bumpScale={0.03} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.0, 4.0]} />
          <meshStandardMaterial color="#34d399" roughness={0.06} metalness={0.4} />
        </mesh>
      </group>

      {/* Grand Respectful Library Pavilion (k_library_n: [0, -15], rx 8.5, rz 4.5) */}
      <group position={[0, 0, -15]}>
        <mesh position={[0, 3.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[17, 7.6, 8.8]} />
          <meshStandardMaterial
            map={libraryWall.map}
            bumpMap={libraryWall.bumpMap}
            bumpScale={0.05}
            roughness={0.78}
          />
        </mesh>
        <mesh position={[0, 7.95, 0]} castShadow>
          <boxGeometry args={[17.8, 0.75, 9.5]} />
          <meshStandardMaterial color="#047857" roughness={0.55} />
        </mesh>
        <mesh position={[0, 8.55, 0]} castShadow>
          <boxGeometry args={[14.5, 0.5, 7.2]} />
          <meshStandardMaterial color="#d97706" metalness={0.35} roughness={0.45} />
        </mesh>
        {/* Grand Arched Entrance */}
        <mesh position={[0, 2.5, 4.46]}>
          <boxGeometry args={[4.4, 5.0, 0.22]} />
          <meshStandardMaterial color="#064e3b" roughness={0.65} />
        </mesh>
      </group>

      {/* Twin Colonnade Pillars (k_pillar_w [-12, -4], k_pillar_e [12, -4]) */}
      {[-12, 12].map((px) => (
        <group key={px} position={[px, 0, -4]}>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.2, 0.8, 3.2]} />
            <meshStandardMaterial map={stoneFloor.map} roughness={0.75} />
          </mesh>
          <mesh position={[0, 3.7, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.38, 6.6, 24]} />
            <meshStandardMaterial map={stoneFloor.map} bumpMap={stoneFloor.bumpMap} bumpScale={0.03} roughness={0.72} />
          </mesh>
          <mesh position={[0, 7.2, 0]} castShadow>
            <boxGeometry args={[3.3, 0.55, 3.3]} />
            <meshStandardMaterial color="#059669" roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* West Study Bookshelf Alcove with Books (k_shelf_w: [-14, 8], rx 2.8, rz 1.4) */}
      <group position={[-14, 0, 8]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.5, 4.0, 2.6]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} roughness={0.75} />
        </mesh>
        {[0.9, 1.9, 2.9].map((sy, rIdx) => (
          <group key={rIdx} position={[0, sy, 1.32]}>
            <mesh position={[-1.5, 0, 0]}>
              <boxGeometry args={[1.2, 0.55, 0.14]} />
              <meshStandardMaterial color="#047857" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[1.2, 0.55, 0.14]} />
              <meshStandardMaterial color="#b45309" roughness={0.6} />
            </mesh>
            <mesh position={[1.5, 0, 0]}>
              <boxGeometry args={[1.2, 0.55, 0.14]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
export default KnowledgeKingdomWorld;
