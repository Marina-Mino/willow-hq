import { useMemo, useState } from 'react';
import {
  Building2,
  Crown,
  LayoutGrid,
  MapPin,
  Search,
  Sparkles,
  Star,
  Trees,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../hooks/useOfficeStore';
import { sfxEngine } from '../office/simulation/sfxEngine';

type PlaceCategory = 'all' | 'f1' | 'f2' | 'f3' | 'garden';

const CATEGORY_TABS: Array<{
  id: PlaceCategory;
  label: string;
  icon: typeof Star;
}> = [
  { id: 'all', label: 'All', icon: Star },
  { id: 'f1', label: 'F1', icon: Building2 },
  { id: 'f2', label: 'Depts', icon: LayoutGrid },
  { id: 'f3', label: 'Exec', icon: Crown },
  { id: 'garden', label: 'Garden', icon: Trees },
];

/**
 * Cute Adopt-Me-Backpack-inspired Places & Quick-Jump modal:
 * - Tilted pastel candy backing plate + glossy white card + bright red X close button
 * - Chunky category icon buttons on the left + search bar + crisp 3-column room grid
 * - One click smoothly glides camera (Manage) or teleports CEO avatar (Explore) to any room!
 */
export function PlacesModal() {
  const activeDrawer = useOfficeStore((s) => s.activeDrawer);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const rooms = useOfficeStore((s) => s.rooms);
  const interactionMode = useOfficeStore((s) => s.interactionMode);
  const jumpToRoom = useOfficeStore((s) => s.jumpToRoom);

  const [category, setCategory] = useState<PlaceCategory>('all');
  const [query, setQuery] = useState('');

  const visibleRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms
      .filter((r) => !r.id.includes('restroom') && !r.id.includes('utility') && !r.id.includes('pantry') && !r.id.includes('storage'))
      .filter((r) => {
        if (category === 'f1') return r.floor === 0 && r.category !== 'outdoor';
        if (category === 'f2') return r.floor === 1 && r.category === 'department';
        if (category === 'f3') return r.floor === 2;
        if (category === 'garden') return r.category === 'outdoor';
        return true;
      })
      .filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.shortLabel.toLowerCase().includes(q)
        );
      });
  }, [rooms, category, query]);

  if (activeDrawer !== 'places') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
      <section className="animate-game-pop pointer-events-auto relative w-full max-w-[560px]">
        {/* Signature playful tilted candy backing plate */}
        <div className="game-backing bg-gradient-to-br from-[#FFBE55] to-[#FF8A3D]" />

        <div className="game-panel overflow-hidden">
          {/* Playful Header Bar with Search + Red X */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFF3DA] to-[#FFE7BA] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-[#FFB43A] to-[#FF9519] text-white shadow-[0_2.5px_0_#CC6D0A]">
                <MapPin className="h-4.5 w-4.5" strokeWidth={2.6} />
              </div>
              <div>
                <h2 className="font-display text-base font-bold tracking-wide text-[#B85708]">
                  PLACES
                </h2>
                <p className="text-[10px] font-bold text-[#8A6748]">
                  {interactionMode === 'exploration'
                    ? 'Tap to teleport your avatar'
                    : 'Tap to glide camera right there'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#B88B63]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find room..."
                  className="w-36 rounded-xl border-2 border-[#FFD285] bg-white py-1.5 pl-8 pr-2.5 text-xs font-bold text-[#3D2C24] placeholder:text-[#B8A28E] focus:border-[#FF9519] focus:outline-none sm:w-44"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                aria-label="Close places menu"
                className="game-btn game-btn-red h-8.5 w-8.5 p-0"
              >
                <X className="h-4.5 w-4.5" strokeWidth={3} />
              </button>
            </div>
          </div>

          {/* Body: Left Chunky Category Icons + Right Place Grid */}
          <div className="flex h-[320px] gap-3 bg-[#FFFBF4] p-3">
            <div className="flex w-[74px] shrink-0 flex-col gap-2">
              {CATEGORY_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      sfxEngine.playUiClick();
                      setCategory(tab.id);
                    }}
                    className={`game-btn flex-col gap-0.5 py-2 text-[10px] ${
                      active ? 'game-btn-honey' : 'game-btn-mint'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.5} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="game-scroll grid flex-1 grid-cols-2 content-start gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {visibleRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => jumpToRoom(room.id)}
                  className="group relative flex cursor-pointer flex-col items-start justify-between rounded-2xl border-2 border-[#F0E2D0] bg-white p-2.5 text-left shadow-[0_3px_0_#E6D5BF] transition hover:-translate-y-0.5 hover:border-[#FF9B26] hover:bg-[#FFF9ED] active:translate-y-0.5"
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: room.accentColor }}
                    >
                      {room.reservedForFutureAgents ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="rounded-lg bg-[#F5ECE0] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#7A6457]">
                      F{room.floor + 1}
                    </span>
                  </div>

                  <div className="mt-2 w-full">
                    <div className="truncate font-display text-xs font-bold text-[#3D2C24]">
                      {room.shortLabel}
                    </div>
                    <div className="mt-0.5 text-[10px] font-bold text-[#8A7465]">
                      {room.expansionCapacity > 0
                        ? `${room.expansionCapacity} agent slots`
                        : room.category === 'outdoor'
                          ? 'Outdoor area'
                          : 'Shared space'}
                    </div>
                  </div>
                </button>
              ))}

              {visibleRooms.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-10 text-center">
                  <p className="font-display text-sm font-bold text-[#8A7465]">
                    No rooms matched &ldquo;{query}&rdquo;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
