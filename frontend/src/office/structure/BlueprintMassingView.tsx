import { useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { FloorNumber, FloorViewMode, RoomDefinition, Workstation } from '../../agents/types';
import {
  BUILDING_CONFIG,
  VERTICAL_CORE,
  getFloorY,
  getRectDimensions,
} from '../blueprint';
import { LabelSprite } from './LabelSprite';

interface BlueprintMassingViewProps {
  rooms: RoomDefinition[];
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  selectedRoomId: string | null;
  selectedWorkstationId: string | null;
  onSelectRoom: (roomId: string) => void;
  onSelectWorkstation: (workstationId: string) => void;
}

const FLOOR_MATERIAL_COLORS: Record<RoomDefinition['floorMaterial'], string> = {
  wood: '#E5CFAF',
  walnut: '#A98467',
  tile: '#DCE3E8',
  carpet: '#C7D6E4',
  stone: '#D6D3CD',
  grass: '#76C159',
  terrace: '#C6B39B',
};

function RoomMassingBlock({
  room,
  isSelected,
  showLabel,
  onSelect,
}: {
  room: RoomDefinition;
  isSelected: boolean;
  showLabel: boolean;
  onSelect: (roomId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { width, depth, area, centerX, centerZ } = getRectDimensions(room.bounds);
  const floorY = getFloorY(room.floor);
  const wallH = room.category === 'outdoor' ? 0.14 : 1.05;
  const isCore = room.id.includes('stairs') || room.id.includes('elevator');

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(room.id);
  };

  return (
    <group position={[centerX, floorY, centerZ]}>
      {/* Room floor plate */}
      <mesh
        position={[0, 0.04, 0]}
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
        <boxGeometry args={[width - 0.14, 0.08, depth - 0.14]} />
        <meshStandardMaterial
          color={
            isSelected
              ? '#38BDF8'
              : hovered
                ? '#BAE6FD'
                : FLOOR_MATERIAL_COLORS[room.floorMaterial]
          }
          roughness={0.82}
        />
      </mesh>

      {/* Low architectural perimeter border showing room boundaries */}
      {room.category !== 'outdoor' && (
        <group>
          <mesh position={[0, 0.1, -depth / 2 + 0.09]}>
            <boxGeometry args={[width - 0.12, 0.08, 0.12]} />
            <meshStandardMaterial color={room.accentColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.1, depth / 2 - 0.09]}>
            <boxGeometry args={[width - 0.12, 0.08, 0.12]} />
            <meshStandardMaterial color={room.accentColor} roughness={0.6} />
          </mesh>
          <mesh position={[-width / 2 + 0.09, 0.1, 0]}>
            <boxGeometry args={[0.12, 0.08, depth - 0.12]} />
            <meshStandardMaterial color={room.accentColor} roughness={0.6} />
          </mesh>
          <mesh position={[width / 2 - 0.09, 0.1, 0]}>
            <boxGeometry args={[0.12, 0.08, depth - 0.12]} />
            <meshStandardMaterial color={room.accentColor} roughness={0.6} />
          </mesh>

          {/* Translucent low architectural massing walls (full walls come in Stage 2) */}
          {room.walls.north !== 'open' && (
            <mesh position={[0, wallH / 2 + 0.08, -depth / 2 + 0.08]}>
              <boxGeometry args={[width - 0.16, wallH, 0.12]} />
              <meshStandardMaterial
                color={room.walls.north === 'glass' ? '#93C5FD' : '#F1EDE6'}
                transparent
                opacity={room.walls.north === 'glass' ? 0.35 : 0.65}
              />
            </mesh>
          )}
          {room.walls.south !== 'open' && (
            <mesh position={[0, wallH / 2 + 0.08, depth / 2 - 0.08]}>
              <boxGeometry args={[width - 0.16, wallH, 0.12]} />
              <meshStandardMaterial
                color={room.walls.south === 'glass' ? '#93C5FD' : '#F1EDE6'}
                transparent
                opacity={room.walls.south === 'glass' ? 0.35 : 0.65}
              />
            </mesh>
          )}
          {room.walls.east !== 'open' && (
            <mesh position={[width / 2 - 0.08, wallH / 2 + 0.08, 0]}>
              <boxGeometry args={[0.12, wallH, depth - 0.16]} />
              <meshStandardMaterial
                color={room.walls.east === 'glass' ? '#93C5FD' : '#F1EDE6'}
                transparent
                opacity={room.walls.east === 'glass' ? 0.35 : 0.65}
              />
            </mesh>
          )}
          {room.walls.west !== 'open' && (
            <mesh position={[-width / 2 + 0.08, wallH / 2 + 0.08, 0]}>
              <boxGeometry args={[0.12, wallH, depth - 0.16]} />
              <meshStandardMaterial
                color={room.walls.west === 'glass' ? '#93C5FD' : '#F1EDE6'}
                transparent
                opacity={room.walls.west === 'glass' ? 0.35 : 0.65}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Doorway threshold markers (emerald = door, sky = open arch) */}
      {room.doors.map((door, idx) => {
        const localPos: [number, number, number] =
          door.side === 'north'
            ? [door.center - centerX, 0.16, -depth / 2 + 0.12]
            : door.side === 'south'
              ? [door.center - centerX, 0.16, depth / 2 - 0.12]
              : door.side === 'east'
                ? [width / 2 - 0.12, 0.16, door.center - centerZ]
                : [-width / 2 + 0.12, 0.16, door.center - centerZ];
        const size: [number, number, number] =
          door.side === 'north' || door.side === 'south'
            ? [Math.min(door.width, width - 0.4), 0.14, 0.28]
            : [0.28, 0.14, Math.min(door.width, depth - 0.4)];

        return (
          <mesh key={idx} position={localPos}>
            <boxGeometry args={size} />
            <meshStandardMaterial
              color={door.kind === 'open-arch' ? '#38BDF8' : '#10B981'}
              emissive={door.kind === 'open-arch' ? '#0284C7' : '#059669'}
              emissiveIntensity={0.35}
            />
          </mesh>
        );
      })}

      {/* Crisp WebGL billboard badge — zero DOM portals, always cleanly behind HUD */}
      <LabelSprite
        position={[0, isCore ? 1.75 : 1.55, 0]}
        title={room.shortLabel}
        subtitle={`${area} m²${room.reservedForFutureAgents ? ' · Future Agents' : ''}`}
        accentColor={room.accentColor}
        selected={isSelected}
        visible={showLabel}
        scale={isCore ? [3.3, 0.95, 1] : [4.6, 1.3, 1]}
        onClick={() => onSelect(room.id)}
      />
    </group>
  );
}

function WorkstationSlotMarker({
  workstation,
  isSelected,
  onSelect,
}: {
  workstation: Workstation;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const occupied = workstation.assignedAgentId !== null;
  return (
    <group
      position={workstation.position}
      rotation={[0, workstation.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(workstation.id);
      }}
    >
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2.1, 0.72, 1.05]} />
        <meshStandardMaterial
          color={isSelected ? '#38BDF8' : occupied ? '#F59E0B' : '#F8FAFC'}
          roughness={0.6}
        />
      </mesh>
      <mesh position={[0, 0.9, 0.65]}>
        <cylinderGeometry args={[0.25, 0.25, 0.14, 12]} />
        <meshStandardMaterial color={occupied ? '#10B981' : '#94A3B8'} />
      </mesh>
    </group>
  );
}

/**
 * Stage 1 Architectural Layout Massing View.
 * Keeps floor groups mounted with `visible` toggling for instant 0ms floor switching
 * and zero React 19 / Drei Html unmount race conditions.
 */
export function BlueprintMassingView({
  rooms,
  workstations,
  activeFloorView,
  selectedRoomId,
  selectedWorkstationId,
  onSelectRoom,
  onSelectWorkstation,
}: BlueprintMassingViewProps) {
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;
  const stairsDim = getRectDimensions(VERTICAL_CORE.stairs);
  const elevDim = getRectDimensions(VERTICAL_CORE.elevatorShaft);
  const totalHeight = (maxVisibleFloor + 1) * BUILDING_CONFIG.floorHeight;

  return (
    <group>
      {/* Sky & warm daylight */}
      <color attach="background" args={['#A6DCFA']} />
      <fog attach="fog" args={['#A6DCFA', 70, 145]} />
      <ambientLight intensity={0.78} color="#FFF9F0" />
      <hemisphereLight args={['#E0F2FE', '#9EA890', 0.55]} />
      <directionalLight
        position={[26, 40, 28]}
        intensity={1.15}
        color="#FFF5E4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
      />

      {/* Base terrain grounds */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4, -0.22, 2]} receiveShadow>
        <planeGeometry args={[120, 100]} />
        <meshStandardMaterial color="#87C96B" roughness={0.95} />
      </mesh>

      {/* Floors 0, 1, 2 kept mounted with visibility toggled for instant cutaway switching */}
      {([0, 1, 2] as const).map((floor) => {
        const y = getFloorY(floor);
        const floorVisible = floor <= maxVisibleFloor;
        const isTopVisible = floor === maxVisibleFloor;
        const floorRooms = rooms.filter((r) => r.floor === floor);
        const floorWorkstations = workstations.filter((ws) => ws.floor === floor);

        return (
          <group key={floor} visible={floorVisible}>
            {/* Structural slab */}
            <mesh position={[0, y - 0.12, 0]} receiveShadow castShadow>
              <boxGeometry
                args={[
                  BUILDING_CONFIG.width + 0.5,
                  BUILDING_CONFIG.slabThickness,
                  BUILDING_CONFIG.depth + 0.5,
                ]}
              />
              <meshStandardMaterial
                color={floor === 2 ? '#C8B6A2' : '#E5E1D8'}
                roughness={0.85}
              />
            </mesh>

            {/* Perimeter columns */}
            {[-21.8, -11, 0, 11, 21.8].map((cx) =>
              [-14.8, 14.8].map((cz) => (
                <mesh
                  key={`${floor}-${cx}-${cz}`}
                  position={[cx, y + BUILDING_CONFIG.floorHeight / 2, cz]}
                  castShadow
                >
                  <boxGeometry args={[0.32, BUILDING_CONFIG.floorHeight, 0.32]} />
                  <meshStandardMaterial
                    color="#475569"
                    transparent
                    opacity={isTopVisible ? 0.5 : 0.85}
                  />
                </mesh>
              )),
            )}

            {/* Staircase flights connecting this floor to the next */}
            {floor < 2 && floor < maxVisibleFloor && (
              <group>
                <mesh
                  position={[stairsDim.centerX - 1.1, y + 1.12, -11.0]}
                  rotation={[-0.51, 0, 0]}
                >
                  <boxGeometry args={[1.9, 0.16, 4.4]} />
                  <meshStandardMaterial color="#B08968" />
                </mesh>
                <mesh position={[stairsDim.centerX, y + 2.25, -13.9]}>
                  <boxGeometry args={[4.4, 0.18, 1.8]} />
                  <meshStandardMaterial color="#C8A98A" />
                </mesh>
                <mesh
                  position={[stairsDim.centerX + 1.1, y + 3.38, -11.0]}
                  rotation={[0.51, 0, 0]}
                >
                  <boxGeometry args={[1.9, 0.16, 4.4]} />
                  <meshStandardMaterial color="#B08968" />
                </mesh>
              </group>
            )}

            {/* Rooms */}
            {floorRooms.map((room) => (
              <RoomMassingBlock
                key={room.id}
                room={room}
                isSelected={selectedRoomId === room.id}
                showLabel={
                  floorVisible &&
                  (activeFloorView === 'all'
                    ? room.floor === 2 || room.category === 'outdoor'
                    : room.floor === activeFloorView)
                }
                onSelect={onSelectRoom}
              />
            ))}

            {/* Workstation slot markers */}
            {floorWorkstations.map((ws) => (
              <WorkstationSlotMarker
                key={ws.id}
                workstation={ws}
                isSelected={selectedWorkstationId === ws.id}
                onSelect={onSelectWorkstation}
              />
            ))}
          </group>
        );
      })}

      {/* Vertical Elevator Glass Shaft spanning visible floors */}
      <mesh position={[elevDim.centerX, totalHeight / 2, elevDim.centerZ]}>
        <boxGeometry args={[elevDim.width - 0.2, totalHeight, elevDim.depth - 0.2]} />
        <meshStandardMaterial
          color="#38BDF8"
          transparent
          opacity={0.28}
          roughness={0.15}
        />
      </mesh>

      {/* Willow Headquarters Entrance Sign Placeholder */}
      <LabelSprite
        position={[0, 3.8, 16.2]}
        title="WILLOW HEADQUARTERS"
        subtitle="Stage 1 — 3-Storey Architectural Layout (44m × 30m)"
        accentColor="#FBBF24"
        variant="sign"
        scale={[10.5, 2.5, 1]}
      />
    </group>
  );
}
