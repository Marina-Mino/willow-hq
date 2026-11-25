import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorNumber } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { BUILDING_CONFIG, VERTICAL_CORE, getFloorY, getRectDimensions } from '../blueprint';
import { getHqMaterials } from '../materials/hqMaterials';

interface GlassElevatorProps {
  maxVisibleFloor: FloorNumber;
}

/**
 * Interactive 3-storey panoramic glass elevator inside VERTICAL_CORE.elevatorShaft.
 * Smoothly animates vertical cab travel and sliding glass doors via useFrame.
 */
export function GlassElevator({ maxVisibleFloor }: GlassElevatorProps) {
  const mats = getHqMaterials();
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const setElevatorCurrentY = useOfficeStore((s) => s.setElevatorCurrentY);
  const setElevatorArrived = useOfficeStore((s) => s.setElevatorArrived);

  const cabRef = useRef<THREE.Group>(null);
  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);

  const currentYRef = useRef(0);
  const doorOpenRef = useRef(1); // 1 = open, 0 = closed

  const shaft = getRectDimensions(VERTICAL_CORE.elevatorShaft);
  const visibleHeight = (maxVisibleFloor + 1) * BUILDING_CONFIG.floorHeight;
  const cabH = 2.95;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetY = getFloorY(elevatorTargetFloor);
    const diff = targetY - currentYRef.current;

    if (Math.abs(diff) > 0.02) {
      // First smoothly close doors, then glide cab vertically
      if (doorOpenRef.current > 0.02) {
        doorOpenRef.current = Math.max(0, doorOpenRef.current - dt * 2.8);
      } else {
        const speed = 3.2;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        currentYRef.current += step;
        setElevatorCurrentY(currentYRef.current);
      }
    } else {
      currentYRef.current = targetY;
      setElevatorCurrentY(targetY);
      if (doorOpenRef.current < 0.99) {
        doorOpenRef.current = Math.min(1, doorOpenRef.current + dt * 2.5);
      } else {
        setElevatorArrived(elevatorTargetFloor);
      }
    }

    if (cabRef.current) {
      cabRef.current.position.y = currentYRef.current;
    }

    const slideOffset = doorOpenRef.current * 0.62;
    if (leftDoorRef.current) {
      leftDoorRef.current.position.x = -0.45 - slideOffset;
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.position.x = 0.45 + slideOffset;
    }
  });

  return (
    <group position={[shaft.centerX, 0, shaft.centerZ]}>
      {/* Panoramic Glass Shaft Corner Rails */}
      {[
        [-1.35, -1.55],
        [1.35, -1.55],
        [-1.35, 1.55],
        [1.35, 1.55],
      ].map(([rx, rz], idx) => (
        <mesh
          key={idx}
          position={[rx, visibleHeight / 2, rz]}
          material={mats.structure.elevatorMetal}
        >
          <boxGeometry args={[0.14, visibleHeight, 0.14]} />
        </mesh>
      ))}

      {/* Back & Side Panoramic Shaft Glass */}
      <mesh position={[0, visibleHeight / 2, -1.58]} material={mats.walls.glassExterior}>
        <boxGeometry args={[2.6, visibleHeight, 0.06]} />
      </mesh>
      <mesh position={[-1.38, visibleHeight / 2, 0]} material={mats.walls.glassInterior}>
        <boxGeometry args={[0.06, visibleHeight, 3.0]} />
      </mesh>
      <mesh position={[1.38, visibleHeight / 2, 0]} material={mats.walls.glassInterior}>
        <boxGeometry args={[0.06, visibleHeight, 3.0]} />
      </mesh>

      {/* Floor Stop Door Portals on South Side of Shaft (Z = +1.62) */}
      {([0, 1, 2] as const).map((floor) => {
        const y = getFloorY(floor);
        return (
          <group key={floor} position={[0, y, 1.62]} visible={floor <= maxVisibleFloor}>
            {/* Left & Right Portal Frames */}
            <mesh position={[-1.12, 1.4, 0]} material={mats.structure.elevatorMetal}>
              <boxGeometry args={[0.45, 2.8, 0.16]} />
            </mesh>
            <mesh position={[1.12, 1.4, 0]} material={mats.structure.elevatorMetal}>
              <boxGeometry args={[0.45, 2.8, 0.16]} />
            </mesh>
            <mesh position={[0, 2.9, 0]} material={mats.structure.elevatorMetal}>
              <boxGeometry args={[2.7, 0.24, 0.18]} />
            </mesh>
            {/* Illuminated Floor Call Indicator above door */}
            <mesh position={[0, 2.92, 0.1]}>
              <boxGeometry args={[0.55, 0.14, 0.03]} />
              <meshStandardMaterial
                color="#0F172A"
                emissive={elevatorTargetFloor === floor ? '#38BDF8' : '#F59E0B'}
                emissiveIntensity={0.7}
              />
            </mesh>
          </group>
        );
      })}

      {/* Animated Elevator Cab */}
      <group ref={cabRef} position={[0, 0, 0]}>
        {/* Cab Floor */}
        <mesh position={[0, 0.08, 0]} material={mats.structure.elevatorInterior} receiveShadow>
          <boxGeometry args={[2.46, 0.16, 2.82]} />
        </mesh>
        {/* Cab Roof + Soft Warm Light */}
        <mesh position={[0, cabH, 0]} material={mats.structure.elevatorMetal}>
          <boxGeometry args={[2.48, 0.14, 2.84]} />
        </mesh>
        <mesh position={[0, cabH - 0.09, 0]} material={mats.structure.ceilingLight}>
          <boxGeometry args={[1.6, 0.04, 1.8]} />
        </mesh>
        {/* Cab Back Panoramic Glass & Handrail */}
        <mesh position={[0, cabH / 2, -1.36]} material={mats.walls.glassInterior}>
          <boxGeometry args={[2.3, cabH - 0.2, 0.05]} />
        </mesh>
        <mesh position={[0, 1.0, -1.24]} material={mats.structure.elevatorMetal}>
          <boxGeometry args={[2.1, 0.06, 0.06]} />
        </mesh>
        {/* Cab Side Walls */}
        <mesh position={[-1.2, cabH / 2, 0]} material={mats.structure.elevatorInterior}>
          <boxGeometry args={[0.08, cabH - 0.16, 2.74]} />
        </mesh>
        <mesh position={[1.2, cabH / 2, 0]} material={mats.structure.elevatorInterior}>
          <boxGeometry args={[0.08, cabH - 0.16, 2.74]} />
        </mesh>
        {/* Cab Sliding Glass Doors (South face) */}
        <mesh ref={leftDoorRef} position={[-0.45, 1.38, 1.38]} material={mats.walls.glassExterior}>
          <boxGeometry args={[0.88, 2.6, 0.05]} />
        </mesh>
        <mesh ref={rightDoorRef} position={[0.45, 1.38, 1.38]} material={mats.walls.glassExterior}>
          <boxGeometry args={[0.88, 2.6, 0.05]} />
        </mesh>
      </group>
    </group>
  );
}
