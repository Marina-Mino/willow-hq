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
  | 'profits-chart'
  | 'pie-chart'
  | 'arcade-screen'
  | 'employee-month'
  | 'certificate'
  | 'dartboard'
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
 * Generates cached procedural screen, whiteboard, directory, arcade, certificate, and wall-art textures.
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
        ctx.fillStyle = '#D97706';
        ctx.fillRect(0, 0, w, 54);
        ctx.fillStyle = '#FFFBEB';
        ctx.font = '800 23px system-ui, sans-serif';
        ctx.fillText('WILLOW HEADQUARTERS — DIRECTORY', 22, 36);

        const rows = [
          ['F3  EXECUTIVE', 'CEO Master Office · PA Suite · Exec Meeting · Lounge · Sky Terrace', '#FBBF24'],
          ['F2  OPERATIONS', '1. Research · 2. Dev · 3. Content · 4. Marketing · 5. Admin', '#38BDF8'],
          ['F2  COMMAND', '6. Agent Ops & Monitoring · 7. Future Expansion · Break Hub', '#34D399'],
          ['F1  GROUND', 'Reception · Central Lobby · Kitchen Cafe · Meetings · Game Lounge · Garden', '#FB923C'],
        ];
        rows.forEach(([floor, desc, col], idx) => {
          const y = 86 + idx * 56;
          ctx.fillStyle = col;
          ctx.font = '700 17px system-ui, sans-serif';
          ctx.fillText(floor, 24, y);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '500 13px system-ui, sans-serif';
          ctx.fillText(desc, 24, y + 21);
          ctx.fillStyle = 'rgba(148,163,184,0.22)';
          ctx.fillRect(24, y + 34, w - 48, 1);
        });
      });
      break;

    case 'profits-chart':
      // Inspired directly by Screenshot_01 ("INCREASE COMPANY PROFITS" conference board!)
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F6F4EF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3B4252';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.fillText('WILLOW HQ — AGENT OUTPUT & GROWTH', 38, 44);
        ctx.fillStyle = '#B94A48';
        ctx.fillRect(26, 64, 72, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText('THROUGHPUT', 30, 77);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(26, 90, 175, 7);
        ctx.fillStyle = '#4B77A9';
        ctx.fillRect(26, 108, 66, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('TASKS', 40, 121);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(26, 134, 155, 7);

        // Bar chart left
        const bars = [
          [42, 92, '#4B77A9'],
          [72, 62, '#C86D51'],
          [104, 118, '#B89B4D'],
          [134, 134, '#C85A53'],
          [166, 74, '#4E8098'],
          [194, 124, '#8A9B68'],
        ] as const;
        bars.forEach(([bx, bh, col]) => {
          ctx.fillStyle = col;
          ctx.fillRect(bx, 286 - bh, 20, bh);
        });
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(30, 154);
        ctx.lineTo(30, 288);
        ctx.lineTo(234, 288);
        ctx.stroke();

        // Trend line chart right
        ctx.beginPath();
        ctx.moveTo(270, 124);
        ctx.lineTo(270, 288);
        ctx.lineTo(486, 288);
        ctx.stroke();

        // Red trend + blue dashed forecast
        ctx.strokeStyle = '#C85A53';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(282, 134);
        ctx.lineTo(318, 232);
        ctx.lineTo(372, 224);
        ctx.lineTo(426, 250);
        ctx.lineTo(474, 272);
        ctx.stroke();

        ctx.strokeStyle = '#3B82F6';
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(318, 228);
        ctx.lineTo(376, 198);
        ctx.lineTo(432, 178);
        ctx.lineTo(476, 138);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      break;

    case 'pie-chart':
      // Inspired directly by Screenshot_09 & Screenshot_11 colorful Synty presentation chart!
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#5B5F97';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(24, 24, 386, 272);

        // Bar columns left
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(54, 118, 36, 148);
        ctx.fillStyle = '#EAB308';
        ctx.fillRect(108, 174, 36, 92);

        // Pie chart right
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.moveTo(282, 162);
        ctx.arc(282, 162, 92, Math.PI * 0.65, Math.PI * 1.9);
        ctx.fill();
        ctx.fillStyle = '#06B6D4';
        ctx.beginPath();
        ctx.moveTo(290, 166);
        ctx.arc(290, 166, 92, -0.1, Math.PI * 0.65);
        ctx.fill();

        // Sidebar color swatches
        const swatches = ['#38BDF8', '#EC4899', '#FACC15', '#A855F7', '#F97316'];
        swatches.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(432 + (i % 2) * 32, 34 + Math.floor(i / 2) * 38, 24, 26);
        });
      });
      break;

    case 'arcade-screen':
      // Retro glowing arcade game screen (Screenshot_05!)
      tex = createScreenCanvas((ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#312E81');
        grad.addColorStop(0.55, '#6D28D9');
        grad.addColorStop(1, '#1E1B4B');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        // Sunburst
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(256, 155, 68, 0, Math.PI * 2);
        ctx.fill();
        // Retro title
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 44px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WILLOW ARCADE', 256, 118);
        ctx.fillStyle = '#38BDF8';
        ctx.font = '800 26px monospace';
        ctx.fillText('PRESS START · 1P / 2P', 256, 250);
        // Pixel terrain blocks
        const blocks = ['#EC4899', '#22C55E', '#38BDF8', '#FACC15'];
        for (let i = 0; i < 12; i += 1) {
          ctx.fillStyle = blocks[i % blocks.length];
          ctx.fillRect(22 + i * 40, 276, 32, 26);
        }
      });
      break;

    case 'employee-month':
      // "EMPLOYEE OF THE MONTH" framed portrait wall (Screenshot_05!)
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#E8E3D9';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#2A303C';
        ctx.fillRect(36, 18, w - 72, 58);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '800 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EMPLOYEE OF THE MONTH', w / 2, 56);

        const portraits = ['#D97706', '#0D9488', '#6366F1', '#E11D48'];
        portraits.forEach((col, i) => {
          const px = 28 + i * 118;
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(px, 102, 102, 152);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(px + 8, 110, 86, 136);
          ctx.fillStyle = col;
          ctx.fillRect(px + 16, 182, 70, 56);
          ctx.fillStyle = '#EBC09E';
          ctx.beginPath();
          ctx.arc(px + 51, 154, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#334155';
          ctx.fillRect(px + 28, 128, 46, 16);
        });
        ctx.fillStyle = '#64748B';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.fillText('WILLOW HEADQUARTERS HALL OF FAME', w / 2, 290);
      });
      break;

    case 'certificate':
      // Framed CEO degree / charter certificate (Screenshot_09!)
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F5F0E4';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6B4C35';
        ctx.lineWidth = 10;
        ctx.strokeRect(20, 20, w - 40, h - 40);
        ctx.fillStyle = '#8B2E32';
        ctx.beginPath();
        ctx.arc(w / 2, 92, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(116, 154, 280, 14);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(92, 188, 328, 10);
        ctx.fillRect(130, 212, 252, 10);
        // Gold wax seal bottom-left
        ctx.fillStyle = '#D4AF37';
        ctx.beginPath();
        ctx.arc(110, 254, 26, 0, Math.PI * 2);
        ctx.fill();
      });
      break;

    case 'dartboard':
      // Classic low-poly office dartboard (Screenshot_11!)
      tex = createScreenCanvas(
        (ctx, w, h) => {
          const cx = w / 2;
          const cy = h / 2;
          ctx.clearRect(0, 0, w, h);
          const rings = [148, 134, 102, 88, 32, 14];
          const colors = ['#1E242D', '#C84B4B', '#F3EFE6', '#3B7A57', '#C84B4B', '#1E242D'];
          rings.forEach((r, idx) => {
            ctx.fillStyle = colors[idx];
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          });
          // Alternating pie wedges
          for (let i = 0; i < 12; i += 1) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(30,36,45,0.45)' : 'rgba(245,240,228,0.35)';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, 134, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#C84B4B';
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();
        },
        320,
        320,
      );
      break;

    case 'ops-dashboard':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#0B1220';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(0, 0, w, 40);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 16px system-ui, sans-serif';
        ctx.fillText('AGENT OPERATIONS WALL — SIMULATED DEMO DISPLAY', 20, 26);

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
        ctx.fillStyle = '#B45309';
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
        ctx.fillStyle = '#0F766E';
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
          ctx.fillStyle = i % 2 === 0 ? '#0284C7' : '#D97706';
          ctx.fillRect(x + 8, 96 + (i % 3) * 32, 72, 42);
          ctx.fillStyle = '#0D9488';
          ctx.fillRect(x + 8, 198, 72, 36);
        });
      });
      break;

    case 'kanban':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#475569';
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
        ctx.fillStyle = '#C49566';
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
          ctx.fillStyle = '#C84B4B';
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
        ctx.fillStyle = '#9D4E72';
        ctx.fillRect(24, 22, 290, 156);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(44, 42, 250, 116);
        ctx.fillStyle = '#27272A';
        ctx.fillRect(330, 22, 158, 156);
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
        ctx.fillStyle = '#FAF6EF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#B85D3B';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.fillText('REAL ESTATE CAMPAIGNS & LISTINGS (DEMO)', 18, 30);
        for (let i = 0; i < 3; i += 1) {
          const x = 18 + i * 162;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(x, 66, 150, 228);
          ctx.strokeStyle = '#E5D3C0';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, 66, 150, 228);
          ctx.fillStyle = '#7DD3FC';
          ctx.fillRect(x + 10, 76, 130, 96);
          ctx.fillStyle = '#65A35B';
          ctx.fillRect(x + 10, 144, 130, 28);
          ctx.fillStyle = '#C87846';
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
        ctx.fillStyle = '#2F5D62';
        ctx.fillRect(0, 0, w, 50);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 20px system-ui, sans-serif';
        ctx.fillText('WILLOW HQ — STRATEGY REVIEW', 24, 33);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(130, 185, 74, 0, Math.PI * 1.3);
        ctx.lineTo(130, 185);
        ctx.fill();
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(130, 185, 74, Math.PI * 1.3, Math.PI * 2);
        ctx.lineTo(130, 185);
        ctx.fill();
        for (let i = 0; i < 4; i += 1) {
          ctx.fillStyle = '#2F7A78';
          ctx.fillRect(250, 106 + i * 44, 18, 18);
          ctx.fillStyle = '#334155';
          ctx.fillRect(280, 110 + i * 44, 180 - i * 16, 10);
        }
      });
      break;

    case 'code':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#121826';
        ctx.fillRect(0, 0, w, h);
        const palette = ['#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#FB7185'];
        for (let line = 0; line < 14; line += 1) {
          const indent = (line % 4) * 18;
          ctx.fillStyle = palette[line % palette.length];
          ctx.fillRect(24 + indent, 22 + line * 20, 80 + ((line * 53) % 210), 10);
        }
      });
      break;

    case 'wall-art-1':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F5EAD6';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#D9822B';
        ctx.beginPath();
        ctx.arc(165, 130, 82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38665E';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(220, 130);
        ctx.lineTo(420, h);
        ctx.fill();
        ctx.fillStyle = '#2B3544';
        ctx.beginPath();
        ctx.moveTo(220, h);
        ctx.lineTo(390, 95);
        ctx.lineTo(w, h);
        ctx.fill();
      });
      break;

    case 'wall-art-2':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#EDF2EC';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#6E4A2E';
        ctx.fillRect(242, 165, 28, 135);
        ctx.fillStyle = '#4B8A5B';
        ctx.beginPath();
        ctx.arc(256, 128, 92, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6FA868';
        ctx.beginPath();
        ctx.arc(210, 148, 56, 0, Math.PI * 2);
        ctx.arc(306, 152, 54, 0, Math.PI * 2);
        ctx.fill();
      });
      break;

    case 'wall-art-3':
      tex = createScreenCanvas((ctx, w, h) => {
        ctx.fillStyle = '#F3EFE8';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3F6288';
        ctx.fillRect(36, 36, 180, 248);
        ctx.fillStyle = '#C86D44';
        ctx.beginPath();
        ctx.arc(340, 140, 90, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#232B38';
        ctx.fillRect(216, 210, 240, 46);
      });
      break;
  }

  screenCache.set(theme, tex);
  return tex;
}

