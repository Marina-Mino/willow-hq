/**
 * Core domain types for Willow Headquarters (AI Office).
 *
 * Designed to stay stable from simulated HQ staging through Phase 2+
 * (FastAPI backend + Hermes + independent Python agents).
 */

export type FloorNumber = 0 | 1 | 2;

export type FloorViewMode = 'all' | FloorNumber;

export type DepartmentId =
  | 'reception'
  | 'lobby'
  | 'cafeteria'
  | 'meeting'
  | 'garden'
  | 'lounge'
  | 'restrooms'
  | 'shared'
  | 'research'
  | 'development'
  | 'content'
  | 'marketing'
  | 'admin'
  | 'operations'
  | 'expansion'
  | 'executive'
  | 'executive_support';

export const FLOOR2_DEPARTMENT_IDS: readonly DepartmentId[] = [
  'research',
  'development',
  'content',
  'marketing',
  'admin',
  'operations',
  'expansion',
] as const;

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

export type BackendConnectionStatus =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'offline_simulated';

export type RuntimeType = 'simulated' | 'hermes' | 'python-worker' | 'custom';

export type TaskStatus =
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type TaskApprovalState = 'not_required' | 'pending' | 'approved' | 'rejected';

export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export type InteractionMode = 'management' | 'exploration';

export type WallSide = 'north' | 'south' | 'east' | 'west';

export type WallStyle = 'solid' | 'glass' | 'window' | 'open';

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DoorOpening {
  side: WallSide;
  /** Center coordinate along X (for north/south walls) or Z (for east/west walls). */
  center: number;
  width: number;
  kind: 'single' | 'double' | 'glass-double' | 'open-arch';
  connectsTo: string;
}

export type RoomCategory =
  | 'public'
  | 'circulation'
  | 'meeting'
  | 'department'
  | 'executive'
  | 'facility'
  | 'outdoor';

export interface RoomDefinition {
  id: string;
  name: string;
  shortLabel: string;
  floor: FloorNumber;
  departmentId: DepartmentId;
  category: RoomCategory;
  description: string;
  bounds: Rect2D;
  accentColor: string;
  floorMaterial: 'wood' | 'walnut' | 'tile' | 'carpet' | 'stone' | 'grass' | 'terrace';
  walls: Record<WallSide, WallStyle>;
  doors: DoorOpening[];
  /** Number of future agent workstation slots this room is designed to accommodate. */
  expansionCapacity: number;
  /** True for the 7 2nd-floor departments + executive expansion rooms kept empty initially. */
  reservedForFutureAgents?: boolean;
}

export interface Department {
  id: DepartmentId;
  name: string;
  floor: FloorNumber;
  description: string;
  accentColor: string;
}

export interface Workstation {
  id: string;
  label: string;
  floor: FloorNumber;
  roomId: string;
  departmentId: DepartmentId;
  assignedAgentId: string | null;
  position: [number, number, number];
  rotationY: number;
  kind: 'standard' | 'dev' | 'editing' | 'operations' | 'executive' | 'assistant' | 'reception';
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
  modelProvider?: string | null;
  /** Optional model identifier safe to display. */
  modelId?: string | null;

  capabilities: string[];
  status: AgentStatus;
  /**
   * Optional fine-grained observable stage (e.g., 'researching', 'editing')
   * populated only when supported by runtime events or simulated fixtures.
   */
  observableActivity?: string | null;
  currentTaskId: string | null;
  lastHeartbeatAt: string | null;
  connectionState: ConnectionState;
  /** Explicit flag so the UI always labels simulated employees honestly. */
  isSimulated: boolean;
  metadata?: Record<string, unknown>;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  departmentId?: DepartmentId | null;
  requiredCapabilities?: string[];
  assignedAgentId: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  requiresApproval?: boolean;
  approvalState?: TaskApprovalState;
  approvedAt?: string | null;
  approvedBy?: string | null;
  approvalNote?: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  progressPercent?: number | null;
  outputSummary?: string | null;
  outputDetail?: string | null;
  errorMessage?: string | null;
  isSimulated: boolean;
  metadata?: Record<string, unknown>;
}

export type OfficeEventType =
  | 'agent.registered'
  | 'agent.status_changed'
  | 'agent.heartbeat'
  | 'agent.disconnected'
  | 'agent.reconnected'
  | 'task.created'
  | 'task.assigned'
  | 'task.approval_updated'
  | 'task.started'
  | 'task.progress'
  | 'task.completed'
  | 'task.failed'
  | 'task.cancelled';

export interface OfficeEventPayload {
  agent?: Agent | null;
  task?: Task | null;
  unregistered?: boolean;
  reason?: string;
  previousStatus?: AgentStatus;
  status?: AgentStatus;
  previousWorkstationId?: string | null;
  workstationId?: string | null;
  [key: string]: unknown;
}

export interface OfficeEvent {
  id: string;
  type: OfficeEventType;
  timestamp: string;
  agentId?: string | null;
  taskId?: string | null;
  summary: string;
  isSimulated: boolean;
  payload?: OfficeEventPayload | null;
}

export interface OfficeSnapshot {
  departments: Department[];
  rooms: RoomDefinition[];
  workstations: Workstation[];
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
}

export interface BackendHealthStats {
  totalAgents: number;
  connectedAgents: number;
  workingAgents: number;
  offlineAgents: number;
  queuedTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  failedTasks: number;
  occupiedWorkstations: number;
  availableFloor2Workstations: number;
}

export interface BackendHealthInfo {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  database: 'ok' | 'error';
  serverTime: string;
  heartbeatTimeoutSec: number;
  healthCheckIntervalSec: number;
  websocketClients: number;
  authEnabled: boolean;
  configuredProviders: Record<string, boolean>;
  managedWorkers: number;
  stats: BackendHealthStats;
}

export type OfficeToastTone = 'mint' | 'rose' | 'amber' | 'sky';

export interface OfficeToast {
  id: string;
  tone: OfficeToastTone;
  title: string;
  message: string;
  taskId?: string | null;
  agentId?: string | null;
}

// ---------------------------------------------------------------------------
// Phase 2 Mutation Inputs (safe frontend -> FastAPI backend contracts)
// ---------------------------------------------------------------------------

export interface RegisterAgentInput {
  id?: string;
  displayName: string;
  role: string;
  description?: string;
  departmentId: DepartmentId;
  workstationId?: string | null;
  autoAssignWorkstation?: boolean;
  runtimeType?: RuntimeType;
  modelProvider?: string | null;
  modelId?: string | null;
  capabilities?: string[];
  status?: AgentStatus;
  observableActivity?: string | null;
  metadata?: Record<string, unknown>;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  departmentId?: DepartmentId | null;
  requiredCapabilities?: string[];
  assignedAgentId?: string | null;
  priority?: TaskPriority;
  requiresApproval?: boolean;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  assignedAgentId?: string | null;
  updateAssignedAgent?: boolean;
  status?: TaskStatus;
  priority?: TaskPriority;
  progressPercent?: number;
  observableActivity?: string;
  outputSummary?: string;
  outputDetail?: string;
  errorMessage?: string;
}
