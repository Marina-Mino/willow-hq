import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Workstation } from '../../agents/types';
import { getScreenTexture, type ScreenTheme } from '../materials/screenTextures';
import { getPolygonPropGeometries } from './polygonPropBuilder';
import {
  BriefcaseProp,
  DeskClutterSet,
  FacetedGlobe,
  FloorBookPile,
  MeetingTableClutter,
  MiniShuttleModel,
  NeonCactusLamp,
  NewtonsCradle,
  PenCup,
  RgbPcTower,
  TakeawayCoffeeCup,
  TrashCanWithPapers,
} from './PolygonProps';

/**
 * Upgraded Synty POLYGON Office Pack inspired furniture kit for Willow Headquarters.
 * Every piece uses flat-shaded faceted geometry, warm wood/metal materials, and lived-in detail.
 */

export function PottedPlant({
  position,
  scale = 1,
  potColor = '#D6D1C7',
  variant = 'palm',
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
  variant?: 'palm' | 'snake';
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  const palmCrownRef = useRef<THREE.Group>(null);
  const swayPhase = position[0] * 0.41 + position[2] * 0.31;

  useFrame(({ clock }) => {
    if (variant !== 'palm' || !palmCrownRef.current) return;
    const t = clock.getElapsedTime();
    palmCrownRef.current.rotation.z = Math.sin(t * 0.85 + swayPhase) * 0.018;
    palmCrownRef.current.rotation.x = Math.cos(t * 0.7 + swayPhase) * 0.014;
  });

  if (variant === 'snake') {
    const blades = [
      { rotY: 0.2, tilt: 0.08, s: 1.0, col: '#5C8F52' },
      { rotY: 1.3, tilt: 0.14, s: 0.92, col: '#487A42' },
      { rotY: 2.4, tilt: 0.12, s: 1.08, col: '#6EA360' },
      { rotY: 3.5, tilt: 0.1, s: 0.85, col: '#5C8F52' },
      { rotY: 4.6, tilt: 0.16, s: 0.96, col: '#4E8248' },
      { rotY: 5.5, tilt: 0.06, s: 1.12, col: '#6EA360' },
    ];
    return (
      <group position={position} scale={scale}>
        <mesh geometry={geos.planterPot} castShadow receiveShadow>
          <meshStandardMaterial color={potColor} roughness={0.78} flatShading />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.04, 6]} />
          <meshStandardMaterial color="#4E3829" roughness={0.95} flatShading />
        </mesh>
        {blades.map((b, i) => (
          <group key={i} position={[Math.cos(b.rotY) * 0.08, 0.44, Math.sin(b.rotY) * 0.08]} rotation={[b.tilt, b.rotY, 0]} scale={[1, b.s, 1]}>
            <mesh geometry={geos.snakeLeaf} castShadow>
              <meshStandardMaterial color={b.col} roughness={0.76} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  // Signature Synty Faceted Arching Indoor Palm (Screenshot_05 & Screenshot_11!)
  const fronds = [
    { rotY: 0.1, tilt: 0.22, s: 1.05, col: '#6FA355' },
    { rotY: 1.15, tilt: 0.3, s: 0.96, col: '#588C43' },
    { rotY: 2.2, tilt: 0.2, s: 1.1, col: '#7BB05F' },
    { rotY: 3.25, tilt: 0.28, s: 0.94, col: '#52853E' },
    { rotY: 4.3, tilt: 0.24, s: 1.02, col: '#6FA355' },
    { rotY: 5.35, tilt: 0.32, s: 0.9, col: '#5F944A' },
    { rotY: 0.65, tilt: -0.05, s: 0.72, col: '#84B867' },
    { rotY: 3.75, tilt: -0.04, s: 0.7, col: '#7BB05F' },
  ];

  return (
    <group position={position} scale={scale}>
      <mesh geometry={geos.planterPot} castShadow receiveShadow>
        <meshStandardMaterial color={potColor} roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.04, 6]} />
        <meshStandardMaterial color="#4E3829" roughness={0.95} flatShading />
      </mesh>
      {/* Faceted Palm Stem */}
      <mesh position={[0, 0.76, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.068, 0.68, 5]} />
        <meshStandardMaterial color="#7C5C42" roughness={0.86} flatShading />
      </mesh>
      {/* Radiating Arching Faceted Palm Fronds with subtle indoor air sway */}
      <group ref={palmCrownRef} position={[0, 1.02, 0]}>
        {fronds.map((f, idx) => (
          <group key={idx} rotation={[f.tilt, f.rotY, 0]} scale={[f.s, f.s, f.s]}>
            <mesh geometry={geos.palmFrond} castShadow>
              <meshStandardMaterial color={f.col} roughness={0.78} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function DisplayBoard({
  position,
  rotationY = 0,
  width = 2.8,
  height = 1.65,
  theme,
  frameColor = '#2A303B',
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
    theme === 'pie-chart' ||
    theme === 'code';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.14, height + 0.14, 0.08]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} flatShading />
      </mesh>
      {/* Subtle whiteboard marker tray on bottom bezel */}
      {!isGlowing && (
        <mesh position={[0, -height / 2 - 0.07, 0.06]}>
          <boxGeometry args={[width * 0.55, 0.035, 0.07]} />
          <meshStandardMaterial color="#64748B" roughness={0.45} metalness={0.4} flatShading />
        </mesh>
      )}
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

/**
 * Upgraded Synty POLYGON 5-Spoke Wheeled Ergonomic Office Chair (Screenshot_11!).
 * Preserves exact seat top elevation (y = 0.50m) for seated characters!
 */
export function OfficeChair({
  position,
  rotationY = 0,
  color = '#4B5563',
  executive = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  executive?: boolean;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 5-Spoke Wheeled Star Base */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0, 0.075, 0.17]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[0.042, 0.036, 0.34]} />
              <meshStandardMaterial color="#272D36" roughness={0.48} metalness={0.35} flatShading />
            </mesh>
            {/* Caster wheel */}
            <mesh position={[0, 0.028, 0.31]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.032, 6]} />
              <meshStandardMaterial color="#181C22" roughness={0.6} flatShading />
            </mesh>
          </group>
        );
      })}
      {/* Pneumatic Center Lift Column */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.034, 0.042, 0.38, 6]} />
        <meshStandardMaterial color="#374151" roughness={0.38} metalness={0.55} flatShading />
      </mesh>
      {/* Under-seat Tilt Mechanism */}
      <mesh position={[0, 0.41, 0.02]}>
        <boxGeometry args={[0.24, 0.06, 0.26]} />
        <meshStandardMaterial color="#1F242D" roughness={0.5} flatShading />
      </mesh>
      {/* Sculpted Contoured Faceted Seat Cushion (top flush at y = 0.50m!) */}
      <mesh
        position={[0, 0.455, 0]}
        geometry={geos.chairSeat}
        scale={[executive ? 1.12 : 1.0, 1, executive ? 1.08 : 1.0]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.76} flatShading />
      </mesh>
      {/* Spine Support Strut connecting seat to ergonomic backrest */}
      <mesh position={[0, 0.56, 0.25]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[0.1, 0.28, 0.045]} />
        <meshStandardMaterial color="#272D36" roughness={0.45} metalness={0.35} flatShading />
      </mesh>
      {/* Sculpted Faceted Ergonomic Backrest */}
      <mesh
        position={[0, 0.53, 0.24]}
        rotation={[0.08, 0, 0]}
        geometry={geos.chairBack}
        scale={[executive ? 1.12 : 1.0, executive ? 1.24 : 1.0, 1]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.74} flatShading />
      </mesh>
      {/* Backrest outer structural Y-frame spine */}
      <mesh position={[0, 0.8, 0.285]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[0.06, executive ? 0.56 : 0.44, 0.032]} />
        <meshStandardMaterial color="#1E242D" roughness={0.45} flatShading />
      </mesh>
      {/* Contoured Executive Headrest Pad */}
      {executive && (
        <mesh position={[0, 1.28, 0.28]} rotation={[-0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.34, 0.14, 0.075]} />
          <meshStandardMaterial color={color} roughness={0.68} flatShading />
        </mesh>
      )}
      {/* Sculpted T-Armrests */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (executive ? 0.33 : 0.295), 0.56, 0.02]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.035, 0.22, 0.045]} />
            <meshStandardMaterial color="#272D36" roughness={0.45} metalness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.11, 0.01]}>
            <boxGeometry args={[0.062, 0.036, 0.34]} />
            <meshStandardMaterial color="#1E242D" roughness={0.65} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Mid-Century Wood-Frame Synty Lounge Sofa with distinct cushions & throw pillows (Screenshot_05!).
 */
