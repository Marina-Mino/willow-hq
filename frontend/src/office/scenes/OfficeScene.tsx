import { useEffect } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import {
  EmployeeCharacter,
  type CharacterAppearance,
} from '../characters/EmployeeCharacter';
import { PlayerAvatar } from '../characters/PlayerAvatar';
import { DepartmentZones } from '../departments/DepartmentZones';
import { OfficeEnvironment } from '../furniture/OfficeEnvironment';
import { WorkstationMesh } from '../furniture/WorkstationMesh';

const AGENT_APPEARANCES: Record<string, CharacterAppearance> = {
  'agent-researcher-01': {
    hairColor: '#F4C430',
    skinColor: '#FAD3B2',
    jacketColor: '#6D4C41',
    tieColor: '#D97706',
  },
  'agent-developer-01': {
    hairColor: '#3B2F2F',
    skinColor: '#F3C6A5',
    jacketColor: '#4F46E5',
    tieColor: '#38BDF8',
  },
  'agent-pa-01': {
    hairColor: '#8B4513',
    skinColor: '#FCE0C6',
    jacketColor: '#0F766E',
    tieColor: '#F59E0B',
  },
};

const WORKSTATION_VISUALS: Record<string, { chairColor: string; screenColor: string }> = {
  'ws-management-01': { chairColor: '#14B8A6', screenColor: '#A7F3D0' },
  'ws-research-01': { chairColor: '#D9463E', screenColor: '#93C5FD' },
  'ws-dev-01': { chairColor: '#6366F1', screenColor: '#C4B5FD' },
};

/**
 * Resets camera smoothly when returning to Management Mode so OrbitControls starts from a great overview.
 */
function ManagementCameraRig() {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(11.5, 10.5, 12.5);
    camera.lookAt(0, 0.6, -1.0);
  }, [camera]);

  return (
    <OrbitControls
      makeDefault
      target={[0, 0.6, -1.0]}
      enableDamping
      dampingFactor={0.08}
      minDistance={5}
      maxDistance={26}
      maxPolarAngle={Math.PI / 2.15}
      minPolarAngle={0.25}
    />
  );
}

/**
 * Main 3D AI Office scene canvas.
 */
export function OfficeScene() {
  const departments = useOfficeStore((s) => s.departments);
  const workstations = useOfficeStore((s) => s.workstations);
  const agents = useOfficeStore((s) => s.agents);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const clearSelection = useOfficeStore((s) => s.clearSelection);

  return (
    <Canvas
      shadows
      camera={{ position: [11.5, 10.5, 12.5], fov: 44 }}
      onPointerMissed={() => clearSelection()}
      className="h-full w-full"
    >
      <OfficeEnvironment />
      <DepartmentZones />

      {/* Render workstations from shared state */}
      {workstations.map((ws) => {
        const department = departments.find((d) => d.id === ws.departmentId);
        const visuals = WORKSTATION_VISUALS[ws.id] ?? {
          chairColor: '#D9463E',
          screenColor: '#93C5FD',
        };
        const isSelected =
          selectedTarget?.type === 'workstation' && selectedTarget.id === ws.id;

        return (
          <WorkstationMesh
            key={ws.id}
            workstation={ws}
            accentColor={department?.accentColor ?? '#38BDF8'}
            chairColor={visuals.chairColor}
            screenColor={visuals.screenColor}
            isSelected={isSelected}
            onSelect={selectWorkstation}
          />
        );
      })}

      {/* Render registered / simulated employees seated at their assigned workstations */}
      {agents.map((agent) => {
        const ws = workstations.find((item) => item.id === agent.workstationId);
        if (!ws) return null;

        const appearance = AGENT_APPEARANCES[agent.id] ?? {
          hairColor: '#F4C430',
          skinColor: '#FAD3B2',
          jacketColor: '#475569',
          tieColor: '#38BDF8',
        };

        const isSelected =
          selectedTarget?.type === 'agent' && selectedTarget.id === agent.id;

        return (
          <EmployeeCharacter
            key={agent.id}
            agent={agent}
            position={[ws.position[0], ws.position[1], ws.position[2] + 0.88]}
            appearance={appearance}
            isSelected={isSelected}
            onSelect={selectAgent}
          />
        );
      })}

      {/* Mutually exclusive mode controllers to avoid camera/input conflicts */}
      {interactionMode === 'management' ? (
        <ManagementCameraRig />
      ) : (
        <PlayerAvatar agents={agents} workstations={workstations} />
      )}
    </Canvas>
  );
}
