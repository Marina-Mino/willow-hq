import { useMemo } from 'react';

function StylizedTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.36, 2.2, 8]} />
        <meshStandardMaterial color="#8B5E3C" roughness={0.9} />
      </mesh>
      {/* Layered puffy foliage matching the cozy reference aesthetic */}
      <mesh position={[0, 2.5, 0]} castShadow>
        <dodecahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color="#65A34E" roughness={0.85} />
      </mesh>
      <mesh position={[0.55, 3.35, 0.25]} castShadow>
        <dodecahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#78B856" roughness={0.85} />
      </mesh>
      <mesh position={[-0.45, 3.6, -0.2]} castShadow>
        <dodecahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#85C761" roughness={0.85} />
      </mesh>
    </group>
  );
}

function StylizedCloud({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <dodecahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
      <mesh position={[1.0, -0.15, 0.1]}>
        <dodecahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color="#F8FAFC" roughness={1} />
      </mesh>
      <mesh position={[-0.95, -0.2, -0.1]}>
        <dodecahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#F8FAFC" roughness={1} />
      </mesh>
    </group>
  );
}

function OfficeWindow({
  position,
  rotationY = 0,
  width = 2.6,
  height = 2.5,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
}) {
  const blindPositions = useMemo(() => {
    const offsets: number[] = [];
    const half = width / 2 - 0.18;
    // Vertical blinds tucked neatly on left and right edges
    for (let i = 0; i < 4; i += 1) {
      offsets.push(-half + i * 0.13);
      offsets.push(half - i * 0.13);
    }
    return offsets;
  }, [width]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Bright sky glass pane */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[width - 0.16, height - 0.16]} />
        <meshStandardMaterial
          color="#7DD3FC"
          emissive="#38BDF8"
          emissiveIntensity={0.22}
          transparent
          opacity={0.45}
          roughness={0.1}
        />
      </mesh>

      {/* Dark warm-wood outer frame */}
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[width + 0.14, 0.12, 0.2]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>
      <mesh position={[0, -height / 2, 0]} castShadow>
        <boxGeometry args={[width + 0.14, 0.14, 0.24]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>
      <mesh position={[-width / 2, 0, 0]} castShadow>
        <boxGeometry args={[0.12, height, 0.2]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>
      <mesh position={[width / 2, 0, 0]} castShadow>
        <boxGeometry args={[0.12, height, 0.2]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>
      {/* Center mullion */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.07, height - 0.1, 0.12]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[width - 0.1, 0.06, 0.1]} />
        <meshStandardMaterial color="#5C4433" roughness={0.7} />
      </mesh>

      {/* Curtain/blind rail */}
      <mesh position={[0, height / 2 + 0.16, 0.12]}>
        <boxGeometry args={[width + 0.35, 0.06, 0.06]} />
        <meshStandardMaterial color="#374151" roughness={0.5} />
      </mesh>

      {/* Vertical blinds */}
      {blindPositions.map((offsetX, idx) => (
        <mesh
          key={idx}
          position={[offsetX, 0.02, 0.12]}
          rotation={[0, 0.22, 0]}
          castShadow
        >
          <boxGeometry args={[0.09, height + 0.1, 0.015]} />
          <meshStandardMaterial color="#D6D3CE" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Cozy low-poly office room shell, outdoor greenery, and soft warm lighting.
 * Uses a two-wall cutaway layout (back + left walls) so Management Mode has an
 * unobstructed overview while Exploration Mode still frames windows and scenery.
 */
export function OfficeEnvironment() {
  return (
    <group>
      {/* Sky background color */}
      <color attach="background" args={['#93D5FA']} />
      <fog attach="fog" args={['#93D5FA', 32, 65]} />

      {/* Warm, cheerful indie-game lighting */}
      <ambientLight intensity={0.72} color="#FFF8EE" />
      <hemisphereLight args={['#E0F2FE', '#B5A898', 0.55]} />
      <directionalLight
        position={[11, 16, 10]}
        intensity={1.15}
        color="#FFF5E4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0005}
      />

      {/* Outdoor grassy ground visible through windows and around diorama */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#7BC45A" roughness={0.95} />
      </mesh>

      {/* Cozy exterior trees & clouds */}
      <StylizedTree position={[-12.5, -0.14, -9.5]} scale={1.25} />
      <StylizedTree position={[-4.5, -0.14, -11.8]} scale={1.1} />
      <StylizedTree position={[3.2, -0.14, -11.2]} scale={1.3} />
      <StylizedTree position={[10.5, -0.14, -10.5]} scale={1.05} />
      <StylizedTree position={[-13.2, -0.14, -2.0]} scale={1.2} />
      <StylizedTree position={[-12.8, -0.14, 4.8]} scale={0.95} />

      <StylizedCloud position={[-8, 9.5, -18]} scale={1.4} />
      <StylizedCloud position={[5, 11, -20]} scale={1.7} />
      <StylizedCloud position={[-19, 10, -4]} scale={1.3} />

      {/* Main office floor slab */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[18.4, 0.16, 14.4]} />
        <meshStandardMaterial color="#DEDCD6" roughness={0.85} />
      </mesh>

      {/* Subtle patterned inner floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <planeGeometry args={[17.8, 13.8]} />
        <meshStandardMaterial color="#E9E6E0" roughness={0.82} />
      </mesh>
      <gridHelper args={[17.8, 18, '#D5D1C8', '#DFDCD5']} position={[0, 0.03, 0]} />

      {/* Back Wall (z = -7) with cutouts/windows */}
      <group position={[0, 2.1, -7.1]}>
        {/* Lower wall band under windows */}
        <mesh position={[0, -1.55, 0]} receiveShadow castShadow>
          <boxGeometry args={[18.2, 1.1, 0.22]} />
          <meshStandardMaterial color="#EAE7E1" roughness={0.88} />
        </mesh>
        {/* Upper wall band above windows */}
        <mesh position={[0, 1.75, 0]} receiveShadow castShadow>
          <boxGeometry args={[18.2, 0.7, 0.22]} />
          <meshStandardMaterial color="#EAE7E1" roughness={0.88} />
        </mesh>
        {/* Wall pillars between the 3 back windows */}
        {[-8.1, -2.75, 2.75, 8.1].map((xPos, idx) => (
          <mesh key={idx} position={[xPos, 0.2, 0]} receiveShadow castShadow>
            <boxGeometry args={[2.0, 2.5, 0.22]} />
            <meshStandardMaterial color="#EAE7E1" roughness={0.88} />
          </mesh>
        ))}
        {/* Warm wood baseboard */}
        <mesh position={[0, -1.96, 0.12]}>
          <boxGeometry args={[18.0, 0.28, 0.04]} />
          <meshStandardMaterial color="#8C6A4E" roughness={0.75} />
        </mesh>

        {/* Three tall back windows */}
        <OfficeWindow position={[-5.4, 0.2, 0.02]} width={3.2} height={2.5} />
        <OfficeWindow position={[0, 0.2, 0.02]} width={3.2} height={2.5} />
        <OfficeWindow position={[5.4, 0.2, 0.02]} width={3.2} height={2.5} />
      </group>

      {/* Left Wall (x = -9) with two tall windows */}
      <group position={[-9.1, 2.1, 0]}>
        <mesh position={[0, -1.55, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.22, 1.1, 14.2]} />
          <meshStandardMaterial color="#E5E2DC" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.75, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.22, 0.7, 14.2]} />
          <meshStandardMaterial color="#E5E2DC" roughness={0.88} />
        </mesh>
        {[-5.95, 0, 5.95].map((zPos, idx) => (
          <mesh key={idx} position={[0, 0.2, zPos]} receiveShadow castShadow>
            <boxGeometry args={[0.22, 2.5, 2.3]} />
            <meshStandardMaterial color="#E5E2DC" roughness={0.88} />
          </mesh>
        ))}
        {/* Warm wood baseboard */}
        <mesh position={[0.12, -1.96, 0]}>
          <boxGeometry args={[0.04, 0.28, 14.0]} />
          <meshStandardMaterial color="#8C6A4E" roughness={0.75} />
        </mesh>

        {/* Two tall left windows */}
        <OfficeWindow
          position={[0.02, 0.2, -3.1]}
          rotationY={Math.PI / 2}
          width={3.3}
          height={2.5}
        />
        <OfficeWindow
          position={[0.02, 0.2, 3.1]}
          rotationY={Math.PI / 2}
          width={3.3}
          height={2.5}
        />
      </group>

      {/* Low cutaway perimeter curbs on right & front so the diorama looks finished */}
      <mesh position={[9.08, 0.12, 0]} receiveShadow>
        <boxGeometry args={[0.18, 0.24, 14.2]} />
        <meshStandardMaterial color="#8C6A4E" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.12, 7.08]} receiveShadow>
        <boxGeometry args={[18.2, 0.24, 0.18]} />
        <meshStandardMaterial color="#8C6A4E" roughness={0.75} />
      </mesh>

      {/* Warm floating light fixtures near the back wall */}
      {[-5.5, 0, 5.5].map((xPos, idx) => (
        <group key={idx} position={[xPos, 4.05, -3.4]}>
          <mesh>
            <boxGeometry args={[1.5, 0.08, 0.7]} />
            <meshStandardMaterial
              color="#FFFBEB"
              emissive="#FEF3C7"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
