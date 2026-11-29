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
  Workstation,
} from '../agents/types';
import {
  WILLOW_DEPARTMENTS,
  WILLOW_ROOMS,
  WILLOW_WORKSTATIONS,
} from '../office/blueprint';
import type { OfficeDataSource } from './dataSource';
import { SIMULATED_HQ_STAFF } from './simulatedDataSource';

interface BackendSnapshotPayload {
  workstations: Array<Pick<Workstation, 'id' | 'assignedAgentId'>>;
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
}

interface WsEnvelope {
  kind: 'hello' | 'event' | 'ping' | 'pong';
  event?: OfficeEvent;
  serverTime?: string;
}

export interface ApiOfficeDataSourceOptions {
  /** Base HTTP URL (empty string uses same-origin `/willow-api` & `/willow-ws` or `/api` & `/ws`). */
  baseUrl?: string;
  /** Coexist the 5 Ground/Executive simulated HQ staff (`isSimulated: true`) alongside Floor 2 real AI agents. */
  includeSimulatedHqStaff?: boolean;
  /** Timeout for HTTP requests before falling back to simulated mode. */
  requestTimeoutMs?: number;
}

/**
 * Resolves the HTTP base URL:
 * - Uses `VITE_API_BASE_URL` if configured in frontend/.env
 * - Otherwise uses same-origin `''` so both single-port FastAPI and Vite proxy work seamlessly.
 */
function resolveDefaultBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  return configured ? configured.replace(/\/+$/, '') : '';
}

function buildUrl(baseUrl: string, prefix: string, subpath: string): string {
  const cleanSub = subpath.startsWith('/') ? subpath : `/${subpath}`;
  return `${baseUrl}${prefix}${cleanSub}`;
}

