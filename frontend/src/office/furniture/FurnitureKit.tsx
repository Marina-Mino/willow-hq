import { useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { Workstation } from '../../agents/types';
import { getScreenTexture, type ScreenTheme } from '../materials/screenTextures';

/**
 * Reusable stylized low-poly furniture kit for Willow Headquarters.
 * Every piece sits flush at local Y = 0 and shares cohesive warm wood,
 * neutral surfaces, dark charcoal frames, and cheerful indie-game accent colors.
 */

export function PottedPlant({
  position,
  scale = 1,
  potColor = '#C27849',
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.56, 10]} />
        <meshStandardMaterial color={potColor} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.05, 10]} />
        <meshStandardMaterial color="#5C4033" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <dodecahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#4D9B45" roughness={0.82} />
      </mesh>
      <mesh position={[0.2, 1.14, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.26, 1]} />
        <meshStandardMaterial color="#65B857" roughness={0.82} />
      </mesh>
      <mesh position={[-0.18, 1.05, -0.1]} castShadow>
        <dodecahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#3F883B" roughness={0.82} />
      </mesh>
    </group>
  );
}

export function DisplayBoard({
  position,
  rotationY = 0,
  width = 2.8,
  height = 1.65,
  theme,
  frameColor = '#2F3640',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  theme: ScreenTheme;
  frameColor?: string;
}) {
  const texture = useMemo(() => getScreenTexture(theme), [theme]);
  const isGlowing =
    theme === 'ops-dashboard' ||
    theme === 'ceo-dashboard' ||
    theme === 'directory' ||
    theme === 'video-edit' ||
    theme === 'code';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.14, height + 0.14, 0.08]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={isGlowing ? texture : undefined}
          emissive={isGlowing ? '#FFFFFF' : '#000000'}
          emissiveIntensity={isGlowing ? 0.32 : 0}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

export function OfficeChair({
  position,
  rotationY = 0,
  color = '#F97316',
  executive = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  executive?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.28, 0.32, 0.06, 10]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.36, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[executive ? 0.64 : 0.54, 0.1, executive ? 0.58 : 0.52]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, executive ? 0.92 : 0.8, 0.24]} castShadow>
        <boxGeometry args={[executive ? 0.6 : 0.5, executive ? 0.88 : 0.64, 0.09]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* Armrests */}
      <mesh position={[-0.3, 0.64, 0.02]}>
        <boxGeometry args={[0.06, 0.05, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0.3, 0.64, 0.02]}>
        <boxGeometry args={[0.06, 0.05, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  );
}

export function Sofa({
  position,
  rotationY = 0,
  width = 2.4,
  color = '#475569',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wooden legs */}
      {[
        [-width / 2 + 0.16, 0.08, -0.34],
        [width / 2 - 0.16, 0.08, -0.34],
        [-width / 2 + 0.16, 0.08, 0.34],
        [width / 2 - 0.16, 0.08, 0.34],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.04, 0.035, 0.16, 8]} />
          <meshStandardMaterial color="#7C5638" />
        </mesh>
      ))}
      {/* Base & seat cushion */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.32, 0.88]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.68, -0.34]} castShadow>
        <boxGeometry args={[width, 0.48, 0.2]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {/* Side arms */}
      <mesh position={[-width / 2 + 0.1, 0.54, 0]} castShadow>
        <boxGeometry args={[0.2, 0.36, 0.88]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      <mesh position={[width / 2 - 0.1, 0.54, 0]} castShadow>
        <boxGeometry args={[0.2, 0.36, 0.88]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
    </group>
  );
}

export function Armchair({
  position,
  rotationY = 0,
  color = '#D97706',
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}) {
  return <Sofa position={position} rotationY={rotationY} width={1.05} color={color} />;
}

export function CoffeeTable({
  position,
  rotationY = 0,
  width = 1.4,
  depth = 0.78,
  woodColor = '#B6895B',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  woodColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.07, depth]} />
        <meshStandardMaterial color={woodColor} roughness={0.68} />
      </mesh>
      {[
        [-width / 2 + 0.12, 0.2, -depth / 2 + 0.1],
        [width / 2 - 0.12, 0.2, -depth / 2 + 0.1],
        [-width / 2 + 0.12, 0.2, depth / 2 - 0.1],
        [width / 2 - 0.12, 0.2, depth / 2 - 0.1],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.035, 0.03, 0.4, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
    </group>
  );
}

export function Bookshelf({
  position,
  rotationY = 0,
  width = 2.0,
  height = 2.1,
  woodColor = '#A87A51',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  woodColor?: string;
}) {
  const binderColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Carcass */}
      <mesh position={[0, height / 2, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.06]} />
        <meshStandardMaterial color={woodColor} roughness={0.75} />
      </mesh>
      <mesh position={[-width / 2 + 0.04, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.42]} />
        <meshStandardMaterial color={woodColor} roughness={0.75} />
      </mesh>
      <mesh position={[width / 2 - 0.04, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.42]} />
        <meshStandardMaterial color={woodColor} roughness={0.75} />
      </mesh>
      {[0.08, 0.56, 1.06, 1.56, height - 0.04].map((sy, idx) => (
        <group key={idx}>
          <mesh position={[0, sy, 0]}>
            <boxGeometry args={[width - 0.08, 0.06, 0.42]} />
            <meshStandardMaterial color={woodColor} roughness={0.75} />
          </mesh>
          {/* Colorful binders & books inspired by Reference Image 1 */}
          {idx < 4 &&
            Array.from({ length: 5 }).map((_, b) => (
              <mesh
                key={b}
                position={[-width / 2 + 0.28 + b * ((width - 0.56) / 4.2), sy + 0.19, 0.02]}
              >
                <boxGeometry args={[0.16, 0.3, 0.26]} />
                <meshStandardMaterial color={binderColors[(idx * 3 + b) % binderColors.length]} roughness={0.7} />
              </mesh>
            ))}
        </group>
      ))}
    </group>
  );
}

