import * as THREE from 'three';
import type { CharacterEmote, CharacterExpression, FacialHair } from './characterTypes';

const faceCache = new Map<string, THREE.CanvasTexture>();
const emoteCache = new Map<CharacterEmote, THREE.CanvasTexture>();

export interface FaceTextureSpec {
  expression: CharacterExpression;
  eyeColor: string;
  browColor: string;
  facialHair: FacialHair;
}

/**
 * Generates crisp 512x512 semi-realistic stylized face textures with almond eyes,
 * sclera, colored irises, pupils, upper lash lines, eyelid creases, contoured cheeks,
 * optional facial hair, and expressive lips/mouths.
 */
export function getFaceTexture(spec: FaceTextureSpec): THREE.CanvasTexture {
  const key = `${spec.expression}:${spec.eyeColor}:${spec.browColor}:${spec.facialHair}`;
  const cached = faceCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const leftX = 162;
    const rightX = 350;
    const eyeY = 238;

    // Subtle semi-realistic cheekbone & warm skin contour shading
    const cheekGradL = ctx.createRadialGradient(120, 304, 8, 120, 304, 52);
    cheekGradL.addColorStop(0, 'rgba(218, 114, 108, 0.24)');
    cheekGradL.addColorStop(1, 'rgba(218, 114, 108, 0)');
    ctx.fillStyle = cheekGradL;
    ctx.beginPath();
    ctx.arc(120, 304, 52, 0, Math.PI * 2);
    ctx.fill();

    const cheekGradR = ctx.createRadialGradient(392, 304, 8, 392, 304, 52);
    cheekGradR.addColorStop(0, 'rgba(218, 114, 108, 0.24)');
    cheekGradR.addColorStop(1, 'rgba(218, 114, 108, 0)');
    ctx.fillStyle = cheekGradR;
    ctx.beginPath();
    ctx.arc(392, 304, 52, 0, Math.PI * 2);
    ctx.fill();

    // Soft under-nose shadow
    ctx.fillStyle = 'rgba(110, 68, 46, 0.16)';
    ctx.beginPath();
    ctx.ellipse(256, 310, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Optional neat stubble or trimmed beard along jaw/chin
    if (spec.facialHair !== 'none') {
      ctx.fillStyle =
        spec.facialHair === 'stubble' ? 'rgba(55, 40, 30, 0.24)' : 'rgba(52, 36, 24, 0.78)';
      ctx.beginPath();
      ctx.moveTo(148, 344);
      ctx.quadraticCurveTo(160, 442, 256, 462);
      ctx.quadraticCurveTo(352, 442, 364, 344);
      ctx.quadraticCurveTo(324, 378, 256, 382);
      ctx.quadraticCurveTo(188, 378, 148, 344);
      ctx.closePath();
      ctx.fill();
    }

    // Draw semi-realistic stylized eyes with rich iris, limbal ring, lash line & catchlights
    const drawAlmondEye = (cx: number, cy: number, tiredOffset = 0) => {
      // Soft eyelid crease
      ctx.strokeStyle = 'rgba(92, 58, 40, 0.42)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 40, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Almond sclera
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(cx, cy + tiredOffset * 0.4, 36, Math.max(10, 23 - tiredOffset), 0, 0, Math.PI * 2);
      ctx.fill();

      // Clip iris inside eye opening
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + tiredOffset * 0.4, 35, Math.max(9, 22 - tiredOffset), 0, 0, Math.PI * 2);
      ctx.clip();

      // Colored iris with subtle limbal ring
      ctx.fillStyle = spec.eyeColor;
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Deep pupil
      ctx.fillStyle = '#0B1120';
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Crisp corneal catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 6, 5.5, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy + 5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Defined upper lash line
      ctx.strokeStyle = '#181C24';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy + 2 + tiredOffset * 0.3);
      ctx.quadraticCurveTo(cx, cy - 26 + tiredOffset, cx + 38, cy + 2 + tiredOffset * 0.3);
      ctx.stroke();
    };

    if (spec.expression === 'laughing' || spec.expression === 'celebrating') {
      ctx.strokeStyle = '#181C24';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(leftX, eyeY + 8, 28, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightX, eyeY + 8, 28, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (spec.expression === 'offline') {
      ctx.strokeStyle = '#181C24';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(leftX - 28, eyeY + 4);
      ctx.quadraticCurveTo(leftX, eyeY + 16, leftX + 28, eyeY + 4);
      ctx.moveTo(rightX - 28, eyeY + 4);
      ctx.quadraticCurveTo(rightX, eyeY + 16, rightX + 28, eyeY + 4);
      ctx.stroke();
    } else if (spec.expression === 'tired') {
      drawAlmondEye(leftX, eyeY, 10);
      drawAlmondEye(rightX, eyeY, 10);
    } else {
      drawAlmondEye(leftX, eyeY, spec.expression === 'focused' ? 3 : 0);
      drawAlmondEye(rightX, eyeY, spec.expression === 'focused' ? 3 : 0);
    }

    // Shaped Eyebrows matching hair color
    ctx.strokeStyle = spec.browColor;
    ctx.lineWidth = 11.5;
    if (spec.expression === 'frustrated') {
      ctx.beginPath();
      ctx.moveTo(leftX - 34, eyeY - 52);
      ctx.lineTo(leftX + 30, eyeY - 30);
      ctx.moveTo(rightX + 34, eyeY - 52);
      ctx.lineTo(rightX - 30, eyeY - 30);
      ctx.stroke();
    } else if (spec.expression === 'confused') {
      ctx.beginPath();
      ctx.moveTo(leftX - 32, eyeY - 54);
      ctx.quadraticCurveTo(leftX, eyeY - 64, leftX + 28, eyeY - 46);
      ctx.moveTo(rightX - 28, eyeY - 38);
      ctx.quadraticCurveTo(rightX, eyeY - 42, rightX + 32, eyeY - 54);
      ctx.stroke();
    } else if (spec.expression === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(leftX - 32, eyeY - 44);
      ctx.lineTo(leftX + 28, eyeY - 42);
      ctx.moveTo(rightX - 28, eyeY - 54);
      ctx.quadraticCurveTo(rightX, eyeY - 64, rightX + 32, eyeY - 48);
      ctx.stroke();
    } else if (spec.expression === 'focused') {
      ctx.beginPath();
      ctx.moveTo(leftX - 32, eyeY - 46);
      ctx.lineTo(leftX + 28, eyeY - 38);
      ctx.moveTo(rightX - 28, eyeY - 38);
      ctx.lineTo(rightX + 32, eyeY - 46);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(leftX - 34, eyeY - 46);
      ctx.quadraticCurveTo(leftX - 2, eyeY - 58, leftX + 30, eyeY - 46);
      ctx.moveTo(rightX - 30, eyeY - 46);
      ctx.quadraticCurveTo(rightX + 2, eyeY - 58, rightX + 34, eyeY - 46);
      ctx.stroke();
    }

    // Semi-realistic lips & expressive mouth
    const mouthY = 362;
    ctx.strokeStyle = '#994D46';
    ctx.fillStyle = '#C4635C';
    ctx.lineWidth = 8.5;

    if (spec.expression === 'laughing' || spec.expression === 'celebrating') {
      ctx.beginPath();
      ctx.moveTo(206, mouthY - 4);
      ctx.quadraticCurveTo(256, mouthY + 4, 306, mouthY - 4);
      ctx.quadraticCurveTo(294, mouthY + 46, 256, mouthY + 46);
      ctx.quadraticCurveTo(218, mouthY + 46, 206, mouthY - 4);
      ctx.closePath();
      ctx.fillStyle = '#8B2F34';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(222, mouthY - 1, 68, 12);
    } else if (spec.expression === 'happy') {
      ctx.beginPath();
      ctx.moveTo(212, mouthY - 2);
      ctx.quadraticCurveTo(256, mouthY + 28, 300, mouthY - 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(184, 90, 82, 0.34)';
      ctx.beginPath();
      ctx.ellipse(256, mouthY + 18, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.expression === 'frustrated') {
      ctx.beginPath();
      ctx.moveTo(218, mouthY + 18);
      ctx.quadraticCurveTo(256, mouthY - 8, 294, mouthY + 18);
      ctx.stroke();
    } else if (spec.expression === 'confused') {
      ctx.beginPath();
      ctx.moveTo(222, mouthY + 8);
      ctx.quadraticCurveTo(256, mouthY - 6, 290, mouthY + 12);
      ctx.stroke();
    } else if (spec.expression === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(226, mouthY + 8);
      ctx.lineTo(286, mouthY + 2);
      ctx.stroke();
    } else if (spec.expression === 'tired') {
      ctx.beginPath();
      ctx.ellipse(256, mouthY + 10, 15, 19, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7A3538';
      ctx.fill();
      ctx.stroke();
    } else if (spec.expression === 'offline') {
      ctx.beginPath();
      ctx.moveTo(224, mouthY + 6);
      ctx.lineTo(288, mouthY + 6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(218, mouthY + 2);
      ctx.quadraticCurveTo(256, mouthY + 18, 294, mouthY + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(196, 99, 92, 0.34)';
      ctx.beginPath();
      ctx.ellipse(256, mouthY + 13, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceCache.set(key, tex);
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
