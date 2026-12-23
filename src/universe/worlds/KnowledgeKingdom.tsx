export function KnowledgeKingdomWorld() {
  return (
    <group>
      {/* Sandstone & Courtyard Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color="#e6d3b1" roughness={0.85} />
      </mesh>

      {/* Emerald Courtyard Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[5.5, 42]} />
        <meshStandardMaterial color="#065f46" roughness={0.75} />
      </mesh>

      {/* Tranquil Reflection Pool (k_pool_center: [0, 2], rx 3.4, rz 2.4) */}
      <group position={[0, 0, 2]}>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <boxGeometry args={[6.8, 0.4, 4.8]} />
          <meshStandardMaterial color="#d6c096" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.0, 4.0]} />
          <meshStandardMaterial color="#34d399" roughness={0.12} metalness={0.25} />
        </mesh>
      </group>

      {/* Grand Respectful Library Pavilion (k_library_n: [0, -15], rx 8.5, rz 4.5) */}
      <group position={[0, 0, -15]}>
        <mesh position={[0, 3.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[17, 7.6, 8.8]} />
          <meshStandardMaterial color="#f5e6c8" roughness={0.8} />
        </mesh>
        {/* Geometric Emerald Roof Trim */}
        <mesh position={[0, 7.9, 0]} castShadow>
          <boxGeometry args={[17.6, 0.7, 9.4]} />
          <meshStandardMaterial color="#047857" roughness={0.55} />
        </mesh>
        {/* Respectful Arched Entrance Alcove */}
        <mesh position={[0, 2.5, 4.45]}>
          <boxGeometry args={[4.4, 5.0, 0.2]} />
          <meshStandardMaterial color="#064e3b" roughness={0.7} />
        </mesh>
      </group>

      {/* Twin Colonnade Pillars (k_pillar_w [-12, -4], k_pillar_e [12, -4]) */}
      {[-12, 12].map((px) => (
        <group key={px} position={[px, 0, -4]}>
          <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.25, 1.45, 7, 20]} />
            <meshStandardMaterial color="#eddcc0" roughness={0.75} />
          </mesh>
          <mesh position={[0, 7.2, 0]} castShadow>
            <boxGeometry args={[3.2, 0.5, 3.2]} />
            <meshStandardMaterial color="#059669" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* West Study Bookshelf Alcove (k_shelf_w: [-14, 8], rx 2.8, rz 1.4) */}
      <group position={[-14, 0, 8]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.5, 4.0, 2.6]} />
          <meshStandardMaterial color="#78350f" roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.4, 1.32]}>
          <boxGeometry args={[4.8, 0.4, 0.1]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
export default KnowledgeKingdomWorld;
