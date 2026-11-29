import type {
  Agent,
  AgentStatus,
  BackendConnectionStatus,
  BackendHealthInfo,
  CreateTaskInput,
  OfficeEvent,
  OfficeSnapshot,
  RegisterAgentInput,
  Task,
} from '../agents/types';

/**
 * Abstraction boundary between the frontend and data providers.
 *
 * Phase 1 uses a SimulatedOfficeDataSource.
 * Phase 2 connects ApiOfficeDataSource (HTTP + WebSocket /ws/office) with
 * graceful fallback to SimulatedOfficeDataSource when the backend is offline.
 */
export interface OfficeDataSource {
  readonly mode: 'simulated' | 'backend';
  getSnapshot(): Promise<OfficeSnapshot>;
  getHealth?(): Promise<BackendHealthInfo>;
  subscribe(
    onEvent: (event: OfficeEvent) => void,
    options?: {
      onConnectionChange?: (status: BackendConnectionStatus) => void;
      onResyncSnapshot?: (snapshot: OfficeSnapshot) => void;
    },
  ): () => void;

  // Live backend mutations (implemented by ApiOfficeDataSource)
  registerAgent?(input: RegisterAgentInput): Promise<Agent>;
  updateAgentStatus?(
    agentId: string,
    status: AgentStatus,
    observableActivity?: string,
  ): Promise<Agent>;
  disconnectAgent?(agentId: string, reason?: string): Promise<Agent>;
  unregisterAgent?(agentId: string): Promise<Agent>;
  createTask?(input: CreateTaskInput): Promise<Task>;
  assignTask?(taskId: string, agentId: string | null): Promise<Task>;
  reviewTaskApproval?(
    taskId: string,
    decision: 'approve' | 'reject',
    note?: string,
  ): Promise<Task>;
  retryTask?(taskId: string): Promise<Task>;
  cancelTask?(taskId: string): Promise<Task>;
}
