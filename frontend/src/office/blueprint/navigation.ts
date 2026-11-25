import type { FloorNumber, Rect2D, RoomDefinition, Workstation } from '../../agents/types';
import { BUILDING_BOUNDS, VERTICAL_CORE, getFloorY } from './buildingConfig';
import { WILLOW_ROOMS } from './rooms';
import { WILLOW_WORKSTATIONS } from './workstations';

export interface NavigationWaypoint {
  id: string;
  floor: FloorNumber;
  position: [number, number, number];
  roomId: string;
  tag: 'corridor' | 'door' | 'stairs' | 'elevator' | 'lounge' | 'cafeteria' | 'garden' | 'restroom' | 'meeting';
  neighbors: string[];
}

const Y0 = getFloorY(0);
const Y1 = getFloorY(1);
const Y2 = getFloorY(2);

/**
 * Core navigation graph connecting all 3 floors, corridors, stairs, elevator,
 * social areas, restrooms, and the landscaped garden.
 * Used in Stage 5 for smooth NPC daily routines without walking through walls.
 */
export const NAVIGATION_WAYPOINTS: NavigationWaypoint[] = [
  // Floor 0 — Ground Spine (every edge steps cleanly through real doorways & clear of furniture!)
  { id: 'wp-g-entrance', floor: 0, position: [0, Y0, 13.6], roomId: 'g-reception', tag: 'door', neighbors: ['wp-g-reception'] },
  { id: 'wp-g-reception', floor: 0, position: [0, Y0, 5.2], roomId: 'g-reception', tag: 'corridor', neighbors: ['wp-g-entrance', 'wp-g-lobby-center', 'wp-g-door-rec-cafe'] },
  { id: 'wp-g-door-rec-cafe', floor: 0, position: [7.0, Y0, 6.5], roomId: 'g-reception', tag: 'door', neighbors: ['wp-g-reception', 'wp-g-cafe-west'] },
  { id: 'wp-g-lobby-center', floor: 0, position: [-0.6, Y0, 0], roomId: 'g-lobby', tag: 'corridor', neighbors: ['wp-g-reception', 'wp-g-west-corr', 'wp-g-east-corr', 'wp-g-core-hub'] },
  { id: 'wp-g-core-hub', floor: 0, position: [-0.8, Y0, -5.8], roomId: 'g-lobby', tag: 'corridor', neighbors: ['wp-g-lobby-center', 'wp-g-stairs', 'wp-g-elevator', 'wp-g-lobby-rest-lane'] },
  { id: 'wp-g-lobby-rest-lane', floor: 0, position: [5.4, Y0, -6.0], roomId: 'g-lobby', tag: 'corridor', neighbors: ['wp-g-core-hub', 'wp-g-restrooms'] },
  { id: 'wp-g-stairs', floor: 0, position: [-3.5, Y0, -8.5], roomId: 'g-stairs', tag: 'stairs', neighbors: ['wp-g-core-hub', 'wp-f2-stairs'] },
  { id: 'wp-g-elevator', floor: 0, position: [0.5, Y0, -10.4], roomId: 'g-elevator', tag: 'elevator', neighbors: ['wp-g-core-hub', 'wp-f2-elevator', 'wp-f3-elevator'] },
  { id: 'wp-g-restrooms', floor: 0, position: [6.5, Y0, -7.8], roomId: 'g-lobby', tag: 'restroom', neighbors: ['wp-g-lobby-rest-lane'] },

  // Ground West Wing (Main Conference, Meeting A, Meeting B)
  { id: 'wp-g-west-corr', floor: 0, position: [-11.5, Y0, 0], roomId: 'g-corridor-w', tag: 'corridor', neighbors: ['wp-g-lobby-center', 'wp-g-west-far', 'wp-g-door-conf', 'wp-g-door-meet-b'] },
  { id: 'wp-g-west-far', floor: 0, position: [-18.0, Y0, 0], roomId: 'g-corridor-w', tag: 'corridor', neighbors: ['wp-g-west-corr', 'wp-g-door-meet-a'] },
  { id: 'wp-g-door-conf', floor: 0, position: [-11.5, Y0, 2.0], roomId: 'g-conference', tag: 'door', neighbors: ['wp-g-west-corr', 'wp-g-conference'] },
  { id: 'wp-g-conference', floor: 0, position: [-11.5, Y0, 4.4], roomId: 'g-conference', tag: 'meeting', neighbors: ['wp-g-door-conf'] },
  { id: 'wp-g-door-meet-a', floor: 0, position: [-18.0, Y0, -2.0], roomId: 'g-meeting-small-1', tag: 'door', neighbors: ['wp-g-west-far', 'wp-g-meet-a'] },
  { id: 'wp-g-meet-a', floor: 0, position: [-18.0, Y0, -4.6], roomId: 'g-meeting-small-1', tag: 'meeting', neighbors: ['wp-g-door-meet-a'] },
  { id: 'wp-g-door-meet-b', floor: 0, position: [-10.0, Y0, -2.0], roomId: 'g-meeting-small-2', tag: 'door', neighbors: ['wp-g-west-corr', 'wp-g-meet-b'] },
  { id: 'wp-g-meet-b', floor: 0, position: [-10.0, Y0, -4.6], roomId: 'g-meeting-small-2', tag: 'meeting', neighbors: ['wp-g-door-meet-b'] },

  // Ground East Wing (Cafeteria, Social Lounge & Landscaped Garden)
  { id: 'wp-g-east-corr', floor: 0, position: [13.5, Y0, 0], roomId: 'g-corridor-e', tag: 'corridor', neighbors: ['wp-g-lobby-center', 'wp-g-east-far', 'wp-g-door-cafe-n'] },
  { id: 'wp-g-east-far', floor: 0, position: [16.5, Y0, 0], roomId: 'g-corridor-e', tag: 'corridor', neighbors: ['wp-g-east-corr', 'wp-g-door-social-s', 'wp-g-door-garden-e'] },
  { id: 'wp-g-door-social-s', floor: 0, position: [16.5, Y0, -2.0], roomId: 'g-social-lounge', tag: 'door', neighbors: ['wp-g-east-far', 'wp-g-social'] },
  { id: 'wp-g-social', floor: 0, position: [15.4, Y0, -8.8], roomId: 'g-social-lounge', tag: 'lounge', neighbors: ['wp-g-door-social-s', 'wp-g-door-social-e'] },
  { id: 'wp-g-door-social-e', floor: 0, position: [22.0, Y0, -8.5], roomId: 'g-social-lounge', tag: 'door', neighbors: ['wp-g-social', 'wp-g-garden-ne'] },
  { id: 'wp-g-door-cafe-n', floor: 0, position: [13.5, Y0, 2.0], roomId: 'g-cafeteria', tag: 'door', neighbors: ['wp-g-east-corr', 'wp-g-cafe-west'] },
  { id: 'wp-g-cafe-west', floor: 0, position: [10.4, Y0, 6.2], roomId: 'g-cafeteria', tag: 'cafeteria', neighbors: ['wp-g-door-cafe-n', 'wp-g-door-rec-cafe', 'wp-g-cafe-dining'] },
  { id: 'wp-g-cafe-dining', floor: 0, position: [15.0, Y0, 9.6], roomId: 'g-cafeteria', tag: 'cafeteria', neighbors: ['wp-g-cafe-west', 'wp-g-door-cafe-e', 'wp-g-door-cafe-s'] },
  { id: 'wp-g-door-cafe-e', floor: 0, position: [22.0, Y0, 8.5], roomId: 'g-cafeteria', tag: 'door', neighbors: ['wp-g-cafe-dining', 'wp-g-garden-se'] },
  { id: 'wp-g-door-cafe-s', floor: 0, position: [14.5, Y0, 15.0], roomId: 'g-cafeteria', tag: 'door', neighbors: ['wp-g-cafe-dining', 'wp-g-garden-s'] },
  { id: 'wp-g-door-garden-e', floor: 0, position: [22.0, Y0, 0], roomId: 'g-corridor-e', tag: 'door', neighbors: ['wp-g-east-far', 'wp-g-garden-e'] },
  { id: 'wp-g-garden-ne', floor: 0, position: [25.4, Y0, -8.5], roomId: 'g-garden-east', tag: 'garden', neighbors: ['wp-g-door-social-e', 'wp-g-garden-e'] },
  { id: 'wp-g-garden-e', floor: 0, position: [25.4, Y0, 3.2], roomId: 'g-garden-east', tag: 'garden', neighbors: ['wp-g-door-garden-e', 'wp-g-garden-ne', 'wp-g-garden-se'] },
  { id: 'wp-g-garden-se', floor: 0, position: [25.4, Y0, 8.5], roomId: 'g-garden-east', tag: 'garden', neighbors: ['wp-g-door-cafe-e', 'wp-g-garden-e', 'wp-g-garden-s-turn'] },
  { id: 'wp-g-garden-s-turn', floor: 0, position: [25.4, Y0, 16.4], roomId: 'g-garden-east', tag: 'garden', neighbors: ['wp-g-garden-se', 'wp-g-garden-s'] },
  { id: 'wp-g-garden-s', floor: 0, position: [14.5, Y0, 16.4], roomId: 'g-garden-south', tag: 'garden', neighbors: ['wp-g-door-cafe-s', 'wp-g-garden-s-turn'] },

  // Floor 1 — Operations Spine (7 department rooms kept empty of ambient roamers!)
  { id: 'wp-f2-center', floor: 1, position: [-0.6, Y1, 0], roomId: 'f2-corridor', tag: 'corridor', neighbors: ['wp-f2-break-mid', 'wp-f2-west', 'wp-f2-east'] },
  { id: 'wp-f2-break-mid', floor: 1, position: [-0.8, Y1, -3.6], roomId: 'f2-break-hub', tag: 'lounge', neighbors: ['wp-f2-center', 'wp-f2-core-hub'] },
  { id: 'wp-f2-core-hub', floor: 1, position: [-0.8, Y1, -7.6], roomId: 'f2-break-hub', tag: 'lounge', neighbors: ['wp-f2-break-mid', 'wp-f2-stairs', 'wp-f2-elevator', 'wp-f2-break-lounge', 'wp-f2-restrooms'] },
  { id: 'wp-f2-break-lounge', floor: 1, position: [3.2, Y1, -7.8], roomId: 'f2-break-hub', tag: 'lounge', neighbors: ['wp-f2-core-hub'] },
  { id: 'wp-f2-stairs', floor: 1, position: [-3.5, Y1, -8.5], roomId: 'f2-stairs', tag: 'stairs', neighbors: ['wp-f2-core-hub', 'wp-g-stairs', 'wp-f3-stairs'] },
  { id: 'wp-f2-elevator', floor: 1, position: [0.5, Y1, -10.4], roomId: 'f2-elevator', tag: 'elevator', neighbors: ['wp-f2-core-hub', 'wp-g-elevator', 'wp-f3-elevator'] },
  { id: 'wp-f2-restrooms', floor: 1, position: [7.0, Y1, -7.6], roomId: 'f2-break-hub', tag: 'restroom', neighbors: ['wp-f2-core-hub'] },
  { id: 'wp-f2-west', floor: 1, position: [-14.0, Y1, 0], roomId: 'f2-corridor', tag: 'corridor', neighbors: ['wp-f2-center'] },
  { id: 'wp-f2-east', floor: 1, position: [14.0, Y1, 0], roomId: 'f2-corridor', tag: 'corridor', neighbors: ['wp-f2-center'] },

  // Floor 2 — Executive Spine (Gallery, Atrium Landing, Executive Lounge, Sky Terrace, Boardroom)
  { id: 'wp-f3-center', floor: 2, position: [-2.2, Y2, 0], roomId: 'f3-corridor', tag: 'corridor', neighbors: ['wp-f3-core-hub', 'wp-f3-west', 'wp-f3-door-ceo', 'wp-f3-atrium-view'] },
  { id: 'wp-f3-core-hub', floor: 2, position: [-2.2, Y2, -6.8], roomId: 'f3-core-gallery', tag: 'corridor', neighbors: ['wp-f3-center', 'wp-f3-stairs', 'wp-f3-elevator', 'wp-f3-atrium-view', 'wp-f3-restrooms'] },
  { id: 'wp-f3-atrium-view', floor: 2, position: [3.6, Y2, -3.4], roomId: 'f3-core-gallery', tag: 'lounge', neighbors: ['wp-f3-core-hub', 'wp-f3-center'] },
  { id: 'wp-f3-stairs', floor: 2, position: [-3.5, Y2, -8.5], roomId: 'f3-stairs', tag: 'stairs', neighbors: ['wp-f3-core-hub', 'wp-f2-stairs'] },
  { id: 'wp-f3-elevator', floor: 2, position: [0.5, Y2, -10.4], roomId: 'f3-elevator', tag: 'elevator', neighbors: ['wp-f3-core-hub', 'wp-g-elevator', 'wp-f2-elevator'] },
  { id: 'wp-f3-restrooms', floor: 2, position: [7.2, Y2, -8.0], roomId: 'f3-core-gallery', tag: 'restroom', neighbors: ['wp-f3-core-hub'] },
  { id: 'wp-f3-west', floor: 2, position: [-4.0, Y2, 0], roomId: 'f3-corridor', tag: 'corridor', neighbors: ['wp-f3-center', 'wp-f3-west-far', 'wp-f3-door-lounge'] },
  { id: 'wp-f3-west-far', floor: 2, position: [-17.0, Y2, 0], roomId: 'f3-corridor', tag: 'corridor', neighbors: ['wp-f3-west', 'wp-f3-door-terrace'] },
  { id: 'wp-f3-door-lounge', floor: 2, position: [-4.0, Y2, 2.0], roomId: 'f3-exec-lounge', tag: 'door', neighbors: ['wp-f3-west', 'wp-f3-lounge'] },
  { id: 'wp-f3-lounge', floor: 2, position: [-4.0, Y2, 4.4], roomId: 'f3-exec-lounge', tag: 'lounge', neighbors: ['wp-f3-door-lounge'] },
  { id: 'wp-f3-door-terrace', floor: 2, position: [-17.0, Y2, 2.0], roomId: 'f3-sky-terrace', tag: 'door', neighbors: ['wp-f3-west-far', 'wp-f3-terrace'] },
  { id: 'wp-f3-terrace', floor: 2, position: [-17.4, Y2, 7.2], roomId: 'f3-sky-terrace', tag: 'garden', neighbors: ['wp-f3-door-terrace'] },
  { id: 'wp-f3-door-ceo', floor: 2, position: [7.5, Y2, 2.0], roomId: 'f3-corridor', tag: 'door', neighbors: ['wp-f3-center', 'wp-f3-east', 'wp-f3-ceo-entry'] },
  { id: 'wp-f3-ceo-entry', floor: 2, position: [7.5, Y2, 4.2], roomId: 'f3-ceo-suite', tag: 'door', neighbors: ['wp-f3-door-ceo'] },
  { id: 'wp-f3-east', floor: 2, position: [12.0, Y2, 0], roomId: 'f3-corridor', tag: 'corridor', neighbors: ['wp-f3-door-ceo', 'wp-f3-door-exec-meet'] },
  { id: 'wp-f3-door-exec-meet', floor: 2, position: [16.5, Y2, -2.0], roomId: 'f3-exec-meeting', tag: 'door', neighbors: ['wp-f3-east', 'wp-f3-exec-meet'] },
  { id: 'wp-f3-exec-meet', floor: 2, position: [16.5, Y2, -4.6], roomId: 'f3-exec-meeting', tag: 'meeting', neighbors: ['wp-f3-door-exec-meet'] },
];

