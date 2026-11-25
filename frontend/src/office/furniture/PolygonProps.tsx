import { useMemo } from 'react';
import * as THREE from 'three';
import { getScreenTexture } from '../materials/screenTextures';
import { getPolygonPropGeometries } from './polygonPropBuilder';

/**
 * Rich, lived-in Synty POLYGON Office Pack storytelling props & interactive room centerpieces.
 * Every prop uses flat-shaded faceted geometry so the entire building matches the character art style.
 */

export function TakeawayCoffeeCup({
  position,
  cupColor = '#B84A39',
  scale = 1,
}: {
  position: [number, number, number];
  cupColor?: string;
  scale?: number;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  return (
    <group position={position} scale={scale}>
      <mesh geometry={geos.coffeeCup} castShadow>
        <meshStandardMaterial color={cupColor} roughness={0.62} flatShading />
      </mesh>
      {/* Cardboard heat sleeve */}
      <mesh position={[0, 0.068, 0]}>
        <cylinderGeometry args={[0.044, 0.04, 0.045, 7]} />
        <meshStandardMaterial color="#D6B58E" roughness={0.85} flatShading />
      </mesh>
      <mesh geometry={geos.coffeeLid} position={[0, 0.124, 0]}>
        <meshStandardMaterial color="#F8FAFC" roughness={0.45} flatShading />
      </mesh>
    </group>
  );
}

export function PenCup({
  position,
  cupColor = '#E2E8F0',
}: {
  position: [number, number, number];
  cupColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.055, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.04, 0.11, 7]} />
        <meshStandardMaterial color={cupColor} roughness={0.55} flatShading />
      </mesh>
      {[
        { pos: [-0.015, 0.125, 0.01] as [number, number, number], rot: [0.16, 0, 0.22] as [number, number, number], col: '#E11D48' },
        { pos: [0.016, 0.13, -0.008] as [number, number, number], rot: [-0.14, 0, -0.2] as [number, number, number], col: '#0284C7' },
        { pos: [0.0, 0.135, 0.014] as [number, number, number], rot: [0.2, 0.1, -0.05] as [number, number, number], col: '#D97706' },
        { pos: [-0.01, 0.122, -0.015] as [number, number, number], rot: [-0.18, 0, 0.12] as [number, number, number], col: '#16A34A' },
      ].map((p, idx) => (
        <mesh key={idx} position={p.pos} rotation={p.rot}>
          <cylinderGeometry args={[0.006, 0.006, 0.11, 5]} />
          <meshStandardMaterial color={p.col} roughness={0.6} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function ArticulatedDeskLamp({
  position,
  rotationY = 0,
  color = '#2B323D',
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.1, 0.03, 7]} />
        <meshStandardMaterial color={color} roughness={0.45} flatShading />
      </mesh>
      <mesh position={[0, 0.15, -0.03]} rotation={[-0.25, 0, 0]} castShadow>
        <boxGeometry args={[0.022, 0.28, 0.022]} />
        <meshStandardMaterial color={color} roughness={0.45} flatShading />
      </mesh>
      <mesh position={[0, 0.31, 0.04]} rotation={[0.55, 0, 0]} castShadow>
        <boxGeometry args={[0.02, 0.24, 0.02]} />
        <meshStandardMaterial color={color} roughness={0.45} flatShading />
      </mesh>
      {/* Lamp shade + warm bulb */}
      <mesh position={[0, 0.35, 0.15]} rotation={[0.48, 0, 0]} castShadow>
        <coneGeometry args={[0.085, 0.12, 7]} />
        <meshStandardMaterial color={color} roughness={0.42} flatShading />
      </mesh>
      <mesh position={[0, 0.31, 0.17]}>
        <dodecahedronGeometry args={[0.036, 0]} />
        <meshStandardMaterial
          color="#FEF3C7"
          emissive="#FDE68A"
          emissiveIntensity={1.1}
          flatShading
        />
      </mesh>
    </group>
  );
}

/**
 * Curated lived-in desk storytelling clutter (like Screenshot_11!) so workstations feel used and alive.
 */
export function DeskClutterSet({
  y = 0.8,
  variant = 0,
}: {
  y?: number;
  variant?: number;
}) {
  const cupColors = ['#B84A39', '#2F6B6F', '#C78538', '#4F5D75'];
  return (
    <group position={[0, y, 0]}>
      {/* Articulated lamp on left edge */}
      <ArticulatedDeskLamp
        position={[-0.92, 0, -0.22]}
        rotationY={0.55}
        color={variant % 2 === 0 ? '#2D3440' : '#4A5568'}
      />
      {/* Coffee takeaway cup */}
      <TakeawayCoffeeCup
        position={[0.84, 0, 0.18]}
        cupColor={cupColors[variant % cupColors.length]}
      />
      {/* Pen mug */}
      <PenCup position={[0.92, 0, -0.18]} />
      {/* Angled Manila folder & papers */}
      <group position={[-0.78, 0.008, 0.24]} rotation={[0, 0.24, 0]}>
        <mesh>
          <boxGeometry args={[0.26, 0.014, 0.34]} />
          <meshStandardMaterial color="#D6B585" roughness={0.82} flatShading />
        </mesh>
        <mesh position={[0.015, 0.012, -0.01]} rotation={[0, -0.12, 0]}>
          <boxGeometry args={[0.22, 0.006, 0.29]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.8} flatShading />
        </mesh>
        {/* Bright sticky note */}
        <mesh position={[-0.06, 0.017, 0.06]} rotation={[0, 0.18, 0]}>
          <boxGeometry args={[0.075, 0.004, 0.075]} />
          <meshStandardMaterial color={variant % 2 === 0 ? '#FDE047' : '#7DD3FC'} flatShading />
        </mesh>
      </group>
      {/* Smartphone resting near keyboard */}
      <mesh position={[0.5, 0.007, 0.26]} rotation={[0, -0.25, 0]}>
        <boxGeometry args={[0.075, 0.012, 0.14]} />
        <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.4} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Faceted RGB AI Compute / Gaming PC Tower (directly inspired by Screenshot_11!).
 */
export function RgbPcTower({
  position,
  glowColor = '#F59E0B',
}: {
  position: [number, number, number];
  glowColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.27, 0]} castShadow>
        <boxGeometry args={[0.24, 0.54, 0.48]} />
        <meshStandardMaterial color="#232830" roughness={0.45} metalness={0.3} flatShading />
      </mesh>
      {/* Subtle dark glass side panel */}
      <mesh position={[0.124, 0.28, 0]}>
        <boxGeometry args={[0.01, 0.42, 0.38]} />
        <meshStandardMaterial color="#0F172A" roughness={0.18} metalness={0.5} />
      </mesh>
      {/* Glowing RGB front intake chevrons */}
      {[0.14, 0.26, 0.38].map((gy, idx) => (
        <mesh key={idx} position={[0, gy, 0.244]}>
          <boxGeometry args={[0.15, 0.026, 0.012]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={1.25}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Tapered faceted office trash bin filled with crumpled paper balls (Screenshot_11!).
 */
export function TrashCanWithPapers({ position }: { position: [number, number, number] }) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  return (
    <group position={position}>
      <mesh geometry={geos.trashBin} castShadow>
        <meshStandardMaterial color="#4B5563" roughness={0.68} flatShading />
      </mesh>
      {/* White liner rim */}
      <mesh position={[0, 0.365, 0]}>
        <cylinderGeometry args={[0.205, 0.195, 0.035, 8]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.85} flatShading />
      </mesh>
      {/* Crumpled low-poly paper balls */}
      {[
        [-0.06, 0.37, 0.04, '#F8FAFC'],
        [0.07, 0.38, -0.02, '#FEF3C7'],
        [0.01, 0.36, -0.07, '#DBEAFE'],
      ].map(([x, y, z, col], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <dodecahedronGeometry args={[0.068, 0]} />
          <meshStandardMaterial color={col as string} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Open cardboard office archive box packed with binders/books (Screenshot_11!).
 */
export function CardboardArchiveBox({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.36, 0.42]} />
        <meshStandardMaterial color="#B58B5E" roughness={0.88} flatShading />
      </mesh>
      {/* Open angled cardboard flaps */}
      <mesh position={[-0.31, 0.41, 0]} rotation={[0, 0, 0.65]} castShadow>
        <boxGeometry args={[0.2, 0.016, 0.42]} />
        <meshStandardMaterial color="#C69C6D" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[0.31, 0.41, 0]} rotation={[0, 0, -0.65]} castShadow>
        <boxGeometry args={[0.2, 0.016, 0.42]} />
        <meshStandardMaterial color="#C69C6D" roughness={0.88} flatShading />
      </mesh>
      {/* Stacked books peeking out */}
      <mesh position={[0, 0.37, 0]} rotation={[0, 0.14, 0.04]}>
        <boxGeometry args={[0.34, 0.065, 0.26]} />
        <meshStandardMaterial color="#4338CA" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0.02, 0.43, -0.02]} rotation={[0, -0.1, 0]}>
        <boxGeometry args={[0.3, 0.055, 0.24]} />
        <meshStandardMaterial color="#B45309" roughness={0.75} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Iconic Synty glowing Neon Green Cactus Lamp (Screenshot_05 & Screenshot_11!).
 */
export function NeonCactusLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Faceted ceramic base */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.08, 0.14, 6]} />
        <meshStandardMaterial color="#8B735B" roughness={0.8} flatShading />
      </mesh>
      {/* Glowing green neon cactus stem & arms */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.032, 0.036, 0.32, 6]} />
        <meshStandardMaterial
          color="#4ADE80"
          emissive="#22C55E"
          emissiveIntensity={1.6}
          flatShading
        />
      </mesh>
      <mesh position={[-0.075, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 0.11, 6]} />
        <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.6} flatShading />
      </mesh>
      <mesh position={[-0.12, 0.34, 0]}>
        <cylinderGeometry args={[0.022, 0.024, 0.12, 6]} />
        <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.6} flatShading />
      </mesh>
      <mesh position={[0.075, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 0.1, 6]} />
        <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.6} flatShading />
      </mesh>
      <mesh position={[0.115, 0.3, 0]}>
        <cylinderGeometry args={[0.022, 0.024, 0.11, 6]} />
        <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.6} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Low-poly Faceted Earth Globe on brass/charcoal stand (Screenshot_11!).
 */
export function FacetedGlobe({ position }: { position: [number, number, number] }) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.04, 7]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.5} flatShading />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.14, 6]} />
        <meshStandardMaterial color="#64748B" roughness={0.45} metalness={0.5} flatShading />
      </mesh>
      <mesh position={[0, 0.27, 0]} rotation={[0.3, 0.5, 0.25]} geometry={geos.globeSphere} castShadow>
        <meshStandardMaterial color="#4B7EA1" roughness={0.65} flatShading />
      </mesh>
      {/* Faceted green continent patches */}
      <mesh position={[0.06, 0.3, 0.11]} rotation={[0.2, 0.4, 0]}>
        <dodecahedronGeometry args={[0.065, 0]} />
        <meshStandardMaterial color="#659B5E" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[-0.08, 0.25, 0.09]} rotation={[0.4, -0.2, 0]}>
        <dodecahedronGeometry args={[0.055, 0]} />
        <meshStandardMaterial color="#73A96B" roughness={0.78} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Iconic CEO Desk Props from Screenshot_09: Newton's Cradle + Mini Space Shuttle!
 */
