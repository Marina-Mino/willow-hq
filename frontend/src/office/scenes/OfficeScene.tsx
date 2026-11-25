import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import type { ComponentRef } from 'react';
import type { FloorViewMode } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getFloorY } from '../blueprint';
import { OfficeCharactersLayer } from '../characters/OfficeCharactersLayer';
import { PlayerAvatar } from '../characters/PlayerAvatar';
import { BuildingStructure } from '../structure/BuildingStructure';

function ManagementCameraRig({ activeFloorView }: { activeFloorView: FloorViewMode }) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraFocusTarget = useOfficeStore((s) => s.cameraFocusTarget);

  useEffect(() => {
    if (cameraFocusTarget) {
      camera.position.set(...cameraFocusTarget.position);
      if (controlsRef.current) {
        controlsRef.current.target.set(...cameraFocusTarget.lookAt);
        controlsRef.current.update();
      } else {
        camera.lookAt(...cameraFocusTarget.lookAt);
      }
      return;
    }

    const targetY =
      activeFloorView === 'all' ? 4.5 : getFloorY(activeFloorView) + 0.8;
    const camPos: [number, number, number] =
      activeFloorView === 'all'
        ? [44, 34, 46]
        : [28, targetY + 28, 34];

    camera.position.set(...camPos);
    if (controlsRef.current) {
      controlsRef.current.target.set(3, targetY, 2);
      controlsRef.current.update();
    } else {
      camera.lookAt(3, targetY, 2);
    }
  }, [activeFloorView, camera, cameraFocusTarget]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[3, 4.5, 2]}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.8}
      maxDistance={90}
      maxPolarAngle={Math.PI / 2.08}
      minPolarAngle={0.18}
    />
  );
}

/**
 * Main 3D Willow Headquarters scene canvas.
 */
export function OfficeScene() {
  const rooms = useOfficeStore((s) => s.rooms);
  const workstations = useOfficeStore((s) => s.workstations);
  const agents = useOfficeStore((s) => s.agents);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const activeFloorView = useOfficeStore((s) => s.activeFloorView);
  const lightingMood = useOfficeStore((s) => s.lightingMood);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectRoom = useOfficeStore((s) => s.selectRoom);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const clearSelection = useOfficeStore((s) => s.clearSelection);

  return (
    <Canvas
      shadows
      camera={{ position: [44, 34, 46], fov: 42, near: 0.2, far: 260 }}
      onPointerMissed={() => clearSelection()}
      className="h-full w-full"
    >
      <BuildingStructure
        rooms={rooms}
        workstations={workstations}
        activeFloorView={activeFloorView}
        lightingMood={lightingMood}
        interactionMode={interactionMode}
        showRoomLabels={showRoomLabels}
        selectedRoomId={selectedTarget?.type === 'room' ? selectedTarget.id : null}
        selectedWorkstationId={
          selectedTarget?.type === 'workstation' ? selectedTarget.id : null
        }
        onSelectRoom={selectRoom}
        onSelectWorkstation={selectWorkstation}
      />

      {/* Articulated Stylized Employees & Reusable Lively Agent Avatars */}
      <OfficeCharactersLayer
        agents={agents}
        workstations={workstations}
        activeFloorView={activeFloorView}
        selectedAgentId={selectedTarget?.type === 'agent' ? selectedTarget.id : null}
        onSelectAgent={selectAgent}
      />

      {interactionMode === 'management' ? (
        <ManagementCameraRig activeFloorView={activeFloorView} />
      ) : (
        <PlayerAvatar agents={agents} workstations={workstations} />
      )}
    </Canvas>
  );
}
