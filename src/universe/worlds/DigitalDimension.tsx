export function DigitalDimensionWorld() {
  return (
    <group>
      {/* Main Cyber Plaza Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.65} metalness={0.25} />
      </mesh>

      {/* Neon Grid Overlay Rings & Crosswalks */}
      <gridHelper args={[68, 34, '#38bdf8', '#1e3a5f']} position={[0, 0.02, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[7, 7.35, 48]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>

      {/* NW Cyber Tower (matches collider d_tower_nw: [-14, -12], rx 3.2, rz 3.2) */}
      <group position={[-14, 0, -12]}>
        <mesh position={[0, 7, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 14, 6.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 10, 0]}>
          <boxGeometry args={[6.4, 0.35, 6.4]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 5, 0]}>
          <boxGeometry args={[6.4, 0.35, 6.4]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* NE Cyber Tower (matches collider d_tower_ne: [14, -12], rx 3.2, rz 3.2) */}
      <group position={[14, 0, -12]}>
        <mesh position={[0, 8, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 16, 6.2]} />
          <meshStandardMaterial color="#172554" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 12, 0]}>
          <boxGeometry args={[6.4, 0.4, 6.4]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.7} />
        </mesh>
        <mesh position={[0, 6.5, 0]}>
          <boxGeometry args={[6.4, 0.35, 6.4]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* Center Holographic Data Monolith (d_holo_center: [0, -4], r 2.3) */}
      <group position={[0, 0, -4]}>
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.1, 2.4, 1.2, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <octahedronGeometry args={[1.4, 0]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={1.1}
            roughness={0.15}
            metalness={0.4}
            wireframe
          />
        </mesh>
        <pointLight position={[0, 3.5, 0]} color="#38bdf8" intensity={4} distance={14} />
      </group>

      {/* East Neon Bench (d_bench_e: [10, 4], rx 1.8, rz 0.9) */}
      <group position={[10, 0, 4]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 0.5, 1.6]} />
          <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[3.55, 0.08, 1.65]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* West Relay Pylon (d_gate_w: [-13, 5], rx 2.0, rz 2.0) */}
      <group position={[-13, 0, 5]}>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 4.4, 3.8]} />
          <meshStandardMaterial color="#1e1b4b" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 4.6, 0]}>
          <torusGeometry args={[1.4, 0.14, 12, 24]} />
          <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={1.3} />
        </mesh>
      </group>

      {/* Elevated Walkable North Cyber Deck (d_deck_n: [0, -18], rx 6, rz 3.5, topY 1.2) */}
      <group position={[0, 0, -18]}>
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[12, 1.2, 7]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.22, 0]} receiveShadow>
          <boxGeometry args={[12.1, 0.06, 7.1]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.45} />
        </mesh>
        {/* Walk-up step on South face */}
        <mesh position={[0, 0.3, 4.1]} receiveShadow>
          <boxGeometry args={[4.5, 0.6, 1.2]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
export default DigitalDimensionWorld;
