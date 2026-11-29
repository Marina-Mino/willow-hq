import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  Download,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  FLOOR2_DEPARTMENT_IDS,
  type DepartmentId,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';
import { computeAgentPortraitCamera } from '../office/characters/characterTypes';
import { getLiveAgentPose } from '../office/simulation/officeSimulation';
import { sfxEngine } from '../office/simulation/sfxEngine';

type TaskFilter = 'all' | 'active' | 'queued' | 'done' | 'failed';

const PRIORITY_OPTIONS: Array<{ value: TaskPriority; label: string; pill: string }> = [
  { value: 'low', label: 'Low', pill: 'bg-[#F3ECE4] text-[#7A6457]' },
  { value: 'normal', label: 'Normal', pill: 'bg-[#E6F6FF] text-[#126699]' },
  { value: 'high', label: 'High', pill: 'bg-[#FFF0D6] text-[#B85708]' },
  { value: 'urgent', label: 'Urgent', pill: 'bg-[#FFE2E9] text-[#BE1D3D]' },
];

const STATUS_META: Record<
  TaskStatus,
  { label: string; pillClass: string; icon: typeof Clock }
> = {
  queued: {
    label: 'Queued',
    pillClass: 'bg-amber-100 text-amber-800',
    icon: Clock,
  },
  in_progress: {
    label: 'Working',
    pillClass: 'bg-sky-100 text-sky-800',
    icon: Loader2,
  },
  completed: {
    label: 'Done',
    pillClass: 'bg-emerald-100 text-emerald-800',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Failed',
    pillClass: 'bg-rose-100 text-rose-800',
    icon: AlertCircle,
  },
  cancelled: {
    label: 'Cancelled',
    pillClass: 'bg-stone-200 text-stone-600',
    icon: XCircle,
  },
};

