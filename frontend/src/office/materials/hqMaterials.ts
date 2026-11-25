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
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, w, rowH);

      ctx.fillStyle = grainHex;
      for (let g = 0; g < 6; g += 1) {
        const gy = y + 6 + g * ((rowH - 12) / 6);
        ctx.fillRect(0, gy, w, 2);
      }

      ctx.fillStyle = seamHex;
      ctx.fillRect(0, y, w, 2);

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
    // Modern office modular carpet tile seams + subtle weave (like Screenshot_05 & Screenshot_11!)
    ctx.strokeStyle = 'rgba(30,41,59,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w / 2, h / 2);
    ctx.strokeRect(w / 2, h / 2, w / 2, h / 2);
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
    blindSlat: THREE.MeshStandardMaterial;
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
 * Shared singleton Synty POLYGON-inspired material library for Willow Headquarters.
 * Uses warm honey oak, walnut, modular greige office carpet, crisp plaster, and dark architectural steel.
 */
export function getHqMaterials(): HqMaterialSet {
  if (cachedMaterials) return cachedMaterials;

  const oakTex = createWoodPlankTexture('#D5B48C', 'rgba(138,96,58,0.16)', 'rgba(105,72,42,0.32)', 6, 4);
  const walnutTex = createWoodPlankTexture('#8C6548', 'rgba(62,38,20,0.2)', 'rgba(48,28,14,0.36)', 6, 4);
  const tileTex = createTileTexture('#E5E8EC', '#DCE0E5', '#C2C9D2', 6, 6);
  const carpetTex = createCarpetTexture('#9EA6B4', 'rgba(51,65,85,0.14)', 5, 5);
  const stoneTex = createTileTexture('#D8D5CF', '#CECBC4', '#B5B1A8', 4, 4);
  const terraceTex = createWoodPlankTexture('#B69573', 'rgba(84,60,36,0.18)', 'rgba(68,48,28,0.34)', 4, 4);

  cachedMaterials = {
    floors: {
      wood: new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.72, metalness: 0.04 }),
      walnut: new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.65, metalness: 0.06 }),
      tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.52, metalness: 0.05 }),
      carpet: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92, metalness: 0 }),
      stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.8, metalness: 0.03 }),
      terrace: new THREE.MeshStandardMaterial({ map: terraceTex, roughness: 0.82, metalness: 0.02 }),
      grass: new THREE.MeshStandardMaterial({ color: '#6DA853', roughness: 0.94, flatShading: true }),
    },
    walls: {
      plaster: new THREE.MeshStandardMaterial({ color: '#EAE5DC', roughness: 0.88 }),
      plasterWarm: new THREE.MeshStandardMaterial({ color: '#E1D8C8', roughness: 0.86 }),
      exteriorFacade: new THREE.MeshStandardMaterial({ color: '#DFDAD0', roughness: 0.82 }),
      woodBaseboard: new THREE.MeshStandardMaterial({ color: '#7A563C', roughness: 0.72 }),
      woodPartitionLower: new THREE.MeshStandardMaterial({ color: '#996D4B', roughness: 0.74 }),
      mullionDark: new THREE.MeshStandardMaterial({ color: '#2B313B', roughness: 0.45, metalness: 0.35 }),
      mullionBronze: new THREE.MeshStandardMaterial({ color: '#5E4735', roughness: 0.45, metalness: 0.3 }),
      glassInterior: new THREE.MeshPhysicalMaterial({
        color: '#D4ECFA',
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.05,
        depthWrite: false,
      }),
      glassExterior: new THREE.MeshPhysicalMaterial({
        color: '#B6DFF7',
        transparent: true,
        opacity: 0.32,
        roughness: 0.06,
        metalness: 0.1,
        depthWrite: false,
      }),
      glassRailing: new THREE.MeshPhysicalMaterial({
        color: '#B6DFF7',
        transparent: true,
        opacity: 0.4,
        roughness: 0.08,
        depthWrite: false,
      }),
      doorWood: new THREE.MeshStandardMaterial({ color: '#A57850', roughness: 0.68 }),
      blindSlat: new THREE.MeshStandardMaterial({ color: '#8C8881', roughness: 0.65, flatShading: true }),
    },
    structure: {
      slabEdge: new THREE.MeshStandardMaterial({ color: '#C8C2B7', roughness: 0.8 }),
      columnDark: new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.48, metalness: 0.28 }),
      roofDeck: new THREE.MeshStandardMaterial({ color: '#C6CCD3', roughness: 0.85 }),
      stairTread: new THREE.MeshStandardMaterial({ color: '#B68C60', roughness: 0.7 }),
      stairSteel: new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.45, metalness: 0.45 }),
      ceilingPanel: new THREE.MeshStandardMaterial({ color: '#F2EFE9', roughness: 0.9 }),
      ceilingLight: new THREE.MeshStandardMaterial({
        color: '#FFFBEB',
        emissive: '#FDE68A',
        emissiveIntensity: 0.95,
      }),
      elevatorMetal: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.65 }),
      elevatorInterior: new THREE.MeshStandardMaterial({ color: '#DACAB4', roughness: 0.7 }),
    },
  };

  return cachedMaterials;
}
