import { memo, useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorViewMode, InteractionMode, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getAllInteractiveSeats } from '../blueprint';

interface InteractiveSeatsLayerProps {
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  interactionMode: InteractionMode;
}

// Shared static hit geometry & invisible material across all 90+ clickable seats (1 geometry + 1 material!)
const SEAT_HIT_GEO = new THREE.CylinderGeometry(0.36, 0.36, 0.72, 8);
const SEAT_HIT_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});
const SEAT_RING_GEO = new THREE.RingGeometry(0.32, 0.44, 20);
const SEAT_HOVER_MAT = new THREE.MeshStandardMaterial({
  color: '#FF5488',
  emissive: '#FF5488',
  emissiveIntensity: 0.65,
});
const SEAT_NEARBY_MAT = new THREE.MeshStandardMaterial({
  color: '#34D399',
  emissive: '#34D399',
  emissiveIntensity: 0.65,
});

/**
 * Clickable seat layer across all 3 floors (CEO Executive Chair, department desk chairs,
 * conference/meeting/cafeteria chairs, sofas, barstools, and garden benches).
 * Subscribes locally to activeSeat/nearbySeat so walking near chairs never re-renders BuildingStructure.
 */
export const InteractiveSeatsLayer = memo(function InteractiveSeatsLayer({
  workstations,
  activeFloorView,
  interactionMode,
}: InteractiveSeatsLayerProps) {
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const activeSeatId = useOfficeStore((s) => s.activeSeat?.id ?? null);
  const nearbySeatId = useOfficeStore((s) => s.nearbySeat?.id ?? null);
  const sitInSeat = useOfficeStore((s) => s.sitInSeat);

  const allSeats = useMemo(() => getAllInteractiveSeats(workstations), [workstations]);
  const activeSeatFloor = activeFloorView === 'all' ? 0 : activeFloorView;

  const visibleSeats = useMemo(
    () =>
      allSeats.filter((seat) => {
        if (seat.floor !== activeSeatFloor) return false;
        if (
          interactionMode === 'management' &&
          seat.workstationId &&
          seat.workstationId !== 'ws-ceo-master'
        ) {
          return false;
        }
        return true;
      }),
    [allSeats, interactionMode, activeSeatFloor],
  );

  return (
    <group>
      {visibleSeats.map((seat) => {
        const isHovered = hoveredSeatId === seat.id;
        const isNearby = interactionMode === 'exploration' && nearbySeatId === seat.id;
        const isActive = activeSeatId === seat.id;

        const handleClick = (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          sitInSeat(seat);
        };

        return (
          <group key={seat.id} position={seat.position}>
            <mesh
              position={[0, 0.44, 0]}
              geometry={SEAT_HIT_GEO}
              material={SEAT_HIT_MAT}
              onClick={handleClick}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSeatId(seat.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredSeatId((prev) => (prev === seat.id ? null : prev));
                document.body.style.cursor = 'auto';
              }}
            />

            {(isHovered || isNearby) && !isActive && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.055, 0]}
                geometry={SEAT_RING_GEO}
                material={isHovered ? SEAT_HOVER_MAT : SEAT_NEARBY_MAT}
              />
            )}
          </group>
        );
      })}
    </group>
  );
});
