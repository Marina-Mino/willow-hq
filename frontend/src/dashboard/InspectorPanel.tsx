import { useEffect, useState } from 'react';
import {
  Armchair,
  Bot,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Cpu,
  DoorOpen,
  FlaskConical,
  Laptop,
  LayoutGrid,
  MapPin,
  Pause,
  Play,
  Sparkles,
  Trash2,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';
import {
  FLOOR_META,
  getFloorY,
  getRectDimensions,
  getWorkstationSeat,
} from '../office/blueprint';
import {
  type CharacterAnimation,
  computeAgentPortraitCamera,
} from '../office/characters/characterTypes';
import {
  getLiveAgentPose,
  getLiveSimState,
} from '../office/simulation/officeSimulation';
import { sfxEngine } from '../office/simulation/sfxEngine';

const PREVIEW_ANIMATIONS: Array<{ value: CharacterAnimation | null; label: string }> = [
  { value: null, label: 'Auto' },
  { value: 'waving', label: 'Wave' },
  { value: 'laughing', label: 'Laugh' },
  { value: 'celebrating', label: 'Cheer' },
  { value: 'break', label: 'Coffee' },
  { value: 'talking', label: 'Talk' },
  { value: 'thinking', label: 'Think' },
  { value: 'typing', label: 'Type' },
  { value: 'confused', label: 'Huh?' },
  { value: 'frustrated', label: 'Error' },
  { value: 'tired', label: 'Tired' },
  { value: 'walking', label: 'Walk' },
];

function formatHeartbeatAgo(iso: string | null): string {
  if (!iso) return 'No heartbeat yet';
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 5) return 'Just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

/**
 * Anti-annoyance, Adopt-Me-inspired Inspector:
 * 1. On ANY click (room, workstation, or staff), shows ONLY a tiny, adorable floating mini-pill
 *    at bottom-center (~340px wide) with Name, 1-line status, Zoom, "Details", and red X!
 *    Accidental clicks NEVER cover half the screen!
 * 2. Clicking "Details" smoothly expands the full cute Adopt-Me card with tilted candy backing,
 *    connections, emotes, active task progress, Pause/Resume toggle, and runtime details.
 */
export function InspectorPanel() {
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const inspectorExpanded = useOfficeStore((s) => s.inspectorExpanded);
  const setInspectorExpanded = useOfficeStore((s) => s.setInspectorExpanded);
  const clearSelection = useOfficeStore((s) => s.clearSelection);
  const agents = useOfficeStore((s) => s.agents);
  const tasks = useOfficeStore((s) => s.tasks);
  const rooms = useOfficeStore((s) => s.rooms);
  const workstations = useOfficeStore((s) => s.workstations);
  const departments = useOfficeStore((s) => s.departments);
  const backendStatus = useOfficeStore((s) => s.backendStatus);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const selectRoom = useOfficeStore((s) => s.selectRoom);
  const jumpToRoom = useOfficeStore((s) => s.jumpToRoom);
  const animationOverrides = useOfficeStore((s) => s.animationOverrides);
  const setAgentPreviewAnimation = useOfficeStore((s) => s.setAgentPreviewAnimation);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const focusCameraOn = useOfficeStore((s) => s.focusCameraOn);
  const sitInSeat = useOfficeStore((s) => s.sitInSeat);
  const openTaskComposerForAgent = useOfficeStore((s) => s.openTaskComposerForAgent);
  const openRegisterAgentForDesk = useOfficeStore((s) => s.openRegisterAgentForDesk);
  const updateAgentStatus = useOfficeStore((s) => s.updateAgentStatus);
  const unregisterAgent = useOfficeStore((s) => s.unregisterAgent);
  const toggleDrawer = useOfficeStore((s) => s.toggleDrawer);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const nearbyInteractable = useOfficeStore((s) => s.nearbyInteractable);
  const nearbySeat = useOfficeStore((s) => s.nearbySeat);
  const activeSeat = useOfficeStore((s) => s.activeSeat);

  const [confirmDismiss, setConfirmDismiss] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);

  const selectedKey = selectedTarget ? `${selectedTarget.type}:${selectedTarget.id}` : '';
  useEffect(() => {
    setConfirmDismiss(false);
    setDismissing(false);
    setTogglingPause(false);
  }, [selectedKey]);

  if (!selectedTarget) return null;

  const isLiveBackend = backendStatus === 'live' || backendStatus === 'reconnecting';

  const hasExploreActionPill =
    interactionMode === 'exploration' && Boolean(activeSeat || nearbySeat || nearbyInteractable);
  const compactBottomClass = hasExploreActionPill ? 'bottom-24' : 'bottom-14';

  // =========================================================================
  // 1. ROOM SELECTION
  // =========================================================================
  if (selectedTarget.type === 'room') {
    const room = rooms.find((item) => item.id === selectedTarget.id);
    if (!room) return null;

    const dims = getRectDimensions(room.bounds);
    const roomWorkstations = workstations.filter((ws) => ws.roomId === room.id);
    const floorInfo = FLOOR_META[room.floor];

    if (!inspectorExpanded) {
      return (
        <aside className={`animate-game-pop fixed ${compactBottomClass} left-1/2 z-20 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-[22px] border-[3.5px] bg-[#FFFDF9] px-3 py-2 shadow-[0_5px_0_rgba(90,56,32,0.22),0_12px_24px_rgba(45,29,16,0.18)]`}
          style={{ borderColor: room.accentColor }}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
            style={{ backgroundColor: room.accentColor }}
          >
            <LayoutGrid className="h-4.5 w-4.5" strokeWidth={2.5} />
          </div>
          <div className="min-w-0 pr-1">
            <div className="truncate font-display text-sm font-bold text-[#3D2C24]">
              {room.shortLabel}
            </div>
            <div className="truncate text-[11px] font-bold text-[#8A7465]">
              F{room.floor + 1} · {dims.area} m²
              {room.expansionCapacity > 0 ? ` · ${room.expansionCapacity} agent slots` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => jumpToRoom(room.id)}
            className="game-btn game-btn-sky px-2.5 py-1.5 text-xs"
          >
            <MapPin className="h-3.5 w-3.5" />
            Zoom
          </button>
          <button
            type="button"
            onClick={() => setInspectorExpanded(true)}
            className="game-btn game-btn-honey px-2.5 py-1.5 text-xs"
          >
            Details
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={clearSelection}
            aria-label="Close popup"
            className="game-btn game-btn-red h-8 w-8 p-0"
          >
            <X className="h-4 w-4" strokeWidth={3} />
          </button>
        </aside>
      );
    }

    return (
      <aside className="animate-game-pop fixed bottom-14 left-4 z-20 w-[336px] max-w-[92vw]">
        <div
          className="game-backing"
          style={{ backgroundColor: room.accentColor, opacity: 0.72 }}
        />
        <div
          className="game-panel flex max-h-[68vh] flex-col overflow-hidden"
          style={{ borderColor: room.accentColor }}
        >
          <div className="flex items-center justify-between gap-2 bg-[#FFF6E9] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: room.accentColor }}
              >
                <LayoutGrid className="h-4 w-4" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold text-[#3D2C24]">
                  {room.name}
                </h2>
                <p className="text-[10px] font-extrabold text-[#8A7465]">{floorInfo.label}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInspectorExpanded(false)}
                title="Collapse to compact pill"
                className="game-btn game-btn-cream h-7.5 w-7.5 p-0"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Close room details"
                className="game-btn game-btn-red h-7.5 w-7.5 p-0"
              >
                <X className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          </div>

          <div className="game-scroll space-y-3 overflow-y-auto p-3.5 text-xs">
            {room.reservedForFutureAgents && (
              <div className="rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] p-2.5 text-[11px] font-bold text-[#146B3A]">
                Ready for future Hermes, Gemini, OpenRouter, or Python AI agents!
              </div>
            )}

            <p className="font-semibold leading-relaxed text-[#5C493E]">{room.description}</p>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2 text-center">
                <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Size</div>
                <div className="font-display text-sm font-bold text-[#3D2C24]">
                  {dims.width}×{dims.depth}m
                </div>
              </div>
              <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2 text-center">
                <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Area</div>
                <div className="font-display text-sm font-bold text-[#3D2C24]">{dims.area} m²</div>
              </div>
              <div className="rounded-2xl border-2 border-[#CBEAFF] bg-[#F0F9FF] p-2 text-center">
                <div className="text-[10px] font-extrabold uppercase text-[#2482BA]">Slots</div>
                <div className="font-display text-sm font-bold text-[#126699]">
                  {room.expansionCapacity}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => jumpToRoom(room.id)}
              className="game-btn game-btn-sky w-full py-2 text-xs"
            >
              <MapPin className="h-4 w-4" />
              Focus This Room
            </button>

            {room.doors.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center gap-1 font-display text-xs font-bold text-[#5C493E]">
                  <DoorOpen className="h-3.5 w-3.5 text-[#24BD66]" />
                  Connected Rooms
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {room.doors.map((door, idx) => {
                    const targetRoom = rooms.find((r) => r.id === door.connectsTo);
                    if (!targetRoom) return null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => selectRoom(targetRoom.id, true)}
                        className="game-btn game-btn-cream px-2.5 py-1 text-[11px]"
                      >
                        → {targetRoom.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {roomWorkstations.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center gap-1 font-display text-xs font-bold text-[#5C493E]">
                  <Laptop className="h-3.5 w-3.5 text-[#24A8F5]" />
                  Starter Desks ({roomWorkstations.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {roomWorkstations.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => selectWorkstation(ws.id, true)}
                      className="game-btn game-btn-cream px-2.5 py-1 text-[11px]"
                    >
                      {ws.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // =========================================================================
  // 2. AGENT / STAFF SELECTION
  // =========================================================================
  if (selectedTarget.type === 'agent') {
    const agent = agents.find((item) => item.id === selectedTarget.id);
    if (!agent) return null;

    const department = departments.find((d) => d.id === agent.departmentId);
    const workstation = workstations.find((ws) => ws.id === agent.workstationId);
    const activeTask = agent.currentTaskId
      ? tasks.find((t) => t.id === agent.currentTaskId) ?? null
      : null;
    const liveActivity =
      getLiveSimState(agent.id)?.activityLabel ?? agent.observableActivity ?? agent.status;
    const isOfflineReal =
      !agent.isSimulated &&
      (agent.status === 'offline' || agent.connectionState === 'disconnected');
    const isPausedReal = !agent.isSimulated && !isOfflineReal && agent.status === 'paused';
    const canTogglePause =
      !agent.isSimulated && agent.runtimeType !== 'hermes' && isLiveBackend && !isOfflineReal;

    const handleTogglePause = async () => {
      if (!canTogglePause || togglingPause) return;
      setTogglingPause(true);
      try {
        if (isPausedReal) {
          sfxEngine.playUiPopOpen();
          await updateAgentStatus(agent.id, 'idle', 'Idle');
        } else {
          sfxEngine.playUiClick();
          await updateAgentStatus(agent.id, 'paused', 'On break (paused)');
        }
      } catch {
        // ignore transient error
      } finally {
        setTogglingPause(false);
      }
    };

    const handleZoomCloseUp = () => {
      sfxEngine.playUiPopOpen();
      setInteractionMode('management');
      const agentIndex = agents.findIndex((item) => item.id === agent.id);
      const pose = getLiveAgentPose(agent, workstations, Math.max(0, agentIndex));
      setActiveFloorView(pose.floor);
      const portrait = computeAgentPortraitCamera(pose);
      focusCameraOn(portrait.position, portrait.lookAt);
    };

    if (!inspectorExpanded) {
      return (
        <aside className={`animate-game-pop fixed ${compactBottomClass} left-1/2 z-20 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-[22px] border-[3.5px] border-[#FF6B9D] bg-[#FFFDF9] px-3 py-2 shadow-[0_5px_0_rgba(196,62,114,0.28),0_12px_24px_rgba(45,29,16,0.18)]`}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FF7AA5] to-[#FF5488] text-white">
            {agent.isSimulated ? (
              <User className="h-4.5 w-4.5" strokeWidth={2.5} />
            ) : (
              <Bot className="h-4.5 w-4.5" strokeWidth={2.5} />
            )}
          </div>
          <div className="min-w-0 pr-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-display text-sm font-bold text-[#3D2C24]">
                {agent.displayName.replace('HQ Staff — ', '')}
              </span>
              {agent.isSimulated ? (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-700">
                  SIM
                </span>
              ) : isOfflineReal ? (
                <span className="rounded-full bg-slate-200 px-1.5 py-0.5 font-display text-[9px] font-bold text-slate-600">
                  OFFLINE
                </span>
              ) : isPausedReal ? (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-800">
                  PAUSED
                </span>
              ) : (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-emerald-700">
                  LIVE
                </span>
              )}
            </div>
            <div className="truncate text-[11px] font-bold text-[#8A7465]">{liveActivity}</div>
          </div>
          <button
            type="button"
            onClick={handleZoomCloseUp}
            className="game-btn game-btn-sky px-2.5 py-1.5 text-xs"
          >
            <Camera className="h-3.5 w-3.5" />
            Zoom
          </button>
          <button
            type="button"
            onClick={() => setInspectorExpanded(true)}
            className="game-btn game-btn-honey px-2.5 py-1.5 text-xs"
          >
            Details
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={clearSelection}
            aria-label="Close staff popup"
            className="game-btn game-btn-red h-8 w-8 p-0"
          >
            <X className="h-4 w-4" strokeWidth={3} />
          </button>
        </aside>
      );
    }

    return (
      <aside className="animate-game-pop fixed bottom-14 left-4 z-20 w-[348px] max-w-[92vw]">
        <div className="game-backing bg-gradient-to-br from-[#FF85B3] to-[#FF5C8A]" />
        <div className="game-panel game-panel-pink flex max-h-[72vh] flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFE5F0] to-[#FFD4E6] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#FF7AA5] to-[#FF5488] text-white">
                {agent.isSimulated ? (
                  <User className="h-4.5 w-4.5" strokeWidth={2.5} />
                ) : (
                  <Bot className="h-4.5 w-4.5" strokeWidth={2.5} />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold text-[#A81E52]">
                  {agent.displayName}
                </h2>
                <p className="truncate text-[10px] font-extrabold text-[#9C526D]">{agent.role}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInspectorExpanded(false)}
                title="Collapse to mini pill"
                className="game-btn game-btn-cream h-7.5 w-7.5 p-0"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Close details"
                className="game-btn game-btn-red h-7.5 w-7.5 p-0"
              >
                <X className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          </div>

          <div className="game-scroll space-y-3 overflow-y-auto p-3.5 text-xs">
            {agent.isSimulated ? (
              <div className="flex items-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-2 text-[11px] font-bold text-amber-800">
                <FlaskConical className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Simulated HQ Staff — ambient headquarters cast.</span>
              </div>
            ) : isOfflineReal ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-slate-200 bg-slate-100 p-2 text-[11px] font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <WifiOff className="h-4 w-4 shrink-0 text-slate-500" />
                  Disconnected / Offline
                </span>
                <span className="text-[10px] text-slate-500">
                  HB: {formatHeartbeatAgo(agent.lastHeartbeatAt)}
                </span>
              </div>
            ) : isPausedReal ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-2 text-[11px] font-bold text-amber-900">
                <span className="flex items-center gap-1.5">
                  <Pause className="h-4 w-4 shrink-0 text-amber-600" />
                  Paused — Not claiming new tasks
                </span>
                <span className="text-[10px] text-amber-700">
                  HB: {formatHeartbeatAgo(agent.lastHeartbeatAt)}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] p-2 text-[11px] font-bold text-[#146B3A]">
                <span className="flex items-center gap-1.5">
                  <Wifi className="h-4 w-4 shrink-0 text-[#1D9A53]" />
                  Live Connected ({agent.status})
                </span>
                <span className="text-[10px] text-[#1A7342]">
                  HB: {formatHeartbeatAgo(agent.lastHeartbeatAt)}
                </span>
              </div>
            )}

            {agent.runtimeType === 'hermes' &&
              (agent.metadata?.bridgeMode === 'read_only' ||
                agent.metadata?.bridgeMode === 'controlled_execution') && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border-2 border-[#B7ECE4] bg-[#ECFDFA] px-2.5 py-2 text-[11px] font-bold text-[#0F6960]">
                  <span>
                    {agent.metadata.bridgeMode === 'controlled_execution'
                      ? 'Controlled Hermes Bridge · CEO Approval Gate'
                      : 'Read-Only Hermes Bridge · 0 API Quota'}
                  </span>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 font-display text-[10px] font-bold text-[#0D5B53]">
                    {typeof agent.metadata.activePersona === 'string'
                      ? agent.metadata.activePersona
                      : 'Daily Buddy'}
                    {typeof agent.metadata.detectedSkill === 'string' && agent.metadata.detectedSkill
                      ? ` · ${agent.metadata.detectedSkill}`
                      : ''}
                  </span>
                </div>
              )}

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2">
                <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Activity</div>
                <div className="mt-0.5 font-display text-xs font-bold text-[#3D2C24]">
                  {liveActivity}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2">
                <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Area</div>
                <div className="mt-0.5 truncate font-display text-xs font-bold text-[#3D2C24]">
                  {department?.name ?? agent.departmentId}
                </div>
              </div>
            </div>

            {activeTask && (
              <button
                type="button"
                onClick={() => toggleDrawer('tasks')}
                className="w-full cursor-pointer rounded-2xl border-2 border-[#E4D5FF] bg-[#FAF6FF] p-2.5 text-left transition hover:bg-[#F3EAFF]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 font-display text-[10px] font-bold uppercase text-[#6F4EA8]">
                    <ClipboardList className="h-3 w-3" />
                    Active Task
                  </span>
                  <span className="font-display text-[10px] font-bold text-[#126699]">
                    {activeTask.progressPercent ?? 0}%
                  </span>
                </div>
                <div className="mt-1 truncate font-display text-xs font-bold text-[#3D2C24]">
                  {activeTask.title}
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8DBFF]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9B6BFF] to-[#24BD66]"
                    style={{
                      width: `${Math.max(8, Math.min(100, activeTask.progressPercent ?? 0))}%`,
                    }}
                  />
                </div>
              </button>
            )}

            <div className={`grid gap-2 ${!agent.isSimulated && isLiveBackend ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={handleZoomCloseUp}
                className="game-btn game-btn-sky py-2 text-xs"
              >
                <Camera className="h-4 w-4" />
                Close-Up
              </button>
              {!agent.isSimulated && isLiveBackend && (
                <button
                  type="button"
                  onClick={() => openTaskComposerForAgent(agent.id)}
                  className="game-btn game-btn-berry py-2 text-xs"
                >
                  <ClipboardList className="h-4 w-4" />
                  Assign Task
                </button>
              )}
            </div>

            {canTogglePause && (
              <button
                type="button"
                disabled={togglingPause}
                onClick={() => void handleTogglePause()}
                className={`game-btn w-full py-2 text-xs ${
                  isPausedReal ? 'game-btn-mint' : 'game-btn-honey'
                }`}
              >
                {isPausedReal ? (
                  <>
                    <Play className="h-4 w-4" />
                    Resume Employee
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause Employee (Break)
                  </>
                )}
              </button>
            )}

            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold text-[#5C493E]">
                <Sparkles className="h-3.5 w-3.5 text-[#FF9519]" />
                Emotes &amp; Animations
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PREVIEW_ANIMATIONS.map((opt) => {
                  const active = (animationOverrides[agent.id] ?? null) === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setAgentPreviewAnimation(agent.id, opt.value)}
                      className={`game-btn px-2.5 py-1 text-[11px] ${
                        active ? 'game-btn-coral' : 'game-btn-cream'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {agent.capabilities.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {agent.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded-full border border-[#EDDDC9] bg-[#FFF8EE] px-2 py-0.5 text-[10px] font-extrabold text-[#7A6457]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-1 rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] px-3 py-2 text-[11px] font-bold text-[#7A6457]">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-[#24A8F5]" />
                Runtime: <strong className="text-[#3D2C24]">{agent.runtimeType}</strong>
              </span>
              <span>
                Provider:{' '}
                <strong className="text-[#3D2C24]">
                  {agent.modelProvider ?? 'Unassigned'}
                </strong>
                {agent.modelId ? ` (${agent.modelId})` : ''}
              </span>
            </div>

            {workstation && (
              <button
                type="button"
                onClick={() => selectWorkstation(workstation.id, true)}
                className="game-btn game-btn-cream w-full justify-between px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-1.5">
                  <Laptop className="h-3.5 w-3.5 text-[#24A8F5]" />
                  {workstation.label.replace(' (Available)', '')}
                </span>
                <span className="text-[#1687CC]">Desk →</span>
              </button>
            )}

            {!agent.isSimulated && agent.runtimeType !== 'hermes' && isLiveBackend && (
              confirmDismiss ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-rose-200 bg-rose-50 px-2.5 py-2">
                  <span className="text-[11px] font-bold text-rose-800">
                    Dismiss &amp; free desk?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={dismissing}
                      onClick={() => setConfirmDismiss(false)}
                      className="game-btn game-btn-cream px-2 py-1 text-[11px]"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      disabled={dismissing}
                      onClick={() => {
                        setDismissing(true);
                        void unregisterAgent(agent.id).finally(() => {
                          setDismissing(false);
                          setConfirmDismiss(false);
                        });
                      }}
                      className="game-btn game-btn-red px-2.5 py-1 text-[11px]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Confirm
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sfxEngine.playUiClick();
                    setConfirmDismiss(true);
                  }}
                  className="game-btn game-btn-cream w-full justify-center gap-1.5 px-3 py-1.5 text-[11px] text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Dismiss Employee &amp; Free Desk
                </button>
              )
            )}
          </div>
        </div>
      </aside>
    );
  }

  // =========================================================================
  // 3. WORKSTATION SELECTION
  // =========================================================================
  const ws = workstations.find((item) => item.id === selectedTarget.id);
  if (!ws) return null;

  const parentRoom = rooms.find((r) => r.id === ws.roomId);
  const assignedAgent = agents.find((a) => a.id === ws.assignedAgentId);
  const seat = getWorkstationSeat(ws);

  const zoomToDesk = () => {
    sfxEngine.playUiPopOpen();
    setInteractionMode('management');
    setActiveFloorView(ws.floor);
    const y = getFloorY(ws.floor);
    focusCameraOn(
      [ws.position[0] + 4.4, y + 4.4, ws.position[2] + 4.8],
      [ws.position[0], y + 0.8, ws.position[2]],
    );
  };

  if (!inspectorExpanded) {
    return (
      <aside className={`animate-game-pop fixed ${compactBottomClass} left-1/2 z-20 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-[22px] border-[3.5px] border-[#38BDF8] bg-[#FFFDF9] px-3 py-2 shadow-[0_5px_0_rgba(22,135,204,0.28),0_12px_24px_rgba(45,29,16,0.18)]`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#52C6FF] to-[#24A8F5] text-white">
          <Laptop className="h-4.5 w-4.5" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 pr-1">
          <div className="truncate font-display text-sm font-bold text-[#3D2C24]">
            {ws.label.replace(' (Available)', '')}
          </div>
          <div className="truncate text-[11px] font-bold text-[#8A7465]">
            {assignedAgent
              ? assignedAgent.displayName
              : `${parentRoom?.shortLabel ?? `F${ws.floor + 1}`} · Open for AI agent`}
          </div>
        </div>
        {seat && (
          <button
            type="button"
            onClick={() => sitInSeat(seat)}
            className="game-btn game-btn-mint px-2.5 py-1.5 text-xs"
          >
            <Armchair className="h-3.5 w-3.5" />
            Sit
          </button>
        )}
        <button
          type="button"
          onClick={zoomToDesk}
          className="game-btn game-btn-sky px-2.5 py-1.5 text-xs"
        >
          <Camera className="h-3.5 w-3.5" />
          Zoom
        </button>
        <button
          type="button"
          onClick={() => setInspectorExpanded(true)}
          className="game-btn game-btn-honey px-2.5 py-1.5 text-xs"
        >
          Details
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={clearSelection}
          aria-label="Close desk popup"
          className="game-btn game-btn-red h-8 w-8 p-0"
        >
          <X className="h-4 w-4" strokeWidth={3} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="animate-game-pop fixed bottom-14 left-4 z-20 w-[332px] max-w-[92vw]">
      <div className="game-backing bg-gradient-to-br from-[#6BCBFF] to-[#24A8F5]" />
      <div className="game-panel game-panel-sky overflow-hidden">
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#E6F6FF] to-[#D4EEFF] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#52C6FF] to-[#24A8F5] text-white">
              <Laptop className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-[#0F5E94]">
                {ws.label.replace(' (Available)', '')}
              </h2>
              <p className="truncate text-[10px] font-extrabold text-[#4B7FA3]">
                {parentRoom?.name ?? `Floor ${ws.floor + 1}`}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInspectorExpanded(false)}
              title="Collapse to mini pill"
              className="game-btn game-btn-cream h-7.5 w-7.5 p-0"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Close desk details"
              className="game-btn game-btn-red h-7.5 w-7.5 p-0"
            >
              <X className="h-4 w-4" strokeWidth={3} />
            </button>
          </div>
        </div>

        <div className="space-y-3 p-3.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2">
              <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Type</div>
              <div className="font-display text-xs font-bold capitalize text-[#3D2C24]">
                {ws.kind} Desk
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-2">
              <div className="text-[10px] font-extrabold uppercase text-[#9A8170]">Status</div>
              <div className="font-display text-xs font-bold text-[#1D9A53]">
                {assignedAgent ? 'Assigned' : 'Available'}
              </div>
            </div>
          </div>

          <div className={`grid gap-2 ${seat ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {seat && (
              <button
                type="button"
                onClick={() => sitInSeat(seat)}
                className="game-btn game-btn-mint py-2 text-xs"
              >
                <Armchair className="h-4 w-4" />
                Sit Here
              </button>
            )}
            <button
              type="button"
              onClick={zoomToDesk}
              className="game-btn game-btn-sky py-2 text-xs"
            >
              <Camera className="h-4 w-4" />
              Zoom Desk
            </button>
          </div>

          {assignedAgent ? (
            <button
              type="button"
              onClick={() => selectAgent(assignedAgent.id, true)}
              className="game-btn game-btn-coral w-full justify-between px-3 py-2 text-xs"
            >
              <span>Assigned: {assignedAgent.displayName}</span>
              <span>View →</span>
            </button>
          ) : ws.floor === 1 && isLiveBackend ? (
            <button
              type="button"
              onClick={() => openRegisterAgentForDesk(ws.departmentId, ws.id)}
              className="game-btn game-btn-mint w-full justify-between px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-1.5">
                <Bot className="h-4 w-4" />
                Register AI Agent Here
              </span>
              <span>Add →</span>
            </button>
          ) : (
            <div className="rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] p-2.5 text-[11px] font-bold text-[#146B3A]">
              Open starter desk ready for future Hermes, Gemini, OpenRouter, or Python agents!
            </div>
          )}

          {parentRoom && (
            <button
              type="button"
              onClick={() => selectRoom(parentRoom.id, true)}
              className="game-btn game-btn-cream w-full justify-between px-3 py-2 text-xs"
            >
              <span>Room: {parentRoom.shortLabel}</span>
              <span className="text-[#1687CC]">Room →</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
