import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

export interface BadgeTextureOptions {
  title: string;
  subtitle?: string;
  accentColor: string;
  selected?: boolean;
  variant?: 'room' | 'sign' | 'agent';
}

/**
 * Generates and caches a crisp hi-DPI CanvasTexture for in-world 3D labels & signs.
 * Avoids mounting dozens of DOM portals inside WebGL, keeping FPS smooth,
 * z-ordering cleanly behind the React HUD, and eliminating React 19 portal races.
 */
export function getBadgeTexture(options: BadgeTextureOptions): THREE.CanvasTexture {
  const key = JSON.stringify(options);
  const cached = textureCache.get(key);
  if (cached) return cached;

  const isSign = options.variant === 'sign';
  const width = isSign ? 768 : 512;
  const height = isSign ? 192 : 144;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const r = isSign ? 26 : 24;
    const pad = 10;
    const w = width - pad * 2;
    const h = height - pad * 2;

    // Rounded background pill
    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, r);
    ctx.fillStyle = options.selected
      ? 'rgba(12, 74, 110, 0.96)'
      : isSign
        ? 'rgba(15, 23, 42, 0.95)'
        : 'rgba(15, 23, 42, 0.88)';
    ctx.fill();

    // Crisp border
    ctx.lineWidth = options.selected ? 6 : 3;
    ctx.strokeStyle = options.selected
      ? '#38BDF8'
      : isSign
        ? '#FBBF24'
        : 'rgba(148, 163, 184, 0.45)';
    ctx.stroke();

    // Accent dot (non-sign)
    if (!isSign) {
      ctx.beginPath();
      ctx.arc(pad + 36, options.subtitle ? height * 0.39 : height * 0.5, 11, 0, Math.PI * 2);
      ctx.fillStyle = options.accentColor;
      ctx.fill();
    }

    // Title text
    ctx.textAlign = isSign ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isSign ? '#FCD34D' : '#F8FAFC';
    ctx.font = isSign
      ? '700 42px system-ui, -apple-system, sans-serif'
      : '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      options.title,
      isSign ? width / 2 : pad + 62,
      options.subtitle ? height * 0.39 : height * 0.5,
      w - (isSign ? 48 : 80),
    );

    // Subtitle text
    if (options.subtitle) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = isSign
        ? '500 24px system-ui, -apple-system, sans-serif'
        : '500 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        options.subtitle,
        isSign ? width / 2 : pad + 62,
        height * 0.72,
        w - (isSign ? 48 : 80),
      );
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  textureCache.set(key, texture);
  return texture;
}
