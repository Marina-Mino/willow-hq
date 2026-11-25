import * as THREE from 'three';

function makeCanvasTexture(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createWoodPlankTexture(
  baseHex: string,
  grainHex: string,
  seamHex: string,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(512, 512, repeatX, repeatY, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    const rows = 8;
    const rowH = h / rows;

    for (let r = 0; r < rows; r += 1) {
      const y = r * rowH;
      // Subtle per-plank brightness variation for natural cozy wood
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, w, rowH);

      // Soft wood grain streaks
      ctx.fillStyle = grainHex;
      for (let g = 0; g < 6; g += 1) {
        const gy = y + 6 + g * ((rowH - 12) / 6);
        ctx.fillRect(0, gy, w, 2);
      }

      // Horizontal plank seam
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, y, w, 2);

      // Staggered vertical plank joints
      const offset = (r % 3) * 170 + 60;
      ctx.fillRect(offset % w, y, 2, rowH);
      ctx.fillRect((offset + 256) % w, y, 2, rowH);
    }
  });
}

function createTileTexture(
  lightHex: string,
  altHex: string,
  groutHex: string,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, repeatX, repeatY, (ctx, w) => {
    const cells = 4;
    const step = w / cells;
    for (let x = 0; x < cells; x += 1) {
      for (let y = 0; y < cells; y += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? lightHex : altHex;
        ctx.fillRect(x * step, y * step, step, step);
        ctx.strokeStyle = groutHex;
        ctx.lineWidth = 2;
        ctx.strokeRect(x * step, y * step, step, step);
      }
    }
  });
}

function createCarpetTexture(
  baseHex: string,
  accentHex: string,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, repeatX, repeatY, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    for (let y = 0; y < h; y += 8) {
      for (let x = (y / 8) % 2 === 0 ? 0 : 4; x < w; x += 8) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
  });
}

export interface HqMaterialSet {
  floors: {
    wood: THREE.MeshStandardMaterial;
    walnut: THREE.MeshStandardMaterial;
    tile: THREE.MeshStandardMaterial;
    carpet: THREE.MeshStandardMaterial;
    stone: THREE.MeshStandardMaterial;
    terrace: THREE.MeshStandardMaterial;
    grass: THREE.MeshStandardMaterial;
  };
  walls: {
    plaster: THREE.MeshStandardMaterial;
    plasterWarm: THREE.MeshStandardMaterial;
    exteriorFacade: THREE.MeshStandardMaterial;
    woodBaseboard: THREE.MeshStandardMaterial;
    woodPartitionLower: THREE.MeshStandardMaterial;
    mullionDark: THREE.MeshStandardMaterial;
    mullionBronze: THREE.MeshStandardMaterial;
    glassInterior: THREE.MeshPhysicalMaterial;
    glassExterior: THREE.MeshPhysicalMaterial;
    glassRailing: THREE.MeshPhysicalMaterial;
    doorWood: THREE.MeshStandardMaterial;
  };
  structure: {
    slabEdge: THREE.MeshStandardMaterial;
    columnDark: THREE.MeshStandardMaterial;
    roofDeck: THREE.MeshStandardMaterial;
    stairTread: THREE.MeshStandardMaterial;
    stairSteel: THREE.MeshStandardMaterial;
    ceilingPanel: THREE.MeshStandardMaterial;
    ceilingLight: THREE.MeshStandardMaterial;
    elevatorMetal: THREE.MeshStandardMaterial;
    elevatorInterior: THREE.MeshStandardMaterial;
  };
}

let cachedMaterials: HqMaterialSet | null = null;

/**
 * Shared singleton material library for Willow Headquarters.
 * Reusing materials across all 3 storeys reduces GPU memory and WebGL state switches.
 */
