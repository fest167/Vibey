export function RelationshipRealmWorld() {
  return (
    <group>
      {/* Lush Courtyard Meadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color="#4a7c59" roughness={0.9} />
      </mesh>

      {/* Warm Stone Courtyard Walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[12, 36]} />
        <meshStandardMaterial color="#d6b89c" roughness={0.82} />
      </mesh>

      {/* North Family Porch Home (r_porch_n: [0, -15], rx 6.5, rz 3.8) */}
      <group position={[0, 0, -15]}>
        <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 5.0, 7.4]} />
          <meshStandardMaterial color="#fff7ed" roughness={0.85} />
        </mesh>
        <mesh position={[0, 5.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[9.6, 2.8, 4]} />
          <meshStandardMaterial color="#be123c" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.5, 3.75]}>
          <boxGeometry args={[2.2, 3.0, 0.12]} />
          <meshStandardMaterial color="#9a3412" roughness={0.7} />
        </mesh>
      </group>

      {/* Twin Gathering Gazebos (r_gazebo_w [-13, -4], r_gazebo_e [13, -4]) */}
      {[-13, 13].map((gx) => (
        <group key={gx} position={[gx, 0, -4]}>
          <mesh position={[0, 0.25, 0]} receiveShadow>
            <cylinderGeometry args={[2.7, 2.9, 0.5, 20]} />
            <meshStandardMaterial color="#e7d3be" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.9, 0]} castShadow>
            <coneGeometry args={[3.3, 1.8, 8]} />
            <meshStandardMaterial color="#fb7185" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Glowing Courtyard Lantern Pillars (r_lantern_sw [-9, 8], r_lantern_se [9, 8]) */}
      {[-9, 9].map((lx) => (
        <group key={lx} position={[lx, 0, 8]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.55, 3.6, 12]} />
            <meshStandardMaterial color="#57351f" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.8, 0]}>
            <sphereGeometry args={[0.55, 16, 14]} />
            <meshStandardMaterial color="#fed7aa" emissive="#fb923c" emissiveIntensity={1.4} />
          </mesh>
          <pointLight position={[0, 4.0, 0]} color="#fb923c" intensity={3} distance={14} />
        </group>
      ))}
    </group>
  );
}
export default RelationshipRealmWorld;
