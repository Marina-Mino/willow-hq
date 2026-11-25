import { memo, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Agent, AgentStatus, FloorNumber, FloorViewMode, Workstation } from '../../agents/types';
import { useOfficeStore } from '../../hooks/useOfficeStore';
import { updateAnimatedScreenTextures } from '../materials/screenTextures';
import {
  getLiveSimState,
  stepOfficeSimulation,
} from '../simulation/officeSimulation';
import {
  type CharacterAnimation,
  type CharacterEmote,
  type CharacterExpression,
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

interface DiscreteVisualSnapshot {
  floor: FloorNumber;
  animation: CharacterAnimation;
  expression: CharacterExpression;
  emote: CharacterEmote;
  activityLabel: string;
  isSeated: boolean;
}

/**
 * Per-agent live animated wrapper:
 * - Updates world position & facing rotation smoothly every frame via Three.js ref (zero React re-renders!)
 * - Only triggers lightweight React state updates when discrete animation/floor/activity changes.
 */
const LiveSimulatedAgent = memo(function LiveSimulatedAgent({
  agent,
  index,
  workstations,
  activeFloorView,
  maxVisibleFloor,
  selectedAgentId,
  previewOverride,
  showRoomLabels,
  onSelectAgent,
}: {
  agent: Agent;
  index: number;
  workstations: Workstation[];
  activeFloorView: FloorViewMode;
  maxVisibleFloor: FloorNumber;
  selectedAgentId: string | null;
  previewOverride: CharacterAnimation | null;
  showRoomLabels: boolean;
  onSelectAgent: (agentId: string) => void;
}) {
  const initialPose = useMemo(
    () => computeAgentWorldPose(agent, workstations, index),
    [agent, workstations, index],
  );
  const initialVisuals = useMemo(
    () =>
      initialPose.isSeated
        ? mapAgentStatusToVisuals(agent.status, true)
        : getExpressionAndEmoteForAnimation(initialPose.baseAnim),
    [agent.status, initialPose.baseAnim, initialPose.isSeated],
  );

  const transformGroupRef = useRef<THREE.Group>(null);
  const lastDiscreteRef = useRef<DiscreteVisualSnapshot>({
    floor: initialPose.floor,
    animation: initialPose.baseAnim,
    expression: initialVisuals.expression,
    emote: initialVisuals.emote,
    activityLabel: agent.observableActivity ?? agent.status,
    isSeated: initialPose.isSeated,
  });

  const [discrete, setDiscrete] = useState<DiscreteVisualSnapshot>(lastDiscreteRef.current);

  useFrame(() => {
    const live = getLiveSimState(agent.id);
    if (!live) return;

    // Smoothly apply live position & orientation straight to Three.js scene graph
    if (transformGroupRef.current) {
      transformGroupRef.current.position.set(
        live.position[0],
        live.position[1],
        live.position[2],
      );
      transformGroupRef.current.rotation.y = live.rotationY;
    }

    const prev = lastDiscreteRef.current;
    if (
      prev.floor !== live.floor ||
      prev.animation !== live.animation ||
      prev.expression !== live.expression ||
      prev.emote !== live.emote ||
      prev.activityLabel !== live.activityLabel ||
      prev.isSeated !== live.isSeated
    ) {
      const next: DiscreteVisualSnapshot = {
        floor: live.floor,
        animation: live.animation,
        expression: live.expression,
        emote: live.emote,
        activityLabel: live.activityLabel,
        isSeated: live.isSeated,
      };
      lastDiscreteRef.current = next;
      setDiscrete(next);
    }
  });

  const appearance = useMemo(() => getAppearanceForAgent(agent), [agent]);
  const isVisible = discrete.floor <= maxVisibleFloor;
  const activeAnim = previewOverride ?? discrete.animation;
  const { expression, emote } = previewOverride
    ? getExpressionAndEmoteForAnimation(previewOverride)
    : { expression: discrete.expression, emote: discrete.emote };

  const statusColor = STATUS_COLORS[agent.status];
  const showAgentBadge =
    isVisible &&
    (showRoomLabels || selectedAgentId === agent.id) &&
    (activeFloorView === 'all'
      ? discrete.floor === 0 && !discrete.isSeated
      : discrete.floor === activeFloorView);

  return (
    <group
      ref={transformGroupRef}
      position={initialPose.position}
      rotation={[0, initialPose.rotationY, 0]}
      visible={isVisible}
    >
      {isVisible && (
        <StylizedCharacter
          position={[0, 0, 0]}
          rotationY={0}
          appearance={appearance}
          animation={activeAnim}
          expression={expression}
          emote={emote}
          nameLabel={agent.displayName}
          subLabel={`${discrete.activityLabel}${agent.isSimulated ? ' · SIM' : ''}`}
          statusColor={statusColor}
          isSelected={selectedAgentId === agent.id}
          showLabel={showAgentBadge}
          phaseOffset={index * 1.3}
          onClick={() => onSelectAgent(agent.id)}
        />
      )}
    </group>
  );
});

/**
 * Renders all registered and simulated characters across Willow Headquarters
 * and steps the Stage 5 autonomous office life simulation + animated displays.
 */
export const OfficeCharactersLayer = memo(function OfficeCharactersLayer({
  agents,
  workstations,
  activeFloorView,
  selectedAgentId,
  onSelectAgent,
}: OfficeCharactersLayerProps) {
  const animationOverrides = useOfficeStore((s) => s.animationOverrides);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const applyEvent = useOfficeStore((s) => s.applyEvent);
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;

  useFrame(({ clock }, delta) => {
    const elapsed = clock.getElapsedTime();
    stepOfficeSimulation(agents, workstations, delta, elapsed, applyEvent);
    updateAnimatedScreenTextures(elapsed);
  });

  return (
    <group>
      {agents.map((agent, index) => (
        <LiveSimulatedAgent
          key={agent.id}
          agent={agent}
          index={index}
          workstations={workstations}
          activeFloorView={activeFloorView}
          maxVisibleFloor={maxVisibleFloor}
          selectedAgentId={selectedAgentId}
          previewOverride={animationOverrides[agent.id] ?? null}
          showRoomLabels={showRoomLabels}
          onSelectAgent={onSelectAgent}
        />
      ))}
    </group>
  );
});
