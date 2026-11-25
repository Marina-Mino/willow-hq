import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Agent, AgentStatus } from '../../agents/types';

export interface CharacterAppearance {
  hairColor: string;
  skinColor: string;
  jacketColor: string;
  tieColor: string;
}

interface EmployeeCharacterProps {
  agent: Agent;
  position: [number, number, number];
  appearance: CharacterAppearance;
  isSelected: boolean;
  onSelect: (agentId: string) => void;
}

const STATUS_BADGE_STYLES: Record<AgentStatus, { dot: string; label: string }> = {
  working: { dot: '#22C55E', label: 'Working' },
  idle: { dot: '#F59E0B', label: 'Idle' },
  waiting: { dot: '#38BDF8', label: 'Waiting' },
  blocked: { dot: '#F97316', label: 'Blocked' },
  paused: { dot: '#94A3B8', label: 'Paused' },
  error: { dot: '#EF4444', label: 'Error' },
  offline: { dot: '#64748B', label: 'Offline' },
};

/**
 * Chunky stylized low-poly employee character inspired by the project's visual reference.
 * Animates subtly in useFrame based on observable agent status without triggering React re-renders.
 */
export function EmployeeCharacter({
  agent,
  position,
  appearance,
  isSelected,
  onSelect,
}: EmployeeCharacterProps) {
  const [hovered, setHovered] = useState(false);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);

  const badge = STATUS_BADGE_STYLES[agent.status];
  const activityLabel = agent.observableActivity ?? badge.label;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const phaseOffset = agent.id.length * 0.9;

    if (agent.status === 'working') {
      if (headRef.current) {
        // Gentle attentive look between the two monitors
        headRef.current.rotation.y = Math.sin(t * 0.9 + phaseOffset) * 0.16;
        headRef.current.rotation.x = 0.08 + Math.sin(t * 2.1 + phaseOffset) * 0.03;
      }
      if (leftArmRef.current && rightArmRef.current) {
        // Subtle typing movement
        leftArmRef.current.rotation.x = -0.78 + Math.sin(t * 8 + phaseOffset) * 0.08;
        rightArmRef.current.rotation.x = -0.78 + Math.cos(t * 8.5 + phaseOffset) * 0.08;
      }
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.66 + Math.sin(t * 2.4 + phaseOffset) * 0.01;
      }
    } else {
      // Calm idle breathing and occasional glance
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.55 + phaseOffset) * 0.24;
        headRef.current.rotation.x = Math.sin(t * 0.8 + phaseOffset) * 0.04;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = -0.45;
        rightArmRef.current.rotation.x = -0.45;
      }
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.66 + Math.sin(t * 1.4 + phaseOffset) * 0.014;
      }
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(agent.id);
  };

  return (
    <group
      position={position}
      rotation={[0, Math.PI, 0]}
      onClick={handleClick}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Torso + Arms + Head */}
      <group ref={torsoRef} position={[0, 0.66, 0]}>
        {/* Jacket torso */}
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.26]} />
          <meshStandardMaterial color={appearance.jacketColor} roughness={0.78} />
        </mesh>

        {/* White shirt front */}
        <mesh position={[0, 0.08, 0.132]}>
          <boxGeometry args={[0.16, 0.36, 0.015]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>

        {/* Tie */}
        <mesh position={[0, 0.06, 0.142]}>
          <boxGeometry args={[0.055, 0.28, 0.015]} />
          <meshStandardMaterial color={appearance.tieColor} roughness={0.6} />
        </mesh>

        {/* Seated legs */}
        <mesh position={[-0.1, -0.18, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.22, 6, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
        <mesh position={[0.1, -0.18, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.22, 6, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>

        {/* Left & Right arms */}
        <mesh
          ref={leftArmRef}
          position={[-0.26, 0.08, 0.14]}
          rotation={[-0.75, 0, 0.1]}
          castShadow
        >
          <capsuleGeometry args={[0.06, 0.24, 6, 8]} />
          <meshStandardMaterial color={appearance.jacketColor} roughness={0.78} />
        </mesh>
        <mesh
          ref={rightArmRef}
          position={[0.26, 0.08, 0.14]}
          rotation={[-0.75, 0, -0.1]}
          castShadow
        >
          <capsuleGeometry args={[0.06, 0.24, 6, 8]} />
          <meshStandardMaterial color={appearance.jacketColor} roughness={0.78} />
        </mesh>

        {/* Cute oversized rounded head */}
        <group ref={headRef} position={[0, 0.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.26, 18, 16]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.75} />
          </mesh>

          {/* Stylized chunky hair cap */}
          <mesh position={[0, 0.1, -0.02]} castShadow>
            <sphereGeometry args={[0.275, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={appearance.hairColor} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.2, 0.09]} rotation={[0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.34, 0.12, 0.2]} />
            <meshStandardMaterial color={appearance.hairColor} roughness={0.7} />
          </mesh>

          {/* Ears */}
          <mesh position={[-0.25, -0.02, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.75} />
          </mesh>
          <mesh position={[0.25, -0.02, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.75} />
          </mesh>

          {/* Simple friendly dot eyes */}
          <mesh position={[-0.085, 0.01, 0.235]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#1E293B" roughness={0.3} />
          </mesh>
          <mesh position={[0.085, 0.01, 0.235]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color="#1E293B" roughness={0.3} />
          </mesh>

          {/* Cute small nose */}
          <mesh position={[0, -0.04, 0.255]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#F2B89B" roughness={0.75} />
          </mesh>
        </group>
      </group>

      {/* Selection halo above head */}
      {(hovered || isSelected) && (
        <mesh position={[0, 1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.22, 0.024, 8, 24]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={0.8}
          />
        </mesh>
      )}

      {/* Compact floating nameplate & observable status */}
      <Html position={[0, 1.82, 0]} center distanceFactor={13}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(agent.id);
          }}
          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-md backdrop-blur-sm transition ${
            isSelected
              ? 'border-sky-400 bg-slate-900/95 text-white ring-2 ring-sky-400/40'
              : 'border-slate-700/70 bg-slate-900/85 text-slate-100 hover:border-sky-400/70'
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: badge.dot }}
          />
          <span>{agent.displayName}</span>
          <span className="text-[10px] font-normal text-slate-300">
            · {activityLabel}
          </span>
          {agent.isSimulated && (
            <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-medium text-amber-300">
              SIM
            </span>
          )}
        </button>
      </Html>
    </group>
  );
}
