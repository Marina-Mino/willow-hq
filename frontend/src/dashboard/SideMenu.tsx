import {
  ArrowUpDown,
  Compass,
  Eye,
  MapPinned,
  Sun,
  Sunset,
  Tag,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { FloorNumber } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

/**
 * Right-side Adopt-Me-inspired cute glossy sticker menu:
 * - Compact utility icon column (Sound, Floating Stickers, Elevator)
 * - 2x2 big glossy white sticker tiles with colorful bottom ribbons
 *   (PLACES, STAFF, EXPLORE/MANAGE, SUNSET/DAY)
 */
export function SideMenu() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const toggleDrawer = useOfficeStore((s) => s.toggleDrawer);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const lightingMood = useOfficeStore((s) => s.lightingMood);
  const toggleLightingMood = useOfficeStore((s) => s.toggleLightingMood);
  const ambientAudioEnabled = useOfficeStore((s) => s.ambientAudioEnabled);
  const toggleAmbientAudio = useOfficeStore((s) => s.toggleAmbientAudio);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const toggleRoomLabels = useOfficeStore((s) => s.toggleRoomLabels);
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const callElevator = useOfficeStore((s) => s.callElevator);
  const agents = useOfficeStore((s) => s.agents);

  const cycleElevator = () => {
    const next = ((elevatorTargetFloor + 1) % 3) as FloorNumber;
    callElevator(next);
  };

  return (
    <nav
      aria-label="Headquarters Quick Menu"
      className="pointer-events-none fixed right-3.5 top-1/2 z-20 flex -translate-y-1/2 items-center gap-2.5"
    >
      {/* Cute Compact Utility Column (Sound, Room Stickers, Glass Elevator) */}
      <div className="pointer-events-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={toggleAmbientAudio}
          title={ambientAudioEnabled ? 'Mute ambient sound' : 'Play cozy office ambience'}
          className={`game-btn h-10 w-10 border-2 border-white p-0 ${
            ambientAudioEnabled ? 'game-btn-teal' : 'game-btn-cream'
          }`}
        >
          {ambientAudioEnabled ? (
            <Volume2 className="h-4.5 w-4.5" strokeWidth={2.5} />
          ) : (
            <VolumeX className="h-4.5 w-4.5 text-[#7A6457]" strokeWidth={2.5} />
          )}
        </button>

        <button
          type="button"
          onClick={toggleRoomLabels}
          title={showRoomLabels ? 'Hide floating room stickers' : 'Show floating room stickers'}
          className={`game-btn h-10 w-10 border-2 border-white p-0 ${
            showRoomLabels ? 'game-btn-sky' : 'game-btn-cream'
          }`}
        >
          <Tag
            className={`h-4.5 w-4.5 ${showRoomLabels ? 'text-white' : 'text-[#7A6457]'}`}
            strokeWidth={2.5}
          />
        </button>

        <button
          type="button"
          onClick={cycleElevator}
          title={`Send glass elevator to next floor (currently F${elevatorTargetFloor + 1})`}
          className="game-btn game-btn-honey relative h-10 w-10 border-2 border-white p-0"
        >
          <ArrowUpDown className="h-4.5 w-4.5" strokeWidth={2.5} />
          <span className="absolute -bottom-1.5 -right-1.5 rounded-full border-2 border-white bg-[#3D2C24] px-1.5 py-0 font-display text-[9px] font-bold text-amber-200">
            F{elevatorTargetFloor + 1}
          </span>
        </button>
      </div>

      {/* 2x2 Glossy Adopt-Me Sticker Tiles */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
        {/* PLACES / TELEPORT */}
        <button
          type="button"
          onClick={() => toggleDrawer('places')}
          className={`game-sticker-tile ${
            activeDrawer === 'places' ? 'ring-3 ring-[#FF9519]' : ''
          }`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFE3A3] to-[#FFB84D] text-[#B85708]">
            <MapPinned className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <span className="game-sticker-ribbon bg-gradient-to-b from-[#FFB43A] to-[#FF9519]">
            Places
          </span>
        </button>

        {/* STAFF & LIVE FEED */}
        <button
          type="button"
          onClick={() => toggleDrawer('staff')}
          className={`game-sticker-tile ${
            activeDrawer === 'staff' ? 'ring-3 ring-[#FF5488]' : ''
          }`}
        >
          <span className="absolute -left-1.5 -top-1.5 flex h-5.5 min-w-5.5 items-center justify-center rounded-full border-2 border-white bg-[#FF4769] px-1 font-display text-[10px] font-bold text-white shadow">
            {agents.length}
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFD4E4] to-[#FF8AB4] text-[#A81E52]">
            <Users className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <span className="game-sticker-ribbon bg-gradient-to-b from-[#FF7AA5] to-[#FF5488]">
            Staff
          </span>
        </button>

        {/* EXPLORE / MANAGE MODE */}
        <button
          type="button"
          onClick={() =>
            setInteractionMode(
              interactionMode === 'management' ? 'exploration' : 'management',
            )
          }
          className="game-sticker-tile"
        >
          {interactionMode === 'management' ? (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#C6F7DB] to-[#68E39D] text-[#117A40]">
                <Compass className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <span className="game-sticker-ribbon bg-gradient-to-b from-[#45DA85] to-[#24BD66]">
                Explore
              </span>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#C7ECFF] to-[#6BCBFF] text-[#0D6BA8]">
                <Eye className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <span className="game-sticker-ribbon bg-gradient-to-b from-[#52C6FF] to-[#24A8F5]">
                Manage
              </span>
            </>
          )}
        </button>

        {/* SUNSET / DAYLIGHT TOGGLE */}
        <button
          type="button"
          onClick={toggleLightingMood}
          className="game-sticker-tile"
        >
          {lightingMood === 'sunset' ? (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFE6A7] to-[#FFA447] text-[#A84D06]">
                <Sunset className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <span className="game-sticker-ribbon bg-gradient-to-b from-[#FFA73B] to-[#F27D16]">
                Sunset
              </span>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-b from-[#D2F0FF] to-[#74D0FF] text-[#0C6EA8]">
                <Sun className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <span className="game-sticker-ribbon bg-gradient-to-b from-[#52C6FF] to-[#24A8F5]">
                Day
              </span>
            </>
          )}
        </button>
      </div>
    </nav>
  );
}
