import { create } from 'zustand';
import type {
  Agent,
  AgentStatus,
  BackendConnectionStatus,
  BackendHealthInfo,
  CreateTaskInput,
  Department,
  DepartmentId,
  FloorNumber,
  FloorViewMode,
  InteractionMode,
  OfficeEvent,
  OfficeSnapshot,
  OfficeToast,
  OfficeToastTone,
  RegisterAgentInput,
  RoomDefinition,
  Task,
  TaskPriority,
  TaskStatus,
  Workstation,
} from '../agents/types';
import {
  NAVIGATION_WAYPOINTS,
  type InteractiveSeat,
  getFloorY,
  getRectDimensions,
} from '../office/blueprint';
import type { LightingMood } from '../office/atmosphere/GoldenSunsetAtmosphere';
import {
  type CharacterAnimation,
  getAppearanceForAgent,
} from '../office/characters/characterTypes';
import { ambientAudioEngine } from '../office/simulation/ambientAudio';
import {
  clearAgentCelebration,
  triggerAgentCelebration,
} from '../office/simulation/officeSimulation';
import { sfxEngine } from '../office/simulation/sfxEngine';
import { ApiOfficeDataSource } from '../services/apiDataSource';
import type { OfficeDataSource } from '../services/dataSource';
import { SimulatedOfficeDataSource } from '../services/simulatedDataSource';

export type SelectedTarget =
  | { type: 'agent'; id: string }
  | { type: 'workstation'; id: string }
  | { type: 'room'; id: string }
  | null;

export type ActiveHudDrawer = 'none' | 'places' | 'staff' | 'tasks' | 'health';

export interface NearbyInteractable {
  type: 'agent' | 'workstation' | 'room';
  id: string;
  label: string;
}

export interface PlayerTeleportTarget {
  floor: FloorNumber;
  position: [number, number, number];
  yaw?: number;
  nonce: number;
}

interface OfficeState {
  departments: Department[];
  rooms: RoomDefinition[];
  workstations: Workstation[];
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
  isLoading: boolean;
  backendStatus: BackendConnectionStatus;
  backendError: string | null;
  backendHealth: BackendHealthInfo | null;
  toasts: OfficeToast[];

  interactionMode: InteractionMode;
  activeFloorView: FloorViewMode;
  playerFloor: FloorNumber;
  showRoomLabels: boolean;
  lightingMood: LightingMood;
  ambientAudioEnabled: boolean;
  sfxEnabled: boolean;
  sfxVolume: number;
  ambientVolume: number;
  animationOverrides: Record<string, CharacterAnimation | null>;

  // Interactive 3-storey glass elevator state
  elevatorFloor: FloorNumber;
  elevatorTargetFloor: FloorNumber;
  elevatorCurrentY: number;
  isPlayerNearElevator: boolean;

  // Cozy game UI, collapsible side menu, inspector & Phase 2 modal drafts
  sideMenuOpen: boolean;
  activeDrawer: ActiveHudDrawer;
  tasksModalTab: 'queue' | 'new';
  taskDraftTargetAgentId: string | null;
  taskDraftDepartmentId: DepartmentId | null;
  staffRegisterOpen: boolean;
  registerDraftDepartmentId: DepartmentId | null;
  registerDraftWorkstationId: string | null;
  selectedTarget: SelectedTarget;
  inspectorExpanded: boolean;
  nearbyInteractable: NearbyInteractable | null;
  nearbySeat: InteractiveSeat | null;
  activeSeat: InteractiveSeat | null;
  showActivityPanel: boolean;
  cameraFocusTarget: {
    position: [number, number, number];
    lookAt: [number, number, number];
    nonce: number;
  } | null;
  playerTeleportTarget: PlayerTeleportTarget | null;

