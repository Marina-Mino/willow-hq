import type { Agent, AgentStatus, FloorNumber, FloorViewMode, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { getFloorY } from '../blueprint';
import {
  type CharacterAnimation,
  getAppearanceForAgent,
  getExpressionAndEmoteForAnimation,
  mapAgentStatusToVisuals,
} from './characterTypes';
import { StylizedCharacter } from './StylizedCharacter';

interface OfficeCharactersLayerProps {
  agents: Agent[];
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  selectedAgentId: string | null;
  onSelectAgent: (agentId: string) => void;
}

const STATUS_COLORS: Record<AgentStatus, string> = {
  working: '#22C55E',
  idle: '#F59E0B',
  waiting: '#38BDF8',
  blocked: '#F97316',
  paused: '#94A3B8',
  error: '#EF4444',
  offline: '#64748B',
};

/**
 * Default social spots for ambient simulated HQ staff prior to Stage 5 autonomous roaming.
 */
const AMBIENT_STAFF_SPOTS: Record<
  string,
  { floor: FloorNumber; position: [number, number, number]; rotationY: number; anim: CharacterAnimation }
> = {
  'agent-hq-host-01': {
    // Cafeteria coffee break near dining tables
    floor: 0,
    position: [15.2, 0, 9.6],
    rotationY: -0.6,
    anim: 'break',
  },
  'agent-hq-host-02': {
    // Ground-floor Social Lounge chatting/laughing
    floor: 0,
    position: [15.4, 0, -8.8],
    rotationY: 0.4,
    anim: 'laughing',
  },
  'agent-hq-host-03': {
    // Landscaped Willow East Garden waving by the promenade
    floor: 0,
    position: [26.4, 0, 4.5],
    rotationY: -Math.PI / 2,
    anim: 'waving',
  },
};

function computeChairWorldPose(ws: Workstation): {
  position: [number, number, number];
  rotationY: number;
} {
  const chairOffsetZ =
    ws.kind === 'reception' ? 1.0 : ws.kind === 'executive' ? 1.05 : 0.84;
  const sin = Math.sin(ws.rotationY);
  const cos = Math.cos(ws.rotationY);
  const wx = ws.position[0] + sin * chairOffsetZ;
  const wz = ws.position[2] + cos * chairOffsetZ;

  return {
    position: [wx, getFloorY(ws.floor), wz],
    // Seated employee faces their desk/monitors
    rotationY: ws.rotationY + Math.PI,
  };
}

/**
 * Renders all registered and simulated characters across Willow Headquarters.
 * Automatically honors floor cutaway visibility and supports future agents
 * registered dynamically via the backend without any hardcoded components.
 */
export function OfficeCharactersLayer({
  agents,
  workstations,
  activeFloorView,
  selectedAgentId,
  onSelectAgent,
}: OfficeCharactersLayerProps) {
  const animationOverrides = useOfficeStore((s) => s.animationOverrides);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;

  return (
    <group>
      {agents.map((agent, index) => {
        const ws = agent.workstationId
          ? workstations.find((item) => item.id === agent.workstationId) ?? null
          : null;

        let floor: FloorNumber = 0;
        let position: [number, number, number] = [0, 0, 5];
        let rotationY = 0;
        let baseAnim: CharacterAnimation;

        if (ws) {
          floor = ws.floor;
          const pose = computeChairWorldPose(ws);
          position = pose.position;
          rotationY = pose.rotationY;
          baseAnim = mapAgentStatusToVisuals(agent.status, true).animation;
        } else {
          const spot = AMBIENT_STAFF_SPOTS[agent.id];
          if (spot) {
            floor = spot.floor;
            position = [spot.position[0], getFloorY(spot.floor), spot.position[2]];
            rotationY = spot.rotationY;
            baseAnim = spot.anim;
          } else {
            // Fallback lobby standing position for any newly registered agent without an assigned desk yet
            floor = 0;
            position = [-2.5 + (index % 4) * 1.6, 0, 1.5];
            rotationY = 0;
            baseAnim = mapAgentStatusToVisuals(agent.status, false).animation;
          }
        }

        const isVisible = floor <= maxVisibleFloor;
        const previewOverride = animationOverrides[agent.id] ?? null;
        const activeAnim = previewOverride ?? baseAnim;

        const { expression, emote } = previewOverride
          ? getExpressionAndEmoteForAnimation(previewOverride)
          : ws
            ? mapAgentStatusToVisuals(agent.status, true)
            : getExpressionAndEmoteForAnimation(activeAnim);

        const appearance = getAppearanceForAgent(agent);
        const statusColor = STATUS_COLORS[agent.status];
        const showAgentBadge =
          isVisible &&
          (showRoomLabels || selectedAgentId === agent.id) &&
          (activeFloorView === 'all' ? floor === 0 && !ws : floor === activeFloorView);

        return (
          <group key={agent.id} visible={isVisible}>
            <StylizedCharacter
              position={position}
              rotationY={rotationY}
              appearance={appearance}
              animation={activeAnim}
              expression={expression}
              emote={emote}
              nameLabel={agent.displayName}
              subLabel={`${agent.observableActivity ?? agent.status}${agent.isSimulated ? ' · SIM' : ''}`}
              statusColor={statusColor}
              isSelected={selectedAgentId === agent.id}
              showLabel={showAgentBadge}
              phaseOffset={index * 1.3}
              onClick={() => onSelectAgent(agent.id)}
            />
          </group>
        );
      })}
    </group>
  );
}
