import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import type { ComponentRef } from 'react';
import type { FloorViewMode } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getFloorY } from '../blueprint';
import { PlayerAvatar } from '../characters/PlayerAvatar';
import { BlueprintMassingView } from '../structure/BlueprintMassingView';

/**
 * Management camera rig that smoothly repositions elevation when switching floors.
 */
function ManagementCameraRig({ activeFloorView }: { activeFloorView: FloorViewMode }) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);

  useEffect(() => {
    const targetY =
      activeFloorView === 'all' ? 3.5 : getFloorY(activeFloorView) + 0.6;
    const camPos: [number, number, number] =
      activeFloorView === 'all'
        ? [44, 34, 46]
        : [30, targetY + 28, 34];

    camera.position.set(...camPos);
    if (controlsRef.current) {
      controlsRef.current.target.set(3, targetY, 2);
      controlsRef.current.update();
    } else {
      camera.lookAt(3, targetY, 2);
    }
  }, [activeFloorView, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[2, 3.5, 1]}
      enableDamping
      dampingFactor={0.08}
      minDistance={10}
      maxDistance={85}
      maxPolarAngle={Math.PI / 2.08}
      minPolarAngle={0.18}
    />
  );
}

/**
 * Main 3D Willow Headquarters scene canvas.
 * Currently renders Stage 1 Architectural Massing Layout; Stages 2-5 plug full
 * structure, room interiors, upgraded characters, and office life simulation here.
 */
export function OfficeScene() {
  const rooms = useOfficeStore((s) => s.rooms);
  const workstations = useOfficeStore((s) => s.workstations);
  const agents = useOfficeStore((s) => s.agents);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const activeFloorView = useOfficeStore((s) => s.activeFloorView);
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const selectRoom = useOfficeStore((s) => s.selectRoom);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const clearSelection = useOfficeStore((s) => s.clearSelection);

  return (
    <Canvas
      shadows
      camera={{ position: [44, 34, 46], fov: 42, near: 0.2, far: 250 }}
      onPointerMissed={() => clearSelection()}
      className="h-full w-full"
    >
      <BlueprintMassingView
        rooms={rooms}
        workstations={workstations}
        activeFloorView={activeFloorView}
        selectedRoomId={selectedTarget?.type === 'room' ? selectedTarget.id : null}
        selectedWorkstationId={
          selectedTarget?.type === 'workstation' ? selectedTarget.id : null
        }
        onSelectRoom={selectRoom}
        onSelectWorkstation={selectWorkstation}
      />

      {interactionMode === 'management' ? (
        <ManagementCameraRig activeFloorView={activeFloorView} />
      ) : (
        <PlayerAvatar agents={agents} workstations={workstations} />
      )}
    </Canvas>
  );
}
