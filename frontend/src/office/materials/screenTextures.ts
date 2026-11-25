import * as THREE from 'three';

export type ScreenTheme =
  | 'directory'
  | 'ops-dashboard'
  | 'ceo-dashboard'
  | 'calendar'
  | 'kanban'
  | 'research'
  | 'video-edit'
  | 'real-estate'
  | 'presentation'
  | 'code'
  | 'wall-art-1'
  | 'wall-art-2'
  | 'wall-art-3';

const screenCache = new Map<ScreenTheme, THREE.CanvasTexture>();

function createScreenCanvas(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 512,
  h = 320,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates cached procedural screen, whiteboard, directory, and wall-art textures.
 * Any operations or executive telemetry screen explicitly displays a SIMULATED DEMO banner.
 */
export function getScreenTexture(theme: ScreenTheme): THREE.CanvasTexture {
  const cached = screenCache.get(theme);
  if (cached) return cached;

  let tex: THREE.CanvasTexture;

  switch (theme) {
    case 'directory':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(0, 0, w, 54);
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 24px system-ui, sans-serif';
        ctx.fillText('WILLOW HEADQUARTERS — DIRECTORY', 22, 36);

        const rows = [
          ['F3  EXECUTIVE', 'CEO Master Office · PA Suite · Exec Meeting · Lounge · Sky Terrace', '#FBBF24'],
          ['F2  OPERATIONS', '1. Research · 2. Dev · 3. Content · 4. Marketing · 5. Admin', '#38BDF8'],
          ['F2  COMMAND', '6. Agent Ops & Monitoring · 7. Future Expansion · Break Hub', '#34D399'],
          ['F1  GROUND', 'Reception · Central Lobby · Cafeteria · Conference · Garden', '#FB923C'],
        ];
        rows.forEach(([floor, desc, col], idx) => {
          const y = 86 + idx * 56;
          ctx.fillStyle = col;
          ctx.font = '700 18px system-ui, sans-serif';
          ctx.fillText(floor, 24, y);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '500 15px system-ui, sans-serif';
          ctx.fillText(desc, 24, y + 22);
          ctx.fillStyle = 'rgba(148,163,184,0.22)';
          ctx.fillRect(24, y + 34, w - 48, 1);
        });
      });
      break;

    case 'ops-dashboard':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#0B1220';
        ctx.fillRect(0, 0, w, h);
        // Truthful SIMULATED banner
        ctx.fillStyle = '#78350F';
        ctx.fillRect(0, 0, w, 40);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.fillText('AGENT OPERATIONS WALL — SIMULATED DEMO DISPLAY', 20, 26);

        // Telemetry cards
        const cards = [
          ['REGISTERED AGENTS', 'READY (0 LIVE)', '#38BDF8'],
          ['HERMES ADAPTER', 'PHASE 3', '#A78BFA'],
          ['PYTHON WORKERS', 'PHASE 4', '#34D399'],
        ];
        cards.forEach(([label, val, col], i) => {
          const x = 18 + i * 162;
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(x, 56, 150, 74);
          ctx.fillStyle = col;
          ctx.fillRect(x, 56, 150, 5);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 11px system-ui, sans-serif';
          ctx.fillText(label, x + 10, 82);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 16px system-ui, sans-serif';
          ctx.fillText(val, x + 10, 112);
        });

        // Demo bar chart
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(18, 146, w - 36, 154);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText('SIMULATED WORKFORCE CAPACITY BY DEPARTMENT', 32, 170);
        const bars = [
          ['RES', 0.6, '#3B82F6'],
          ['DEV', 0.72, '#8B5CF6'],
          ['CNT', 0.55, '#EC4899'],
          ['MKT', 0.65, '#F97316'],
          ['ADM', 0.45, '#10B981'],
          ['OPS', 0.8, '#06B6D4'],
          ['EXP', 0.9, '#84CC16'],
        ] as const;
        bars.forEach(([tag, pct, col], i) => {
          const bx = 36 + i * 64;
          const bh = Math.round(pct * 92);
          ctx.fillStyle = col;
          ctx.fillRect(bx, 276 - bh, 38, bh);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 11px monospace';
          ctx.fillText(tag, bx + 6, 293);
        });
      });
      break;

    case 'ceo-dashboard':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#141923';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(0, 0, w, 42);
        ctx.fillStyle = '#FFFBEB';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.fillText('WILLOW HQ — EXECUTIVE OVERVIEW (SIMULATED)', 20, 27);

        ctx.fillStyle = '#1F2937';
        ctx.fillRect(20, 60, 224, 236);
        ctx.fillRect(264, 60, 228, 110);
        ctx.fillRect(264, 186, 228, 110);

        ctx.fillStyle = '#FCD34D';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.fillText('FUTURE AI DIVISIONS', 36, 88);
        const items = [
          '• Hermes Research Suite',
          '• Personal Daily Assistant',
          '• Whop Content & Clipping',
          '• Real Estate Marketing',
          '• Software Dev & R&D',
          '• Agent Ops Command',
        ];
        ctx.fillStyle = '#E5E7EB';
        ctx.font = '500 14px system-ui, sans-serif';
        items.forEach((line, i) => ctx.fillText(line, 36, 122 + i * 28));

        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.fillText('HEADQUARTERS CAPACITY', 280, 88);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 30px system-ui, sans-serif';
        ctx.fillText('3 Storeys · 84 Slots', 280, 136);

        ctx.fillStyle = '#34D399';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.fillText('INTEGRATION STATUS', 280, 214);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillText('Simulated Mode · Ready for Phase 2+', 280, 250);
      });
      break;

    case 'calendar':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 20px system-ui, sans-serif';
        ctx.fillText('DAILY SCHEDULE & REMINDERS (DEMO)', 20, 30);
        const days = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
        days.forEach((d, i) => {
          const x = 16 + i * 96;
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(x, 60, 88, 240);
          ctx.fillStyle = '#0F172A';
          ctx.font = '700 13px system-ui, sans-serif';
          ctx.fillText(d, x + 26, 80);
          ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#F59E0B';
          ctx.fillRect(x + 8, 96 + (i % 3) * 32, 72, 42);
          ctx.fillStyle = '#10B981';
          ctx.fillRect(x + 8, 198, 72, 36);
        });
      });
      break;

    case 'kanban':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#6366F1';
        ctx.fillRect(0, 0, w, 44);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 19px system-ui, sans-serif';
        ctx.fillText('DEV SPRINT & ARCHITECTURE BOARD', 20, 29);
        const cols = ['BACKLOG', 'IN PROGRESS', 'REVIEW', 'SHIPPED'];
        const colors = ['#FDE68A', '#BFDBFE', '#DDD6FE', '#A7F3D0'];
        cols.forEach((c, i) => {
          const x = 14 + i * 122;
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(x, 58, 114, 244);
          ctx.fillStyle = '#334155';
          ctx.font = '700 12px system-ui, sans-serif';
          ctx.fillText(c, x + 10, 78);
          for (let k = 0; k < 3; k += 1) {
            ctx.fillStyle = colors[(i + k) % 4];
            ctx.fillRect(x + 10, 94 + k * 62, 94, 48);
          }
        });
      });
      break;

    case 'research':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#C99B6B';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6B4A2D';
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        const notes = [
          [40, 42, 130, 95, '#FEF08A'],
          [190, 52, 140, 110, '#FFFFFF'],
          [350, 46, 120, 96, '#BAE6FD'],
          [54, 165, 140, 110, '#FFFFFF'],
          [220, 185, 120, 92, '#FBCFE8'],
          [360, 168, 110, 108, '#A7F3D0'],
        ] as const;
        notes.forEach(([x, y, nw, nh, col]) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, nw, nh);
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(x + nw / 2, y + 10, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 12, y + 28, nw - 24, 6);
          ctx.fillRect(x + 12, y + 44, nw - 38, 6);
          ctx.fillRect(x + 12, y + 60, nw - 28, 6);
        });
      });
      break;

    case 'video-edit':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#18181B';
        ctx.fillRect(0, 0, w, h);
        // Preview viewport
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(24, 22, 290, 156);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(44, 42, 250, 116);
        // Inspector panel
        ctx.fillStyle = '#27272A';
        ctx.fillRect(330, 22, 158, 156);
        // Timeline tracks
        ctx.fillStyle = '#27272A';
        ctx.fillRect(24, 196, 464, 102);
        const tracks = [
          [36, 210, 140, '#F472B6'],
          [184, 210, 210, '#38BDF8'],
          [36, 240, 280, '#A78BFA'],
          [324, 240, 140, '#34D399'],
          [36, 270, 410, '#FBBF24'],
        ] as const;
        tracks.forEach(([tx, ty, tw, col]) => {
          ctx.fillStyle = col;
          ctx.fillRect(tx, ty, tw, 20);
        });
      });
      break;

    case 'real-estate':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.fillText('REAL ESTATE CAMPAIGNS & LISTINGS (DEMO)', 18, 30);
        for (let i = 0; i < 3; i += 1) {
          const x = 18 + i * 162;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(x, 66, 150, 228);
          ctx.strokeStyle = '#FED7AA';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, 66, 150, 228);
          ctx.fillStyle = '#7DD3FC';
          ctx.fillRect(x + 10, 76, 130, 96);
          ctx.fillStyle = '#4ADE80';
          ctx.fillRect(x + 10, 144, 130, 28);
          ctx.fillStyle = '#F97316';
          ctx.fillRect(x + 42, 108, 66, 44);
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 14, 192, 110, 10);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(x + 14, 214, 86, 8);
          ctx.fillRect(x + 14, 232, 98, 8);
        }
      });
      break;

    case 'presentation':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0F766E';
        ctx.fillRect(0, 0, w, 50);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 20px system-ui, sans-serif';
        ctx.fillText('WILLOW HQ — STRATEGY REVIEW', 24, 33);
        // Friendly pie & line diagram
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(130, 185, 74, 0, Math.PI * 1.3);
        ctx.lineTo(130, 185);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(130, 185, 74, Math.PI * 1.3, Math.PI * 2);
        ctx.lineTo(130, 185);
        ctx.fill();
        // Bullet bars
        for (let i = 0; i < 4; i += 1) {
          ctx.fillStyle = '#14B8A6';
          ctx.fillRect(250, 106 + i * 44, 18, 18);
          ctx.fillStyle = '#334155';
          ctx.fillRect(280, 110 + i * 44, 180 - i * 16, 10);
        }
      });
      break;

    case 'code':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, w, h);
        const palette = ['#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#F472B6'];
        for (let line = 0; line < 14; line += 1) {
          const indent = (line % 4) * 18;
          ctx.fillStyle = palette[line % palette.length];
          ctx.fillRect(24 + indent, 22 + line * 20, 80 + ((line * 53) % 210), 10);
        }
      });
      break;

    case 'wall-art-1':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(165, 130, 82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0D9488';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(220, 130);
        ctx.lineTo(420, h);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.moveTo(220, h);
        ctx.lineTo(390, 95);
        ctx.lineTo(w, h);
        ctx.fill();
      });
      break;

    case 'wall-art-2':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#ECFDF5';
        ctx.fillRect(0, 0, w, h);
        // Stylized Willow tree graphic
        ctx.fillStyle = '#78350F';
        ctx.fillRect(242, 165, 28, 135);
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(256, 128, 92, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(210, 148, 56, 0, Math.PI * 2);
        ctx.arc(306, 152, 54, 0, Math.PI * 2);
        ctx.fill();
      });
      break;

    case 'wall-art-3':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(36, 36, 180, 248);
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(340, 140, 90, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(216, 210, 240, 46);
      });
      break;
  }

  screenCache.set(theme, tex);
  return tex;
}
