import { useMemo } from 'react';
import {
  getCobbleTextures,
  getFacadeWindowTextures,
  getGrassTextures,
  getWoodTextures,
} from '../worldTextures';

export function HumanityWorld() {
  const grassTex = useMemo(() => getGrassTextures(12, 'meadow'), []);
  const cobbleNS = useMemo(() => getCobbleTextures(2, 14), []);
  const cobbleEW = useMemo(() => getCobbleTextures(14, 2), []);
  const cottageWall = useMemo(() => getFacadeWindowTextures('#f7ebd7', '#fde68a', 2, 1), []);
  const woodTex = useMemo(() => getWoodTextures(2, 2), []);

  return (
    <group>
      {/* Textured Sunlit Meadow Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial
          map={grassTex.map}
          bumpMap={grassTex.bumpMap}
          bumpScale={0.07}
          roughness={0.92}
        />
      </mesh>

      {/* Cobblestone Cross Paths */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[4.4, 46]} />
        <meshStandardMaterial
          map={cobbleNS.map}
          bumpMap={cobbleNS.bumpMap}
          bumpScale={0.06}
          roughness={0.82}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <planeGeometry args={[46, 4.4]} />
        <meshStandardMaterial
          map={cobbleEW.map}
          bumpMap={cobbleEW.bumpMap}
          bumpScale={0.06}
          roughness={0.82}
        />
      </mesh>

      {/* Central Stone Fountain (h_fountain: [0, 0], r 2.8) */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.7, 2.95, 0.84, 32]} />
          <meshStandardMaterial
            map={cobbleNS.map}
            bumpMap={cobbleNS.bumpMap}
            bumpScale={0.04}
            color="#f5e6d0"
            roughness={0.72}
          />
        </mesh>
        <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.4, 32]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.08} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.38, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.56, 1.65, 20]} />
          <meshStandardMaterial color="#e5d0b3" roughness={0.68} />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow>
          <cylinderGeometry args={[1.05, 0.65, 0.25, 24]} />
          <meshStandardMaterial color="#e5d0b3" roughness={0.68} />
        </mesh>
        <mesh position={[0, 2.55, 0]} castShadow>
          <sphereGeometry args={[0.4, 18, 16]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.35} roughness={0.1} metalness={0.3} />
        </mesh>
      </group>

      {/* West Cottage (h_home_w: [-15, -8], rx 4.0, rz 3.5) */}
      <group position={[-15, 0, -8]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 4.4, 6.8]} />
          <meshStandardMaterial
            map={cottageWall.map}
            bumpMap={cottageWall.bumpMap}
            bumpScale={0.04}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.1, 2.8, 4]} />
          <meshStandardMaterial color="#c2410c" roughness={0.74} />
        </mesh>
        <mesh position={[0, 1.4, 3.45]}>
          <boxGeometry args={[1.4, 2.6, 0.14]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.72} />
        </mesh>
        <mesh position={[2.2, 5.6, -1.2]} castShadow>
          <boxGeometry args={[0.9, 1.8, 0.9]} />
          <meshStandardMaterial color="#9a3412" roughness={0.85} />
        </mesh>
      </group>

      {/* East Cottage (h_home_e: [15, -9], rx 4.0, rz 3.5) */}
      <group position={[15, 0, -9]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 4.4, 6.8]} />
          <meshStandardMaterial
            map={cottageWall.map}
            bumpMap={cottageWall.bumpMap}
            bumpScale={0.04}
            color="#fff5e4"
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.1, 2.8, 4]} />
          <meshStandardMaterial color="#b45309" roughness={0.74} />
        </mesh>
        <mesh position={[0, 1.4, 3.45]}>
          <boxGeometry args={[1.4, 2.6, 0.14]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.72} />
        </mesh>
      </group>

      {/* Multi-Canopy Realistic Trees (h_tree_1 [-9, 9], h_tree_2 [11, 10]) */}
      {[
        [-9, 9],
        [11, 10],
      ].map(([tx, tz], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          <mesh position={[0, 1.7, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.68, 3.4, 14]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.05} roughness={0.92} />
          </mesh>
          <mesh position={[0, 4.0, 0]} castShadow>
            <icosahedronGeometry args={[2.1, 1]} />
            <meshStandardMaterial color="#2f855a" roughness={0.85} />
          </mesh>
          <mesh position={[-1.1, 3.6, 0.8]} castShadow>
            <icosahedronGeometry args={[1.3, 1]} />
            <meshStandardMaterial color="#38a169" roughness={0.85} />
          </mesh>
          <mesh position={[1.1, 3.7, -0.7]} castShadow>
            <icosahedronGeometry args={[1.35, 1]} />
            <meshStandardMaterial color="#276749" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Decorative Flower Beds */}
      {[
        [-5, 6],
        [6, -5],
        [-6, -6],
      ].map(([fx, fz], i) => (
        <group key={i} position={[fx, 0, fz]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <cylinderGeometry args={[1.1, 1.2, 0.28, 16]} />
            <meshStandardMaterial color="#48bb78" roughness={0.9} />
          </mesh>
          <mesh position={[-0.35, 0.32, 0.2]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color="#fb7185" roughness={0.6} />
          </mesh>
          <mesh position={[0.35, 0.32, -0.2]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color="#facc15" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* North Timber Gazebo (h_gazebo_n: [0, -17], r 3.2) */}
      <group position={[0, 0, -17]}>
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.4, 0.5, 24]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} roughness={0.82} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const ang = (k / 6) * Math.PI * 2;
          return (
            <mesh key={k} position={[Math.cos(ang) * 2.5, 1.9, Math.sin(ang) * 2.5]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 3.3, 10]} />
              <meshStandardMaterial map={woodTex.map} roughness={0.8} />
            </mesh>
          );
        })}
        <mesh position={[0, 4.2, 0]} castShadow>
          <coneGeometry args={[3.8, 2.0, 8]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
export default HumanityWorld;
