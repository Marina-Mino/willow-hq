import { useEffect } from 'react';
import { ActivityPanel } from './dashboard/ActivityPanel';
import { ControlsHint } from './dashboard/ControlsHint';
import { HealthModal } from './dashboard/HealthModal';
import { InspectorPanel } from './dashboard/InspectorPanel';
import { PlacesModal } from './dashboard/PlacesModal';
import { SideMenu } from './dashboard/SideMenu';
import { TasksModal } from './dashboard/TasksModal';
import { ToastStack } from './dashboard/ToastStack';
import { TopBar } from './dashboard/TopBar';
import { useOfficeStore } from './hooks/useOfficeStore';
import { OfficeScene } from './office/scenes/OfficeScene';
import { sfxEngine } from './office/simulation/sfxEngine';

export function App() {
  const initialize = useOfficeStore((s) => s.initialize);
  const isLoading = useOfficeStore((s) => s.isLoading);

  useEffect(() => {
    const unlock = () => sfxEngine.warmUp();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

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

  // Press Escape anywhere to cleanly dismiss modals or inspection pop-ups
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const state = useOfficeStore.getState();
      if (state.activeDrawer !== 'none') {
        state.setActiveDrawer('none');
      } else if (state.inspectorExpanded) {
        state.setInspectorExpanded(false);
      } else if (state.selectedTarget) {
        state.clearSelection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#F2D0A0] select-none">
      {/* 3D Virtual Headquarters Layer */}
      <OfficeScene />

      {/* Cute Cozy Game HUD Overlay Layer */}
      <TopBar />
      <SideMenu />
      <PlacesModal />
      <ActivityPanel />
      <TasksModal />
      <HealthModal />
      <InspectorPanel />
      <ToastStack />
      <ControlsHint />

      {isLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#3D2C24]/40 backdrop-blur-xs">
          <div className="game-panel px-6 py-4 text-center">
            <div className="font-display text-base font-bold text-[#B85708]">
              Opening Willow Headquarters…
            </div>
            <div className="mt-1 text-xs font-bold text-[#8A7465]">
              Preparing golden sunset &amp; staff routines
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
