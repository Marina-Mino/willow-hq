import { useState } from 'react';
import {
  Activity,
  Camera,
  FlaskConical,
  Info,
  Users,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';
import {
  computeAgentPortraitCamera,
  getAppearanceForAgent,
} from '../office/characters/characterTypes';
import {
  getLiveAgentPose,
  getLiveSimState,
} from '../office/simulation/officeSimulation';
import { sfxEngine } from '../office/simulation/sfxEngine';

function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Cute Adopt-Me-inspired Staff & Activity Modal (opens from the right-side STAFF sticker tile):
 * Keeps the 3D headquarters completely uncluttered on load while giving one-click Zoom,
 * Full Details, and truthful Simulated Activity feed whenever opened!
 */
export function ActivityPanel() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const recentEvents = useOfficeStore((s) => s.recentEvents);
  const agents = useOfficeStore((s) => s.agents);
  const workstations = useOfficeStore((s) => s.workstations);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setInteractionMode = useOfficeStore((s) => s.setInteractionMode);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const focusCameraOn = useOfficeStore((s) => s.focusCameraOn);

  const [tab, setTab] = useState<'staff' | 'feed'>('staff');

  if (activeDrawer !== 'staff') return null;

  const zoomToAgent = (agentId: string, expandDetails = false) => {
    const idx = agents.findIndex((a) => a.id === agentId);
    const agent = agents[idx];
    if (!agent) return;
    setInteractionMode('management');
    const pose = getLiveAgentPose(agent, workstations, Math.max(0, idx));
    setActiveFloorView(pose.floor);
    const portrait = computeAgentPortraitCamera(pose);
    focusCameraOn(portrait.position, portrait.lookAt);
    selectAgent(agent.id, expandDetails);
    setActiveDrawer('none', true);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
      <section className="animate-game-pop pointer-events-auto relative w-full max-w-[460px]">
        {/* Playful tilted coral-pink candy backing plate */}
        <div className="game-backing bg-gradient-to-br from-[#FF85B3] to-[#FF5C8A]" />

        <div className="game-panel game-panel-pink overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFE5F0] to-[#FFD4E6] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-[#FF7AA5] to-[#FF5488] text-white shadow-[0_2.5px_0_#C93262]">
                <Users className="h-4.5 w-4.5" strokeWidth={2.5} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-base font-bold tracking-wide text-[#A81E52]">
                    HQ STAFF
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-700">
                    <FlaskConical className="h-2.5 w-2.5" />
                    Simulated
                  </span>
                </div>
                <p className="text-[10px] font-bold text-[#9C526D]">
                  Future AI teams join Floor 2 automatically
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              aria-label="Close staff menu"
              className="game-btn game-btn-red h-8.5 w-8.5 p-0"
            >
              <X className="h-4.5 w-4.5" strokeWidth={3} />
            </button>
          </div>

          {/* Cute Pill Tab Switcher */}
          <div className="flex gap-2 border-b-2 border-[#FCE3EE] bg-[#FFF8FB] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => {
                if (tab !== 'staff') sfxEngine.playUiClick();
                setTab('staff');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tab === 'staff' ? 'game-btn-coral' : 'game-btn-cream'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Staff ({agents.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab !== 'feed') sfxEngine.playUiClick();
                setTab('feed');
              }}
              className={`game-btn flex-1 py-1.5 text-xs ${
                tab === 'feed' ? 'game-btn-sky' : 'game-btn-cream'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Activity Feed
            </button>
          </div>

          {/* Tab Content */}
          <div className="game-scroll h-[310px] overflow-y-auto bg-[#FFFDF9] p-3">
            {tab === 'staff' ? (
              <div className="space-y-2.5">
                {agents.map((agent) => {
                  const appearance = getAppearanceForAgent(agent);
                  const live = getLiveSimState(agent.id);
                  const shortName = agent.displayName.replace('HQ Staff — ', '');
                  const initials =
                    agent.id === 'agent-receptionist-01'
                      ? 'WR'
                      : agent.id === 'agent-pa-01'
                        ? 'PA'
                        : shortName.slice(0, 2).toUpperCase();
                  const badgeBg =
                    agent.id === 'agent-receptionist-01'
                      ? '#14B3A1'
                      : appearance.topColor;
                  const floorLabel = `F${(live?.floor ?? 0) + 1}`;

                  return (
                    <div
                      key={agent.id}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border-2 border-[#F5E4EC] bg-white p-2.5 shadow-[0_3px_0_#F2D9E5]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-white font-display text-sm font-bold text-white shadow"
                          style={{ backgroundColor: badgeBg }}
                        >
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-xs font-bold text-[#3D2C24]">
                              {shortName}
                            </span>
                            <span className="rounded-md bg-[#F6ECE1] px-1.5 py-0.5 font-display text-[9px] font-bold text-[#7A6457]">
                              {floorLabel}
                            </span>
                          </div>
                          <p className="truncate text-[11px] font-bold text-[#8A7465]">
                            {live?.activityLabel ?? agent.observableActivity ?? agent.status}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => zoomToAgent(agent.id, false)}
                          className="game-btn game-btn-sky px-2.5 py-1.5 text-[11px]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Zoom
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            selectAgent(agent.id, true);
                            setActiveDrawer('none');
                          }}
                          title="Open full staff card"
                          className="game-btn game-btn-honey px-2 py-1.5 text-[11px]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ul className="space-y-2">
                {recentEvents.map((evt) => (
                  <li
                    key={evt.id}
                    className="rounded-2xl border-2 border-[#F2E6D8] bg-[#FFFBF5] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-[#9A8170]">
                      <span className="uppercase tracking-wide text-[#D97706]">
                        {evt.type.replace('.', ' · ')}
                      </span>
                      <span>{formatEventTime(evt.timestamp)}</span>
                    </div>
                    <p className="mt-1 text-xs font-bold leading-snug text-[#3D2C24]">
                      {evt.summary}
                    </p>
                    {evt.agentId && (
                      <button
                        type="button"
                        onClick={() => zoomToAgent(evt.agentId!, false)}
                        className="mt-1.5 cursor-pointer font-display text-[11px] font-bold text-[#1687CC] hover:underline"
                      >
                        Find on floor →
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
