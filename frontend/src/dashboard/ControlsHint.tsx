import { ArrowUpDown, Sparkles } from 'lucide-react';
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
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2">
      {/* Cute Interactive Glass Elevator Floor Picker in Exploration Mode */}
      {interactionMode === 'exploration' && isPlayerNearElevator && (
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

      {/* Cute Mint Action Pill when walking near a staff member or desk */}
      {interactionMode === 'exploration' && nearbyInteractable && (
        <button
          type="button"
          onClick={() =>
            nearbyInteractable.type === 'agent'
              ? selectAgent(nearbyInteractable.id, false)
              : nearbyInteractable.type === 'workstation'
                ? selectWorkstation(nearbyInteractable.id, false)
                : selectRoom(nearbyInteractable.id, false)
          }
          className="animate-game-pop game-btn game-btn-mint pointer-events-auto border-2 border-white px-4 py-1.5 text-xs"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Press E · {nearbyInteractable.label}</span>
        </button>
      )}

      {/* Subtle, airy cream control hint pill */}
      <div className="rounded-full border-2 border-white/80 bg-[#FFFDF9]/88 px-3.5 py-1 text-[11px] font-bold text-[#7A6457] shadow-[0_3px_10px_rgba(45,29,16,0.14)] backdrop-blur-xs">
        {interactionMode === 'management' ? (
          <span>
            <strong className="text-[#3D2C24]">Drag</strong> Rotate ·{' '}
            <strong className="text-[#3D2C24]">Scroll</strong> Zoom ·{' '}
            <strong className="text-[#3D2C24]">Click</strong> Inspect ·{' '}
            <strong className="text-[#3D2C24]">Esc</strong> Close
          </span>
        ) : (
          <span>
            <strong className="text-[#3D2C24]">WASD / Arrows</strong> Walk ·{' '}
            <strong className="text-[#3D2C24]">G</strong> Wave ·{' '}
            <strong className="text-[#3D2C24]">E</strong> Interact ·{' '}
            <strong className="text-[#3D2C24]">Places</strong> Teleport
          </span>
        )}
      </div>
    </div>
  );
}
