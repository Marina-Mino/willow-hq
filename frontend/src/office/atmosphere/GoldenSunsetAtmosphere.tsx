import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorNumber, FloorViewMode } from '../../agents/types';
import { getFloorY } from '../blueprint';

export type LightingMood = 'sunset' | 'daylight';

interface GoldenSunsetAtmosphereProps {
  mood: LightingMood;
  activeFloorView: FloorViewMode;
}

let cachedSkyTexture: THREE.CanvasTexture | null = null;
let cachedShaftTexture: THREE.CanvasTexture | null = null;
let cachedFloorPatchTexture: THREE.CanvasTexture | null = null;
let cachedMoteTexture: THREE.CanvasTexture | null = null;

function getSunsetSkyTexture(): THREE.CanvasTexture {
  if (cachedSkyTexture) return cachedSkyTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Richer, deeper golden-hour sunset sky dome for stronger outdoor atmosphere
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#497BB8');
    grad.addColorStop(0.24, '#84ABD4');
    grad.addColorStop(0.42, '#EEB87B');
    grad.addColorStop(0.52, '#F7A952');
    grad.addColorStop(0.61, '#FFD482');
    grad.addColorStop(1.0, '#DEAE72');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Radiant low golden sunset orb & atmospheric corona aligned with key directional sun
    const sunX = 334;
    const sunY = 242;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 152);
    halo.addColorStop(0.0, 'rgba(255, 253, 232, 1.0)');
    halo.addColorStop(0.16, 'rgba(255, 226, 146, 0.88)');
    halo.addColorStop(0.45, 'rgba(255, 178, 82, 0.44)');
    halo.addColorStop(1.0, 'rgba(255, 168, 72, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSkyTexture = tex;
  return tex;
}

/**
 * Procedural piercing golden god-ray shafts split by crisp window-pane mullions
 * with bright honey-gold cores and seamless soft outer falloff.
 */
