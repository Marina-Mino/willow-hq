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
import { sfxEngine } from '../office/simulation/sfxEngine';
import type { OfficeDataSource } from '../services/dataSource';
import { SimulatedOfficeDataSource } from '../services/simulatedDataSource';

export type SelectedTarget =
  | { type: 'agent'; id: string }
  | { type: 'workstation'; id: string }
  | { type: 'room'; id: string }
  | null;

export type ActiveHudDrawer = 'none' | 'places' | 'staff';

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

  // Stage 6 cute game UI, collapsible side menu & interactive chair seating
  sideMenuOpen: boolean;
  activeDrawer: ActiveHudDrawer;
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
}

const defaultDataSource = new SimulatedOfficeDataSource();
let focusNonce = 0;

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
  selectedTarget: null,
  inspectorExpanded: false,
  nearbyInteractable: null,
  nearbySeat: null,
  activeSeat: null,
  showActivityPanel: false,
  cameraFocusTarget: null,
  playerTeleportTarget: null,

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
      };
    }),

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
      // Find a furniture-safe waypoint inside this room (or cleanly near its door)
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

    // Smooth cinematic bird's-eye framing right onto the chosen room!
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

  // Always opens compact mini-popup by default so accidental clicks never cover the screen!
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