let lastAnimatedScreenStep = -1;

/**
 * Throttled live-screen animation driver (~4.5 Hz) updating shared cached CanvasTextures
 * in-place so ops walls, CEO telemetry, dev monitors, video timelines, pie stands, and
 * the Social Lounge retro arcade subtly pulse and scrub with negligible GPU/CPU cost.
 */
export function updateAnimatedScreenTextures(elapsedSeconds: number): void {
  const step = Math.floor(elapsedSeconds * 4.5);
  if (step === lastAnimatedScreenStep) return;
  lastAnimatedScreenStep = step;
  const t = elapsedSeconds;

  // 1. Agent Operations Wall — pulsing simulated department bars & heartbeat LED
  const opsTex = screenCache.get('ops-dashboard');
  if (opsTex) {
    const canvas = opsTex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Pulsing amber SIMULATED indicator dot in header
      ctx.fillStyle = '#78350F';
      ctx.fillRect(canvas.width - 36, 10, 24, 20);
      ctx.fillStyle = step % 2 === 0 ? '#FBBF24' : '#FDE68A';
      ctx.beginPath();
      ctx.arc(canvas.width - 24, 20, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Animated telemetry bar levels
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(28, 178, canvas.width - 56, 114);
      const bars = [
        ['RES', 0.6, '#3B82F6'],
        ['DEV', 0.72, '#8B5CF6'],
        ['CNT', 0.55, '#EC4899'],
        ['MKT', 0.65, '#F97316'],
        ['ADM', 0.45, '#10B981'],
        ['OPS', 0.8, '#06B6D4'],
        ['EXP', 0.9, '#84CC16'],
      ] as const;
      bars.forEach(([tag, basePct, col], i) => {
        const wave = Math.sin(t * 1.4 + i * 0.9) * 0.12;
        const pct = Math.max(0.24, Math.min(0.95, basePct + wave));
        const bx = 36 + i * 64;
        const bh = Math.round(pct * 86);
        ctx.fillStyle = col;
        ctx.fillRect(bx, 274 - bh, 38, bh);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText(tag, bx + 6, 289);
      });
      opsTex.needsUpdate = true;
    }
  }

  // 2. CEO Telemetry Dashboard — pulsing golden simulated status beacon
  const ceoTex = screenCache.get('ceo-dashboard');
  if (ceoTex) {
    const canvas = ceoTex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(canvas.width - 42, 10, 30, 24);
      ctx.fillStyle = step % 2 === 0 ? '#F59E0B' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(canvas.width - 24, 22, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ceoTex.needsUpdate = true;
    }
  }

  // 3. Dev / Code Monitors — scrolling syntax lines & blinking cursor
  const codeTex = screenCache.get('code');
  if (codeTex) {
    const canvas = codeTex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#121826';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const palette = ['#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#FB7185'];
      const scroll = Math.floor(t * 1.5);
      for (let line = 0; line < 14; line += 1) {
        const idx = line + scroll;
        const indent = (idx % 4) * 18;
        const lineW = 80 + ((idx * 53) % 210);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(24 + indent, 22 + line * 20, lineW, 10);
        if (line === 11 && step % 2 === 0) {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(32 + indent + lineW, 21 + line * 20, 8, 12);
        }
      }
      codeTex.needsUpdate = true;
    }
  }

  // 4. Content Studio Video Timeline — smoothly scrubbing red playhead!
  const vidTex = screenCache.get('video-edit');
  if (vidTex) {
    const canvas = vidTex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const w = canvas.width;
      const trackY = 196;
      const trackH = 104;
      ctx.fillStyle = '#111827';
      ctx.fillRect(14, trackY, w - 28, trackH);
      const trackColors = ['#EC4899', '#38BDF8', '#F59E0B', '#34D399'];
      for (let r = 0; r < 4; r += 1) {
        for (let seg = 0; seg < 4; seg += 1) {
          ctx.fillStyle = trackColors[(r + seg) % trackColors.length];
          const sx = 24 + seg * 116 + (r % 2) * 14;
          ctx.fillRect(sx, trackY + 10 + r * 22, 92, 15);
        }
      }
      const playX = 24 + ((t * 54) % (w - 56));
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(playX, trackY + 2, 3, trackH - 4);
      ctx.beginPath();
      ctx.moveTo(playX - 6, trackY);
      ctx.lineTo(playX + 9, trackY);
      ctx.lineTo(playX + 1.5, trackY + 9);
      ctx.closePath();
      ctx.fill();
      vidTex.needsUpdate = true;
    }
  }

  // 5. Social Lounge Retro Arcade Cabinet — animated neon starfighter & laser!
  const arcTex = screenCache.get('arcade-screen');
  if (arcTex) {
    const canvas = arcTex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#0F1029';
      ctx.fillRect(0, 0, w, h);
      // Retro invaders row
      for (let c = 0; c < 6; c += 1) {
        const ix = 44 + c * 68 + Math.sin(t * 2.2) * 18;
        const iy = 54 + (c % 2) * 24;
        ctx.fillStyle = c % 2 === 0 ? '#F472B6' : '#38BDF8';
        ctx.fillRect(ix, iy, 28, 18);
      }
      // Player ship dodging smoothly
      const shipX = w / 2 + Math.sin(t * 1.9) * 120;
      ctx.fillStyle = '#34D399';
      ctx.fillRect(shipX - 18, h - 54, 36, 16);
      ctx.fillRect(shipX - 6, h - 66, 12, 12);
      // Rising laser bolt
      const boltY = h - 76 - ((t * 220) % 160);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(shipX - 3, boltY, 6, 18);
      // Score HUD
      ctx.fillStyle = '#FBBF24';
      ctx.font = '800 18px monospace';
      ctx.fillText(`WILLOW ARCADE  ${1240 + (step % 90) * 10}`, 22, 28);
      arcTex.needsUpdate = true;
    }
  }
}