function getSunbeamShaftTexture(): THREE.CanvasTexture {
  if (cachedShaftTexture) return cachedShaftTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    // 4 vivid mullion-separated golden light ribbons (inspired by golden-light-dance-stockcake.jpg)
    const ribbons = [
      { cx: 44, halfW: 26, peak: 0.6 },
      { cx: 100, halfW: 28, peak: 0.7 },
      { cx: 156, halfW: 28, peak: 0.7 },
      { cx: 212, halfW: 26, peak: 0.58 },
    ];

    for (const r of ribbons) {
      const hGrad = ctx.createLinearGradient(r.cx - r.halfW, 0, r.cx + r.halfW, 0);
      hGrad.addColorStop(0.0, 'rgba(255, 198, 92, 0.0)');
      hGrad.addColorStop(0.24, `rgba(255, 214, 114, ${r.peak * 0.82})`);
      hGrad.addColorStop(0.5, `rgba(255, 244, 192, ${r.peak})`);
      hGrad.addColorStop(0.76, `rgba(255, 214, 114, ${r.peak * 0.82})`);
      hGrad.addColorStop(1.0, 'rgba(255, 198, 92, 0.0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(r.cx - r.halfW, 0, r.halfW * 2, 256);
    }

    // Bright near the window glass (top), piercing cleanly deep into the office before feathering out
    ctx.globalCompositeOperation = 'destination-in';
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    vGrad.addColorStop(0.08, 'rgba(255,255,255,1.0)');
    vGrad.addColorStop(0.48, 'rgba(255,255,255,0.74)');
    vGrad.addColorStop(0.82, 'rgba(255,255,255,0.24)');
    vGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedShaftTexture = tex;
  return tex;
}

/**
 * Crisp luminous golden window-pane floor light pool evoking sunlit wooden interiors.
 */
function getFloorSunPatchTexture(): THREE.CanvasTexture {
  if (cachedFloorPatchTexture) return cachedFloorPatchTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.filter = 'blur(4.5px)';

    // Sharp 3x2 golden window-pane rectangles separated by unmistakable mullion shadow bars
    const cols = [20, 94, 168];
    const rows = [18, 130];
    for (let r = 0; r < rows.length; r += 1) {
      const alpha = r === 0 ? 0.78 : 0.48;
      for (let c = 0; c < cols.length; c += 1) {
        const g = ctx.createLinearGradient(0, rows[r], 0, rows[r] + 96);
        g.addColorStop(0.0, `rgba(255, 242, 180, ${alpha})`);
        g.addColorStop(1.0, `rgba(255, 200, 96, ${alpha * 0.72})`);
        ctx.fillStyle = g;
        ctx.fillRect(cols[c], rows[r], 62, 96);
      }
    }
    ctx.filter = 'none';

    ctx.globalCompositeOperation = 'destination-in';
    const rad = ctx.createRadialGradient(128, 114, 34, 128, 128, 126);
    rad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    rad.addColorStop(0.76, 'rgba(255,255,255,0.86)');
    rad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedFloorPatchTexture = tex;
  return tex;
}

function getMoteTexture(): THREE.CanvasTexture {
  if (cachedMoteTexture) return cachedMoteTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(255, 252, 224, 1.0)');
    grad.addColorStop(0.38, 'rgba(255, 222, 130, 0.82)');
    grad.addColorStop(1.0, 'rgba(255, 196, 86, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedMoteTexture = tex;
  return tex;
}

interface SunbeamSpec {
  pos: [number, number, number];
  side: 'south' | 'east';
  width: number;
  length: number;
  patchOffset: [number, number];
}

const FLOOR_SUNBEAMS: Record<FloorNumber, SunbeamSpec[]> = {
  // Floor 1 — Piercing golden rays across Main Conference, Reception, Cafeteria & Social Lounge
  0: [
    { pos: [-15.0, 2.35, 14.55], side: 'south', width: 5.2, length: 9.2, patchOffset: [-1.8, -3.4] },
    { pos: [-3.8, 2.35, 14.55], side: 'south', width: 3.8, length: 8.4, patchOffset: [-1.5, -3.1] },
    { pos: [11.2, 2.35, 14.55], side: 'south', width: 4.6, length: 8.8, patchOffset: [-1.7, -3.3] },
    { pos: [18.4, 2.35, 14.55], side: 'south', width: 4.4, length: 8.8, patchOffset: [-1.7, -3.3] },
    { pos: [21.55, 2.35, -11.4], side: 'east', width: 4.6, length: 9.2, patchOffset: [-3.5, -1.7] },
    { pos: [21.55, 2.35, -5.2], side: 'east', width: 4.2, length: 8.6, patchOffset: [-3.3, -1.6] },
    { pos: [21.55, 2.35, 5.2], side: 'east', width: 4.4, length: 9.0, patchOffset: [-3.4, -1.6] },
    { pos: [21.55, 2.35, 11.6], side: 'east', width: 4.2, length: 8.6, patchOffset: [-3.3, -1.5] },
  ],
  // Floor 2 — Piercing golden rays across all South & East Department Bays (Rooms 3, 4, 5, 6, 7)
  1: [
    { pos: [-16.6, 2.35, 14.55], side: 'south', width: 5.2, length: 9.2, patchOffset: [-1.8, -3.4] },
    { pos: [-5.6, 2.35, 14.55], side: 'south', width: 5.0, length: 9.0, patchOffset: [-1.8, -3.4] },
    { pos: [5.5, 2.35, 14.55], side: 'south', width: 5.0, length: 9.0, patchOffset: [-1.8, -3.4] },
    { pos: [16.6, 2.35, 14.55], side: 'south', width: 5.2, length: 9.2, patchOffset: [-1.8, -3.4] },
    { pos: [21.55, 2.35, -8.8], side: 'east', width: 4.8, length: 9.2, patchOffset: [-3.5, -1.7] },
    { pos: [21.55, 2.35, -4.4], side: 'east', width: 4.0, length: 8.4, patchOffset: [-3.3, -1.5] },
    { pos: [21.55, 2.35, 6.4], side: 'east', width: 4.8, length: 9.2, patchOffset: [-3.5, -1.7] },
    { pos: [21.55, 2.35, 11.6], side: 'east', width: 4.4, length: 8.8, patchOffset: [-3.4, -1.6] },
  ],
  // Floor 3 — Piercing golden rays across Executive Lounge, CEO Master Office & Boardroom
  2: [
    { pos: [-4.2, 2.35, 14.55], side: 'south', width: 5.6, length: 9.4, patchOffset: [-1.9, -3.5] },
    { pos: [8.4, 2.35, 14.55], side: 'south', width: 4.6, length: 8.8, patchOffset: [-1.7, -3.3] },
    { pos: [16.4, 2.35, 14.55], side: 'south', width: 5.6, length: 9.4, patchOffset: [-1.9, -3.5] },
    { pos: [21.55, 2.35, -10.8], side: 'east', width: 4.8, length: 9.2, patchOffset: [-3.5, -1.7] },
    { pos: [21.55, 2.35, -5.6], side: 'east', width: 4.6, length: 9.0, patchOffset: [-3.4, -1.6] },
    { pos: [21.55, 2.35, 5.8], side: 'east', width: 4.8, length: 9.2, patchOffset: [-3.5, -1.7] },
    { pos: [21.55, 2.35, 11.2], side: 'east', width: 4.8, length: 9.2, patchOffset: [-3.5, -1.7] },
  ],
};

// Warm architectural linear wall sconces mounted strictly on solid 3-storey structural core walls!
const INTERIOR_SCONCES: Array<{ pos: [number, number, number]; rotY: number; width?: number }> = [
  { pos: [-5.82, 2.92, -5.4], rotY: Math.PI / 2, width: 1.8 },
  { pos: [-6.18, 2.92, -8.5], rotY: -Math.PI / 2, width: 1.8 },
  { pos: [10.82, 2.92, -5.0], rotY: -Math.PI / 2, width: 1.8 },
  { pos: [11.18, 2.92, -8.5], rotY: Math.PI / 2, width: 1.8 },
  { pos: [3.5, 2.95, -8.82], rotY: 0, width: 2.0 },
  { pos: [8.0, 2.95, -8.82], rotY: 0, width: 2.0 },
];

function InteriorWorkplaceLights({
  activeFloorView,
  isSunset,
}: {
  activeFloorView: FloorViewMode;
  isSunset: boolean;
}) {
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;
  const lightColor = isSunset ? '#FFF1D0' : '#FFFBF2';
  const floorIntensity = isSunset ? 19 : 12;

  // 8 balanced warm indoor lights illuminating every wing of the active cutaway floor brightly
  // while leaving exterior shadows deep, crisp, and dramatic!
  const activeFloorLightCoords: Array<[number, number, number]> = [
    [-16.8, 3.15, -8.5],
    [-16.2, 3.15, 8.5],
    [-8.5, 3.15, 0.0],
    [-5.5, 3.15, 8.8],
    [1.2, 3.25, -4.5],
    [5.2, 3.15, 8.8],
    [16.5, 3.15, -8.5],
    [16.5, 3.15, 8.5],
  ];

  // Multi-floor warm interior glow lights when viewing All Floors from outside
  const allFloorLightCoords: Array<[number, number, number]> = [
    [-12, getFloorY(0) + 2.9, 6],
    [12, getFloorY(0) + 2.9, 6],
    [-12, getFloorY(1) + 2.9, 6],
    [12, getFloorY(1) + 2.9, 6],
    [-6, getFloorY(2) + 2.9, 6],
    [14, getFloorY(2) + 2.9, 6],
  ];

  return (
    <group>
      {activeFloorView === 'all'
        ? allFloorLightCoords.map(([x, y, z], idx) => (
            <pointLight
              key={`all-int-${idx}`}
              position={[x, y, z]}
              color={lightColor}
              intensity={isSunset ? 24 : 14}
              distance={26}
              decay={1.4}
            />
          ))
        : activeFloorLightCoords.map(([x, dy, z], idx) => (
            <pointLight
              key={`fl-int-${idx}`}
              position={[x, getFloorY(activeFloorView) + dy, z]}
              color={lightColor}
              intensity={floorIntensity}
              distance={23}
              decay={1.4}
            />
          ))}

      {/* Physical glowing architectural warm-LED wall sconces mounted on visible interior walls */}
      {([0, 1, 2] as const).map((floor) =>
        floor <= maxVisibleFloor ? (
          <group key={`sconces-${floor}`} position={[0, getFloorY(floor), 0]}>
            {INTERIOR_SCONCES.map((sc, i) => (
              <group key={i} position={sc.pos} rotation={[0, sc.rotY, 0]}>
                <mesh>
                  <boxGeometry args={[sc.width ?? 1.5, 0.08, 0.08]} />
                  <meshStandardMaterial color="#2D3440" roughness={0.45} flatShading />
                </mesh>
                <mesh position={[0, -0.02, 0.048]}>
                  <boxGeometry args={[(sc.width ?? 1.5) - 0.12, 0.045, 0.02]} />
                  <meshStandardMaterial
                    color="#FFF9E6"
                    emissive="#FFE3A3"
                    emissiveIntensity={isSunset ? 1.7 : 1.0}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ) : null,
      )}
    </group>
  );
}

function GoldenFloorDustMotes({ floor }: { floor: FloorNumber }) {
  const pointsRef = useRef<THREE.Points>(null);
  const moteTex = useMemo(() => getMoteTexture(), []);

  const { basePositions, seeds, geometry } = useMemo(() => {
    const count = 84;
    const base = new Float32Array(count * 3);
    const current = new Float32Array(count * 3);
    const seedArr = new Float32Array(count);

    let s = (floor + 1) * 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i += 1) {
      const alongSouth = i % 2 === 0;
      const x = alongSouth
        ? (floor === 2 ? -10 : -19) + rand() * (floor === 2 ? 30 : 39)
        : 13.0 + rand() * 8.4;
      const z = alongSouth ? 7.8 + rand() * 6.6 : -13.0 + rand() * 26.5;
      const y = 0.5 + rand() * 2.55;
      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;
      current[i * 3] = x;
      current[i * 3 + 1] = y;
      current[i * 3 + 2] = z;
      seedArr[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(current, 3));
    return { basePositions: base, seeds: seedArr, geometry: geo };
  }, [floor]);

  useFrame(({ clock }) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const posAttr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const t = clock.getElapsedTime();

    for (let i = 0; i < seeds.length; i += 1) {
      const phase = seeds[i];
      arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.35 + phase) * 0.34;
      arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.48 + phase * 1.7) * 0.24;
      arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.3 + phase * 1.3) * 0.3;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} raycast={() => null}>
      <pointsMaterial
        map={moteTex}
        color="#FFF0A8"
        size={0.21}
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

function FloorGoldenSunbeams({ floor }: { floor: FloorNumber }) {
  const shaftTex = useMemo(() => getSunbeamShaftTexture(), []);
  const patchTex = useMemo(() => getFloorSunPatchTexture(), []);
  const shaftGroupRef = useRef<THREE.Group>(null);
  const beams = FLOOR_SUNBEAMS[floor];

  useFrame(({ clock }) => {
    if (!shaftGroupRef.current) return;
    const pulse = 0.95 + Math.sin(clock.getElapsedTime() * 0.55 + floor) * 0.05;
    shaftGroupRef.current.scale.set(1, pulse, 1);
  });

  return (
    <group position={[0, getFloorY(floor), 0]}>
      <group ref={shaftGroupRef}>
        {beams.map((beam, idx) => {
          const isSouth = beam.side === 'south';
          // Piercing inward diagonal along the low SE golden sun vector (-X, -Z)
          const baseYaw = isSouth ? 0.56 : Math.PI / 2 - 0.56;
          return (
            <group key={idx} position={beam.pos}>
              <group rotation={[0, baseYaw, 0]}>
                <mesh
                  position={[0, -beam.length * 0.21, -beam.length * 0.46]}
                  rotation={[-1.18, 0, 0]}
                  raycast={() => null}
                >
                  <planeGeometry args={[beam.width, beam.length]} />
                  <meshBasicMaterial
                    map={shaftTex}
                    color="#FFC654"
                    transparent
                    opacity={0.38}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh
                  position={[0, -beam.length * 0.19, -beam.length * 0.46]}
                  rotation={[-1.18, 0, 0.34]}
                  raycast={() => null}
                >
                  <planeGeometry args={[beam.width * 0.9, beam.length * 0.94]} />
                  <meshBasicMaterial
                    map={shaftTex}
                    color="#FFB23F"
                    transparent
                    opacity={0.25}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>

      {/* Luminous honey-gold window-pane light pools stretching across sunlit interior floors */}
      {beams.map((beam, idx) => {
        const isSouth = beam.side === 'south';
        return (
          <mesh
            key={`patch-${idx}`}
            position={[beam.pos[0] + beam.patchOffset[0], 0.054, beam.pos[2] + beam.patchOffset[1]]}
            rotation={[-Math.PI / 2, 0, isSouth ? 0.52 : Math.PI / 2 - 0.52]}
            raycast={() => null}
          >
            <planeGeometry args={[beam.width * 0.95, 6.2]} />
            <meshBasicMaterial
              map={patchTex}
              color="#FFD16B"
              transparent
              opacity={0.36}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}

      {/* Floating golden light motes dancing inside the piercing sunbeams */}
      <GoldenFloorDustMotes floor={floor} />
    </group>
  );
}

/**
 * Dramatic Golden Sunset & Bright Cozy Interior Lighting Rig for Willow Headquarters:
 * - Strong low-angle outdoor sunset sun casting deep, crisp shadows & window-mullion grids
 * - Fiercer, longer volumetric golden window sunbeams, floor light pools & dancing dust motes
 * - Bright warm interior workplace lights + physical glowing wall sconces illuminating all rooms
 */
export function GoldenSunsetAtmosphere({
  mood,
  activeFloorView,
}: GoldenSunsetAtmosphereProps) {
  const skyTex = useMemo(() => getSunsetSkyTexture(), []);
  const isSunset = mood === 'sunset';
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;

  return (
    <group>
      {/* Bright, cozy warm interior workplace lights & glowing architectural wall sconces */}
      <InteriorWorkplaceLights activeFloorView={activeFloorView} isSunset={isSunset} />

      {isSunset ? (
        <>
          <color attach="background" args={['#EBBF82']} />
          <fog attach="fog" args={['#EBC085', 82, 195]} />

          {/* Deeper Golden-Hour Sunset Sky Dome with glowing low sun orb */}
          <mesh position={[0, 12, 0]} raycast={() => null}>
            <sphereGeometry args={[178, 24, 16]} />
            <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} depthWrite={false} />
          </mesh>

          {/* Lower global flat fill so outdoor sunset shadows stay deep, rich, and dramatic */}
          <ambientLight intensity={0.22} color="#FFDFB0" />
          <hemisphereLight args={['#FFCA7A', '#6D4B2E', 0.32]} />

          {/* Piercing Low-Angle Golden Sunset Sun — strong warm key light & razor-crisp shadows */}
          <directionalLight
            position={[52, 17.5, 34]}
            intensity={3.3}
            color="#FFBC58"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-38}
            shadow-camera-right={38}
            shadow-camera-top={30}
            shadow-camera-bottom={-28}
            shadow-bias={-0.0003}
            shadow-normalBias={0.028}
          />
          {/* Subtle cool twilight rim fill from NW for rich warm/cool cinematic shadow contrast */}
          <directionalLight position={[-32, 16, -28]} intensity={0.2} color="#90B0E6" />

          {/* Fierce Volumetric Window Sunbeams, Floor Sun-Pools & Dust Motes on visible floors */}
          {([0, 1, 2] as const).map((floor) =>
            floor <= maxVisibleFloor ? (
              <FloorGoldenSunbeams key={floor} floor={floor} />
            ) : null,
          )}
        </>
      ) : (
        <>
          <color attach="background" args={['#97D2F5']} />
          <fog attach="fog" args={['#97D2F5', 78, 170]} />
          <ambientLight intensity={0.5} color="#FFF3E0" />
          <hemisphereLight args={['#DDEFFA', '#8F8474', 0.5]} />
          <directionalLight
            position={[32, 44, 34]}
            intensity={1.55}
            color="#FFEDD4"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-42}
            shadow-camera-right={42}
            shadow-camera-top={34}
            shadow-camera-bottom={-34}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-28, 22, -26]} intensity={0.26} color="#C7E2FA" />
        </>
      )}
    </group>
  );
}
