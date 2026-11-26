import type { Agent, FloorNumber, OfficeEvent, Workstation } from '../../agents/types';
import { BUILDING_CONFIG, NAVIGATION_WAYPOINTS, type NavigationWaypoint } from '../blueprint';
import {
  type AgentWorldPose,
  type CharacterAnimation,
  type CharacterEmote,
  type CharacterExpression,
  computeAgentWorldPose,
  getExpressionAndEmoteForAnimation,
  mapAgentStatusToVisuals,
} from '../characters/characterTypes';

export interface RoutineStop {
  waypointId: string;
  dwellSec: number;
  animation: CharacterAnimation;
  activityLabel: string;
  faceYaw: number;
  eventSummary?: string;
}

export interface LiveAgentSimState {
  agentId: string;
  floor: FloorNumber;
  position: [number, number, number];
  rotationY: number;
  animation: CharacterAnimation;
  expression: CharacterExpression;
  emote: CharacterEmote;
  activityLabel: string;
  isSeated: boolean;
  isWalking: boolean;
}

interface PathPoint {
  position: [number, number, number];
  floor: FloorNumber;
}

interface RoamerRuntime {
  agentId: string;
  displayName: string;
  routine: RoutineStop[];
  routineIndex: number;
  currentWaypointId: string;
  mode: 'dwell' | 'walk';
  dwellRemaining: number;
  pathPoints: PathPoint[];
  segmentIndex: number;
  speed: number;
  position: [number, number, number];
  rotationY: number;
  floor: FloorNumber;
  animation: CharacterAnimation;
  activityLabel: string;
}

const WAYPOINT_MAP = new Map<string, NavigationWaypoint>(
  NAVIGATION_WAYPOINTS.map((wp) => [wp.id, wp]),
);

