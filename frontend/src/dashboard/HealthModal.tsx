import { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Radio,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';
import { sfxEngine } from '../office/simulation/sfxEngine';

const PROVIDER_META: Array<{
  id: string;
  label: string;
  envVar: string | null;
  note: string;
}> = [
  { id: 'local-demo', label: 'Free Local Demo', envVar: null, note: '0 keys · runs inside HQ' },
  { id: 'gemini', label: 'Google Gemini', envVar: 'GOOGLE_API_KEY', note: 'Google AI Studio' },
  { id: 'openrouter', label: 'OpenRouter', envVar: 'OPENROUTER_API_KEY', note: 'Multi-model router' },
  { id: 'openai', label: 'OpenAI (ChatGPT)', envVar: 'OPENAI_API_KEY', note: 'GPT models' },
  { id: 'anthropic', label: 'Anthropic (Claude)', envVar: 'ANTHROPIC_API_KEY', note: 'Claude models' },
];

/**
 * Cute Adopt-Me-styled HQ Health & AI Providers diagnostics card.
 * Opened by clicking the top-left LIVE status pill in TopBar.
 */
export function HealthModal() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const backendStatus = useOfficeStore((s) => s.backendStatus);
  const backendHealth = useOfficeStore((s) => s.backendHealth);
  const agents = useOfficeStore((s) => s.agents);
  const refreshHealth = useOfficeStore((s) => s.refreshHealth);
  const reconnectBackend = useOfficeStore((s) => s.reconnectBackend);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (activeDrawer !== 'health') return;
    void refreshHealth();
  }, [activeDrawer, refreshHealth]);

  if (activeDrawer !== 'health') return null;

  const isLive = backendStatus === 'live' || backendStatus === 'reconnecting';
  const hermesAgents = agents.filter((a) => !a.isSimulated && a.runtimeType === 'hermes');
  const providers = backendHealth?.configuredProviders ?? { 'local-demo': true };

  const handleRefresh = async () => {
    sfxEngine.playUiClick();
    setRefreshing(true);
    if (!isLive) {
      await reconnectBackend();
    } else {
      await refreshHealth();
    }
    setRefreshing(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4 pb-6 pt-16">
      <section className="animate-game-pop pointer-events-auto relative w-full max-w-[490px]">
        <div className="game-backing bg-gradient-to-br from-[#62DB99] to-[#24BD66]" />

        <div className="game-panel game-panel-sky flex max-h-[80vh] flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#E6FFF2] to-[#D6F5FF] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-gradient-to-b from-[#45DA85] to-[#24BD66] text-white shadow-[0_2.5px_0_#188E4B]">
                <Activity className="h-4.5 w-4.5" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-display text-base font-bold tracking-wide text-[#0F5E44]">
                  HQ HEALTH &amp; PROVIDERS
                </h2>
                <p className="text-[10px] font-bold text-[#3D7866]">
                  Live backend diagnostics, Hermes bridge &amp; ready AI providers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                title="Refresh HQ health"
                className="game-btn game-btn-cream h-8.5 px-2.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                aria-label="Close health panel"
                className="game-btn game-btn-red h-8.5 w-8.5 p-0"
              >
                <X className="h-4.5 w-4.5" strokeWidth={3} />
              </button>
            </div>
          </div>

          <div className="game-scroll space-y-3 overflow-y-auto bg-[#FFFDF9] p-4 text-xs">
            {/* Core Service Status Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border-2 border-[#D4F3E1] bg-[#F2FFF7] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#1A7342]">
                  {isLive ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  Backend
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[#146B3A]">
                  {isLive ? (backendHealth?.status === 'ok' ? 'Healthy' : 'Connected') : 'Offline'}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#D4EEFF] bg-[#F2FAFF] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#1673AC]">
                  <Database className="h-3 w-3" />
                  SQLite DB
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[#0F5E94]">
                  {backendHealth ? backendHealth.database.toUpperCase() : '—'}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#EFE5FF] bg-[#FAF6FF] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#6F4EA8]">
                  <Radio className="h-3 w-3" />
                  Live WS
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[#5323B8]">
                  {backendHealth ? `${backendHealth.websocketClients} client${backendHealth.websocketClients === 1 ? '' : 's'}` : '—'}
                </div>
              </div>
            </div>

            {backendHealth && (
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl border border-[#F0E2D0] bg-[#FFFBF4] p-2">
                  <div className="text-[9px] font-extrabold uppercase text-[#9A8170]">Online AI</div>
                  <div className="font-display text-sm font-bold text-[#1D9A53]">
                    {backendHealth.stats.connectedAgents}/{backendHealth.stats.totalAgents}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F0E2D0] bg-[#FFFBF4] p-2">
                  <div className="text-[9px] font-extrabold uppercase text-[#9A8170]">In-App Bots</div>
                  <div className="font-display text-sm font-bold text-[#126699]">
                    {backendHealth.managedWorkers}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F0E2D0] bg-[#FFFBF4] p-2">
                  <div className="text-[9px] font-extrabold uppercase text-[#9A8170]">Done Tasks</div>
                  <div className="font-display text-sm font-bold text-[#5323B8]">
                    {backendHealth.stats.completedTasks}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F0E2D0] bg-[#FFFBF4] p-2">
                  <div className="text-[9px] font-extrabold uppercase text-[#9A8170]">Open F2</div>
                  <div className="font-display text-sm font-bold text-[#B85708]">
                    {backendHealth.stats.availableFloor2Workstations} desks
                  </div>
                </div>
              </div>
            )}

            {/* Hermes Profiles Section */}
            <div className="rounded-2xl border-2 border-[#B7ECE4] bg-[#ECFDFA] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-display text-xs font-bold text-[#0F6960]">
                  <Bot className="h-3.5 w-3.5" />
                  Hermes Profiles ({hermesAgents.length})
                </span>
                <span className="text-[10px] font-extrabold text-[#167F74]">
                  CEO Approval Guardrail Active
                </span>
              </div>
              {hermesAgents.length === 0 ? (
                <p className="mt-1 text-[11px] font-bold text-[#167F74]">
                  No Hermes bridge connected yet. Start <code>willow-hermes-bridge.service</code> on
                  CachyOS to seat Daily Buddy (and optional Tech Buddy).
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {hermesAgents.map((h) => {
                    const execEnabled = h.metadata?.bridgeMode === 'controlled_execution';
                    const online = h.connectionState === 'connected' && h.status !== 'offline';
                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/90 px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs font-bold text-[#3D2C24]">
                            {h.displayName}
                          </div>
                          <div className="text-[10px] font-bold text-[#7A6457]">
                            {execEnabled
                              ? 'Controlled Execution (CEO Approve -> runs tasks!)'
                              : 'Read-Only Mirror (0 API tokens)'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 font-display text-[10px] font-bold ${
                            online
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {online ? h.status.toUpperCase() : 'OFFLINE'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Safe Provider Availability (Zero Keys Exposed!) */}
            <div className="rounded-2xl border-2 border-[#F0E2D0] bg-[#FFFBF4] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-display text-xs font-bold text-[#5C493E]">
                  <Cpu className="h-3.5 w-3.5 text-[#24A8F5]" />
                  Ready AI Providers (from <code>backend/.env</code>)
                </span>
                <ShieldCheck className="h-4 w-4 text-[#24BD66]" />
              </div>
              <div className="mt-2 space-y-1.5">
                {PROVIDER_META.map((prov) => {
                  const ready = Boolean(providers[prov.id]);
                  return (
                    <div
                      key={prov.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#F2E6D8] bg-white px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#3D2C24]">
                          {prov.label}
                        </div>
                        <div className="text-[10px] font-bold text-[#8A7465]">
                          {prov.envVar ? (
                            <>
                              Env: <code>{prov.envVar}</code> · {prov.note}
                            </>
                          ) : (
                            prov.note
                          )}
                        </div>
                      </div>
                      {ready ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          READY
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-800">
                          <XCircle className="h-3 w-3" />
                          NOT SET
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] font-bold text-[#8A7465]">
                Add any provider key to <code>~/willow-hq/backend/.env</code> and restart{' '}
                <code>willow-hq.service</code> to hire live AI employees directly inside{' '}
                <strong>STAFF → Add AI</strong>!
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
