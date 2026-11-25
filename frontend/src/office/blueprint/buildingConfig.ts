import type { FloorNumber, Rect2D } from '../../agents/types';

/**
 * Canonical structural dimensions for Willow Headquarters.
 * Shared across 3D building geometry, room layouts, collision checks, and navigation.
 */
export const BUILDING_CONFIG = {
  name: 'WILLOW HEADQUARTERS',
  width: 44, // X: -22 to +22
  depth: 30, // Z: -15 to +15
  halfWidth: 22,
  halfDepth: 15,
  floorCount: 3,
  floorHeight: 4.5, // Generous headroom for sunlit windows & 18-step switchback stairs
  slabThickness: 0.28,
  wallHeight: 4.22,
  wallThickness: 0.24,
  corridorZMin: -2.0,
  corridorZMax: 2.0,
  corridorWidth: 4.0,
} as const;

export const BUILDING_BOUNDS: Rect2D = {
  minX: -BUILDING_CONFIG.halfWidth,
  maxX: BUILDING_CONFIG.halfWidth,
  minZ: -BUILDING_CONFIG.halfDepth,
  maxZ: BUILDING_CONFIG.halfDepth,
};

export const GROUNDS_BOUNDS: Rect2D = {
  minX: -32,
  maxX: 38,
  minZ: -24,
  maxZ: 28,
};

/**
 * Vertically aligned service core rectangles — identical across Floors 0, 1, and 2.
 */
export const VERTICAL_CORE = {
  stairs: { minX: -6.0, maxX: -1.0, minZ: -15.0, maxZ: -9.0 } satisfies Rect2D,
  elevator: { minX: -1.0, maxX: 2.0, minZ: -15.0, maxZ: -9.0 } satisfies Rect2D,
  elevatorShaft: { minX: -1.0, maxX: 2.0, minZ: -15.0, maxZ: -11.5 } satisfies Rect2D,
  utility: { minX: 2.0, maxX: 5.0, minZ: -15.0, maxZ: -9.0 } satisfies Rect2D,
  restroomWest: { minX: 5.0, maxX: 8.0, minZ: -15.0, maxZ: -9.0 } satisfies Rect2D,
  restroomEast: { minX: 8.0, maxX: 11.0, minZ: -15.0, maxZ: -9.0 } satisfies Rect2D,
} as const;

export const FLOOR_META: Record<
  FloorNumber,
  { number: FloorNumber; label: string; shortLabel: string; subtitle: string; elevation: number }
> = {
  0: {
    number: 0,
    label: 'Floor 1 — Ground',
    shortLabel: 'F1 Ground',
    subtitle: 'Reception, Lobby, Cafeteria, Meetings & Garden',
    elevation: 0,
  },
  1: {
    number: 1,
    label: 'Floor 2 — Operations',
    shortLabel: 'F2 Ops',
    subtitle: '7 Department Workspaces, Ops Hub & Facilities',
    elevation: BUILDING_CONFIG.floorHeight,
  },
  2: {
    number: 2,
    label: 'Floor 3 — Executive',
    shortLabel: 'F3 Exec',
    subtitle: 'CEO Master Office, PA Suite, Lounge & Sky Terrace',
    elevation: BUILDING_CONFIG.floorHeight * 2,
  },
};

export function getFloorY(floor: FloorNumber): number {
  return floor * BUILDING_CONFIG.floorHeight;
}

export function getRectDimensions(rect: Rect2D): {
  width: number;
  depth: number;
  area: number;
  centerX: number;
  centerZ: number;
} {
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  return {
    width,
    depth,
    area: Math.round(width * depth),
    centerX: (rect.minX + rect.maxX) / 2,
    centerZ: (rect.minZ + rect.maxZ) / 2,
  };
}
