import type { FloorNumber, Rect2D, RoomDefinition, WallStyle } from '../../agents/types';
import { BUILDING_BOUNDS, BUILDING_CONFIG } from './buildingConfig';
import { WILLOW_ROOMS } from './rooms';

export type StructuralWallKind =
  | 'exterior-window'
  | 'exterior-solid'
  | 'glass-partition'
  | 'solid-interior'
  | 'terrace-railing';

export interface WallSegment {
  id: string;
  floor: FloorNumber;
  orientation: 'horizontal' | 'vertical';
  /** Fixed coordinate: Z for horizontal walls, X for vertical walls. */
  line: number;
  start: number;
  end: number;
  kind: StructuralWallKind;
  hasDoorFrameStart?: boolean;
  hasDoorFrameEnd?: boolean;
}

export interface DoorFramePlacement {
  id: string;
  floor: FloorNumber;
  orientation: 'horizontal' | 'vertical';
  line: number;
  center: number;
  width: number;
  kind: 'single' | 'double' | 'glass-double' | 'open-arch';
  isExterior: boolean;
}

interface RawEdge {
  orientation: 'horizontal' | 'vertical';
  line: number;
  start: number;
  end: number;
  style: WallStyle;
  isExterior: boolean;
  isTerrace: boolean;
}

interface OpeningInterval {
  start: number;
  end: number;
  center: number;
  width: number;
  kind: 'single' | 'double' | 'glass-double' | 'open-arch';
}

const EPS = 0.01;

function stylePriority(style: WallStyle): number {
  switch (style) {
    case 'open':
      return 0;
    case 'glass':
      return 2;
    case 'window':
      return 3;
    case 'solid':
      return 1;
  }
}

function classifyWall(edge: RawEdge): StructuralWallKind | null {
  if (edge.style === 'open') return null;
  if (edge.isTerrace && edge.isExterior) return 'terrace-railing';
  if (edge.isExterior) {
    return edge.style === 'window' ? 'exterior-window' : 'exterior-solid';
  }
  return edge.style === 'glass' ? 'glass-partition' : 'solid-interior';
}

/**
 * Generates deduplicated structural wall segments, door frames, and 2D collision boxes
 * for a given floor directly from WILLOW_ROOMS.
 *
 * Because shared boundaries between adjacent rooms are merged along canonical grid lines
 * and door openings from either side are subtracted before splitting, there is:
 * - Zero Z-fighting from overlapping room walls
 * - Zero blocked doorways
 * - Exact alignment between visible walls and player/NPC collision boxes
 */