function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildDeliverableMarkdown(task: Task, assigneeName: string | null): string {
  const lines = [
    `# ${task.title}`,
    '',
    `- **Status:** ${task.status}`,
    `- **Priority:** ${task.priority}`,
    `- **Employee:** ${assigneeName ?? 'Unassigned'}`,
    `- **Created:** ${task.createdAt}`,
  ];
  if (task.completedAt) {
    lines.push(`- **Completed:** ${task.completedAt}`);
  }
  if (task.description) {
    lines.push('', '## Brief', '', task.description);
  }
  if (task.outputSummary) {
    lines.push('', '## Summary', '', task.outputSummary);
  }
  if (task.outputDetail) {
    lines.push('', '## Deliverable', '', task.outputDetail);
  }
  lines.push('');
  return lines.join('\n');
}

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || 'willow-deliverable'}.md`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for non-HTTPS LAN / Tailscale HTTP contexts
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Cute Adopt-Me-styled Tasks & Dispatch modal:
 * - View queued, active, completed, and failed tasks with live progress bars & output viewer
 * - Copy or download deliverables (.md) and 1-click Retry on failed/cancelled tasks
 * - Dispatch new tasks directly to a Floor 2 department or specific real AI employee
 * - Explicit CEO Approval Gate (Approve / Reject) for Hermes or gated Floor 2 tasks
 */
export function TasksModal() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const tasksModalTab = useOfficeStore((s) => s.tasksModalTab);
  const setTasksModalTab = useOfficeStore((s) => s.setTasksModalTab);
  const taskDraftTargetAgentId = useOfficeStore((s) => s.taskDraftTargetAgentId);
  const taskDraftDepartmentId = useOfficeStore((s) => s.taskDraftDepartmentId);
  const tasks = useOfficeStore((s) => s.tasks);
  const agents = useOfficeStore((s) => s.agents);
  const departments = useOfficeStore((s) => s.departments);
  const workstations = useOfficeStore((s) => s.workstations);
  const backendStatus = useOfficeStore((s) => s.backendStatus);
  const reconnectBackend = useOfficeStore((s) => s.reconnectBackend);
  const createTask = useOfficeStore((s) => s.createTask);
  const assignTask = useOfficeStore((s) => s.assignTask);
  const reviewTaskApproval = useOfficeStore((s) => s.reviewTaskApproval);
  const retryTask = useOfficeStore((s) => s.retryTask);
  const cancelTask = useOfficeStore((s) => s.cancelTask);
  const pushToast = useOfficeStore((s) => s.pushToast);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const focusCameraOn = useOfficeStore((s) => s.focusCameraOn);

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Dispatch form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [departmentId, setDepartmentId] = useState<DepartmentId | ''>('research');
  const [assignedAgentId, setAssignedAgentId] = useState<string>('');
  const [capabilitiesText, setCapabilitiesText] = useState('');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvalBusyId, setApprovalBusyId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  // Sync draft target when opened from an agent's Inspector card
  useEffect(() => {
    if (activeDrawer !== 'tasks') return;
    if (taskDraftTargetAgentId) {
      setAssignedAgentId(taskDraftTargetAgentId);
    }
    if (taskDraftDepartmentId) {
      setDepartmentId(taskDraftDepartmentId);
    }
  }, [activeDrawer, taskDraftTargetAgentId, taskDraftDepartmentId]);

  if (activeDrawer !== 'tasks') return null;

  const isLiveBackend = backendStatus === 'live' || backendStatus === 'reconnecting';
  const realAgents = agents.filter((a) => !a.isSimulated);
  const selectedAssignee = realAgents.find((a) => a.id === assignedAgentId) ?? null;
  const isHermesSelected = selectedAssignee?.runtimeType === 'hermes';
  const isSelectedControlledHermes =
    isHermesSelected && selectedAssignee?.metadata?.bridgeMode === 'controlled_execution';
  const isSelectedReadOnlyHermes = isHermesSelected && !isSelectedControlledHermes;
  const hasRealExecutiveAgent = realAgents.some((a) => a.departmentId === 'executive');
  const dispatchDepartments = departments.filter(
    (d) =>
      FLOOR2_DEPARTMENT_IDS.includes(d.id) ||
      (hasRealExecutiveAgent && d.id === 'executive'),
  );

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'all') return true;
    if (filter === 'active') return task.status === 'in_progress';
    if (filter === 'queued') return task.status === 'queued';
    if (filter === 'done') return task.status === 'completed';
    return task.status === 'failed' || task.status === 'cancelled';
  });

  const zoomToAgent = (agentId: string) => {
    const idx = agents.findIndex((a) => a.id === agentId);
    const agent = agents[idx];
    if (!agent) return;
    setInteractionMode('management');
    const pose = getLiveAgentPose(agent, workstations, Math.max(0, idx));
    setActiveFloorView(pose.floor);
    const portrait = computeAgentPortraitCamera(pose);
    focusCameraOn(portrait.position, portrait.lookAt);
    selectAgent(agent.id, false);
    setActiveDrawer('none', true);
  };

  const handleReconnect = async () => {
    setReconnecting(true);
    await reconnectBackend();
    setReconnecting(false);
  };

  const handleAssigneeSelect = (nextAgentId: string) => {
    setAssignedAgentId(nextAgentId);
    if (nextAgentId) {
      const target = realAgents.find((a) => a.id === nextAgentId);
      if (target) {
        setDepartmentId(target.departmentId);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Please enter a short title for this task.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const caps = capabilitiesText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const created = await createTask({
        title: trimmedTitle,
        description: description.trim(),
        priority,
        departmentId: departmentId || null,
        assignedAgentId: assignedAgentId || null,
        requiredCapabilities: caps,
        requiresApproval: requiresApproval || isHermesSelected,
      });
      setTitle('');
      setDescription('');
      setCapabilitiesText('');
      setPriority('normal');
      setRequiresApproval(false);
      setExpandedTaskId(created.id);
      setTasksModalTab('queue');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignChange = async (task: Task, nextAgentId: string) => {
    try {
      await assignTask(task.id, nextAgentId || null);
    } catch {
      // ignore transient errors; backend WS / next refresh stays truthful
    }
  };

  const handleApprovalDecision = async (task: Task, decision: 'approve' | 'reject') => {
    setApprovalBusyId(task.id);
    try {
      await reviewTaskApproval(task.id, decision);
    } catch {
      // ignore transient error
    } finally {
      setApprovalBusyId(null);
    }
  };

  const handleRetry = async (task: Task) => {
    setRetryingId(task.id);
    try {
      await retryTask(task.id);
      setExpandedTaskId(task.id);
    } catch {
      // ignore transient error
    } finally {
      setRetryingId(null);
    }
  };

  const handleCancel = async (task: Task) => {
    try {
      await cancelTask(task.id);
    } catch {
      // ignore
    }
  };

  const handleCopyDeliverable = async (task: Task) => {
    const text = task.outputDetail || task.outputSummary || '';
    if (!text) return;
    const ok = await copyTextSafe(text);
    if (ok) {
      sfxEngine.playUiClick();
      setCopiedTaskId(task.id);
      window.setTimeout(() => {
        setCopiedTaskId((curr) => (curr === task.id ? null : curr));
      }, 2000);
    }
  };

  const handleDownloadDeliverable = (task: Task, assigneeName: string | null) => {
    const md = buildDeliverableMarkdown(task, assigneeName);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const filename = slugifyFilename(task.title);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    sfxEngine.playUiPopOpen();
    pushToast({
      tone: 'mint',
      title: 'Deliverable Saved!',
      message: `Downloaded ${filename}`,
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4 pb-6 pt-16">
      <section className="animate-game-pop pointer-events-auto relative w-full max-w-[540px]">
        {/* Playful tilted berry-violet candy backing */}
        <div className="game-backing bg-gradient-to-br from-[#B58CFF] to-[#8C57FF]" />

        <div className="game-panel game-panel-berry flex max-h-[80vh] flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#F2E9FF] to-[#E6D6FF] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-gradient-to-b from-[#B085FF] to-[#8C57FF] text-white shadow-[0_2.5px_0_#6534CF]">
                <ClipboardList className="h-4.5 w-4.5" strokeWidth={2.5} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-base font-bold tracking-wide text-[#5323B8]">
                    TASKS &amp; DISPATCH
                  </h2>
                  {isLiveBackend ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-700">
                      <Wifi className="h-2.5 w-2.5" />
                      LIVE
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-700">
                      <FlaskConical className="h-2.5 w-2.5" />
                      SIM
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold text-[#6F4EA8]">
                  {isLiveBackend
                    ? `${realAgents.length} real AI employee${realAgents.length === 1 ? '' : 's'} connected in HQ`
                    : 'Offline fallback — start FastAPI backend to dispatch real tasks'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close tasks panel"
              className="game-btn game-btn-red h-8.5 w-8.5 p-0"
            >
              <X className="h-4.5 w-4.5" strokeWidth={3} />
            </button>
          </div>

          {/* Pill Tab Switcher */}
          <div className="flex gap-2 border-b-2 border-[#EFE5FF] bg-[#FAF6FF] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => {
                if (tasksModalTab !== 'queue') sfxEngine.playUiClick();
                setTasksModalTab('queue');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tasksModalTab === 'queue' ? 'game-btn-berry' : 'game-btn-cream'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Task Queue ({tasks.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (tasksModalTab !== 'new') sfxEngine.playUiClick();
                setTasksModalTab('new');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tasksModalTab === 'new' ? 'game-btn-mint' : 'game-btn-cream'
              }`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
              Dispatch Task
            </button>
          </div>

          {/* Body */}
          {tasksModalTab === 'queue' ? (
            <div className="bg-[#FFFDF9] p-3">
              {/* Filter Chips */}
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['active', 'Working'],
                    ['queued', 'Queued'],
                    ['done', 'Done'],
                    ['failed', 'Failed'],
                  ] as Array<[TaskFilter, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      sfxEngine.playUiClick();
                      setFilter(key);
                    }}
                    className={`game-btn px-2.5 py-1 text-[11px] ${
                      filter === key ? 'game-btn-honey' : 'game-btn-cream'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="game-scroll h-[330px] space-y-2.5 overflow-y-auto pr-1">
                {filteredTasks.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E5D7FF] bg-[#FAF6FF] p-6 text-center">
                    <Sparkles className="h-7 w-7 text-[#9B6BFF]" />
                    <p className="mt-2 font-display text-sm font-bold text-[#5323B8]">
                      No tasks in this view yet
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#7A6457]">
                      {isLiveBackend
                        ? 'Dispatch a task and any matching Floor 2 AI worker will claim it and start typing!'
                        : 'Start the FastAPI backend on port 8000 to queue live AI tasks.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTasksModalTab('new')}
                      className="game-btn game-btn-mint mt-3 px-3.5 py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create First Task
                    </button>
                  </div>
                ) : (
                  filteredTasks.map((task) => {
                    const meta = STATUS_META[task.status];
                    const StatusIcon = meta.icon;
                    const prio =
                      PRIORITY_OPTIONS.find((p) => p.value === task.priority) ??
                      PRIORITY_OPTIONS[1];
                    const assignee = agents.find((a) => a.id === task.assignedAgentId);
                    const dept = departments.find((d) => d.id === task.departmentId);
                    const isExpanded = expandedTaskId === task.id;
                    const pct = task.progressPercent ?? 0;

                    return (
                      <div
                        key={task.id}
                        className="rounded-2xl border-2 border-[#EDE2FF] bg-white p-3 shadow-[0_3px_0_#E8DBFF]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-display text-[10px] font-bold ${meta.pillClass}`}
                              >
                                <StatusIcon
                                  className={`h-3 w-3 ${
                                    task.status === 'in_progress' ? 'animate-spin' : ''
                                  }`}
                                />
                                {meta.label}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-display text-[10px] font-bold uppercase ${prio.pill}`}
                              >
                                {prio.label}
                              </span>
                              {task.isSimulated && (
                                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-700">
                                  SIM
                                </span>
                              )}
                              {dept && (
                                <span className="rounded-full bg-[#F6ECE1] px-2 py-0.5 text-[10px] font-extrabold text-[#7A6457]">
                                  {dept.name.split(' ')[0]}
                                </span>
                              )}
                              {task.requiresApproval && task.approvalState === 'pending' && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-800">
                                  <ShieldAlert className="h-3 w-3" />
                                  Needs Approval
                                </span>
                              )}
                              {task.requiresApproval && task.approvalState === 'approved' && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-700">
                                  <ShieldCheck className="h-3 w-3" />
                                  CEO Approved
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1.5 font-display text-sm font-bold leading-snug text-[#3D2C24]">
                              {task.title}
                            </h3>

                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#8A7465]">
                              {assignee ? (
                                <button
                                  type="button"
                                  onClick={() => zoomToAgent(assignee.id)}
                                  className="cursor-pointer text-[#1687CC] hover:underline"
                                >
                                  Assigned: {assignee.displayName.replace('HQ Staff — ', '')} →
                                </button>
                              ) : (
                                <span>Unassigned (open for matching worker)</span>
                              )}
                              <span>Created {formatShortTime(task.createdAt)}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              sfxEngine.playUiClick();
                              setExpandedTaskId(isExpanded ? null : task.id);
                            }}
                            aria-label={isExpanded ? 'Collapse task details' : 'Expand task details'}
                            className="game-btn game-btn-cream h-7.5 w-7.5 shrink-0 p-0"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {/* Inline CEO Approval Gate Bar (shows even while collapsed!) */}
                        {isLiveBackend &&
                          !task.isSimulated &&
                          task.status === 'queued' &&
                          task.requiresApproval &&
                          task.approvalState === 'pending' && (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 px-2.5 py-2">
                              <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                Held for CEO approval before running
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={approvalBusyId === task.id}
                                  onClick={() => void handleApprovalDecision(task, 'approve')}
                                  className="game-btn game-btn-mint px-2.5 py-1 text-[11px]"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={approvalBusyId === task.id}
                                  onClick={() => void handleApprovalDecision(task, 'reject')}
                                  className="game-btn game-btn-red px-2.5 py-1 text-[11px]"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </div>
                            </div>
                          )}

                        {/* Inline Retry Bar for failed or cancelled real tasks */}
                        {isLiveBackend &&
                          !task.isSimulated &&
                          (task.status === 'failed' || task.status === 'cancelled') && (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#FFE3B8] bg-[#FFF8EB] px-2.5 py-1.5">
                              <span className="text-[11px] font-bold text-[#9A5306]">
                                {task.status === 'failed'
                                  ? 'Task failed — requeue to try again?'
                                  : 'Cancelled — requeue anytime'}
                              </span>
                              <button
                                type="button"
                                disabled={retryingId === task.id}
                                onClick={() => void handleRetry(task)}
                                className="game-btn game-btn-honey px-2.5 py-1 text-[11px]"
                              >
                                <RotateCcw
                                  className={`h-3 w-3 ${retryingId === task.id ? 'animate-spin' : ''}`}
                                />
                                Retry
                              </button>
                            </div>
                          )}

                        {/* Live Progress Bar for in-progress tasks */}
                        {task.status === 'in_progress' && (
                          <div className="mt-2">
                            <div className="mb-1 flex justify-between text-[10px] font-extrabold text-[#126699]">
                              <span>Progress</span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6F6FF]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#52C6FF] to-[#24BD66] transition-all duration-300"
                                style={{ width: `${Math.max(6, Math.min(100, pct))}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Compact Output / Error Preview */}
                        {task.outputSummary && !isExpanded && (
                          <p className="mt-2 line-clamp-2 rounded-xl bg-[#ECFDF3] px-2.5 py-1.5 text-[11px] font-bold text-[#146B3A]">
                            {task.outputSummary}
                          </p>
                        )}
                        {task.errorMessage && !isExpanded && (
                          <p className="mt-2 line-clamp-2 rounded-xl bg-[#FFF0F3] px-2.5 py-1.5 text-[11px] font-bold text-[#BE1D3D]">
                            Error: {task.errorMessage}
                          </p>
                        )}

                        {/* Expanded Output / Actions Drawer */}
                        {isExpanded && (
                          <div className="mt-2.5 space-y-2.5 border-t-2 border-[#F5EEFF] pt-2.5 text-xs">
                            {task.description && (
                              <p className="font-semibold leading-relaxed text-[#5C493E]">
                                {task.description}
                              </p>
                            )}

                            {task.outputSummary && (
                              <div className="rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] p-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-display text-[10px] font-bold uppercase text-[#147A40]">
                                    Output Summary
                                  </span>
                                  {!task.outputDetail && (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => void handleCopyDeliverable(task)}
                                        className="game-btn game-btn-cream px-2 py-0.5 text-[10px]"
                                      >
                                        {copiedTaskId === task.id ? (
                                          <Check className="h-3 w-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="h-3 w-3" />
                                        )}
                                        {copiedTaskId === task.id ? 'Copied!' : 'Copy'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDownloadDeliverable(
                                            task,
                                            assignee?.displayName ?? null,
                                          )
                                        }
                                        className="game-btn game-btn-mint px-2 py-0.5 text-[10px]"
                                      >
                                        <Download className="h-3 w-3" />
                                        .md
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs font-bold text-[#146B3A]">
                                  {task.outputSummary}
                                </p>
                              </div>
                            )}

                            {task.outputDetail && (
                              <div className="rounded-2xl border-2 border-[#EDE2FF] bg-[#FAF6FF] p-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-display text-[10px] font-bold uppercase text-[#6F4EA8]">
                                    Full Deliverable Output
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyDeliverable(task)}
                                      className="game-btn game-btn-cream px-2 py-0.5 text-[10px]"
                                    >
                                      {copiedTaskId === task.id ? (
                                        <Check className="h-3 w-3 text-emerald-600" />
                                      ) : (
                                        <Copy className="h-3 w-3" />
                                      )}
                                      {copiedTaskId === task.id ? 'Copied!' : 'Copy'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDownloadDeliverable(
                                          task,
                                          assignee?.displayName ?? null,
                                        )
                                      }
                                      className="game-btn game-btn-mint px-2 py-0.5 text-[10px]"
                                    >
                                      <Download className="h-3 w-3" />
                                      Download .md
                                    </button>
                                  </div>
                                </div>
                                <pre className="game-scroll mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] font-semibold leading-relaxed text-[#3D2C24]">
                                  {task.outputDetail}
                                </pre>
                              </div>
                            )}

                            {task.errorMessage && (
                              <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-2.5">
                                <div className="font-display text-[10px] font-bold uppercase text-rose-700">
                                  Error Log
                                </div>
                                <p className="mt-0.5 text-xs font-bold text-rose-800">
                                  {task.errorMessage}
                                </p>
                              </div>
                            )}

                            {isLiveBackend &&
                              !task.isSimulated &&
                              (task.status === 'queued' || task.status === 'in_progress') && (
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  {task.status === 'queued' && realAgents.length > 0 && (
                                    <select
                                      aria-label="Assign task to agent"
                                      value={task.assignedAgentId ?? ''}
                                      onChange={(e) =>
                                        void handleAssignChange(task, e.target.value)
                                      }
                                      className="game-input max-w-[220px] py-1 text-[11px]"
                                    >
                                      <option value="">Auto-route to department</option>
                                      {realAgents.map((a) => (
                                        <option key={a.id} value={a.id}>
                                          {a.displayName} ({a.status})
                                        </option>
                                      ))}
                                    </select>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => void handleCancel(task)}
                                    className="game-btn game-btn-red ml-auto px-2.5 py-1 text-[11px]"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Cancel Task
                                  </button>
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* Dispatch New Task Form */
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="game-scroll space-y-3 overflow-y-auto bg-[#FFFDF9] p-4"
            >
              {!isLiveBackend && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-2.5 text-xs font-bold text-amber-800">
                  <span>Backend offline — reconnect to dispatch live AI tasks.</span>
                  <button
                    type="button"
                    disabled={reconnecting}
                    onClick={() => void handleReconnect()}
                    className="game-btn game-btn-honey shrink-0 px-2.5 py-1 text-[11px]"
                  >
                    <RefreshCw className={`h-3 w-3 ${reconnecting ? 'animate-spin' : ''}`} />
                    Retry
                  </button>
                </div>
              )}

              <div>
                <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Research Q4 Austin multifamily listings"
                  className="game-input"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                  Brief &amp; Instructions
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the deliverable, constraints, or expected format..."
                  className="game-input resize-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                  Priority
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRIORITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        sfxEngine.playUiClick();
                        setPriority(opt.value);
                      }}
                      className={`game-btn py-1.5 text-[11px] ${
                        priority === opt.value
                          ? opt.value === 'urgent'
                            ? 'game-btn-red'
                            : opt.value === 'high'
                              ? 'game-btn-honey'
                              : opt.value === 'normal'
                                ? 'game-btn-sky'
                                : 'game-btn-mint'
                          : 'game-btn-cream'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value as DepartmentId | '')}
                    className="game-input"
                  >
                    <option value="">Any Department</option>
                    {dispatchDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                    Assign Employee (Optional)
                  </label>
                  <select
                    value={assignedAgentId}
                    onChange={(e) => handleAssigneeSelect(e.target.value)}
                    className="game-input"
                  >
                    <option value="">Auto-claim by worker</option>
                    {realAgents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.displayName} ({a.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isSelectedControlledHermes && (
                <div className="rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] px-3 py-2 text-[11px] font-bold text-[#146B3A]">
                  <strong>{selectedAssignee?.displayName}</strong> has{' '}
                  <strong>Controlled Execution</strong> enabled! After you dispatch, click{' '}
                  <strong>Approve</strong> in the Task Queue to send it to your local Hermes profile.
                </div>
              )}

              {isSelectedReadOnlyHermes && (
                <div className="rounded-2xl border-2 border-[#B7ECE4] bg-[#ECFDFA] px-3 py-2 text-[11px] font-bold text-[#0F6960]">
                  {selectedAssignee?.displayName} is in <strong>Read-Only mode</strong> (0 API
                  tokens) — tasks stay queued for reference. To dispatch executable tasks to Hermes,
                  use your second profile (<strong>Tech Buddy</strong>) or a Floor 2 AI worker.
                </div>
              )}

              {selectedAssignee && selectedAssignee.status === 'paused' && (
                <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
                  <strong>{selectedAssignee.displayName}</strong> is currently{' '}
                  <strong>Paused</strong> (on break) — this task will stay queued until you click{' '}
                  <strong>Resume</strong> on their inspector card.
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] px-3 py-2 text-xs font-bold text-[#5C493E]">
                <input
                  type="checkbox"
                  checked={requiresApproval || isHermesSelected}
                  disabled={isHermesSelected}
                  onChange={(e) => setRequiresApproval(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#8C57FF]"
                />
                <span>
                  Require explicit <strong>CEO Approval</strong> before any worker can claim this
                  task{isHermesSelected ? ' (always required for Hermes)' : ''}
                </span>
              </label>

              <div>
                <label className="mb-1 block font-display text-xs font-bold text-[#5C493E]">
                  Required Capabilities (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={capabilitiesText}
                  onChange={(e) => setCapabilitiesText(e.target.value)}
                  placeholder="e.g. research, python, writing"
                  className="game-input"
                />
              </div>

              {formError && (
                <div className="rounded-xl border-2 border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTasksModalTab('queue')}
                  className="game-btn game-btn-cream px-3.5 py-2 text-xs"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!isLiveBackend || submitting}
                  className="game-btn game-btn-berry px-4 py-2 text-xs"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Dispatch Task
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
