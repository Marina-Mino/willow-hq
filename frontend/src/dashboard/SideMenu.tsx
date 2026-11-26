import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Eye,
  MapPinned,
  Music,
  Sun,
  Sunset,
  Tag,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { FloorNumber } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';
import { sfxEngine } from '../office/simulation/sfxEngine';

/**
 * Right-side Adopt-Me-inspired cute glossy sticker menu:
 * - Bright bubblegum-pink vertical chevron hide/show tab on the left edge (matches Adopt Me reference!)
 * - Compact utility icon column (Sound & Volume Changer, Office Ambience, Floating Stickers, Elevator)
 * - 2x2 big glossy white sticker tiles with colorful bottom ribbons
 *   (PLACES, STAFF, EXPLORE/MANAGE, SUNSET/DAY) + berry TASKS & DISPATCH sticker bar
 */
export function SideMenu() {
  const sideMenuOpen = useOfficeStore((s) => s.sideMenuOpen);
  const toggleSideMenu = useOfficeStore((s) => s.toggleSideMenu);
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const toggleDrawer = useOfficeStore((s) => s.toggleDrawer);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const lightingMood = useOfficeStore((s) => s.lightingMood);
  const toggleLightingMood = useOfficeStore((s) => s.toggleLightingMood);
  const sfxEnabled = useOfficeStore((s) => s.sfxEnabled);
  const sfxVolume = useOfficeStore((s) => s.sfxVolume);
  const toggleSfx = useOfficeStore((s) => s.toggleSfx);
  const setSfxVolume = useOfficeStore((s) => s.setSfxVolume);
  const ambientAudioEnabled = useOfficeStore((s) => s.ambientAudioEnabled);
  const ambientVolume = useOfficeStore((s) => s.ambientVolume);
  const toggleAmbientAudio = useOfficeStore((s) => s.toggleAmbientAudio);
  const setAmbientVolume = useOfficeStore((s) => s.setAmbientVolume);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const toggleRoomLabels = useOfficeStore((s) => s.toggleRoomLabels);
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const callElevator = useOfficeStore((s) => s.callElevator);
  const agents = useOfficeStore((s) => s.agents);
  const tasks = useOfficeStore((s) => s.tasks);

  const activeTaskCount = tasks.filter(
    (t) => t.status === 'queued' || t.status === 'in_progress',
  ).length;

  const [volumeOpen, setVolumeOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sideMenuOpen && volumeOpen) {
      setVolumeOpen(false);
    }
  }, [sideMenuOpen, volumeOpen]);

  useEffect(() => {
    if (!volumeOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setVolumeOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVolumeOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [volumeOpen]);

  const toggleVolumePopover = () => {
    const next = !volumeOpen;
    if (next) sfxEngine.playUiPopOpen();
    else sfxEngine.playUiPopClose();
    setVolumeOpen(next);
  };

  const cycleElevator = () => {
    const next = ((elevatorTargetFloor + 1) % 3) as FloorNumber;
    callElevator(next);
  };

  const sfxPct = sfxEnabled ? Math.round(sfxVolume * 100) : 0;
  const ambPct = ambientAudioEnabled ? Math.round(ambientVolume * 100) : 0;

  return (
    <nav
      ref={navRef}
      aria-label="Headquarters Quick Menu"
      className="pointer-events-none fixed right-3 top-1/2 z-20 flex -translate-y-1/2 items-center gap-2.5"
    >
      {/* Cute Adopt-Me Floating Volume Changer Popover (anchored left of the Side Menu!) */}
      {sideMenuOpen && volumeOpen && (
        <div className="animate-game-pop pointer-events-auto relative mr-1 w-[248px]">
          <div className="game-backing bg-gradient-to-br from-[#52E094] to-[#24BD66]" />
          <div className="game-panel game-panel-mint overflow-hidden">
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#E6FFF1] to-[#D1FCE5] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-b from-[#45DA85] to-[#24BD66] text-white shadow-[0_2px_0_#188E4B]">
                  <Volume2 className="h-4 w-4" strokeWidth={2.6} />
                </div>
                <span className="font-display text-sm font-bold tracking-wide text-[#126D3A]">
                  VOLUME
                </span>
              </div>
              <button
                type="button"
                onClick={toggleVolumePopover}
                aria-label="Close volume controls"
                className="game-btn game-btn-red h-7 w-7 p-0"
              >
                <X className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
            </div>

            <div className="space-y-3.5 bg-[#FFFDF9] p-3.5">
              {/* Sound Effects Slider */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleSfx}
                    aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className={`game-btn px-2 py-0.5 text-[11px] ${
                      sfxEnabled ? 'game-btn-mint' : 'game-btn-cream'
                    }`}
                  >
                    {sfxEnabled ? (
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={2.6} />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-[#7A6457]" strokeWidth={2.6} />
                    )}
                    <span>SFX</span>
                  </button>
                  <span className="rounded-full bg-[#E8FAEE] px-2 py-0.5 font-display text-[11px] font-bold text-[#147A40]">
                    {sfxPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={sfxPct}
                  aria-label="Sound effects volume"
                  onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
                  onPointerUp={() => {
                    if (sfxEnabled && sfxVolume > 0.01) sfxEngine.playUiClick();
                  }}
                  className="game-slider"
                  style={{
                    // @ts-expect-error CSS custom property for candy slider thumb accent
                    '--slider-accent': '#24BD66',
                    background: `linear-gradient(90deg, #45DA85 0%, #24BD66 ${sfxPct}%, #EBDCC9 ${sfxPct}%, #EBDCC9 100%)`,
                  }}
                />
              </div>

              {/* Office Ambience Slider */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleAmbientAudio}
                    aria-label={
                      ambientAudioEnabled ? 'Mute ambient soundscape' : 'Play cozy office ambience'
                    }
                    className={`game-btn px-2 py-0.5 text-[11px] ${
                      ambientAudioEnabled ? 'game-btn-teal' : 'game-btn-cream'
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Ambience</span>
                  </button>
                  <span className="rounded-full bg-[#E6FAF7] px-2 py-0.5 font-display text-[11px] font-bold text-[#0E7D70]">
                    {ambPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={ambPct}
                  aria-label="Office ambience volume"
                  onChange={(e) => setAmbientVolume(Number(e.target.value) / 100)}
                  className="game-slider"
                  style={{
                    // @ts-expect-error CSS custom property for candy slider thumb accent
                    '--slider-accent': '#14B3A1',
                    background: `linear-gradient(90deg, #32D1BF 0%, #14B3A1 ${ambPct}%, #EBDCC9 ${ambPct}%, #EBDCC9 100%)`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adopt-Me-inspired Bright Bubblegum-Pink Vertical Chevron Hide/Show Tab */}
      <button
        type="button"
        onClick={toggleSideMenu}
        aria-expanded={sideMenuOpen}
        aria-label={sideMenuOpen ? 'Hide side menu' : 'Show side menu'}
        title={sideMenuOpen ? 'Hide side menu' : 'Open side menu'}
        className="pointer-events-auto relative flex h-[106px] w-[36px] cursor-pointer items-center justify-center rounded-[14px] border-[3.5px] border-white bg-gradient-to-b from-[#FF78B4] via-[#FF4D94] to-[#F2347B] text-white shadow-[0_5px_0_rgba(196,26,95,0.42),0_10px_20px_rgba(45,29,16,0.22)] transition-all duration-150 hover:scale-[1.06] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(196,26,95,0.42)]"
      >
        {/* Subtle playful top glossy highlight */}
        <span className="pointer-events-none absolute inset-x-1.5 top-1.5 h-3 rounded-full bg-white/30" />
        {sideMenuOpen ? (
          <ChevronRight className="h-7 w-7 drop-shadow-[0_2px_0_rgba(163,18,75,0.45)]" strokeWidth={3.4} />
        ) : (
          <ChevronLeft className="h-7 w-7 drop-shadow-[0_2px_0_rgba(163,18,75,0.45)]" strokeWidth={3.4} />
        )}
      </button>

      {/* Collapsible Side Menu Content (Utility Column + 2x2 Glossy Sticker Tiles) */}
      {sideMenuOpen && (
        <div className="animate-game-pop pointer-events-auto flex items-center gap-2.5">
          {/* Cute Compact Utility Column (Volume Changer, Office Ambience, Room Stickers, Glass Elevator) */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={toggleVolumePopover}
              aria-expanded={volumeOpen}
              aria-label="Open volume controls"
              title={`Volume Controls (SFX: ${sfxPct}%)`}
              className={`game-btn relative h-9 w-9 border-2 border-white p-0 ${
                sfxEnabled && sfxVolume > 0.01 ? 'game-btn-mint' : 'game-btn-cream'
              } ${volumeOpen ? 'ring-3 ring-[#24BD66]' : ''}`}
            >
              {!sfxEnabled || sfxVolume <= 0.01 ? (
                <VolumeX className="h-4 w-4 text-[#7A6457]" strokeWidth={2.6} />
              ) : sfxVolume < 0.45 ? (
                <Volume1 className="h-4 w-4" strokeWidth={2.6} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={2.6} />
              )}
            </button>

            <button
              type="button"
              onClick={toggleAmbientAudio}
              aria-label={ambientAudioEnabled ? 'Mute ambient soundscape' : 'Play cozy office ambience'}
              title={ambientAudioEnabled ? `Office Ambience: ${ambPct}%` : 'Office Ambience: OFF'}
              className={`game-btn h-9 w-9 border-2 border-white p-0 ${
                ambientAudioEnabled ? 'game-btn-teal' : 'game-btn-cream'
              }`}
            >
              <Music
                className={`h-4 w-4 ${ambientAudioEnabled ? 'text-white' : 'text-[#7A6457]'}`}
                strokeWidth={2.5}
              />
            </button>

            <button
              type="button"
              onClick={toggleRoomLabels}
              title={showRoomLabels ? 'Hide floating room stickers' : 'Show floating room stickers'}
              className={`game-btn h-9 w-9 border-2 border-white p-0 ${
                showRoomLabels ? 'game-btn-sky' : 'game-btn-cream'
              }`}
            >
              <Tag
                className={`h-4 w-4 ${showRoomLabels ? 'text-white' : 'text-[#7A6457]'}`}
                strokeWidth={2.5}
              />
            </button>

            <button
              type="button"
              onClick={cycleElevator}
              title={`Send glass elevator to next floor (currently F${elevatorTargetFloor + 1})`}
              className="game-btn game-btn-honey relative h-9 w-9 border-2 border-white p-0"
            >
              <ArrowUpDown className="h-4 w-4" strokeWidth={2.5} />
              <span className="absolute -bottom-1.5 -right-1.5 rounded-full border-2 border-white bg-[#3D2C24] px-1.5 py-0 font-display text-[9px] font-bold text-amber-200">
                F{elevatorTargetFloor + 1}
              </span>
            </button>
          </div>

          {/* 2x2 Glossy Adopt-Me Sticker Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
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

            {/* TASKS & DISPATCH WIDE BERRY STICKER BAR */}
            <button
              type="button"
              onClick={() => toggleDrawer('tasks')}
              className={`game-sticker-tile col-span-2 !w-full !flex-row !items-center !justify-between gap-2 !px-2.5 !py-2 ${
                activeDrawer === 'tasks' ? 'ring-3 ring-[#8C57FF]' : ''
              }`}
            >
              {activeTaskCount > 0 && (
                <span className="absolute -left-1.5 -top-1.5 flex h-5.5 min-w-5.5 items-center justify-center rounded-full border-2 border-white bg-[#8C57FF] px-1 font-display text-[10px] font-bold text-white shadow">
                  {activeTaskCount}
                </span>
              )}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#E5D5FF] to-[#C2A0FF] text-[#5B27C9]">
                <ClipboardList className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <span className="game-sticker-ribbon !mt-0 !w-auto flex-1 bg-gradient-to-b from-[#B085FF] to-[#8C57FF] !px-2.5 !py-1">
                Tasks
              </span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

