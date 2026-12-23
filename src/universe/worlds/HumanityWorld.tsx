export function HumanityWorld() {
  return (
    <group>
      {/* Sunlit Meadow Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color="#6ab05e" roughness={0.92} />
      </mesh>

      {/* Warm Cobblestone Cross Paths */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[4.2, 46]} />
        <meshStandardMaterial color="#e5caa1" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <planeGeometry args={[46, 4.2]} />
        <meshStandardMaterial color="#e5caa1" roughness={0.85} />
      </mesh>

      {/* Central Living Fountain (h_fountain: [0, 0], r 2.8) */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.7, 2.9, 0.8, 28]} />
          <meshStandardMaterial color="#e7d7c1" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.4, 28]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.15} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.55, 1.6, 16]} />
          <meshStandardMaterial color="#d6bfa0" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow>
          <sphereGeometry args={[0.45, 16, 14]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.4} roughness={0.2} />
        </mesh>
      </group>

      {/* West Warm Cottage (h_home_w: [-15, -8], rx 4.0, rz 3.5) */}
      <group position={[-15, 0, -8]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 4.4, 6.8]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.85} />
        </mesh>
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.1, 2.8, 4]} />
          <meshStandardMaterial color="#c2410c" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.4, 3.45]}>
          <boxGeometry args={[1.4, 2.6, 0.12]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
      </group>

      {/* East Warm Cottage (h_home_e: [15, -9], rx 4.0, rz 3.5) */}
      <group position={[15, 0, -9]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 4.4, 6.8]} />
          <meshStandardMaterial color="#ffedd5" roughness={0.85} />
        </mesh>
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.1, 2.8, 4]} />
          <meshStandardMaterial color="#b45309" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.4, 3.45]}>
          <boxGeometry args={[1.4, 2.6, 0.12]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
      </group>

      {/* Trees (h_tree_1 [-9, 9], h_tree_2 [11, 10]) */}
      {[
        [-9, 9],
        [11, 10],
      ].map(([tx, tz], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.65, 3.2, 12]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.0, 0]} castShadow>
            <dodecahedronGeometry args={[2.2, 1]} />
            <meshStandardMaterial color="#2f855a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* North Garden Gazebo (h_gazebo_n: [0, -17], r 3.2) */}
      <group position={[0, 0, -17]}>
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.4, 0.5, 24]} />
          <meshStandardMaterial color="#d6bfa0" roughness={0.8} />
        </mesh>
        <mesh position={[0, 4.2, 0]} castShadow>
          <coneGeometry args={[3.8, 2.0, 8]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
export default HumanityWorld;
