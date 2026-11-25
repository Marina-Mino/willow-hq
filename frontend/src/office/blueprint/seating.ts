import type { FloorNumber, Workstation } from '../../agents/types';
import { getFloorY } from './buildingConfig';

export interface InteractiveSeat {
  id: string;
  label: string;
  floor: FloorNumber;
  position: [number, number, number];
  rotationY: number;
  anim: 'typing' | 'sitting';
  workstationId?: string;
}

const Y0 = getFloorY(0);
const Y1 = getFloorY(1);
const Y2 = getFloorY(2);

function makeRoundTableSeats(
  prefix: string,
  label: string,
  floor: FloorNumber,
  cx: number,
  cz: number,
  radius: number,
): InteractiveSeat[] {
  const y = getFloorY(floor);
  const dist = radius + 0.56;
  return [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle, i) => ({
    id: `${prefix}-${i}`,
    label,
    floor,
    position: [cx + Math.sin(angle) * dist, y, cz + Math.cos(angle) * dist],
    rotationY: angle + Math.PI,
    anim: 'sitting',
  }));
}

function makeConferenceSeats(
  prefix: string,
  label: string,
  floor: FloorNumber,
  cx: number,
  cz: number,
  length: number,
  width: number,
  seatsPerSide: number,
): InteractiveSeat[] {
  const y = getFloorY(floor);
  const seats: InteractiveSeat[] = [];
  const spacing = (length - 1.2) / Math.max(1, seatsPerSide - 1);
  const startX = cx - (length - 1.2) / 2;
  const sideOffset = width / 2 + 0.54;

  for (let i = 0; i < seatsPerSide; i += 1) {
    const sx = startX + i * spacing;
    seats.push(
      {
        id: `${prefix}-n-${i}`,
        label,
        floor,
        position: [sx, y, cz - sideOffset],
        rotationY: 0,
        anim: 'sitting',
      },
      {
        id: `${prefix}-s-${i}`,
        label,
        floor,
        position: [sx, y, cz + sideOffset],
        rotationY: Math.PI,
        anim: 'sitting',
      },
    );
  }
  seats.push(
    {
      id: `${prefix}-w`,
      label,
      floor,
      position: [cx - length / 2 - 0.54, y, cz],
      rotationY: Math.PI / 2,
      anim: 'sitting',
    },
    {
      id: `${prefix}-e`,
      label,
      floor,
      position: [cx + length / 2 + 0.54, y, cz],
      rotationY: -Math.PI / 2,
      anim: 'sitting',
    },
  );
  return seats;
}

function makeDiningTableSeats(
  prefix: string,
  label: string,
  floor: FloorNumber,
  cx: number,
  cz: number,
): InteractiveSeat[] {
  const y = getFloorY(floor);
  return [
    { id: `${prefix}-0`, label, floor, position: [cx - 0.88, y, cz], rotationY: Math.PI / 2, anim: 'sitting' },
    { id: `${prefix}-1`, label, floor, position: [cx + 0.88, y, cz], rotationY: -Math.PI / 2, anim: 'sitting' },
    { id: `${prefix}-2`, label, floor, position: [cx, y, cz - 0.88], rotationY: 0, anim: 'sitting' },
    { id: `${prefix}-3`, label, floor, position: [cx, y, cz + 0.88], rotationY: Math.PI, anim: 'sitting' },
  ];
}

