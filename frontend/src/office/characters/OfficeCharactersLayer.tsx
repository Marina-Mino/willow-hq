import type { Agent, AgentStatus, FloorNumber, FloorViewMode, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import {
  computeAgentWorldPose,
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
        const pose = computeAgentWorldPose(agent, workstations, index);
        const isVisible = pose.floor <= maxVisibleFloor;
        const previewOverride = animationOverrides[agent.id] ?? null;
        const activeAnim = previewOverride ?? pose.baseAnim;

        const { expression, emote } = previewOverride
          ? getExpressionAndEmoteForAnimation(previewOverride)
          : pose.isSeated
            ? mapAgentStatusToVisuals(agent.status, true)
            : getExpressionAndEmoteForAnimation(activeAnim);

        const appearance = getAppearanceForAgent(agent);
        const statusColor = STATUS_COLORS[agent.status];
        const showAgentBadge =
          isVisible &&
          (showRoomLabels || selectedAgentId === agent.id) &&
          (activeFloorView === 'all' ? pose.floor === 0 && !pose.isSeated : pose.floor === activeFloorView);

        return (
          <group key={agent.id} visible={isVisible}>
            <StylizedCharacter
              position={pose.position}
              rotationY={pose.rotationY}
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
