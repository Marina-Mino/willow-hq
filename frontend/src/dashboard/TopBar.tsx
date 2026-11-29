import { useState } from 'react';
import {
  Building2,
  FlaskConical,
  Loader2,
  RefreshCw,
  Users,
  Wifi,
} from 'lucide-react';
import type { FloorViewMode } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

const FLOOR_BUTTONS: Array<{ value: FloorViewMode; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 0, label: 'F1 Ground' },
  { value: 1, label: 'F2 Ops' },
  { value: 2, label: 'F3 Exec' },
];

export function TopBar() {
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const activeFloorView = useOfficeStore((s) => s.activeFloorView);
  const setActiveFloorView = useOfficeStore((s) => s.setActiveFloorView);
  const setPlayerFloor = useOfficeStore((s) => s.setPlayerFloor);
  const agents = useOfficeStore((s) => s.agents);
  const rooms = useOfficeStore((s) => s.rooms);
  const workstations = useOfficeStore((s) => s.workstations);
  const backendStatus = useOfficeStore((s) => s.backendStatus);
  const reconnectBackend = useOfficeStore((s) => s.reconnectBackend);
  const toggleDrawer = useOfficeStore((s) => s.toggleDrawer);

  const [retrying, setRetrying] = useState(false);

  const totalOpenSlots = rooms.reduce((sum, r) => sum + r.expansionCapacity, 0);
  const realAgents = agents.filter((a) => !a.isSimulated);
  const floor2RealCount = realAgents.filter((a) => {
    const ws = a.workstationId
      ? workstations.find((item) => item.id === a.workstationId)
      : null;
    if (ws) return ws.floor === 1;
    return a.departmentId !== 'executive' && a.departmentId !== 'reception';
  }).length;
  const onlineRealCount = realAgents.filter(
    (a) => a.connectionState === 'connected' && a.status !== 'offline',
  ).length;

  const handleFloorClick = (value: FloorViewMode) => {
    setActiveFloorView(value);
    if (interactionMode === 'exploration' && value !== 'all') {
      setPlayerFloor(value);
    }
  };

  const handleRetryBackend = async () => {
    if (retrying) return;
    setRetrying(true);
    await reconnectBackend();
    setRetrying(false);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3.5">
      {/* Top-Left: Cute White Rounded Brand Sticker + Truthful Live/Simulated Badge */}
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-[20px] border-[3px] border-white bg-[#FFFDF9] px-3 py-1.5 shadow-[0_4px_0_rgba(90,56,32,0.2),0_10px_20px_rgba(45,29,16,0.16)]">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-[#FFB43A] to-[#FF9519] text-white shadow-[0_2.5px_0_#CC6D0A]">
          <Building2 className="h-4.5 w-4.5" strokeWidth={2.5} />
        </div>
        <div className="flex items-center gap-2 pr-1">
          <h1 className="font-display text-sm font-bold tracking-wide text-[#3D2C24]">
            WILLOW HQ
          </h1>

          {backendStatus === 'live' ? (
            <button
              type="button"
              onClick={() => toggleDrawer('health')}
              title="Connected live to Willow HQ — click to inspect HQ Health & AI Providers"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <Wifi className="h-2.5 w-2.5" />
              LIVE
            </button>
          ) : backendStatus === 'connecting' || backendStatus === 'reconnecting' ? (
            <span
              title="Syncing with Willow HQ backend..."
              className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 font-display text-[10px] font-bold text-sky-700"
            >
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              SYNC
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleRetryBackend()}
              disabled={retrying}
              title="Backend offline — running simulated HQ staff. Click to reconnect to FastAPI."
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-display text-[10px] font-bold text-amber-700 transition hover:bg-amber-200"
            >
              {retrying ? (
                <RefreshCw className="h-2.5 w-2.5 animate-spin" />
              ) : (
                <FlaskConical className="h-2.5 w-2.5" />
              )}
              SIM · OFFLINE
            </button>
          )}
        </div>
      </div>

      {/* Top-Center: Bubbly Candy Floor Selector Pill */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-[20px] border-[3px] border-white bg-[#FFFDF9] p-1.5 shadow-[0_4px_0_rgba(90,56,32,0.2),0_10px_20px_rgba(45,29,16,0.16)]">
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
              className={`game-btn px-3 py-1 text-xs ${
                active ? 'game-btn-honey' : 'game-btn-cream'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* Top-Right: Adopt-Me-Style Slanted White Status Ribbon Pill */}
      <button
        type="button"
        onClick={() => toggleDrawer('staff')}
        title="Open HQ Staff & AI Employees"
        className="game-ribbon-pill pointer-events-auto flex cursor-pointer items-center gap-2.5 px-3.5 py-1.5 transition hover:-translate-y-0.5 active:translate-y-0.5"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-b from-[#45DA85] to-[#24BD66] text-white shadow-[0_2.5px_0_#188E4B]">
          <Users className="h-4 w-4" strokeWidth={2.5} />
        </div>
        <div className="flex items-baseline gap-1.5 pr-0.5">
          {realAgents.length > 0 ? (
            <>
              <span className="font-display text-sm font-bold text-[#1D9A53]">
                {onlineRealCount}/{realAgents.length} AI
              </span>
              <span className="text-[11px] font-extrabold text-[#7A6457]">
                · {Math.max(0, totalOpenSlots - floor2RealCount)} Open Slots
              </span>
            </>
          ) : (
            <>
              <span className="font-display text-sm font-bold text-[#1D9A53]">
                {agents.length}
              </span>
              <span className="text-[11px] font-extrabold text-[#7A6457]">
                Staff · {totalOpenSlots} Slots
              </span>
            </>
          )}
        </div>
      </button>
    </header>
  );
}
