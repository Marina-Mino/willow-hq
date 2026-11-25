import * as THREE from 'three';
import type { CharacterEmote, CharacterExpression } from './characterTypes';

const faceCache = new Map<CharacterExpression, THREE.CanvasTexture>();
const emoteCache = new Map<CharacterEmote, THREE.CanvasTexture>();

/**
 * Generates crisp, charming stylized low-poly facial expression textures (transparent alpha
 * overlay mounted cleanly on the character's head front).
 */
export function getFaceTexture(expression: CharacterExpression): THREE.CanvasTexture {
  const cached = faceCache.get(expression);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const leftX = 88;
    const rightX = 168;
    const eyeY = 114;

    // Soft rosy cheeks for cozy game charm
    if (expression !== 'offline' && expression !== 'frustrated') {
      ctx.fillStyle = 'rgba(244, 114, 140, 0.28)';
      ctx.beginPath();
      ctx.ellipse(64, 146, 18, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(192, 146, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes & eyebrows per expression
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#1E293B';

    if (expression === 'laughing' || expression === 'celebrating') {
      // Joyful upturned crescent eyes
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(leftX, eyeY + 4, 14, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightX, eyeY + 4, 14, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (expression === 'tired' || expression === 'offline') {
      // Half-closed or closed relaxed lines
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(leftX - 13, eyeY + 4);
      ctx.lineTo(leftX + 13, eyeY + 4);
      ctx.moveTo(rightX - 13, eyeY + 4);
      ctx.lineTo(rightX + 13, eyeY + 4);
      ctx.stroke();
    } else {
      // Friendly glossy dark dot eyes
      ctx.beginPath();
      ctx.arc(leftX, eyeY, 13, 0, Math.PI * 2);
      ctx.arc(rightX, eyeY, 13, 0, Math.PI * 2);
      ctx.fill();

      // Cute bright eye specular highlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(leftX - 4, eyeY - 4, 4, 0, Math.PI * 2);
      ctx.arc(rightX - 4, eyeY - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows
    ctx.strokeStyle = '#4A3423';
    ctx.lineWidth = 7;
    if (expression === 'frustrated') {
      ctx.beginPath();
      ctx.moveTo(leftX - 16, eyeY - 26);
      ctx.lineTo(leftX + 14, eyeY - 14);
      ctx.moveTo(rightX + 16, eyeY - 26);
      ctx.lineTo(rightX - 14, eyeY - 14);
      ctx.stroke();
    } else if (expression === 'confused') {
      ctx.beginPath();
      ctx.moveTo(leftX - 14, eyeY - 26);
      ctx.lineTo(leftX + 14, eyeY - 20);
      ctx.moveTo(rightX - 14, eyeY - 18);
      ctx.lineTo(rightX + 14, eyeY - 28);
      ctx.stroke();
    } else if (expression === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(leftX - 14, eyeY - 22);
      ctx.lineTo(leftX + 14, eyeY - 22);
      ctx.moveTo(rightX - 14, eyeY - 26);
      ctx.lineTo(rightX + 14, eyeY - 20);
      ctx.stroke();
    } else if (expression === 'focused') {
      ctx.beginPath();
      ctx.moveTo(leftX - 14, eyeY - 22);
      ctx.lineTo(leftX + 14, eyeY - 19);
      ctx.moveTo(rightX - 14, eyeY - 19);
      ctx.lineTo(rightX + 14, eyeY - 22);
      ctx.stroke();
    } else if (expression !== 'offline') {
      ctx.beginPath();
      ctx.moveTo(leftX - 13, eyeY - 24);
      ctx.quadraticCurveTo(leftX, eyeY - 29, leftX + 13, eyeY - 24);
      ctx.moveTo(rightX - 13, eyeY - 24);
      ctx.quadraticCurveTo(rightX, eyeY - 29, rightX + 13, eyeY - 24);
      ctx.stroke();
    }

    // Mouth per expression
    ctx.strokeStyle = '#7C3E32';
    ctx.fillStyle = '#B94A48';
    ctx.lineWidth = 7;

    if (expression === 'laughing' || expression === 'celebrating') {
      ctx.beginPath();
      ctx.arc(128, 160, 22, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (expression === 'happy') {
      ctx.beginPath();
      ctx.arc(128, 156, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expression === 'frustrated') {
      ctx.beginPath();
      ctx.arc(128, 184, 18, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
    } else if (expression === 'confused') {
      ctx.beginPath();
      ctx.moveTo(114, 168);
      ctx.quadraticCurveTo(128, 160, 142, 170);
      ctx.stroke();
    } else if (expression === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(116, 166);
      ctx.lineTo(138, 164);
      ctx.stroke();
    } else if (expression === 'tired') {
      ctx.beginPath();
      ctx.ellipse(128, 170, 9, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (expression === 'offline') {
      ctx.beginPath();
      ctx.moveTo(114, 168);
      ctx.lineTo(142, 168);
      ctx.stroke();
    } else {
      // Gentle warm smile (neutral & focused)
      ctx.beginPath();
      ctx.arc(128, 154, 15, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceCache.set(expression, tex);
  return tex;
}

/**
 * Generates crisp floating emote speech-bubble textures for readable game feedback.
 */
export function getEmoteTexture(emote: CharacterEmote): THREE.CanvasTexture | null {
  if (emote === 'none') return null;
  const cached = emoteCache.get(emote);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  const config: Record<Exclude<CharacterEmote, 'none'>, { bg: string; border: string; text: string; fg: string }> = {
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

    // Bubble circle + tail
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
