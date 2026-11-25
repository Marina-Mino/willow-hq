import { useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { FloorNumber, FloorViewMode, RoomDefinition, Workstation } from '../../agents/types';
import {
  BUILDING_CONFIG,
  VERTICAL_CORE,
  getFloorY,
  getRectDimensions,
} from '../blueprint';
import { getHqMaterials } from '../materials/hqMaterials';
import { getBadgeTexture } from '../materials/labelTextures';
import { GardenArea } from '../floors/GardenArea';
import { GroundFloorInterior } from '../floors/GroundFloorInterior';
import { SecondFloorInterior } from '../floors/SecondFloorInterior';
import { ThirdFloorInterior } from '../floors/ThirdFloorInterior';
import { DetailedWorkstation } from '../furniture/FurnitureKit';
import { GlassElevator } from './GlassElevator';
import { LabelSprite } from './LabelSprite';
import { SwitchbackStaircase } from './SwitchbackStaircase';
import { WallSystem } from './WallSystem';

interface BuildingStructureProps {
  rooms: RoomDefinition[];
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  interactionMode: 'management' | 'exploration';
  showRoomLabels: boolean;
  selectedRoomId: string | null;
  selectedWorkstationId: string | null;
  onSelectRoom: (roomId: string) => void;
  onSelectWorkstation: (workstationId: string) => void;
}

/**
 * Clickable room floor tile rendered with its dedicated wood/walnut/tile/carpet/terrace material.
 * Skips stairwell cutout on upper floors (F2/F3) so stairs visibly rise cleanly between levels!
 */
function RoomFloorPlate({
  room,
  isSelected,
  showLabel,
  onSelect,
}: {
  room: RoomDefinition;
  isSelected: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const mats = getHqMaterials();
  const { width, depth, area, centerX, centerZ } = getRectDimensions(room.bounds);

  // Leave stair shaft open on Floor 2 & Floor 3 so the ascending staircase opens right into the floor!
  const isUpperStairOpening = room.floor > 0 && room.id.includes('stairs');
  const isElevatorShaftRoom = room.id.includes('elevator');

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(room.id);
  };

  const floorMat = mats.floors[room.floorMaterial];
  const isCore = room.id.includes('stairs') || room.id.includes('elevator') || room.id.includes('restroom');

  return (
    <group position={[centerX, 0, centerZ]}>
      {!isUpperStairOpening && !isElevatorShaftRoom && (
        <mesh
          position={[0, 0.02, 0]}
          material={floorMat}
          receiveShadow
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
          <boxGeometry args={[width - 0.04, 0.04, depth - 0.04]} />
        </mesh>
      )}

      {/* Elevator lobby vestibule plate (south of the shaft cutout) */}
      {isElevatorShaftRoom && (
        <mesh
          position={[0, 0.02, 1.75]}
          material={mats.floors.stone}
          receiveShadow
          onClick={handleClick}
        >
          <boxGeometry args={[width - 0.04, 0.04, 2.5]} />
        </mesh>
      )}

      {/* Subtle selection / hover highlight overlay */}
      {(isSelected || hovered) && !isUpperStairOpening && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
          <planeGeometry args={[width - 0.3, depth - 0.3]} />
          <meshStandardMaterial
            color={isSelected ? '#38BDF8' : room.accentColor}
            transparent
            opacity={isSelected ? 0.24 : 0.14}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Crisp WebGL room nameplate (always cleanly behind HUD) */}
      <LabelSprite
        position={[0, isCore ? 3.55 : 3.25, 0]}
        title={room.shortLabel}
        subtitle={`${area} m²${room.reservedForFutureAgents ? ' · Expandable' : ''}`}
        accentColor={room.accentColor}
        selected={isSelected}
        visible={showLabel}
        scale={isCore ? [3.2, 0.9, 1] : [4.6, 1.25, 1]}
        onClick={() => onSelect(room.id)}
      />
    </group>
  );
}

/**
 * Recessed architectural ceiling grid lights visible on lower floors under upper slabs.
 */
function CeilingLightFixtures() {
  const mats = getHqMaterials();
  const y = BUILDING_CONFIG.floorHeight - 0.28;
  const positions: Array<[number, number]> = [
    [-16, -8], [-10, -8], [16, -8],
    [-16, 0], [-6, 0], [5, 0], [16, 0],
    [-16, 8], [-5, 8], [5, 8], [16, 8],
  ];

  return (
    <group>
      {positions.map(([x, z], idx) => (
        <mesh key={idx} position={[x, y, z]} material={mats.structure.ceilingLight}>
          <boxGeometry args={[2.2, 0.06, 0.9]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Complete Stage 2 Structural Construction of Willow Headquarters:
 * - Three aligned 44m x 30m structural floor slabs with stairwell & elevator shaft cutouts
 * - Deduplicated exterior curtain windows, interior glass department partitions, solid walls & doors
 * - Walkable 18-step switchback staircases (F1->F2 and F2->F3)
 * - Working animated 3-storey panoramic glass elevator
 * - Main Entrance glass canopy & architectural WILLOW HEADQUARTERS monument signage
 * - Modern roof deck with central atrium skylight (visible in All Floors mode)
 */
export function BuildingStructure({
  rooms,
  workstations,
  activeFloorView,
  interactionMode,
  showRoomLabels,
  selectedRoomId,
  selectedWorkstationId,
  onSelectRoom,
  onSelectWorkstation,
}: BuildingStructureProps) {
  const mats = getHqMaterials();
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;
  const showRoof = activeFloorView === 'all';
  const hqSignTexture = useMemo(
    () =>
      getBadgeTexture({
        title: 'WILLOW HEADQUARTERS',
        subtitle: 'AI Operations Center · 3 Storeys',
        accentColor: '#FBBF24',
        variant: 'sign',
      }),
    [],
  );

  return (
    <group>
      {/* Warm sunlit sky & crisp Synty directional contrast */}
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
      {/* Subtle cool bounce fill light so shaded facets stay legible and cozy */}
      <directionalLight position={[-28, 22, -26]} intensity={0.28} color="#C7E2FA" />

      {/* Landscaped surrounding lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4, -0.22, 2]} receiveShadow>
        <planeGeometry args={[140, 120]} />
        <meshStandardMaterial color="#6DA853" roughness={0.95} />
      </mesh>

      {/* Main Entrance Walkway & Architectural Canopy on South Facade (Z = +15) */}
      <group position={[0, 0, 15.0]}>
        {/* Paved entry landing */}
        <mesh position={[-2.5, -0.08, 3.6]} material={mats.floors.stone} receiveShadow>
          <boxGeometry args={[19.0, 0.16, 7.0]} />
        </mesh>
        {/* Cantilevered Entrance Canopy */}
        <mesh position={[0, 3.55, 1.55]} material={mats.structure.columnDark} castShadow>
          <boxGeometry args={[8.8, 0.24, 3.1]} />
        </mesh>
        <mesh position={[0, 3.45, 1.55]} material={mats.walls.woodBaseboard}>
          <boxGeometry args={[8.4, 0.08, 2.7]} />
        </mesh>
        {/* Canopy Support Columns */}
        <mesh position={[-4.0, 1.75, 2.85]} material={mats.structure.columnDark} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 3.5, 12]} />
        </mesh>
        <mesh position={[4.0, 1.75, 2.85]} material={mats.structure.columnDark} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 3.5, 12]} />
        </mesh>
        {/* Physical 3D Illuminated WILLOW HEADQUARTERS Facade Sign mounted on Canopy */}
        <group position={[0, 4.3, 3.05]}>
          <mesh material={mats.structure.columnDark} castShadow>
            <boxGeometry args={[7.4, 1.55, 0.18]} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <planeGeometry args={[7.2, 1.44]} />
            <meshStandardMaterial map={hqSignTexture} roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Three Stacked Structural Floors */}
      {([0, 1, 2] as const).map((floor) => {
        const y = getFloorY(floor);
        const floorVisible = floor <= maxVisibleFloor;
        const isCutawayTop = activeFloorView !== 'all' && floor === maxVisibleFloor;
        const floorRooms = rooms.filter((r) => r.floor === floor);
        const floorWorkstations = workstations.filter((ws) => ws.floor === floor);

        // Compute stairwell + elevator cutout coordinates for upper structural slabs (F2 & F3)
        // Shaft cutout covers X: -6..+2, Z: -15..-9 (8m wide x 6m deep along North wall)
        const shaftMinX = VERTICAL_CORE.stairs.minX; // -6
        const shaftMaxX = VERTICAL_CORE.elevator.maxX; // +2

        return (
          <group key={floor} position={[0, y, 0]} visible={floorVisible}>
            {/* Structural Slab — solid on Ground Floor, cleanly notched around Stairs+Elevator on F2 & F3 */}
            {floor === 0 ? (
              <mesh position={[0, -0.14, 0]} material={mats.structure.slabEdge} receiveShadow>
                <boxGeometry
                  args={[
                    BUILDING_CONFIG.width + 0.4,
                    BUILDING_CONFIG.slabThickness,
                    BUILDING_CONFIG.depth + 0.4,
                  ]}
                />
              </mesh>
            ) : (
              <group>
                {/* Main South & Center slab (Z: -9 to +15, full 44m width) */}
                <mesh position={[0, -0.14, 3.0]} material={mats.structure.slabEdge} receiveShadow castShadow>
                  <boxGeometry args={[BUILDING_CONFIG.width + 0.4, BUILDING_CONFIG.slabThickness, 24.4]} />
                </mesh>
                {/* North-West slab beside stair shaft (X: -22 to -6, Z: -15 to -9) */}
                <mesh
                  position={[(-22 + shaftMinX) / 2, -0.14, -12.0]}
                  material={mats.structure.slabEdge}
                  receiveShadow
                >
                  <boxGeometry args={[shaftMinX - -22 + 0.2, BUILDING_CONFIG.slabThickness, 6.2]} />
                </mesh>
                {/* North-East slab beside elevator shaft (X: +2 to +22, Z: -15 to -9) */}
                <mesh
                  position={[(shaftMaxX + 22) / 2, -0.14, -12.0]}
                  material={mats.structure.slabEdge}
                  receiveShadow
                >
                  <boxGeometry args={[22 - shaftMaxX + 0.2, BUILDING_CONFIG.slabThickness, 6.2]} />
                </mesh>
              </group>
            )}

            {/* Architectural Exterior Slab Fascia Bands (All 4 Facades) */}
            <mesh position={[0, -0.14, 15.22]} material={mats.walls.woodBaseboard}>
              <boxGeometry args={[BUILDING_CONFIG.width + 0.6, 0.34, 0.1]} />
            </mesh>
            <mesh position={[0, -0.14, -15.22]} material={mats.walls.woodBaseboard}>
              <boxGeometry args={[BUILDING_CONFIG.width + 0.6, 0.34, 0.1]} />
            </mesh>
            <mesh position={[22.22, -0.14, 0]} material={mats.walls.woodBaseboard}>
              <boxGeometry args={[0.1, 0.34, BUILDING_CONFIG.depth + 0.6]} />
            </mesh>
            <mesh position={[-22.22, -0.14, 0]} material={mats.walls.woodBaseboard}>
              <boxGeometry args={[0.1, 0.34, BUILDING_CONFIG.depth + 0.6]} />
            </mesh>

            {/* Modern Architectural Vertical Cedar Sun-Shade Louver Fins (South & East corners) */}
            {[-21.2, -20.6, -20.0, 20.0, 20.6, 21.2].map((lx) => {
              if (floor === 2 && lx < -12) return null;
              const finH = isCutawayTop ? 3.3 : BUILDING_CONFIG.wallHeight - 0.15;
              return (
                <mesh
                  key={`fin-s-${floor}-${lx}`}
                  position={[lx, finH / 2 + 0.05, 15.16]}
                  material={mats.walls.woodPartitionLower}
                  castShadow
                >
                  <boxGeometry args={[0.1, finH, 0.24]} />
                </mesh>
              );
            })}
            {[-14.2, -13.6, 13.6, 14.2].map((lz) => {
              const finH = isCutawayTop ? 3.3 : BUILDING_CONFIG.wallHeight - 0.15;
              return (
                <mesh
                  key={`fin-e-${floor}-${lz}`}
                  position={[22.16, finH / 2 + 0.05, lz]}
                  material={mats.walls.woodPartitionLower}
                  castShadow
                >
                  <boxGeometry args={[0.24, finH, 0.1]} />
                </mesh>
              );
            })}

            {/* Exterior Structural Columns */}
            {[-21.85, -11, 0, 11, 21.85].map((cx) =>
              [-14.85, 14.85].map((cz) => {
                if (floor === 2 && cx < -12 && cz > 2) return null;
                return (
                  <mesh
                    key={`${floor}-${cx}-${cz}`}
                    position={[cx, (isCutawayTop ? 3.45 : BUILDING_CONFIG.wallHeight) / 2, cz]}
                    material={mats.structure.columnDark}
                    castShadow
                  >
                    <boxGeometry
                      args={[0.36, isCutawayTop ? 3.45 : BUILDING_CONFIG.wallHeight, 0.36]}
                    />
                  </mesh>
                );
              }),
            )}

            {/* Room Floor Plates & Nameplates */}
            {floorRooms.map((room) => (
              <RoomFloorPlate
                key={room.id}
                room={room}
                isSelected={selectedRoomId === room.id}
                showLabel={
                  interactionMode === 'management' &&
                  showRoomLabels &&
                  floorVisible &&
                  (activeFloorView === 'all'
                    ? room.category === 'outdoor'
                    : room.floor === activeFloorView)
                }
                onSelect={onSelectRoom}
              />
            ))}

            {/* Deduplicated Walls, Sunlit Windows, Glass Partitions & Doors */}
            <WallSystem floor={floor} isCutawayTop={isCutawayTop} />

            {/* Room Furniture & Interior Decorations */}
            {floor === 0 && <GroundFloorInterior />}
            {floor === 1 && <SecondFloorInterior />}
            {floor === 2 && <ThirdFloorInterior />}

            {/* Ceiling light fixtures on floors underneath another visible floor */}
            {floor < maxVisibleFloor && <CeilingLightFixtures />}

            {/* Detailed Interactive Workstations */}
            {floorWorkstations.map((ws) => (
              <DetailedWorkstation
                key={ws.id}
                workstation={ws}
                isSelected={selectedWorkstationId === ws.id}
                onSelect={onSelectWorkstation}
              />
            ))}
          </group>
        );
      })}

      {/* Landscaped Outdoor Willow Garden, Patio & Perimeter Trees */}
      <GardenArea />

      {/* Walkable 18-step Switchback Staircases connecting F1->F2 and F2->F3 */}
      <group visible={maxVisibleFloor >= 0}>
        <SwitchbackStaircase baseY={getFloorY(0)} />
      </group>
      <group visible={maxVisibleFloor >= 1}>
        <SwitchbackStaircase baseY={getFloorY(1)} />
      </group>

      {/* Working Animated 3-Storey Panoramic Glass Elevator */}
      <GlassElevator maxVisibleFloor={maxVisibleFloor} />

      {/* Modern Rooftop Deck, Glass Atrium Skylight, HVAC & Solar Array (All Floors exterior view) */}
      <group position={[0, getFloorY(2) + BUILDING_CONFIG.floorHeight - 0.14, 0]} visible={showRoof}>
        {/* Main Roof Overhang (leaves SW Sky Terrace open-air!) */}
        <mesh position={[0, 0.1, -6.6]} material={mats.structure.roofDeck} castShadow receiveShadow>
          <boxGeometry args={[BUILDING_CONFIG.width + 1.2, 0.34, 17.6]} />
        </mesh>
        <mesh position={[5.2, 0.1, 8.9]} material={mats.structure.roofDeck} castShadow receiveShadow>
          <boxGeometry args={[34.8, 0.34, 13.4]} />
        </mesh>
        {/* Warm Architectural Roof Parapet Trim */}
        <mesh position={[0, 0.32, -15.3]} material={mats.structure.columnDark}>
          <boxGeometry args={[BUILDING_CONFIG.width + 1.3, 0.3, 0.25]} />
        </mesh>
        <mesh position={[5.2, 0.32, 15.5]} material={mats.structure.columnDark}>
          <boxGeometry args={[34.9, 0.3, 0.25]} />
        </mesh>
        <mesh position={[22.5, 0.32, 0.1]} material={mats.structure.columnDark}>
          <boxGeometry args={[0.25, 0.3, BUILDING_CONFIG.depth + 1.4]} />
        </mesh>
        <mesh position={[-22.5, 0.32, -6.6]} material={mats.structure.columnDark}>
          <boxGeometry args={[0.25, 0.3, 17.6]} />
        </mesh>
        {/* Central Glass Skylight Atrium with architectural framing ribs */}
        <group position={[1.5, 0.42, -7.5]}>
          <mesh>
            <boxGeometry args={[12.0, 0.28, 7.4]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#7DD3FC"
              emissiveIntensity={0.28}
              roughness={0.12}
              metalness={0.18}
            />
          </mesh>
          <mesh position={[0, -0.1, 0]} material={mats.structure.columnDark}>
            <boxGeometry args={[12.4, 0.16, 7.8]} />
          </mesh>
          {[-4, -2, 0, 2, 4].map((rx) => (
            <mesh key={rx} position={[rx, 0.16, 0]} material={mats.structure.columnDark}>
              <boxGeometry args={[0.12, 0.08, 7.6]} />
            </mesh>
          ))}
        </group>

        {/* Clean Modern Rooftop Solar Panel Array (East roof bay) */}
        {[12.5, 16.5].map((sx) =>
          [5.5, 10.2].map((sz) => (
            <group key={`solar-${sx}-${sz}`} position={[sx, 0.46, sz]} rotation={[0.22, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[3.2, 0.08, 2.2]} />
                <meshStandardMaterial color="#1E3A5F" roughness={0.22} metalness={0.55} flatShading />
              </mesh>
              <mesh position={[0, -0.14, 0]}>
                <boxGeometry args={[2.8, 0.22, 0.16]} />
                <meshStandardMaterial color="#475569" flatShading />
              </mesh>
            </group>
          )),
        )}

        {/* Rooftop HVAC Mechanical Housing (North-West corner) */}
        <group position={[-15.5, 0.28, -9.5]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[4.4, 1.1, 2.6]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.62} flatShading />
          </mesh>
          {[-1.1, 1.1].map((fx, i) => (
            <mesh key={i} position={[fx, 1.14, 0]}>
              <cylinderGeometry args={[0.68, 0.72, 0.12, 8]} />
              <meshStandardMaterial color="#334155" roughness={0.5} flatShading />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
