import { useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { FloorViewMode, InteractionMode, Workstation } from '../../agents/types';
import { getAllInteractiveSeats, type InteractiveSeat } from '../blueprint';

interface InteractiveSeatsLayerProps {
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  interactionMode: InteractionMode;
  activeSeatId: string | null;
  nearbySeatId: string | null;
  onSitInSeat: (seat: InteractiveSeat) => void;
}

/**
 * Clickable seat layer across all 3 floors (CEO Executive Chair, department desk chairs,
 * conference/meeting/cafeteria chairs, sofas, barstools, and garden benches).
 * Only mounts seats on visible floors so hidden upper floors never intercept clicks.
 */
export function InteractiveSeatsLayer({
  workstations,
  activeFloorView,
  interactionMode,
  activeSeatId,
  nearbySeatId,
  onSitInSeat,
}: InteractiveSeatsLayerProps) {
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const allSeats = useMemo(() => getAllInteractiveSeats(workstations), [workstations]);
  const maxVisibleFloor = activeFloorView === 'all' ? 2 : activeFloorView;

  const visibleSeats = useMemo(
    () =>
      allSeats.filter((seat) => {
        if (seat.floor > maxVisibleFloor) return false;
        // In Management Mode, keep standard department desks clickable as workstations while
        // letting the CEO Master Executive Chair + all sofas/conference/cafeteria/lounge chairs be directly clickable!
        if (
          interactionMode === 'management' &&
          seat.workstationId &&
          seat.workstationId !== 'ws-ceo-master'
        ) {
          return false;
        }
        return true;
      }),
    [allSeats, interactionMode, maxVisibleFloor],
  );

  return (
    <group>
      {visibleSeats.map((seat) => {
        const isHovered = hoveredSeatId === seat.id;
        const isNearby = interactionMode === 'exploration' && nearbySeatId === seat.id;
        const isActive = activeSeatId === seat.id;

        const handleClick = (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSitInSeat(seat);
        };

        return (
          <group key={seat.id} position={seat.position}>
            {/* Invisible compact cushion click target */}
            <mesh
              position={[0, 0.44, 0]}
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
            >
              <cylinderGeometry args={[0.36, 0.36, 0.72, 10]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* Cute pastel pink hover / nearby-sit indicator ring on the floor */}
            {(isHovered || isNearby) && !isActive && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
                <ringGeometry args={[0.32, 0.44, 24]} />
                <meshStandardMaterial
                  color={isHovered ? '#FF5488' : '#34D399'}
                  emissive={isHovered ? '#FF5488' : '#34D399'}
                  emissiveIntensity={0.65}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