function buildWebSocketUrl(baseUrl: string, wsPrefix: string): string {
  const wsPath = `${wsPrefix}/office`;
  if (baseUrl) {
    const parsed = new URL(baseUrl, window.location.origin);
    parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    parsed.pathname = `${parsed.pathname.replace(/\/+$/, '')}${wsPath}`;
    return parsed.toString();
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${wsPath}`;
}

/**
 * Merges live FastAPI backend state with the canonical 3D Willow HQ blueprint:
 * - Preserves full 3D room geometry, walls, doors, and starter workstation coordinates.
 * - Applies live backend workstation occupancy onto Floor 2 (and Executive PA) desks cleanly.
 * - Keeps the 5 Ground/Executive ambient staff (`isSimulated: true`) optionally coexisting
 *   without ever occupying any Floor 2 department room!
 */
export function mergeBackendSnapshot(
  backend: BackendSnapshotPayload,
  includeSimulatedHqStaff = true,
): OfficeSnapshot {
  const wsMap = new Map<string, string | null>();
  for (const ws of backend.workstations) {
    wsMap.set(ws.id, ws.assignedAgentId ?? null);
  }

  const backendAgentIds = new Set(backend.agents.map((a) => a.id));
  const mergedWorkstations: Workstation[] = WILLOW_WORKSTATIONS.map((blueprintWs) => {
    const backendOccupant = wsMap.get(blueprintWs.id);
    if (backendOccupant) {
      return { ...blueprintWs, assignedAgentId: backendOccupant };
    }
    // Keep simulated Ground Reception / Executive PA seated only if no real agent took that desk
    if (
      includeSimulatedHqStaff &&
      blueprintWs.floor !== 1 &&
      blueprintWs.assignedAgentId &&
      !backendAgentIds.has(blueprintWs.assignedAgentId)
    ) {
      return { ...blueprintWs };
    }
    return { ...blueprintWs, assignedAgentId: null };
  });

  // Real backend agents first, followed by clearly-labeled simulated ambient HQ staff
  const ambientStaff = includeSimulatedHqStaff
    ? SIMULATED_HQ_STAFF.filter((sim) => {
        if (backendAgentIds.has(sim.id)) return false;
        // If a real backend agent (like Daily Buddy!) claimed Reception or PA desk, replace the placeholder cleanly
        if (sim.workstationId && wsMap.get(sim.workstationId)) return false;
        return true;
      })
    : [];

  return {
    departments: WILLOW_DEPARTMENTS,
    rooms: WILLOW_ROOMS,
    workstations: mergedWorkstations,
    agents: [...backend.agents, ...ambientStaff],
    tasks: backend.tasks,
    recentEvents: backend.recentEvents,
    isSimulated: false,
  };
}

/**
 * Live FastAPI + WebSocket data provider for Willow Headquarters.
 *
 * Uses `/willow-api` & `/willow-ws` (with automatic `/api` & `/ws` fallback) so
 * cloud preview proxies that reserve `/api/*` never hijack Willow HQ traffic,
 * and falls back gracefully to lightweight HTTP snapshot sync if WebSockets are blocked.
 */
export class ApiOfficeDataSource implements OfficeDataSource {
  readonly mode = 'backend' as const;

  private readonly baseUrl: string;
  private readonly includeSimulatedHqStaff: boolean;
  private readonly requestTimeoutMs: number;
  private apiPrefix = '/willow-api';
  private wsPrefix = '/willow-ws';

  constructor(options: ApiOfficeDataSourceOptions = {}) {
    this.baseUrl = (options.baseUrl ?? resolveDefaultBaseUrl()).replace(/\/+$/, '');
    this.includeSimulatedHqStaff = options.includeSimulatedHqStaff ?? true;
    this.requestTimeoutMs = options.requestTimeoutMs ?? 6500;
  }

  private async fetchJsonWithPrefix<T>(
    prefix: string,
    subpath: string,
    init?: RequestInit,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), this.requestTimeoutMs);
    try {
      const response = await fetch(buildUrl(this.baseUrl, prefix, subpath), {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init?.headers ?? {}),
        },
      });
      if (!response.ok) {
        let message = `HTTP ${response.status}`;
        try {
          const err = (await response.json()) as { detail?: string };
          if (err.detail) message = err.detail;
        } catch {
          // keep status message
        }
        throw new Error(message);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error(`Unexpected response content-type: ${contentType || 'unknown'}`);
      }
      return (await response.json()) as T;
    } finally {
      window.clearTimeout(timer);
    }
  }

  private async requestJson<T>(subpath: string, init?: RequestInit): Promise<T> {
    return this.fetchJsonWithPrefix<T>(this.apiPrefix, subpath, init);
  }

  async getSnapshot(): Promise<OfficeSnapshot> {
    try {
      const data = await this.fetchJsonWithPrefix<BackendSnapshotPayload>(
        this.apiPrefix,
        '/snapshot',
      );
      return mergeBackendSnapshot(data, this.includeSimulatedHqStaff);
    } catch (firstErr) {
      // Automatically fall back between /willow-api and /api for maximum proxy compatibility
      const altApi = this.apiPrefix === '/willow-api' ? '/api' : '/willow-api';
      const altWs = altApi === '/willow-api' ? '/willow-ws' : '/ws';
      try {
        const data = await this.fetchJsonWithPrefix<BackendSnapshotPayload>(altApi, '/snapshot');
        this.apiPrefix = altApi;
        this.wsPrefix = altWs;
        return mergeBackendSnapshot(data, this.includeSimulatedHqStaff);
      } catch {
        throw firstErr;
      }
    }
  }

  subscribe(
    onEvent: (event: OfficeEvent) => void,
    options?: {
      onConnectionChange?: (status: BackendConnectionStatus) => void;
      onResyncSnapshot?: (snapshot: OfficeSnapshot) => void;
    },
  ): () => void {
    let closed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let pollTimer: number | null = null;
    let attempt = 0;
    let hasConnectedOnce = false;
    let wsHealthy = false;

    const clearSocketTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    const stopHttpFallbackPoll = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startHttpFallbackPoll = () => {
      if (closed || pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (closed || wsHealthy) return;
        void this.getSnapshot()
          .then((snap) => {
            if (!closed && !wsHealthy) {
              options?.onConnectionChange?.('live');
              options?.onResyncSnapshot?.(snap);
            }
          })
          .catch(() => {
            if (!closed && !wsHealthy) {
              options?.onConnectionChange?.('reconnecting');
            }
          });
      }, 2000);
    };

    const scheduleReconnect = () => {
      if (closed) return;
      wsHealthy = false;
      attempt += 1;
      const delayMs = Math.min(10_000, 1200 * Math.pow(1.6, Math.min(attempt - 1, 5)));

      // If WebSockets are blocked by a preview proxy, keep live updates flowing via HTTP polling
      if (attempt >= 2) {
        startHttpFallbackPoll();
      } else {
        options?.onConnectionChange?.('reconnecting');
      }

      reconnectTimer = window.setTimeout(() => {
        connect();
      }, delayMs);
    };

    const connect = () => {
      if (closed) return;
      clearSocketTimers();
      const wsUrl = buildWebSocketUrl(this.baseUrl, this.wsPrefix);

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        if (closed) {
          socket?.close();
          return;
        }
        const wasReconnect = hasConnectedOnce;
        hasConnectedOnce = true;
        wsHealthy = true;
        attempt = 0;
        stopHttpFallbackPoll();
        options?.onConnectionChange?.('live');

        // Re-sync snapshot after any temporary disconnect so zero events are missed
        if (wasReconnect && options?.onResyncSnapshot) {
          void this.getSnapshot()
            .then((snap) => {
              if (!closed) options.onResyncSnapshot?.(snap);
            })
            .catch(() => {
              // ignore transient resync error; socket retry handles sustained drops
            });
        }

        pingTimer = window.setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send('ping');
          }
        }, 20_000);
      };

      socket.onmessage = (msg) => {
        if (closed) return;
        try {
          const parsed = JSON.parse(String(msg.data)) as WsEnvelope;
          if (parsed.kind === 'event' && parsed.event) {
            onEvent(parsed.event);
          } else if (parsed.kind === 'ping' && socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ kind: 'pong' }));
          }
        } catch {
          // ignore malformed frames
        }
      };

      socket.onclose = () => {
        clearSocketTimers();
        if (!closed) {
          scheduleReconnect();
        }
      };

      socket.onerror = () => {
        // onclose will trigger immediately afterwards and schedule reconnect cleanly
      };
    };

    connect();

    return () => {
      closed = true;
      clearSocketTimers();
      stopHttpFallbackPoll();
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          socket.close();
        }
        socket = null;
      }
    };
  }

  async registerAgent(input: RegisterAgentInput): Promise<Agent> {
    return this.requestJson<Agent>('/agents', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateAgentStatus(
    agentId: string,
    status: AgentStatus,
    observableActivity?: string,
  ): Promise<Agent> {
    return this.requestJson<Agent>(`/agents/${encodeURIComponent(agentId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        ...(observableActivity !== undefined ? { observableActivity } : {}),
      }),
    });
  }

  async disconnectAgent(agentId: string, reason?: string): Promise<Agent> {
    return this.requestJson<Agent>(`/agents/${encodeURIComponent(agentId)}/disconnect`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    });
  }

  async unregisterAgent(agentId: string): Promise<Agent> {
    return this.requestJson<Agent>(`/agents/${encodeURIComponent(agentId)}`, {
      method: 'DELETE',
    });
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    return this.requestJson<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async assignTask(taskId: string, agentId: string | null): Promise<Task> {
    return this.requestJson<Task>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        assignedAgentId: agentId,
        updateAssignedAgent: true,
      }),
    });
  }

  async getHealth(): Promise<BackendHealthInfo> {
    return this.requestJson<BackendHealthInfo>('/health');
  }

  async reviewTaskApproval(
    taskId: string,
    decision: 'approve' | 'reject',
    note?: string,
  ): Promise<Task> {
    return this.requestJson<Task>(`/tasks/${encodeURIComponent(taskId)}/approval`, {
      method: 'POST',
      body: JSON.stringify({
        decision,
        approvedBy: 'CEO',
        ...(note ? { note } : {}),
      }),
    });
  }

  async retryTask(taskId: string): Promise<Task> {
    return this.requestJson<Task>(`/tasks/${encodeURIComponent(taskId)}/retry`, {
      method: 'POST',
    });
  }

  async cancelTask(taskId: string): Promise<Task> {
    return this.requestJson<Task>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled' }),
    });
  }
}