export function StorageCabinet({
  position,
  rotationY = 0,
  width = 1.6,
  color = '#CBD5E1',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 1.0, 0.52]} />
        <meshStandardMaterial color={color} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <boxGeometry args={[width + 0.04, 0.05, 0.56]} />
        <meshStandardMaterial color="#B08458" roughness={0.7} />
      </mesh>
      {/* Drawer pulls */}
      {[-width * 0.25, width * 0.25].map((x, idx) => (
        <mesh key={idx} position={[x, 0.66, 0.27]}>
          <boxGeometry args={[0.18, 0.03, 0.03]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      ))}
    </group>
  );
}

export function ConferenceTable({
  position,
  rotationY = 0,
  length = 5.4,
  width = 1.8,
  seatsPerSide = 4,
  woodColor = '#B6895B',
  chairColor = '#38BDF8',
}: {
  position: [number, number, number];
  rotationY?: number;
  length?: number;
  width?: number;
  seatsPerSide?: number;
  woodColor?: string;
  chairColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Tabletop */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.09, width]} />
        <meshStandardMaterial color={woodColor} roughness={0.62} />
      </mesh>
      {/* Center cable tray inlay */}
      <mesh position={[0, 0.81, 0]}>
        <boxGeometry args={[length * 0.6, 0.015, 0.24]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Pedestal legs */}
      {[-length * 0.34, length * 0.34].map((x, idx) => (
        <mesh key={idx} position={[x, 0.37, 0]} castShadow>
          <boxGeometry args={[0.26, 0.72, width * 0.65]} />
          <meshStandardMaterial color="#334155" roughness={0.55} />
        </mesh>
      ))}
      {/* Chairs along both sides */}
      {Array.from({ length: seatsPerSide }).map((_, idx) => {
        const cx =
          seatsPerSide === 1
            ? 0
            : -length * 0.38 + (idx * (length * 0.76)) / (seatsPerSide - 1);
        return (
          <group key={idx}>
            <OfficeChair
              position={[cx, 0, -width / 2 - 0.52]}
              rotationY={Math.PI}
              color={chairColor}
            />
            <OfficeChair
              position={[cx, 0, width / 2 + 0.52]}
              rotationY={0}
              color={chairColor}
            />
          </group>
        );
      })}
      {/* Head chairs */}
      <OfficeChair position={[-length / 2 - 0.55, 0, 0]} rotationY={-Math.PI / 2} color={chairColor} />
      <OfficeChair position={[length / 2 + 0.55, 0, 0]} rotationY={Math.PI / 2} color={chairColor} />
    </group>
  );
}

export function RoundMeetingTable({
  position,
  radius = 1.05,
  woodColor = '#C49A6C',
  chairColor = '#14B8A6',
}: {
  position: [number, number, number];
  radius?: number;
  woodColor?: string;
  chairColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.37, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.28, 0.72, 12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 0.08, 22]} />
        <meshStandardMaterial color={woodColor} roughness={0.66} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle, i) => (
        <OfficeChair
          key={i}
          position={[Math.sin(angle) * (radius + 0.48), 0, Math.cos(angle) * (radius + 0.48)]}
          rotationY={angle}
          color={chairColor}
        />
      ))}
    </group>
  );
}

