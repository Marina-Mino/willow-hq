import type { Workstation } from '../../agents/types';
import { getFloorY } from './buildingConfig';

const Y0 = getFloorY(0);
const Y1 = getFloorY(1);
const Y2 = getFloorY(2);

/**
 * Starter workstations positioned cleanly inside their respective rooms.
 *
 * Notice: All 7 Second-Floor department workstations start with `assignedAgentId: null`
 * so the department rooms begin ready for future Hermes, Gemini, OpenRouter, and Python agents.
 */
export const WILLOW_WORKSTATIONS: Workstation[] = [
  // Floor 0 — Ground Reception
  {
    id: 'ws-reception-01',
    label: 'Willow HQ Reception Desk',
    floor: 0,
    roomId: 'g-reception',
    departmentId: 'reception',
    assignedAgentId: 'agent-receptionist-01',
    position: [0, Y0, 7.6],
    rotationY: Math.PI,
    kind: 'reception',
  },

  // Floor 1 — Room 1: Research & Intelligence (empty initially for Hermes researchers)
  {
    id: 'ws-research-01',
    label: 'Research Desk 01 (Available)',
    floor: 1,
    roomId: 'f2-research',
    departmentId: 'research',
    assignedAgentId: null,
    position: [-19.4, Y1, -12.0],
    rotationY: 0,
    kind: 'standard',
  },
  {
    id: 'ws-research-02',
    label: 'Research Desk 02 (Available)',
    floor: 1,
    roomId: 'f2-research',
    departmentId: 'research',
    assignedAgentId: null,
    position: [-16.4, Y1, -12.0],
    rotationY: 0,
    kind: 'standard',
  },
  {
    id: 'ws-research-03',
    label: 'Research Desk 03 (Available)',
    floor: 1,
    roomId: 'f2-research',
    departmentId: 'research',
    assignedAgentId: null,
    position: [-19.4, Y1, -7.8],
    rotationY: 0,
    kind: 'standard',
  },

  // Floor 1 — Room 2: Development Department
  {
    id: 'ws-dev-01',
    label: 'Dev Station 01 (Available)',
    floor: 1,
    roomId: 'f2-development',
    departmentId: 'development',
    assignedAgentId: null,
    position: [-11.5, Y1, -12.0],
    rotationY: 0,
    kind: 'dev',
  },
  {
    id: 'ws-dev-02',
    label: 'Dev Station 02 (Available)',
    floor: 1,
    roomId: 'f2-development',
    departmentId: 'development',
    assignedAgentId: null,
    position: [-8.4, Y1, -12.0],
    rotationY: 0,
    kind: 'dev',
  },
  {
    id: 'ws-dev-03',
    label: 'Dev Station 03 (Available)',
    floor: 1,
    roomId: 'f2-development',
    departmentId: 'development',
    assignedAgentId: null,
    position: [-11.5, Y1, -7.8],
    rotationY: 0,
    kind: 'dev',
  },

  // Floor 1 — Room 3: Content Creation Department
  {
    id: 'ws-content-01',
    label: 'Editing Suite 01 (Available)',
    floor: 1,
    roomId: 'f2-content',
    departmentId: 'content',
    assignedAgentId: null,
    position: [13.8, Y1, -12.0],
    rotationY: 0,
    kind: 'editing',
  },
  {
    id: 'ws-content-02',
    label: 'Editing Suite 02 (Available)',
    floor: 1,
    roomId: 'f2-content',
    departmentId: 'content',
    assignedAgentId: null,
    position: [17.4, Y1, -12.0],
    rotationY: 0,
    kind: 'editing',
  },

  // Floor 1 — Room 4: Marketing & Real Estate Department
  {
    id: 'ws-marketing-01',
    label: 'Marketing Desk 01 (Available)',
    floor: 1,
    roomId: 'f2-marketing',
    departmentId: 'marketing',
    assignedAgentId: null,
    position: [-19.2, Y1, 11.8],
    rotationY: Math.PI,
    kind: 'standard',
  },
  {
    id: 'ws-marketing-02',
    label: 'Marketing Desk 02 (Available)',
    floor: 1,
    roomId: 'f2-marketing',
    departmentId: 'marketing',
    assignedAgentId: null,
    position: [-15.2, Y1, 11.8],
    rotationY: Math.PI,
    kind: 'standard',
  },

  // Floor 1 — Room 5: Personal Assistant & Administration Department
  {
    id: 'ws-admin-01',
    label: 'Admin Desk 01 (Available)',
    floor: 1,
    roomId: 'f2-admin',
    departmentId: 'admin',
    assignedAgentId: null,
    position: [-8.2, Y1, 11.8],
    rotationY: Math.PI,
    kind: 'assistant',
  },
  {
    id: 'ws-admin-02',
    label: 'Admin Desk 02 (Available)',
    floor: 1,
    roomId: 'f2-admin',
    departmentId: 'admin',
    assignedAgentId: null,
    position: [-4.2, Y1, 11.8],
    rotationY: Math.PI,
    kind: 'assistant',
  },

  // Floor 1 — Room 6: Agent Operations & Monitoring Department
  {
    id: 'ws-ops-central',
    label: 'Central Operations Console (Available)',
    floor: 1,
    roomId: 'f2-operations',
    departmentId: 'operations',
    assignedAgentId: null,
    position: [5.4, Y1, 8.6],
    rotationY: Math.PI / 2,
    kind: 'operations',
  },
  {
    id: 'ws-ops-01',
    label: 'Monitoring Desk 01 (Available)',
    floor: 1,
    roomId: 'f2-operations',
    departmentId: 'operations',
    assignedAgentId: null,
    position: [8.4, Y1, 6.4],
    rotationY: Math.PI / 2,
    kind: 'operations',
  },
  {
    id: 'ws-ops-02',
    label: 'Monitoring Desk 02 (Available)',
    floor: 1,
    roomId: 'f2-operations',
    departmentId: 'operations',
    assignedAgentId: null,
    position: [8.4, Y1, 11.4],
    rotationY: Math.PI / 2,
    kind: 'operations',
  },

  // Floor 1 — Room 7: Future Expansion (1 starter bay, huge open floor)
  {
    id: 'ws-expansion-01',
    label: 'Expansion Starter Bay 01 (Available)',
    floor: 1,
    roomId: 'f2-expansion',
    departmentId: 'expansion',
    assignedAgentId: null,
    position: [14.2, Y1, 12.0],
    rotationY: Math.PI,
    kind: 'standard',
  },

  // Floor 2 — CEO Master Office & Personal Assistant Workstation
  {
    id: 'ws-ceo-pa-01',
    label: 'CEO Personal Assistant Workstation',
    floor: 2,
    roomId: 'f3-ceo-suite',
    departmentId: 'executive',
    assignedAgentId: 'agent-pa-01',
    position: [6.8, Y2, 6.2],
    rotationY: Math.PI,
    kind: 'assistant',
  },
  {
    id: 'ws-ceo-master',
    label: 'CEO Master Executive Desk',
    floor: 2,
    roomId: 'f3-ceo-suite',
    departmentId: 'executive',
    assignedAgentId: null,
    position: [17.4, Y2, 10.6],
    rotationY: -Math.PI * 0.75,
    kind: 'executive',
  },
];
