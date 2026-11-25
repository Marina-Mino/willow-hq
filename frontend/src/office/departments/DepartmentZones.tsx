import { Html } from '@react-three/drei';

function PottedPlant({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 10]} />
        <meshStandardMaterial color="#D97706" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow>
        <dodecahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color="#4D9B45" roughness={0.85} />
      </mesh>
      <mesh position={[0.16, 0.82, 0.08]} castShadow>
        <dodecahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#65B857" roughness={0.85} />
      </mesh>
    </group>
  );
}

function ZoneLabel({
  position,
  title,
  subtitle,
  color,
}: {
  position: [number, number, number];
  title: string;
  subtitle?: string;
  color: string;
}) {
  return (
    <Html position={position} center distanceFactor={16}>
      <div className="pointer-events-none select-none rounded-lg border border-white/60 bg-white/85 px-2.5 py-1 text-center shadow-sm backdrop-blur-xs">
        <div className="flex items-center justify-center gap-1.5">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span className="text-[11px] font-semibold tracking-wide text-slate-800 uppercase">
            {title}
          </span>
        </div>
        {subtitle && (
          <div className="text-[10px] font-medium text-slate-500">{subtitle}</div>
        )}
      </div>
    </Html>
  );
}

/**
 * Visualizes all 7 initial office zones:
 * Management, Research, Development, Reception, Meeting Area, Content (expansion), Marketing (expansion).
 */
export function DepartmentZones() {
  return (
    <group>
      {/* Active department rugs under the 3 initial workstations */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.5, 0.032, -3.2]} receiveShadow>
        <planeGeometry args={[4.1, 3.6]} />
        <meshStandardMaterial color="#D1FAE5" roughness={0.95} />
      </mesh>
      <ZoneLabel position={[-5.5, 0.15, -5.3]} title="Management" color="#10B981" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, -3.2]} receiveShadow>
        <planeGeometry args={[4.1, 3.6]} />
        <meshStandardMaterial color="#DBEAFE" roughness={0.95} />
      </mesh>
      <ZoneLabel position={[0, 0.15, -5.3]} title="Research" color="#3B82F6" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.5, 0.032, -3.2]} receiveShadow>
        <planeGeometry args={[4.1, 3.6]} />
        <meshStandardMaterial color="#EDE9FE" roughness={0.95} />
      </mesh>
      <ZoneLabel position={[5.5, 0.15, -5.3]} title="Development" color="#8B5CF6" />

      {/* Reception area (front-left) */}
      <group position={[-6.0, 0, 4.4]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]} receiveShadow>
          <planeGeometry args={[3.8, 3.2]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.95} />
        </mesh>
        {/* Reception counter */}
        <mesh position={[0, 0.52, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 1.04, 0.65]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.06, -0.35]} castShadow>
          <boxGeometry args={[2.52, 0.08, 0.76]} />
          <meshStandardMaterial color="#B48358" roughness={0.7} />
        </mesh>
        {/* Welcome sign accent */}
        <mesh position={[0, 0.65, -0.01]}>
          <boxGeometry args={[1.1, 0.26, 0.04]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.5} />
        </mesh>
        <PottedPlant position={[-1.45, 0, -0.4]} scale={0.9} />
        <ZoneLabel position={[0, 1.45, -0.35]} title="Reception" color="#F59E0B" />
      </group>

      {/* Small Meeting Area (front-center/right) */}
      <group position={[2.2, 0, 3.9]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]} receiveShadow>
          <circleGeometry args={[2.35, 28]} />
          <meshStandardMaterial color="#CCFBF1" roughness={0.95} />
        </mesh>
        {/* Round wooden meeting table */}
        <mesh position={[0, 0.37, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 0.72, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.15, 1.15, 0.08, 20]} />
          <meshStandardMaterial color="#C89B6E" roughness={0.7} />
        </mesh>
        {/* Centerpiece mini plant */}
        <PottedPlant position={[0, 0.78, 0]} scale={0.38} />
        {/* Four cozy meeting chairs */}
        {[
          { pos: [0, 0, -1.55] as [number, number, number], rot: 0, color: '#38BDF8' },
          { pos: [0, 0, 1.55] as [number, number, number], rot: Math.PI, color: '#F59E0B' },
          { pos: [-1.55, 0, 0] as [number, number, number], rot: Math.PI / 2, color: '#EC4899' },
          { pos: [1.55, 0, 0] as [number, number, number], rot: -Math.PI / 2, color: '#10B981' },
        ].map((chair, idx) => (
          <group key={idx} position={chair.pos} rotation={[0, chair.rot, 0]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.42, 8]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            <mesh position={[0, 0.44, 0]} castShadow>
              <boxGeometry args={[0.48, 0.08, 0.46]} />
              <meshStandardMaterial color={chair.color} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.72, -0.2]} castShadow>
              <boxGeometry args={[0.46, 0.48, 0.07]} />
              <meshStandardMaterial color={chair.color} roughness={0.75} />
            </mesh>
          </group>
        ))}
        <ZoneLabel position={[0, 1.5, 0]} title="Meeting Area" color="#14B8A6" />
      </group>

      {/* Content Department — Reserved expansion zone (mid-left) */}
      <group position={[-6.0, 0, 0.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]} receiveShadow>
          <planeGeometry args={[3.4, 2.4]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.95} />
        </mesh>
        {/* Minimal ring-light tripod prop hinting at future media/clipping workflows */}
        <mesh position={[-1.1, 0.65, -0.6]} castShadow>
          <cylinderGeometry args={[0.03, 0.05, 1.3, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[-1.1, 1.45, -0.6]}>
          <torusGeometry args={[0.2, 0.035, 8, 18]} />
          <meshStandardMaterial
            color="#F472B6"
            emissive="#F472B6"
            emissiveIntensity={0.4}
          />
        </mesh>
        <ZoneLabel
          position={[0, 0.2, 0]}
          title="Content"
          subtitle="Expansion Zone"
          color="#EC4899"
        />
      </group>

      {/* Marketing Department — Reserved expansion zone (mid-right) */}
      <group position={[6.0, 0, 0.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]} receiveShadow>
          <planeGeometry args={[3.4, 2.4]} />
          <meshStandardMaterial color="#FFEDD5" roughness={0.95} />
        </mesh>
        {/* Compact whiteboard easel prop hinting at future real estate marketing */}
        <group position={[1.05, 0, -0.55]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.06, 1.1, 0.06]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh position={[0, 1.05, 0.04]} castShadow>
            <boxGeometry args={[0.92, 0.62, 0.05]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
          </mesh>
          <mesh position={[-0.18, 1.08, 0.075]}>
            <boxGeometry args={[0.3, 0.18, 0.01]} />
            <meshStandardMaterial color="#FB923C" />
          </mesh>
          <mesh position={[0.2, 1.02, 0.075]}>
            <boxGeometry args={[0.25, 0.25, 0.01]} />
            <meshStandardMaterial color="#38BDF8" />
          </mesh>
        </group>
        <ZoneLabel
          position={[0, 0.2, 0]}
          title="Marketing"
          subtitle="Expansion Zone"
          color="#F97316"
        />
      </group>

      {/* Decorative corner plants */}
      <PottedPlant position={[-8.2, 0, -6.1]} scale={1.1} />
      <PottedPlant position={[8.2, 0, -6.1]} scale={1.05} />
      <PottedPlant position={[8.1, 0, 5.9]} scale={0.95} />
    </group>
  );
}
