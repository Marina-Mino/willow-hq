import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Agent, FloorNumber, Rect2D, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import {
  BUILDING_CONFIG,
  VERTICAL_CORE,
  getFloorStructure,
  getFloorY,
} from '../blueprint';
import {
  CEO_PLAYER_APPEARANCE,
  type CharacterAnimation,
} from './characterTypes';
import { getLiveSimState } from '../simulation/officeSimulation';
import { StylizedCharacter } from './StylizedCharacter';

interface PlayerAvatarProps {
  agents: Agent[];
  workstations: Workstation[];
}

function isBlockedByColliders(x: number, z: number, colliders: Rect2D[]): boolean {
  for (const box of colliders) {
    if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ) {
      return true;
    }
  }
  return false;
}

/**
 * Controllable CEO player avatar for Exploration Mode using the upgraded StylizedCharacter rig.
 * Supports WASD/Arrow walking, G-to-wave greeting, wall collision, 18-step stair climbing,
 * and riding the animated 3-storey glass elevator.
 */
export function PlayerAvatar({ agents, workstations }: PlayerAvatarProps) {
  const { camera } = useThree();
  const setNearbyInteractable = useOfficeStore((s) => s.setNearbyInteractable);
  const setPlayerNearElevator = useOfficeStore((s) => s.setPlayerNearElevator);
  const setPlayerFloor = useOfficeStore((s) => s.setPlayerFloor);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);

  const [playerAnim, setPlayerAnim] = useState<CharacterAnimation>('standing');
  const playerAnimRef = useRef<CharacterAnimation>('standing');
  const waveUntilRef = useRef(0);

  const playerRef = useRef<THREE.Group>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const initialFloor = useOfficeStore.getState().playerFloor;
  const positionRef = useRef(new THREE.Vector3(0, getFloorY(initialFloor), 11.2));
  const stairBaseFloorRef = useRef<FloorNumber | null>(null);
  const facingAngleRef = useRef(Math.PI);
  const cameraTargetRef = useRef(new THREE.Vector3(0, getFloorY(initialFloor) + 1.1, 11.2));
  const desiredCamPosRef = useRef(new THREE.Vector3(0, getFloorY(initialFloor) + 6.8, 18.2));

  const playerFloorFromStore = useOfficeStore((s) => s.playerFloor);
  const playerTeleportTarget = useOfficeStore((s) => s.playerTeleportTarget);

  useEffect(() => {
    if (!playerTeleportTarget) return;
    stairBaseFloorRef.current = null;
    positionRef.current.set(...playerTeleportTarget.position);
    if (playerTeleportTarget.yaw !== undefined) {
      facingAngleRef.current = playerTeleportTarget.yaw;
    }
  }, [playerTeleportTarget]);

  useEffect(() => {
    const targetY = getFloorY(playerFloorFromStore);
    if (
      stairBaseFloorRef.current === null &&
      Math.abs(positionRef.current.y - targetY) > 1.0
    ) {
      positionRef.current.y = targetY;
      positionRef.current.x = THREE.MathUtils.clamp(positionRef.current.x, -20, 20);
      positionRef.current.z = THREE.MathUtils.clamp(positionRef.current.z, -8, 13);
    }
  }, [playerFloorFromStore]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key);
      }

      if (key === 'g') {
        waveUntilRef.current = performance.now() + 2000;
      }

      if (key === 'e' || key === 'enter') {
        const nearby = useOfficeStore.getState().nearbyInteractable;
        if (nearby) {
          if (nearby.type === 'agent') {
            selectAgent(nearby.id);
          } else if (nearby.type === 'workstation') {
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
      setPlayerNearElevator(false);
    };
  }, [selectAgent, selectWorkstation, setNearbyInteractable, setPlayerNearElevator]);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const store = useOfficeStore.getState();
    const currentFloor = store.playerFloor;
    const keys = keysRef.current;

    let moveX = 0;
    let moveZ = 0;
    if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveX += 1;

    const isMoving = moveX !== 0 || moveZ !== 0;
    const speed = 5.4;

    const nextAnim: CharacterAnimation = isMoving
      ? 'walking'
      : performance.now() < waveUntilRef.current
        ? 'waving'
        : 'standing';

    if (nextAnim !== playerAnimRef.current) {
      playerAnimRef.current = nextAnim;
      setPlayerAnim(nextAnim);
    }

    const inElevCab =
      positionRef.current.x > VERTICAL_CORE.elevatorShaft.minX + 0.15 &&
      positionRef.current.x < VERTICAL_CORE.elevatorShaft.maxX - 0.15 &&
      positionRef.current.z > VERTICAL_CORE.elevatorShaft.minZ + 0.15 &&
      positionRef.current.z < VERTICAL_CORE.elevatorShaft.maxZ + 0.25;

    const nearElevator =
      positionRef.current.x > VERTICAL_CORE.elevator.minX - 0.5 &&
      positionRef.current.x < VERTICAL_CORE.elevator.maxX + 0.5 &&
      positionRef.current.z > VERTICAL_CORE.elevator.minZ &&
      positionRef.current.z < VERTICAL_CORE.elevator.maxZ + 1.5;

    setPlayerNearElevator(nearElevator);

    if (inElevCab) {
      positionRef.current.y = store.elevatorCurrentY;
      const nearestFloor = Math.round(
        store.elevatorCurrentY / BUILDING_CONFIG.floorHeight,
      ) as FloorNumber;
      const clampedFloor = THREE.MathUtils.clamp(nearestFloor, 0, 2) as FloorNumber;
      if (clampedFloor !== currentFloor) {
        setPlayerFloor(clampedFloor);
      }
    }

    const { colliders } = getFloorStructure(currentFloor);

    if (isMoving) {
      const length = Math.hypot(moveX, moveZ);
      const nx = moveX / length;
      const nz = moveZ / length;

      const minX = -21.4;
      const maxX = currentFloor === 0 ? 33.2 : 21.4;
      const minZ = -14.5;
      const maxZ = currentFloor === 0 ? 23.2 : 14.5;

      const nextX = THREE.MathUtils.clamp(
        positionRef.current.x + nx * speed * clampedDelta,
        minX,
        maxX,
      );
      const nextZ = THREE.MathUtils.clamp(
        positionRef.current.z + nz * speed * clampedDelta,
        minZ,
        maxZ,
      );

      if (!isBlockedByColliders(nextX, positionRef.current.z, colliders)) {
        positionRef.current.x = nextX;
      }
      if (!isBlockedByColliders(positionRef.current.x, nextZ, colliders)) {
        positionRef.current.z = nextZ;
      }

      const targetAngle = Math.atan2(nx, nz);
      let angleDiff = targetAngle - facingAngleRef.current;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      facingAngleRef.current += angleDiff * Math.min(1, clampedDelta * 12);
    }

    const inStairwell =
      positionRef.current.x >= VERTICAL_CORE.stairs.minX + 0.1 &&
      positionRef.current.x <= VERTICAL_CORE.stairs.maxX - 0.1 &&
      positionRef.current.z >= VERTICAL_CORE.stairs.minZ + 0.1 &&
      positionRef.current.z <= VERTICAL_CORE.stairs.maxZ - 0.05;

    if (inStairwell) {
      if (stairBaseFloorRef.current === null) {
        const isEastFlight = positionRef.current.x > -3.5;
        if (isEastFlight && currentFloor > 0) {
          stairBaseFloorRef.current = (currentFloor - 1) as FloorNumber;
        } else if (!isEastFlight && currentFloor < 2) {
          stairBaseFloorRef.current = currentFloor;
        } else {
          stairBaseFloorRef.current = Math.max(0, currentFloor - 1) as FloorNumber;
        }
      }

      const baseFloor = stairBaseFloorRef.current;
      const baseY = getFloorY(baseFloor);
      const z = positionRef.current.z;
      const x = positionRef.current.x;

      if (z <= -13.0) {
        positionRef.current.y = baseY + BUILDING_CONFIG.floorHeight / 2;
      } else if (x < -3.5) {
        const t = THREE.MathUtils.clamp((-9.0 - z) / 4.0, 0, 1);
        positionRef.current.y = baseY + t * (BUILDING_CONFIG.floorHeight / 2);
      } else {
        const t = THREE.MathUtils.clamp((z - -13.0) / 4.0, 0, 1);
        positionRef.current.y =
          baseY + BUILDING_CONFIG.floorHeight / 2 + t * (BUILDING_CONFIG.floorHeight / 2);
      }

      const targetFloor =
        positionRef.current.y >= baseY + BUILDING_CONFIG.floorHeight * 0.65
          ? ((baseFloor + 1) as FloorNumber)
          : baseFloor;
      if (targetFloor !== currentFloor) {
        setPlayerFloor(targetFloor);
      }
    } else if (!inElevCab) {
      stairBaseFloorRef.current = null;
      positionRef.current.y = THREE.MathUtils.lerp(
        positionRef.current.y,
        getFloorY(currentFloor),
        Math.min(1, clampedDelta * 12),
      );
    }

    if (playerRef.current) {
      playerRef.current.position.set(
        positionRef.current.x,
        positionRef.current.y,
        positionRef.current.z,
      );
      playerRef.current.rotation.y = facingAngleRef.current;
    }

    desiredCamPosRef.current.set(
      positionRef.current.x,
      positionRef.current.y + 7.2,
      positionRef.current.z + 7.8,
    );
    camera.position.lerp(desiredCamPosRef.current, Math.min(1, clampedDelta * 6));
    cameraTargetRef.current.set(
      positionRef.current.x,
      positionRef.current.y + 1.15,
      positionRef.current.z - 0.6,
    );
    camera.lookAt(cameraTargetRef.current);

    let closest: { type: 'agent' | 'workstation'; id: string; label: string } | null = null;
    let closestDist = 3.0;

    // Detect nearby roaming staff & agents using their real-time live simulation position
    for (const agent of agents) {
      const live = getLiveSimState(agent.id);
      if (!live || live.floor !== currentFloor) continue;
      const dist = Math.hypot(
        positionRef.current.x - live.position[0],
        positionRef.current.z - live.position[2],
      );
      if (dist < closestDist) {
        closestDist = dist;
        closest = {
          type: 'agent',
          id: agent.id,
          label: agent.displayName,
        };
      }
    }

    for (const ws of workstations) {
      if (ws.floor !== currentFloor) continue;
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
    <group ref={playerRef} position={[0, getFloorY(initialFloor), 11.2]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <ringGeometry args={[0.36, 0.48, 24]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.6}
        />
      </mesh>
      <StylizedCharacter
        appearance={CEO_PLAYER_APPEARANCE}
        animation={playerAnim}
        expression={playerAnim === 'waving' ? 'happy' : 'neutral'}
        emote={playerAnim === 'waving' ? 'wave' : 'none'}
        showLabel={false}
      />
    </group>
  );
}