  initialize: (dataSource?: OfficeDataSource) => Promise<() => void>;
  reconnectBackend: () => Promise<boolean>;
  refreshHealth: () => Promise<BackendHealthInfo | null>;
  pushToast: (toast: {
    tone: OfficeToastTone;
    title: string;
    message: string;
    taskId?: string | null;
    agentId?: string | null;
  }) => void;
  dismissToast: (id: string) => void;
  setInteractionMode: (mode: InteractionMode) => void;
  setActiveFloorView: (floor: FloorViewMode) => void;
  setPlayerFloor: (floor: FloorNumber) => void;
  toggleSideMenu: () => void;
  toggleRoomLabels: () => void;
  toggleLightingMood: () => void;
  toggleAmbientAudio: () => void;
  toggleSfx: () => void;
  setSfxVolume: (volume: number) => void;
  setAmbientVolume: (volume: number) => void;
  setActiveDrawer: (drawer: ActiveHudDrawer, silent?: boolean) => void;
  toggleDrawer: (drawer: Exclude<ActiveHudDrawer, 'none'>) => void;
  setTasksModalTab: (tab: 'queue' | 'new') => void;
  setStaffRegisterOpen: (open: boolean) => void;
  openTaskComposerForAgent: (agentId: string) => void;
  openRegisterAgentForDesk: (
    departmentId: DepartmentId,
    workstationId?: string | null,
  ) => void;
  setInspectorExpanded: (expanded: boolean) => void;
  setAgentPreviewAnimation: (agentId: string, animation: CharacterAnimation | null) => void;
  focusCameraOn: (position: [number, number, number], lookAt: [number, number, number]) => void;
  jumpToRoom: (roomId: string) => void;
  callElevator: (floor: FloorNumber) => void;
  setElevatorCurrentY: (y: number) => void;
  setElevatorArrived: (floor: FloorNumber) => void;
  setPlayerNearElevator: (near: boolean) => void;
  selectAgent: (agentId: string, expanded?: boolean) => void;
  selectWorkstation: (workstationId: string, expanded?: boolean) => void;
  selectRoom: (roomId: string, expanded?: boolean) => void;
  clearSelection: () => void;
  setNearbyInteractable: (target: NearbyInteractable | null) => void;
  setNearbySeat: (seat: InteractiveSeat | null) => void;
  sitInSeat: (seat: InteractiveSeat) => void;
  standUp: () => void;
  toggleActivityPanel: () => void;
  applyEvent: (event: OfficeEvent) => void;

  // Live backend mutations (Phase 2 & Phase 5)
  registerAgent: (input: RegisterAgentInput) => Promise<Agent>;
  updateAgentStatus: (
    agentId: string,
    status: AgentStatus,
    observableActivity?: string,
  ) => Promise<Agent>;
  disconnectAgent: (agentId: string, reason?: string) => Promise<Agent>;
  unregisterAgent: (agentId: string) => Promise<Agent>;
  createTask: (input: CreateTaskInput) => Promise<Task>;
  assignTask: (taskId: string, agentId: string | null) => Promise<Task>;
  reviewTaskApproval: (
    taskId: string,
    decision: 'approve' | 'reject',
    note?: string,
  ) => Promise<Task>;
  retryTask: (taskId: string) => Promise<Task>;
  cancelTask: (taskId: string) => Promise<Task>;
}

const TASK_STATUS_RANK: Record<TaskStatus, number> = {
  in_progress: 0,
  queued: 1,
  completed: 2,
  failed: 3,
  cancelled: 4,
};

const TASK_PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const statusDiff = TASK_STATUS_RANK[a.status] - TASK_STATUS_RANK[b.status];
    if (statusDiff !== 0) return statusDiff;
    const prioDiff = TASK_PRIORITY_RANK[a.priority] - TASK_PRIORITY_RANK[b.priority];
    if (prioDiff !== 0) return prioDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function upsertAgent(agents: Agent[], incoming: Agent): Agent[] {
  // If a real backend agent (e.g. Daily Buddy on ws-ceo-pa-01) claims a desk held by a
  // simulated ambient placeholder, retire that simulated placeholder cleanly so avatars never overlap.
  const cleaned =
    !incoming.isSimulated && incoming.workstationId
      ? agents.filter(
          (a) => !(a.isSimulated && a.workstationId === incoming.workstationId),
        )
      : agents;

  const exists = cleaned.some((a) => a.id === incoming.id);
  if (exists) {
    return cleaned.map((a) => (a.id === incoming.id ? { ...a, ...incoming } : a));
  }
  // Keep real backend agents grouped neatly ahead of ambient simulated staff
  if (!incoming.isSimulated) {
    const firstSimIndex = cleaned.findIndex((a) => a.isSimulated);
    if (firstSimIndex === -1) return [...cleaned, incoming];
    return [
      ...cleaned.slice(0, firstSimIndex),
      incoming,
      ...cleaned.slice(firstSimIndex),
    ];
  }
  return [...cleaned, incoming];
}

function syncWorkstationsForAgent(
  workstations: Workstation[],
  agent: Agent,
  removed = false,
): Workstation[] {
  return workstations.map((ws) => {
    if (removed) {
      return ws.assignedAgentId === agent.id ? { ...ws, assignedAgentId: null } : ws;
    }
    if (agent.workstationId && ws.id === agent.workstationId) {
      return { ...ws, assignedAgentId: agent.id };
    }
    if (ws.assignedAgentId === agent.id && ws.id !== agent.workstationId) {
      return { ...ws, assignedAgentId: null };
    }
    return ws;
  });
}