export function NewtonsCradle({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.28, 0.04, 0.16]} />
        <meshStandardMaterial color="#272D36" roughness={0.5} flatShading />
      </mesh>
      {[-0.12, 0.12].map((x) =>
        [-0.06, 0.06].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.14, z]}>
            <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} flatShading />
          </mesh>
        )),
      )}
      {[-0.06, 0.06].map((z) => (
        <mesh key={z} position={[0, 0.25, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.25, 6]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} flatShading />
        </mesh>
      ))}
      {/* Hanging metallic spheres */}
      {[-0.072, -0.036, 0, 0.036, 0.072].map((bx, i) => (
        <mesh key={i} position={[bx, 0.095, 0]}>
          <dodecahedronGeometry args={[0.017, 0]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function MiniShuttleModel({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[0.16, 0.036, 0.11]} />
        <meshStandardMaterial color="#5C3D28" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 0.075, 0]} rotation={[0, 0, -0.35]}>
        <cylinderGeometry args={[0.012, 0.012, 0.1, 6]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.6} flatShading />
      </mesh>
      <group position={[0.01, 0.14, 0]} rotation={[0.25, 0.2, -0.25]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.048, 0.055]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.45} flatShading />
        </mesh>
        <mesh position={[-0.02, -0.005, 0]}>
          <boxGeometry args={[0.14, 0.012, 0.2]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.45} flatShading />
        </mesh>
        <mesh position={[-0.1, 0.045, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.06, 0.07, 0.014]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} flatShading />
        </mesh>
      </group>
    </group>
  );
}

/**
 * CEO Office Mini Putting Green Mat with yellow golf flag (Screenshot_09!).
 */
export function PuttingGreenMat({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.85, 0.04, 2.35]} />
        <meshStandardMaterial color="#4D8A47" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0, 0.042, -0.82]}>
        <cylinderGeometry args={[0.08, 0.08, 0.01, 8]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      {/* Flagpole + yellow triangular pennant */}
      <mesh position={[0, 0.56, -0.82]}>
        <cylinderGeometry args={[0.012, 0.012, 1.05, 6]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
      </mesh>
      <mesh position={[0.14, 0.96, -0.82]}>
        <boxGeometry args={[0.28, 0.16, 0.014]} />
        <meshStandardMaterial color="#EAB308" roughness={0.65} flatShading />
      </mesh>
      {/* Tiny white golf ball */}
      <mesh position={[0.06, 0.065, 0.65]}>
        <dodecahedronGeometry args={[0.028, 0]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.4} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Rolling Executive Presentation Chart Stand (Screenshot_09 left!).
 */
export function RollingChartStand({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const pieTex = useMemo(() => getScreenTexture('pie-chart'), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Grounded H-frame mobile base with 4 caster wheels touching y=0 */}
      <mesh position={[0, 0.095, 0]} castShadow>
        <boxGeometry args={[1.18, 0.055, 0.12]} />
        <meshStandardMaterial color="#334155" roughness={0.48} metalness={0.35} flatShading />
      </mesh>
      {[-0.56, 0.56].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.095, 0]} castShadow>
            <boxGeometry args={[0.1, 0.055, 0.62]} />
            <meshStandardMaterial color="#334155" roughness={0.48} metalness={0.35} flatShading />
          </mesh>
          {[-0.26, 0.26].map((z) => (
            <group key={z} position={[0, 0, z]}>
              <mesh position={[0, 0.055, 0]}>
                <boxGeometry args={[0.04, 0.04, 0.04]} />
                <meshStandardMaterial color="#475569" flatShading />
              </mesh>
              <mesh position={[0, 0.028, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.028, 0.028, 0.032, 7]} />
                <meshStandardMaterial color="#181C22" roughness={0.6} flatShading />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Twin upright aluminum stanchion poles anchored solidly into base */}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.84, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.036, 1.48, 7]} />
          <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.4} flatShading />
        </mesh>
      ))}
      {/* Mid accessory tray */}
      <mesh position={[0, 0.72, 0.1]} castShadow>
        <boxGeometry args={[1.08, 0.04, 0.28]} />
        <meshStandardMaterial color="#334155" roughness={0.5} flatShading />
      </mesh>
      {/* Large mounted chart display */}
      <mesh position={[0, 1.56, 0]} castShadow>
        <boxGeometry args={[1.72, 1.06, 0.08]} />
        <meshStandardMaterial color="#1E242D" roughness={0.45} flatShading />
      </mesh>
      <mesh position={[0, 1.56, 0.046]}>
        <planeGeometry args={[1.6, 0.94]} />
        <meshStandardMaterial
          map={pieTex}
          emissiveMap={pieTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.28}
        />
      </mesh>
    </group>
  );
}