export function buildFloorStructure(
  floor: FloorNumber,
  rooms: RoomDefinition[] = WILLOW_ROOMS,
): {
  walls: WallSegment[];
  doors: DoorFramePlacement[];
  colliders: Rect2D[];
} {
  const floorRooms = rooms.filter((r) => r.floor === floor && r.category !== 'outdoor');
  const terraceRooms = rooms.filter((r) => r.floor === floor && r.id === 'f3-sky-terrace');
  const activeRooms = [...floorRooms, ...terraceRooms];

  // Group raw edges and door openings by canonical grid line: "h:<z>" or "v:<x>"
  const lineEdges = new Map<string, RawEdge[]>();
  const lineOpenings = new Map<string, OpeningInterval[]>();

  const addEdge = (key: string, edge: RawEdge) => {
    const arr = lineEdges.get(key) ?? [];
    arr.push(edge);
    lineEdges.set(key, arr);
  };

  const addOpening = (key: string, opening: OpeningInterval) => {
    const arr = lineOpenings.get(key) ?? [];
    arr.push(opening);
    lineOpenings.set(key, arr);
  };

  for (const room of activeRooms) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const isTerrace = room.id === 'f3-sky-terrace';

    const northExt = Math.abs(minZ - BUILDING_BOUNDS.minZ) < EPS;
    const southExt = Math.abs(maxZ - BUILDING_BOUNDS.maxZ) < EPS;
    const westExt = Math.abs(minX - BUILDING_BOUNDS.minX) < EPS;
    const eastExt = Math.abs(maxX - BUILDING_BOUNDS.maxX) < EPS;

    addEdge(`h:${minZ}`, {
      orientation: 'horizontal',
      line: minZ,
      start: minX,
      end: maxX,
      style: isTerrace && northExt ? 'open' : room.walls.north,
      isExterior: northExt,
      isTerrace,
    });
    addEdge(`h:${maxZ}`, {
      orientation: 'horizontal',
      line: maxZ,
      start: minX,
      end: maxX,
      style: isTerrace && southExt ? 'glass' : room.walls.south,
      isExterior: southExt,
      isTerrace,
    });
    addEdge(`v:${minX}`, {
      orientation: 'vertical',
      line: minX,
      start: minZ,
      end: maxZ,
      style: isTerrace && westExt ? 'glass' : room.walls.west,
      isExterior: westExt,
      isTerrace,
    });
    addEdge(`v:${maxX}`, {
      orientation: 'vertical',
      line: maxX,
      start: minZ,
      end: maxZ,
      style: room.walls.east,
      isExterior: eastExt,
      isTerrace,
    });

    for (const door of room.doors) {
      const half = door.width / 2;
      const lineKey =
        door.side === 'north'
          ? `h:${minZ}`
          : door.side === 'south'
            ? `h:${maxZ}`
            : door.side === 'west'
              ? `v:${minX}`
              : `v:${maxX}`;

      addOpening(lineKey, {
        start: door.center - half,
        end: door.center + half,
        center: door.center,
        width: door.width,
        kind: door.kind,
      });
    }
  }

  const walls: WallSegment[] = [];
  const doors: DoorFramePlacement[] = [];
  let wallCounter = 0;
  let doorCounter = 0;

  for (const [key, edges] of lineEdges.entries()) {
    const orientation = edges[0].orientation;
    const line = edges[0].line;
    const openings = lineOpenings.get(key) ?? [];

    // Collect all break points along this grid line (edge endpoints + opening endpoints)
    const coordSet = new Set<number>();
    for (const e of edges) {
      coordSet.add(e.start);
      coordSet.add(e.end);
    }
    for (const o of openings) {
      coordSet.add(o.start);
      coordSet.add(o.end);
    }
    const coords = Array.from(coordSet).sort((a, b) => a - b);

    // Deduplicate physical door frames on this grid line
    const seenDoors = new Set<string>();
    for (const o of openings) {
      const doorKey = `${o.center.toFixed(2)}:${o.width.toFixed(2)}`;
      if (seenDoors.has(doorKey)) continue;
      seenDoors.add(doorKey);

      if (o.kind !== 'open-arch') {
        const covering = edges.filter((e) => e.start <= o.center + EPS && e.end >= o.center - EPS);
        const isExterior = covering.some((e) => e.isExterior);
        doors.push({
          id: `door-f${floor}-${doorCounter++}`,
          floor,
          orientation,
          line,
          center: o.center,
          width: o.width,
          kind: o.kind,
          isExterior,
        });
      }
    }

    // Evaluate each elementary sub-interval [coords[i], coords[i+1]]
    const rawSpans: Array<{ start: number; end: number; kind: StructuralWallKind }> = [];

    for (let i = 0; i < coords.length - 1; i += 1) {
      const a = coords[i];
      const b = coords[i + 1];
      if (b - a < 0.05) continue;
      const mid = (a + b) / 2;

      // Skip interval if carved out by any doorway/arch opening
      const isCarved = openings.some((o) => mid >= o.start + EPS && mid <= o.end - EPS);
      if (isCarved) continue;

      const covering = edges.filter((e) => e.start <= mid + EPS && e.end >= mid - EPS);
      if (covering.length === 0) continue;

      // If BOTH sides explicitly declare 'open', leave completely open
      const allOpen = covering.every((e) => e.style === 'open');
      if (allOpen) continue;

      // If an interior boundary has one 'open' side and one non-open side (e.g. corridor open to glass room),
      // pick the highest-priority non-open edge.
      const nonOpen = covering.filter((e) => e.style !== 'open');
      if (nonOpen.length === 0) continue;

      // Prefer terrace railing on Sky Terrace exterior edges; otherwise highest style priority
      nonOpen.sort((x, y) => {
        if (x.isTerrace && x.isExterior) return -1;
        if (y.isTerrace && y.isExterior) return 1;
        if (x.isExterior !== y.isExterior) return x.isExterior ? -1 : 1;
        return stylePriority(y.style) - stylePriority(x.style);
      });

      const kind = classifyWall(nonOpen[0]);
      if (!kind) continue;

      const prev = rawSpans[rawSpans.length - 1];
      if (prev && prev.kind === kind && Math.abs(prev.end - a) < EPS) {
        prev.end = b;
      } else {
        rawSpans.push({ start: a, end: b, kind });
      }
    }

    for (const span of rawSpans) {
      walls.push({
        id: `wall-f${floor}-${wallCounter++}`,
        floor,
        orientation,
        line,
        start: span.start,
        end: span.end,
        kind: span.kind,
      });
    }
  }

  // Generate 2D collision boxes from every wall segment (with a comfortable player radius pad)
  const halfT = BUILDING_CONFIG.wallThickness / 2 + 0.16;
  const colliders: Rect2D[] = walls.map((w) =>
    w.orientation === 'horizontal'
      ? { minX: w.start, maxX: w.end, minZ: w.line - halfT, maxZ: w.line + halfT }
      : { minX: w.line - halfT, maxX: w.line + halfT, minZ: w.start, maxZ: w.end },
  );

  // Add elevator shaft side/back collision inside elevator room so player stays in vestibule/cab cleanly
  colliders.push(
    { minX: -1.1, maxX: -0.85, minZ: -15.0, maxZ: -11.5 },
    { minX: 1.85, maxX: 2.1, minZ: -15.0, maxZ: -11.5 },
    { minX: -1.0, maxX: 2.0, minZ: -15.1, maxZ: -14.7 },
  );

  return { walls, doors, colliders };
}

const structureCache = new Map<FloorNumber, ReturnType<typeof buildFloorStructure>>();

export function getFloorStructure(floor: FloorNumber) {
  const cached = structureCache.get(floor);
  if (cached) return cached;
  const built = buildFloorStructure(floor);
  structureCache.set(floor, built);
  return built;
}
