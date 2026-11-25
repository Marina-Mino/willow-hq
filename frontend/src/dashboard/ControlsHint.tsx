import { useOfficeStore } from '../hooks/useOfficeStore';

export function ControlsHint() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const nearbyInteractable = useOfficeStore((s) => s.nearbyInteractable);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const selectRoom = useOfficeStore((s) => s.selectRoom);

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
      {interactionMode === 'exploration' && nearbyInteractable && (
        <button
          type="button"
          onClick={() =>
            nearbyInteractable.type === 'agent'
              ? selectAgent(nearbyInteractable.id)
              : nearbyInteractable.type === 'workstation'
                ? selectWorkstation(nearbyInteractable.id)
                : selectRoom(nearbyInteractable.id)
          }
          className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/90 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-lg backdrop-blur-sm transition hover:bg-emerald-400"
        >
          <kbd className="rounded bg-slate-950/20 px-1.5 py-0.5 font-mono text-[11px]">
            E
          </kbd>
          <span>Inspect {nearbyInteractable.label}</span>
        </button>
      )}

      <div className="rounded-full border border-slate-700/70 bg-slate-900/80 px-4 py-1.5 text-[11px] text-slate-300 shadow-lg backdrop-blur-md">
        {interactionMode === 'management' ? (
          <span>
            <strong className="text-white">Drag</strong> Rotate ·{' '}
            <strong className="text-white">Right-Drag</strong> Pan ·{' '}
            <strong className="text-white">Scroll</strong> Zoom ·{' '}
            <strong className="text-white">Click</strong> Desks or Employees
          </span>
        ) : (
          <span>
            <strong className="text-white">WASD / Arrows</strong> Walk around office ·{' '}
            <strong className="text-white">E</strong> Interact nearby ·{' '}
            <strong className="text-white">Click</strong> Inspect
          </span>
        )}
      </div>
    </div>
  );
}
