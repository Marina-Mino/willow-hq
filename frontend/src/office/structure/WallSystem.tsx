import { memo, useMemo } from 'react';
import type { FloorNumber } from '../../agents/types';
import {
  BUILDING_CONFIG,
  getFloorStructure,
  type DoorFramePlacement,
  type WallSegment,
} from '../blueprint';
import { ExitSign } from '../furniture/PolygonProps';
import { getHqMaterials } from '../materials/hqMaterials';

interface WallSystemProps {
  floor: FloorNumber;
  /** Slight height reduction when viewing a single floor cutaway makes interiors even easier to inspect. */
  isCutawayTop: boolean;
  /** Skip hidden interior partitions/doors on lower floors buried beneath a solid upper floor slab. */
  exteriorOnly?: boolean;
}

const FULL_H = BUILDING_CONFIG.wallHeight; // 4.22m
const WALL_T = BUILDING_CONFIG.wallThickness; // 0.24m
const DOOR_H = 2.65;

function StructuralWallSegment({
  wall,
  isExecutive,
  isCutawayTop,
}: {
  wall: WallSegment;
  isExecutive: boolean;
  isCutawayTop: boolean;
}) {
  const mats = getHqMaterials();
  const length = wall.end - wall.start;
  const mid = (wall.start + wall.end) / 2;
  const isHoriz = wall.orientation === 'horizontal';
  const pos: [number, number, number] = isHoriz ? [mid, 0, wall.line] : [wall.line, 0, mid];
  const rotY = isHoriz ? 0 : Math.PI / 2;

  const h = isCutawayTop && wall.kind !== 'terrace-railing' ? 3.45 : FULL_H;
  const mullionMat = isExecutive ? mats.walls.mullionBronze : mats.walls.mullionDark;

  if (wall.kind === 'terrace-railing') {
    const railH = 1.15;
    const postCount = Math.max(2, Math.round(length / 2.8) + 1);
    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        <mesh position={[0, railH / 2 + 0.06, 0]} material={mats.walls.glassRailing}>
          <boxGeometry args={[length, railH - 0.12, 0.06]} />
        </mesh>
        <mesh position={[0, railH + 0.04, 0]} material={mats.walls.woodBaseboard} castShadow>
          <boxGeometry args={[length + 0.06, 0.07, 0.12]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} material={mats.structure.slabEdge}>
          <boxGeometry args={[length, 0.12, 0.16]} />
        </mesh>
        {Array.from({ length: postCount }).map((_, idx) => {
          const x = -length / 2 + (length * idx) / (postCount - 1);
          return (
            <mesh key={idx} position={[x, railH / 2 + 0.04, 0]} material={mullionMat}>
              <boxGeometry args={[0.07, railH, 0.09]} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (wall.kind === 'exterior-window') {
    const sillH = 0.62;
    const headH = 0.42;
    const glassH = Math.max(1.2, h - sillH - headH);
    const mullionCount = Math.max(2, Math.floor(length / 2.6) + 1);

    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        {/* Lower architectural spandrel wall + warm wood interior baseboard */}
        <mesh position={[0, sillH / 2, 0]} material={mats.walls.exteriorFacade} castShadow receiveShadow>
          <boxGeometry args={[length, sillH, WALL_T]} />
        </mesh>
        <mesh position={[0, 0.09, 0]} material={mats.walls.woodBaseboard}>
          <boxGeometry args={[length, 0.18, WALL_T + 0.035]} />
        </mesh>
        {/* Upper header fascia */}
        <mesh position={[0, h - headH / 2, 0]} material={mats.walls.exteriorFacade} castShadow>
          <boxGeometry args={[length, headH, WALL_T]} />
        </mesh>
        {/* Sill, mid-transom & lintel frames */}
        <mesh position={[0, sillH + 0.03, 0]} material={mullionMat} castShadow>
          <boxGeometry args={[length, 0.075, WALL_T + 0.05]} />
        </mesh>
        <mesh position={[0, h - headH - 0.03, 0]} material={mullionMat} castShadow>
          <boxGeometry args={[length, 0.075, WALL_T + 0.05]} />
        </mesh>
        <mesh position={[0, sillH + glassH * 0.72, 0]} material={mullionMat} castShadow>
          <boxGeometry args={[length, 0.045, WALL_T * 0.74]} />
        </mesh>

        {/* Styled Partially-Drawn Office Venetian Blinds at top of window (Screenshot_01 & Screenshot_09!) */}
        {[0, 1, 2, 3].map((slat) => (
          <mesh
            key={slat}
            position={[0, h - headH - 0.14 - slat * 0.11, 0]}
            rotation={[0.32, 0, 0]}
            material={mats.walls.blindSlat}
          >
            <boxGeometry args={[Math.max(0.1, length - 0.12), 0.016, 0.07]} />
          </mesh>
        ))}

        {/* Panoramic daylight glass pane */}
        <mesh position={[0, sillH + glassH / 2, 0]} material={mats.walls.glassExterior}>
          <boxGeometry args={[Math.max(0.1, length - 0.08), glassH, 0.05]} />
        </mesh>
        {/* Vertical architectural window mullions — cast warm sunset shadow grids indoors! */}
        {Array.from({ length: mullionCount }).map((_, idx) => {
          const x = -length / 2 + (length * idx) / (mullionCount - 1);
          return (
            <mesh key={idx} position={[x, sillH + glassH / 2, 0]} material={mullionMat} castShadow>
              <boxGeometry args={[0.085, glassH, WALL_T * 0.76]} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (wall.kind === 'glass-partition') {
    const lowerWoodH = 0.88;
    const topRailH = 0.14;
    const glassH = Math.max(1.0, h - lowerWoodH - topRailH);
    const frameCount = Math.max(2, Math.floor(length / 2.2) + 1);

    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        <mesh
          position={[0, lowerWoodH / 2, 0]}
          material={mats.walls.woodPartitionLower}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[length, lowerWoodH, WALL_T * 0.72]} />
        </mesh>
        {/* Warm baseboard trim */}
        <mesh position={[0, 0.08, 0]} material={mats.walls.woodBaseboard}>
          <boxGeometry args={[length, 0.16, WALL_T * 0.84]} />
        </mesh>
        <mesh position={[0, lowerWoodH + 0.03, 0]} material={mullionMat}>
          <boxGeometry args={[length, 0.065, WALL_T * 0.86]} />
        </mesh>
        {/* Subtle frosted architectural privacy band across mid-glass */}
        <mesh position={[0, lowerWoodH + glassH * 0.45, 0]}>
          <boxGeometry args={[Math.max(0.1, length - 0.08), 0.24, 0.045]} />
          <meshStandardMaterial color="#E2EDF5" transparent opacity={0.35} roughness={0.5} />
        </mesh>
        <mesh position={[0, lowerWoodH + glassH / 2, 0]} material={mats.walls.glassInterior}>
          <boxGeometry args={[Math.max(0.1, length - 0.06), glassH, 0.04]} />
        </mesh>
        <mesh position={[0, h - topRailH / 2, 0]} material={mullionMat}>
          <boxGeometry args={[length + 0.01, topRailH, WALL_T * 0.9]} />
        </mesh>
        {Array.from({ length: frameCount }).map((_, idx) => {
          const x = -length / 2 + (length * idx) / (frameCount - 1);
          return (
            <mesh
              key={idx}
              position={[x, lowerWoodH + glassH / 2, 0]}
              material={mullionMat}
            >
              <boxGeometry args={[0.075, glassH - 0.01, WALL_T * 0.78]} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // Solid interior or exterior wall — body stops cleanly below the dark crown cap (ZERO top Z-fighting!)
  const crownH = 0.12;
  const bodyH = Math.max(0.4, h - crownH);
  const wallMat =
    wall.kind === 'exterior-solid'
      ? mats.walls.exteriorFacade
      : isExecutive
        ? mats.walls.plasterWarm
        : mats.walls.plaster;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, bodyH / 2, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[length, bodyH, WALL_T]} />
      </mesh>
      <mesh position={[0, 0.09, 0]} material={mats.walls.woodBaseboard}>
        <boxGeometry args={[length + 0.008, 0.18, WALL_T + 0.036]} />
      </mesh>
      <mesh position={[0, h - crownH / 2, 0]} material={mullionMat}>
        <boxGeometry args={[length + 0.012, crownH, WALL_T + 0.028]} />
      </mesh>
    </group>
  );
}

function DoorwayFrame({
  door,
  isExecutive,
  isCutawayTop,
}: {
  door: DoorFramePlacement;
  isExecutive: boolean;
  isCutawayTop: boolean;
}) {
  const mats = getHqMaterials();
  const isHoriz = door.orientation === 'horizontal';
  const pos: [number, number, number] = isHoriz
    ? [door.center, 0, door.line]
    : [door.line, 0, door.center];
  const rotY = isHoriz ? 0 : Math.PI / 2;

  const h = isCutawayTop ? 3.45 : FULL_H;
  const crownH = 0.12;
  const transomTop = h - crownH;
  const transomBottom = DOOR_H + 0.1;
  const transomH = Math.max(0.14, transomTop - transomBottom);
  const frameMat = isExecutive ? mats.walls.mullionBronze : mats.walls.mullionDark;
  const isGlassDoor = door.kind === 'glass-double' || door.isExterior;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[-door.width / 2 + 0.05, DOOR_H / 2, 0]} material={frameMat} castShadow>
        <boxGeometry args={[0.1, DOOR_H, WALL_T + 0.05]} />
      </mesh>
      <mesh position={[door.width / 2 - 0.05, DOOR_H / 2, 0]} material={frameMat} castShadow>
        <boxGeometry args={[0.1, DOOR_H, WALL_T + 0.05]} />
      </mesh>
      <mesh position={[0, DOOR_H + 0.05, 0]} material={frameMat} castShadow>
        <boxGeometry args={[door.width, 0.1, WALL_T + 0.06]} />
      </mesh>
      <mesh
        position={[0, transomBottom + transomH / 2, 0]}
        material={isGlassDoor ? mats.walls.glassExterior : mats.walls.plaster}
      >
        <boxGeometry args={[door.width, transomH, isGlassDoor ? 0.06 : WALL_T]} />
      </mesh>
      {/* Matching clean dark crown cap aligned flush with neighboring walls */}
      <mesh position={[0, h - crownH / 2, 0]} material={frameMat}>
        <boxGeometry args={[door.width + 0.012, crownH, WALL_T + 0.028]} />
      </mesh>
      <mesh position={[0, 0.015, 0]} material={mats.structure.slabEdge}>
        <boxGeometry args={[door.width - 0.16, 0.03, WALL_T + 0.08]} />
      </mesh>

      {/* Glowing Green EXIT Sign over Exterior Doors (Screenshot_05!) */}
      {door.isExterior && <ExitSign position={[0, DOOR_H + 0.24, 0]} />}

      {/* Keycard Badge Reader beside interior office doors (Screenshot_05!) */}
      {!door.isExterior && (
        <mesh position={[door.width / 2 + 0.12, 1.28, WALL_T / 2 + 0.02]}>
          <boxGeometry args={[0.08, 0.14, 0.03]} />
          <meshStandardMaterial color="#1E242D" roughness={0.4} />
        </mesh>
      )}

      {/* Inviting propped-open glass double door leaves */}
      {isGlassDoor && (
        <>
          <group position={[-door.width / 2 + 0.1, 0, 0]} rotation={[0, -0.78, 0]}>
            <mesh position={[0.42, DOOR_H / 2 - 0.05, 0]} material={mats.walls.glassInterior}>
              <boxGeometry args={[0.8, DOOR_H - 0.15, 0.04]} />
            </mesh>
            <mesh position={[0.78, 1.05, 0.04]} material={mats.structure.elevatorMetal}>
              <boxGeometry args={[0.04, 0.42, 0.05]} />
            </mesh>
          </group>
          <group position={[door.width / 2 - 0.1, 0, 0]} rotation={[0, 0.78, 0]}>
            <mesh position={[-0.42, DOOR_H / 2 - 0.05, 0]} material={mats.walls.glassInterior}>
              <boxGeometry args={[0.8, DOOR_H - 0.15, 0.04]} />
            </mesh>
            <mesh position={[-0.78, 1.05, 0.04]} material={mats.structure.elevatorMetal}>
              <boxGeometry args={[0.04, 0.42, 0.05]} />
            </mesh>
          </group>
        </>
      )}

      {/* Single paneled wood door leaf gently ajar */}
      {!isGlassDoor && door.kind === 'single' && (
        <group position={[-door.width / 2 + 0.1, 0, 0]} rotation={[0, -0.65, 0]}>
          <mesh position={[0.48, DOOR_H / 2 - 0.06, 0]} material={mats.walls.doorWood} castShadow>
            <boxGeometry args={[0.92, DOOR_H - 0.12, 0.06]} />
          </mesh>
          <mesh position={[0.82, 1.04, 0.05]} material={mats.structure.elevatorMetal}>
            <boxGeometry args={[0.14, 0.03, 0.05]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Renders all deduplicated walls, sunlit windows with Venetian blinds, frosted glass
 * department partitions, EXIT signs, badge readers, Sky Terrace railings, and door frames.
 */
export const WallSystem = memo(function WallSystem({
  floor,
  isCutawayTop,
  exteriorOnly = false,
}: WallSystemProps) {
  const { walls, doors } = useMemo(() => getFloorStructure(floor), [floor]);
  const isExecutive = floor === 2;

  const visibleWalls = useMemo(
    () =>
      exteriorOnly
        ? walls.filter(
            (w) =>
              w.kind === 'exterior-window' ||
              w.kind === 'exterior-solid' ||
              w.kind === 'terrace-railing',
          )
        : walls,
    [walls, exteriorOnly],
  );

  const visibleDoors = useMemo(
    () => (exteriorOnly ? doors.filter((d) => d.isExterior) : doors),
    [doors, exteriorOnly],
  );

  return (
    <group>
      {visibleWalls.map((wall) => (
        <StructuralWallSegment
          key={wall.id}
          wall={wall}
          isExecutive={isExecutive}
          isCutawayTop={isCutawayTop}
        />
      ))}
      {visibleDoors.map((door) => (
        <DoorwayFrame
          key={door.id}
          door={door}
          isExecutive={isExecutive}
          isCutawayTop={isCutawayTop}
        />
      ))}
    </group>
  );
});