export function Sofa({
  position,
  rotationY = 0,
  width = 2.4,
  color = '#DDD6C7',
  pillowColor = '#C86D4B',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
  pillowColor?: string;
}) {
  const cushionCount = width >= 2.2 ? 3 : width >= 1.5 ? 2 : 1;
  const innerW = width - 0.24;
  const cushW = innerW / cushionCount - 0.04;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm Walnut Wooden Sled Frame & Angled Legs */}
      {[
        [-width / 2 + 0.14, 0.12, -0.35],
        [width / 2 - 0.14, 0.12, -0.35],
        [-width / 2 + 0.14, 0.12, 0.35],
        [width / 2 - 0.14, 0.12, 0.35],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.038, 0.028, 0.24, 6]} />
          <meshStandardMaterial color="#6D4830" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Wooden Plinth Base */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.09, 0.86]} />
        <meshStandardMaterial color="#7C5336" roughness={0.68} flatShading />
      </mesh>
      {/* Sculpted Wood Side Arm Frames */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (width / 2 - 0.07), 0.46, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.12, 0.38, 0.86]} />
            <meshStandardMaterial color="#6D4830" roughness={0.68} flatShading />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.14, 0.05, 0.88]} />
            <meshStandardMaterial color="#8A5E3E" roughness={0.62} flatShading />
          </mesh>
        </group>
      ))}
      {/* Wood Back Frame */}
      <mesh position={[0, 0.54, -0.38]} castShadow>
        <boxGeometry args={[width - 0.12, 0.56, 0.1]} />
        <meshStandardMaterial color="#6D4830" roughness={0.7} flatShading />
      </mesh>

      {/* Distinct Sculpted Seat & Back Cushions */}
      {Array.from({ length: cushionCount }).map((_, idx) => {
        const cx = -innerW / 2 + (idx + 0.5) * (innerW / cushionCount);
        return (
          <group key={idx} position={[cx, 0, 0]}>
            <mesh position={[0, 0.36, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[cushW, 0.17, 0.74]} />
              <meshStandardMaterial color={color} roughness={0.86} flatShading />
            </mesh>
            <mesh position={[0, 0.64, -0.22]} rotation={[-0.16, 0, 0]} castShadow>
              <boxGeometry args={[cushW, 0.42, 0.18]} />
              <meshStandardMaterial color={color} roughness={0.86} flatShading />
            </mesh>
          </group>
        );
      })}

      {/* Angled Cozy Throw Pillows on multi-seat sofas */}
      {cushionCount >= 2 && (
        <>
          <mesh position={[-innerW / 2 + 0.22, 0.56, -0.06]} rotation={[0.14, 0.4, 0.18]} castShadow>
            <boxGeometry args={[0.3, 0.28, 0.11]} />
            <meshStandardMaterial color={pillowColor} roughness={0.88} flatShading />
          </mesh>
          <mesh position={[innerW / 2 - 0.22, 0.56, -0.06]} rotation={[0.14, -0.35, -0.16]} castShadow>
            <boxGeometry args={[0.3, 0.28, 0.11]} />
            <meshStandardMaterial color="#4B6E75" roughness={0.88} flatShading />
          </mesh>
        </>
      )}
    </group>
  );
}

export function Armchair({
  position,
  rotationY = 0,
  color = '#C78548',
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}) {
  return <Sofa position={position} rotationY={rotationY} width={1.06} color={color} />;
}

/**
 * Dual-tier Synty Coffee Table topped with magazines, books, and a coffee cup (Screenshot_05!).
 */
