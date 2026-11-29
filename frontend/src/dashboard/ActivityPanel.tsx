import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Camera,
  CheckCircle2,
  FlaskConical,
  Info,
  Loader2,
  Plus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  FLOOR2_DEPARTMENT_IDS,
  type Agent,
  type DepartmentId,
  type RuntimeType,
} from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';
import {
  computeAgentPortraitCamera,
  getAppearanceForAgent,
} from '../office/characters/characterTypes';
import {
  getLiveAgentPose,
  getLiveSimState,
} from '../office/simulation/officeSimulation';
import { sfxEngine } from '../office/simulation/sfxEngine';

const PROVIDER_ENV_VARS: Record<string, string> = {
  gemini: 'GOOGLE_API_KEY',
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
};

function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function AgentRow({
  agent,
  workstationFloor,
  onZoom,
  onInspect,
}: {
  agent: Agent;
  workstationFloor: number | null;
  onZoom: (agentId: string) => void;
  onInspect: (agentId: string) => void;
}) {
  const appearance = getAppearanceForAgent(agent);
  const live = getLiveSimState(agent.id);
  const shortName = agent.displayName.replace('HQ Staff — ', '');
  const initials =
    agent.id === 'agent-receptionist-01'
      ? 'WR'
      : agent.id === 'agent-pa-01'
        ? 'PA'
        : agent.id === 'hermes-daily-buddy'
          ? 'DB'
          : agent.id === 'hermes-tech-buddy'
            ? 'TB'
            : shortName.slice(0, 2).toUpperCase();
  const badgeBg =
    agent.id === 'agent-receptionist-01' ? '#14B3A1' : appearance.topColor;
  const fallbackFloor =
    workstationFloor ?? (agent.departmentId === 'executive' ? 2 : agent.isSimulated ? 0 : 1);
  const floorLabel = `F${(live?.floor ?? fallbackFloor) + 1}`;
  const isOfflineReal =
    !agent.isSimulated &&
    (agent.status === 'offline' || agent.connectionState === 'disconnected');
  const isPausedReal = !agent.isSimulated && !isOfflineReal && agent.status === 'paused';

  return (
    <div
      className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 bg-white p-2.5 ${
        !agent.isSimulated
          ? isOfflineReal
            ? 'border-slate-200 shadow-[0_3px_0_#E2E8F0]'
            : isPausedReal
              ? 'border-amber-200 shadow-[0_3px_0_#FDE68A]'
              : 'border-[#C5F3DA] shadow-[0_3px_0_#D8F7E5]'
          : 'border-[#F5E4EC] shadow-[0_3px_0_#F2D9E5]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-white font-display text-sm font-bold text-white shadow ${
            isOfflineReal ? 'opacity-55 grayscale' : ''
          }`}
          style={{ backgroundColor: badgeBg }}
        >
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate font-display text-xs font-bold text-[#3D2C24]">
              {shortName}
            </span>
            <span className="rounded-md bg-[#F6ECE1] px-1.5 py-0.5 font-display text-[9px] font-bold text-[#7A6457]">
              {floorLabel}
            </span>
            {agent.isSimulated ? (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-700">
                SIM
              </span>
            ) : isOfflineReal ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-200 px-1.5 py-0.5 font-display text-[9px] font-bold text-slate-600">
                <WifiOff className="h-2.5 w-2.5" />
                OFFLINE
              </span>
            ) : isPausedReal ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-800">
                PAUSED
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 font-display text-[9px] font-bold text-emerald-700">
                <Wifi className="h-2.5 w-2.5" />
                {agent.modelProvider ? agent.modelProvider.toUpperCase() : 'LIVE'}
              </span>
            )}
          </div>
          <p className="truncate text-[11px] font-bold text-[#8A7465]">
            {live?.activityLabel ?? agent.observableActivity ?? agent.status}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onZoom(agent.id)}
          className="game-btn game-btn-sky px-2.5 py-1.5 text-[11px]"
        >
          <Camera className="h-3.5 w-3.5" />
          Zoom
        </button>
        <button
          type="button"
          onClick={() => onInspect(agent.id)}
          title="Open full staff card"
          className="game-btn game-btn-honey px-2 py-1.5 text-[11px]"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Cute Adopt-Me-inspired Staff, AI Roster, Register Agent & Activity Modal:
 * Clearly separates live backend AI employees (`isSimulated: false`) from
 * ambient simulated HQ staff (`isSimulated: true`).
 */
const QUICK_DEMO_PRESETS: Array<{
  id: string;
  shortLabel: string;
  displayName: string;
  role: string;
  departmentId: DepartmentId;
  capabilities: string[];
}> = [
  {
    id: 'demo-ui-nova',
    shortLabel: 'Nova · Research',
    displayName: 'Nova Demo Researcher',
    role: 'Research & Intelligence Analyst',
    departmentId: 'research',
    capabilities: ['research', 'analysis', 'citations'],
  },
  {
    id: 'demo-ui-clara',
    shortLabel: 'Clara · Dev',
    displayName: 'Clara Demo Engineer',
    role: 'Full-Stack Developer',
    departmentId: 'development',
    capabilities: ['python', 'typescript', 'debugging'],
  },
  {
    id: 'demo-ui-luna',
    shortLabel: 'Luna · Content',
    displayName: 'Luna Demo Creator',
    role: 'Content & Brand Strategist',
    departmentId: 'content',
    capabilities: ['writing', 'content', 'social'],
  },
];

export function ActivityPanel() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const recentEvents = useOfficeStore((s) => s.recentEvents);
  const agents = useOfficeStore((s) => s.agents);
  const departments = useOfficeStore((s) => s.departments);
  const workstations = useOfficeStore((s) => s.workstations);
  const backendStatus = useOfficeStore((s) => s.backendStatus);
  const backendHealth = useOfficeStore((s) => s.backendHealth);
  const refreshHealth = useOfficeStore((s) => s.refreshHealth);
  const staffRegisterOpen = useOfficeStore((s) => s.staffRegisterOpen);
  const setStaffRegisterOpen = useOfficeStore((s) => s.setStaffRegisterOpen);
  const registerDraftDepartmentId = useOfficeStore((s) => s.registerDraftDepartmentId);
  const registerDraftWorkstationId = useOfficeStore((s) => s.registerDraftWorkstationId);
  const registerAgent = useOfficeStore((s) => s.registerAgent);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const focusCameraOn = useOfficeStore((s) => s.focusCameraOn);

  const [tab, setTab] = useState<'staff' | 'feed' | 'register'>('staff');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('AI Department Specialist');
  const [departmentId, setDepartmentId] = useState<DepartmentId>('research');
  const [workstationId, setWorkstationId] = useState<string>('');
  const [runtimeType, setRuntimeType] = useState<RuntimeType>('python-worker');
  const [modelProvider, setModelProvider] = useState('local-demo');
  const [capabilities, setCapabilities] = useState('research, analysis');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeDrawer !== 'staff') return;
    if (staffRegisterOpen) {
      setTab('register');
      if (registerDraftDepartmentId) setDepartmentId(registerDraftDepartmentId);
      setWorkstationId(registerDraftWorkstationId ?? '');
      setStaffRegisterOpen(false);
    }
  }, [
    activeDrawer,
    staffRegisterOpen,
    registerDraftDepartmentId,
    registerDraftWorkstationId,
    setStaffRegisterOpen,
  ]);

  useEffect(() => {
    if (activeDrawer === 'staff' && tab === 'register') {
      void refreshHealth();
    }
  }, [activeDrawer, tab, refreshHealth]);

  if (activeDrawer !== 'staff') return null;

  const isLiveBackend = backendStatus === 'live' || backendStatus === 'reconnecting';
  const configuredProviders = backendHealth?.configuredProviders ?? { 'local-demo': true };
  const realAgents = agents.filter((a) => !a.isSimulated);
  const simulatedAgents = agents.filter((a) => a.isSimulated);
  const floor2Departments = departments.filter((d) =>
    FLOOR2_DEPARTMENT_IDS.includes(d.id),
  );
  const availableDesksInDept = workstations.filter(
    (ws) => ws.departmentId === departmentId && ws.floor === 1 && !ws.assignedAgentId,
  );

  const zoomToAgent = (agentId: string, expandDetails = false) => {
    const idx = agents.findIndex((a) => a.id === agentId);
    const agent = agents[idx];
    if (!agent) return;
    setInteractionMode('management');
    const pose = getLiveAgentPose(agent, workstations, Math.max(0, idx));
    setActiveFloorView(pose.floor);
    const portrait = computeAgentPortraitCamera(pose);
    focusCameraOn(portrait.position, portrait.lookAt);
    selectAgent(agent.id, expandDetails);
    setActiveDrawer('none', true);
  };

  const focusSpawnedAgent = (registeredId: string, registeredWorkstationId: string | null) => {
    const assignedWs = registeredWorkstationId
      ? workstations.find((w) => w.id === registeredWorkstationId)
      : null;
    setInteractionMode('management');
    setActiveFloorView(assignedWs ? assignedWs.floor : 1);
    selectAgent(registeredId, false);
  };

  const handleQuickSpawnDemo = async (preset: (typeof QUICK_DEMO_PRESETS)[number]) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const registered = await registerAgent({
        id: preset.id,
        displayName: preset.displayName,
        role: preset.role,
        departmentId: preset.departmentId,
        autoAssignWorkstation: true,
        runtimeType: 'python-worker',
        modelProvider: 'local-demo',
        modelId: 'demo-v1',
        capabilities: preset.capabilities,
        metadata: { managedDemo: true },
      });
      setTab('staff');
      setActiveDrawer('none', true);
      focusSpawnedAgent(registered.id, registered.workstationId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to spawn demo employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProviderKey = modelProvider.trim().toLowerCase();
  const selectedProviderEnvVar = PROVIDER_ENV_VARS[selectedProviderKey] ?? null;
  const isRealManagedCandidate =
    runtimeType === 'python-worker' && Boolean(selectedProviderEnvVar);
  const isSelectedProviderReady =
    selectedProviderKey === 'local-demo' ||
    !selectedProviderEnvVar ||
    Boolean(configuredProviders[selectedProviderKey]);
  const missingKeyBlocked =
    isRealManagedCandidate && Boolean(backendHealth) && !isSelectedProviderReady;

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setErrorMsg('Please give your AI employee a display name.');
      return;
    }
    if (missingKeyBlocked && selectedProviderEnvVar) {
      setErrorMsg(
        `Add ${selectedProviderEnvVar} to ~/willow-hq/backend/.env and restart willow-hq.service first (or switch to local-demo).`,
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const provider = modelProvider.trim() || null;
      const isManagedDemo = provider === 'local-demo';
      const isManagedReal =
        runtimeType === 'python-worker' &&
        Boolean(provider && PROVIDER_ENV_VARS[provider.toLowerCase()]);
      const registered = await registerAgent({
        displayName: trimmed,
        role: role.trim() || 'AI Specialist',
        departmentId,
        workstationId: workstationId || null,
        autoAssignWorkstation: !workstationId,
        runtimeType,
        modelProvider: provider,
        modelId: isManagedDemo ? 'demo-v1' : null,
        capabilities: capabilities
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        metadata: isManagedDemo
          ? { managedDemo: true }
          : isManagedReal
            ? { managedWorker: true }
            : undefined,
      });
      setDisplayName('');
      setWorkstationId('');
      setTab('staff');
      setActiveDrawer('none', true);
      focusSpawnedAgent(registered.id, registered.workstationId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to register agent.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
      <section className="animate-game-pop pointer-events-auto relative w-full max-w-[490px]">
        {/* Playful tilted coral-pink candy backing plate */}
        <div className="game-backing bg-gradient-to-br from-[#FF85B3] to-[#FF5C8A]" />

        <div className="game-panel game-panel-pink overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFE5F0] to-[#FFD4E6] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-[#FF7AA5] to-[#FF5488] text-white shadow-[0_2.5px_0_#C93262]">
                <Users className="h-4.5 w-4.5" strokeWidth={2.5} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-base font-bold tracking-wide text-[#A81E52]">
                    HQ STAFF &amp; AI
                  </h2>
                  {isLiveBackend ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-700">
                      <Wifi className="h-2.5 w-2.5" />
                      Live Backend
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-700">
                      <FlaskConical className="h-2.5 w-2.5" />
                      Simulated
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold text-[#9C526D]">
                  {realAgents.length > 0
                    ? `${realAgents.length} live AI employee${realAgents.length === 1 ? '' : 's'} in HQ · ${simulatedAgents.length} ambient HQ staff`
                    : 'Registered AI teams spawn into Floor 2 desks & Daily Buddy takes F3 PA'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close staff menu"
              className="game-btn game-btn-red h-8.5 w-8.5 p-0"
            >
              <X className="h-4.5 w-4.5" strokeWidth={3} />
            </button>
          </div>

          {/* Cute Pill Tab Switcher */}
          <div className="flex gap-2 border-b-2 border-[#FCE3EE] bg-[#FFF8FB] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => {
                if (tab !== 'staff') sfxEngine.playUiClick();
                setTab('staff');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tab === 'staff' ? 'game-btn-coral' : 'game-btn-cream'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Roster ({agents.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab !== 'feed') sfxEngine.playUiClick();
                setTab('feed');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tab === 'feed' ? 'game-btn-sky' : 'game-btn-cream'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Feed
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab !== 'register') sfxEngine.playUiClick();
                setTab('register');
              }}
              className={`game-btn px-3 py-1.5 text-xs ${
                tab === 'register' ? 'game-btn-mint' : 'game-btn-cream'
              }`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
              Add AI
            </button>
          </div>

          {/* Tab Content */}
          <div className="game-scroll h-[330px] overflow-y-auto bg-[#FFFDF9] p-3">
            {tab === 'staff' ? (
              <div className="space-y-3">
                {/* Real Live AI Employees Section */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between px-1">
                    <span className="flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wide text-[#147A40]">
                      <Bot className="h-3.5 w-3.5" />
                      Live AI Employees ({realAgents.length})
                    </span>
                    {isLiveBackend && (
                      <button
                        type="button"
                        onClick={() => setTab('register')}
                        className="cursor-pointer font-display text-[11px] font-bold text-[#1687CC] hover:underline"
                      >
                        + Register
                      </button>
                    )}
                  </div>
                  {realAgents.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-[#C5F3DA] bg-[#F2FFF7] p-3 text-center text-[11px] font-bold text-[#1A7342]">
                      {isLiveBackend
                        ? 'Floor 2 has 16 starter desks ready (plus F3 PA for Daily Buddy) — start a worker or click Add AI!'
                        : 'Backend offline — start FastAPI to register live Hermes, Gemini, ChatGPT, or Claude workers.'}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {realAgents.map((agent) => {
                        const ws = agent.workstationId
                          ? workstations.find((w) => w.id === agent.workstationId) ?? null
                          : null;
                        return (
                          <AgentRow
                            key={agent.id}
                            agent={agent}
                            workstationFloor={ws ? ws.floor : null}
                            onZoom={(id) => zoomToAgent(id, false)}
                            onInspect={(id) => {
                              selectAgent(id, true);
                              setActiveDrawer('none');
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Ambient Simulated HQ Staff Section */}
                {simulatedAgents.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1 px-1 font-display text-[11px] font-bold uppercase tracking-wide text-amber-700">
                      <FlaskConical className="h-3 w-3" />
                      Ambient HQ Staff · Simulated ({simulatedAgents.length})
                    </div>
                    <div className="space-y-2">
                      {simulatedAgents.map((agent) => {
                        const ws = agent.workstationId
                          ? workstations.find((w) => w.id === agent.workstationId) ?? null
                          : null;
                        return (
                          <AgentRow
                            key={agent.id}
                            agent={agent}
                            workstationFloor={ws ? ws.floor : null}
                            onZoom={(id) => zoomToAgent(id, false)}
                            onInspect={(id) => {
                              selectAgent(id, true);
                              setActiveDrawer('none');
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : tab === 'feed' ? (
              recentEvents.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs font-bold text-[#8A7465]">
                  No live office events recorded yet.
                </div>
              ) : (
                <ul className="space-y-2">
                  {recentEvents.map((evt) => (
                    <li
                      key={evt.id}
                      className="rounded-2xl border-2 border-[#F2E6D8] bg-[#FFFBF5] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-[#9A8170]">
                        <div className="flex items-center gap-1.5">
                          <span className="uppercase tracking-wide text-[#D97706]">
                            {evt.type.replace('.', ' · ')}
                          </span>
                          {evt.isSimulated ? (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] text-amber-700">
                              SIM
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[9px] text-emerald-700">
                              LIVE
                            </span>
                          )}
                        </div>
                        <span>{formatEventTime(evt.timestamp)}</span>
                      </div>
                      <p className="mt-1 text-xs font-bold leading-snug text-[#3D2C24]">
                        {evt.summary}
                      </p>
                      {evt.agentId && (
                        <button
                          type="button"
                          onClick={() => zoomToAgent(evt.agentId!, false)}
                          className="mt-1.5 cursor-pointer font-display text-[11px] font-bold text-[#1687CC] hover:underline"
                        >
                          Find on floor →
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )
            ) : (
              /* Register AI Agent Form (zero API keys in browser!) */
              <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-2.5">
                {!isLiveBackend && (
                  <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-2.5 text-[11px] font-bold text-amber-800">
                    Connect to the FastAPI backend to register Floor 2 AI employees.
                  </div>
                )}

                {/* One-click Free Demo Employee Launcher (no terminal, 0 API keys!) */}
                <div className="rounded-2xl border-2 border-[#B7ECCB] bg-[#ECFDF3] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[11px] font-bold text-[#146B3A]">
                      Instant Free Demo Employees (No Terminal · 0 API Keys)
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] font-bold text-[#1A7342]">
                    Click once to spawn a live Floor 2 demo employee who claims &amp; completes tasks right away!
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_DEMO_PRESETS.map((preset) => {
                      const alreadyHere = realAgents.some((a) => a.id === preset.id);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={!isLiveBackend || submitting}
                          onClick={() =>
                            alreadyHere
                              ? zoomToAgent(preset.id, false)
                              : void handleQuickSpawnDemo(preset)
                          }
                          className={`game-btn px-2.5 py-1 text-[11px] ${
                            alreadyHere ? 'game-btn-sky' : 'game-btn-mint'
                          }`}
                        >
                          <Bot className="h-3 w-3" />
                          {alreadyHere ? `View ${preset.shortLabel}` : `+ ${preset.shortLabel}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Nova Demo Researcher"
                      className="game-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Role Title
                    </label>
                    <input
                      type="text"
                      required
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Research Analyst"
                      className="game-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Floor 2 Department
                    </label>
                    <select
                      value={departmentId}
                      onChange={(e) => {
                        setDepartmentId(e.target.value as DepartmentId);
                        setWorkstationId('');
                      }}
                      className="game-input"
                    >
                      {floor2Departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Desk Assignment
                    </label>
                    <select
                      value={workstationId}
                      onChange={(e) => setWorkstationId(e.target.value)}
                      className="game-input"
                    >
                      <option value="">Auto-assign open desk</option>
                      {availableDesksInDept.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.label.replace(' (Available)', '')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Runtime
                    </label>
                    <select
                      value={runtimeType}
                      onChange={(e) => setRuntimeType(e.target.value as RuntimeType)}
                      className="game-input"
                    >
                      <option value="python-worker">python-worker</option>
                      <option value="hermes">hermes</option>
                      <option value="custom">custom</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                      Model Provider
                    </label>
                    <select
                      value={modelProvider}
                      onChange={(e) => {
                        setModelProvider(e.target.value);
                        setErrorMsg(null);
                      }}
                      className="game-input"
                    >
                      <option value="local-demo">local-demo (Free Live Demo — Ready)</option>
                      <option value="gemini">
                        gemini — {configuredProviders.gemini ? 'Ready (.env ✓)' : 'Needs GOOGLE_API_KEY'}
                      </option>
                      <option value="openrouter">
                        openrouter —{' '}
                        {configuredProviders.openrouter ? 'Ready (.env ✓)' : 'Needs OPENROUTER_API_KEY'}
                      </option>
                      <option value="openai">
                        openai — {configuredProviders.openai ? 'Ready (.env ✓)' : 'Needs OPENAI_API_KEY'}
                      </option>
                      <option value="anthropic">
                        anthropic —{' '}
                        {configuredProviders.anthropic ? 'Ready (.env ✓)' : 'Needs ANTHROPIC_API_KEY'}
                      </option>
                      <option value="">Unassigned</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-display text-[11px] font-bold text-[#5C493E]">
                    Capabilities (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={capabilities}
                    onChange={(e) => setCapabilities(e.target.value)}
                    placeholder="research, python, writing"
                    className="game-input"
                  />
                </div>

                {runtimeType === 'hermes' ? (
                  <div className="rounded-xl border-2 border-[#B7ECE4] bg-[#ECFDFA] px-2.5 py-2 text-[10px] font-bold text-[#0F6960]">
                    Hermes employees (like Daily Buddy &amp; Tech Buddy) connect live via{' '}
                    <code>willow-hermes-bridge.service</code> and{' '}
                    <code>backend/hermes_profiles.json</code> — no browser API keys needed.
                  </div>
                ) : selectedProviderKey === 'local-demo' ? (
                  <div className="flex items-start gap-1.5 rounded-xl border-2 border-[#B7ECCB] bg-[#ECFDF3] px-2.5 py-1.5 text-[10px] font-bold text-[#146B3A]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D9A53]" />
                    <span>
                      Spawns a live zero-token demo employee inside Willow HQ immediately — ready to
                      claim &amp; finish tasks!
                    </span>
                  </div>
                ) : missingKeyBlocked && selectedProviderEnvVar ? (
                  <div className="flex items-start gap-1.5 rounded-xl border-2 border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] font-bold text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      <code>{selectedProviderEnvVar}</code> is not set in{' '}
                      <code>~/willow-hq/backend/.env</code> yet. Add it &amp; restart{' '}
                      <code>willow-hq.service</code> (or pick <strong>local-demo</strong> for
                      instant free testing).
                    </span>
                  </div>
                ) : isRealManagedCandidate && isSelectedProviderReady ? (
                  <div className="flex items-start gap-1.5 rounded-xl border-2 border-[#B7ECCB] bg-[#ECFDF3] px-2.5 py-2 text-[10px] font-bold text-[#146B3A]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D9A53]" />
                    <span>
                      <strong>Ready!</strong> Starts a live <strong>{selectedProviderKey}</strong>{' '}
                      employee right inside Willow HQ using <code>{selectedProviderEnvVar}</code>{' '}
                      from <code>backend/.env</code> — no extra terminal needed!
                    </span>
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-[#8A7465]">
                    API keys stay strictly in <code>backend/.env</code> — never entered in the
                    browser.
                  </p>
                )}

                {errorMsg && (
                  <div className="rounded-xl border-2 border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setTab('staff')}
                    className="game-btn game-btn-cream px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isLiveBackend || submitting || missingKeyBlocked}
                    className="game-btn game-btn-mint px-4 py-1.5 text-xs"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" />
                    )}
                    Spawn on Floor 2
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