const STATIC_HQ_SEATS: InteractiveSeat[] = [
  // =========================================================================
  // FLOOR 1 — GROUND FLOOR CHAIRS, SOFAS, CAFETERIA, MEETINGS & GARDEN
  // =========================================================================
  { id: 'seat-rec-sofa', label: 'Reception Sofa', floor: 0, position: [-5.1, Y0, 11.0], rotationY: Math.PI / 2, anim: 'sitting' },
  { id: 'seat-rec-arm-w', label: 'Reception Armchair', floor: 0, position: [-3.3, Y0, 13.6], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-rec-arm-e', label: 'Welcome Armchair', floor: 0, position: [3.6, Y0, 13.5], rotationY: Math.PI - 0.35, anim: 'sitting' },
  { id: 'seat-lobby-sofa-w', label: 'Atrium West Sofa', floor: 0, position: [-4.5, Y0, -4.4], rotationY: Math.PI / 2, anim: 'sitting' },
  { id: 'seat-lobby-sofa-e', label: 'Atrium East Sofa', floor: 0, position: [8.4, Y0, -4.4], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-social-sofa', label: 'Social Lounge Sofa', floor: 0, position: [15.4, Y0, -13.2], rotationY: 0, anim: 'sitting' },

  // Cafeteria Kitchen Island Barstools & 4 Dining Tables
  { id: 'seat-cafe-stool-0', label: 'Kitchen Barstool', floor: 0, position: [13.85, Y0, 6.25], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-cafe-stool-1', label: 'Kitchen Barstool', floor: 0, position: [14.8, Y0, 6.25], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-cafe-stool-2', label: 'Kitchen Barstool', floor: 0, position: [15.75, Y0, 6.25], rotationY: Math.PI, anim: 'sitting' },
  ...makeDiningTableSeats('seat-cafe-t1', 'Cafeteria Chair', 0, 11.2, 8.6),
  ...makeDiningTableSeats('seat-cafe-t2', 'Cafeteria Chair', 0, 18.8, 8.8),
  ...makeDiningTableSeats('seat-cafe-t3', 'Cafeteria Chair', 0, 11.4, 12.2),
  ...makeDiningTableSeats('seat-cafe-t4', 'Cafeteria Chair', 0, 15.6, 12.4),

  // Main Conference & Private Meetings A / B
  ...makeConferenceSeats('seat-conf', 'Conference Chair', 0, -14.6, 8.6, 6.6, 2.0, 4),
  ...makeRoundTableSeats('seat-meeta', 'Meeting A Chair', 0, -18.0, -8.5, 1.25),
  ...makeRoundTableSeats('seat-meetb', 'Meeting B Chair', 0, -10.0, -8.5, 1.25),

  // Outdoor Garden Benches, Gazebo & Patio Tables
  { id: 'seat-bench-e1', label: 'East Garden Bench', floor: 0, position: [27.7, Y0, -4.5], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-bench-e2', label: 'East Garden Bench', floor: 0, position: [27.7, Y0, 4.5], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-bench-e3', label: 'East Garden Bench', floor: 0, position: [27.7, Y0, 12.0], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-gazebo-n', label: 'Garden Gazebo Bench', floor: 0, position: [29.2, Y0 + 0.1, 17.1], rotationY: 0, anim: 'sitting' },
  { id: 'seat-gazebo-s', label: 'Garden Gazebo Bench', floor: 0, position: [29.2, Y0 + 0.1, 20.5], rotationY: Math.PI, anim: 'sitting' },
  ...makeRoundTableSeats('seat-patio-1', 'Patio Chair', 0, 11.6, 19.2, 0.5),
  ...makeRoundTableSeats('seat-patio-2', 'Patio Chair', 0, 17.2, 19.2, 0.5),
  ...makeRoundTableSeats('seat-patio-3', 'Patio Chair', 0, 21.8, 19.2, 0.5),

  // =========================================================================
  // FLOOR 2 — DEPARTMENTS & BREAK HUB SEATING
  // =========================================================================
  { id: 'seat-f2-break-sofa', label: 'Break Hub Sofa', floor: 1, position: [3.0, Y1, -6.2], rotationY: 0, anim: 'sitting' },
  { id: 'seat-f2-break-arm', label: 'Break Hub Armchair', floor: 1, position: [5.8, Y1, -5.4], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f2-r1-arm', label: 'Research Reading Chair', floor: 1, position: [-20.4, Y1, -3.5], rotationY: Math.PI / 4, anim: 'sitting' },
  { id: 'seat-f2-r2-sofa', label: 'Dev Lounge Sofa', floor: 1, position: [-7.2, Y1, -5.2], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f2-r3-sofa', label: 'Studio Review Sofa', floor: 1, position: [19.4, Y1, -5.6], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f2-r7-sofa', label: 'Expansion Lounge Sofa', floor: 1, position: [19.0, Y1, 13.7], rotationY: Math.PI, anim: 'sitting' },
  ...makeRoundTableSeats('seat-f2-r1-t', 'Research Table Chair', 1, -16.2, -6.2, 0.95),
  ...makeRoundTableSeats('seat-f2-r4-t', 'Marketing Table Chair', 1, -13.6, 6.4, 1.05),
  ...makeRoundTableSeats('seat-f2-r5-t', 'Admin Table Chair', 1, -4.2, 6.2, 0.95),
  ...makeRoundTableSeats('seat-f2-r7-t', 'Expansion Table Chair', 1, 18.4, 8.6, 1.05),

  // =========================================================================
  // FLOOR 3 — CEO MASTER OFFICE, BOARDROOM, EXECUTIVE LOUNGE & SKY TERRACE
  // =========================================================================
  { id: 'seat-ceo-guest-1', label: 'CEO Guest Armchair', floor: 2, position: [14.2, Y2, 8.8], rotationY: Math.PI * 0.25, anim: 'sitting' },
  { id: 'seat-ceo-guest-2', label: 'CEO Guest Armchair', floor: 2, position: [16.0, Y2, 7.2], rotationY: Math.PI * 0.25, anim: 'sitting' },
  { id: 'seat-ceo-sofa', label: 'CEO Suite Sofa', floor: 2, position: [7.0, Y2, 13.4], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-ceo-arm', label: 'CEO Suite Armchair', floor: 2, position: [5.65, Y2, 11.4], rotationY: Math.PI / 2, anim: 'sitting' },
  ...makeRoundTableSeats('seat-ceo-table', 'CEO Private Table Chair', 2, 18.8, 5.4, 1.15),
  ...makeConferenceSeats('seat-boardroom', 'Boardroom Chair', 2, 16.5, -8.5, 6.0, 2.0, 4),
  { id: 'seat-f3-lounge-s1', label: 'Executive Lounge Sofa', floor: 2, position: [-4.0, Y2, 12.2], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-f3-lounge-s2', label: 'Executive Lounge Sofa', floor: 2, position: [-4.0, Y2, 6.4], rotationY: 0, anim: 'sitting' },
  { id: 'seat-f3-lounge-a1', label: 'Executive Armchair', floor: 2, position: [-7.6, Y2, 9.2], rotationY: Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f3-lounge-a2', label: 'Executive Armchair', floor: 2, position: [-0.4, Y2, 9.2], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f3-terrace-sofa', label: 'Sky Terrace Sofa', floor: 2, position: [-17.2, Y2, 12.2], rotationY: Math.PI, anim: 'sitting' },
  { id: 'seat-f3-terrace-arm', label: 'Sky Terrace Armchair', floor: 2, position: [-19.6, Y2, 9.2], rotationY: Math.PI / 2, anim: 'sitting' },
  ...makeDiningTableSeats('seat-f3-terrace-d', 'Sky Terrace Chair', 2, -15.6, 5.4),
  { id: 'seat-f3-atrium-sofa', label: 'Atrium Landing Sofa', floor: 2, position: [7.6, Y2, -5.0], rotationY: -Math.PI / 2, anim: 'sitting' },
  { id: 'seat-f3-atrium-arm', label: 'Atrium Landing Armchair', floor: 2, position: [5.6, Y2, -6.9], rotationY: 0, anim: 'sitting' },
  { id: 'seat-f3-lib-sofa', label: 'Library Sofa', floor: 2, position: [-10.4, Y2, -12.4], rotationY: 0, anim: 'sitting' },
  ...makeRoundTableSeats('seat-f3-lib-t', 'Library Table Chair', 2, -18.2, -10.8, 1.1),
];

/**
 * Computes an InteractiveSeat for any unoccupied workstation desk (including the CEO Master Desk!).
 */
export function getWorkstationSeat(ws: Workstation): InteractiveSeat | null {
  if (ws.assignedAgentId) return null;
  const chairOffsetZ =
    ws.kind === 'reception' ? 1.0 : ws.kind === 'executive' ? 1.05 : 0.84;
  const wx = ws.position[0] + Math.sin(ws.rotationY) * chairOffsetZ;
  const wz = ws.position[2] + Math.cos(ws.rotationY) * chairOffsetZ;
  return {
    id: `seat-${ws.id}`,
    label: ws.kind === 'executive' ? 'CEO Executive Chair' : ws.label.replace(' (Available)', ''),
    floor: ws.floor,
    position: [wx, getFloorY(ws.floor), wz],
    rotationY: ws.rotationY + Math.PI,
    anim: 'typing',
    workstationId: ws.id,
  };
}

/**
 * Returns every sittable chair, desk chair, sofa, barstool, and garden bench across all 3 floors.
 */
export function getAllInteractiveSeats(workstations: Workstation[]): InteractiveSeat[] {
  const deskSeats = workstations
    .map((ws) => getWorkstationSeat(ws))
    .filter((s): s is InteractiveSeat => s !== null);
  return [...deskSeats, ...STATIC_HQ_SEATS];
}