function upsertTask(tasks: Task[], incoming: Task): Task[] {
  const exists = tasks.some((t) => t.id === incoming.id);
  const next = exists
    ? tasks.map((t) => (t.id === incoming.id ? { ...t, ...incoming } : t))
    : [incoming, ...tasks];
  return sortTasks(next);
}

function prependUniqueEvent(events: OfficeEvent[], incoming: OfficeEvent): OfficeEvent[] {
  const filtered = events.filter((e) => e.id !== incoming.id);
  return [incoming, ...filtered].slice(0, 50);
}

let activeDataSource: OfficeDataSource = new SimulatedOfficeDataSource();
let activeUnsubscribe: (() => void) | null = null;
let focusNonce = 0;
let toastNonce = 0;
const toastTimers = new Map<string, number>();

function applySnapshotState(
  set: (partial: Partial<OfficeState>) => void,
  snapshot: OfficeSnapshot,
  backendStatus: BackendConnectionStatus,
  backendError: string | null = null,
) {
  set({
    departments: snapshot.departments,
    rooms: snapshot.rooms,
    workstations: snapshot.workstations,
    agents: snapshot.agents,
    tasks: sortTasks(snapshot.tasks),
    recentEvents: snapshot.recentEvents,
    isSimulated: snapshot.isSimulated,
    isLoading: false,
    backendStatus,
    backendError,
  });
}

