import { useMemo } from 'react';
import { getHqMaterials } from '../materials/hqMaterials';

function GardenTree({
  position,
  scale = 1,
  variant = 'willow',
}: {
  position: [number, number, number];
  scale?: number;
  variant?: 'willow' | 'oak' | 'blossom';
}) {
  const leafMain =
    variant === 'blossom' ? '#F9A8D4' : variant === 'willow' ? '#4FA64B' : '#5EA847';
  const leafTop =
    variant === 'blossom' ? '#FBCFE8' : variant === 'willow' ? '#6CC45E' : '#7BC45C';

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.34, 2.4, 8]} />
        <meshStandardMaterial color="#7C5134" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <dodecahedronGeometry args={[1.38, 1]} />
        <meshStandardMaterial color={leafMain} roughness={0.85} />
      </mesh>
      <mesh position={[0.62, 3.4, 0.3]} castShadow>
        <dodecahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color={leafTop} roughness={0.85} />
      </mesh>
      <mesh position={[-0.58, 3.2, -0.25]} castShadow>
        <dodecahedronGeometry args={[0.88, 1]} />
        <meshStandardMaterial color={leafMain} roughness={0.85} />
      </mesh>
      {/* Draped willow fronds */}
      {variant === 'willow' &&
        [-0.85, -0.3, 0.3, 0.85].map((fx, i) => (
          <mesh key={i} position={[fx, 1.75, (i % 2 === 0 ? 0.65 : -0.65)]}>
            <capsuleGeometry args={[0.16, 1.15, 4, 6]} />
            <meshStandardMaterial color="#65B857" roughness={0.85} />
          </mesh>
        ))}
    </group>
  );
}

