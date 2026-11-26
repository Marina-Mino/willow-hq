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
import { sfxEngine } from '../simulation/sfxEngine';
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
 * - Plays cozy distance-attenuated mechanical keyboard typing sounds whenever a character is working/typing!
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
  const typeTimerRef = useRef(0.35 + (index % 5) * 0.22);
  const typeBurstRef = useRef(4 + (index % 4));
  const lastDiscreteRef = useRef<DiscreteVisualSnapshot>({
    floor: initialPose.floor,
    animation: initialPose.baseAnim,
    expression: initialVisuals.expression,
    emote: initialVisuals.emote,
    activityLabel: agent.observableActivity ?? agent.status,
    isSeated: initialPose.isSeated,
  });

  const [discrete, setDiscrete] = useState<DiscreteVisualSnapshot>(lastDiscreteRef.current);

  useFrame(({ camera }, delta) => {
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

    // Play realistic rhythmic keyboard typing clicks when this character is working/typing nearby!
    const isAgentOffline =
      !agent.isSimulated &&
      (agent.status === 'offline' || agent.connectionState === 'disconnected');
    const currentAnim = previewOverride ?? live.animation;
    const audibleOnFloor =
      activeFloorView === 'all' ? live.floor <= maxVisibleFloor : live.floor === activeFloorView;
    if (!isAgentOffline && audibleOnFloor && currentAnim === 'typing') {
      const dt = Math.min(delta, 0.08);
      typeTimerRef.current -= dt;
      if (typeTimerRef.current <= 0) {
        const dist = Math.hypot(
          camera.position.x - live.position[0],
          camera.position.y - (live.position[1] + 1.0),
          camera.position.z - live.position[2],
        );
        if (dist < 26) {
          const proximity = Math.max(0, 1 - dist / 26);
          const gainScale = 0.22 + 0.78 * proximity * proximity;
          sfxEngine.playAmbientKeystroke(gainScale);
        }
        typeBurstRef.current -= 1;
        if (typeBurstRef.current <= 0) {
          // Natural short reading/thinking pause between typing bursts
          typeBurstRef.current = 4 + Math.floor(Math.random() * 7);
          typeTimerRef.current = 0.45 + Math.random() * 0.85;
        } else {
          typeTimerRef.current = 0.085 + Math.random() * 0.095;
        }
      }
    }
  });

  const appearance = useMemo(() => getAppearanceForAgent(agent), [agent]);
  const isVisible = discrete.floor <= maxVisibleFloor;
  const isDisconnectedReal =
    !agent.isSimulated &&
    (agent.status === 'offline' || agent.connectionState === 'disconnected');
  const activeAnim = previewOverride ?? discrete.animation;
  const { expression, emote } = previewOverride
    ? getExpressionAndEmoteForAnimation(previewOverride)
    : { expression: discrete.expression, emote: discrete.emote };

  const statusColor = isDisconnectedReal ? STATUS_COLORS.offline : STATUS_COLORS[agent.status];
  const showAgentBadge =
    isVisible &&
    (showRoomLabels || selectedAgentId === agent.id) &&
    (activeFloorView === 'all'
      ? (discrete.floor === 0 && !discrete.isSeated) || !agent.isSimulated
      : discrete.floor === activeFloorView);

  const badgeTag = agent.isSimulated
    ? ' · SIM'
    : isDisconnectedReal
      ? ' · OFFLINE'
      : agent.modelProvider
        ? ` · ${agent.modelProvider.toUpperCase()}`
        : ' · LIVE';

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
          subLabel={`${discrete.activityLabel}${badgeTag}`}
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
  const isSimulated = useOfficeStore((s) => s.isSimulated);
  const applyEvent = useOfficeStore((s) => s.applyEvent);
  const maxVisibleFloor: FloorNumber = activeFloorView === 'all' ? 2 : activeFloorView;

  useFrame(({ clock }, delta) => {
    const elapsed = clock.getElapsedTime();
    // Only emit simulated roaming events into the feed when offline/simulated
    stepOfficeSimulation(
      agents,
      workstations,
      delta,
      elapsed,
      isSimulated ? applyEvent : undefined,
    );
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
