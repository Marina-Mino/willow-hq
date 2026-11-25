import {
  Clock,
  Cpu,
  DoorOpen,
  FlaskConical,
  Laptop,
  LayoutGrid,
  ListTodo,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';
import { FLOOR_META, getRectDimensions } from '../office/blueprint';
import {
  type CharacterAnimation,
  computeAgentPortraitCamera,
} from '../office/characters/characterTypes';
import {
  getLiveAgentPose,
  getLiveSimState,
} from '../office/simulation/officeSimulation';

const PREVIEW_ANIMATIONS: Array<{ value: CharacterAnimation | null; label: string }> = [
  { value: null, label: 'Auto' },
  { value: 'typing', label: 'Typing' },
  { value: 'waving', label: 'Wave' },
  { value: 'talking', label: 'Talk' },
  { value: 'laughing', label: 'Laugh' },
  { value: 'celebrating', label: 'Celebrate' },
  { value: 'thinking', label: 'Think' },
  { value: 'confused', label: 'Confused' },
  { value: 'frustrated', label: 'Frustrated' },
  { value: 'tired', label: 'Tired' },
  { value: 'break', label: 'Coffee Break' },
  { value: 'walking', label: 'Walk' },
];

function formatTime(isoString: string | null): string {
  if (!isoString) return 'Never';
  return new Date(isoString).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function InspectorPanel() {
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const clearSelection = useOfficeStore((s) => s.clearSelection);
  const agents = useOfficeStore((s) => s.agents);
  const rooms = useOfficeStore((s) => s.rooms);
  const workstations = useOfficeStore((s) => s.workstations);
  const departments = useOfficeStore((s) => s.departments);
  const tasks = useOfficeStore((s) => s.tasks);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const selectRoom = useOfficeStore((s) => s.selectRoom);
  const animationOverrides = useOfficeStore((s) => s.animationOverrides);
  const setAgentPreviewAnimation = useOfficeStore((s) => s.setAgentPreviewAnimation);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const focusCameraOn = useOfficeStore((s) => s.focusCameraOn);

  if (!selectedTarget) return null;

  if (selectedTarget.type === 'room') {
    const room = rooms.find((item) => item.id === selectedTarget.id);
    if (!room) return null;

    const dims = getRectDimensions(room.bounds);
    const roomWorkstations = workstations.filter((ws) => ws.roomId === room.id);
    const floorInfo = FLOOR_META[room.floor];

    return (
      <aside className="fixed right-4 top-22 z-20 flex max-h-[calc(100vh-7rem)] w-88 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/92 text-slate-100 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: `${room.accentColor}33`, color: room.accentColor }}
            >
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{room.name}</h2>
              <p className="text-xs text-slate-400">{floorInfo.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearSelection}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 overflow-y-auto p-4 text-xs">
          {room.reservedForFutureAgents && (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 text-emerald-200">
              <strong>Ready for Future AI Agents:</strong> Kept empty initially so Hermes,
              Gemini, OpenRouter, and Python workers can move right in.
            </div>
          )}

          <p className="leading-relaxed text-slate-300">{room.description}</p>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <div className="text-[10px] uppercase text-slate-400">Size</div>
              <div className="mt-0.5 font-semibold text-white">
                {dims.width}×{dims.depth}m
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <div className="text-[10px] uppercase text-slate-400">Area</div>
              <div className="mt-0.5 font-semibold text-white">{dims.area} m²</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <div className="text-[10px] uppercase text-slate-400">Agent Cap.</div>
              <div className="mt-0.5 font-semibold text-sky-300">
                {room.expansionCapacity}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-200">
              <DoorOpen className="h-3.5 w-3.5 text-emerald-400" />
              Connections ({room.doors.length})
            </div>
            <ul className="space-y-1 text-[11px] text-slate-300">
              {room.doors.map((door, idx) => {
                const targetRoom = rooms.find((r) => r.id === door.connectsTo);
                return (
                  <li key={idx} className="flex items-center justify-between">
                    <span className="capitalize">
                      {door.side} ({door.width}m {door.kind})
                    </span>
                    {targetRoom && (
                      <button
                        type="button"
                        onClick={() => selectRoom(targetRoom.id)}
                        className="cursor-pointer text-sky-400 hover:underline"
                      >
                        → {targetRoom.shortLabel}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {roomWorkstations.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-200">
                <Laptop className="h-3.5 w-3.5 text-sky-400" />
                Starter Workstations ({roomWorkstations.length})
              </div>
              <div className="space-y-1.5">
                {roomWorkstations.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => selectWorkstation(ws.id)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-left text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    <span>{ws.label}</span>
                    <span className="text-[10px] text-sky-400">View →</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  }

  if (selectedTarget.type === 'agent') {
    const agent = agents.find((item) => item.id === selectedTarget.id);
    if (!agent) return null;

    const department = departments.find((d) => d.id === agent.departmentId);
    const workstation = workstations.find((w) => w.id === agent.workstationId);
    const currentTask = tasks.find((t) => t.id === agent.currentTaskId) ?? null;
    const recentTasks = tasks.filter(
      (t) => t.assignedAgentId === agent.id && t.id !== agent.currentTaskId,
    );

    return (
      <aside className="fixed right-4 top-22 z-20 flex max-h-[calc(100vh-7rem)] w-88 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/92 text-slate-100 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{agent.displayName}</h2>
              <p className="text-xs text-slate-400">{agent.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearSelection}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          {agent.isSimulated && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-amber-200">
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>
                <strong>Simulated Employee:</strong> Not connected to Hermes, Gemini, or
                OpenRouter yet.
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Observable Status
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-semibold text-white capitalize">
                <span
                  className={`h-2 w-2 rounded-full ${
                    agent.status === 'working' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {getLiveSimState(agent.id)?.activityLabel ?? agent.observableActivity ?? agent.status}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Department
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-semibold text-white">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: department?.accentColor ?? '#38BDF8' }}
                />
                {department?.name ?? agent.departmentId}
              </div>
            </div>
          </div>

          <p className="leading-relaxed text-slate-300">{agent.description}</p>

          <button
            type="button"
            onClick={() => {
              setInteractionMode('management');
              const agentIndex = agents.findIndex((item) => item.id === agent.id);
              const pose = getLiveAgentPose(agent, workstations, Math.max(0, agentIndex));
              setActiveFloorView(pose.floor);
              const portrait = computeAgentPortraitCamera(pose);
              focusCameraOn(portrait.position, portrait.lookAt);
            }}
            className="w-full cursor-pointer rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-center font-semibold text-sky-300 transition hover:bg-sky-500/25"
          >
            Focus Camera Close-Up
          </button>

          {/* Interactive Animation & Emote Preview (Lively Agent Package) */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Animation & Emote Preview
            </div>
            <p className="mb-2 text-[10px] leading-snug text-slate-400">
              Visual game animations & UI feedback (not real AI internal emotions).
            </p>
            <div className="flex flex-wrap gap-1">
              {PREVIEW_ANIMATIONS.map((opt) => {
                const current = animationOverrides[agent.id] ?? null;
                const active = current === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setAgentPreviewAnimation(agent.id, opt.value)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-medium transition ${
                      active
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              Runtime & Model Separation
            </div>
            <dl className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <dt className="text-slate-400">Runtime</dt>
                <dd className="font-mono text-slate-200">{agent.runtimeType}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Model Provider</dt>
                <dd className="text-slate-400">
                  {agent.modelProvider ?? 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Last Heartbeat</dt>
                <dd className="font-mono text-slate-300">
                  {formatTime(agent.lastHeartbeatAt)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
              <ListTodo className="h-3.5 w-3.5 text-emerald-400" />
              Current Assignment
            </div>
            {currentTask ? (
              <div className="space-y-1.5">
                <div className="font-medium text-white">{currentTask.title}</div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {currentTask.description}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">No active task assigned.</p>
            )}
          </div>

          {recentTasks.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-200">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Recent Task
              </div>
              <div className="text-[11px] font-medium text-slate-200">
                {recentTasks[0].title}
              </div>
            </div>
          )}

          {workstation && (
            <button
              type="button"
              onClick={() => selectWorkstation(workstation.id)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-left transition hover:border-sky-500/50"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Laptop className="h-3.5 w-3.5 text-sky-400" />
                {workstation.label}
              </span>
              <span className="text-[11px] text-sky-400">Desk →</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Workstation Inspector
  const workstation = workstations.find((item) => item.id === selectedTarget.id);
  if (!workstation) return null;

  const room = rooms.find((r) => r.id === workstation.roomId);
  const assignedAgent = agents.find((a) => a.id === workstation.assignedAgentId) ?? null;
  const currentTask = assignedAgent
    ? tasks.find((t) => t.id === assignedAgent.currentTaskId) ?? null
    : null;

  return (
    <aside className="fixed right-4 top-22 z-20 flex w-88 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/92 text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-start justify-between border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Laptop className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">{workstation.label}</h2>
            <p className="text-xs text-slate-400">
              {FLOOR_META[workstation.floor].shortLabel} · {room?.shortLabel ?? workstation.roomId}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3 p-4 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Assigned Employee
          </div>
          {assignedAgent ? (
            <div className="mt-2 flex items-center justify-between">
              <div>
                <div className="font-semibold text-white">{assignedAgent.displayName}</div>
                <div className="text-[11px] text-slate-400">
                  {assignedAgent.observableActivity ?? assignedAgent.status} · Simulated
                </div>
              </div>
              <button
                type="button"
                onClick={() => selectAgent(assignedAgent.id)}
                className="cursor-pointer rounded-lg bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/30"
              >
                Open Profile
              </button>
            </div>
          ) : (
            <p className="mt-1 text-emerald-300">
              Available workstation slot — ready for future AI agent assignment.
            </p>
          )}
        </div>

        {room && (
          <button
            type="button"
            onClick={() => selectRoom(room.id)}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-left hover:border-sky-500/50"
          >
            <span className="font-medium text-slate-200">{room.name}</span>
            <span className="text-[11px] text-sky-400">Inspect room →</span>
          </button>
        )}

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Active Task at Desk
          </div>
          {currentTask ? (
            <div className="mt-1.5 space-y-1">
              <div className="font-medium text-white">{currentTask.title}</div>
              <p className="text-[11px] text-slate-400">{currentTask.description}</p>
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] text-slate-400">
              No active task at this workstation.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