function FlowerBed({
  position,
  width = 3.2,
  depth = 1.2,
  colors = ['#F472B6', '#FBBF24', '#A78BFA', '#FB7185'],
}: {
  position: [number, number, number];
  width?: number;
  depth?: number;
  colors?: string[];
}) {
  const blooms = useMemo(() => {
    const items: Array<{ x: number; z: number; color: string }> = [];
    const cols = Math.max(3, Math.floor(width * 2));
    for (let i = 0; i < cols; i += 1) {
      const x = -width / 2 + 0.3 + (i * (width - 0.6)) / (cols - 1);
      const z = (i % 2 === 0 ? -0.22 : 0.22) * depth;
      items.push({ x, z, color: colors[i % colors.length] });
    }
    return items;
  }, [width, depth, colors]);

  return (
    <group position={position}>
      {/* Raised wood border */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[width, 0.24, depth]} />
        <meshStandardMaterial color="#8B5E3C" roughness={0.85} />
      </mesh>
      {/* Soil & low greenery */}
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[width - 0.16, 0.08, depth - 0.16]} />
        <meshStandardMaterial color="#4D8F44" roughness={0.9} />
      </mesh>
      {blooms.map((b, idx) => (
        <mesh key={idx} position={[b.x, 0.36, b.z]}>
          <dodecahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color={b.color} roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function ParkBench({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[1.85, 0.09, 0.52]} />
        <meshStandardMaterial color="#B07A4B" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.78, -0.22]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.85, 0.42, 0.08]} />
        <meshStandardMaterial color="#B07A4B" roughness={0.78} />
      </mesh>
      {[-0.75, 0.75].map((lx, i) => (
        <mesh key={i} position={[lx, 0.22, 0]}>
          <boxGeometry args={[0.1, 0.44, 0.48]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
    </group>
  );
}

function PatioTableSet({
  position,
  umbrellaColor = '#F59E0B',
}: {
  position: [number, number, number];
  umbrellaColor?: string;
}) {
  return (
    <group position={position}>
      {/* Round patio table */}
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.78, 0.07, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.06, 0.14, 0.72, 10]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      {/* Sun umbrella */}
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1.75, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 2.38, 0]} castShadow>
        <coneGeometry args={[1.38, 0.42, 10]} />
        <meshStandardMaterial color={umbrellaColor} roughness={0.7} />
      </mesh>
      {/* Four outdoor café chairs */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, idx) => (
        <group
          key={idx}
          position={[Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05]}
          rotation={[0, a, 0]}
        >
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.42, 0.06, 0.4]} />
            <meshStandardMaterial color="#C89B6E" />
          </mesh>
          <mesh position={[0, 0.66, 0.18]}>
            <boxGeometry args={[0.4, 0.42, 0.06]} />
            <meshStandardMaterial color="#C89B6E" />
          </mesh>
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.42, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GardenBollardLight({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.84, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.18, 10]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={1.1} />
      </mesh>
    </group>
  );
}

/**
 * Landscaped Willow Garden & Outdoor Patio directly accessible from
 * East Corridor, Social Lounge, and Cafeteria glass doors.
 */
export function GardenArea() {
  const mats = getHqMaterials();

  return (
    <group>
      {/* Stone Walking Paths linking East & South Garden Doors */}
      {/* Main North-South garden promenade along East facade */}
      <mesh position={[25.4, 0.015, 2.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[3.2, 0.06, 33.0]} />
      </mesh>
      {/* Connectors directly to East Corridor, Social Lounge, and Cafeteria doors */}
      <mesh position={[23.2, 0.015, 0]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 3.2]} />
      </mesh>
      <mesh position={[23.2, 0.015, -8.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 2.8]} />
      </mesh>
      <mesh position={[23.2, 0.015, 8.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 3.2]} />
      </mesh>
      {/* South Cafeteria Outdoor Patio Deck */}
      <mesh position={[16.5, 0.018, 18.8]} material={mats.floors.terrace} receiveShadow>
        <boxGeometry args={[17.0, 0.07, 7.2]} />
      </mesh>

      {/* Cozy Wooden Garden Pergola & Lounge Gazebo (South-East corner) */}
      <group position={[29.2, 0, 18.8]}>
        <mesh position={[0, 0.05, 0]} material={mats.floors.terrace} receiveShadow>
          <boxGeometry args={[6.4, 0.1, 6.0]} />
        </mesh>
        {[
          [-2.9, 1.45, -2.7],
          [2.9, 1.45, -2.7],
          [-2.9, 1.45, 2.7],
          [2.9, 1.45, 2.7],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <boxGeometry args={[0.2, 2.9, 0.2]} />
            <meshStandardMaterial color="#7C5134" roughness={0.8} />
          </mesh>
        ))}
        {/* Pergola slatted wood canopy */}
        {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((pz, i) => (
          <mesh key={i} position={[0, 2.92, pz]} castShadow>
            <boxGeometry args={[6.5, 0.12, 0.18]} />
            <meshStandardMaterial color="#9A6842" roughness={0.78} />
          </mesh>
        ))}
        {/* Outdoor benches inside pergola */}
        <ParkBench position={[0, 0.1, -1.7]} rotationY={0} />
        <ParkBench position={[0, 0.1, 1.7]} rotationY={Math.PI} />
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.6, 0.08, 0.9]} />
          <meshStandardMaterial color="#B6895B" />
        </mesh>
      </group>

      {/* Outdoor Patio Dining Sets outside Cafeteria */}
      <PatioTableSet position={[11.6, 0.05, 19.2]} umbrellaColor="#F59E0B" />
      <PatioTableSet position={[17.2, 0.05, 19.2]} umbrellaColor="#14B8A6" />
      <PatioTableSet position={[21.8, 0.05, 19.2]} umbrellaColor="#EC4899" />

      {/* Park Benches along East Garden Promenade */}
      <ParkBench position={[27.8, 0, -4.5]} rotationY={-Math.PI / 2} />
      <ParkBench position={[27.8, 0, 4.5]} rotationY={-Math.PI / 2} />
      <ParkBench position={[27.8, 0, 12.0]} rotationY={-Math.PI / 2} />

      {/* Stylized Willow, Oak & Blossom Trees */}
      <GardenTree position={[31.4, 0, -12.0]} scale={1.2} variant="willow" />
      <GardenTree position={[31.8, 0, -2.0]} scale={1.05} variant="blossom" />
      <GardenTree position={[31.5, 0, 8.5]} scale={1.25} variant="willow" />
      <GardenTree position={[24.5, 0, -13.5]} scale={0.95} variant="oak" />
      <GardenTree position={[9.2, 0, 22.8]} scale={1.0} variant="blossom" />
      {/* Background framing trees around North & West exterior */}
      <GardenTree position={[-25.5, 0, -12.0]} scale={1.25} variant="oak" />
      <GardenTree position={[-26.0, 0, 4.0]} scale={1.15} variant="willow" />
      <GardenTree position={[-15.0, 0, -19.5]} scale={1.2} variant="oak" />
      <GardenTree position={[5.0, 0, -19.5]} scale={1.15} variant="willow" />
      <GardenTree position={[18.0, 0, -19.5]} scale={1.05} variant="blossom" />

      {/* Colorful Flower Beds & Bushes */}
      <FlowerBed position={[29.6, 0, -8.5]} width={3.4} depth={1.3} />
      <FlowerBed position={[29.6, 0, 0.5]} width={3.4} depth={1.3} />
      <FlowerBed position={[29.6, 0, 13.5]} width={3.0} depth={1.2} />
      <FlowerBed position={[-7.5, 0, 19.5]} width={4.2} depth={1.2} />
      <FlowerBed position={[4.8, 0, 19.5]} width={3.4} depth={1.2} />

      {/* Warm Decorative Garden Bollard Lights */}
      {[
        [27.2, 0, -10.0],
        [27.2, 0, -2.0],
        [27.2, 0, 6.5],
        [27.2, 0, 14.5],
        [14.5, 0, 22.4],
        [20.5, 0, 22.4],
        [-3.2, 0, 19.6],
        [3.2, 0, 19.6],
      ].map(([x, y, z], idx) => (
        <GardenBollardLight key={idx} position={[x, y, z]} />
      ))}
    </group>
  );
}
