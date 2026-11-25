import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ComponentRef } from 'react';
import * as THREE from 'three';
import type { FloorViewMode } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getFloorY } from '../blueprint';
import { OfficeCharactersLayer } from '../characters/OfficeCharactersLayer';
import { PlayerAvatar } from '../characters/PlayerAvatar';
import { InteractiveSeatsLayer } from '../furniture/InteractiveSeatsLayer';
import { BuildingStructure } from '../structure/BuildingStructure';

function ManagementCameraRig({ activeFloorView }: { activeFloorView: FloorViewMode }) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraFocusTarget = useOfficeStore((s) => s.cameraFocusTarget);

  const desiredPosRef = useRef(new THREE.Vector3(44, 34, 46));
  const desiredLookRef = useRef(new THREE.Vector3(3, 4.5, 2));
  const isGlidingRef = useRef(false);
  const hasInitializedRef = useRef(false);

  // Immediately yield camera glide whenever the user drags, pans, or scrolls manually
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onUserStart = () => {
      isGlidingRef.current = false;
      controls.enableDamping = true;
    };
    controls.addEventListener('start', onUserStart);
    return () => {
      controls.removeEventListener('start', onUserStart);
    };
  }, []);

  useEffect(() => {
    if (cameraFocusTarget) {
      const [dx, dy, dz] = cameraFocusTarget.position;
      const [lx, ly, lz] = cameraFocusTarget.lookAt;
      // When jumping across storeys (e.g. F1 -> F3 Staff Zoom), start glide neatly on the target floor
      // instead of flying straight up through floor slabs and desks!
      if (Math.abs(camera.position.y - dy) > 3.5) {
        camera.position.set(dx + 2.8, dy + 2.4, dz + 2.8);
        if (controlsRef.current) {
          controlsRef.current.target.set(lx, ly, lz);
          controlsRef.current.update();
        }
      }
      desiredPosRef.current.set(dx, dy, dz);
      desiredLookRef.current.set(lx, ly, lz);
      isGlidingRef.current = true;
      return;
    }

    const targetY =
      activeFloorView === 'all' ? 4.5 : getFloorY(activeFloorView) + 0.8;
    const camPos: [number, number, number] =
      activeFloorView === 'all'
        ? [44, 34, 46]
        : [28, targetY + 28, 34];

    desiredPosRef.current.set(...camPos);
    desiredLookRef.current.set(3, targetY, 2);

    // Snap cleanly on initial page load, then smoothly glide on every subsequent switch!
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredLookRef.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(desiredLookRef.current);
      }
      isGlidingRef.current = false;
    } else {
      isGlidingRef.current = true;
    }
  }, [activeFloorView, camera, cameraFocusTarget]);

  useFrame((_, delta) => {
    if (!isGlidingRef.current) return;
    const controls = controlsRef.current;
    const alpha = 1 - Math.exp(-Math.min(delta, 0.08) * 9.0);

    if (controls) controls.enableDamping = false;
    camera.position.lerp(desiredPosRef.current, alpha);
    if (controls) {
      controls.target.lerp(desiredLookRef.current, alpha);
      controls.update();
    } else {
      camera.lookAt(desiredLookRef.current);
    }

    const posDone = camera.position.distanceTo(desiredPosRef.current) < 0.08;
    const lookDone = !controls || controls.target.distanceTo(desiredLookRef.current) < 0.08;
    if (posDone && lookDone) {
      camera.position.copy(desiredPosRef.current);
      if (controls) {
        controls.target.copy(desiredLookRef.current);
        controls.update();
        controls.enableDamping = true;
      }
      isGlidingRef.current = false;
    }
  });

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
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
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

      {/* Interactive Click-to-Sit Chairs, Sofas, Benches & CEO Executive Chair */}
      <InteractiveSeatsLayer
        workstations={workstations}
        activeFloorView={activeFloorView}
        interactionMode={interactionMode}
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
