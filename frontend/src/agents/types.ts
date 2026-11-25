/**
 * Core domain types for AI Office.
 *
 * These interfaces are designed to stay stable from Phase 1 (simulated data)
 * through Phase 2+ (FastAPI backend + Hermes + independent Python agents).
 */

export type DepartmentId =
  | 'reception'
  | 'management'
  | 'research'
  | 'development'
  | 'content'
  | 'marketing'
  | 'meeting';

/**
 * Standardized observable agent statuses shared across all runtimes.
 */
export type AgentStatus =
  | 'idle'
  | 'working'
  | 'waiting'
  | 'blocked'
  | 'paused'
  | 'error'
  | 'offline';

export type ConnectionState = 'connected' | 'disconnected' | 'simulated';

export type RuntimeType = 'simulated' | 'hermes' | 'python-worker' | 'custom';

export type TaskStatus =
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export type InteractionMode = 'management' | 'exploration';

export interface Department {
  id: DepartmentId;
  name: string;
  description: string;
  accentColor: string;
}

export interface Workstation {
  id: string;
  label: string;
  departmentId: DepartmentId;
  assignedAgentId: string | null;
  position: [number, number, number];
  rotationY: number;
}

export interface Agent {
  id: string;
  displayName: string;
  role: string;
  description: string;
  departmentId: DepartmentId;
  workstationId: string | null;

  /** Execution runtime (kept separate from model provider). */
  runtimeType: RuntimeType;
  /** Optional model provider safe to display (e.g., 'gemini', 'openrouter'). */
  modelProvider?: string;
  /** Optional model identifier safe to display. */
  modelId?: string;

  capabilities: string[];
  status: AgentStatus;
  /**
   * Optional fine-grained observable stage (e.g., 'researching', 'editing')
   * populated only when supported by runtime events or simulated fixtures.
   */
  observableActivity?: string;
  currentTaskId: string | null;
  lastHeartbeatAt: string | null;
  connectionState: ConnectionState;
  /** Explicit flag so the UI always labels simulated employees honestly. */
  isSimulated: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedAgentId: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  progressPercent?: number;
  outputSummary?: string;
  errorMessage?: string;
  isSimulated: boolean;
}

export type OfficeEventType =
  | 'agent.registered'
  | 'agent.status_changed'
  | 'agent.heartbeat'
  | 'agent.disconnected'
  | 'agent.reconnected'
  | 'task.created'
  | 'task.assigned'
  | 'task.started'
  | 'task.progress'
  | 'task.completed'
  | 'task.failed';

export interface OfficeEvent {
  id: string;
  type: OfficeEventType;
  timestamp: string;
  agentId?: string;
  taskId?: string;
  summary: string;
  isSimulated: boolean;
}

export interface OfficeSnapshot {
  departments: Department[];
  workstations: Workstation[];
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
}
