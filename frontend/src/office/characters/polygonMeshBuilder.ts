import * as THREE from 'three';

export interface CrossSectionRing {
  y: number;
  rx: number;
  rz: number;
  offsetZ?: number;
  offsetX?: number;
  /** Optional custom per-angle radius multipliers for sculpted anatomical shaping. */
  shape?: (angle: number) => { sx: number; sz: number };
}

/**
 * Builds a crisp, faceted low-poly BufferGeometry by lofting polygonal cross-section rings
 * and converting to non-indexed flat-shaded triangles (Synty POLYGON Office Pack art style).
 */
export function createLoftedFacetedMesh(
  rings: CrossSectionRing[],
  sides = 8,
  capBottom = true,
  capTop = true,
): THREE.BufferGeometry {
  const vertices: number[] = [];
  const ringPts: THREE.Vector3[][] = [];

  for (const ring of rings) {
    const pts: THREE.Vector3[] = [];
    const ox = ring.offsetX ?? 0;
    const oz = ring.offsetZ ?? 0;
    for (let i = 0; i < sides; i += 1) {
      // Offset angle by half a segment so front (+Z) and sides (+/-X) are crisp flat facets
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      const mult = ring.shape ? ring.shape(angle) : { sx: 1, sz: 1 };
      const x = ox + Math.cos(angle) * ring.rx * mult.sx;
      const z = oz + Math.sin(angle) * ring.rz * mult.sz;
      pts.push(new THREE.Vector3(x, ring.y, z));
    }
    ringPts.push(pts);
  }

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let r = 0; r < ringPts.length - 1; r += 1) {
    const curr = ringPts[r];
    const next = ringPts[r + 1];
    for (let i = 0; i < sides; i += 1) {
      const iNext = (i + 1) % sides;
      const a = curr[i];
      const b = curr[iNext];
      const c = next[iNext];
      const d = next[i];
      // Outward CCW winding
      pushTri(a, d, c);
      pushTri(a, c, b);
    }
  }

  if (capBottom && ringPts.length > 0) {
    const r0 = rings[0];
    const center = new THREE.Vector3(r0.offsetX ?? 0, r0.y, r0.offsetZ ?? 0);
    const pts = ringPts[0];
    for (let i = 0; i < sides; i += 1) {
      pushTri(center, pts[i], pts[(i + 1) % sides]);
    }
  }

  if (capTop && ringPts.length > 0) {
    const rn = rings[rings.length - 1];
    const center = new THREE.Vector3(rn.offsetX ?? 0, rn.y, rn.offsetZ ?? 0);
    const pts = ringPts[ringPts.length - 1];
    for (let i = 0; i < sides; i += 1) {
      pushTri(center, pts[(i + 1) % sides], pts[i]);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an open-front semicircular loft (for blazer coat tails split cleanly down the center front).
 */
function createOpenCoatTail(
  rings: { y: number; rx: number; rz: number }[],
  segments = 6,
): THREE.BufferGeometry {
  const vertices: number[] = [];
  const ringPts: THREE.Vector3[][] = [];
  for (const ring of rings) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      // Sweep cleanly clockwise from front-right (+64°) around back (-90°) to front-left (+116°)
      const sweep = 1.12 - t * (Math.PI * 2 - 0.9);
      const x = Math.cos(sweep) * ring.rx;
      const z = Math.sin(sweep) * ring.rz;
      pts.push(new THREE.Vector3(x, ring.y, z));
    }
    ringPts.push(pts);
  }

  // Give coat tail clean shell thickness so inside & outside both render crisp without backface artifacts
  const thickness = 0.014;
  const innerRingPts = ringPts.map((pts, rIdx) =>
    pts.map((p) => {
      const len = Math.hypot(p.x, p.z) || 1;
      return new THREE.Vector3(
        p.x - (p.x / len) * thickness,
        rings[rIdx].y,
        p.z - (p.z / len) * thickness,
      );
    }),
  );

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let r = 0; r < ringPts.length - 1; r += 1) {
    for (let i = 0; i < segments; i += 1) {
      // Outer shell (clockwise sweep means i -> i+1 goes -theta, so flip winding for outward)
      const oA = ringPts[r][i];
      const oB = ringPts[r][i + 1];
      const oC = ringPts[r + 1][i + 1];
      const oD = ringPts[r + 1][i];
      pushTri(oA, oB, oC);
      pushTri(oA, oC, oD);

      // Inner shell
      const iA = innerRingPts[r][i];
      const iB = innerRingPts[r][i + 1];
      const iC = innerRingPts[r + 1][i + 1];
      const iD = innerRingPts[r + 1][i];
      pushTri(iA, iC, iB);
      pushTri(iA, iD, iC);
    }

    // Cap front-right vertical slit edge (i = 0)
    pushTri(ringPts[r][0], ringPts[r + 1][0], innerRingPts[r + 1][0]);
    pushTri(ringPts[r][0], innerRingPts[r + 1][0], innerRingPts[r][0]);
    // Cap front-left vertical slit edge (i = segments)
    pushTri(ringPts[r][segments], innerRingPts[r + 1][segments], ringPts[r + 1][segments]);
    pushTri(ringPts[r][segments], innerRingPts[r][segments], innerRingPts[r + 1][segments]);
  }

  // Cap bottom hem rim
  for (let i = 0; i < segments; i += 1) {
    pushTri(ringPts[0][i], innerRingPts[0][i], innerRingPts[0][i + 1]);
    pushTri(ringPts[0][i], innerRingPts[0][i + 1], ringPts[0][i + 1]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.computeVertexNormals();
  return geom;
}

export interface PolygonCharacterGeometries {
  headMale: THREE.BufferGeometry;
  headFemale: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  ear: THREE.BufferGeometry;
  pelvisMale: THREE.BufferGeometry;
  pelvisFemale: THREE.BufferGeometry;
  torsoMale: THREE.BufferGeometry;
  torsoFemale: THREE.BufferGeometry;
  coatTailMale: THREE.BufferGeometry;
  coatTailFemale: THREE.BufferGeometry;
  skirtHip: THREE.BufferGeometry;
  skirtLower: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  upperArmShortTop: THREE.BufferGeometry;
  upperArmShortSkin: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  forearmRolledTop: THREE.BufferGeometry;
  forearmRolledSkin: THREE.BufferGeometry;
  rolledCuff: THREE.BufferGeometry;
  handPalm: THREE.BufferGeometry;
  thumb: THREE.BufferGeometry;
  thighMale: THREE.BufferGeometry;
  thighFemale: THREE.BufferGeometry;
  shinMale: THREE.BufferGeometry;
  shinFemale: THREE.BufferGeometry;
  shoeMale: THREE.BufferGeometry;
  shoeFemale: THREE.BufferGeometry;
  beardFull: THREE.BufferGeometry;
  mustache: THREE.BufferGeometry;
  tieBlade: THREE.BufferGeometry;
  collarWing: THREE.BufferGeometry;
  hairCap: THREE.BufferGeometry;
  hairQuiff: THREE.BufferGeometry;
  hairLockLong: THREE.BufferGeometry;
  hairLockBob: THREE.BufferGeometry;
  hairPonytail: THREE.BufferGeometry;
  hairBackCascade: THREE.BufferGeometry;
  hairCurlyClump: THREE.BufferGeometry;
}

let cachedGeos: PolygonCharacterGeometries | null = null;

/**
 * Cached singleton sculpted faceted geometries closely faithful to the Synty POLYGON Office Pack.
 * Built once and shared across all Willow HQ characters for sharp silhouettes and high FPS.
 */
export function getPolygonCharacterGeometries(): PolygonCharacterGeometries {
  if (cachedGeos) return cachedGeos;

  // Angular Synty Male Head: chiseled square jaw, clean flat cheek planes, distinct brow overhang
  const headMale = createLoftedFacetedMesh(
    [
      { y: -0.125, rx: 0.052, rz: 0.056, offsetZ: 0.024 },
      { y: -0.088, rx: 0.095, rz: 0.1, offsetZ: 0.018 },
      {
        y: -0.02,
        rx: 0.114,
        rz: 0.116,
        offsetZ: 0.01,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.35 ? 0.96 : 1.0 }),
      },
      {
        y: 0.045,
        rx: 0.118,
        rz: 0.122,
        offsetZ: 0.008,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.35 ? 1.05 : 1.0 }),
      },
      { y: 0.116, rx: 0.106, rz: 0.114, offsetZ: -0.004 },
      { y: 0.156, rx: 0.068, rz: 0.08, offsetZ: -0.008 },
    ],
    8,
  );

  // Angular Synty Female Head: refined heart-tapered jaw, clean crisp cheeks, delicate brow
  const headFemale = createLoftedFacetedMesh(
    [
      { y: -0.12, rx: 0.04, rz: 0.046, offsetZ: 0.022 },
      { y: -0.086, rx: 0.084, rz: 0.09, offsetZ: 0.016 },
      {
        y: -0.018,
        rx: 0.108,
        rz: 0.112,
        offsetZ: 0.01,
        shape: (a) => ({ sx: 1.02, sz: Math.sin(a) > 0.35 ? 0.96 : 1.0 }),
      },
      {
        y: 0.046,
        rx: 0.112,
        rz: 0.116,
        offsetZ: 0.006,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.35 ? 1.02 : 1.0 }),
      },
      { y: 0.114, rx: 0.102, rz: 0.11, offsetZ: -0.004 },
      { y: 0.152, rx: 0.064, rz: 0.076, offsetZ: -0.008 },
    ],
    8,
  );

  const neck = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.068, rz: 0.064 },
      { y: 0.055, rx: 0.052, rz: 0.052 },
      { y: 0.13, rx: 0.048, rz: 0.05 },
    ],
    6,
  );

  const ear = createLoftedFacetedMesh(
    [
      { y: -0.032, rx: 0.012, rz: 0.016 },
      { y: 0.0, rx: 0.018, rz: 0.026 },
      { y: 0.032, rx: 0.014, rz: 0.02 },
    ],
    5,
  );

  const pelvisMale = createLoftedFacetedMesh(
    [
      { y: -0.075, rx: 0.148, rz: 0.104 },
      { y: 0.015, rx: 0.162, rz: 0.112 },
      { y: 0.095, rx: 0.154, rz: 0.106 },
    ],
    8,
  );

  const pelvisFemale = createLoftedFacetedMesh(
    [
      { y: -0.075, rx: 0.156, rz: 0.108 },
      { y: 0.01, rx: 0.168, rz: 0.114 },
      { y: 0.095, rx: 0.128, rz: 0.094 },
    ],
    8,
  );

  // Broad-shouldered V-tapered Synty Male Torso
  const torsoMale = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.154, rz: 0.106 },
      { y: 0.15, rx: 0.172, rz: 0.116, offsetZ: 0.004 },
      { y: 0.34, rx: 0.214, rz: 0.132, offsetZ: 0.01 },
      { y: 0.455, rx: 0.228, rz: 0.114, offsetZ: 0.002 },
      { y: 0.515, rx: 0.134, rz: 0.086 },
    ],
    8,
  );

  // Slim hourglass Synty Female Torso with clean sculpted chest facets
  const torsoFemale = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.126, rz: 0.092 },
      { y: 0.14, rx: 0.122, rz: 0.09 },
      {
        y: 0.3,
        rx: 0.168,
        rz: 0.124,
        offsetZ: 0.018,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.25 ? 1.12 : 0.94 }),
      },
      { y: 0.435, rx: 0.18, rz: 0.098, offsetZ: 0.004 },
      { y: 0.495, rx: 0.11, rz: 0.078 },
    ],
    8,
  );

  // Open-front blazer coat tails (cleanly clears pelvis/belt with crisp split front)
  const coatTailMale = createOpenCoatTail(
    [
      { y: -0.21, rx: 0.2, rz: 0.146 },
      { y: -0.06, rx: 0.192, rz: 0.14 },
      { y: 0.055, rx: 0.18, rz: 0.13 },
    ],
    7,
  );

  const coatTailFemale = createOpenCoatTail(
    [
      { y: -0.17, rx: 0.196, rz: 0.14 },
      { y: -0.05, rx: 0.184, rz: 0.132 },
      { y: 0.055, rx: 0.148, rz: 0.114 },
    ],
    7,
  );

  // Two-piece animated Pencil/A-line Skirt so sitting bends cleanly over the lap without clipping!
  const skirtHip = createLoftedFacetedMesh(
    [
      { y: -0.08, rx: 0.176, rz: 0.122 },
      { y: 0.015, rx: 0.172, rz: 0.118 },
      { y: 0.095, rx: 0.134, rz: 0.098 },
    ],
    8,
  );

  const skirtLower = createLoftedFacetedMesh(
    [
      { y: -0.4, rx: 0.176, rz: 0.134 },
      { y: -0.2, rx: 0.184, rz: 0.13 },
      { y: 0.02, rx: 0.176, rz: 0.122 },
    ],
    8,
  );

  // Faceted Arms (Full sleeve, Short sleeve + bare arm, Rolled sleeve + bare forearm)
  const upperArm = createLoftedFacetedMesh(
    [
      { y: -0.27, rx: 0.044, rz: 0.044 },
      { y: -0.13, rx: 0.054, rz: 0.054 },
      { y: -0.02, rx: 0.062, rz: 0.06 },
      { y: 0.032, rx: 0.054, rz: 0.052 },
      { y: 0.056, rx: 0.034, rz: 0.034 },
    ],
    6,
  );

  const upperArmShortTop = createLoftedFacetedMesh(
    [
      { y: -0.135, rx: 0.058, rz: 0.058 },
      { y: -0.02, rx: 0.062, rz: 0.06 },
      { y: 0.032, rx: 0.054, rz: 0.052 },
      { y: 0.056, rx: 0.034, rz: 0.034 },
    ],
    6,
  );

  const upperArmShortSkin = createLoftedFacetedMesh(
    [
      { y: -0.27, rx: 0.04, rz: 0.04 },
      { y: -0.12, rx: 0.046, rz: 0.046 },
    ],
    6,
  );

  const forearm = createLoftedFacetedMesh(
    [
      { y: -0.245, rx: 0.032, rz: 0.03 },
      { y: -0.1, rx: 0.044, rz: 0.044 },
      { y: 0.02, rx: 0.044, rz: 0.044 },
    ],
    6,
  );

  const forearmRolledTop = createLoftedFacetedMesh(
    [
      { y: -0.095, rx: 0.048, rz: 0.048 },
      { y: 0.02, rx: 0.046, rz: 0.046 },
    ],
    6,
  );

  const forearmRolledSkin = createLoftedFacetedMesh(
    [
      { y: -0.245, rx: 0.03, rz: 0.028 },
      { y: -0.085, rx: 0.04, rz: 0.04 },
    ],
    6,
  );

  const rolledCuff = createLoftedFacetedMesh(
    [
      { y: -0.026, rx: 0.056, rz: 0.056 },
      { y: 0.026, rx: 0.052, rz: 0.052 },
    ],
    6,
  );

  // Iconic Synty Sculpted Faceted Hand (crisp tapered finger blade + separate thumb)
  const handPalm = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.032, rz: 0.024 },
      { y: -0.05, rx: 0.046, rz: 0.024, offsetZ: 0.004 },
      { y: -0.105, rx: 0.044, rz: 0.02, offsetZ: 0.012 },
      { y: -0.155, rx: 0.032, rz: 0.014, offsetZ: 0.026 },
    ],
    6,
  );

  const thumb = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.016, rz: 0.015 },
      { y: -0.045, rx: 0.014, rz: 0.013, offsetZ: 0.008 },
      { y: -0.082, rx: 0.01, rz: 0.01, offsetZ: 0.014 },
    ],
    5,
  );

  // Angular Synty Legs (distinct masculine trouser legs vs slender feminine legs)
  const thighMale = createLoftedFacetedMesh(
    [
      { y: -0.43, rx: 0.058, rz: 0.062, offsetZ: 0.008 },
      { y: -0.21, rx: 0.072, rz: 0.076, offsetZ: 0.004 },
      { y: 0.02, rx: 0.082, rz: 0.082 },
    ],
    6,
  );

  const thighFemale = createLoftedFacetedMesh(
    [
      { y: -0.43, rx: 0.048, rz: 0.052, offsetZ: 0.006 },
      { y: -0.21, rx: 0.062, rz: 0.066, offsetZ: 0.003 },
      { y: 0.02, rx: 0.074, rz: 0.074 },
    ],
    6,
  );

  const shinMale = createLoftedFacetedMesh(
    [
      { y: -0.41, rx: 0.042, rz: 0.046 },
      { y: -0.16, rx: 0.058, rz: 0.062, offsetZ: -0.008 },
      { y: 0.02, rx: 0.056, rz: 0.058 },
    ],
    6,
  );

  const shinFemale = createLoftedFacetedMesh(
    [
      { y: -0.41, rx: 0.032, rz: 0.036 },
      { y: -0.16, rx: 0.048, rz: 0.054, offsetZ: -0.01 },
      { y: 0.02, rx: 0.046, rz: 0.048 },
    ],
    6,
  );

  // Faceted Dress Oxford / Loafer
  const shoeMale = createLoftedFacetedMesh(
    [
      { y: -0.055, rx: 0.052, rz: 0.122, offsetZ: 0.044 },
      { y: -0.014, rx: 0.054, rz: 0.116, offsetZ: 0.042 },
      { y: 0.032, rx: 0.044, rz: 0.062, offsetZ: 0.002 },
    ],
    6,
  );

  // Sleek Tapered Low-Poly Flat / Office Heel
  const shoeFemale = createLoftedFacetedMesh(
    [
      { y: -0.054, rx: 0.04, rz: 0.112, offsetZ: 0.042 },
      { y: -0.02, rx: 0.042, rz: 0.106, offsetZ: 0.04 },
      { y: 0.016, rx: 0.036, rz: 0.054, offsetZ: -0.004 },
    ],
    6,
  );

  // Sculpted 3D Low-Poly Full Beard (wraps cleanly around chin/jaw with zero skin peeking!)
  const beardFull = createLoftedFacetedMesh(
    [
      { y: -0.15, rx: 0.06, rz: 0.066, offsetZ: 0.048 },
      { y: -0.1, rx: 0.114, rz: 0.108, offsetZ: 0.042 },
      { y: -0.042, rx: 0.124, rz: 0.102, offsetZ: 0.032 },
    ],
    8,
  );

  const mustache = createLoftedFacetedMesh(
    [
      { y: -0.014, rx: 0.068, rz: 0.022 },
      { y: 0.012, rx: 0.056, rz: 0.02 },
    ],
    6,
  );

  // Sculpted Tapered Tie Blade
  const tieBlade = createLoftedFacetedMesh(
    [
      { y: -0.25, rx: 0.006, rz: 0.008 },
      { y: -0.21, rx: 0.026, rz: 0.01 },
      { y: -0.02, rx: 0.016, rz: 0.01 },
      { y: 0.02, rx: 0.022, rz: 0.014 },
    ],
    4,
  );

  // Sculpted Folded Shirt Collar Wing
  const collarWing = createLoftedFacetedMesh(
    [
      { y: -0.055, rx: 0.01, rz: 0.014 },
      { y: 0.0, rx: 0.034, rz: 0.016 },
      { y: 0.038, rx: 0.032, rz: 0.016 },
    ],
    4,
  );

  // Sculpted Faceted Hair Cap (hugs top & back of cranium cleanly without clipping forehead!)
  const hairCap = createLoftedFacetedMesh(
    [
      {
        y: -0.055,
        rx: 0.118,
        rz: 0.118,
        offsetZ: -0.022,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.2 ? 0.35 : 1.04 }),
      },
      {
        y: 0.025,
        rx: 0.128,
        rz: 0.128,
        offsetZ: -0.016,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) > 0.35 ? 0.55 : 1.04 }),
      },
      {
        y: 0.095,
        rx: 0.126,
        rz: 0.132,
        offsetZ: -0.006,
        shape: (a) => ({ sx: 1.02, sz: Math.sin(a) > 0.45 ? 0.92 : 1.04 }),
      },
      { y: 0.145, rx: 0.104, rz: 0.114, offsetZ: -0.004 },
      { y: 0.175, rx: 0.056, rz: 0.068, offsetZ: -0.006 },
    ],
    8,
  );

  // Tousled Swept Executive Quiff (like Screenshot_12 left guy!)
  const hairQuiff = createLoftedFacetedMesh(
    [
      { y: -0.02, rx: 0.075, rz: 0.095, offsetZ: -0.02 },
      { y: 0.025, rx: 0.115, rz: 0.135, offsetX: 0.012, offsetZ: 0.02 },
      { y: 0.068, rx: 0.092, rz: 0.108, offsetX: 0.025, offsetZ: 0.048 },
      { y: 0.092, rx: 0.042, rz: 0.055, offsetX: 0.032, offsetZ: 0.06 },
    ],
    6,
  );

  // Curved Tapering Faceted Long Hair Lock (frames cheeks & collarbone gracefully!)
  const hairLockLong = createLoftedFacetedMesh(
    [
      { y: -0.34, rx: 0.014, rz: 0.018, offsetZ: 0.018 },
      { y: -0.22, rx: 0.032, rz: 0.044, offsetZ: 0.01 },
      { y: -0.09, rx: 0.042, rz: 0.058, offsetZ: 0.004 },
      { y: 0.02, rx: 0.036, rz: 0.052, offsetZ: 0.0 },
    ],
    5,
  );

  // Jawline-Framing Faceted Bob Lock
  const hairLockBob = createLoftedFacetedMesh(
    [
      { y: -0.19, rx: 0.018, rz: 0.026, offsetZ: 0.02 },
      { y: -0.1, rx: 0.04, rz: 0.062, offsetZ: 0.008 },
      { y: 0.01, rx: 0.038, rz: 0.058, offsetZ: 0.0 },
    ],
    5,
  );

  // High-Arcing Faceted Ponytail (like Screenshot_14 kneeling woman!)
  const hairPonytail = createLoftedFacetedMesh(
    [
      { y: -0.26, rx: 0.016, rz: 0.022, offsetZ: -0.1 },
      { y: -0.16, rx: 0.044, rz: 0.05, offsetZ: -0.125 },
      { y: -0.04, rx: 0.058, rz: 0.064, offsetZ: -0.11 },
      { y: 0.05, rx: 0.048, rz: 0.052, offsetZ: -0.055 },
      { y: 0.02, rx: 0.026, rz: 0.028, offsetZ: 0.0 },
    ],
    6,
  );

  // Curved Tapered Back Hair Cascade (for longwave / bob back silhouette)
  const hairBackCascade = createLoftedFacetedMesh(
    [
      { y: -0.32, rx: 0.095, rz: 0.024, offsetZ: -0.015 },
      { y: -0.18, rx: 0.132, rz: 0.048, offsetZ: -0.01 },
      { y: -0.04, rx: 0.138, rz: 0.056, offsetZ: 0.0 },
      { y: 0.06, rx: 0.118, rz: 0.046, offsetZ: 0.008 },
    ],
    6,
  );

  // Crisp Low-Poly Faceted Curl Clump
  const hairCurlyClump = createLoftedFacetedMesh(
    [
      { y: -0.05, rx: 0.032, rz: 0.032 },
      { y: 0.0, rx: 0.062, rz: 0.062 },
      { y: 0.055, rx: 0.036, rz: 0.036 },
    ],
    5,
  );

  cachedGeos = {
    headMale,
    headFemale,
    neck,
    ear,
    pelvisMale,
    pelvisFemale,
    torsoMale,
    torsoFemale,
    coatTailMale,
    coatTailFemale,
    skirtHip,
    skirtLower,
    upperArm,
    upperArmShortTop,
    upperArmShortSkin,
    forearm,
    forearmRolledTop,
    forearmRolledSkin,
    rolledCuff,
    handPalm,
    thumb,
    thighMale,
    thighFemale,
    shinMale,
    shinFemale,
    shoeMale,
    shoeFemale,
    beardFull,
    mustache,
    tieBlade,
    collarWing,
    hairCap,
    hairQuiff,
    hairLockLong,
    hairLockBob,
    hairPonytail,
    hairBackCascade,
    hairCurlyClump,
  };

  return cachedGeos;
}