function dist3(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function floorFromY(y: number): FloorNumber {
  const fh = BUILDING_CONFIG.floorHeight;
  if (y >= fh * 1.5) return 2;
  if (y >= fh * 0.5) return 1;
  return 0;
}

/**
 * Shortest-path Dijkstra over NAVIGATION_WAYPOINTS.
 * Prefers walkable corridors & staircases over instant elevator jumps so staff visibly climb stairs.
 */
export function findWaypointPath(startId: string, goalId: string): NavigationWaypoint[] {
  const start = WAYPOINT_MAP.get(startId);
  const goal = WAYPOINT_MAP.get(goalId);
  if (!start || !goal) return [];
  if (startId === goalId) return [start];

  const distMap = new Map<string, number>([[startId, 0]]);
  const prevMap = new Map<string, string>();
  const unvisited = new Set<string>(WAYPOINT_MAP.keys());

  while (unvisited.size > 0) {
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const id of unvisited) {
      const d = distMap.get(id) ?? Infinity;
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    if (!bestId || bestDist === Infinity) break;
    if (bestId === goalId) break;
    unvisited.delete(bestId);

    const curr = WAYPOINT_MAP.get(bestId);
    if (!curr) continue;

    for (const neighborId of curr.neighbors) {
      if (!unvisited.has(neighborId)) continue;
      const next = WAYPOINT_MAP.get(neighborId);
      if (!next) continue;

      let weight = dist3(curr.position, next.position);
      // Slight penalty on elevator shaft transitions so staff naturally walk the switchback stairs
      if (curr.tag === 'elevator' && next.tag === 'elevator') {
        weight += 24;
      }
      const alt = bestDist + weight;
      if (alt < (distMap.get(neighborId) ?? Infinity)) {
        distMap.set(neighborId, alt);
        prevMap.set(neighborId, bestId);
      }
    }
  }

  if (!prevMap.has(goalId)) return [start];

  const chain: NavigationWaypoint[] = [];
  let cursor: string | undefined = goalId;
  while (cursor) {
    const wp = WAYPOINT_MAP.get(cursor);
    if (wp) chain.unshift(wp);
    cursor = prevMap.get(cursor);
  }
  return chain;
}

/**
 * Expands a waypoint sequence into smooth 3D walking coordinates, inserting exact
 * two-flight U-shaped switchback stair trajectories matching SwitchbackStaircase.tsx!
 */
function expandPathWithStairs(waypoints: NavigationWaypoint[]): PathPoint[] {
  const pts: PathPoint[] = [];

  for (let i = 0; i < waypoints.length; i += 1) {
    const curr = waypoints[i];
    if (i === 0) {
      pts.push({ position: [...curr.position], floor: curr.floor });
      continue;
    }

    const prev = waypoints[i - 1];
    if (prev.tag === 'stairs' && curr.tag === 'stairs' && prev.floor !== curr.floor) {
      const ascending = curr.floor > prev.floor;
      const baseFloor = ascending ? prev.floor : curr.floor;
      const baseY = baseFloor * BUILDING_CONFIG.floorHeight;
      const midY = baseY + BUILDING_CONFIG.floorHeight / 2;
      const topY = baseY + BUILDING_CONFIG.floorHeight;

      if (ascending) {
        // Flight 1 (West, X=-4.7): South->North (-8.8 -> -13.4), turn to East (X=-2.3), Flight 2 North->South
        pts.push(
          { position: [-4.7, baseY, -8.8], floor: prev.floor },
          { position: [-4.7, midY, -13.4], floor: curr.floor },
          { position: [-2.3, midY, -13.4], floor: curr.floor },
          { position: [-2.3, topY, -8.8], floor: curr.floor },
        );
      } else {
        // Descending exact reverse: Flight 2 (East, X=-2.3) North, turn West (X=-4.7), Flight 1 South
        pts.push(
          { position: [-2.3, topY, -8.8], floor: prev.floor },
          { position: [-2.3, midY, -13.4], floor: prev.floor },
          { position: [-4.7, midY, -13.4], floor: curr.floor },
          { position: [-4.7, baseY, -8.8], floor: curr.floor },
        );
      }
    }

    pts.push({ position: [...curr.position], floor: curr.floor });
  }

  return pts;
}

/**
 * Curated daily routines for Willow HQ's ambient staff (clearly simulated).
 * Covers hallways, Cafeteria, Reception, Meeting Rooms, Restrooms, Social Lounge,
 * Landscaped Garden, Floor 2 Break Hub, and Floor 3 Executive Lounge / Sky Terrace
 * while strictly keeping all 7 Floor-2 department rooms empty for future AI agents!
 */
const STAFF_ROUTINES: Record<string, RoutineStop[]> = {
  // Alex — Cafeteria -> Reception -> Main Conference -> Floor 2 Break Hub -> East Garden -> Cafeteria
  'agent-hq-host-01': [
    {
      waypointId: 'wp-g-cafe-dining',
      dwellSec: 6.5,
      animation: 'break',
      activityLabel: 'Coffee break in Cafeteria',
      faceYaw: -0.55,
      eventSummary: 'stopped by the Ground Floor Cafeteria for a coffee break (simulated).',
    },
    {
      waypointId: 'wp-g-reception',
      dwellSec: 6.0,
      animation: 'waving',
      activityLabel: 'Chatting at Reception',
      faceYaw: 0.25,
      eventSummary: 'walked over to greet Willow Receptionist in the entrance hall (simulated).',
    },
    {
      waypointId: 'wp-g-conference',
      dwellSec: 7.5,
      animation: 'thinking',
      activityLabel: 'Checking Main Conference',
      faceYaw: -1.25,
      eventSummary: 'checked the Main Conference presentation display (simulated).',
    },
    {
      waypointId: 'wp-f2-break-lounge',
      dwellSec: 8.5,
      animation: 'break',
      activityLabel: 'Break Hub recharge (F2)',
      faceYaw: 0.4,
      eventSummary: 'took the grand stairs up to the Floor 2 Break Hub (simulated).',
    },
    {
      waypointId: 'wp-g-garden-s',
      dwellSec: 7.5,
      animation: 'standing',
      activityLabel: 'Sunset breeze on South Patio',
      faceYaw: 0.2,
      eventSummary: 'stepped onto the sunlit South Garden patio (simulated).',
    },
  ],

  // Maya — Social Lounge -> East Garden -> Meeting B -> Floor 3 Sky Terrace -> Floor 2 Corridor -> Social Lounge
  'agent-hq-host-02': [
    {
      waypointId: 'wp-g-social',
      dwellSec: 8.0,
      animation: 'laughing',
      activityLabel: 'Socializing in Game Lounge',
      faceYaw: 0.4,
      eventSummary: 'relaxed in the Ground Floor Social & Game Lounge (simulated).',
    },
    {
      waypointId: 'wp-g-garden-ne',
      dwellSec: 6.5,
      animation: 'waving',
      activityLabel: 'Garden promenade walk',
      faceYaw: -1.35,
      eventSummary: 'strolled out into the Willow East Garden promenade (simulated).',
    },
    {
      waypointId: 'wp-g-meet-b',
      dwellSec: 7.0,
      animation: 'talking',
      activityLabel: 'Quick huddle in Meeting B',
      faceYaw: 2.8,
      eventSummary: 'visited Private Meeting Room B for a quick sync (simulated).',
    },
    {
      waypointId: 'wp-f3-terrace',
      dwellSec: 9.0,
      animation: 'standing',
      activityLabel: 'Enjoying Sky Terrace sunset',
      faceYaw: 0.35,
      eventSummary: 'walked up to the 3rd-Floor Executive Sky Terrace for sunset views (simulated).',
    },
    {
      waypointId: 'wp-f2-east',
      dwellSec: 5.5,
      animation: 'thinking',
      activityLabel: 'Strolling Floor 2 Gallery',
      faceYaw: -1.55,
      eventSummary: 'strolled along the sunlit Floor 2 Operations corridor (simulated).',
    },
  ],

  // Sam — East Garden -> Cafeteria -> Restrooms -> Floor 2 Break Hub -> Floor 3 Atrium -> East Garden
  'agent-hq-host-03': [
    {
      waypointId: 'wp-g-garden-e',
      dwellSec: 5.0,
      animation: 'waving',
      activityLabel: 'East Garden stroll',
      faceYaw: -1.57,
      eventSummary: 'enjoyed a sunset walk along the East Garden benches (simulated).',
    },
    {
      waypointId: 'wp-g-cafe-west',
      dwellSec: 7.0,
      animation: 'break',
      activityLabel: 'Grabbing coffee in Cafeteria',
      faceYaw: 1.2,
      eventSummary: 'headed inside the Cafeteria for an espresso refill (simulated).',
    },
    {
      waypointId: 'wp-g-restrooms',
      dwellSec: 4.5,
      animation: 'standing',
      activityLabel: 'Lobby facilities stop',
      faceYaw: Math.PI,
    },
    {
      waypointId: 'wp-f3-atrium-view',
      dwellSec: 8.5,
      animation: 'talking',
      activityLabel: 'Executive Atrium Landing',
      faceYaw: -0.9,
      eventSummary: 'climbed the switchback stairs to the 3rd-Floor Executive Atrium (simulated).',
    },
    {
      waypointId: 'wp-f2-west',
      dwellSec: 6.0,
      animation: 'standing',
      activityLabel: 'Checking Floor 2 West Hall',
      faceYaw: 1.57,
      eventSummary: 'walked along the Floor 2 Operations hallway (simulated).',
    },
  ],
};

// Shared module-level runtime registry so both 3D avatars and Inspector Close-Up Camera stay 100% synced
const roamerRuntimes = new Map<string, RoamerRuntime>();
const livePoseRegistry = new Map<string, LiveAgentSimState>();
const celebratingUntil = new Map<string, number>();
let lastEventEmitAt = 0;

/**
 * Triggers a brief joyful celebration emote when a real AI agent completes a task.
 * Lives outside React state so 3D frames stay allocation-free.
 */
export function triggerAgentCelebration(agentId: string, durationMs = 4500): void {
  celebratingUntil.set(agentId, Date.now() + durationMs);
}

export function clearAgentCelebration(agentId: string): void {
  celebratingUntil.delete(agentId);
}

function normalizeAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function ensureRoamerRuntime(agent: Agent): RoamerRuntime | null {
  if (!agent.isSimulated) return null;
  const routine = STAFF_ROUTINES[agent.id];
  if (!routine || routine.length === 0) return null;

  const existing = roamerRuntimes.get(agent.id);
  if (existing) return existing;

  const first = routine[0];
  const startWp = WAYPOINT_MAP.get(first.waypointId);
  if (!startWp) return null;

  const initialDwell =
    agent.id === 'agent-hq-host-03'
      ? 1.5
      : agent.id === 'agent-hq-host-02'
        ? 2.8
        : 4.2;

  const runtime: RoamerRuntime = {
    agentId: agent.id,
    displayName: agent.displayName,
    routine,
    routineIndex: 0,
    currentWaypointId: startWp.id,
    mode: 'dwell',
    dwellRemaining: initialDwell,
    pathPoints: [],
    segmentIndex: 0,
    speed: agent.id === 'agent-hq-host-02' ? 2.15 : agent.id === 'agent-hq-host-03' ? 2.0 : 2.05,
    position: [...startWp.position],
    rotationY: first.faceYaw,
    floor: startWp.floor,
    animation: first.animation,
    activityLabel: first.activityLabel,
  };

  roamerRuntimes.set(agent.id, runtime);
  return runtime;
}

function computeStationedAgentLiveState(
  agent: Agent,
  workstations: Workstation[],
  elapsedSec: number,
  index: number,
  receptionVisitorNearby: boolean,
): LiveAgentSimState {
  const base = computeAgentWorldPose(agent, workstations, index);

  // Real backend agents strictly obey truthful backend status & connectionState (no fake cycles!)
  if (!agent.isSimulated) {
    const isOffline = agent.status === 'offline' || agent.connectionState === 'disconnected';
    if (isOffline) {
      const visuals = mapAgentStatusToVisuals('offline', base.isSeated);
      return {
        agentId: agent.id,
        floor: base.floor,
        position: base.position,
        rotationY: base.rotationY,
        animation: visuals.animation,
        expression: visuals.expression,
        emote: visuals.emote,
        activityLabel: agent.observableActivity || 'Offline',
        isSeated: base.isSeated,
        isWalking: false,
      };
    }

    const celebrateExp = celebratingUntil.get(agent.id);
    if (celebrateExp && Date.now() < celebrateExp && agent.status === 'idle') {
      const visuals = getExpressionAndEmoteForAnimation('celebrating');
      return {
        agentId: agent.id,
        floor: base.floor,
        position: base.position,
        rotationY: base.rotationY,
        animation: 'celebrating',
        expression: visuals.expression,
        emote: visuals.emote,
        activityLabel: 'Task completed!',
        isSeated: base.isSeated,
        isWalking: false,
      };
    }
    if (celebrateExp && (Date.now() >= celebrateExp || agent.status !== 'idle')) {
      celebratingUntil.delete(agent.id);
    }

    const visuals = mapAgentStatusToVisuals(agent.status, base.isSeated);
    return {
      agentId: agent.id,
      floor: base.floor,
      position: base.position,
      rotationY: base.rotationY,
      animation: visuals.animation,
      expression: visuals.expression,
      emote: visuals.emote,
      activityLabel: agent.observableActivity || agent.status,
      isSeated: base.isSeated,
      isWalking: false,
    };
  }

  let animation: CharacterAnimation = base.baseAnim;
  let activityLabel = agent.observableActivity ?? agent.status;

  // Give stationed simulated staff natural micro-routines (typing, greeting visitors, brief stretches)
  if (base.isSeated) {
    if (agent.id === 'agent-receptionist-01') {
      if (receptionVisitorNearby) {
        animation = 'waving';
        activityLabel = 'Greeting colleague';
      } else {
        const cycle = Math.floor((elapsedSec + 4) / 9) % 4;
        animation = cycle === 2 ? 'waving' : cycle === 3 ? 'looking' : 'typing';
        activityLabel =
          cycle === 2
            ? 'Welcoming visitors'
            : cycle === 3
              ? 'Checking directory'
              : 'Coordinating front desk';
      }
    } else if (agent.id === 'agent-pa-01') {
      const cycle = Math.floor((elapsedSec + 11) / 10) % 4;
      animation =
        cycle === 0 ? 'typing' : cycle === 1 ? 'thinking' : cycle === 2 ? 'sitting' : 'typing';
      activityLabel =
        cycle === 1
          ? 'Reviewing schedule'
          : cycle === 2
            ? 'Ready for CEO requests'
            : 'Organizing briefing';
    }
  }

  const visuals =
    animation === base.baseAnim
      ? mapAgentStatusToVisuals(agent.status, base.isSeated)
      : getExpressionAndEmoteForAnimation(animation);

  return {
    agentId: agent.id,
    floor: base.floor,
    position: base.position,
    rotationY: base.rotationY,
    animation,
    expression: visuals.expression,
    emote: visuals.emote,
    activityLabel,
    isSeated: base.isSeated,
    isWalking: false,
  };
}

/**
 * Advances Willow Headquarters autonomous office life simulation by `delta` seconds.
 * Runs inside R3F `useFrame` with zero React allocations on the hot path; emits optional
 * clearly-labeled simulated arrival events to the Activity Feed.
 */
export function stepOfficeSimulation(
  agents: Agent[],
  workstations: Workstation[],
  delta: number,
  elapsedSec: number,
  onSimulatedEvent?: (event: OfficeEvent) => void,
): void {
  const dt = Math.min(delta, 0.1);
  let receptionVisitorNearby = false;

  for (let i = 0; i < agents.length; i += 1) {
    const agent = agents[i];
    const rt = ensureRoamerRuntime(agent);
    if (!rt) continue;

    if (rt.mode === 'dwell') {
      rt.dwellRemaining -= dt;
      const targetStop = rt.routine[rt.routineIndex];
      const yawDiff = normalizeAngleDelta(rt.rotationY, targetStop.faceYaw);
      rt.rotationY += yawDiff * Math.min(1, dt * 4.5);

      if (rt.dwellRemaining <= 0) {
        const nextIndex = (rt.routineIndex + 1) % rt.routine.length;
        const nextStop = rt.routine[nextIndex];
        const wpChain = findWaypointPath(rt.currentWaypointId, nextStop.waypointId);
        const expanded = expandPathWithStairs(wpChain);

        rt.routineIndex = nextIndex;
        if (expanded.length >= 2) {
          rt.pathPoints = expanded;
          rt.segmentIndex = 1;
          rt.mode = 'walk';
          rt.animation = 'walking';
          rt.activityLabel = `Walking → ${nextStop.activityLabel}`;
        } else {
          rt.dwellRemaining = nextStop.dwellSec;
          rt.animation = nextStop.animation;
          rt.activityLabel = nextStop.activityLabel;
        }
      }
    } else {
      // Advance smoothly along expanded 3D path (including multi-floor switchback staircases)
      const targetPt = rt.pathPoints[rt.segmentIndex];
      if (!targetPt) {
        rt.mode = 'dwell';
      } else {
        const dx = targetPt.position[0] - rt.position[0];
        const dy = targetPt.position[1] - rt.position[1];
        const dz = targetPt.position[2] - rt.position[2];
        const planarDist = Math.hypot(dx, dz);
        const totalDist = Math.hypot(dx, dy, dz);
        const step = rt.speed * dt;

        if (planarDist > 0.02) {
          const desiredYaw = Math.atan2(dx, dz);
          const yawDiff = normalizeAngleDelta(rt.rotationY, desiredYaw);
          rt.rotationY += yawDiff * Math.min(1, dt * 8.5);
        }

        if (totalDist <= step + 0.04) {
          rt.position[0] = targetPt.position[0];
          rt.position[1] = targetPt.position[1];
          rt.position[2] = targetPt.position[2];
          rt.floor = floorFromY(rt.position[1]);
          rt.segmentIndex += 1;

          if (rt.segmentIndex >= rt.pathPoints.length) {
            const arrived = rt.routine[rt.routineIndex];
            rt.currentWaypointId = arrived.waypointId;
            rt.mode = 'dwell';
            rt.dwellRemaining = arrived.dwellSec;
            rt.animation = arrived.animation;
            rt.activityLabel = arrived.activityLabel;

            const now = Date.now();
            if (arrived.eventSummary && onSimulatedEvent && now - lastEventEmitAt > 9500) {
              lastEventEmitAt = now;
              onSimulatedEvent({
                id: `evt-sim-roam-${rt.agentId}-${now}`,
                type: 'agent.status_changed',
                timestamp: new Date(now).toISOString(),
                agentId: rt.agentId,
                summary: `${rt.displayName} ${arrived.eventSummary}`,
                isSimulated: true,
              });
            }
          }
        } else {
          const t = step / totalDist;
          rt.position[0] += dx * t;
          rt.position[1] += dy * t;
          rt.position[2] += dz * t;
          rt.floor = floorFromY(rt.position[1]);
        }
      }
    }

    // Check if this roaming colleague is near Reception Desk ([0, 0, 7.6]) so Receptionist waves!
    if (rt.floor === 0 && Math.hypot(rt.position[0], rt.position[2] - 6.0) < 3.8) {
      receptionVisitorNearby = true;
    }

    const visuals = getExpressionAndEmoteForAnimation(rt.animation);
    livePoseRegistry.set(agent.id, {
      agentId: agent.id,
      floor: rt.floor,
      position: [rt.position[0], rt.position[1], rt.position[2]],
      rotationY: rt.rotationY,
      animation: rt.animation,
      expression: visuals.expression,
      emote: visuals.emote,
      activityLabel: rt.activityLabel,
      isSeated: false,
      isWalking: rt.mode === 'walk',
    });
  }

  // Update stationed agents (Receptionist, PA 01, and all real Floor 2 AI employees)
  const activeIds = new Set<string>();
  for (let i = 0; i < agents.length; i += 1) {
    const agent = agents[i];
    activeIds.add(agent.id);
    if (agent.isSimulated && STAFF_ROUTINES[agent.id]) continue;
    livePoseRegistry.set(
      agent.id,
      computeStationedAgentLiveState(agent, workstations, elapsedSec, i, receptionVisitorNearby),
    );
  }

  // Clean up poses for unregistered agents so removed entries never linger
  for (const key of livePoseRegistry.keys()) {
    if (!activeIds.has(key)) {
      livePoseRegistry.delete(key);
      roamerRuntimes.delete(key);
      celebratingUntil.delete(key);
    }
  }
}

export function getLiveSimState(agentId: string): LiveAgentSimState | undefined {
  return livePoseRegistry.get(agentId);
}

/**
 * Returns the exact live world pose for any agent (used by Close-Up Camera & Exploration proximity).
 * Falls back cleanly to static computeAgentWorldPose before the first animation frame.
 */
export function getLiveAgentPose(
  agent: Pick<Agent, 'id' | 'status' | 'workstationId'> & { departmentId?: Agent['departmentId'] },
  workstations: Workstation[],
  fallbackIndex = 0,
): AgentWorldPose {
  const live = livePoseRegistry.get(agent.id);
  if (live) {
    return {
      floor: live.floor,
      position: [...live.position],
      rotationY: live.rotationY,
      baseAnim: live.animation,
      isSeated: live.isSeated,
    };
  }
  return computeAgentWorldPose(agent, workstations, fallbackIndex);
}
