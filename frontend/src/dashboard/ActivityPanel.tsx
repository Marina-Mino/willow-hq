import { Activity, X } from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';

function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function ActivityPanel() {
  const showActivityPanel = useOfficeStore((s) => s.showActivityPanel);
  const toggleActivityPanel = useOfficeStore((s) => s.toggleActivityPanel);
  const recentEvents = useOfficeStore((s) => s.recentEvents);
  const selectAgent = useOfficeStore((s) => s.selectAgent);

  if (!showActivityPanel) return null;

  return (
    <section className="fixed bottom-4 left-4 z-20 flex max-h-64 w-84 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/88 text-slate-100 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-400" />
          <span className="text-xs font-semibold text-white">Office Activity</span>
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
            Simulated
          </span>
        </div>
        <button
          type="button"
          onClick={toggleActivityPanel}
          className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Hide activity feed"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <ul className="divide-y divide-slate-800/80 overflow-y-auto px-3.5 py-1.5 text-[11px]">
        {recentEvents.map((evt) => (
          <li key={evt.id} className="py-2">
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span className="font-mono text-sky-300/90">{evt.type}</span>
              <span className="font-mono">{formatEventTime(evt.timestamp)}</span>
            </div>
            <p className="mt-0.5 leading-snug text-slate-200">{evt.summary}</p>
            {evt.agentId && (
              <button
                type="button"
                onClick={() => selectAgent(evt.agentId!)}
                className="mt-1 cursor-pointer text-[10px] font-medium text-sky-400 hover:underline"
              >
                Inspect employee →
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