/**
 * Lived-in Conference / Meeting Table Props (directly from Screenshot_01!):
 * Open laptops, center spider speakerphone, wire paper tray, folders, calculator, coffee cups.
 */
export function MeetingTableClutter({
  y = 0.81,
  length = 4.6,
}: {
  y?: number;
  length?: number;
}) {
  const codeTex = useMemo(() => getScreenTexture('profits-chart'), []);
  const spread = Math.min(1.6, length * 0.28);

  return (
    <group position={[0, y, 0]}>
      {/* Center spider conference speakerphone */}
      <group position={[0, 0.03, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.14, 0.2, 0.055, 6]} />
          <meshStandardMaterial color="#272E38" roughness={0.5} flatShading />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, idx) => (
          <mesh key={idx} position={[Math.sin(a) * 0.18, -0.012, Math.cos(a) * 0.18]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.09, 0.03, 0.18]} />
            <meshStandardMaterial color="#334155" roughness={0.55} flatShading />
          </mesh>
        ))}
      </group>

      {/* Open laptops on both sides of the meeting table */}
      {[
        { pos: [-spread, 0, -0.42] as [number, number, number], rotY: 0.18 },
        { pos: [spread * 0.55, 0, -0.44] as [number, number, number], rotY: -0.22 },
        { pos: [-spread * 0.35, 0, 0.44] as [number, number, number], rotY: Math.PI + 0.15 },
      ].map((lp, idx) => (
        <group key={idx} position={lp.pos} rotation={[0, lp.rotY, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.38, 0.02, 0.26]} />
            <meshStandardMaterial color={idx === 1 ? '#CBD5E1' : '#2D3440'} roughness={0.4} metalness={0.4} flatShading />
          </mesh>
          <mesh position={[0, 0.135, -0.125]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.38, 0.25, 0.018]} />
            <meshStandardMaterial color={idx === 1 ? '#94A3B8' : '#1E242D'} roughness={0.4} flatShading />
          </mesh>
          <mesh position={[0, 0.135, -0.114]} rotation={[-0.25, 0, 0]}>
            <planeGeometry args={[0.34, 0.21]} />
            <meshStandardMaterial map={codeTex} emissiveMap={codeTex} emissive="#FFFFFF" emissiveIntensity={0.28} />
          </mesh>
        </group>
      ))}

      {/* Manila folders, paper stacks, coffee cups & pen holder */}
      <TakeawayCoffeeCup position={[-spread + 0.48, 0, 0.25]} cupColor="#B84A39" />
      <TakeawayCoffeeCup position={[spread - 0.25, 0, -0.18]} cupColor="#3B6E8C" />
      <PenCup position={[spread + 0.22, 0, 0.32]} />
      <mesh position={[spread * 0.8, 0.01, 0.32]} rotation={[0, -0.22, 0]}>
        <boxGeometry args={[0.28, 0.018, 0.35]} />
        <meshStandardMaterial color="#D6B585" roughness={0.82} flatShading />
      </mesh>
      <mesh position={[-0.62, 0.018, -0.06]} rotation={[0, 0.14, 0]}>
        <boxGeometry args={[0.32, 0.035, 0.26]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Cozy Faceted Synty Beanbag Chair (Screenshot_05!).
 */
export function BeanbagChair({
  position,
  rotationY = 0,
  color = '#C85A4A',
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  return (
    <mesh
      position={position}
      rotation={[0, rotationY, 0]}
      geometry={geos.beanbag}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={0.88} flatShading />
    </mesh>
  );
}

/**
 * Faceted Synty Billiards / Pool Table (directly inspired by Screenshot_05!).
 */
export function PoolTable({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Sculpted walnut body & angled legs */}
      {[
        [-1.08, 0.32, -0.58],
        [1.08, 0.32, -0.58],
        [-1.08, 0.32, 0.58],
        [1.08, 0.32, 0.58],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.09, 0.065, 0.64, 6]} />
          <meshStandardMaterial color="#5C3D28" roughness={0.72} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.56, 0.22, 1.48]} />
        <meshStandardMaterial color="#6D4830" roughness={0.68} flatShading />
      </mesh>
      {/* Green baize felt */}
      <mesh position={[0, 0.798, 0]} receiveShadow>
        <boxGeometry args={[2.32, 0.03, 1.24]} />
        <meshStandardMaterial color="#4D8A4E" roughness={0.92} flatShading />
      </mesh>
      {/* Side wood cushion rails */}
      <mesh position={[0, 0.825, -0.68]} castShadow>
        <boxGeometry args={[2.58, 0.07, 0.14]} />
        <meshStandardMaterial color="#7C5336" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 0.825, 0.68]} castShadow>
        <boxGeometry args={[2.58, 0.07, 0.14]} />
        <meshStandardMaterial color="#7C5336" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[-1.22, 0.825, 0]} castShadow>
        <boxGeometry args={[0.14, 0.07, 1.24]} />
        <meshStandardMaterial color="#7C5336" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[1.22, 0.825, 0]} castShadow>
        <boxGeometry args={[0.14, 0.07, 1.24]} />
        <meshStandardMaterial color="#7C5336" roughness={0.65} flatShading />
      </mesh>
      {/* 6 Corner & Side Leather Pockets */}
      {[
        [-1.16, -0.62],
        [0, -0.64],
        [1.16, -0.62],
        [-1.16, 0.62],
        [0, 0.64],
        [1.16, 0.62],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 0.84, pz]}>
          <cylinderGeometry args={[0.075, 0.075, 0.05, 6]} />
          <meshStandardMaterial color="#1E242D" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Billiard Balls + Wooden Cue Stick resting on table */}
      {[
        [-0.55, 0.02, '#F8FAFC'],
        [0.42, -0.14, '#DC2626'],
        [0.54, 0.08, '#EAB308'],
        [0.64, -0.04, '#1E293B'],
        [0.32, 0.22, '#2563EB'],
      ].map(([bx, bz, col], idx) => (
        <mesh key={idx} position={[bx as number, 0.845, bz as number]}>
          <dodecahedronGeometry args={[0.036, 0]} />
          <meshStandardMaterial color={col as string} roughness={0.28} flatShading />
        </mesh>
      ))}
      <mesh position={[0.05, 0.87, 0.28]} rotation={[0, 0.16, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.012, 0.022, 1.65, 6]} />
        <meshStandardMaterial color="#C89B6C" roughness={0.55} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Faceted Synty Foosball Table (directly inspired by Screenshot_04!).
 */
