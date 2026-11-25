import * as THREE from 'three';
import type { CharacterEmote } from './characterTypes';

const emoteCache = new Map<CharacterEmote, THREE.CanvasTexture>();

/**
 * Generates crisp floating emote speech-bubble textures for readable game feedback.
 * Character faces themselves are now 100% sculpted 3D faceted geometry (Synty POLYGON style).
 */
export function getEmoteTexture(emote: CharacterEmote): THREE.CanvasTexture | null {
  if (emote === 'none') return null;
  const cached = emoteCache.get(emote);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  const config: Record<
    Exclude<CharacterEmote, 'none'>,
    { bg: string; border: string; text: string; fg: string }
  > = {
    wave: { bg: '#0EA5E9', border: '#E0F2FE', text: 'HI!', fg: '#FFFFFF' },
    laugh: { bg: '#F59E0B', border: '#FEF3C7', text: 'HA!', fg: '#0F172A' },
    celebrate: { bg: '#10B981', border: '#D1FAE5', text: '★', fg: '#FFFFFF' },
    think: { bg: '#6366F1', border: '#E0E7FF', text: '...', fg: '#FFFFFF' },
    confused: { bg: '#F97316', border: '#FFEDD5', text: '?', fg: '#FFFFFF' },
    error: { bg: '#EF4444', border: '#FEE2E2', text: '!', fg: '#FFFFFF' },
    waiting: { bg: '#38BDF8', border: '#E0F2FE', text: '◷', fg: '#0F172A' },
    coffee: { bg: '#B45309', border: '#FEF3C7', text: '☕', fg: '#FFFFFF' },
    offline: { bg: '#64748B', border: '#E2E8F0', text: 'ZZZ', fg: '#FFFFFF' },
  };

  if (ctx) {
    const spec = config[emote];
    ctx.clearRect(0, 0, 160, 160);

    ctx.fillStyle = spec.bg;
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(80, 70, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(64, 118);
    ctx.lineTo(80, 148);
    ctx.lineTo(96, 118);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spec.fg;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.text, 80, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  emoteCache.set(emote, tex);
  return tex;
}