export function getHqMaterials(): HqMaterialSet {
  if (cachedMaterials) return cachedMaterials;

  const oakTex = createWoodPlankTexture('#DFC39D', 'rgba(155,112,70,0.14)', 'rgba(120,86,52,0.28)', 6, 4);
  const walnutTex = createWoodPlankTexture('#9A7253', 'rgba(72,44,24,0.18)', 'rgba(56,34,18,0.34)', 6, 4);
  const tileTex = createTileTexture('#ECEFF2', '#E2E7EC', '#CBD5E1', 6, 6);
  const carpetTex = createCarpetTexture('#C7D3DF', 'rgba(71,85,105,0.14)', 5, 5);
  const stoneTex = createTileTexture('#DFDDD8', '#D6D3CD', '#BFBCB4', 4, 4);
  const terraceTex = createWoodPlankTexture('#BFA181', 'rgba(92,68,42,0.16)', 'rgba(78,56,34,0.32)', 4, 4);

  cachedMaterials = {
    floors: {
      wood: new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.72, metalness: 0.04 }),
      walnut: new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.65, metalness: 0.06 }),
      tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55, metalness: 0.05 }),
      carpet: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92, metalness: 0 }),
      stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.8, metalness: 0.03 }),
      terrace: new THREE.MeshStandardMaterial({ map: terraceTex, roughness: 0.82, metalness: 0.02 }),
      grass: new THREE.MeshStandardMaterial({ color: '#78C257', roughness: 0.95 }),
    },
    walls: {
      plaster: new THREE.MeshStandardMaterial({ color: '#F3EFE8', roughness: 0.88 }),
      plasterWarm: new THREE.MeshStandardMaterial({ color: '#EAE3D6', roughness: 0.86 }),
      exteriorFacade: new THREE.MeshStandardMaterial({ color: '#E8E3DA', roughness: 0.8 }),
      woodBaseboard: new THREE.MeshStandardMaterial({ color: '#8A6345', roughness: 0.72 }),
      woodPartitionLower: new THREE.MeshStandardMaterial({ color: '#A4754F', roughness: 0.74 }),
      mullionDark: new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.45, metalness: 0.35 }),
      mullionBronze: new THREE.MeshStandardMaterial({ color: '#6B533E', roughness: 0.45, metalness: 0.3 }),
      glassInterior: new THREE.MeshPhysicalMaterial({
        color: '#D8F1FF',
        transparent: true,
        opacity: 0.3,
        roughness: 0.08,
        metalness: 0.05,
        depthWrite: false,
      }),
      glassExterior: new THREE.MeshPhysicalMaterial({
        color: '#BCE6FF',
        transparent: true,
        opacity: 0.34,
        roughness: 0.06,
        metalness: 0.1,
        depthWrite: false,
      }),
      glassRailing: new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        depthWrite: false,
      }),
      doorWood: new THREE.MeshStandardMaterial({ color: '#B48358', roughness: 0.68 }),
    },
    structure: {
      slabEdge: new THREE.MeshStandardMaterial({ color: '#D6D1C7', roughness: 0.78 }),
      columnDark: new THREE.MeshStandardMaterial({ color: '#39414C', roughness: 0.5, metalness: 0.25 }),
      roofDeck: new THREE.MeshStandardMaterial({ color: '#CFD4DA', roughness: 0.85 }),
      stairTread: new THREE.MeshStandardMaterial({ color: '#C49A6C', roughness: 0.7 }),
      stairSteel: new THREE.MeshStandardMaterial({ color: '#3B4252', roughness: 0.45, metalness: 0.45 }),
      ceilingPanel: new THREE.MeshStandardMaterial({ color: '#F6F4EF', roughness: 0.9 }),
      ceilingLight: new THREE.MeshStandardMaterial({
        color: '#FFFBEB',
        emissive: '#FEF3C7',
        emissiveIntensity: 0.85,
      }),
      elevatorMetal: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.65 }),
      elevatorInterior: new THREE.MeshStandardMaterial({ color: '#E2D4C0', roughness: 0.7 }),
    },
  };

  return cachedMaterials;
}
