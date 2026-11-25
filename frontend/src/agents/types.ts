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
  rooms: RoomDefinition[];
  workstations: Workstation[];
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
}