export function CoffeeTable({
  position,
  rotationY = 0,
  width = 1.4,
  depth = 0.78,
  woodColor = '#464C56',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  woodColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main tabletop */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.06, depth]} />
        <meshStandardMaterial color={woodColor} roughness={0.62} flatShading />
      </mesh>
      {/* Lower magazine shelf */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[width - 0.18, 0.035, depth - 0.16]} />
        <meshStandardMaterial color={woodColor} roughness={0.68} flatShading />
      </mesh>
      {[
        [-width / 2 + 0.1, 0.2, -depth / 2 + 0.09],
        [width / 2 - 0.1, 0.2, -depth / 2 + 0.09],
        [-width / 2 + 0.1, 0.2, depth / 2 - 0.09],
        [width / 2 - 0.1, 0.2, depth / 2 - 0.09],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[0.055, 0.4, 0.055]} />
          <meshStandardMaterial color="#272D36" roughness={0.5} flatShading />
        </mesh>
      ))}
      {/* Lived-in Tabletop Magazines, Book Stack & Coffee Cup (Screenshot_05!) */}
      <group position={[-width * 0.22, 0.455, 0.04]} rotation={[0, 0.18, 0]}>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.22]} />
          <meshStandardMaterial color="#3B4252" roughness={0.75} flatShading />
        </mesh>
        <mesh position={[0.02, 0.042, -0.01]} rotation={[0, -0.22, 0]}>
          <boxGeometry args={[0.26, 0.024, 0.2]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.7} flatShading />
        </mesh>
      </group>
      <mesh position={[width * 0.18, 0.46, -0.05]} rotation={[0, -0.15, 0]}>
        <boxGeometry args={[0.26, 0.014, 0.34]} />
        <meshStandardMaterial color="#D6688B" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[width * 0.24, 0.474, 0.06]} rotation={[0, 0.28, 0]}>
        <boxGeometry args={[0.24, 0.012, 0.31]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.65} flatShading />
      </mesh>
      <TakeawayCoffeeCup position={[-0.04, 0.45, -0.18]} cupColor="#B84A39" scale={0.9} />
    </group>
  );
}

/**
 * Richly Populated Synty Bookshelf with varied tilted/stacked books, golden trophies,
 * Rubik's cube, and mini tabletop plant (Screenshot_09 & Screenshot_11!).
 */
export function Bookshelf({
  position,
  rotationY = 0,
  width = 2.0,
  height = 2.1,
  woodColor = '#8E6A49',
  showTrophies = true,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  woodColor?: string;
  showTrophies?: boolean;
}) {
  const geos = useMemo(() => getPolygonPropGeometries(), []);
  const bookPalette = ['#4E7A9C', '#B85A4B', '#5E8A63', '#C49A4A', '#5D5C8A', '#8C624A', '#3B4252'];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Back panel + side walls + beveled crown */}
      <mesh position={[0, height / 2, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.05]} />
        <meshStandardMaterial color="#75553A" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[-width / 2 + 0.04, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.4]} />
        <meshStandardMaterial color={woodColor} roughness={0.74} flatShading />
      </mesh>
      <mesh position={[width / 2 - 0.04, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.4]} />
        <meshStandardMaterial color={woodColor} roughness={0.74} flatShading />
      </mesh>
      <mesh position={[0, height + 0.02, 0.01]} castShadow>
        <boxGeometry args={[width + 0.08, 0.06, 0.44]} />
        <meshStandardMaterial color={woodColor} roughness={0.7} flatShading />
      </mesh>

      {/* Shelves with varied leaning & stacked books */}
      {[0.08, 0.56, 1.06, 1.56].map((sy, sIdx) => (
        <group key={sIdx}>
          <mesh position={[0, sy, 0]}>
            <boxGeometry args={[width - 0.08, 0.055, 0.38]} />
            <meshStandardMaterial color={woodColor} roughness={0.74} flatShading />
          </mesh>
          {/* Left group of upright + leaning books */}
          {Array.from({ length: 6 }).map((_, b) => {
            const bw = 0.055 + ((sIdx + b) % 3) * 0.014;
            const bh = 0.24 + ((sIdx * 2 + b) % 4) * 0.032;
            const bx = -width / 2 + 0.18 + b * 0.115;
            const tilt = b === 5 ? -0.24 : 0;
            return (
              <mesh
                key={b}
                position={[bx + (tilt ? 0.04 : 0), sy + 0.03 + bh / 2, 0.01]}
                rotation={[0, 0, tilt]}
              >
                <boxGeometry args={[bw, bh, 0.24]} />
                <meshStandardMaterial
                  color={bookPalette[(sIdx * 3 + b) % bookPalette.length]}
                  roughness={0.72}
                  flatShading
                />
              </mesh>
            );
          })}
          {/* Right horizontal book stack */}
          <group position={[width * 0.22, sy + 0.03, 0.02]}>
            <mesh position={[0, 0.028, 0]}>
              <boxGeometry args={[0.32, 0.052, 0.24]} />
              <meshStandardMaterial color={bookPalette[(sIdx + 1) % bookPalette.length]} roughness={0.72} flatShading />
            </mesh>
            <mesh position={[-0.01, 0.078, 0.01]} rotation={[0, 0.12, 0]}>
              <boxGeometry args={[0.28, 0.045, 0.22]} />
              <meshStandardMaterial color="#E2E8F0" roughness={0.74} flatShading />
            </mesh>
            <mesh position={[0.01, 0.12, -0.01]} rotation={[0, -0.08, 0]}>
              <boxGeometry args={[0.24, 0.04, 0.2]} />
              <meshStandardMaterial color={bookPalette[(sIdx + 4) % bookPalette.length]} roughness={0.72} flatShading />
            </mesh>
          </group>
        </group>
      ))}

      {/* Golden Faceted Trophies, Rubik's Cube & Mini Planter on Top Shelf (Screenshot_09!) */}
      {showTrophies && (
        <group position={[0, height + 0.05, 0]}>
          <group position={[-width * 0.28, 0, 0]}>
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[0.14, 0.08, 0.14]} />
              <meshStandardMaterial color="#4A3222" roughness={0.65} flatShading />
            </mesh>
            <mesh geometry={geos.trophyCup} position={[0, 0.08, 0]} castShadow>
              <meshStandardMaterial color="#D4A438" metalness={0.68} roughness={0.28} flatShading />
            </mesh>
          </group>
          <group position={[-width * 0.05, 0, 0]} scale={[0.78, 0.78, 0.78]}>
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[0.14, 0.08, 0.14]} />
              <meshStandardMaterial color="#4A3222" roughness={0.65} flatShading />
            </mesh>
            <mesh geometry={geos.trophyCup} position={[0, 0.08, 0]} castShadow>
              <meshStandardMaterial color="#C89B35" metalness={0.68} roughness={0.28} flatShading />
            </mesh>
          </group>
          {/* Mini desk potted green plant */}
          <group position={[width * 0.26, 0, 0]} scale={[0.38, 0.38, 0.38]}>
            <mesh geometry={geos.planterPot}>
              <meshStandardMaterial color="#ECEEF2" roughness={0.7} flatShading />
            </mesh>
            {[0, 1.5, 3.0, 4.5].map((a, i) => (
              <mesh key={i} position={[0, 0.42, 0]} rotation={[0.2, a, 0]} geometry={geos.snakeLeaf}>
                <meshStandardMaterial color="#5E9452" roughness={0.75} flatShading />
              </mesh>
            ))}
          </group>
        </group>
      )}
    </group>
  );
}

