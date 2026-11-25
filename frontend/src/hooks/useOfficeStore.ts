import { create } from 'zustand';
import type {
  Agent,
  Department,
  FloorNumber,
  FloorViewMode,
  InteractionMode,
  OfficeEvent,
  RoomDefinition,
  Task,
  Workstation,
} from '../agents/types';
import { getFloorY } from '../office/blueprint';
import type { LightingMood } from '../office/atmosphere/GoldenSunsetAtmosphere';
import type { CharacterAnimation } from '../office/characters/characterTypes';
import { ambientAudioEngine } from '../office/simulation/ambientAudio';
import type { OfficeDataSource } from '../services/dataSource';
import { SimulatedOfficeDataSource } from '../services/simulatedDataSource';

export type SelectedTarget =
  | { type: 'agent'; id: string }
  | { type: 'workstation'; id: string }
  | { type: 'room'; id: string }
  | null;

export interface NearbyInteractable {
  type: 'agent' | 'workstation' | 'room';
  id: string;
  label: string;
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

  interactionMode: InteractionMode;
  activeFloorView: FloorViewMode;
  playerFloor: FloorNumber;
  showRoomLabels: boolean;
  lightingMood: LightingMood;
  ambientAudioEnabled: boolean;
  animationOverrides: Record<string, CharacterAnimation | null>;

  // Interactive 3-storey glass elevator state
  elevatorFloor: FloorNumber;
  elevatorTargetFloor: FloorNumber;
  elevatorCurrentY: number;
  isPlayerNearElevator: boolean;

  selectedTarget: SelectedTarget;
  nearbyInteractable: NearbyInteractable | null;
  showActivityPanel: boolean;
  cameraFocusTarget: {
    position: [number, number, number];
    lookAt: [number, number, number];
  } | null;

  initialize: (dataSource?: OfficeDataSource) => Promise<() => void>;
  setInteractionMode: (mode: InteractionMode) => void;
  setActiveFloorView: (floor: FloorViewMode) => void;
  setPlayerFloor: (floor: FloorNumber) => void;
  toggleRoomLabels: () => void;
  toggleLightingMood: () => void;
  toggleAmbientAudio: () => void;
  setAgentPreviewAnimation: (agentId: string, animation: CharacterAnimation | null) => void;
  focusCameraOn: (position: [number, number, number], lookAt: [number, number, number]) => void;
  callElevator: (floor: FloorNumber) => void;
  setElevatorCurrentY: (y: number) => void;
  setElevatorArrived: (floor: FloorNumber) => void;
  setPlayerNearElevator: (near: boolean) => void;
  selectAgent: (agentId: string) => void;
  selectWorkstation: (workstationId: string) => void;
  selectRoom: (roomId: string) => void;
  clearSelection: () => void;
  setNearbyInteractable: (target: NearbyInteractable | null) => void;
  toggleActivityPanel: () => void;
  applyEvent: (event: OfficeEvent) => void;
}

const defaultDataSource = new SimulatedOfficeDataSource();

export const useOfficeStore = create<OfficeState>((set, get) => ({
  departments: [],
  rooms: [],
  workstations: [],
  agents: [],
  tasks: [],
  recentEvents: [],
  isSimulated: true,
  isLoading: true,

  interactionMode: 'management',
  activeFloorView: 'all',
  playerFloor: 0,
  showRoomLabels: true,
  lightingMood: 'sunset',
  ambientAudioEnabled: false,
  animationOverrides: {},

  elevatorFloor: 0,
  elevatorTargetFloor: 0,
  elevatorCurrentY: getFloorY(0),
  isPlayerNearElevator: false,

  selectedTarget: null,
  nearbyInteractable: null,
  showActivityPanel: true,
  cameraFocusTarget: null,

  initialize: async (dataSource = defaultDataSource) => {
    set({ isLoading: true });
    const snapshot = await dataSource.getSnapshot();
    set({
      departments: snapshot.departments,
      rooms: snapshot.rooms,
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
    set((state) => ({
      interactionMode: mode,
      nearbyInteractable: null,
      isPlayerNearElevator: false,
      cameraFocusTarget: null,
      activeFloorView: mode === 'exploration' ? state.playerFloor : state.activeFloorView,
    })),

  setActiveFloorView: (floor) => set({ activeFloorView: floor, cameraFocusTarget: null }),

  setPlayerFloor: (floor) =>
    set((state) => ({
      playerFloor: floor,
      activeFloorView: state.interactionMode === 'exploration' ? floor : state.activeFloorView,
    })),

  toggleRoomLabels: () => set((state) => ({ showRoomLabels: !state.showRoomLabels })),

  toggleLightingMood: () =>
    set((state) => {
      const next: LightingMood = state.lightingMood === 'sunset' ? 'daylight' : 'sunset';
      ambientAudioEngine.setMood(next);
      return { lightingMood: next };
    }),

  toggleAmbientAudio: () =>
    set((state) => {
      const next = !state.ambientAudioEnabled;
      ambientAudioEngine.setEnabled(next, state.lightingMood);
      return { ambientAudioEnabled: next };
    }),

  setAgentPreviewAnimation: (agentId, animation) =>
    set((state) => ({
      animationOverrides: {
        ...state.animationOverrides,
        [agentId]: animation,
      },
    })),

  focusCameraOn: (position, lookAt) => set({ cameraFocusTarget: { position, lookAt } }),

  callElevator: (floor) => set({ elevatorTargetFloor: floor }),

  setElevatorCurrentY: (y) => {
    if (Math.abs(get().elevatorCurrentY - y) > 0.005) {
      set({ elevatorCurrentY: y });
    }
  },

  setElevatorArrived: (floor) => {
    if (get().elevatorFloor !== floor) {
      set({ elevatorFloor: floor });
    }
  },

  setPlayerNearElevator: (near) => {
    if (get().isPlayerNearElevator !== near) {
      set({ isPlayerNearElevator: near });
    }
  },

  selectAgent: (agentId) => set({ selectedTarget: { type: 'agent', id: agentId } }),

  selectWorkstation: (workstationId) =>
    set({ selectedTarget: { type: 'workstation', id: workstationId } }),

  selectRoom: (roomId) => set({ selectedTarget: { type: 'room', id: roomId } }),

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
