export function LifestyleGalaxyWorld() {
  return (
    <group>
      {/* Cosmic Promenade Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color="#241642" roughness={0.55} metalness={0.3} />
      </mesh>

      {/* Glowing Orbital Rings on Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[8.5, 8.9, 48]} />
        <meshBasicMaterial color="#e879f9" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[15, 15.35, 48]} />
        <meshBasicMaterial color="#f472b6" />
      </mesh>

      {/* Market Stalls matching l_stall_nw, l_stall_ne, l_stall_sw */}
      {[
        { pos: [-12, 0, -8] as [number, number, number], color: '#ec4899' },
        { pos: [12, 0, -8] as [number, number, number], color: '#a855f7' },
        { pos: [-12, 0, 6] as [number, number, number], color: '#f59e0b' },
      ].map((stall, idx) => (
        <group key={idx} position={stall.pos}>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.2, 2.2, 4.2]} />
            <meshStandardMaterial color="#3b2667" roughness={0.55} />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow>
            <boxGeometry args={[6.6, 0.65, 4.6]} />
            <meshStandardMaterial
              color={stall.color}
              emissive={stall.color}
              emissiveIntensity={0.45}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}

      {/* Central Celestial Arch (l_arch_center: [0, -2], r 2.2) */}
      <group position={[0, 0, -2]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.0, 2.3, 1.0, 24]} />
          <meshStandardMaterial color="#4c1d95" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.3, 0]} castShadow>
          <torusGeometry args={[1.8, 0.18, 14, 32]} />
          <meshStandardMaterial color="#f472b6" emissive="#e879f9" emissiveIntensity={1.1} />
        </mesh>
        <pointLight position={[0, 3.3, 0]} color="#f472b6" intensity={3.5} distance={14} />
      </group>

      {/* Walkable North Cosmic Terrace (l_stage_n: [0, -17], rx 5.5, rz 3.5, topY 1.1) */}
      <group position={[0, 0, -17]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[11, 1.1, 7]} />
          <meshStandardMaterial color="#4c1d95" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.12, 0]} receiveShadow>
          <boxGeometry args={[11.1, 0.06, 7.1]} />
          <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.28, 4.1]} receiveShadow>
          <boxGeometry args={[4.5, 0.56, 1.2]} />
          <meshStandardMaterial color="#6d28d9" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
export default LifestyleGalaxyWorld;