/**
 * Modern 3-Drawer Filing & Storage Cabinet topped with Globe, Cactus Lamp, or Files (Screenshot_11!).
 */
export function StorageCabinet({
  position,
  rotationY = 0,
  width = 1.6,
  color = '#CBD2DA',
  topDecor = 'globe',
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
  topDecor?: 'globe' | 'cactus' | 'files' | 'none';
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.96, 0.52]} />
        <meshStandardMaterial color={color} roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 0.985, 0]} castShadow>
        <boxGeometry args={[width + 0.06, 0.05, 0.56]} />
        <meshStandardMaterial color="#A87E56" roughness={0.66} flatShading />
      </mesh>
      {/* Recessed 3-Drawer Fronts & Metallic Pulls */}
      {[0.2, 0.5, 0.8].map((dy, r) =>
        [-width * 0.24, width * 0.24].map((dx, c) => (
          <group key={`${r}-${c}`} position={[dx, dy, 0.265]}>
            <mesh>
              <boxGeometry args={[width * 0.44, 0.24, 0.02]} />
              <meshStandardMaterial color={color} roughness={0.55} flatShading />
            </mesh>
            <mesh position={[0, 0.04, 0.02]}>
              <boxGeometry args={[0.16, 0.024, 0.024]} />
              <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.3} />
            </mesh>
          </group>
        )),
      )}
      {/* Lived-in Tabletop Decor */}
      {topDecor === 'globe' && (
        <>
          <FacetedGlobe position={[width * 0.24, 1.01, 0]} />
          <TakeawayCoffeeCup position={[-width * 0.22, 1.01, 0.08]} cupColor="#C78538" />
        </>
      )}
      {topDecor === 'cactus' && (
        <>
          <NeonCactusLamp position={[width * 0.25, 1.01, 0]} />
          <PenCup position={[-width * 0.2, 1.01, 0.05]} />
        </>
      )}
      {topDecor === 'files' && (
        <group position={[0, 1.01, 0]}>
          <mesh position={[-width * 0.18, 0.04, 0]} rotation={[0, 0.14, 0]}>
            <boxGeometry args={[0.34, 0.08, 0.26]} />
            <meshStandardMaterial color="#D6B585" roughness={0.82} flatShading />
          </mesh>
          <TakeawayCoffeeCup position={[width * 0.24, 0, 0.04]} cupColor="#3B6E8C" />
        </group>
      )}
    </group>
  );
}

/**
 * Upgraded Synty Conference Table with Open Laptops, Spider Phone & Folders (Screenshot_01!).
 */
export function ConferenceTable({
  position,
  rotationY = 0,
  length = 5.4,
  width = 1.8,
  seatsPerSide = 4,
  woodColor = '#9E7550',
  chairColor = '#3E5363',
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
      {/* Sculpted Beveled Tabletop */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.08, width]} />
        <meshStandardMaterial color={woodColor} roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <boxGeometry args={[length - 0.16, 0.04, width - 0.16]} />
        <meshStandardMaterial color="#2D3440" roughness={0.5} flatShading />
      </mesh>
      {/* Recessed Center Aluminum Power Hub */}
      <mesh position={[0, 0.806, 0]}>
        <boxGeometry args={[length * 0.56, 0.014, 0.22]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.35} flatShading />
      </mesh>
      {/* Angled Steel Architectural Pedestals */}
      {[-length * 0.34, length * 0.34].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.18, 0.7, width * 0.58]} />
            <meshStandardMaterial color="#2C333E" roughness={0.48} metalness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.42, 0.05, width * 0.72]} />
            <meshStandardMaterial color="#1F242D" roughness={0.45} metalness={0.4} flatShading />
          </mesh>
        </group>
      ))}
      {/* Lived-in Meeting Clutter (open laptops, conference spider phone, folders, coffee!) */}
      <MeetingTableClutter y={0.8} length={length} />

      {/* Wheeled Synty Office Chairs around all sides */}
      {Array.from({ length: seatsPerSide }).map((_, idx) => {
        const cx =
          seatsPerSide === 1
            ? 0
            : -length * 0.38 + (idx * (length * 0.76)) / (seatsPerSide - 1);
        return (
          <group key={idx}>
            <OfficeChair
              position={[cx, 0, -width / 2 - 0.52]}
              rotationY={Math.PI + (idx % 2 === 0 ? 0.08 : -0.06)}
              color={chairColor}
            />
            <OfficeChair
              position={[cx, 0, width / 2 + 0.52]}
              rotationY={idx % 2 === 0 ? -0.06 : 0.08}
              color={chairColor}
            />
          </group>
        );
      })}
      <OfficeChair position={[-length / 2 - 0.56, 0, 0]} rotationY={-Math.PI / 2} color={chairColor} />
      <OfficeChair position={[length / 2 + 0.56, 0, 0]} rotationY={Math.PI / 2} color={chairColor} />
    </group>
  );
}