export function FoosballTable({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[
        [-0.64, 0.36, -0.36],
        [0.64, 0.36, -0.36],
        [-0.64, 0.36, 0.36],
        [0.64, 0.36, 0.36],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.1, 0.72, 0.1]} />
          <meshStandardMaterial color="#3B4252" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Wood cabinet */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.24, 0.86]} />
        <meshStandardMaterial color="#9A6842" roughness={0.68} flatShading />
      </mesh>
      {/* Green mini pitch */}
      <mesh position={[0, 0.87, 0]}>
        <boxGeometry args={[1.34, 0.04, 0.72]} />
        <meshStandardMaterial color="#4D8F4B" roughness={0.85} flatShading />
      </mesh>
      {/* Center white pitch line */}
      <mesh position={[0, 0.895, 0]}>
        <boxGeometry args={[0.03, 0.01, 0.7]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
      {/* Chrome player rods with red & blue mini figurines */}
      {[-0.48, -0.24, 0, 0.24, 0.48].map((rx, idx) => (
        <group key={idx} position={[rx, 0.94, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1.32, 6]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} flatShading />
          </mesh>
          {/* Black rubber rod grips */}
          <mesh position={[0, 0, idx % 2 === 0 ? 0.62 : -0.62]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.14, 6]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          {[-0.2, 0, 0.2].map((pz, pIdx) => (
            <mesh key={pIdx} position={[0, -0.02, pz]}>
              <boxGeometry args={[0.045, 0.11, 0.04]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#C84B4B' : '#3B82F6'} flatShading />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * Retro Glowing Arcade Cabinet (directly inspired by Screenshot_05!).
 */
export function ArcadeCabinet({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const arcadeTex = useMemo(() => getScreenTexture('arcade-screen'), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lower cabinet body */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[0.84, 0.96, 0.72]} />
        <meshStandardMaterial color="#3B3D47" roughness={0.62} flatShading />
      </mesh>
      {/* Golden yellow side panels */}
      <mesh position={[-0.43, 0.92, -0.04]} castShadow>
        <boxGeometry args={[0.05, 1.84, 0.66]} />
        <meshStandardMaterial color="#D99B38" roughness={0.55} flatShading />
      </mesh>
      <mesh position={[0.43, 0.92, -0.04]} castShadow>
        <boxGeometry args={[0.05, 1.84, 0.66]} />
        <meshStandardMaterial color="#D99B38" roughness={0.55} flatShading />
      </mesh>
      {/* Upper screen housing + backlit marquee */}
      <mesh position={[0, 1.38, -0.1]} castShadow>
        <boxGeometry args={[0.82, 0.86, 0.52]} />
        <meshStandardMaterial color="#272A33" roughness={0.55} flatShading />
      </mesh>
      {/* Glowing slanted arcade CRT screen */}
      <mesh position={[0, 1.28, 0.15]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[0.68, 0.5]} />
        <meshStandardMaterial
          map={arcadeTex}
          emissiveMap={arcadeTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.8}
        />
      </mesh>
      {/* Glowing top marquee */}
      <mesh position={[0, 1.72, 0.22]}>
        <boxGeometry args={[0.82, 0.22, 0.14]} />
        <meshStandardMaterial color="#C84B4B" emissive="#F59E0B" emissiveIntensity={0.35} flatShading />
      </mesh>
      {/* Control deck with joysticks & colorful buttons */}
      <mesh position={[0, 0.98, 0.28]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.82, 0.1, 0.34]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} flatShading />
      </mesh>
      {[-0.22, 0.12].map((jx, i) => (
        <group key={i} position={[jx, 1.05, 0.28]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.06, 6]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <dodecahedronGeometry args={[0.025, 0]} />
            <meshStandardMaterial color={i === 0 ? '#EF4444' : '#3B82F6'} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Full Synty Office Kitchen & Break Wall Suite (directly inspired by Screenshot_05!):
 * White paneled upper/lower cabinets, espresso machine, microwave, knife block, coffee maker,
 * retro red fridge, glass drink cooler + neon cactus lamp, snack vending machine,
 * central kitchen island with swivel barstools, open donut box, fruit bowl & toaster,
 * plus "EMPLOYEE OF THE MONTH" wall board!
 */
export function KitchenSuite({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  const empTex = useMemo(() => getScreenTexture('employee-month'), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* BACK KITCHEN WALL COUNTER & UPPER WHITE PANELED CABINETS */}
      <group position={[0, 0, -0.5]}>
        {/* Lower white cabinet run */}
        <mesh position={[0.2, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 0.92, 0.78]} />
          <meshStandardMaterial color="#ECEEF2" roughness={0.55} flatShading />
        </mesh>
        {/* Recessed cabinet door fronts + metallic pulls */}
        {[-2.0, -1.1, -0.2, 0.7, 1.6, 2.4].map((cx, idx) => (
          <group key={idx} position={[cx, 0.46, 0.4]}>
            <mesh>
              <boxGeometry args={[0.76, 0.74, 0.02]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.5} flatShading />
            </mesh>
            <mesh position={[0.26, 0.14, 0.02]}>
              <boxGeometry args={[0.03, 0.16, 0.03]} />
              <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {/* Dark stone countertop */}
        <mesh position={[0.2, 0.95, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[5.5, 0.07, 0.86]} />
          <meshStandardMaterial color="#5A616C" roughness={0.48} flatShading />
        </mesh>
        {/* Upper white wall cabinets */}
        <group position={[0.8, 2.15, -0.14]}>
          <mesh castShadow>
            <boxGeometry args={[3.4, 0.88, 0.48]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.52} flatShading />
          </mesh>
          {[-1.25, -0.42, 0.42, 1.25].map((ux, i) => (
            <group key={i} position={[ux, 0, 0.25]}>
              <mesh>
                <boxGeometry args={[0.76, 0.78, 0.025]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.48} flatShading />
              </mesh>
              <mesh position={[0.24, -0.22, 0.02]}>
                <boxGeometry args={[0.028, 0.15, 0.025]} />
                <meshStandardMaterial color="#64748B" metalness={0.7} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Stainless Sink + Curved Chrome Faucet */}
        <mesh position={[0.5, 0.99, 0.02]}>
          <boxGeometry args={[0.76, 0.02, 0.52]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.5, 1.15, -0.22]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.5, 1.28, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.22, 6]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Commercial Red Espresso Machine */}
        <group position={[-1.9, 1.0, -0.05]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.68, 0.44, 0.44]} />
            <meshStandardMaterial color="#B8423B" roughness={0.38} metalness={0.25} flatShading />
          </mesh>
          <mesh position={[0, 0.24, 0.23]}>
            <boxGeometry args={[0.58, 0.24, 0.04]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>

        {/* Countertop Microwave */}
        <group position={[-0.75, 1.0, -0.06]}>
          <mesh position={[0, 0.17, 0]} castShadow>
            <boxGeometry args={[0.62, 0.34, 0.4]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.4} metalness={0.3} flatShading />
          </mesh>
          <mesh position={[-0.08, 0.17, 0.205]}>
            <planeGeometry args={[0.36, 0.24]} />
            <meshStandardMaterial color="#1E293B" roughness={0.2} />
          </mesh>
        </group>

        {/* Wooden Knife Block & Drip Coffee Maker */}
        <mesh position={[1.38, 1.12, -0.1]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.16, 0.26, 0.18]} />
          <meshStandardMaterial color="#8B5E3C" roughness={0.72} flatShading />
        </mesh>
        <mesh position={[2.15, 1.18, -0.08]} castShadow>
          <boxGeometry args={[0.3, 0.38, 0.32]} />
          <meshStandardMaterial color="#272D36" roughness={0.45} flatShading />
        </mesh>

        {/* Retro Faceted Red Refrigerator (like Screenshot_05 right!) */}
        <group position={[3.55, 0, 0.04]}>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[1.02, 2.1, 0.86]} />
            <meshStandardMaterial color="#C84B42" roughness={0.38} flatShading />
          </mesh>
          <mesh position={[0, 1.48, 0.435]}>
            <boxGeometry args={[0.98, 0.03, 0.02]} />
            <meshStandardMaterial color="#7F1D1D" />
          </mesh>
          <mesh position={[-0.36, 1.72, 0.45]}>
            <boxGeometry args={[0.04, 0.34, 0.04]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[-0.36, 1.12, 0.45]}>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>

        {/* Glass-Front Beverage Cooler topped with Neon Cactus Lamp (Screenshot_05!) */}
        <group position={[4.75, 0, 0.02]}>
          <mesh position={[0, 0.78, 0]} castShadow>
            <boxGeometry args={[0.88, 1.56, 0.72]} />
            <meshStandardMaterial color="#374151" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 0.84, 0.37]}>
            <planeGeometry args={[0.74, 1.24]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#E0F2FE"
              emissiveIntensity={0.38}
              roughness={0.15}
            />
          </mesh>
          <NeonCactusLamp position={[0, 1.56, 0]} />
        </group>

        {/* Illuminated Snack Vending Machine (left side of kitchen wall, Screenshot_05!) */}
        <group position={[-3.3, 0, 0.04]}>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[1.08, 2.1, 0.84]} />
            <meshStandardMaterial color="#2D3440" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[-0.08, 1.26, 0.43]}>
            <planeGeometry args={[0.74, 1.12]} />
            <meshStandardMaterial
              color="#1E293B"
              emissive="#FEF3C7"
              emissiveIntensity={0.22}
            />
          </mesh>
          {/* Colorful snack rows visible behind glass */}
          {[0.88, 1.14, 1.4, 1.66].map((sy, r) =>
            [-0.28, -0.08, 0.12].map((sx, c) => (
              <mesh key={`${r}-${c}`} position={[sx, sy, 0.438]}>
                <boxGeometry args={[0.14, 0.14, 0.02]} />
                <meshStandardMaterial
                  color={['#F59E0B', '#EF4444', '#38BDF8', '#22C55E', '#A855F7'][(r * 3 + c) % 5]}
                  flatShading
                />
              </mesh>
            )),
          )}
          <mesh position={[-0.08, 0.36, 0.43]}>
            <boxGeometry args={[0.72, 0.26, 0.04]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>

        {/* "EMPLOYEE OF THE MONTH" Framed Wall Collage (Screenshot_05!) */}
        <group position={[-1.9, 2.18, -0.36]}>
          <mesh>
            <boxGeometry args={[1.65, 1.02, 0.05]} />
            <meshStandardMaterial color="#334155" flatShading />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[1.55, 0.92]} />
            <meshStandardMaterial map={empTex} roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* CENTRAL KITCHEN ISLAND WITH BARSTOOLS, DONUT BOX, FRUIT BOWL & TOASTER! */}
      <group position={[0.4, 0, 1.75]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.92, 1.25]} />
          <meshStandardMaterial color="#ECEEF2" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.65, 0.07, 1.5]} />
          <meshStandardMaterial color="#6D747F" roughness={0.48} flatShading />
        </mesh>

        {/* Open Pink Donut Box with Frosted Donuts (Screenshot_05!) */}
        <group position={[0.15, 0.99, 0.06]} rotation={[0, 0.14, 0]}>
          <mesh position={[0, 0.035, 0]} castShadow>
            <boxGeometry args={[0.44, 0.07, 0.34]} />
            <meshStandardMaterial color="#F1D5D5" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 0.16, -0.19]} rotation={[-0.35, 0, 0]}>
            <boxGeometry args={[0.44, 0.28, 0.015]} />
            <meshStandardMaterial color="#F1D5D5" roughness={0.8} flatShading />
          </mesh>
          {[
            [-0.11, -0.06, '#F472B6'],
            [0.02, -0.06, '#78350F'],
            [0.14, -0.05, '#FACC15'],
            [-0.1, 0.07, '#F8FAFC'],
            [0.05, 0.07, '#F472B6'],
          ].map(([dx, dz, col], i) => (
            <mesh
              key={i}
              position={[dx as number, 0.078, dz as number]}
              rotation={[Math.PI / 2, 0, 0]}
              geometry={geos.donutTorus}
            >
              <meshStandardMaterial color={col as string} roughness={0.6} flatShading />
            </mesh>
          ))}
        </group>

        {/* Wooden Fruit Bowl */}
        <group position={[1.15, 0.99, 0.08]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.12, 0.1, 7]} />
            <meshStandardMaterial color="#A6764C" roughness={0.72} flatShading />
          </mesh>
          {[
            [-0.06, 0.12, 0.04, '#DC2626'],
            [0.06, 0.12, -0.03, '#EAB308'],
            [0.0, 0.14, 0.02, '#65A30D'],
            [0.07, 0.11, 0.06, '#F97316'],
          ].map(([fx, fy, fz, col], i) => (
            <mesh key={i} position={[fx as number, fy as number, fz as number]}>
              <dodecahedronGeometry args={[0.048, 0]} />
              <meshStandardMaterial color={col as string} roughness={0.65} flatShading />
            </mesh>
          ))}
        </group>

        {/* Office Celebration Cake + Chrome Toaster */}
        <group position={[-1.08, 0.99, -0.12]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.02, 8]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.14, 8]} />
            <meshStandardMaterial color="#6B3E2E" roughness={0.75} flatShading />
          </mesh>
          <mesh position={[0, 0.165, 0]}>
            <cylinderGeometry args={[0.165, 0.165, 0.025, 8]} />
            <meshStandardMaterial color="#FBCFE8" roughness={0.55} flatShading />
          </mesh>
        </group>
        <mesh position={[0.72, 1.07, -0.34]} castShadow>
          <boxGeometry args={[0.28, 0.18, 0.18]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.65} roughness={0.25} flatShading />
        </mesh>

        {/* Swivel Chrome Barstools along front & East edge of Island */}
        {[-1.05, 0, 1.05].map((sx, idx) => (
          <group key={idx} position={[sx, 0, 0.96]}>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.2, 0.22, 0.05, 8]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.65} roughness={0.3} flatShading />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.62, 6]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.63, 0]} geometry={geos.barstoolSeat} castShadow>
              <meshStandardMaterial color="#F1F5F9" roughness={0.55} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Wall-mounted Analog Clock (Screenshot_04 & Screenshot_11!).
 */
export function WallClock({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.06, 12]} />
        <meshStandardMaterial color="#272D36" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0, 0, 0.034]}>
        <circleGeometry args={[0.22, 12]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
      </mesh>
      {/* Clock hands */}
      <mesh position={[0.04, 0.05, 0.04]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.02, 0.14, 0.01]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      <mesh position={[-0.05, 0.02, 0.04]} rotation={[0, 0, 1.2]}>
        <boxGeometry args={[0.016, 0.11, 0.01]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
    </group>
  );
}

