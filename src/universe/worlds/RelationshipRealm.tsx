import { useMemo } from 'react';
import {
  getCobbleTextures,
  getFacadeWindowTextures,
  getGrassTextures,
  getWoodTextures,
} from '../worldTextures';

export function RelationshipRealmWorld() {
  const grassTex = useMemo(() => getGrassTextures(12, 'twilight'), []);
  const stoneTex = useMemo(() => getCobbleTextures(6, 6), []);
  const homeWall = useMemo(() => getFacadeWindowTextures('#fff2e0', '#fdba74', 3, 1), []);
  const woodTex = useMemo(() => getWoodTextures(2, 2), []);

  return (
    <group>
      {/* Textured Twilight Meadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial
          map={grassTex.map}
          bumpMap={grassTex.bumpMap}
          bumpScale={0.07}
          roughness={0.9}
        />
      </mesh>

      {/* Flagstone Courtyard Walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[12.5, 48]} />
        <meshStandardMaterial
          map={stoneTex.map}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.05}
          roughness={0.82}
        />
      </mesh>

      {/* North Family Porch Home (r_porch_n: [0, -15], rx 6.5, rz 3.8) */}
      <group position={[0, 0, -15]}>
        <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 5.0, 7.4]} />
          <meshStandardMaterial
            map={homeWall.map}
            bumpMap={homeWall.bumpMap}
            bumpScale={0.04}
            roughness={0.84}
          />
        </mesh>
        <mesh position={[0, 5.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[9.6, 2.8, 4]} />
          <meshStandardMaterial color="#be123c" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.5, 3.76]}>
          <boxGeometry args={[2.2, 3.0, 0.14]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} roughness={0.7} />
        </mesh>
      </group>

      {/* Twin Gathering Gazebos (r_gazebo_w [-13, -4], r_gazebo_e [13, -4]) */}
      {[-13, 13].map((gx) => (
        <group key={gx} position={[gx, 0, -4]}>
          <mesh position={[0, 0.25, 0]} receiveShadow>
            <cylinderGeometry args={[2.7, 2.9, 0.5, 24]} />
            <meshStandardMaterial map={stoneTex.map} roughness={0.8} />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <mesh key={k} position={[Math.cos(ang) * 2.1, 1.75, Math.sin(ang) * 2.1]} castShadow>
                <cylinderGeometry args={[0.14, 0.14, 3.0, 10]} />
                <meshStandardMaterial map={woodTex.map} roughness={0.75} />
              </mesh>
            );
          })}
          <mesh position={[0, 3.9, 0]} castShadow>
            <coneGeometry args={[3.3, 1.8, 8]} />
            <meshStandardMaterial color="#fb7185" roughness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Glowing Courtyard Lantern Pillars (r_lantern_sw [-9, 8], r_lantern_se [9, 8]) */}
      {[-9, 9].map((lx) => (
        <group key={lx} position={[lx, 0, 8]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.55, 3.6, 14]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.85, 0]}>
            <sphereGeometry args={[0.55, 18, 16]} />
            <meshStandardMaterial color="#fed7aa" emissive="#fb923c" emissiveIntensity={1.6} roughness={0.2} />
          </mesh>
          <pointLight position={[0, 4.0, 0]} color="#fb923c" intensity={4} distance={16} />
        </group>
      ))}
    </group>
  );
}
export default RelationshipRealmWorld;
