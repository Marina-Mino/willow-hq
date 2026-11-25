import { create } from 'zustand';
import type {
  Agent,
  Department,
  InteractionMode,
  OfficeEvent,
  Task,
  Workstation,
} from '../agents/types';
import type { OfficeDataSource } from '../services/dataSource';
import { SimulatedOfficeDataSource } from '../services/simulatedDataSource';

export type SelectedTarget =
  | { type: 'agent'; id: string }
  | { type: 'workstation'; id: string }
  | null;

export interface NearbyInteractable {
  type: 'agent' | 'workstation';
  id: string;
  label: string;
}

interface OfficeState {
  departments: Department[];
  workstations: Workstation[];
  agents: Agent[];
  tasks: Task[];
  recentEvents: OfficeEvent[];
  isSimulated: boolean;
  isLoading: boolean;

  interactionMode: InteractionMode;
  selectedTarget: SelectedTarget;
  nearbyInteractable: NearbyInteractable | null;
  showActivityPanel: boolean;

  initialize: (dataSource?: OfficeDataSource) => Promise<() => void>;
  setInteractionMode: (mode: InteractionMode) => void;
  selectAgent: (agentId: string) => void;
  selectWorkstation: (workstationId: string) => void;
  clearSelection: () => void;
  setNearbyInteractable: (target: NearbyInteractable | null) => void;
  toggleActivityPanel: () => void;
  applyEvent: (event: OfficeEvent) => void;
}

const defaultDataSource = new SimulatedOfficeDataSource();

export const useOfficeStore = create<OfficeState>((set, get) => ({
  departments: [],
  workstations: [],
  agents: [],
  tasks: [],
  recentEvents: [],
  isSimulated: true,
  isLoading: true,

  interactionMode: 'management',
  selectedTarget: null,
  nearbyInteractable: null,
  showActivityPanel: true,

  initialize: async (dataSource = defaultDataSource) => {
    set({ isLoading: true });
    const snapshot = await dataSource.getSnapshot();
    set({
      departments: snapshot.departments,
      workstations: snapshot.workstations,
      agents: snapshot.agents,
      tasks: snapshot.tasks,
      recentEvents: snapshot.recentEvents,
      isSimulated: snapshot.isSimulated,
      isLoading: false,
    });

    const unsubscribe = dataSource.subscribe((event) => {
      get().applyEvent(event);
    });

    return unsubscribe;
  },

  setInteractionMode: (mode) =>
    set({
      interactionMode: mode,
      nearbyInteractable: null,
    }),

  selectAgent: (agentId) => set({ selectedTarget: { type: 'agent', id: agentId } }),

  selectWorkstation: (workstationId) =>
    set({ selectedTarget: { type: 'workstation', id: workstationId } }),

  clearSelection: () => set({ selectedTarget: null }),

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

  toggleActivityPanel: () =>
    set((state) => ({ showActivityPanel: !state.showActivityPanel })),

  applyEvent: (event) =>
    set((state) => {
      const agents =
        event.type === 'agent.heartbeat' && event.agentId
          ? state.agents.map((agent) =>
              agent.id === event.agentId
                ? { ...agent, lastHeartbeatAt: event.timestamp }
                : agent,
            )
          : state.agents;

      return {
        agents,
        recentEvents: [event, ...state.recentEvents].slice(0, 30),
      };
    }),
}));