export const useOfficeStore = create<OfficeState>((set, get) => ({
  departments: [],
  rooms: [],
  workstations: [],
  agents: [],
  tasks: [],
  recentEvents: [],
  isSimulated: true,
  isLoading: true,
  backendStatus: 'connecting',
  backendError: null,
  backendHealth: null,
  toasts: [],

  interactionMode: 'management',
  activeFloorView: 'all',
  playerFloor: 0,
  showRoomLabels: true,
  lightingMood: 'sunset',
  ambientAudioEnabled: false,
  sfxEnabled: true,
  sfxVolume: 0.85,
  ambientVolume: 0.65,
  animationOverrides: {},

  elevatorFloor: 0,
  elevatorTargetFloor: 0,
  elevatorCurrentY: getFloorY(0),
  isPlayerNearElevator: false,

  sideMenuOpen: true,
  activeDrawer: 'none',
  tasksModalTab: 'queue',
  taskDraftTargetAgentId: null,
  taskDraftDepartmentId: null,
  staffRegisterOpen: false,
  registerDraftDepartmentId: null,
  registerDraftWorkstationId: null,
  selectedTarget: null,
  inspectorExpanded: false,
  nearbyInteractable: null,
  nearbySeat: null,
  activeSeat: null,
  showActivityPanel: false,
  cameraFocusTarget: null,
  playerTeleportTarget: null,

  initialize: async (explicitSource) => {
    if (activeUnsubscribe) {
      activeUnsubscribe();
      activeUnsubscribe = null;
    }

    set({ isLoading: true, backendStatus: 'connecting', backendError: null });

    let chosenSource: OfficeDataSource;
    let snapshot: OfficeSnapshot;
    let status: BackendConnectionStatus;
    let errorMsg: string | null = null;

    if (explicitSource) {
      chosenSource = explicitSource;
      snapshot = await explicitSource.getSnapshot();
      status = explicitSource.mode === 'backend' ? 'live' : 'offline_simulated';
    } else {
      const apiSource = new ApiOfficeDataSource();
      try {
        snapshot = await apiSource.getSnapshot();
        chosenSource = apiSource;
        status = 'live';
      } catch (err) {
        const simSource = new SimulatedOfficeDataSource();
        snapshot = await simSource.getSnapshot();
        chosenSource = simSource;
        status = 'offline_simulated';
        errorMsg =
          err instanceof Error ? err.message : 'Backend unavailable — running in simulated mode';
      }
    }

    activeDataSource = chosenSource;
    applySnapshotState(set, snapshot, status, errorMsg);
    if (status === 'live') {
      void get().refreshHealth();
    } else {
      set({ backendHealth: null });
    }

    const unsubscribe = chosenSource.subscribe(
      (event) => {
        get().applyEvent(event);
      },
      {
        onConnectionChange: (nextStatus) => {
          set({
            backendStatus: nextStatus,
            isSimulated: nextStatus === 'offline_simulated',
          });
        },
        onResyncSnapshot: (freshSnapshot) => {
          applySnapshotState(set, freshSnapshot, 'live', null);
          void get().refreshHealth();
        },
      },
    );

    activeUnsubscribe = unsubscribe;
    return () => {
      if (activeUnsubscribe === unsubscribe) {
        activeUnsubscribe = null;
      }
      unsubscribe();
    };
  },

  reconnectBackend: async () => {
    set({ backendStatus: 'connecting', backendError: null });
    const apiSource = new ApiOfficeDataSource();
    try {
      const snapshot = await apiSource.getSnapshot();
      if (activeUnsubscribe) {
        activeUnsubscribe();
        activeUnsubscribe = null;
      }
      activeDataSource = apiSource;
      applySnapshotState(set, snapshot, 'live', null);
      void get().refreshHealth();
      activeUnsubscribe = apiSource.subscribe(
        (event) => {
          get().applyEvent(event);
        },
        {
          onConnectionChange: (nextStatus) => {
            set({
              backendStatus: nextStatus,
              isSimulated: nextStatus === 'offline_simulated',
            });
          },
          onResyncSnapshot: (freshSnapshot) => {
            applySnapshotState(set, freshSnapshot, 'live', null);
            void get().refreshHealth();
          },
        },
      );
      sfxEngine.playUiPopOpen();
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Backend still unreachable';
      set({ backendStatus: 'offline_simulated', backendError: msg, backendHealth: null });
      return false;
    }
  },

  refreshHealth: async () => {
    if (!activeDataSource.getHealth) {
      set({ backendHealth: null });
      return null;
    }
    try {
      const health = await activeDataSource.getHealth();
      set({ backendHealth: health });
      return health;
    } catch {
      return null;
    }
  },

  pushToast: (toast) => {
    const id = `toast-${++toastNonce}`;
    const nextToast: OfficeToast = {
      id,
      tone: toast.tone,
      title: toast.title,
      message: toast.message,
      taskId: toast.taskId ?? null,
      agentId: toast.agentId ?? null,
    };
    set((state) => {
      const deduped = state.toasts.filter(
        (t) => !(t.tone === nextToast.tone && t.title === nextToast.title && t.message === nextToast.message),
      );
      const nextList = [nextToast, ...deduped];
      const kept = nextList.slice(0, 3);
      for (const dropped of nextList.slice(3)) {
        const timer = toastTimers.get(dropped.id);
        if (timer !== undefined) {
          window.clearTimeout(timer);
          toastTimers.delete(dropped.id);
        }
      }
      return { toasts: kept };
    });
    const timer = window.setTimeout(() => {
      toastTimers.delete(id);
      get().dismissToast(id);
    }, 5500);
    toastTimers.set(id, timer);
  },

  dismissToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  setInteractionMode: (mode) =>
    set((state) => {
      if (state.interactionMode !== mode) {
        sfxEngine.playModeSwitch(mode);
      }
      return {
        interactionMode: mode,
        nearbyInteractable: null,
        nearbySeat: null,
        activeSeat: mode === 'management' ? null : state.activeSeat,
        isPlayerNearElevator: false,
        cameraFocusTarget: null,
        activeDrawer: 'none',
        activeFloorView: mode === 'exploration' ? state.playerFloor : state.activeFloorView,
      };
    }),

  setActiveFloorView: (floor) => {
    if (get().activeFloorView !== floor) {
      sfxEngine.playUiClick();
    }
    set({ activeFloorView: floor, cameraFocusTarget: null });
  },

  setPlayerFloor: (floor) =>
    set((state) => ({
      playerFloor: floor,
      activeFloorView: state.interactionMode === 'exploration' ? floor : state.activeFloorView,
    })),

  toggleSideMenu: () =>
    set((state) => {
      const next = !state.sideMenuOpen;
      sfxEngine.playUiWhoosh(next);
      return { sideMenuOpen: next };
    }),

  toggleRoomLabels: () => {
    sfxEngine.playUiClick();
    set((state) => ({ showRoomLabels: !state.showRoomLabels }));
  },

  toggleLightingMood: () =>
    set((state) => {
      const next: LightingMood = state.lightingMood === 'sunset' ? 'daylight' : 'sunset';
      ambientAudioEngine.setMood(next);
      sfxEngine.playLightingToggle(next);
      return { lightingMood: next };
    }),

  toggleAmbientAudio: () =>
    set((state) => {
      const next = !state.ambientAudioEnabled;
      ambientAudioEngine.setEnabled(next, state.lightingMood);
      sfxEngine.playUiClick();
      return { ambientAudioEnabled: next };
    }),

  toggleSfx: () =>
    set((state) => {
      const next = !state.sfxEnabled;
      const nextVol = next && state.sfxVolume <= 0.01 ? 0.85 : state.sfxVolume;
      sfxEngine.setVolume(nextVol);
      sfxEngine.setEnabled(next);
      if (next) {
        sfxEngine.playUiPopOpen();
      }
      return { sfxEnabled: next, sfxVolume: nextVol };
    }),

  setSfxVolume: (volume) =>
    set(() => {
      const clamped = Math.max(0, Math.min(1, volume));
      const enabled = clamped > 0.005;
      sfxEngine.setVolume(clamped);
      sfxEngine.setEnabled(enabled);
      return { sfxVolume: clamped, sfxEnabled: enabled };
    }),

  setAmbientVolume: (volume) =>
    set((state) => {
      const clamped = Math.max(0, Math.min(1, volume));
      ambientAudioEngine.setVolume(clamped);
      if (clamped > 0.005 && !state.ambientAudioEnabled) {
        ambientAudioEngine.setEnabled(true, state.lightingMood);
        return { ambientVolume: clamped, ambientAudioEnabled: true };
      }
      if (clamped <= 0.005 && state.ambientAudioEnabled) {
        ambientAudioEngine.setEnabled(false, state.lightingMood);
        return { ambientVolume: 0, ambientAudioEnabled: false };
      }
      return { ambientVolume: clamped };
    }),

  setActiveDrawer: (drawer, silent = false) => {
    const prev = get().activeDrawer;
    if (prev !== drawer && !silent) {
      if (drawer === 'none') {
        sfxEngine.playUiPopClose();
      } else {
        sfxEngine.playUiWhoosh(true);
      }
    }
    set({
      activeDrawer: drawer,
      showActivityPanel: drawer === 'staff',
      ...(drawer !== 'none' ? { inspectorExpanded: false } : {}),
      ...(drawer === 'none'
        ? {
            staffRegisterOpen: false,
            registerDraftWorkstationId: null,
            registerDraftDepartmentId: null,
          }
        : {}),
    });
  },

  toggleDrawer: (drawer) =>
    set((state) => {
      const next: ActiveHudDrawer = state.activeDrawer === drawer ? 'none' : drawer;
      if (next === 'none') {
        sfxEngine.playUiPopClose();
      } else {
        sfxEngine.playUiWhoosh(true);
      }
      return {
        activeDrawer: next,
        showActivityPanel: next === 'staff',
        ...(next !== 'none' ? { inspectorExpanded: false } : {}),
        ...(next === 'tasks' ? { tasksModalTab: 'queue' } : {}),
      };
    }),

  setTasksModalTab: (tab) => set({ tasksModalTab: tab }),

  setStaffRegisterOpen: (open) => set({ staffRegisterOpen: open }),

  openTaskComposerForAgent: (agentId) => {
    const agent = get().agents.find((a) => a.id === agentId);
    sfxEngine.playUiWhoosh(true);
    set({
      activeDrawer: 'tasks',
      showActivityPanel: false,
      tasksModalTab: 'new',
      taskDraftTargetAgentId: agentId,
      taskDraftDepartmentId: agent?.departmentId ?? null,
      inspectorExpanded: false,
    });
  },

  openRegisterAgentForDesk: (departmentId, workstationId = null) => {
    sfxEngine.playUiWhoosh(true);
    set({
      activeDrawer: 'staff',
      showActivityPanel: true,
      staffRegisterOpen: true,
      registerDraftDepartmentId: departmentId,
      registerDraftWorkstationId: workstationId,
      inspectorExpanded: false,
    });
  },

  setInspectorExpanded: (expanded) => {
    if (get().inspectorExpanded !== expanded) {
      if (expanded) sfxEngine.playUiPopOpen();
      else sfxEngine.playUiPopClose();
    }
    set({ inspectorExpanded: expanded });
  },

  setAgentPreviewAnimation: (agentId, animation) =>
    set((state) => {
      const agent = state.agents.find((a) => a.id === agentId);
      const voice = agent ? getAppearanceForAgent(agent).silhouette : 'feminine';
      sfxEngine.playCharacterAnimationSfx(animation, voice);
      return {
        animationOverrides: {
          ...state.animationOverrides,
          [agentId]: animation,
        },
      };
    }),

  focusCameraOn: (position, lookAt) => {
    focusNonce += 1;
    set({ cameraFocusTarget: { position, lookAt, nonce: focusNonce } });
  },

  jumpToRoom: (roomId) => {
    const state = get();
    const room = state.rooms.find((r) => r.id === roomId);
    if (!room) return;

    sfxEngine.playTeleport();
    const dims = getRectDimensions(room.bounds);
    const floorY = getFloorY(room.floor);

    if (state.interactionMode === 'exploration') {
      const wp = NAVIGATION_WAYPOINTS.find((w) => w.roomId === room.id);
      const safePos: [number, number, number] = wp
        ? [...wp.position]
        : [dims.centerX, floorY, dims.centerZ];
      focusNonce += 1;
      set({
        playerFloor: room.floor,
        activeFloorView: room.floor,
        activeDrawer: 'none',
        showActivityPanel: false,
        activeSeat: null,
        playerTeleportTarget: {
          floor: room.floor,
          position: safePos,
          nonce: focusNonce,
        },
      });
      return;
    }

    const dist = Math.max(12, Math.min(20, Math.max(dims.width, dims.depth) * 1.12));
    focusNonce += 1;
    set({
      activeFloorView: room.floor,
      activeDrawer: 'none',
      showActivityPanel: false,
      activeSeat: null,
      selectedTarget: { type: 'room', id: room.id },
      inspectorExpanded: false,
      cameraFocusTarget: {
        position: [dims.centerX + dist * 0.62, floorY + dist * 0.88, dims.centerZ + dist * 0.72],
        lookAt: [dims.centerX, floorY + 0.6, dims.centerZ],
        nonce: focusNonce,
      },
    });
  },

  callElevator: (floor) => {
    sfxEngine.playElevatorCall();
    set({ elevatorTargetFloor: floor });
  },

  setElevatorCurrentY: (y) => {
    if (Math.abs(get().elevatorCurrentY - y) > 0.005) {
      set({ elevatorCurrentY: y });
    }
  },

  setElevatorArrived: (floor) => {
    if (get().elevatorFloor !== floor) {
      sfxEngine.playElevatorArrive();
      set({ elevatorFloor: floor });
    }
  },

  setPlayerNearElevator: (near) => {
    if (get().isPlayerNearElevator !== near) {
      set({ isPlayerNearElevator: near });
    }
  },

  selectAgent: (agentId, expanded = false) => {
    sfxEngine.playUiPopOpen();
    set({
      selectedTarget: { type: 'agent', id: agentId },
      inspectorExpanded: expanded,
    });
  },

  selectWorkstation: (workstationId, expanded = false) => {
    sfxEngine.playUiPopOpen();
    set({
      selectedTarget: { type: 'workstation', id: workstationId },
      inspectorExpanded: expanded,
    });
  },

  selectRoom: (roomId, expanded = false) => {
    sfxEngine.playUiPopOpen();
    set({
      selectedTarget: { type: 'room', id: roomId },
      inspectorExpanded: expanded,
    });
  },

  clearSelection: () => {
    if (get().selectedTarget !== null) {
      sfxEngine.playUiPopClose();
    }
    set({ selectedTarget: null, inspectorExpanded: false });
  },

  setNearbyInteractable: (target) => {
    const current = get().nearbyInteractable;
    if (
      current?.id === target?.id &&
      current?.type === target?.type &&
      current?.label === target?.label
    ) {
      return;
    }
    set({ nearbyInteractable: target });
  },

  setNearbySeat: (seat) => {
    if (get().nearbySeat?.id === seat?.id) return;
    set({ nearbySeat: seat });
  },

  sitInSeat: (seat) => {
    sfxEngine.playSitDown();
    set({
      interactionMode: 'exploration',
      playerFloor: seat.floor,
      activeFloorView: seat.floor,
      activeSeat: seat,
      nearbySeat: null,
      activeDrawer: 'none',
      showActivityPanel: false,
      selectedTarget: null,
      inspectorExpanded: false,
      cameraFocusTarget: null,
    });
  },

  standUp: () => {
    if (get().activeSeat !== null) {
      sfxEngine.playStandUp();
    }
    set({ activeSeat: null });
  },

  toggleActivityPanel: () => get().toggleDrawer('staff'),

  applyEvent: (event) => {
    const payload = event.payload ?? null;
    const payloadAgent = payload?.agent ?? null;
    const payloadTask = payload?.task ?? null;

    set((state) => {
      let agents = state.agents;
      let workstations = state.workstations;
      let tasks = state.tasks;
      let selectedTarget = state.selectedTarget;

      switch (event.type) {
        case 'agent.registered':
        case 'agent.reconnected': {
          if (payloadAgent) {
            agents = upsertAgent(agents, payloadAgent);
            workstations = syncWorkstationsForAgent(workstations, payloadAgent);
          } else if (event.agentId) {
            agents = agents.map((a) =>
              a.id === event.agentId
                ? {
                    ...a,
                    connectionState: a.isSimulated ? 'simulated' : 'connected',
                    lastHeartbeatAt: event.timestamp,
                  }
                : a,
            );
          }
          break;
        }

        case 'agent.status_changed': {
          if (payloadAgent) {
            if (payloadAgent.status !== 'idle') {
              clearAgentCelebration(payloadAgent.id);
            }
            agents = upsertAgent(agents, payloadAgent);
            workstations = syncWorkstationsForAgent(workstations, payloadAgent);
          } else if (event.agentId && payload?.status) {
            agents = agents.map((a) =>
              a.id === event.agentId ? { ...a, status: payload.status! } : a,
            );
          }
          break;
        }

        case 'agent.heartbeat': {
          if (payloadAgent) {
            agents = upsertAgent(agents, {
              ...payloadAgent,
              lastHeartbeatAt: event.timestamp,
            });
          } else if (event.agentId) {
            agents = agents.map((a) =>
              a.id === event.agentId ? { ...a, lastHeartbeatAt: event.timestamp } : a,
            );
          }
          break;
        }

        case 'agent.disconnected': {
          if (payload?.unregistered && event.agentId) {
            const existing = agents.find((a) => a.id === event.agentId);
            agents = agents.filter((a) => a.id !== event.agentId);
            if (existing) {
              workstations = syncWorkstationsForAgent(workstations, existing, true);
            }
            if (selectedTarget?.type === 'agent' && selectedTarget.id === event.agentId) {
              selectedTarget = null;
            }
          } else if (payloadAgent) {
            clearAgentCelebration(payloadAgent.id);
            agents = upsertAgent(agents, payloadAgent);
            workstations = syncWorkstationsForAgent(workstations, payloadAgent);
          } else if (event.agentId) {
            clearAgentCelebration(event.agentId);
            agents = agents.map((a) =>
              a.id === event.agentId
                ? {
                    ...a,
                    status: 'offline',
                    connectionState: a.isSimulated ? 'simulated' : 'disconnected',
                    observableActivity: payload?.reason ?? 'Offline',
                  }
                : a,
            );
          }
          break;
        }

        case 'task.created':
        case 'task.assigned':
        case 'task.approval_updated':
        case 'task.started':
        case 'task.progress':
        case 'task.completed':
        case 'task.failed':
        case 'task.cancelled': {
          if (payloadTask) {
            tasks = upsertTask(tasks, payloadTask);
          }
          if (payloadAgent) {
            agents = upsertAgent(agents, payloadAgent);
            workstations = syncWorkstationsForAgent(workstations, payloadAgent);
          }
          if (event.type === 'task.completed' && event.agentId && !event.isSimulated) {
            triggerAgentCelebration(event.agentId, 4500);
          } else if (
            (event.type === 'task.started' || event.type === 'task.failed') &&
            event.agentId
          ) {
            clearAgentCelebration(event.agentId);
          }
          break;
        }
      }

      return {
        agents,
        workstations,
        tasks,
        selectedTarget,
        recentEvents: prependUniqueEvent(state.recentEvents, event),
      };
    });

    // Emit crisp Adopt-Me live toasts for real (non-simulated) milestones
    if (!event.isSimulated) {
      if (event.type === 'task.completed') {
        get().pushToast({
          tone: 'mint',
          title: 'Task Completed!',
          message: payloadTask?.title
            ? `"${payloadTask.title}" is ready to view!`
            : event.summary,
          taskId: payloadTask?.id ?? event.taskId ?? null,
          agentId: event.agentId ?? null,
        });
      } else if (event.type === 'task.failed') {
        get().pushToast({
          tone: 'rose',
          title: 'Task Failed',
          message: payloadTask?.title
            ? `"${payloadTask.title}" hit an error — open Tasks to inspect or Retry.`
            : event.summary,
          taskId: payloadTask?.id ?? event.taskId ?? null,
          agentId: event.agentId ?? null,
        });
      } else if (
        event.type === 'task.created' &&
        payloadTask?.requiresApproval &&
        payloadTask.approvalState === 'pending'
      ) {
        get().pushToast({
          tone: 'amber',
          title: 'Needs CEO Approval',
          message: `"${payloadTask.title}" is waiting for your Approve click in Tasks.`,
          taskId: payloadTask.id,
          agentId: payloadTask.assignedAgentId ?? null,
        });
      } else if (event.type === 'agent.reconnected') {
        get().pushToast({
          tone: 'mint',
          title: 'Employee Online',
          message: payloadAgent?.displayName
            ? `${payloadAgent.displayName} is back online at HQ.`
            : event.summary,
          agentId: payloadAgent?.id ?? event.agentId ?? null,
        });
      } else if (event.type === 'agent.disconnected' && !payload?.unregistered) {
        get().pushToast({
          tone: 'sky',
          title: 'Employee Offline',
          message: payloadAgent?.displayName
            ? `${payloadAgent.displayName} went offline.`
            : event.summary,
          agentId: payloadAgent?.id ?? event.agentId ?? null,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // Phase 2 & Phase 5 Live Backend Mutations
  // -------------------------------------------------------------------------

  registerAgent: async (input) => {
    if (!activeDataSource.registerAgent) {
      throw new Error('Connect to the Willow HQ backend to register live AI agents.');
    }
    const agent = await activeDataSource.registerAgent(input);
    set((state) => ({
      agents: upsertAgent(state.agents, agent),
      workstations: syncWorkstationsForAgent(state.workstations, agent),
    }));
    void get().refreshHealth();
    sfxEngine.playUiPopOpen();
    return agent;
  },

  updateAgentStatus: async (agentId, status, observableActivity) => {
    if (!activeDataSource.updateAgentStatus) {
      throw new Error('Backend not connected.');
    }
    const agent = await activeDataSource.updateAgentStatus(agentId, status, observableActivity);
    set((state) => ({
      agents: upsertAgent(state.agents, agent),
      workstations: syncWorkstationsForAgent(state.workstations, agent),
    }));
    return agent;
  },

  disconnectAgent: async (agentId, reason) => {
    if (!activeDataSource.disconnectAgent) {
      throw new Error('Backend not connected.');
    }
    const agent = await activeDataSource.disconnectAgent(agentId, reason);
    set((state) => ({
      agents: upsertAgent(state.agents, agent),
      workstations: syncWorkstationsForAgent(state.workstations, agent),
    }));
    return agent;
  },

  unregisterAgent: async (agentId) => {
    if (!activeDataSource.unregisterAgent) {
      throw new Error('Backend not connected.');
    }
    const removed = await activeDataSource.unregisterAgent(agentId);
    set((state) => ({
      agents: state.agents.filter((a) => a.id !== agentId),
      workstations: syncWorkstationsForAgent(state.workstations, removed, true),
      selectedTarget:
        state.selectedTarget?.type === 'agent' && state.selectedTarget.id === agentId
          ? null
          : state.selectedTarget,
    }));
    void get().refreshHealth();
    sfxEngine.playUiPopClose();
    return removed;
  },

  createTask: async (input) => {
    if (!activeDataSource.createTask) {
      throw new Error('Connect to the Willow HQ backend to dispatch live tasks.');
    }
    const task = await activeDataSource.createTask(input);
    set((state) => ({
      tasks: upsertTask(state.tasks, task),
    }));
    sfxEngine.playUiPopOpen();
    return task;
  },

  assignTask: async (taskId, agentId) => {
    if (!activeDataSource.assignTask) {
      throw new Error('Backend not connected.');
    }
    const task = await activeDataSource.assignTask(taskId, agentId);
    set((state) => ({
      tasks: upsertTask(state.tasks, task),
    }));
    sfxEngine.playUiClick();
    return task;
  },

  reviewTaskApproval: async (taskId, decision, note) => {
    if (!activeDataSource.reviewTaskApproval) {
      throw new Error('Backend not connected.');
    }
    const task = await activeDataSource.reviewTaskApproval(taskId, decision, note);
    set((state) => ({
      tasks: upsertTask(state.tasks, task),
    }));
    if (decision === 'approve') {
      sfxEngine.playUiPopOpen();
    } else {
      sfxEngine.playUiPopClose();
    }
    return task;
  },

  retryTask: async (taskId) => {
    if (!activeDataSource.retryTask) {
      throw new Error('Backend not connected.');
    }
    const task = await activeDataSource.retryTask(taskId);
    set((state) => ({
      tasks: upsertTask(state.tasks, task),
    }));
    sfxEngine.playUiPopOpen();
    return task;
  },

  cancelTask: async (taskId) => {
    if (!activeDataSource.cancelTask) {
      throw new Error('Backend not connected.');
    }
    const task = await activeDataSource.cancelTask(taskId);
    set((state) => ({
      tasks: upsertTask(state.tasks, task),
    }));
    sfxEngine.playUiPopClose();
    return task;
  },
}));
