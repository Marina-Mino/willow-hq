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
 * Generates and caches crisp hi-DPI CanvasTextures for in-world 3D stickers & signs.
 * - 'room' & 'agent' use adorable cream-white bubbly game sticker badges with colorful candy borders
 *   and chunky drop lips (inspired by Adopt Me's cute rounded UI!)
 * - 'sign' preserves the sleek dark-bronze & gold architectural canopy monument plaque.
 */
export function getBadgeTexture(options: BadgeTextureOptions): THREE.CanvasTexture {
  const key = JSON.stringify(options);
  const cached = textureCache.get(key);
  if (cached) return cached;

  const isSign = options.variant === 'sign';
  const width = isSign ? 768 : 540;
  const height = isSign ? 192 : 156;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (isSign) {
      // Physical architectural WILLOW HEADQUARTERS monument sign on exterior canopy
      const r = 24;
      const pad = 10;
      const w = width - pad * 2;
      const h = height - pad * 2;

      ctx.beginPath();
      ctx.roundRect(pad, pad, w, h, r);
      ctx.fillStyle = 'rgba(28, 25, 23, 0.96)';
      ctx.fill();

      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FBBF24';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 42px "Fredoka", ui-rounded, system-ui, sans-serif';
      ctx.fillText(options.title, width / 2, options.subtitle ? height * 0.4 : height * 0.5, w - 48);

      if (options.subtitle) {
        ctx.fillStyle = '#E7D7C1';
        ctx.font = '600 24px "Nunito", ui-rounded, system-ui, sans-serif';
        ctx.fillText(options.subtitle, width / 2, height * 0.72, w - 48);
      }
    } else {
      // Cute bubbly cream-white game sticker pill with thick colorful border & soft 3D lip!
      const padX = 14;
      const padY = 12;
      const w = width - padX * 2;
      const h = height - padY * 2 - 10;
      const r = 34;

      // Chunky playful bottom shadow lip
      ctx.beginPath();
      ctx.roundRect(padX, padY + 9, w, h, r);
      ctx.fillStyle = options.selected ? '#1687CC' : 'rgba(94, 62, 38, 0.28)';
      ctx.fill();

      // Bright cream-white sticker body
      ctx.beginPath();
      ctx.roundRect(padX, padY, w, h, r);
      ctx.fillStyle = options.selected ? '#FFF6DB' : '#FFFDF9';
      ctx.fill();

      // Thick joyful candy border
      ctx.lineWidth = options.selected ? 9 : 7;
      ctx.strokeStyle = options.selected ? '#2FB6FF' : options.accentColor;
      ctx.stroke();

      // Glossy top highlight strip
      ctx.beginPath();
      ctx.roundRect(padX + 18, padY + 9, w - 36, 14, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fill();

      // Colorful chunky icon pill badge on the left
      const badgeCx = padX + 52;
      const badgeCy = padY + h / 2;
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy + 3, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, 24, 0, Math.PI * 2);
      ctx.fillStyle = options.accentColor;
      ctx.fill();

      // Tiny inner white gloss highlight dot on the badge
      ctx.beginPath();
      ctx.arc(badgeCx - 7, badgeCy - 7, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.fill();

      // Warm cocoa bold rounded title text (crisp & legible even at full-floor overview distance)
      const textLeft = padX + 94;
      const maxTextW = w - 114;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3D2C24';
      ctx.font = '700 44px "Fredoka", "Nunito", ui-rounded, system-ui, sans-serif';
      ctx.fillText(
        options.title,
        textLeft,
        options.subtitle ? padY + h * 0.36 : padY + h * 0.52,
        maxTextW,
      );

      // Soft warm caramel subtitle
      if (options.subtitle) {
        ctx.fillStyle = '#7A6457';
        ctx.font = '700 28px "Nunito", ui-rounded, system-ui, sans-serif';
        ctx.fillText(options.subtitle, textLeft, padY + h * 0.74, maxTextW);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  textureCache.set(key, texture);
  return texture;
}
