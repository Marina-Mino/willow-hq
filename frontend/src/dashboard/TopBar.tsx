import {
  Activity,
  Building2,
  Compass,
  Eye,
  FlaskConical,
  Users,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';

export function TopBar() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const agents = useOfficeStore((s) => s.agents);
  const selectedTarget = useOfficeStore((s) => s.selectedTarget);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const showActivityPanel = useOfficeStore((s) => s.showActivityPanel);
  const toggleActivityPanel = useOfficeStore((s) => s.toggleActivityPanel);
  const isSimulated = useOfficeStore((s) => s.isSimulated);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4">
      {/* Brand + truthful simulation badge */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/85 px-4 py-2.5 shadow-lg backdrop-blur-md">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-white">AI Office</h1>
            {isSimulated && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                <FlaskConical className="h-3 w-3" />
                Simulated Data
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Phase 1 Prototype · {agents.length} Simulated Employees
          </p>
        </div>
      </div>

      {/* Mode switcher */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-700/70 bg-slate-900/85 p-1.5 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setInteractionMode('management')}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            interactionMode === 'management'
              ? 'bg-sky-500 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Eye className="h-4 w-4" />
          Management Mode
        </button>
        <button
          type="button"
          onClick={() => setInteractionMode('exploration')}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            interactionMode === 'exploration'
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Compass className="h-4 w-4" />
          Exploration Mode
        </button>
      </div>

      {/* Quick employee chips + activity toggle */}
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/85 p-1.5 shadow-lg backdrop-blur-md">
        <div className="hidden items-center gap-1 pl-2 md:flex">
          <Users className="mr-1 h-3.5 w-3.5 text-slate-400" />
          {agents.map((agent) => {
            const active =
              selectedTarget?.type === 'agent' && selectedTarget.id === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => selectAgent(agent.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {agent.displayName}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleActivityPanel}
          className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
            showActivityPanel
              ? 'bg-slate-800 text-sky-300'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Activity
        </button>
      </div>
    </header>
  );
}
