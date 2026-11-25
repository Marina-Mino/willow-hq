import { useEffect } from 'react';
import { ActivityPanel } from './dashboard/ActivityPanel';
import { ControlsHint } from './dashboard/ControlsHint';
import { InspectorPanel } from './dashboard/InspectorPanel';
import { TopBar } from './dashboard/TopBar';
import { useOfficeStore } from './hooks/useOfficeStore';
import { OfficeScene } from './office/scenes/OfficeScene';

export function App() {
  const initialize = useOfficeStore((s) => s.initialize);
  const isLoading = useOfficeStore((s) => s.isLoading);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let isMounted = true;

    void initialize().then((unsubscribe) => {
      if (isMounted) {
        cleanup = unsubscribe;
      } else {
        unsubscribe();
      }
    });

    return () => {
      isMounted = false;
      cleanup?.();
    };
  }, [initialize]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-200 select-none">
      {/* 3D Virtual Office Layer */}
      <OfficeScene />

      {/* Management HUD Overlay Layer */}
      <TopBar />
      <InspectorPanel />
      <ActivityPanel />
      <ControlsHint />

      {isLoading && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs">
          <div className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-medium text-slate-200 shadow-xl">
            Loading AI Office…
          </div>
        </div>
      )}
    </div>
  );
}
