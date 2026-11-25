import type {
  Agent,
  Department,
  OfficeEvent,
  OfficeSnapshot,
  Task,
  Workstation,
} from '../agents/types';
import type { OfficeDataSource } from './dataSource';

const nowIso = (offsetMinutes = 0): string =>
  new Date(Date.now() - offsetMinutes * 60_000).toISOString();

const SIMULATED_DEPARTMENTS: Department[] = [
  {
    id: 'reception',
    name: 'Reception',
    description: 'Front entrance and visitor welcome area.',
    accentColor: '#F59E0B',
  },
  {
    id: 'management',
    name: 'Management',
    description: 'Executive coordination, daily planning, and assistant workflows.',
    accentColor: '#10B981',
  },
  {
    id: 'research',
    name: 'Research',
    description: 'Information gathering, source comparison, and technical analysis.',
    accentColor: '#3B82F6',
  },
  {
    id: 'development',
    name: 'Development',
    description: 'Application engineering, prototyping, testing, and debugging.',
    accentColor: '#8B5CF6',
  },
  {
    id: 'content',
    name: 'Content',
    description: 'Reserved zone for future short-form clipping and media workflows.',
    accentColor: '#EC4899',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Reserved zone for future real estate campaigns and lead workflows.',
    accentColor: '#F97316',
  },
  {
    id: 'meeting',
    name: 'Meeting Area',
    description: 'Shared collaboration space for planning and reviews.',
    accentColor: '#14B8A6',
  },
];

const SIMULATED_WORKSTATIONS: Workstation[] = [
  {
    id: 'ws-management-01',
    label: 'Management Desk 01',
    departmentId: 'management',
    assignedAgentId: 'agent-pa-01',
    position: [-5.5, 0, -3.6],
    rotationY: 0,
  },
  {
    id: 'ws-research-01',
    label: 'Research Desk 01',
    departmentId: 'research',
    assignedAgentId: 'agent-researcher-01',
    position: [0, 0, -3.6],
    rotationY: 0,
  },
  {
    id: 'ws-dev-01',
    label: 'Development Desk 01',
    departmentId: 'development',
    assignedAgentId: 'agent-developer-01',
    position: [5.5, 0, -3.6],
    rotationY: 0,
  },
];

const SIMULATED_AGENTS: Agent[] = [
  {
    id: 'agent-researcher-01',
    displayName: 'Researcher 01',
    role: 'Research Analyst (Simulated)',
    description:
      'Simulated placeholder representing a research employee. In Phase 3 this department will reflect your real Hermes researchers.',
    departmentId: 'research',
    workstationId: 'ws-research-01',
    runtimeType: 'simulated',
    modelProvider: undefined,
    modelId: undefined,
    capabilities: ['source-analysis', 'tool-comparison', 'brief-summaries'],
    status: 'working',
    observableActivity: 'Researching',
    currentTaskId: 'task-sim-01',
    lastHeartbeatAt: nowIso(0),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-developer-01',
    displayName: 'Developer 01',
    role: 'Software Developer (Simulated)',
    description:
      'Simulated placeholder representing a software engineering agent for websites, applications, and internal tools.',
    departmentId: 'development',
    workstationId: 'ws-dev-01',
    runtimeType: 'simulated',
    modelProvider: undefined,
    modelId: undefined,
    capabilities: ['typescript', 'python', 'prototyping', 'debugging'],
    status: 'working',
    observableActivity: 'Working',
    currentTaskId: 'task-sim-02',
    lastHeartbeatAt: nowIso(0),
    connectionState: 'simulated',
    isSimulated: true,
  },
  {
    id: 'agent-pa-01',
    displayName: 'Personal Assistant 01',
    role: 'Personal Daily Assistant (Simulated)',
    description:
      'Simulated placeholder representing a daily assistant for tasks, reminders, and activity summaries once integrations are authorized.',
    departmentId: 'management',
    workstationId: 'ws-management-01',
    runtimeType: 'simulated',
    modelProvider: undefined,
    modelId: undefined,
    capabilities: ['daily-briefing', 'task-organization', 'reminders'],
    status: 'idle',
    observableActivity: 'Idle',
    currentTaskId: null,
    lastHeartbeatAt: nowIso(1),
    connectionState: 'simulated',
    isSimulated: true,
  },
];

