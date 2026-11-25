import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { getPolygonPropGeometries } from '../furniture/polygonPropBuilder';
import { TakeawayCoffeeCup } from '../furniture/PolygonProps';
import { getHqMaterials } from '../materials/hqMaterials';

/**
 * Crisp Flat-Shaded Synty POLYGON Outdoor Tree (Willow, Oak, or Blossom):
 * Replaces smooth balls with angular tapered trunks, multi-tiered polyhedral foliage,
 * and gentle Stage 5 sunset breeze sway!
 */
function GardenTree({
  position,
  scale = 1,
  variant = 'willow',
}: {
  position: [number, number, number];
  scale?: number;
  variant?: 'willow' | 'oak' | 'blossom';
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  const canopyRef = useRef<THREE.Group>(null);
  const drapesRef = useRef<THREE.Group>(null);
  const phase = position[0] * 0.37 + position[2] * 0.29;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (canopyRef.current) {
      canopyRef.current.rotation.z = Math.sin(t * 0.95 + phase) * 0.032 + Math.sin(t * 2.1 + phase * 1.4) * 0.008;
      canopyRef.current.rotation.x = Math.cos(t * 0.78 + phase * 0.8) * 0.024;
    }
    if (drapesRef.current) {
      drapesRef.current.rotation.z = Math.sin(t * 1.35 + phase + 0.6) * 0.048;
      drapesRef.current.rotation.x = Math.cos(t * 1.1 + phase) * 0.034;
    }
  });

  const leafMain =
    variant === 'blossom' ? '#E497B3' : variant === 'willow' ? '#58944C' : '#4E8644';
  const leafTop =
    variant === 'blossom' ? '#F3B8CE' : variant === 'willow' ? '#72B060' : '#6AA356';
  const leafDark =
    variant === 'blossom' ? '#CC7A9A' : variant === 'willow' ? '#467A3E' : '#3E7036';

  return (
    <group position={position} scale={scale}>
      {/* Faceted Tapered Angular Trunk + Side Limb */}
      <mesh geometry={geos.treeTrunk} castShadow receiveShadow>
        <meshStandardMaterial color="#6D4B33" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.28, 1.85, 0.14]} rotation={[0.25, 0, -0.58]} castShadow>
        <cylinderGeometry args={[0.07, 0.13, 0.95, 5]} />
        <meshStandardMaterial color="#6D4B33" roughness={0.9} flatShading />
      </mesh>

      {/* Multi-Tiered Crisp Faceted Foliage Clusters pivoting gently in the sunset breeze */}
      <group ref={canopyRef} position={[0, 2.35, 0]}>
        <mesh
          geometry={geos.foliageCrown}
          position={[0, 0.5, 0]}
          rotation={[0.2, 0.4, 0.1]}
          scale={[1.18, 0.96, 1.15]}
          castShadow
        >
          <meshStandardMaterial color={leafMain} roughness={0.85} flatShading />
        </mesh>
        <mesh
          geometry={geos.foliageCrown}
          position={[0.72, 1.0, 0.34]}
          rotation={[0.5, 1.1, 0.2]}
          scale={[0.8, 0.72, 0.78]}
          castShadow
        >
          <meshStandardMaterial color={leafTop} roughness={0.85} flatShading />
        </mesh>
        <mesh
          geometry={geos.foliageCrown}
          position={[-0.68, 0.8, -0.28]}
          rotation={[-0.3, 0.8, 0.4]}
          scale={[0.76, 0.68, 0.74]}
          castShadow
        >
          <meshStandardMaterial color={leafDark} roughness={0.85} flatShading />
        </mesh>
        <mesh
          geometry={geos.foliageCrown}
          position={[0.1, 1.43, -0.18]}
          rotation={[0.1, 2.1, -0.2]}
          scale={[0.64, 0.56, 0.62]}
          castShadow
        >
          <meshStandardMaterial color={leafTop} roughness={0.85} flatShading />
        </mesh>

        {/* Sculpted Faceted Draped Willow Boughs with extra gentle flutter */}
        {variant === 'willow' && (
          <group ref={drapesRef}>
            {[
              [-0.95, 0.55, 0.2],
              [-0.35, -0.88, -0.15],
              [0.42, 0.86, 0.12],
              [0.92, -0.48, -0.2],
            ].map(([fx, fz, tilt], i) => (
              <mesh
                key={i}
                geometry={geos.willowDrape}
                position={[fx, 0.1, fz]}
                rotation={[tilt, i * 1.4, 0]}
                castShadow
              >
                <meshStandardMaterial color="#67A658" roughness={0.85} flatShading />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

function GardenBoulder({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <mesh position={position} scale={[scale * 1.2, scale * 0.72, scale]} rotation={[0.3, 0.8, 0.2]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color="#8A8E94" roughness={0.88} flatShading />
    </mesh>
  );
}

function FlowerBed({
  position,
  width = 3.2,
  depth = 1.2,
  colors = ['#D97A96', '#DDA944', '#8B7EC4', '#D96B5E'],
}: {
  position: [number, number, number];
  width?: number;
  depth?: number;
  colors?: string[];
}) {
  const blooms = useMemo(() => {
    const items: Array<{ x: number; z: number; color: string }> = [];
    const cols = Math.max(4, Math.floor(width * 2.2));
    for (let i = 0; i < cols; i += 1) {
      const x = -width / 2 + 0.28 + (i * (width - 0.56)) / (cols - 1);
      const z = (i % 2 === 0 ? -0.24 : 0.24) * depth;
      items.push({ x, z, color: colors[i % colors.length] });
    }
    return items;
  }, [width, depth, colors]);

  return (
    <group position={position}>
      {/* Raised timber planter border */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.28, depth]} />
        <meshStandardMaterial color="#7C5336" roughness={0.84} flatShading />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <boxGeometry args={[width - 0.16, 0.08, depth - 0.16]} />
        <meshStandardMaterial color="#4D8043" roughness={0.92} flatShading />
      </mesh>
      {/* Faceted shrubs + blossoms */}
      {blooms.map((b, idx) => (
        <group key={idx} position={[b.x, 0.34, b.z]}>
          <mesh position={[0, -0.02, 0]}>
            <dodecahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color="#588C43" roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0.04, 0.12, 0.02]}>
            <dodecahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color={b.color} roughness={0.72} flatShading />
          </mesh>
        </group>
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
      {/* Slatted wood seat planks */}
      {[-0.14, 0.02, 0.18].map((sz, i) => (
        <mesh key={i} position={[0, 0.44, sz]} castShadow>
          <boxGeometry args={[1.88, 0.06, 0.13]} />
          <meshStandardMaterial color="#A87447" roughness={0.76} flatShading />
        </mesh>
      ))}
      {/* Slatted wood backrest */}
      {[0.68, 0.84].map((sy, i) => (
        <mesh key={i} position={[0, sy, -0.22 - i * 0.03]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[1.88, 0.12, 0.06]} />
          <meshStandardMaterial color="#A87447" roughness={0.76} flatShading />
        </mesh>
      ))}
      {[-0.76, 0.76].map((lx, i) => (
        <group key={i} position={[lx, 0, 0]}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.09, 0.44, 0.48]} />
            <meshStandardMaterial color="#2C333E" flatShading />
          </mesh>
          <mesh position={[0, 0.64, -0.22]} rotation={[-0.18, 0, 0]}>
            <boxGeometry args={[0.07, 0.48, 0.07]} />
            <meshStandardMaterial color="#2C333E" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PatioTableSet({
  position,
  umbrellaColor = '#C88A3B',
}: {
  position: [number, number, number];
  umbrellaColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.8, 0.78, 0.07, 10]} />
        <meshStandardMaterial color="#EFECE6" roughness={0.58} flatShading />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.055, 0.16, 0.72, 6]} />
        <meshStandardMaterial color="#374151" flatShading />
      </mesh>
      <TakeawayCoffeeCup position={[0.32, 0.775, 0.16]} cupColor="#B84A39" scale={0.9} />
      <TakeawayCoffeeCup position={[-0.28, 0.775, -0.18]} cupColor="#3A6B6E" scale={0.9} />
      {/* Octagonal faceted sun umbrella */}
      <mesh position={[0, 1.56, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 1.78, 6]} />
        <meshStandardMaterial color="#2D3440" flatShading />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <coneGeometry args={[1.42, 0.44, 8]} />
        <meshStandardMaterial color={umbrellaColor} roughness={0.72} flatShading />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, idx) => (
        <group
          key={idx}
          position={[Math.sin(a) * 1.06, 0, Math.cos(a) * 1.06]}
          rotation={[0, a, 0]}
        >
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.42, 0.06, 0.4]} />
            <meshStandardMaterial color="#B08156" flatShading />
          </mesh>
          <mesh position={[0, 0.68, 0.18]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.4, 0.42, 0.055]} />
            <meshStandardMaterial color="#B08156" flatShading />
          </mesh>
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.42, 6]} />
            <meshStandardMaterial color="#2D3440" flatShading />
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
        <cylinderGeometry args={[0.07, 0.09, 0.84, 6]} />
        <meshStandardMaterial color="#2D3440" flatShading />
      </mesh>
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.18, 6]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={1.1} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Upgraded Synty POLYGON Landscaped Willow Garden & Outdoor Patio:
 * Faceted Willow, Oak & Blossom trees, stone walkways, boulders, slatted wood pergola,
 * patio cafe umbrellas, flower beds, and warm garden bollards.
 */
export const GardenArea = memo(function GardenArea() {
  const mats = getHqMaterials();

  return (
    <group>
      {/* Stone Walking Paths linking East & South Garden Doors */}
      <mesh position={[25.4, 0.015, 2.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[3.2, 0.06, 33.0]} />
      </mesh>
      <mesh position={[23.2, 0.015, 0]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 3.2]} />
      </mesh>
      <mesh position={[23.2, 0.015, -8.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 2.8]} />
      </mesh>
      <mesh position={[23.2, 0.015, 8.5]} material={mats.floors.stone} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 3.2]} />
      </mesh>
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
            <meshStandardMaterial color="#6D4830" roughness={0.8} flatShading />
          </mesh>
        ))}
        {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((pz, i) => (
          <mesh key={i} position={[0, 2.92, pz]} castShadow>
            <boxGeometry args={[6.5, 0.12, 0.18]} />
            <meshStandardMaterial color="#8E603E" roughness={0.78} flatShading />
          </mesh>
        ))}
        <ParkBench position={[0, 0.1, -1.7]} rotationY={0} />
        <ParkBench position={[0, 0.1, 1.7]} rotationY={Math.PI} />
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.6, 0.08, 0.9]} />
          <meshStandardMaterial color="#A87A51" flatShading />
        </mesh>
      </group>

      {/* Outdoor Patio Dining Sets outside Cafeteria */}
      <PatioTableSet position={[11.6, 0.05, 19.2]} umbrellaColor="#C88A3B" />
      <PatioTableSet position={[17.2, 0.05, 19.2]} umbrellaColor="#3A6B6E" />
      <PatioTableSet position={[21.8, 0.05, 19.2]} umbrellaColor="#B85D4E" />

      {/* Slatted Park Benches along East Garden Promenade */}
      <ParkBench position={[27.8, 0, -4.5]} rotationY={-Math.PI / 2} />
      <ParkBench position={[27.8, 0, 4.5]} rotationY={-Math.PI / 2} />
      <ParkBench position={[27.8, 0, 12.0]} rotationY={-Math.PI / 2} />

      {/* Faceted Synty Willow, Oak & Blossom Trees */}
      <GardenTree position={[31.4, 0, -12.0]} scale={1.2} variant="willow" />
      <GardenTree position={[31.8, 0, -2.0]} scale={1.08} variant="blossom" />
      <GardenTree position={[31.5, 0, 8.5]} scale={1.25} variant="willow" />
      <GardenTree position={[24.5, 0, -13.5]} scale={0.95} variant="oak" />
      <GardenTree position={[9.2, 0, 22.8]} scale={1.02} variant="blossom" />
      <GardenTree position={[-25.5, 0, -12.0]} scale={1.25} variant="oak" />
      <GardenTree position={[-26.0, 0, 4.0]} scale={1.15} variant="willow" />
      <GardenTree position={[-15.0, 0, -19.5]} scale={1.2} variant="oak" />
      <GardenTree position={[5.0, 0, -19.5]} scale={1.15} variant="willow" />
      <GardenTree position={[18.0, 0, -19.5]} scale={1.05} variant="blossom" />

      {/* Faceted Landscaped Garden Boulders */}
      <GardenBoulder position={[28.4, 0.12, -11.4]} scale={1.1} />
      <GardenBoulder position={[29.2, 0.08, -10.8]} scale={0.68} />
      <GardenBoulder position={[28.8, 0.12, 7.6]} scale={0.95} />
      <GardenBoulder position={[-10.4, 0.1, 19.6]} scale={0.85} />

      {/* Raised Timber Flower Beds */}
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
});
