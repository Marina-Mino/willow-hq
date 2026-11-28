import type {
  Agent,
  AgentStatus,
  BackendConnectionStatus,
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
  /** Base HTTP URL (empty string uses same-origin Vite / reverse proxy `/api` & `/ws`). */
  baseUrl?: string;
  /** Coexist the 5 Ground/Executive simulated HQ staff (`isSimulated: true`) alongside Floor 2 real AI agents. */
  includeSimulatedHqStaff?: boolean;
  /** Timeout for initial snapshot probe before falling back to simulated mode. */
  requestTimeoutMs?: number;
}

/**
 * Resolves the HTTP base URL:
 * - Uses `VITE_API_BASE_URL` if configured in frontend/.env
 * - Otherwise uses same-origin `''` so Vite's `/api` and `/ws` proxy works cleanly
 *   across localhost, LAN, and Tailscale without CORS headaches.
 */
function resolveDefaultBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  return configured ? configured.replace(/\/+$/, '') : '';
}

function buildHttpUrl(baseUrl: string, path: string): string {
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  if (baseUrl) {
    return `${baseUrl}/${normalizedPath}`;
  }
  const baseHref = window.location.href.endsWith('/')
    ? window.location.href
    : `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}`;
  return new URL(normalizedPath, baseHref).toString();
}

function buildWebSocketUrl(baseUrl: string): string {
  const httpTarget = buildHttpUrl(baseUrl, '/ws/office');
  const parsed = new URL(httpTarget, window.location.origin);
  parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  return parsed.toString();
}

/**
 * Merges live FastAPI backend state with the canonical 3D Willow HQ blueprint:
 * - Preserves full 3D room geometry, walls, doors, and starter workstation coordinates.
 * - Applies live backend workstation occupancy onto Floor 2 starter desks cleanly.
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
        // If a real backend agent claimed Reception or PA desk, don't duplicate the simulated seated occupant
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
 * Live FastAPI + WebSocket `/ws/office` data provider for Willow Headquarters.
 */
export class ApiOfficeDataSource implements OfficeDataSource {
  readonly mode = 'backend' as const;

  private readonly baseUrl: string;
  private readonly includeSimulatedHqStaff: boolean;
  private readonly requestTimeoutMs: number;

  constructor(options: ApiOfficeDataSourceOptions = {}) {
    this.baseUrl = (options.baseUrl ?? resolveDefaultBaseUrl()).replace(/\/+$/, '');
    this.includeSimulatedHqStaff = options.includeSimulatedHqStaff ?? true;
    this.requestTimeoutMs = options.requestTimeoutMs ?? 6500;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), this.requestTimeoutMs);
    try {
      const response = await fetch(buildHttpUrl(this.baseUrl, path), {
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
      return (await response.json()) as T;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async getSnapshot(): Promise<OfficeSnapshot> {
    const data = await this.requestJson<BackendSnapshotPayload>('/api/snapshot');
    return mergeBackendSnapshot(data, this.includeSimulatedHqStaff);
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
    let attempt = 0;
    let hasConnectedOnce = false;

    const clearTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    const scheduleReconnect = () => {
      if (closed) return;
      attempt += 1;
      const delayMs = Math.min(10_000, 1200 * Math.pow(1.6, Math.min(attempt - 1, 5)));
      options?.onConnectionChange?.('reconnecting');
      reconnectTimer = window.setTimeout(() => {
        connect();
      }, delayMs);
    };

    const connect = () => {
      if (closed) return;
      clearTimers();
      const wsUrl = buildWebSocketUrl(this.baseUrl);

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
        attempt = 0;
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
        clearTimers();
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
      clearTimers();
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
    return this.requestJson<Agent>('/api/agents', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateAgentStatus(
    agentId: string,
    status: AgentStatus,
    observableActivity?: string,
  ): Promise<Agent> {
    return this.requestJson<Agent>(`/api/agents/${encodeURIComponent(agentId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        ...(observableActivity !== undefined ? { observableActivity } : {}),
      }),
    });
  }

  async disconnectAgent(agentId: string, reason?: string): Promise<Agent> {
    return this.requestJson<Agent>(`/api/agents/${encodeURIComponent(agentId)}/disconnect`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    });
  }

  async unregisterAgent(agentId: string): Promise<Agent> {
    return this.requestJson<Agent>(`/api/agents/${encodeURIComponent(agentId)}`, {
      method: 'DELETE',
    });
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    return this.requestJson<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async assignTask(taskId: string, agentId: string | null): Promise<Task> {
    return this.requestJson<Task>(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        assignedAgentId: agentId,
        updateAssignedAgent: true,
      }),
    });
  }

  async cancelTask(taskId: string): Promise<Task> {
    return this.requestJson<Task>(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled' }),
    });
  }
}