export function DiningTableSet({
  position,
  chairColors = ['#F97316', '#84CC16', '#38BDF8', '#F59E0B'],
}: {
  position: [number, number, number];
  chairColors?: [string, string, string, string];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.07, 1.05]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
      </mesh>
      {[
        [-0.65, 0.36, -0.4],
        [0.65, 0.36, -0.4],
        [-0.65, 0.36, 0.4],
        [0.65, 0.36, 0.4],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.04, 0.04, 0.72, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      ))}
      {[
        { p: [-0.42, 0, -0.78] as [number, number, number], r: Math.PI },
        { p: [0.42, 0, -0.78] as [number, number, number], r: Math.PI },
        { p: [-0.42, 0, 0.78] as [number, number, number], r: 0 },
        { p: [0.42, 0, 0.78] as [number, number, number], r: 0 },
      ].map((c, idx) => (
        <group key={idx} position={c.p} rotation={[0, c.r, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.44, 0.07, 0.42]} />
            <meshStandardMaterial color={chairColors[idx]} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.7, 0.19]} castShadow>
            <boxGeometry args={[0.42, 0.48, 0.06]} />
            <meshStandardMaterial color={chairColors[idx]} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.42, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function DiningBooth({
  position,
  rotationY = 0,
  seatColor = '#EA580C',
}: {
  position: [number, number, number];
  rotationY?: number;
  seatColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Center booth table */}
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.07, 0.88]} />
        <meshStandardMaterial color="#C89B6E" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.16, 0.72, 0.5]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Facing cushioned benches */}
      {[-0.86, 0.86].map((z, idx) => (
        <group key={idx} position={[0, 0, z]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[1.45, 0.44, 0.52]} />
            <meshStandardMaterial color={seatColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.68, idx === 0 ? -0.2 : 0.2]} castShadow>
            <boxGeometry args={[1.45, 0.56, 0.14]} />
            <meshStandardMaterial color={seatColor} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function WaterCooler({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[0.42, 0.96, 0.42]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.44, 12]} />
        <meshStandardMaterial color="#7DD3FC" transparent opacity={0.75} roughness={0.15} />
      </mesh>
    </group>
  );
}

