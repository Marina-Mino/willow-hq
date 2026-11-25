import type { OfficeEvent, OfficeSnapshot } from '../agents/types';

/**
 * Abstraction boundary between the frontend and data providers.
 *
 * Phase 1 uses a SimulatedOfficeDataSource.
 * Phase 2+ replaces it with an ApiOfficeDataSource (HTTP + WebSocket)
 * without requiring changes to 3D scene or UI components.
 */
export interface OfficeDataSource {
  readonly mode: 'simulated' | 'backend';
  getSnapshot(): Promise<OfficeSnapshot>;
  subscribe(onEvent: (event: OfficeEvent) => void): () => void;
}
