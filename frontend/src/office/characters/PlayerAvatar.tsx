import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Agent, FloorNumber, Rect2D, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import {
  BUILDING_CONFIG,
  VERTICAL_CORE,
  getAllInteractiveSeats,
  getFloorStructure,
  getFloorY,
  type InteractiveSeat,
} from '../blueprint';
import {
  CEO_PLAYER_APPEARANCE,
  type CharacterAnimation,
} from './characterTypes';
import { getLiveSimState } from '../simulation/officeSimulation';
import { type FootstepSurface, sfxEngine } from '../simulation/sfxEngine';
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
 * Controllable Girl-Boss CEO player avatar for Exploration Mode using the upgraded StylizedCharacter rig.
 * Supports WASD/Arrow walking, F-to-sit on any chair/sofa/bench/CEO desk, G-to-wave greeting,
 * wall collision, 18-step stair climbing, and riding the animated 3-storey glass elevator.
 */
export function PlayerAvatar({ agents, workstations }: PlayerAvatarProps) {
  const { camera, gl } = useThree();
  const setNearbyInteractable = useOfficeStore((s) => s.setNearbyInteractable);
  const setNearbySeat = useOfficeStore((s) => s.setNearbySeat);
  const setPlayerNearElevator = useOfficeStore((s) => s.setPlayerNearElevator);
  const setPlayerFloor = useOfficeStore((s) => s.setPlayerFloor);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const sitInSeat = useOfficeStore((s) => s.sitInSeat);
  const standUp = useOfficeStore((s) => s.standUp);

  const [playerAnim, setPlayerAnim] = useState<CharacterAnimation>('standing');
  const playerAnimRef = useRef<CharacterAnimation>('standing');
  const waveUntilRef = useRef(0);
  const stepTimerRef = useRef(0.2);
  const typeTimerRef = useRef(0.3);
  const typeBurstRef = useRef(5);

  const allSeats = useMemo(() => getAllInteractiveSeats(workstations), [workstations]);

  const playerRef = useRef<THREE.Group>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const initialState = useOfficeStore.getState();
  const initialPos: [number, number, number] = initialState.activeSeat
    ? [...initialState.activeSeat.position]
    : [0, getFloorY(initialState.playerFloor), 9.8];
  const positionRef = useRef(new THREE.Vector3(...initialPos));
  const stairBaseFloorRef = useRef<FloorNumber | null>(null);
  const facingAngleRef = useRef(initialState.activeSeat ? initialState.activeSeat.rotationY : Math.PI);

  // Free game-style third-person POV orbit state (click-and-drag rotate + scroll zoom!)
  const initialYaw = initialState.activeSeat ? initialState.activeSeat.rotationY + 0.72 : 0;
  const initialPitch = initialState.activeSeat ? 0.56 : 0.76;
  const initialDist = initialState.activeSeat ? 4.8 : 8.2;
  const targetYawRef = useRef(initialYaw);
  const camYawRef = useRef(initialYaw);
  const targetPitchRef = useRef(initialPitch);
  const camPitchRef = useRef(initialPitch);
  const targetDistRef = useRef(initialDist);
  const camDistRef = useRef(initialDist);

  const pointerDownRef = useRef(false);
  const isDraggingRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0 });

  const cameraTargetRef = useRef(new THREE.Vector3(initialPos[0], initialPos[1] + 1.12, initialPos[2]));
  const desiredCamPosRef = useRef(new THREE.Vector3(initialPos[0], initialPos[1] + 6.4, initialPos[2] + 5.6));

  const playerFloorFromStore = useOfficeStore((s) => s.playerFloor);
  const playerTeleportTarget = useOfficeStore((s) => s.playerTeleportTarget);
  const activeSeat = useOfficeStore((s) => s.activeSeat);

  // Snap & frame flattering 3/4 POV smoothly when sitting down (user can still freely drag/zoom!)
  useEffect(() => {
    if (!activeSeat) return;
    stairBaseFloorRef.current = null;
    positionRef.current.set(...activeSeat.position);
    facingAngleRef.current = activeSeat.rotationY;
    targetYawRef.current = activeSeat.rotationY + 0.72;
    targetPitchRef.current = 0.54;
    targetDistRef.current = 4.9;
  }, [activeSeat]);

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
      !useOfficeStore.getState().activeSeat &&
      stairBaseFloorRef.current === null &&
      Math.abs(positionRef.current.y - targetY) > 1.0
    ) {
      positionRef.current.y = targetY;
      positionRef.current.x = THREE.MathUtils.clamp(positionRef.current.x, -20, 20);
      positionRef.current.z = THREE.MathUtils.clamp(positionRef.current.z, -8, 13);
    }
  }, [playerFloorFromStore]);

  // Click-and-Drag POV Orbit + Scroll Wheel Zoom on Canvas (preserves normal clicks!)
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      pointerDownRef.current = true;
      isDraggingRef.current = false;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      dragStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      if (!isDraggingRef.current) {
        const totalDist = Math.hypot(
          e.clientX - dragStartRef.current.x,
          e.clientY - dragStartRef.current.y,
        );
        if (totalDist > 4) {
          isDraggingRef.current = true;
          dom.style.cursor = 'grabbing';
        } else {
          return;
        }
      }

      targetYawRef.current -= dx * 0.0068;
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.0056,
        0.16,
        1.24,
      );
    };

    const onPointerUp = () => {
      if (isDraggingRef.current) {
        suppressNextClickRef.current = true;
        dom.style.cursor = 'auto';
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }
      pointerDownRef.current = false;
      isDraggingRef.current = false;
    };

    const onClickCapture = (e: MouseEvent) => {
      if (suppressNextClickRef.current) {
        e.stopPropagation();
        e.preventDefault();
        suppressNextClickRef.current = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetDistRef.current = THREE.MathUtils.clamp(
        targetDistRef.current + e.deltaY * 0.0065,
        2.1,
        15.5,
      );
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('click', onClickCapture, true);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('click', onClickCapture, true);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.style.cursor = 'auto';
    };
  }, [gl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      const isMoveKey = [
        'w',
        'a',
        's',
        'd',
        'arrowup',
        'arrowdown',
        'arrowleft',
        'arrowright',
      ].includes(key);

      if (isMoveKey) {
        keysRef.current.add(key);
        if (useOfficeStore.getState().activeSeat) {
          standUp();
        }
      }

      if (key === 'f') {
        const state = useOfficeStore.getState();
        if (state.activeSeat) {
          standUp();
        } else if (state.nearbySeat) {
          sitInSeat(state.nearbySeat);
        }
      }

      if (key === ' ' && useOfficeStore.getState().activeSeat) {
        event.preventDefault();
        standUp();
      }

      if (key === 'g' && !event.repeat && !useOfficeStore.getState().activeSeat) {
        waveUntilRef.current = performance.now() + 2000;
        sfxEngine.playCharacterHi('feminine', 0.05);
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
      pointerDownRef.current = false;
      isDraggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      setNearbyInteractable(null);
      setNearbySeat(null);
      setPlayerNearElevator(false);
    };
  }, [
    selectAgent,
    selectWorkstation,
    setNearbyInteractable,
    setNearbySeat,
    setPlayerNearElevator,
    sitInSeat,
    standUp,
  ]);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const store = useOfficeStore.getState();
    const currentFloor = store.playerFloor;
    const seated = store.activeSeat;

    // Smoothly damp third-person POV orbit & zoom
    const damp = 1 - Math.exp(-clampedDelta * 12);
    camYawRef.current += (targetYawRef.current - camYawRef.current) * damp;
    camPitchRef.current += (targetPitchRef.current - camPitchRef.current) * damp;
    camDistRef.current += (targetDistRef.current - camDistRef.current) * damp;

    const applyOrbitCamera = (focusHeight: number) => {
      const horiz = Math.cos(camPitchRef.current) * camDistRef.current;
      const vert = Math.sin(camPitchRef.current) * camDistRef.current;
      const camX = positionRef.current.x + Math.sin(camYawRef.current) * horiz;
      const camY = positionRef.current.y + focusHeight + vert;
      const camZ = positionRef.current.z + Math.cos(camYawRef.current) * horiz;

      desiredCamPosRef.current.set(camX, camY, camZ);
      camera.position.lerp(desiredCamPosRef.current, Math.min(1, clampedDelta * 10));
      cameraTargetRef.current.set(
        positionRef.current.x,
        positionRef.current.y + focusHeight,
        positionRef.current.z,
      );
      camera.lookAt(cameraTargetRef.current);
    };

    // -----------------------------------------------------------------------
    // SEATED MODE (CEO Executive Chair, Department Desk Chair, Sofa, Bench!)
    // -----------------------------------------------------------------------
    if (seated) {
      positionRef.current.set(...seated.position);
      facingAngleRef.current = seated.rotationY;

      if (playerAnimRef.current !== seated.anim) {
        playerAnimRef.current = seated.anim;
        setPlayerAnim(seated.anim);
      }

      if (seated.anim === 'typing') {
        typeTimerRef.current -= clampedDelta;
        if (typeTimerRef.current <= 0) {
          sfxEngine.playAmbientKeystroke(0.75);
          typeBurstRef.current -= 1;
          if (typeBurstRef.current <= 0) {
            typeBurstRef.current = 4 + Math.floor(Math.random() * 6);
            typeTimerRef.current = 0.5 + Math.random() * 0.8;
          } else {
            typeTimerRef.current = 0.09 + Math.random() * 0.085;
          }
        }
      }

      if (playerRef.current) {
        playerRef.current.position.copy(positionRef.current);
        playerRef.current.rotation.y = facingAngleRef.current;
      }

      applyOrbitCamera(0.98);
      setNearbySeat(null);
      setNearbyInteractable(null);
      setPlayerNearElevator(false);
      return;
    }

    // -----------------------------------------------------------------------
    // WALKING / EXPLORING MODE (Camera-Relative WASD + Free 360° Drag POV!)
    // -----------------------------------------------------------------------
    const keys = keysRef.current;
    let inputForward = 0;
    let inputRight = 0;
    if (keys.has('w') || keys.has('arrowup')) inputForward += 1;
    if (keys.has('s') || keys.has('arrowdown')) inputForward -= 1;
    if (keys.has('d') || keys.has('arrowright')) inputRight += 1;
    if (keys.has('a') || keys.has('arrowleft')) inputRight -= 1;

    const isMoving = inputForward !== 0 || inputRight !== 0;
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
      // Camera-relative world movement vector on XZ plane
      const sinYaw = Math.sin(camYawRef.current);
      const cosYaw = Math.cos(camYawRef.current);
      const worldX = -sinYaw * inputForward + cosYaw * inputRight;
      const worldZ = -cosYaw * inputForward - sinYaw * inputRight;
      const length = Math.hypot(worldX, worldZ) || 1;
      const nx = worldX / length;
      const nz = worldZ / length;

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

    if (isMoving) {
      stepTimerRef.current -= clampedDelta;
      if (stepTimerRef.current <= 0) {
        const px = positionRef.current.x;
        const pz = positionRef.current.z;
        const surface: FootstepSurface =
          currentFloor === 0 && (px > 21.8 || pz > 15.2)
            ? 'garden'
            : inStairwell || (currentFloor === 0 && ((px > 7.5 && pz > 2.5) || pz > 13.5))
              ? 'stone'
              : 'wood';
        sfxEngine.playFootstep(surface);
        stepTimerRef.current = 0.4;
      }
    } else {
      stepTimerRef.current = Math.min(stepTimerRef.current, 0.16);
    }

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

    applyOrbitCamera(1.22);

    // 1. Detect nearest sittable chair / sofa / bench / CEO chair within 2.25m
    let closestSeat: InteractiveSeat | null = null;
    let closestSeatDist = 2.25;
    for (const seat of allSeats) {
      if (seat.floor !== currentFloor) continue;
      const dist = Math.hypot(
        positionRef.current.x - seat.position[0],
        positionRef.current.z - seat.position[2],
      );
      if (dist < closestSeatDist) {
        closestSeatDist = dist;
        closestSeat = seat;
      }
    }
    setNearbySeat(closestSeat);

    // 2. Detect nearby roaming staff & workstations
    let closest: { type: 'agent' | 'workstation'; id: string; label: string } | null = null;
    let closestDist = 3.0;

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
    <group ref={playerRef} position={initialPos}>
      {!activeSeat && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry args={[0.36, 0.48, 24]} />
          <meshStandardMaterial
            color="#F472B6"
            emissive="#F472B6"
            emissiveIntensity={0.55}
          />
        </mesh>
      )}
      <StylizedCharacter
        appearance={CEO_PLAYER_APPEARANCE}
        animation={playerAnim}
        expression={playerAnim === 'waving' || activeSeat ? 'happy' : 'neutral'}
        emote={playerAnim === 'waving' ? 'wave' : 'none'}
        showLabel={false}
      />
    </group>
  );
}

