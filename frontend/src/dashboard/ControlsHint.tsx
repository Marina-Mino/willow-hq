import { ArrowUpDown } from 'lucide-react';
import type { FloorNumber } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

export function ControlsHint() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const nearbyInteractable = useOfficeStore((s) => s.nearbyInteractable);
  const isPlayerNearElevator = useOfficeStore((s) => s.isPlayerNearElevator);
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const callElevator = useOfficeStore((s) => s.callElevator);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const selectRoom = useOfficeStore((s) => s.selectRoom);

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
      {/* Interactive Glass Elevator Floor Picker when standing near/inside elevator */}
      {interactionMode === 'exploration' && isPlayerNearElevator && (
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-sky-400/50 bg-slate-900/95 px-3.5 py-2 shadow-xl backdrop-blur-md">
          <ArrowUpDown className="h-4 w-4 text-sky-400" />
          <span className="mr-1 text-xs font-semibold text-white">Glass Elevator:</span>
          {([0, 1, 2] as FloorNumber[]).map((floor) => (
            <button
              key={floor}
              type="button"
              onClick={() => callElevator(floor)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                elevatorTargetFloor === floor
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              F{floor + 1}
            </button>
          ))}
        </div>
      )}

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

      <div className="rounded-full border border-slate-700/70 bg-slate-900/82 px-4 py-1.5 text-[11px] text-slate-300 shadow-lg backdrop-blur-md">
        {interactionMode === 'management' ? (
          <span>
            <strong className="text-white">Drag</strong> Rotate ·{' '}
            <strong className="text-white">Right-Drag</strong> Pan ·{' '}
            <strong className="text-white">Scroll</strong> Zoom ·{' '}
            <strong className="text-white">Click</strong> Rooms or Desks
          </span>
        ) : (
          <span>
            <strong className="text-white">WASD / Arrows</strong> Walk stairs & lift ·{' '}
            <strong className="text-white">G</strong> Wave ·{' '}
            <strong className="text-white">E</strong> Inspect nearby
          </span>
        )}
      </div>
    </div>
  );
}