const SIMULATED_TASKS: Task[] = [
  {
    id: 'task-sim-01',
    title: 'Compare multi-agent event schemas',
    description:
      'Simulated research task reviewing observable status models and heartbeat intervals for future backend integration.',
    assignedAgentId: 'agent-researcher-01',
    status: 'in_progress',
    priority: 'normal',
    createdAt: nowIso(24),
    startedAt: nowIso(18),
    completedAt: null,
    progressPercent: 62,
    isSimulated: true,
  },
  {
    id: 'task-sim-02',
    title: 'Prototype 3D office workstation components',
    description:
      'Simulated development task assembling reusable low-poly desks, chairs, and character rigs.',
    assignedAgentId: 'agent-developer-01',
    status: 'in_progress',
    priority: 'high',
    createdAt: nowIso(35),
    startedAt: nowIso(30),
    completedAt: null,
    progressPercent: 78,
    isSimulated: true,
  },
  {
    id: 'task-sim-03',
    title: 'Prepare morning project summary',
    description:
      'Simulated personal assistant task completed earlier today. Waiting for the next assignment.',
    assignedAgentId: 'agent-pa-01',
    status: 'completed',
    priority: 'normal',
    createdAt: nowIso(90),
    startedAt: nowIso(85),
    completedAt: nowIso(70),
    progressPercent: 100,
    outputSummary: 'Simulated summary archived (no external services connected).',
    isSimulated: true,
  },
];

const INITIAL_EVENTS: OfficeEvent[] = [
  {
    id: 'evt-sim-01',
    type: 'agent.registered',
    timestamp: nowIso(40),
    agentId: 'agent-researcher-01',
    summary: 'Researcher 01 loaded (simulated fixture).',
    isSimulated: true,
  },
  {
    id: 'evt-sim-02',
    type: 'agent.registered',
    timestamp: nowIso(39),
    agentId: 'agent-developer-01',
    summary: 'Developer 01 loaded (simulated fixture).',
    isSimulated: true,
  },
  {
    id: 'evt-sim-03',
    type: 'agent.registered',
    timestamp: nowIso(38),
    agentId: 'agent-pa-01',
    summary: 'Personal Assistant 01 loaded (simulated fixture).',
    isSimulated: true,
  },
  {
    id: 'evt-sim-04',
    type: 'task.started',
    timestamp: nowIso(30),
    agentId: 'agent-developer-01',
    taskId: 'task-sim-02',
    summary: 'Developer 01 started simulated task "Prototype 3D office workstation components".',
    isSimulated: true,
  },
  {
    id: 'evt-sim-05',
    type: 'task.started',
    timestamp: nowIso(18),
    agentId: 'agent-researcher-01',
    taskId: 'task-sim-01',
    summary: 'Researcher 01 started simulated task "Compare multi-agent event schemas".',
    isSimulated: true,
  },
];

/**
 * Phase 1 simulated data provider.
 * Implements OfficeDataSource so Phase 2 can swap in a FastAPI HTTP + WebSocket client.
 */
export class SimulatedOfficeDataSource implements OfficeDataSource {
  readonly mode = 'simulated' as const;

  async getSnapshot(): Promise<OfficeSnapshot> {
    return {
      departments: SIMULATED_DEPARTMENTS,
      workstations: SIMULATED_WORKSTATIONS,
      agents: SIMULATED_AGENTS,
      tasks: SIMULATED_TASKS,
      recentEvents: [...INITIAL_EVENTS].reverse(),
      isSimulated: true,
    };
  }

  subscribe(onEvent: (event: OfficeEvent) => void): () => void {
    let counter = 10;
    const heartbeatAgents = ['agent-researcher-01', 'agent-developer-01', 'agent-pa-01'];

    // Emit gentle simulated heartbeats every 15s to demonstrate the live event pipeline.
    const intervalId = window.setInterval(() => {
      const agentId = heartbeatAgents[counter % heartbeatAgents.length];
      const agent = SIMULATED_AGENTS.find((item) => item.id === agentId);
      counter += 1;

      onEvent({
        id: `evt-sim-hb-${counter}`,
        type: 'agent.heartbeat',
        timestamp: new Date().toISOString(),
        agentId,
        summary: `${agent?.displayName ?? agentId} simulated heartbeat received.`,
        isSimulated: true,
      });
    }, 15_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }
}