/**
 * Wall-Mounted Dartboard (Screenshot_11!).
 */
export function Dartboard({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const dartTex = useMemo(() => getScreenTexture('dartboard'), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 12]} />
        <meshStandardMaterial color="#232932" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <circleGeometry args={[0.3, 16]} />
        <meshStandardMaterial map={dartTex} roughness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * Red Wall-Mounted Fire Extinguisher (Screenshot_05 & Screenshot_04!).
 */
export function FireExtinguisher({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.52, 8]} />
        <meshStandardMaterial color="#C83E37" roughness={0.38} flatShading />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.035, 0.08, 0.08, 8]} />
        <meshStandardMaterial color="#C83E37" roughness={0.38} flatShading />
      </mesh>
      <mesh position={[0, 0.62, 0.03]}>
        <boxGeometry args={[0.04, 0.06, 0.1]} />
        <meshStandardMaterial color="#1E242D" flatShading />
      </mesh>
    </group>
  );
}

/**
 * Yellow "CAUTION WET FLOOR" A-Frame Sign (Screenshot_05 & Screenshot_14!).
 */
export function WetFloorSign({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.34, 0.11]} rotation={[-0.24, 0, 0]} castShadow>
        <boxGeometry args={[0.34, 0.68, 0.03]} />
        <meshStandardMaterial color="#EAB308" roughness={0.55} flatShading />
      </mesh>
      <mesh position={[0, 0.34, -0.11]} rotation={[0.24, 0, 0]} castShadow>
        <boxGeometry args={[0.34, 0.68, 0.03]} />
        <meshStandardMaterial color="#EAB308" roughness={0.55} flatShading />
      </mesh>
      <mesh position={[0, 0.38, 0.13]} rotation={[-0.24, 0, 0]}>
        <boxGeometry args={[0.16, 0.16, 0.01]} />
        <meshStandardMaterial color="#1E242D" flatShading />
      </mesh>
    </group>
  );
}

