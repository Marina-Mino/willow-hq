import * as THREE from 'three';
import { createLoftedFacetedMesh } from '../characters/polygonMeshBuilder';

export interface PolygonPropGeometries {
  planterPot: THREE.BufferGeometry;
  palmFrond: THREE.BufferGeometry;
  snakeLeaf: THREE.BufferGeometry;
  beanbag: THREE.BufferGeometry;
  coffeeCup: THREE.BufferGeometry;
  coffeeLid: THREE.BufferGeometry;
  trashBin: THREE.BufferGeometry;
  chairBack: THREE.BufferGeometry;
  chairSeat: THREE.BufferGeometry;
  trophyCup: THREE.BufferGeometry;
  globeSphere: THREE.BufferGeometry;
  treeTrunk: THREE.BufferGeometry;
  foliageCrown: THREE.BufferGeometry;
  willowDrape: THREE.BufferGeometry;
  donutTorus: THREE.BufferGeometry;
  barstoolSeat: THREE.BufferGeometry;
}

let cachedPropGeos: PolygonPropGeometries | null = null;

/**
 * Cached singleton flat-shaded faceted low-poly prop geometries matching
 * the Synty POLYGON Office Pack aesthetic across all 3 storeys of Willow HQ.
 */
export function getPolygonPropGeometries(): PolygonPropGeometries {
  if (cachedPropGeos) return cachedPropGeos;

  // Sculpted tapered hexagonal modern planter pot
  const planterPot = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.21, rz: 0.21 },
      { y: 0.36, rx: 0.28, rz: 0.28 },
      { y: 0.44, rx: 0.3, rz: 0.3 },
      { y: 0.48, rx: 0.27, rz: 0.27 },
    ],
    6,
  );

  // Arching Synty faceted palm leaf frond (curves upward and gracefully outward along +Z)
  const palmFrond = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.022, rz: 0.014, offsetZ: 0.0 },
      { y: 0.28, rx: 0.095, rz: 0.018, offsetZ: 0.14 },
      { y: 0.44, rx: 0.145, rz: 0.016, offsetZ: 0.36 },
      { y: 0.46, rx: 0.125, rz: 0.014, offsetZ: 0.62 },
      { y: 0.32, rx: 0.075, rz: 0.012, offsetZ: 0.86 },
      { y: 0.12, rx: 0.012, rz: 0.008, offsetZ: 1.04 },
    ],
    4,
  );

  // Upright tapered faceted snake-plant sword blade
  const snakeLeaf = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.036, rz: 0.012 },
      { y: 0.22, rx: 0.056, rz: 0.012, offsetZ: 0.02 },
      { y: 0.46, rx: 0.044, rz: 0.01, offsetZ: 0.05 },
      { y: 0.66, rx: 0.008, rz: 0.006, offsetZ: 0.07 },
    ],
    4,
  );

  // Slumped cozy Synty low-poly beanbag chair (like Screenshot_05!)
  const beanbag = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.44, rz: 0.46 },
      { y: 0.18, rx: 0.56, rz: 0.58, offsetZ: 0.02 },
      {
        y: 0.38,
        rx: 0.48,
        rz: 0.52,
        offsetZ: -0.05,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) < 0 ? 1.15 : 0.85 }),
      },
      {
        y: 0.56,
        rx: 0.34,
        rz: 0.36,
        offsetZ: -0.14,
        shape: (a) => ({ sx: 1.0, sz: Math.sin(a) < 0 ? 1.12 : 0.78 }),
      },
      { y: 0.68, rx: 0.16, rz: 0.16, offsetZ: -0.18 },
    ],
    7,
  );

  // Takeaway coffee cup + stepped white dome lid (like Screenshot_01 & Screenshot_09!)
  const coffeeCup = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.034, rz: 0.034 },
      { y: 0.125, rx: 0.048, rz: 0.048 },
    ],
    7,
  );

  const coffeeLid = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.053, rz: 0.053 },
      { y: 0.014, rx: 0.052, rz: 0.052 },
      { y: 0.026, rx: 0.042, rz: 0.042 },
    ],
    7,
  );

  // Tapered 8-sided office trash bin (like Screenshot_11!)
  const trashBin = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.14, rz: 0.14 },
      { y: 0.34, rx: 0.2, rz: 0.2 },
      { y: 0.38, rx: 0.215, rz: 0.215 },
    ],
    8,
  );

  // Sculpted faceted ergonomic office chair backrest (tapers toward lumbar & shoulders!)
  const chairBack = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.22, rz: 0.036 },
      { y: 0.16, rx: 0.25, rz: 0.042, offsetZ: -0.016 },
      { y: 0.42, rx: 0.26, rz: 0.04, offsetZ: 0.008 },
      { y: 0.58, rx: 0.21, rz: 0.034, offsetZ: 0.024 },
    ],
    6,
  );

  // Contoured office chair seat cushion
  const chairSeat = createLoftedFacetedMesh(
    [
      { y: -0.045, rx: 0.26, rz: 0.25 },
      { y: 0.01, rx: 0.285, rz: 0.275 },
      { y: 0.045, rx: 0.265, rz: 0.26 },
    ],
    8,
  );

  // Golden executive trophy chalice (like Screenshot_09!)
  const trophyCup = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.075, rz: 0.075 },
      { y: 0.04, rx: 0.06, rz: 0.06 },
      { y: 0.09, rx: 0.028, rz: 0.028 },
      { y: 0.16, rx: 0.068, rz: 0.068 },
      { y: 0.27, rx: 0.095, rz: 0.095 },
      { y: 0.3, rx: 0.088, rz: 0.088 },
    ],
    6,
  );

  // Low-poly Earth globe (icosahedron detail 1, crisp flat-shaded facets!)
  const globeSphere = new THREE.IcosahedronGeometry(0.16, 1).toNonIndexed();
  globeSphere.computeVertexNormals();

  // Sculpted angular outdoor tree trunk (flared root base -> organic slight lean)
  const treeTrunk = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.38, rz: 0.36 },
      { y: 0.55, rx: 0.24, rz: 0.24, offsetX: 0.03 },
      { y: 1.5, rx: 0.2, rz: 0.19, offsetX: -0.04, offsetZ: 0.03 },
      { y: 2.45, rx: 0.14, rz: 0.14, offsetX: 0.02 },
    ],
    6,
  );

  // Faceted Synty outdoor tree foliage cluster (pure crisp triangles, detail 0 icosahedron!)
  const foliageCrown = new THREE.IcosahedronGeometry(1.18, 0).toNonIndexed();
  foliageCrown.computeVertexNormals();

  // Faceted drooping Willow frond cluster
  const willowDrape = createLoftedFacetedMesh(
    [
      { y: -1.15, rx: 0.06, rz: 0.06, offsetZ: 0.08 },
      { y: -0.55, rx: 0.22, rz: 0.2, offsetZ: 0.04 },
      { y: 0.0, rx: 0.26, rz: 0.24 },
      { y: 0.32, rx: 0.12, rz: 0.12 },
    ],
    5,
  );

  // Low-poly frosted donut
  const donutTorus = new THREE.TorusGeometry(0.055, 0.024, 5, 8).toNonIndexed();
  donutTorus.computeVertexNormals();

  // Sculpted kitchen island swivel barstool seat
  const barstoolSeat = createLoftedFacetedMesh(
    [
      { y: 0.0, rx: 0.16, rz: 0.16 },
      { y: 0.06, rx: 0.21, rz: 0.2 },
      { y: 0.1, rx: 0.19, rz: 0.18 },
    ],
    8,
  );

  cachedPropGeos = {
    planterPot,
    palmFrond,
    snakeLeaf,
    beanbag,
    coffeeCup,
    coffeeLid,
    trashBin,
    chairBack,
    chairSeat,
    trophyCup,
    globeSphere,
    treeTrunk,
    foliageCrown,
    willowDrape,
    donutTorus,
    barstoolSeat,
  };

  return cachedPropGeos;
}