export function RestroomInterior({ centerX }: { centerX: number }) {
  return (
    <group position={[centerX, 0, -12.0]}>
      {/* Two privacy toilet stalls along North wall (Z: -15..-13) */}
      {[-0.7, 0.7].map((sx, idx) => (
        <group key={idx} position={[sx, 0, -1.7]}>
          {/* Divider walls */}
          <mesh position={[0, 1.05, 0.95]}>
            <boxGeometry args={[1.25, 2.0, 0.06]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.65} />
          </mesh>
          <mesh position={[-0.65, 1.05, 0]}>
            <boxGeometry args={[0.06, 2.0, 1.9]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.65} />
          </mesh>
          {/* Toilet fixture */}
          <mesh position={[0, 0.22, -0.55]}>
            <cylinderGeometry args={[0.2, 0.16, 0.42, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.56, -0.78]}>
            <boxGeometry args={[0.38, 0.44, 0.18]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Double sink vanity counter along East wall */}
      <group position={[1.05, 0, 1.1]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.62, 0.84, 2.1]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
        </mesh>
        {[-0.5, 0.5].map((sz, i) => (
          <mesh key={i} position={[-0.02, 0.85, sz]}>
            <cylinderGeometry args={[0.2, 0.18, 0.05, 12]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
          </mesh>
        ))}
        {/* Illuminated vanity mirror */}
        <mesh position={[0.28, 1.55, 0]}>
          <boxGeometry args={[0.05, 0.95, 1.9]} />
          <meshStandardMaterial
            color="#DBEAFE"
            emissive="#BAE6FD"
            emissiveIntensity={0.25}
            roughness={0.1}
            metalness={0.55}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Detailed interactive workstation component supporting all Willow HQ desk types:
 * standard, dev (PC tower + dual screens), editing (studio speakers + timeline),
 * operations (wide telemetry console), assistant, executive (grand walnut L-desk + laptop),
 * and reception (curved wood-and-white counter).
 */
export function DetailedWorkstation({
  workstation,
  isSelected,
  onSelect,
}: {
  workstation: Workstation;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const screenTheme: ScreenTheme =
    workstation.kind === 'dev'
      ? 'code'
      : workstation.kind === 'editing'
        ? 'video-edit'
        : workstation.kind === 'operations'
          ? 'ops-dashboard'
          : workstation.kind === 'executive'
            ? 'ceo-dashboard'
            : workstation.kind === 'assistant'
              ? 'calendar'
              : workstation.departmentId === 'marketing'
                ? 'real-estate'
                : 'presentation';

  const screenTex = useMemo(() => getScreenTexture(screenTheme), [screenTheme]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(workstation.id);
  };

  const chairColors: Record<Workstation['kind'], string> = {
    standard: '#F97316',
    dev: '#6366F1',
    editing: '#EC4899',
    operations: '#06B6D4',
    assistant: '#10B981',
    executive: '#4A3222',
    reception: '#D97706',
  };

  // Curved Willow HQ Reception Desk
  if (workstation.kind === 'reception') {
    return (
      <group
        position={[workstation.position[0], 0, workstation.position[2]]}
        rotation={[0, workstation.rotationY, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {(hovered || isSelected) && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[2.15, 2.35, 32]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.5} />
          </mesh>
        )}
        {/* Main reception counter */}
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.12, 0.92]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.14, -0.14]} castShadow>
          <boxGeometry args={[3.9, 0.09, 0.58]} />
          <meshStandardMaterial color="#B6895B" roughness={0.65} />
        </mesh>
        {/* Warm gold accent strip facing entrance */}
        <mesh position={[0, 0.64, -0.48]}>
          <boxGeometry args={[2.2, 0.24, 0.05]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.45} />
        </mesh>
        {/* Inner desk & dual monitor */}
        <mesh position={[0, 0.78, 0.35]} receiveShadow>
          <boxGeometry args={[3.4, 0.07, 0.65]} />
          <meshStandardMaterial color="#D9B994" roughness={0.65} />
        </mesh>
        <mesh position={[-0.45, 1.1, 0.14]} castShadow>
          <boxGeometry args={[0.78, 0.45, 0.05]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        <mesh position={[-0.45, 1.1, 0.17]}>
          <planeGeometry args={[0.72, 0.39]} />
          <meshStandardMaterial map={screenTex} />
        </mesh>
        <OfficeChair position={[0, 0, 1.0]} rotationY={0} color={chairColors.reception} />
      </group>
    );
  }

  // Grand Walnut L-Shaped CEO Executive Desk
  if (workstation.kind === 'executive') {
    return (
      <group
        position={[workstation.position[0], 0, workstation.position[2]]}
        rotation={[0, workstation.rotationY, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {(hovered || isSelected) && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[2.2, 2.4, 32]} />
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.5} />
          </mesh>
        )}
        {/* Primary Walnut Desktop */}
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.1, 1.35]} />
          <meshStandardMaterial color="#6D4830" roughness={0.52} />
        </mesh>
        {/* Return wing (L-shape) */}
        <mesh position={[1.25, 0.78, 1.1]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.1, 1.45]} />
          <meshStandardMaterial color="#6D4830" roughness={0.52} />
        </mesh>
        {/* Walnut pedestal cabinets */}
        <mesh position={[-1.3, 0.37, 0]} castShadow>
          <boxGeometry args={[0.52, 0.74, 1.2]} />
          <meshStandardMaterial color="#583924" roughness={0.62} />
        </mesh>
        <mesh position={[1.25, 0.37, 1.35]} castShadow>
          <boxGeometry args={[0.68, 0.74, 0.82]} />
          <meshStandardMaterial color="#583924" roughness={0.62} />
        </mesh>
        {/* Modesty front panel */}
        <mesh position={[0, 0.42, -0.58]}>
          <boxGeometry args={[2.5, 0.64, 0.08]} />
          <meshStandardMaterial color="#4A2F1D" roughness={0.65} />
        </mesh>
        {/* Triple Executive Monitors */}
        {[-0.86, 0, 0.86].map((mx, i) => (
          <group
            key={i}
            position={[mx, 0.83, -0.26 + Math.abs(mx) * 0.12]}
            rotation={[0, i === 0 ? 0.25 : i === 2 ? -0.25 : 0, 0]}
          >
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.06, 0.34, 0.06]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[0, 0.44, 0.02]} castShadow>
              <boxGeometry args={[0.84, 0.48, 0.05]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[0, 0.44, 0.05]}>
              <planeGeometry args={[0.78, 0.42]} />
              <meshStandardMaterial
                map={screenTex}
                emissiveMap={screenTex}
                emissive="#FFFFFF"
                emissiveIntensity={0.35}
              />
            </mesh>
          </group>
        ))}
        {/* Sleek Open Executive Laptop on L-wing */}
        <group position={[1.22, 0.84, 0.92]} rotation={[0, -0.8, 0]}>
          <mesh>
            <boxGeometry args={[0.42, 0.02, 0.3]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.14, -0.14]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.42, 0.28, 0.02]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
        {/* Executive Leather Chair */}
        <OfficeChair position={[0, 0, 1.05]} rotationY={0} color={chairColors.executive} executive />
      </group>
    );
  }

  // Modular Department Workstation (standard, dev, editing, operations, assistant)
  const deskWidth = workstation.kind === 'operations' ? 2.8 : 2.35;
  const desktopColor =
    workstation.kind === 'operations'
      ? '#334155'
      : workstation.kind === 'assistant'
        ? '#E7D5BC'
        : '#D8B48A';

  return (
    <group
      position={[workstation.position[0], 0, workstation.position[2]]}
      rotation={[0, workstation.rotationY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {(hovered || isSelected) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0.15]}>
          <ringGeometry args={[1.45, 1.62, 28]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.45} />
        </mesh>
      )}

      {/* Desktop */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[deskWidth, 0.08, 1.12]} />
        <meshStandardMaterial color={desktopColor} roughness={0.62} />
      </mesh>
      {/* Legs + side drawer */}
      <mesh position={[-deskWidth / 2 + 0.14, 0.36, -0.42]}>
        <cylinderGeometry args={[0.045, 0.045, 0.72, 8]} />
        <meshStandardMaterial color="#2D3138" />
      </mesh>
      <mesh position={[-deskWidth / 2 + 0.14, 0.36, 0.42]}>
        <cylinderGeometry args={[0.045, 0.045, 0.72, 8]} />
        <meshStandardMaterial color="#2D3138" />
      </mesh>
      <mesh position={[deskWidth / 2 - 0.28, 0.36, 0]} castShadow>
        <boxGeometry args={[0.48, 0.7, 0.92]} />
        <meshStandardMaterial color="#475569" roughness={0.65} />
      </mesh>

      {/* Dual Monitors */}
      {[-0.42, 0.42].map((mx, i) => (
        <group
          key={i}
          position={[mx, 0.8, -0.24]}
          rotation={[0, i === 0 ? 0.14 : -0.14, 0]}
        >
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.06, 0.28, 0.05]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 0.4, 0.02]} castShadow>
            <boxGeometry args={[0.78, 0.45, 0.05]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0, 0.4, 0.05]}>
            <planeGeometry args={[0.72, 0.39]} />
            <meshStandardMaterial
              map={screenTex}
              emissiveMap={screenTex}
              emissive="#FFFFFF"
              emissiveIntensity={0.28}
            />
          </mesh>
        </group>
      ))}

      {/* PC Tower for Dev & Editing stations (inspired by Reference Image 2!) */}
      {(workstation.kind === 'dev' || workstation.kind === 'editing') && (
        <group position={[-deskWidth / 2 + 0.24, 1.03, -0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.46, 0.46]} />
            <meshStandardMaterial color="#27272A" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.04, 0.235]}>
            <planeGeometry args={[0.14, 0.32]} />
            <meshStandardMaterial
              color={workstation.kind === 'dev' ? '#F59E0B' : '#EC4899'}
              emissive={workstation.kind === 'dev' ? '#F59E0B' : '#EC4899'}
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      )}

      {/* Keyboard, desk mat & mug */}
      <mesh position={[0, 0.805, 0.22]}>
        <boxGeometry args={[0.88, 0.01, 0.34]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      <mesh position={[-0.08, 0.82, 0.22]}>
        <boxGeometry args={[0.42, 0.022, 0.15]} />
        <meshStandardMaterial color="#E2E8F0" />
      </mesh>
      <mesh position={[0.78, 0.85, 0.24]}>
        <cylinderGeometry args={[0.045, 0.04, 0.1, 8]} />
        <meshStandardMaterial color="#F59E0B" />
      </mesh>

      {/* Ergonomic Swivel Chair */}
      <OfficeChair position={[0, 0, 0.84]} rotationY={0} color={chairColors[workstation.kind]} />
    </group>
  );
}
