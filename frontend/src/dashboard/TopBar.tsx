import {
  Activity,
  ArrowUpDown,
  Building2,
  Compass,
  Eye,
  FlaskConical,
  Layers,
  Sun,
  Sunset,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { FloorNumber, FloorViewMode } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

const FLOOR_BUTTONS: Array<{ value: FloorViewMode; label: string }> = [
  { value: 'all', label: 'All Floors' },
  { value: 0, label: 'F1 Ground' },
  { value: 1, label: 'F2 Ops (7 Depts)' },
  { value: 2, label: 'F3 Executive' },
];

export function TopBar() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const activeFloorView = useOfficeStore((s) => s.activeFloorView);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const setPlayerFloor = useOfficeStore((s) => s.setPlayerFloor);
  const showRoomLabels = useOfficeStore((s) => s.showRoomLabels);
  const toggleRoomLabels = useOfficeStore((s) => s.toggleRoomLabels);
  const lightingMood = useOfficeStore((s) => s.lightingMood);
  const toggleLightingMood = useOfficeStore((s) => s.toggleLightingMood);
  const ambientAudioEnabled = useOfficeStore((s) => s.ambientAudioEnabled);
  const toggleAmbientAudio = useOfficeStore((s) => s.toggleAmbientAudio);
  const elevatorTargetFloor = useOfficeStore((s) => s.elevatorTargetFloor);
  const callElevator = useOfficeStore((s) => s.callElevator);
  const showActivityPanel = useOfficeStore((s) => s.showActivityPanel);
  const toggleActivityPanel = useOfficeStore((s) => s.toggleActivityPanel);
  const isSimulated = useOfficeStore((s) => s.isSimulated);

  const handleFloorClick = (value: FloorViewMode) => {
    setActiveFloorView(value);
    if (interactionMode === 'exploration' && value !== 'all') {
      setPlayerFloor(value);
    }
  };

  const cycleElevator = () => {
    const next = ((elevatorTargetFloor + 1) % 3) as FloorNumber;
    callElevator(next);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 p-3.5">
      {/* Brand + truthful simulation badge */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/88 px-3.5 py-2 shadow-lg backdrop-blur-md">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-wide text-white">
              WILLOW HEADQUARTERS
            </h1>
            {isSimulated && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                <FlaskConical className="h-3 w-3" />
                Simulated
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Golden Sunset HQ · Office Life Simulation
          </p>
        </div>
      </div>

      {/* Floor Selector */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-700/70 bg-slate-900/88 p-1.5 shadow-lg backdrop-blur-md">
        <Layers className="mx-1.5 h-4 w-4 text-slate-400" />
        {FLOOR_BUTTONS.map((btn) => {
          const active = activeFloorView === btn.value;
          const disabledInExplore =
            interactionMode === 'exploration' && btn.value === 'all';
          return (
            <button
              key={String(btn.value)}
              type="button"
              disabled={disabledInExplore}
              onClick={() => handleFloorClick(btn.value)}
              className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : disabledInExplore
                    ? 'cursor-not-allowed text-slate-600'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* Mode Switcher + Atmosphere / Audio / Lift / Labels / Activity controls */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-slate-700/70 bg-slate-900/88 p-1.5 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setInteractionMode('management')}
          className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            interactionMode === 'management'
              ? 'bg-sky-500 text-slate-950 shadow-xs'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Manage
        </button>
        <button
          type="button"
          onClick={() => setInteractionMode('exploration')}
          className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            interactionMode === 'exploration'
              ? 'bg-emerald-500 text-slate-950 shadow-xs'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          Explore
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-700/70" />

        <button
          type="button"
          onClick={toggleLightingMood}
          title={
            lightingMood === 'sunset'
              ? 'Switch to Bright Daylight lighting'
              : 'Switch to Cozy Golden Sunset lighting'
          }
          className={`flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
            lightingMood === 'sunset'
              ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
              : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
          }`}
        >
          {lightingMood === 'sunset' ? (
            <>
              <Sunset className="h-3.5 w-3.5" />
              <span>Sunset</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>Day</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={toggleAmbientAudio}
          title={
            ambientAudioEnabled
              ? 'Mute ambient office soundscape'
              : 'Enable soft ambient office soundscape'
          }
          className={`flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition ${
            ambientAudioEnabled
              ? 'bg-emerald-500/20 text-emerald-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {ambientAudioEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={cycleElevator}
          title="Send glass elevator to next floor"
          className="flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-sky-400" />
          <span>Lift F{elevatorTargetFloor + 1}</span>
        </button>

        <button
          type="button"
          onClick={toggleRoomLabels}
          title="Toggle room labels"
          className={`flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition ${
            showRoomLabels
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleActivityPanel}
          title="Toggle activity feed"
          className={`flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition ${
            showActivityPanel
              ? 'bg-slate-800 text-sky-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
