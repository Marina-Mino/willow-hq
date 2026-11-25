import {
  Clock,
  Cpu,
  FlaskConical,
  Laptop,
  ListTodo,
  User,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';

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
  const workstations = useOfficeStore((s) => s.workstations);
  const departments = useOfficeStore((s) => s.departments);
  const tasks = useOfficeStore((s) => s.tasks);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);

  if (!selectedTarget) return null;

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

          {/* Status & Department */}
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
                {agent.observableActivity ?? agent.status}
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

          {/* Runtime vs Provider separation */}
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
                  {agent.modelProvider ?? 'Unassigned (Phase 1)'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Connection</dt>
                <dd className="capitalize text-amber-300">{agent.connectionState}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Last Heartbeat</dt>
                <dd className="font-mono text-slate-300">
                  {formatTime(agent.lastHeartbeatAt)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Current Task */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
              <ListTodo className="h-3.5 w-3.5 text-emerald-400" />
              Current Assignment
            </div>
            {currentTask ? (
              <div className="space-y-2">
                <div className="font-medium text-white">{currentTask.title}</div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {currentTask.description}
                </p>
                {typeof currentTask.progressPercent === 'number' && (
                  <div>
                    <div className="mb-1 flex justify-between text-[10px] text-slate-400">
                      <span>Simulated progress</span>
                      <span>{currentTask.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${currentTask.progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                No active task assigned. Standing by.
              </p>
            )}
          </div>

          {/* Recent task history */}
          {recentTasks.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-200">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Recent Task
              </div>
              <div className="text-[11px] font-medium text-slate-200">
                {recentTasks[0].title}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                Status: {recentTasks[0].status}
              </div>
            </div>
          )}

          {/* Workstation link */}
          {workstation && (
            <button
              type="button"
              onClick={() => selectWorkstation(workstation.id)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-left transition hover:border-sky-500/50 hover:bg-slate-800/70"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Laptop className="h-3.5 w-3.5 text-sky-400" />
                {workstation.label}
              </span>
              <span className="text-[11px] text-sky-400">Inspect desk →</span>
            </button>
          )}

          {/* Capabilities */}
          <div>
            <div className="mb-1.5 text-[10px] uppercase tracking-wider text-slate-400">
              Planned Capabilities
            </div>
            <div className="flex flex-wrap gap-1.5">
              {agent.capabilities.map((cap) => (
                <span
                  key={cap}
                  className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Workstation Inspector
  const workstation = workstations.find((item) => item.id === selectedTarget.id);
  if (!workstation) return null;

  const department = departments.find((d) => d.id === workstation.departmentId);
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
              {department?.name ?? workstation.departmentId} Department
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

      <div className="space-y-3.5 p-4 text-xs">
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
            <p className="mt-1 text-slate-400">Unassigned workstation.</p>
          )}
        </div>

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
