import type {
  Agent,
  OfficeEvent,
  OfficeSnapshot,
  Task,
} from '../agents/types';
import {
  WILLOW_DEPARTMENTS,
  WILLOW_ROOMS,
  WILLOW_WORKSTATIONS,
} from '../office/blueprint';
import type { OfficeDataSource } from './dataSource';

const nowIso = (offsetMinutes = 0): string =>
  new Date(Date.now() - offsetMinutes * 60_000).toISOString();

/**
 * Initial simulated HQ cast.
 *
 * Per Willow Headquarters specification:
 * - All 7 Second-Floor department rooms begin EMPTY of assigned AI agents
 *   so future Hermes, Gemini, OpenRouter, and Python agents can populate them cleanly.
 * - Clearly labeled simulated HQ staff bring the Reception, CEO Suite, and shared areas to life.
 */
export const SIMULATED_HQ_STAFF: Agent[] = [
  {
    id: 'agent-receptionist-01',
    displayName: 'Willow Receptionist',
    role: 'Front Desk Coordinator (Simulated)',
    description:
      'Simulated HQ front-desk character welcoming visitors at the Ground Floor main entrance and directory.',
    departmentId: 'reception',
    workstationId: 'ws-reception-01',
    runtimeType: 'simulated',
    capabilities: ['visitor-welcome', 'directory-guidance'],
    status: 'working',
    observableActivity: 'Welcoming visitors',
    currentTaskId: 'task-sim-reception',
    lastHeartbeatAt: nowIso(0),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-pa-01',
    displayName: 'Personal Assistant 01',
    role: 'CEO Personal Assistant (Simulated)',
    description:
      'Simulated placeholder seated at the dedicated assistant workstation inside the 3rd-floor CEO Master Office. Ready to connect to real personal assistant workflows later.',
    departmentId: 'executive',
    workstationId: 'ws-ceo-pa-01',
    runtimeType: 'simulated',
    capabilities: ['daily-briefing', 'task-organization', 'reminders', 'scheduling'],
    status: 'idle',
    observableActivity: 'Idle',
    currentTaskId: null,
    lastHeartbeatAt: nowIso(0),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-hq-host-01',
    displayName: 'HQ Staff — Alex',
    role: 'Simulated HQ Staff (Ambient)',
    description:
      'Simulated headquarters staff member demonstrating lively cafeteria, lobby, and garden routines.',
    departmentId: 'cafeteria',
    workstationId: null,
    runtimeType: 'simulated',
    capabilities: ['hq-ambient-routine'],
    status: 'idle',
    observableActivity: 'On break',
    currentTaskId: null,
    lastHeartbeatAt: nowIso(1),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-hq-host-02',
    displayName: 'HQ Staff — Maya',
    role: 'Simulated HQ Staff (Ambient)',
    description:
      'Simulated headquarters staff member demonstrating hallway movement, meetings, and social interactions.',
    departmentId: 'lounge',
    workstationId: null,
    runtimeType: 'simulated',
    capabilities: ['hq-ambient-routine'],
    status: 'idle',
    observableActivity: 'Socializing',
    currentTaskId: null,
    lastHeartbeatAt: nowIso(1),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-hq-host-03',
    displayName: 'HQ Staff — Sam',
    role: 'Simulated HQ Staff (Ambient)',
    description:
      'Simulated headquarters staff member demonstrating outdoor garden walks and meeting room visits.',
    departmentId: 'garden',
    workstationId: null,
    runtimeType: 'simulated',
    capabilities: ['hq-ambient-routine'],
    status: 'idle',
    observableActivity: 'Garden walk',
    currentTaskId: null,
    lastHeartbeatAt: nowIso(2),
    connectionState: 'simulated',
    isSimulated: true,
  },
];

const SIMULATED_TASKS: Task[] = [
  {
    id: 'task-sim-reception',
    title: 'Maintain Willow HQ floor directory',
    description:
      'Simulated front-desk demonstration task keeping lobby visitor guidance active.',
    assignedAgentId: 'agent-receptionist-01',
    status: 'in_progress',
    priority: 'normal',
    createdAt: nowIso(45),
    startedAt: nowIso(40),
    completedAt: null,
    progressPercent: 70,
    isSimulated: true,
  },
  {
    id: 'task-sim-briefing',
    title: 'Prepare CEO executive morning briefing',
    description:
      'Simulated executive assistant task completed earlier today (no external services connected).',
    assignedAgentId: 'agent-pa-01',
    status: 'completed',
    priority: 'normal',
    createdAt: nowIso(95),
    startedAt: nowIso(90),
    completedAt: nowIso(75),
    progressPercent: 100,
    outputSummary: 'Simulated summary archived locally.',
    isSimulated: true,
  },
];

const INITIAL_EVENTS: OfficeEvent[] = [
  {
    id: 'evt-sim-01',
    type: 'agent.registered',
    timestamp: nowIso(40),
    agentId: 'agent-receptionist-01',
    summary: 'Willow Receptionist loaded on Ground Floor (simulated).',
    isSimulated: true,
  },
  {
    id: 'evt-sim-02',
    type: 'agent.registered',
    timestamp: nowIso(39),
    agentId: 'agent-pa-01',
    summary: 'Personal Assistant 01 loaded in 3rd-Floor CEO Suite (simulated).',
    isSimulated: true,
  },
  {
    id: 'evt-sim-03',
    type: 'task.started',
    timestamp: nowIso(38),
    agentId: 'agent-receptionist-01',
    taskId: 'task-sim-reception',
    summary: 'Willow HQ Stage 1 blueprint initialized — 7 Floor-2 department rooms ready for future AI agents.',
    isSimulated: true,
  },
];

/**
 * Simulated data provider implementing OfficeDataSource.
 * Future backend integration replaces this provider with HTTP + WebSockets
 * without rewriting the 3D Willow Headquarters scene.
 */
export class SimulatedOfficeDataSource implements OfficeDataSource {
  readonly mode = 'simulated' as const;

  async getSnapshot(): Promise<OfficeSnapshot> {
    return {
      departments: WILLOW_DEPARTMENTS,
      rooms: WILLOW_ROOMS,
      workstations: WILLOW_WORKSTATIONS,
      agents: SIMULATED_HQ_STAFF,
      tasks: SIMULATED_TASKS,
      recentEvents: [...INITIAL_EVENTS].reverse(),
      isSimulated: true,
    };
  }

  subscribe(onEvent: (event: OfficeEvent) => void): () => void {
    let counter = 10;
    const heartbeatAgents = ['agent-receptionist-01', 'agent-pa-01'];

    const intervalId = window.setInterval(() => {
      const agentId = heartbeatAgents[counter % heartbeatAgents.length];
      const agent = SIMULATED_HQ_STAFF.find((item) => item.id === agentId);
      counter += 1;

      onEvent({
        id: `evt-sim-hb-${counter}`,
        type: 'agent.heartbeat',
        timestamp: new Date().toISOString(),
        agentId,
        summary: `${agent?.displayName ?? agentId} simulated heartbeat received.`,
        isSimulated: true,
      });
    }, 18_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }
}