/**
 * Standing Wooden Coat Rack (Screenshot_04!).
 */
export function CoatRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.26, 0.08, 6]} />
        <meshStandardMaterial color="#6D4830" roughness={0.72} flatShading />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.045, 1.74, 6]} />
        <meshStandardMaterial color="#7C5336" roughness={0.72} flatShading />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, idx) => (
        <mesh
          key={idx}
          position={[Math.sin(a) * 0.11, 1.62, Math.cos(a) * 0.11]}
          rotation={[Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6]}
        >
          <cylinderGeometry args={[0.012, 0.014, 0.24, 5]} />
          <meshStandardMaterial color="#5C3D28" flatShading />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Glowing Green Architectural EXIT Sign mounted above major corridor/exterior doors (Screenshot_05!).
 */
export function ExitSign({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[0.56, 0.22, 0.08]} />
        <meshStandardMaterial color="#1E242D" roughness={0.45} flatShading />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[0.48, 0.15]} />
        <meshStandardMaterial
          color="#22C55E"
          emissive="#4ADE80"
          emissiveIntensity={1.15}
        />
      </mesh>
      <mesh position={[0, 0, -0.045]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.48, 0.15]} />
        <meshStandardMaterial
          color="#22C55E"
          emissive="#4ADE80"
          emissiveIntensity={1.15}
        />
      </mesh>
    </group>
  );
}

/**
 * Rolling Janitor Utility Cart with grey drum, yellow canvas bag, cartons & mop (Screenshot_05!).
 */
export function JanitorUtilityCart({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base wheeled chassis */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[1.18, 0.08, 0.62]} />
        <meshStandardMaterial color="#374151" roughness={0.55} flatShading />
      </mesh>
      {[
        [-0.46, 0.06, -0.24],
        [0.46, 0.06, -0.24],
        [-0.46, 0.06, 0.24],
        [0.46, 0.06, 0.24],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 6]} />
          <meshStandardMaterial color="#181C22" flatShading />
        </mesh>
      ))}
      {/* Grey round trash barrel on left */}
      <mesh position={[-0.4, 0.54, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.2, 0.72, 8]} />
        <meshStandardMaterial color="#64748B" roughness={0.65} flatShading />
      </mesh>
      {/* Yellow vinyl laundry/waste bag on right */}
      <mesh position={[0.4, 0.5, 0]} castShadow>
        <boxGeometry args={[0.34, 0.66, 0.44]} />
        <meshStandardMaterial color="#D9A726" roughness={0.78} flatShading />
      </mesh>
      {/* Center wooden/steel shelves stacked with cardboard boxes & spray bottles */}
      {[0.46, 0.82].map((sy, idx) => (
        <mesh key={idx} position={[0, sy, 0]} castShadow>
          <boxGeometry args={[0.46, 0.05, 0.56]} />
          <meshStandardMaterial color="#4B5563" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.34, 0.26, 0.36]} />
        <meshStandardMaterial color="#B58B5E" roughness={0.88} flatShading />
      </mesh>
      {/* Cleaning bottles on top tray */}
      <mesh position={[-0.08, 0.94, 0.08]}>
        <cylinderGeometry args={[0.036, 0.04, 0.18, 6]} />
        <meshStandardMaterial color="#38BDF8" flatShading />
      </mesh>
      <mesh position={[0.06, 0.92, -0.06]}>
        <cylinderGeometry args={[0.032, 0.036, 0.14, 6]} />
        <meshStandardMaterial color="#F8FAFC" flatShading />
      </mesh>
      {/* Leaning wooden broom handle */}
      <mesh position={[-0.56, 0.68, 0.24]} rotation={[0.14, 0, -0.12]}>
        <cylinderGeometry args={[0.016, 0.016, 1.32, 6]} />
        <meshStandardMaterial color="#A87A51" flatShading />
      </mesh>
    </group>
  );
}

/**
 * Office Print / Fax & Paper Credenza Station (directly inspired by Screenshot_11 bottom!).
 */
export function OfficePrinterStation({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Low oak & steel credenza */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.52, 0.74, 0.68]} />
        <meshStandardMaterial color="#8E6A49" roughness={0.72} flatShading />
      </mesh>
      <mesh position={[0, 0.77, 0]} castShadow>
        <boxGeometry args={[1.58, 0.055, 0.74]} />
        <meshStandardMaterial color="#A87E56" roughness={0.66} flatShading />
      </mesh>
      {/* Chunky dark-slate office printer / fax with protruding paper tray */}
      <group position={[-0.24, 0.8, -0.02]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.62, 0.28, 0.44]} />
          <meshStandardMaterial color="#374151" roughness={0.5} flatShading />
        </mesh>
        <mesh position={[0, 0.28, -0.14]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.42, 0.24, 0.02]} />
          <meshStandardMaterial color="#1E242D" flatShading />
        </mesh>
        {/* White printed sheets sticking out */}
        <mesh position={[0, 0.3, -0.12]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.32, 0.22, 0.01]} />
          <meshStandardMaterial color="#F8FAFC" />
        </mesh>
        <mesh position={[0, 0.07, 0.26]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[0.34, 0.012, 0.22]} />
          <meshStandardMaterial color="#F8FAFC" />
        </mesh>
      </group>
      {/* Blue desk organizer, magazine & coffee cup */}
      <mesh position={[0.36, 0.85, -0.08]} rotation={[0, -0.22, 0]}>
        <boxGeometry args={[0.2, 0.1, 0.16]} />
        <meshStandardMaterial color="#4B77A9" roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0.38, 0.81, 0.16]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.28, 0.016, 0.22]} />
        <meshStandardMaterial color="#D6688B" roughness={0.65} flatShading />
      </mesh>
      <TakeawayCoffeeCup position={[0.62, 0.8, 0.08]} cupColor="#2F6B6F" />
    </group>
  );
}

