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
    // Rich cozy late-afternoon golden-hour gradient (horizon peach-gold -> serene twilight sky)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#6B9FD1');
    grad.addColorStop(0.28, '#9FC2DE');
    grad.addColorStop(0.45, '#F2D2A9');
    grad.addColorStop(0.54, '#F8C684');
    grad.addColorStop(0.62, '#FFE0A3');
    grad.addColorStop(1.0, '#E9C391');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft glowing sunset sun halo on the SE horizon matching directional light [46, 22, 32]
    const sunX = 330;
    const sunY = 232;
    const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 128);
    halo.addColorStop(0.0, 'rgba(255, 250, 224, 0.96)');
    halo.addColorStop(0.14, 'rgba(255, 232, 166, 0.78)');
    halo.addColorStop(0.42, 'rgba(255, 198, 114, 0.34)');
    halo.addColorStop(1.0, 'rgba(255, 198, 114, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSkyTexture = tex;
  return tex;
}

/**
 * Procedural soft golden god-ray shaft with gentle mullion light ribbons and zero hard edges.
 */
function getSunbeamShaftTexture(): THREE.CanvasTexture {
  if (cachedShaftTexture) return cachedShaftTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    // 3 soft overlapping window-pane light ribbons (evoking golden-light-dance-stockcake.jpg)
    const ribbons = [
      { cx: 64, halfW: 36, peak: 0.42 },
      { cx: 128, halfW: 40, peak: 0.48 },
      { cx: 192, halfW: 36, peak: 0.4 },
    ];

    for (const r of ribbons) {
      const hGrad = ctx.createLinearGradient(r.cx - r.halfW, 0, r.cx + r.halfW, 0);
      hGrad.addColorStop(0.0, 'rgba(255, 214, 122, 0.0)');
      hGrad.addColorStop(0.28, `rgba(255, 224, 140, ${r.peak})`);
      hGrad.addColorStop(0.5, `rgba(255, 238, 174, ${r.peak * 1.15})`);
      hGrad.addColorStop(0.72, `rgba(255, 224, 140, ${r.peak})`);
      hGrad.addColorStop(1.0, 'rgba(255, 214, 122, 0.0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(r.cx - r.halfW, 0, r.halfW * 2, 256);
    }

    // Multiply by smooth longitudinal falloff: bright at window top (y=0), fades seamlessly into room (y=256)
    ctx.globalCompositeOperation = 'destination-in';
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    vGrad.addColorStop(0.1, 'rgba(255,255,255,0.95)');
    vGrad.addColorStop(0.42, 'rgba(255,255,255,0.58)');
    vGrad.addColorStop(0.78, 'rgba(255,255,255,0.16)');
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
 * Procedural golden window-pane light pool projected onto sunlit wooden floors.
 */
function getFloorSunPatchTexture(): THREE.CanvasTexture {
  if (cachedFloorPatchTexture) return cachedFloorPatchTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.filter = 'blur(7px)';

    // 3x2 golden sunlit window panes separated by crisp soft mullion gaps
    const cols = [24, 96, 168];
    const rows = [24, 134];
    for (let r = 0; r < rows.length; r += 1) {
      const alpha = r === 0 ? 0.56 : 0.34;
      for (let c = 0; c < cols.length; c += 1) {
        const g = ctx.createLinearGradient(0, rows[r], 0, rows[r] + 92);
        g.addColorStop(0.0, `rgba(255, 234, 160, ${alpha})`);
        g.addColorStop(1.0, `rgba(255, 206, 108, ${alpha * 0.65})`);
        ctx.fillStyle = g;
        ctx.fillRect(cols[c], rows[r], 60, 92);
      }
    }
    ctx.filter = 'none';

    // Outer vignette fade so floor pools sit organically on any floor slab
    ctx.globalCompositeOperation = 'destination-in';
    const rad = ctx.createRadialGradient(128, 118, 28, 128, 128, 126);
    rad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    rad.addColorStop(0.75, 'rgba(255,255,255,0.82)');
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
    grad.addColorStop(0.0, 'rgba(255, 250, 214, 1.0)');
    grad.addColorStop(0.35, 'rgba(255, 224, 142, 0.72)');
    grad.addColorStop(1.0, 'rgba(255, 204, 102, 0.0)');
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
  // Floor 1 — Main Conference, Reception, Cafeteria & Social Lounge
  0: [
    { pos: [-15.0, 2.25, 14.55], side: 'south', width: 4.8, length: 6.2, patchOffset: [-1.4, -2.5] },
    { pos: [-4.0, 2.25, 14.55], side: 'south', width: 3.4, length: 5.4, patchOffset: [-1.1, -2.3] },
    { pos: [11.2, 2.25, 14.55], side: 'south', width: 4.2, length: 5.8, patchOffset: [-1.3, -2.4] },
    { pos: [18.4, 2.25, 14.55], side: 'south', width: 4.0, length: 5.8, patchOffset: [-1.3, -2.4] },
    { pos: [21.55, 2.25, -11.4], side: 'east', width: 4.2, length: 6.2, patchOffset: [-2.6, -1.2] },
    { pos: [21.55, 2.25, -5.2], side: 'east', width: 3.8, length: 5.8, patchOffset: [-2.4, -1.1] },
    { pos: [21.55, 2.25, 5.2], side: 'east', width: 4.0, length: 6.0, patchOffset: [-2.5, -1.2] },
    { pos: [21.55, 2.25, 11.6], side: 'east', width: 3.8, length: 5.6, patchOffset: [-2.4, -1.1] },
  ],
  // Floor 2 — All South & East Perimeter Department Bays (Rooms 3, 4, 5, 6, 7)
  1: [
    { pos: [-16.6, 2.25, 14.55], side: 'south', width: 4.8, length: 6.2, patchOffset: [-1.4, -2.5] },
    { pos: [-5.6, 2.25, 14.55], side: 'south', width: 4.6, length: 6.0, patchOffset: [-1.4, -2.5] },
    { pos: [5.5, 2.25, 14.55], side: 'south', width: 4.6, length: 6.0, patchOffset: [-1.4, -2.5] },
    { pos: [16.6, 2.25, 14.55], side: 'south', width: 4.8, length: 6.2, patchOffset: [-1.4, -2.5] },
    { pos: [21.55, 2.25, -8.8], side: 'east', width: 4.4, length: 6.2, patchOffset: [-2.6, -1.2] },
    { pos: [21.55, 2.25, -4.4], side: 'east', width: 3.6, length: 5.6, patchOffset: [-2.4, -1.1] },
    { pos: [21.55, 2.25, 6.4], side: 'east', width: 4.4, length: 6.2, patchOffset: [-2.6, -1.2] },
    { pos: [21.55, 2.25, 11.6], side: 'east', width: 4.0, length: 5.8, patchOffset: [-2.4, -1.1] },
  ],
  // Floor 3 — Executive Lounge, CEO Master Office & Executive Boardroom
  2: [
    { pos: [-4.2, 2.25, 14.55], side: 'south', width: 5.2, length: 6.4, patchOffset: [-1.5, -2.6] },
    { pos: [8.4, 2.25, 14.55], side: 'south', width: 4.2, length: 6.0, patchOffset: [-1.3, -2.5] },
    { pos: [16.4, 2.25, 14.55], side: 'south', width: 5.2, length: 6.4, patchOffset: [-1.5, -2.6] },
    { pos: [21.55, 2.25, -10.8], side: 'east', width: 4.4, length: 6.2, patchOffset: [-2.6, -1.2] },
    { pos: [21.55, 2.25, -5.6], side: 'east', width: 4.2, length: 6.0, patchOffset: [-2.5, -1.2] },
    { pos: [21.55, 2.25, 5.8], side: 'east', width: 4.4, length: 6.2, patchOffset: [-2.6, -1.2] },
    { pos: [21.55, 2.25, 11.2], side: 'east', width: 4.4, length: 6.2, patchOffset: [-2.6, -1.2] },
  ],
};

function GoldenFloorDustMotes({ floor }: { floor: FloorNumber }) {
  const pointsRef = useRef<THREE.Points>(null);
  const moteTex = useMemo(() => getMoteTexture(), []);

  const { basePositions, seeds, geometry } = useMemo(() => {
    const count = 64;
    const base = new Float32Array(count * 3);
    const current = new Float32Array(count * 3);
    const seedArr = new Float32Array(count);

    // Deterministic golden dust motes floating near the sunlit South & East window bays
    let s = (floor + 1) * 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i += 1) {
      const alongSouth = i % 2 === 0;
      const x = alongSouth
        ? (floor === 2 ? -10 : -19) + rand() * (floor === 2 ? 30 : 39)
        : 14.5 + rand() * 6.8;
      const z = alongSouth ? 9.2 + rand() * 5.2 : -13.0 + rand() * 26.5;
      const y = 0.55 + rand() * 2.45;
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
      arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.35 + phase) * 0.32;
      arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.48 + phase * 1.7) * 0.22;
      arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.3 + phase * 1.3) * 0.28;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} raycast={() => null}>
      <pointsMaterial
        map={moteTex}
        color="#FFF1BA"
        size={0.18}
        transparent
        opacity={0.78}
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

  // Gentle golden-hour shimmer as the sunset breathes softly through the windows
  useFrame(({ clock }) => {
    if (!shaftGroupRef.current) return;
    const pulse = 0.94 + Math.sin(clock.getElapsedTime() * 0.55 + floor) * 0.06;
    shaftGroupRef.current.scale.set(1, pulse, 1);
  });

  return (
    <group position={[0, getFloorY(floor), 0]}>
      <group ref={shaftGroupRef}>
        {beams.map((beam, idx) => {
          const isSouth = beam.side === 'south';
          // Slant beams gracefully INWARD along the SE golden sun direction (-X, -Z):
          // South windows -> yaw +0.52 (-sin=-0.50, -cos=-0.87); East windows -> yaw +1.05 (-sin=-0.87, -cos=-0.50)
          const baseYaw = isSouth ? 0.52 : Math.PI / 2 - 0.52;
          return (
            <group key={idx} position={beam.pos}>
              {/* Crossed volumetric additive planes — zero hard edges from both isometric & ground angles */}
              <group rotation={[0, baseYaw, 0]}>
                <mesh
                  position={[0, -beam.length * 0.26, -beam.length * 0.42]}
                  rotation={[-1.08, 0, 0]}
                  raycast={() => null}
                >
                  <planeGeometry args={[beam.width, beam.length]} />
                  <meshBasicMaterial
                    map={shaftTex}
                    color="#FFD980"
                    transparent
                    opacity={0.28}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh
                  position={[0, -beam.length * 0.24, -beam.length * 0.42]}
                  rotation={[-1.08, 0, 0.36]}
                  raycast={() => null}
                >
                  <planeGeometry args={[beam.width * 0.88, beam.length * 0.94]} />
                  <meshBasicMaterial
                    map={shaftTex}
                    color="#FFC866"
                    transparent
                    opacity={0.2}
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

      {/* Luminous golden window-pane light pools cast onto sunlit wooden floors */}
      {beams.map((beam, idx) => {
        const isSouth = beam.side === 'south';
        return (
          <mesh
            key={`patch-${idx}`}
            position={[beam.pos[0] + beam.patchOffset[0], 0.054, beam.pos[2] + beam.patchOffset[1]]}
            rotation={[-Math.PI / 2, 0, isSouth ? 0.46 : Math.PI / 2 - 0.46]}
            raycast={() => null}
          >
            <planeGeometry args={[beam.width * 0.92, 4.4]} />
            <meshBasicMaterial
              map={patchTex}
              color="#FFE294"
              transparent
              opacity={0.34}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}

      {/* Floating golden light motes dancing inside the sunlit window zones */}
      <GoldenFloorDustMotes floor={floor} />
    </group>
  );
}

/**
 * Cozy Golden Sunset & Bright Daylight Atmosphere Rig for Willow Headquarters.
 * Inspired directly by the golden window-light reference: low-angle honey-gold sunlight,
 * elongated mullion window shadows, soft volumetric god-rays, glowing floor window-pane pools,
 * drifting golden dust motes, and a warm late-afternoon horizon sky dome.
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
      {isSunset ? (
        <>
          <color attach="background" args={['#F3D2A2']} />
          <fog attach="fog" args={['#F2D0A0', 86, 200]} />

          {/* Procedural Golden-Hour Sky Dome with glowing low-horizon sun halo */}
          <mesh position={[0, 12, 0]} raycast={() => null}>
            <sphereGeometry args={[178, 24, 16]} />
            <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} depthWrite={false} />
          </mesh>

          {/* Warm honey-gold ambient & sunset-sky / warm-wood hemisphere bounce */}
          <ambientLight intensity={0.46} color="#FFE2B8" />
          <hemisphereLight args={['#FFD89B', '#845E3E', 0.62]} />

          {/* Low-angle Golden Sunset Key Sun pouring through South & East windows */}
          <directionalLight
            position={[46, 22, 32]}
            intensity={1.92}
            color="#FFCA7A"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-44}
            shadow-camera-right={44}
            shadow-camera-top={36}
            shadow-camera-bottom={-36}
            shadow-bias={-0.00035}
            shadow-normalBias={0.03}
          />
          {/* Subtle cool twilight fill from NW so shaded Synty facets stay crisp & rich */}
          <directionalLight position={[-30, 18, -28]} intensity={0.32} color="#AEC4EE" />

          {/* Soft Volumetric Window Sunbeams, Floor Sun-Pools & Dust Motes on visible floors */}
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
          <ambientLight intensity={0.56} color="#FFF3E0" />
          <hemisphereLight args={['#DDEFFA', '#8F8474', 0.56]} />
          <directionalLight
            position={[32, 44, 34]}
            intensity={1.38}
            color="#FFEDD4"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-45}
            shadow-camera-right={45}
            shadow-camera-top={38}
            shadow-camera-bottom={-38}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-28, 22, -26]} intensity={0.28} color="#C7E2FA" />
        </>
      )}
    </group>
  );
}