export function RoundMeetingTable({
  position,
  radius = 1.05,
  woodColor = '#A87E56',
  chairColor = '#3E5E63',
}: {
  position: [number, number, number];
  radius?: number;
  woodColor?: string;
  chairColor?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.28, 0.72, 8]} />
        <meshStandardMaterial color="#2D3440" roughness={0.48} metalness={0.35} flatShading />
      </mesh>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.98, 0.08, 12]} />
        <meshStandardMaterial color={woodColor} roughness={0.62} flatShading />
      </mesh>
      {/* Tabletop notebooks & coffee mugs */}
      <TakeawayCoffeeCup position={[-0.36, 0.8, 0.28]} cupColor="#B84A39" />
      <TakeawayCoffeeCup position={[0.4, 0.8, -0.25]} cupColor="#2F6B6F" />
      <mesh position={[0.06, 0.81, 0.05]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.3, 0.018, 0.22]} />
        <meshStandardMaterial color="#D6B585" roughness={0.82} flatShading />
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
  chairColors = ['#C26D4A', '#6B8E5E', '#4F6D8A', '#C89B46'],
}: {
  position: [number, number, number];
  chairColors?: [string, string, string, string];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.065, 1.04]} />
        <meshStandardMaterial color="#D6B58C" roughness={0.64} flatShading />
      </mesh>
      {[
        [-0.64, 0.36, -0.4],
        [0.64, 0.36, -0.4],
        [-0.64, 0.36, 0.4],
        [0.64, 0.36, 0.4],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.036, 0.028, 0.72, 6]} />
          <meshStandardMaterial color="#2D3440" roughness={0.5} flatShading />
        </mesh>
      ))}
      {/* Cafe lunch tray & takeaway coffee cups on tabletop */}
      <mesh position={[-0.3, 0.79, -0.14]} rotation={[0, 0.12, 0]}>
        <boxGeometry args={[0.42, 0.016, 0.3]} />
        <meshStandardMaterial color="#3B4252" roughness={0.6} flatShading />
      </mesh>
      <TakeawayCoffeeCup position={[0.38, 0.785, 0.14]} cupColor="#B84A39" scale={0.92} />
      <TakeawayCoffeeCup position={[-0.18, 0.8, -0.12]} cupColor="#3E6B6B" scale={0.88} />

      {[
        { p: [-0.42, 0, -0.76] as [number, number, number], r: Math.PI + 0.06 },
        { p: [0.42, 0, -0.76] as [number, number, number], r: Math.PI - 0.08 },
        { p: [-0.42, 0, 0.76] as [number, number, number], r: -0.05 },
        { p: [0.42, 0, 0.76] as [number, number, number], r: 0.1 },
      ].map((c, idx) => (
        <group key={idx} position={c.p} rotation={[0, c.r, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.44, 0.06, 0.42]} />
            <meshStandardMaterial color={chairColors[idx]} roughness={0.78} flatShading />
          </mesh>
          <mesh position={[0, 0.72, 0.19]} rotation={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.44, 0.055]} />
            <meshStandardMaterial color={chairColors[idx]} roughness={0.78} flatShading />
          </mesh>
          {[
            [-0.17, 0.21, -0.16],
            [0.17, 0.21, -0.16],
            [-0.17, 0.21, 0.16],
            [0.17, 0.21, 0.16],
          ].map(([lx, ly, lz], li) => (
            <mesh key={li} position={[lx, ly, lz]}>
              <cylinderGeometry args={[0.018, 0.015, 0.42, 5]} />
              <meshStandardMaterial color="#374151" flatShading />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function DiningBooth({
  position,
  rotationY = 0,
  seatColor = '#B35D3E',
}: {
  position: [number, number, number];
  rotationY?: number;
  seatColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.07, 0.88]} />
        <meshStandardMaterial color="#A87E56" roughness={0.64} flatShading />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.16, 0.72, 0.5]} />
        <meshStandardMaterial color="#2D3440" flatShading />
      </mesh>
      <TakeawayCoffeeCup position={[0.32, 0.78, 0.1]} cupColor="#2F6B6F" />
      <TakeawayCoffeeCup position={[-0.28, 0.78, -0.12]} cupColor="#C78538" />
      {[-0.86, 0.86].map((z, idx) => (
        <group key={idx} position={[0, 0, z]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[1.48, 0.42, 0.54]} />
            <meshStandardMaterial color="#5C3D28" roughness={0.75} flatShading />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[1.44, 0.1, 0.5]} />
            <meshStandardMaterial color={seatColor} roughness={0.82} flatShading />
          </mesh>
          <mesh position={[0, 0.74, idx === 0 ? -0.2 : 0.2]} castShadow>
            <boxGeometry args={[1.46, 0.54, 0.14]} />
            <meshStandardMaterial color={seatColor} roughness={0.82} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Detailed Synty Blue-Jug Office Water Cooler with spigots & cup sleeve (Screenshot_05 & Screenshot_04!).
 */
export function WaterCooler({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.42, 0.92, 0.42]} />
        <meshStandardMaterial color="#ECEEF2" roughness={0.5} flatShading />
      </mesh>
      {/* Drip recess */}
      <mesh position={[0, 0.66, 0.18]}>
        <boxGeometry args={[0.26, 0.22, 0.08]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.5} flatShading />
      </mesh>
      {/* Red & blue hot/cold tap spigots */}
      <mesh position={[-0.06, 0.74, 0.22]}>
        <boxGeometry args={[0.035, 0.045, 0.04]} />
        <meshStandardMaterial color="#DC2626" flatShading />
      </mesh>
      <mesh position={[0.06, 0.74, 0.22]}>
        <boxGeometry args={[0.035, 0.045, 0.04]} />
        <meshStandardMaterial color="#2563EB" flatShading />
      </mesh>
      {/* Translucent blue water jug with ribs */}
      <mesh position={[0, 1.18, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.48, 8]} />
        <meshStandardMaterial
          color="#7DD3FC"
          transparent
          opacity={0.78}
          roughness={0.18}
          flatShading
        />
      </mesh>
      <mesh position={[0, 1.44, 0]}>
        <cylinderGeometry args={[0.11, 0.16, 0.08, 8]} />
        <meshStandardMaterial color="#38BDF8" transparent opacity={0.8} flatShading />
      </mesh>
    </group>
  );
}

export function RestroomInterior({ centerX }: { centerX: number }) {
  return (
    <group position={[centerX, 0, -12.0]}>
      {[-0.7, 0.7].map((sx, idx) => (
        <group key={idx} position={[sx, 0, -1.7]}>
          <mesh position={[0, 1.05, 0.95]}>
            <boxGeometry args={[1.25, 2.0, 0.06]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.62} flatShading />
          </mesh>
          <mesh position={[-0.65, 1.05, 0]}>
            <boxGeometry args={[0.06, 2.0, 1.9]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.62} flatShading />
          </mesh>
          <mesh position={[0, 0.22, -0.55]}>
            <cylinderGeometry args={[0.2, 0.16, 0.42, 8]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} flatShading />
          </mesh>
          <mesh position={[0, 0.56, -0.78]}>
            <boxGeometry args={[0.38, 0.44, 0.18]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} flatShading />
          </mesh>
        </group>
      ))}
      <group position={[1.05, 0, 1.1]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.62, 0.84, 2.1]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.5} flatShading />
        </mesh>
        {[-0.5, 0.5].map((sz, i) => (
          <group key={i} position={[-0.02, 0.85, sz]}>
            <mesh>
              <cylinderGeometry args={[0.2, 0.18, 0.05, 8]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.2} flatShading />
            </mesh>
            <mesh position={[0.16, 0.08, 0]}>
              <boxGeometry args={[0.12, 0.14, 0.04]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        ))}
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
 * Upgraded Synty POLYGON Detailed Workstation (Screenshot_11 & Screenshot_09!):
 * - Reception: slatted wood & stone front counter + dual screen + brochure holder + phone + mug
 * - Executive CEO Desk: grand walnut L-desk + Newton's Cradle + Mini Shuttle + coffee + laptop + guest chairs
 * - Department Desks: steel-frame oak desks + angled multi-monitors + keyboard/mousepad + RGB AI PC Tower +
 *   lived-in DeskClutterSet (lamp, coffee cup, pen holder, folders, smartphone) + TrashCanWithPapers + 5-spoke chair!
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
                : 'pie-chart';

  const screenTex = useMemo(() => getScreenTexture(screenTheme), [screenTheme]);
  const secondaryTex = useMemo(() => getScreenTexture('code'), []);

  const variantSeed = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < workstation.id.length; i += 1) sum += workstation.id.charCodeAt(i);
    return sum;
  }, [workstation.id]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(workstation.id);
  };

  // Sophisticated desaturated Synty office chair palette
  const chairColors: Record<Workstation['kind'], string> = {
    standard: '#4A5568',
    dev: '#3F4B5E',
    editing: '#5C4759',
    operations: '#2F4858',
    assistant: '#38615C',
    executive: '#583A28',
    reception: '#B86A38',
  };

  // Warm Slatted-Wood & Stone Reception Counter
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
        {/* Architectural Hollow-Back Stone & Oak Reception Counter (open rear workspace!) */}
        {/* Front stone modesty wall (Z: -0.46 .. -0.22) */}
        <mesh position={[0, 0.56, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.12, 0.24]} />
          <meshStandardMaterial color="#F1EFEA" roughness={0.6} flatShading />
        </mesh>
        {/* Left & Right stone side cheek returns (Z: -0.36 .. +0.62) */}
        <mesh position={[-1.78, 0.56, 0.13]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 1.12, 0.98]} />
          <meshStandardMaterial color="#F1EFEA" roughness={0.6} flatShading />
        </mesh>
        <mesh position={[1.78, 0.56, 0.13]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 1.12, 0.98]} />
          <meshStandardMaterial color="#F1EFEA" roughness={0.6} flatShading />
        </mesh>
        {/* Warm vertical oak architectural slats across front face */}
        {Array.from({ length: 15 }).map((_, i) => (
          <mesh key={i} position={[-1.68 + i * 0.24, 0.56, -0.475]} castShadow>
            <boxGeometry args={[0.1, 0.96, 0.04]} />
            <meshStandardMaterial color="#A87A51" roughness={0.68} flatShading />
          </mesh>
        ))}
        {/* Oak Transaction Counter Ledge along top front */}
        <mesh position={[0, 1.155, -0.32]} castShadow>
          <boxGeometry args={[3.94, 0.08, 0.42]} />
          <meshStandardMaterial color="#9C6F48" roughness={0.62} flatShading />
        </mesh>
        {/* Warm Brushed Brass Center Plaque */}
        <mesh position={[0, 0.64, -0.505]}>
          <boxGeometry args={[1.95, 0.22, 0.035]} />
          <meshStandardMaterial color="#D49B38" metalness={0.55} roughness={0.35} flatShading />
        </mesh>
        {/* Spacious Inner Oak Work Surface (Y top = 0.80, Z: -0.22 .. +0.60, completely clear legroom below!) */}
        <mesh position={[0, 0.765, 0.19]} castShadow receiveShadow>
          <boxGeometry args={[3.34, 0.07, 0.82]} />
          <meshStandardMaterial color="#D5B692" roughness={0.64} flatShading />
        </mesh>
        {/* Receptionist Monitor on Stand, Keyboard, Mouse, Desk Phone, Pen Cup & Coffee — cleanly ON TOP of desk! */}
        <group position={[-0.24, 0.8, 0.02]}>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.24, 0.03, 0.18]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[0, 0.16, -0.02]}>
            <boxGeometry args={[0.055, 0.28, 0.05]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0, 0.36, 0.01]} castShadow>
            <boxGeometry args={[0.76, 0.44, 0.045]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0, 0.36, 0.036]}>
            <planeGeometry args={[0.7, 0.38]} />
            <meshStandardMaterial
              map={screenTex}
              emissiveMap={screenTex}
              emissive="#FFFFFF"
              emissiveIntensity={0.28}
            />
          </mesh>
        </group>
        {/* Secondary Compact Side Monitor angled gently toward Receptionist */}
        <group position={[0.46, 0.8, 0.08]} rotation={[0, -0.24, 0]}>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.2, 0.03, 0.15]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[0, 0.15, -0.02]}>
            <boxGeometry args={[0.05, 0.26, 0.045]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0, 0.33, 0.01]} castShadow>
            <boxGeometry args={[0.56, 0.36, 0.04]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0, 0.33, 0.033]}>
            <planeGeometry args={[0.5, 0.3]} />
            <meshStandardMaterial
              map={secondaryTex}
              emissiveMap={secondaryTex}
              emissive="#FFFFFF"
              emissiveIntensity={0.24}
            />
          </mesh>
        </group>
        {/* Keyboard & Mouse cleanly positioned in front of monitor */}
        <mesh position={[-0.14, 0.812, 0.36]}>
          <boxGeometry args={[0.46, 0.022, 0.16]} />
          <meshStandardMaterial color="#272D36" flatShading />
        </mesh>
        <mesh position={[0.22, 0.812, 0.37]}>
          <boxGeometry args={[0.07, 0.022, 0.11]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
        {/* Office Desk Phone + Pen Mug + Coffee Cup cleanly on top of oak desktop */}
        <mesh position={[-0.95, 0.84, 0.22]} rotation={[0.18, 0.25, 0]} castShadow>
          <boxGeometry args={[0.22, 0.08, 0.2]} />
          <meshStandardMaterial color="#2D3440" flatShading />
        </mesh>
        <PenCup position={[0.98, 0.8, 0.22]} />
        <TakeawayCoffeeCup position={[0.74, 0.8, 0.38]} cupColor="#2F6B6F" />
        {/* Visitor Brochure Display on front transaction ledge */}
        <mesh position={[1.38, 1.28, -0.32]} rotation={[-0.2, -0.2, 0]}>
          <boxGeometry args={[0.24, 0.22, 0.08]} />
          <meshStandardMaterial color="#E2E8F0" flatShading />
        </mesh>
        <OfficeChair position={[0, 0, 1.0]} rotationY={0} color={chairColors.reception} />
      </group>
    );
  }

  // Grand Walnut L-Shaped CEO Executive Desk (Screenshot_09!)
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
        {/* Primary Sculpted Walnut Desktop + Leather Desk Blotter */}
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.24, 0.1, 1.38]} />
          <meshStandardMaterial color="#6D4830" roughness={0.52} flatShading />
        </mesh>
        <mesh position={[0, 0.835, 0.24]}>
          <boxGeometry args={[1.15, 0.012, 0.56]} />
          <meshStandardMaterial color="#272D36" roughness={0.78} flatShading />
        </mesh>
        {/* Return wing (L-shape) */}
        <mesh position={[1.25, 0.78, 1.1]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.1, 1.45]} />
          <meshStandardMaterial color="#6D4830" roughness={0.52} flatShading />
        </mesh>
        {/* Paneled Walnut Pedestals + Recessed Modesty Front */}
        <mesh position={[-1.3, 0.37, 0]} castShadow>
          <boxGeometry args={[0.52, 0.74, 1.2]} />
          <meshStandardMaterial color="#583924" roughness={0.62} flatShading />
        </mesh>
        <mesh position={[1.25, 0.37, 1.35]} castShadow>
          <boxGeometry args={[0.68, 0.74, 0.82]} />
          <meshStandardMaterial color="#583924" roughness={0.62} flatShading />
        </mesh>
        <mesh position={[0, 0.42, -0.58]}>
          <boxGeometry args={[2.5, 0.64, 0.08]} />
          <meshStandardMaterial color="#4A2F1D" roughness={0.65} flatShading />
        </mesh>
        {/* Brass recessed trim on front modesty panel */}
        <mesh position={[0, 0.42, -0.63]}>
          <boxGeometry args={[2.1, 0.44, 0.025]} />
          <meshStandardMaterial color="#5E3C26" roughness={0.6} flatShading />
        </mesh>

        {/* Executive Triple Monitors */}
        {[-0.86, 0, 0.86].map((mx, i) => (
          <group
            key={i}
            position={[mx, 0.83, -0.26 + Math.abs(mx) * 0.12]}
            rotation={[0, i === 0 ? 0.25 : i === 2 ? -0.25 : 0, 0]}
          >
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.06, 0.34, 0.06]} />
              <meshStandardMaterial color="#1E242D" flatShading />
            </mesh>
            <mesh position={[0, 0.44, 0.02]} castShadow>
              <boxGeometry args={[0.84, 0.48, 0.045]} />
              <meshStandardMaterial color="#1E242D" flatShading />
            </mesh>
            <mesh position={[0, 0.44, 0.048]}>
              <planeGeometry args={[0.78, 0.42]} />
              <meshStandardMaterial
                map={i === 1 ? screenTex : secondaryTex}
                emissiveMap={i === 1 ? screenTex : secondaryTex}
                emissive="#FFFFFF"
                emissiveIntensity={0.35}
              />
            </mesh>
          </group>
        ))}

        {/* ICONIC CEO DESK PROPS FROM SCREENSHOT_09: Newton's Cradle, Mini Shuttle, Coffee Cup, Pen Mug, Laptop! */}
        <NewtonsCradle position={[-1.18, 0.83, 0.34]} rotationY={0.28} />
        <MiniShuttleModel position={[1.15, 0.83, 0.24]} rotationY={-0.38} />
        <TakeawayCoffeeCup position={[-0.68, 0.83, 0.36]} cupColor="#B84A39" />
        <PenCup position={[-0.88, 0.83, 0.44]} cupColor="#F1F5F9" />
        {/* Keyboard & Mouse */}
        <mesh position={[0, 0.848, 0.22]}>
          <boxGeometry args={[0.48, 0.02, 0.17]} />
          <meshStandardMaterial color="#1E242D" flatShading />
        </mesh>
        <mesh position={[0.38, 0.846, 0.24]}>
          <boxGeometry args={[0.075, 0.022, 0.11]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
        {/* Sleek Open Laptop on L-Wing */}
        <group position={[1.22, 0.84, 0.92]} rotation={[0, -0.8, 0]}>
          <mesh>
            <boxGeometry args={[0.42, 0.02, 0.3]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.3} flatShading />
          </mesh>
          <mesh position={[0, 0.14, -0.14]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.42, 0.28, 0.02]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.3} flatShading />
          </mesh>
        </group>

        <TrashCanWithPapers position={[-1.78, 0, 0.36]} />
        <OfficeChair position={[0, 0, 1.05]} rotationY={0} color={chairColors.executive} executive />
      </group>
    );
  }

  // Modular Synty POLYGON Department Workstation (Screenshot_11!)
  const deskWidth = workstation.kind === 'operations' ? 2.8 : 2.35;
  const desktopColor =
    workstation.kind === 'operations'
      ? '#374151'
      : workstation.kind === 'assistant'
        ? '#DECBB3'
        : '#D1B38D';
  const pcGlowColor =
    workstation.kind === 'dev'
      ? '#38BDF8'
      : workstation.kind === 'editing'
        ? '#EC4899'
        : workstation.kind === 'operations'
          ? '#22C55E'
          : '#F59E0B';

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

      {/* Beveled Tabletop + Steel Modesty Apron */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[deskWidth, 0.075, 1.14]} />
        <meshStandardMaterial color={desktopColor} roughness={0.62} flatShading />
      </mesh>
      <mesh position={[0, 0.62, -0.44]}>
        <boxGeometry args={[deskWidth - 0.34, 0.24, 0.04]} />
        <meshStandardMaterial color="#2D3440" roughness={0.55} flatShading />
      </mesh>

      {/* Gunmetal Steel Frame Legs + Under-Desk Drawer Pedestal */}
      {[-deskWidth / 2 + 0.1, deskWidth / 2 - 0.1].map((lx, i) => (
        <group key={i} position={[lx, 0, 0]}>
          <mesh position={[0, 0.37, -0.44]}>
            <boxGeometry args={[0.055, 0.74, 0.055]} />
            <meshStandardMaterial color="#2B313C" roughness={0.48} metalness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.37, 0.44]}>
            <boxGeometry args={[0.055, 0.74, 0.055]} />
            <meshStandardMaterial color="#2B313C" roughness={0.48} metalness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.055, 0.045, 0.94]} />
            <meshStandardMaterial color="#2B313C" roughness={0.48} metalness={0.35} flatShading />
          </mesh>
        </group>
      ))}
      {/* Right Rolling Drawer Pedestal */}
      <mesh position={[deskWidth / 2 - 0.36, 0.34, 0.04]} castShadow>
        <boxGeometry args={[0.42, 0.66, 0.76]} />
        <meshStandardMaterial color="#374151" roughness={0.55} flatShading />
      </mesh>

      {/* RGB AI Compute PC Tower + Faceted Trash Can + Aluminum Briefcase / Book Pile (Screenshot_11!) */}
      <RgbPcTower position={[-deskWidth / 2 + 0.34, 0, -0.08]} glowColor={pcGlowColor} />
      <TrashCanWithPapers position={[deskWidth / 2 + 0.28, 0, 0.18]} />
      {variantSeed % 2 === 0 ? (
        <BriefcaseProp position={[-deskWidth / 2 - 0.16, 0, 0.24]} rotationY={1.38} />
      ) : (
        <FloorBookPile position={[-deskWidth / 2 - 0.22, 0, 0.22]} rotationY={0.35} />
      )}

      {/* Angled Dual Thin-Bezel Monitors + V-Stands */}
      {[-0.44, 0.44].map((mx, idx) => (
        <group
          key={idx}
          position={[mx, 0.8, -0.26]}
          rotation={[0, idx === 0 ? 0.14 : -0.14, 0]}
        >
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.24, 0.022, 0.18]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[0, 0.18, -0.02]}>
            <boxGeometry args={[0.055, 0.32, 0.045]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[0, 0.42, 0.02]} castShadow>
            <boxGeometry args={[0.8, 0.46, 0.04]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0, 0.42, 0.044]}>
            <planeGeometry args={[0.74, 0.4]} />
            <meshStandardMaterial
              map={idx === 0 ? screenTex : secondaryTex}
              emissiveMap={idx === 0 ? screenTex : secondaryTex}
              emissive="#FFFFFF"
              emissiveIntensity={0.32}
            />
          </mesh>
        </group>
      ))}

      {/* Dark Desk Mat + Mechanical Keyboard + Mouse + Colorful Rubik's Cube */}
      <mesh position={[0, 0.802, 0.22]}>
        <boxGeometry args={[0.82, 0.008, 0.34]} />
        <meshStandardMaterial color="#1F242D" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[-0.08, 0.816, 0.22]}>
        <boxGeometry args={[0.46, 0.02, 0.15]} />
        <meshStandardMaterial color="#334155" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0.26, 0.815, 0.23]}>
        <boxGeometry args={[0.068, 0.02, 0.1]} />
        <meshStandardMaterial color="#475569" roughness={0.45} flatShading />
      </mesh>
      {/* Cute low-poly Rubik's cube & coffee coaster */}
      <mesh position={[-0.56, 0.832, -0.02]} rotation={[0, 0.42, 0]}>
        <boxGeometry args={[0.068, 0.068, 0.068]} />
        <meshStandardMaterial color={variantSeed % 2 === 0 ? '#EAB308' : '#38BDF8'} flatShading />
      </mesh>

      {/* Studio Speakers & Tilted Drawing Tablet on Content Editing Desks (Screenshot_11!) */}
      {workstation.kind === 'editing' && (
        <>
          {[-0.98, 0.98].map((sx, i) => (
            <mesh key={i} position={[sx, 0.95, -0.22]} castShadow>
              <boxGeometry args={[0.18, 0.3, 0.22]} />
              <meshStandardMaterial color="#1E242D" roughness={0.45} flatShading />
            </mesh>
          ))}
          <mesh position={[0.58, 0.89, 0.14]} rotation={[-0.55, -0.32, 0]} castShadow>
            <boxGeometry args={[0.38, 0.24, 0.022]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
        </>
      )}

      {/* Lived-in Desk Storytelling Clutter (Lamp, Coffee Cup, Pen Holder, Folders, Phone!) */}
      <DeskClutterSet y={0.798} variant={variantSeed} />

      {/* Upgraded 5-Spoke Faceted Ergonomic Office Chair */}
      <OfficeChair position={[0, 0, 0.84]} rotationY={0} color={chairColors[workstation.kind]} />
    </group>
  );
}