export interface BlueprintValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    totalRooms: number;
    indoorRooms: number;
    outdoorZones: number;
    secondFloorDepartments: number;
    totalWorkstations: number;
    availableAgentSlots: number;
    waypoints: number;
  };
}

function rectsOverlap(a: Rect2D, b: Rect2D): boolean {
  const eps = 0.001;
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

function pointInsideRect(x: number, z: number, rect: Rect2D, margin = 0.4): boolean {
  return (
    x >= rect.minX + margin &&
    x <= rect.maxX - margin &&
    z >= rect.minZ + margin &&
    z <= rect.maxZ - margin
  );
}

function rectsEqual(a: Rect2D, b: Rect2D): boolean {
  return (
    a.minX === b.minX &&
    a.maxX === b.maxX &&
    a.minZ === b.minZ &&
    a.maxZ === b.maxZ
  );
}

/**
 * Programmatically verifies Willow Headquarters architectural integrity:
 * - No overlapping rooms on any floor
 * - Every indoor room fits strictly inside the 44x30m building envelope
 * - Every room has at least one accessible doorway / connection
 * - Vertical core (stairs, elevator, restrooms) aligns identically on all 3 floors
 * - Every workstation fits cleanly inside its parent room
 */
export function validateBlueprint(
  rooms: RoomDefinition[] = WILLOW_ROOMS,
  workstations: Workstation[] = WILLOW_WORKSTATIONS,
): BlueprintValidationResult {
  const errors: string[] = [];
  const roomMap = new Map<string, RoomDefinition>(rooms.map((r) => [r.id, r]));

  // 1. Check overlaps per floor & envelope bounds
  for (const floor of [0, 1, 2] as const) {
    const floorRooms = rooms.filter((r) => r.floor === floor);
    for (let i = 0; i < floorRooms.length; i += 1) {
      const a = floorRooms[i];
      if (a.bounds.maxX <= a.bounds.minX || a.bounds.maxZ <= a.bounds.minZ) {
        errors.push(`Invalid room bounds on ${a.id}`);
      }
      if (a.category !== 'outdoor') {
        if (
          a.bounds.minX < BUILDING_BOUNDS.minX ||
          a.bounds.maxX > BUILDING_BOUNDS.maxX ||
          a.bounds.minZ < BUILDING_BOUNDS.minZ ||
          a.bounds.maxZ > BUILDING_BOUNDS.maxZ
        ) {
          errors.push(`Indoor room ${a.id} extends outside building envelope.`);
        }
      }
      if (a.doors.length === 0) {
        errors.push(`Room ${a.id} has no doorway or circulation opening.`);
      }
      for (const door of a.doors) {
        if (!roomMap.has(door.connectsTo)) {
          errors.push(`Door in ${a.id} references unknown room "${door.connectsTo}".`);
        }
      }
      for (let j = i + 1; j < floorRooms.length; j += 1) {
        const b = floorRooms[j];
        if (rectsOverlap(a.bounds, b.bounds)) {
          errors.push(`Overlap on floor ${floor}: ${a.id} overlaps ${b.id}.`);
        }
      }
    }
  }

  // 2. Verify vertical core alignment on Floors 0, 1, 2
  const coreChecks: Array<[string, Rect2D]> = [
    ['g-stairs', VERTICAL_CORE.stairs],
    ['f2-stairs', VERTICAL_CORE.stairs],
    ['f3-stairs', VERTICAL_CORE.stairs],
    ['g-elevator', VERTICAL_CORE.elevator],
    ['f2-elevator', VERTICAL_CORE.elevator],
    ['f3-elevator', VERTICAL_CORE.elevator],
    ['g-restroom-w', VERTICAL_CORE.restroomWest],
    ['f2-restroom-w', VERTICAL_CORE.restroomWest],
    ['f3-restroom-w', VERTICAL_CORE.restroomWest],
    ['g-restroom-e', VERTICAL_CORE.restroomEast],
    ['f2-restroom-e', VERTICAL_CORE.restroomEast],
    ['f3-restroom-e', VERTICAL_CORE.restroomEast],
  ];
  for (const [roomId, expected] of coreChecks) {
    const room = roomMap.get(roomId);
    if (!room || !rectsEqual(room.bounds, expected)) {
      errors.push(`Vertical core misalignment for ${roomId}.`);
    }
  }

  // 3. Verify every workstation lies cleanly inside its parent room
  for (const ws of workstations) {
    const parent = roomMap.get(ws.roomId);
    if (!parent) {
      errors.push(`Workstation ${ws.id} references missing room ${ws.roomId}.`);
      continue;
    }
    if (parent.floor !== ws.floor) {
      errors.push(`Workstation ${ws.id} floor mismatch with room ${ws.roomId}.`);
    }
    if (!pointInsideRect(ws.position[0], ws.position[2], parent.bounds, 0.8)) {
      errors.push(`Workstation ${ws.id} is too close to or outside wall of ${ws.roomId}.`);
    }
  }

  const secondFloorDepartments = rooms.filter(
    (r) => r.floor === 1 && r.category === 'department',
  );
  if (secondFloorDepartments.length < 7) {
    errors.push(`Expected at least 7 department rooms on Floor 2, found ${secondFloorDepartments.length}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      totalRooms: rooms.length,
      indoorRooms: rooms.filter((r) => r.category !== 'outdoor').length,
      outdoorZones: rooms.filter((r) => r.category === 'outdoor').length,
      secondFloorDepartments: secondFloorDepartments.length,
      totalWorkstations: workstations.length,
      availableAgentSlots: rooms.reduce((sum, r) => sum + r.expansionCapacity, 0),
      waypoints: NAVIGATION_WAYPOINTS.length,
    },
  };
}
