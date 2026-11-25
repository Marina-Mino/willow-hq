import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Agent, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getFloorY } from '../blueprint';

interface PlayerAvatarProps {
  agents: Agent[];
  workstations: Workstation[];
}

const ROOM_BOUNDS = {
  minX: -21.2,
  maxX: 33.0,
  minZ: -14.2,
  maxZ: 22.8,
};

/**
 * Controllable low-poly player avatar for Exploration Mode.
 * Handles WASD/Arrow movement, smooth follow camera, and proximity interaction (E / Enter).
 * Full wall, stair, and elevator navigation is wired in Stages 2 & 6.
 */
export function PlayerAvatar({ agents, workstations }: PlayerAvatarProps) {
  const { camera } = useThree();
  const playerFloor = useOfficeStore((s) => s.playerFloor);
  const setNearbyInteractable = useOfficeStore((s) => s.setNearbyInteractable);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);

  const playerRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const positionRef = useRef(new THREE.Vector3(0, getFloorY(playerFloor), 11.0));
  const facingAngleRef = useRef(Math.PI);
  const cameraTargetRef = useRef(new THREE.Vector3(0, getFloorY(playerFloor) + 1.1, 11.0));
  const desiredCamPosRef = useRef(new THREE.Vector3(0, getFloorY(playerFloor) + 4.8, 16.5));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key);
      }

      if (key === 'e' || key === 'enter') {
        const nearby = useOfficeStore.getState().nearbyInteractable;
        if (nearby) {
          if (nearby.type === 'agent') {
            selectAgent(nearby.id);
          } else {
            selectWorkstation(nearby.id);
          }
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      setNearbyInteractable(null);
    };
  }, [selectAgent, selectWorkstation, setNearbyInteractable]);

  useFrame(({ clock }, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const keys = keysRef.current;

    let moveX = 0;
    let moveZ = 0;
    if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveX += 1;

    const isMoving = moveX !== 0 || moveZ !== 0;
    const speed = 4.6;

    const floorY = getFloorY(playerFloor);
    positionRef.current.y = floorY;

    if (isMoving) {
      const length = Math.hypot(moveX, moveZ);
      const nx = moveX / length;
      const nz = moveZ / length;

      const maxX = playerFloor === 0 ? ROOM_BOUNDS.maxX : 21.2;
      const maxZ = playerFloor === 0 ? ROOM_BOUNDS.maxZ : 14.2;

      positionRef.current.x = THREE.MathUtils.clamp(
        positionRef.current.x + nx * speed * clampedDelta,
        ROOM_BOUNDS.minX,
        maxX,
      );
      positionRef.current.z = THREE.MathUtils.clamp(
        positionRef.current.z + nz * speed * clampedDelta,
        ROOM_BOUNDS.minZ,
        maxZ,
      );

      const targetAngle = Math.atan2(nx, nz);
      let angleDiff = targetAngle - facingAngleRef.current;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      facingAngleRef.current += angleDiff * Math.min(1, clampedDelta * 12);
    }

    if (playerRef.current) {
      const walkBob = isMoving ? Math.abs(Math.sin(clock.getElapsedTime() * 10)) * 0.06 : 0;
      playerRef.current.position.set(
        positionRef.current.x,
        floorY + walkBob,
        positionRef.current.z,
      );
      playerRef.current.rotation.y = facingAngleRef.current;
    }

    // Simple walking limb swing
    const swing = isMoving ? Math.sin(clock.getElapsedTime() * 10) * 0.55 : 0;
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.7;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.7;

    // Smooth third-person follow camera
    desiredCamPosRef.current.set(
      positionRef.current.x,
      floorY + 5.2,
      positionRef.current.z + 6.4,
    );
    camera.position.lerp(desiredCamPosRef.current, Math.min(1, clampedDelta * 6));
    cameraTargetRef.current.set(
      positionRef.current.x,
      floorY + 1.05,
      positionRef.current.z - 0.5,
    );
    camera.lookAt(cameraTargetRef.current);

    // Check proximity to same-floor workstations for E-to-inspect prompt
    let closest: { type: 'agent' | 'workstation'; id: string; label: string } | null = null;
    let closestDist = 3.0;

    for (const ws of workstations) {
      if (ws.floor !== playerFloor) continue;
      const dist = Math.hypot(
        positionRef.current.x - ws.position[0],
        positionRef.current.z - ws.position[2],
      );
      if (dist < closestDist) {
        closestDist = dist;
        const assignedAgent = agents.find((a) => a.id === ws.assignedAgentId);
        if (assignedAgent) {
          closest = {
            type: 'agent',
            id: assignedAgent.id,
            label: assignedAgent.displayName,
          };
        } else {
          closest = {
            type: 'workstation',
            id: ws.id,
            label: ws.label,
          };
        }
      }
    }

    setNearbyInteractable(closest);
  });

  return (
    <group ref={playerRef} position={[-2.6, 0, 2.2]}>
      {/* Ground ring so player position is super clear */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.32, 0.42, 24]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.5}
        />
      </mesh>

      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.1, 0.25, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.26, 6, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.1, 0.25, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.26, 6, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>

      {/* Cozy sky-blue hoodie torso */}
      <mesh position={[0, 0.66, 0]} castShadow>
        <boxGeometry args={[0.42, 0.46, 0.26]} />
        <meshStandardMaterial color="#0284C7" roughness={0.75} />
      </mesh>

      {/* Arms */}
      <mesh ref={leftArmRef} position={[-0.27, 0.66, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.26, 6, 8]} />
        <meshStandardMaterial color="#0284C7" roughness={0.75} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.27, 0.66, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.26, 6, 8]} />
        <meshStandardMaterial color="#0284C7" roughness={0.75} />
      </mesh>

      {/* Head */}
      <group position={[0, 1.15, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.25, 16, 14]} />
          <meshStandardMaterial color="#FCD5B5" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.09, -0.02]} castShadow>
          <sphereGeometry args={[0.265, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        <mesh position={[-0.08, 0.01, 0.225]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.08, 0.01, 0.225]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
      </group>
    </group>
  );
}