/**
 * Glowing Mission-Control Server Rack Tower (for Agent Ops Room 6 & Development Room 2!).
 */
export function ServerRackTower({
  position,
  rotationY = 0,
  ledColor = '#22C55E',
}: {
  position: [number, number, number];
  rotationY?: number;
  ledColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 2.16, 0.78]} />
        <meshStandardMaterial color="#1E242D" roughness={0.48} metalness={0.3} flatShading />
      </mesh>
      {/* Front server blade slots & glowing telemetry LED bars */}
      {[0.38, 0.72, 1.06, 1.4, 1.74].map((by, idx) => (
        <group key={idx} position={[0, by, 0.398]}>
          <mesh>
            <boxGeometry args={[0.74, 0.22, 0.02]} />
            <meshStandardMaterial color="#2D3440" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[-0.24, 0.04, 0.014]}>
            <boxGeometry args={[0.16, 0.028, 0.008]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? ledColor : '#38BDF8'}
              emissive={idx % 2 === 0 ? ledColor : '#38BDF8'}
              emissiveIntensity={1.15}
            />
          </mesh>
          <mesh position={[0.22, -0.04, 0.014]}>
            <boxGeometry args={[0.22, 0.022, 0.008]} />
            <meshStandardMaterial
              color={idx === 2 ? '#F59E0B' : ledColor}
              emissive={idx === 2 ? '#F59E0B' : ledColor}
              emissiveIntensity={0.95}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function EaselLeg({
  from,
  to,
  radius = 0.022,
}: {
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
}) {
  const { mid, length, quaternion } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid: m, length: len, quaternion: q };
  }, [from, to]);

  return (
    <group>
      <mesh position={[mid.x, mid.y, mid.z]} quaternion={quaternion} castShadow>
        <cylinderGeometry args={[radius, radius, length, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} flatShading />
      </mesh>
      {/* Rubber floor foot pad sitting cleanly at y=0 */}
      <mesh position={[to[0], 0.025, to[2]]}>
        <cylinderGeometry args={[radius * 1.45, radius * 1.65, 0.05, 6]} />
        <meshStandardMaterial color="#1E242D" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Freestanding Tripod Whiteboard / Flipchart Easel with properly aligned A-frame tripod legs!
 */
export function WhiteboardEasel({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const chartTex = useMemo(() => getScreenTexture('profits-chart'), []);
  const apex: [number, number, number] = [0, 1.84, -0.04];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Three mathematically aligned aluminum tripod legs converging cleanly at top hinge */}
      <EaselLeg from={apex} to={[-0.44, 0, 0.24]} />
      <EaselLeg from={apex} to={[0.44, 0, 0.24]} />
      <EaselLeg from={apex} to={[0, 0, -0.56]} />

      {/* Top Hinge Clamp Block */}
      <mesh position={apex} castShadow>
        <boxGeometry args={[0.16, 0.08, 0.1]} />
        <meshStandardMaterial color="#1E242D" roughness={0.5} flatShading />
      </mesh>

      {/* Horizontal Front Leg Stabilizer Crossbar */}
      <mesh position={[0, 0.72, 0.13]} castShadow>
        <boxGeometry args={[0.56, 0.036, 0.036]} />
        <meshStandardMaterial color="#334155" metalness={0.45} flatShading />
      </mesh>

      {/* Tilted Flipchart Whiteboard Pad + Marker Ledge seated solidly on the front A-frame */}
      <group position={[0, 1.32, 0.09]} rotation={[-0.15, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.96, 1.14, 0.05]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.48} flatShading />
        </mesh>
        <mesh position={[0, 0.01, 0.03]}>
          <planeGeometry args={[0.88, 1.02]} />
          <meshStandardMaterial map={chartTex} roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.57, 0.06]} castShadow>
          <boxGeometry args={[0.9, 0.045, 0.09]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Long Architectural Indoor Planter Trough packed with faceted greenery (Screenshot_04 left!).
 */
export function IndoorPlanterTrough({
  position,
  rotationY = 0,
  length = 2.2,
  boxColor = '#D2CCC1',
}: {
  position: [number, number, number];
  rotationY?: number;
  length?: number;
  boxColor?: string;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  const count = Math.max(4, Math.floor(length * 3.2));

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.56, 0.44]} />
        <meshStandardMaterial color={boxColor} roughness={0.8} flatShading />
      </mesh>
      {/* Top wood/stone coping rim */}
      <mesh position={[0, 0.57, 0]}>
        <boxGeometry args={[length + 0.06, 0.05, 0.48]} />
        <meshStandardMaterial color="#8A6446" roughness={0.72} flatShading />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <boxGeometry args={[length - 0.1, 0.04, 0.34]} />
        <meshStandardMaterial color="#4A3526" roughness={0.95} flatShading />
      </mesh>
      {Array.from({ length: count }).map((_, i) => {
        const x = -length / 2 + 0.22 + (i * (length - 0.44)) / (count - 1);
        const col = i % 3 === 0 ? '#5C8F52' : i % 3 === 1 ? '#70A65E' : '#4A7D43';
        return (
          <group key={i} position={[x, 0.54, (i % 2 === 0 ? -0.06 : 0.06)]}>
            <mesh
              geometry={geos.snakeLeaf}
              rotation={[0.12, i * 0.9, (i % 2 === 0 ? 0.1 : -0.1)]}
              scale={[1.05, 0.85 + (i % 3) * 0.14, 1.05]}
              castShadow
            >
              <meshStandardMaterial color={col} roughness={0.78} flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Tall Slanted Wooden Magazine & Brochure Display Rack for Reception, Lounges & Marketing!
 */
export function MagazineRack({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const covers = ['#C85A4A', '#3B6E8C', '#D4A359', '#4E8068', '#7C5A8A', '#D67B48'];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.88, 1.44, 0.34]} />
        <meshStandardMaterial color="#7C5336" roughness={0.72} flatShading />
      </mesh>
      {[0.38, 0.76, 1.14].map((ry, r) => (
        <group key={r} position={[0, ry, 0.17]}>
          <mesh position={[0, -0.06, 0.04]}>
            <boxGeometry args={[0.82, 0.04, 0.1]} />
            <meshStandardMaterial color="#5C3D28" flatShading />
          </mesh>
          {[-0.24, 0, 0.24].map((mx, c) => (
            <mesh key={c} position={[mx, 0.08, 0.04]} rotation={[-0.14, 0, 0]}>
              <boxGeometry args={[0.2, 0.26, 0.025]} />
              <meshStandardMaterial color={covers[(r * 3 + c) % covers.length]} roughness={0.62} flatShading />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * Real Estate Architectural Scale-Model Display Table (for Room 4 Marketing & Real Estate!).
 */
export function ArchitecturalModelTable({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Display pedestal table */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.84, 1.15]} />
        <meshStandardMaterial color="#ECEAE4" roughness={0.55} flatShading />
      </mesh>
      {/* Green landscaped scale-model terrain base */}
      <mesh position={[0, 0.86, 0]}>
        <boxGeometry args={[1.48, 0.05, 0.98]} />
        <meshStandardMaterial color="#6DA853" roughness={0.85} flatShading />
      </mesh>
      {/* Miniature road & driveways */}
      <mesh position={[0, 0.89, 0.22]}>
        <boxGeometry args={[1.46, 0.015, 0.2]} />
        <meshStandardMaterial color="#64748B" flatShading />
      </mesh>
      {/* Miniature low-poly architectural homes & modern villa */}
      <group position={[-0.38, 0.89, -0.14]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <boxGeometry args={[0.38, 0.24, 0.3]} />
          <meshStandardMaterial color="#F8FAFC" flatShading />
        </mesh>
        <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.3, 0.16, 4]} />
          <meshStandardMaterial color="#B85D3B" flatShading />
        </mesh>
      </group>
      <group position={[0.26, 0.89, -0.12]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.48, 0.32, 0.34]} />
          <meshStandardMaterial color="#E5DED0" flatShading />
        </mesh>
        <mesh position={[0.14, 0.36, 0]} castShadow>
          <boxGeometry args={[0.24, 0.12, 0.32]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.2} flatShading />
        </mesh>
      </group>
      {/* Miniature faceted trees */}
      {[
        [-0.64, -0.34],
        [-0.08, -0.32],
        [0.62, -0.26],
      ].map(([tx, tz], i) => (
        <mesh key={i} position={[tx, 1.0, tz]}>
          <dodecahedronGeometry args={[0.09, 0]} />
          <meshStandardMaterial color="#4D8A47" flatShading />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Sleek Silver Aluminum Briefcase (Screenshot_11 bottom-left!).
 */
export function BriefcaseProp({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.46, 0.34, 0.11]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.32} flatShading />
      </mesh>
      {/* Dark corner bumpers & handle */}
      <mesh position={[0, 0.39, 0]}>
        <boxGeometry args={[0.14, 0.045, 0.04]} />
        <meshStandardMaterial color="#1E242D" flatShading />
      </mesh>
      <mesh position={[-0.14, 0.375, 0]}>
        <boxGeometry args={[0.045, 0.025, 0.12]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>
      <mesh position={[0.14, 0.375, 0]}>
        <boxGeometry args={[0.045, 0.025, 0.12]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>
    </group>
  );
}

/**
 * Casual Floor Stack of Hardcover Books & Scattered Papers (Screenshot_11!).
 */
export function FloorBookPile({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.032, 0]} castShadow>
        <boxGeometry args={[0.32, 0.06, 0.24]} />
        <meshStandardMaterial color="#3A5F4C" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0.02, 0.088, -0.01]} rotation={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[0.29, 0.052, 0.22]} />
        <meshStandardMaterial color="#2D3440" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[-0.01, 0.138, 0.01]} rotation={[0, -0.18, 0]} castShadow>
        <boxGeometry args={[0.26, 0.048, 0.2]} />
        <meshStandardMaterial color="#B85A4B" roughness={0.78} flatShading />
      </mesh>
      {/* Loose printed page nearby */}
      <mesh position={[0.32, 0.008, 0.14]} rotation={[0, 0.45, 0]}>
        <boxGeometry args={[0.2, 0.006, 0.26]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
    </group>
  );
}

/**
 * Standalone Illuminated Snack Vending Machine (for Floor 2 Break Hub & Lounge!).
 */
export function SnackVendingMachine({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[1.08, 2.1, 0.84]} />
        <meshStandardMaterial color="#2D3440" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[-0.08, 1.26, 0.43]}>
        <planeGeometry args={[0.74, 1.12]} />
        <meshStandardMaterial color="#1E293B" emissive="#FEF3C7" emissiveIntensity={0.24} />
      </mesh>
      {[0.88, 1.14, 1.4, 1.66].map((sy, r) =>
        [-0.28, -0.08, 0.12].map((sx, c) => (
          <mesh key={`${r}-${c}`} position={[sx, sy, 0.438]}>
            <boxGeometry args={[0.14, 0.14, 0.02]} />
            <meshStandardMaterial
              color={['#F59E0B', '#EF4444', '#38BDF8', '#22C55E', '#A855F7'][(r * 3 + c) % 5]}
              flatShading
            />
          </mesh>
        )),
      )}
      <mesh position={[-0.08, 0.36, 0.43]}>
        <boxGeometry args={[0.72, 0.26, 0.04]} />
        <meshStandardMaterial color="#0F172A" />
      </mesh>
    </group>
  );
}

/**
 * Warm Standing Lounge Floor Lamp!
 */
export function StandingFloorLamp({
  position,
  poleColor = '#8A5A2B',
}: {
  position: [number, number, number];
  poleColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.06, 7]} />
        <meshStandardMaterial color={poleColor} metalness={0.5} roughness={0.35} flatShading />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.026, 0.038, 1.76, 6]} />
        <meshStandardMaterial color={poleColor} metalness={0.5} roughness={0.3} flatShading />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.34, 0.36, 8]} />
        <meshStandardMaterial
          color="#FEF3C7"
          emissive="#FDE68A"
          emissiveIntensity={0.85}
          flatShading
        />
      </mesh>
    </group>
  );
}

/**
 * Buffet / Refreshment Credenza stocked with coffee carafe, cups, donuts & binders!
 */
export function RefreshmentCredenza({
  position,
  rotationY = 0,
  woodColor = '#8E6A49',
}: {
  position: [number, number, number];
  rotationY?: number;
  woodColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.88, 0.58]} />
        <meshStandardMaterial color={woodColor} roughness={0.68} flatShading />
      </mesh>
      <mesh position={[0, 0.905, 0]} castShadow>
        <boxGeometry args={[2.18, 0.055, 0.64]} />
        <meshStandardMaterial color="#EFECE6" roughness={0.5} flatShading />
      </mesh>
      {/* Stainless coffee carafe */}
      <mesh position={[-0.68, 1.08, -0.05]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 0.32, 7]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.72} roughness={0.25} flatShading />
      </mesh>
      {/* Cups & pastry box */}
      <TakeawayCoffeeCup position={[-0.36, 0.935, 0.08]} cupColor="#B84A39" />
      <TakeawayCoffeeCup position={[-0.2, 0.935, -0.06]} cupColor="#2F6B6F" />
      <mesh position={[0.25, 0.97, 0]} rotation={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[0.42, 0.075, 0.32]} />
        <meshStandardMaterial color="#F1D5D5" roughness={0.8} flatShading />
      </mesh>
      {/* Stacked meeting binders on right */}
      <mesh position={[0.78, 0.96, 0]} rotation={[0, -0.14, 0]}>
        <boxGeometry args={[0.3, 0.055, 0.24]} />
        <meshStandardMaterial color="#3B6E8C" roughness={0.72} flatShading />
      </mesh>
      <mesh position={[0.76, 1.01, 0.02]} rotation={[0, 0.1, 0]}>
        <boxGeometry args={[0.28, 0.048, 0.22]} />
        <meshStandardMaterial color="#C88A3B" roughness={0.72} flatShading />
      </mesh>
    </group>
  );
}
