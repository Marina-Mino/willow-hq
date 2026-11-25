import { Armchair, ArrowUpDown, LogOut, Sparkles } from 'lucide-react';
import type { FloorNumber } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

export function ControlsHint() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const nearbyInteractable = useOfficeStore((s) => s.nearbyInteractable);
  const nearbySeat = useOfficeStore((s) => s.nearbySeat);
  const activeSeat = useOfficeStore((s) => s.activeSeat);
  const sitInSeat = useOfficeStore((s) => s.sitInSeat);
  const standUp = useOfficeStore((s) => s.standUp);
  const isPlayerNearElevator = useOfficeStore((s) => s.isPlayerNearElevator);
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const callElevator = useOfficeStore((s) => s.callElevator);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const selectWorkstation = useOfficeStore((s) => s.selectWorkstation);
  const selectRoom = useOfficeStore((s) => s.selectRoom);

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2">
      {/* Cute Interactive Glass Elevator Floor Picker in Exploration Mode */}
      {interactionMode === 'exploration' && isPlayerNearElevator && !activeSeat && (
        <div className="animate-game-pop pointer-events-auto flex items-center gap-2 rounded-[20px] border-[3px] border-[#38BDF8] bg-[#FFFDF9] px-3.5 py-2 shadow-[0_4px_0_rgba(22,135,204,0.28),0_10px_22px_rgba(45,29,16,0.18)]">
          <ArrowUpDown className="h-4 w-4 text-[#1687CC]" strokeWidth={2.5} />
          <span className="font-display text-xs font-bold text-[#3D2C24]">Lift Floor:</span>
          {([0, 1, 2] as FloorNumber[]).map((floor) => (
            <button
              key={floor}
              type="button"
              onClick={() => callElevator(floor)}
              className={`game-btn px-2.5 py-1 text-xs ${
                elevatorTargetFloor === floor ? 'game-btn-sky' : 'game-btn-cream'
              }`}
            >
              F{floor + 1}
            </button>
          ))}
        </div>
      )}

      {/* Cute Seated Stand-Up Pill when sitting in CEO Chair or any HQ chair */}
      {interactionMode === 'exploration' && activeSeat && (
        <button
          type="button"
          onClick={standUp}
          className="animate-game-pop game-btn game-btn-coral pointer-events-auto border-2 border-white px-4 py-1.5 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sitting: {activeSeat.label} · Press F / WASD to Stand Up</span>
        </button>
      )}

      {/* Action Pills when exploring near a chair and/or staff/desk */}
      {interactionMode === 'exploration' && !activeSeat && (nearbySeat || nearbyInteractable) && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {nearbySeat && (
            <button
              type="button"
              onClick={() => sitInSeat(nearbySeat)}
              className="animate-game-pop game-btn game-btn-coral border-2 border-white px-4 py-1.5 text-xs"
            >
              <Armchair className="h-3.5 w-3.5" />
              <span>Press F · Sit ({nearbySeat.label})</span>
            </button>
          )}
          {nearbyInteractable && (
            <button
              type="button"
              onClick={() =>
                nearbyInteractable.type === 'agent'
                  ? selectAgent(nearbyInteractable.id, false)
                  : nearbyInteractable.type === 'workstation'
                    ? selectWorkstation(nearbyInteractable.id, false)
                    : selectRoom(nearbyInteractable.id, false)
              }
              className="animate-game-pop game-btn game-btn-mint border-2 border-white px-4 py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Press E · {nearbyInteractable.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Subtle, airy cream control hint pill */}
      <div className="rounded-full border-2 border-white/80 bg-[#FFFDF9]/88 px-3.5 py-1 text-[11px] font-bold text-[#7A6457] shadow-[0_3px_10px_rgba(45,29,16,0.14)] backdrop-blur-xs">
        {interactionMode === 'management' ? (
          <span>
            <strong className="text-[#3D2C24]">Drag</strong> Rotate ·{' '}
            <strong className="text-[#3D2C24]">Scroll</strong> Zoom ·{' '}
            <strong className="text-[#3D2C24]">Click</strong> Inspect or Sit ·{' '}
            <strong className="text-[#3D2C24]">Esc</strong> Close
          </span>
        ) : (
          <span>
            <strong className="text-[#3D2C24]">Drag</strong> Rotate POV ·{' '}
            <strong className="text-[#3D2C24]">Scroll</strong> Zoom ·{' '}
            <strong className="text-[#3D2C24]">WASD</strong> Walk ·{' '}
            <strong className="text-[#3D2C24]">F / Click Chair</strong> Sit ·{' '}
            <strong className="text-[#3D2C24]">G</strong> Wave
          </span>
        )}
      </div>
    </div>
  );
}

