import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { LabelSprite } from '../structure/LabelSprite';
import type {
  CharacterAnimation,
  CharacterAppearanceProfile,
  CharacterEmote,
  CharacterExpression,
} from './characterTypes';
import { getEmoteTexture } from './faceTextures';
import { getPolygonCharacterGeometries } from './polygonMeshBuilder';

export interface StylizedCharacterProps {
  position?: [number, number, number];
  rotationY?: number;
  appearance: CharacterAppearanceProfile;
  animation: CharacterAnimation;
  expression: CharacterExpression;
  emote?: CharacterEmote;
  nameLabel?: string;
  subLabel?: string;
  statusColor?: string;
  isSelected?: boolean;
  showLabel?: boolean;
  phaseOffset?: number;
  onClick?: () => void;
}

/**
 * Synty POLYGON Office Pack inspired articulated 3D character rig ("Lively Agent Package").
 *
 * Key visual hallmarks:
 * - 100% faceted flat-shaded lofted geometry (zero rubbery spheres or rigid cylinder tubes)
 * - Distinct masculine & feminine anatomical silhouettes, open-front blazer coat tails, articulated pencil skirts,
 *   folded shirt collars, tapered ties with clips, rolled/short sleeves, and sculpted hands with angled thumbs
 * - Authentic minimalist Synty faces with animated 3D sculpted eyebrows, rectangular glasses, headsets, and 3D beards
 * - Organic contrapposto poses (hip weight shift, counter-rotated torso, relaxed elbows, splayed stance)
 */
export function StylizedCharacter({
  position = [0, 0, 0],
  rotationY = 0,
  appearance,
  animation,
  expression,
  emote = 'none',
  nameLabel,
  subLabel,
  statusColor = '#22C55E',
  isSelected = false,
  showLabel = true,
  phaseOffset = 0,
  onClick,
}: StylizedCharacterProps) {
  const [hovered, setHovered] = useState(false);

  const rootRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const skirtLowerRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  // Animated 3D sculpted eyebrows (Synty expressive focus)
  const lBrowRef = useRef<THREE.Mesh>(null);
  const rBrowRef = useRef<THREE.Mesh>(null);

  // 2-bone arm hierarchy refs
  const lShoulderRef = useRef<THREE.Group>(null);
  const lElbowRef = useRef<THREE.Group>(null);
  const rShoulderRef = useRef<THREE.Group>(null);
  const rElbowRef = useRef<THREE.Group>(null);

  // 2-bone leg hierarchy refs
  const lHipRef = useRef<THREE.Group>(null);
  const lKneeRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);
  const rKneeRef = useRef<THREE.Group>(null);

  const emoteRef = useRef<THREE.Sprite>(null);
  const labelGroupRef = useRef<THREE.Group>(null);
  const tempWorldPos = useMemo(() => new THREE.Vector3(), []);

  const geos = useMemo(() => getPolygonCharacterGeometries(), []);
  const emoteTex = useMemo(() => getEmoteTexture(emote), [emote]);

  const isFem = appearance.silhouette === 'feminine';
  const isSkirt = appearance.bottomStyle === 'skirt';
  const buildScaleX =
    appearance.bodyBuild === 'slim'
      ? isFem
        ? 0.96
        : 0.92
      : appearance.bodyBuild === 'broad'
        ? 1.08
        : 1.0;

  const shoulderX = (isFem ? 0.162 : 0.198) * buildScaleX;
  const hipX = (isFem ? 0.088 : 0.098) * buildScaleX;

  const isSeatedAnim =
    animation === 'sitting' || animation === 'typing' || animation === 'looking';

  const sleeveColor =
    appearance.outfitStyle === 'vest' ? appearance.shirtColor : appearance.topColor;
  const collarShirtColor =
    appearance.outfitStyle === 'blouse' || appearance.outfitStyle === 'shirt-tie'
      ? appearance.topColor
      : appearance.shirtColor;

  useFrame(({ clock, camera }, delta) => {
    const t = clock.getElapsedTime() + phaseOffset;
    const k = Math.min(1, delta * 11);

    // Hide overhead nameplate during close & medium portrait/room views (< 5.5m) so scenes stay cinema-clean
    if (labelGroupRef.current && rootRef.current) {
      rootRef.current.getWorldPosition(tempWorldPos);
      tempWorldPos.y += isSeatedAnim ? 1.2 : 1.45;
      const dist = camera.position.distanceTo(tempWorldPos);
      labelGroupRef.current.visible = showLabel && dist >= 5.5;
    }

    // Organic contrapposto defaults (never stiff or rigidly symmetric!)
    // Note: in Three.js XYZ Euler, lShZ < 0 swings -X left arm OUTWARD, rShZ > 0 swings +X right arm OUTWARD.
    let pelvisY = isSeatedAnim ? 0.56 : 0.895;
    let pelvisRotY = isSeatedAnim ? 0 : 0.14;
    let pelvisRotZ = isSeatedAnim ? 0 : -0.032;

    let torsoRotX = 0;
    let torsoRotY = isSeatedAnim ? 0 : -0.1;
    let torsoRotZ = isSeatedAnim ? 0 : 0.04;

    let headX = 0;
    let headY = 0;
    let headZ = isSeatedAnim ? 0 : -0.045;

    let lShX = 0.06;
    let lShZ = -0.1;
    let lElbX = -0.26;
    let rShX = -0.05;
    let rShZ = 0.1;
    let rElbX = -0.34;

    let lHipX = isSeatedAnim ? -1.48 : -0.04;
    let lHipZ = isSeatedAnim ? (isFem ? -0.06 : 0.04) : 0.055;
    let lKneeX = isSeatedAnim ? 1.48 : 0.08;
    let rHipX = isSeatedAnim ? -1.48 : 0.03;
    let rHipZ = isSeatedAnim ? (isFem ? 0.06 : -0.04) : -0.075;
    let rKneeX = isSeatedAnim ? 1.48 : 0.02;

    let skirtRotX = isSeatedAnim ? -1.42 : 0;

    switch (animation) {
      case 'walking': {
        const phase = t * 8.6;
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        pelvisY = 0.895 + Math.abs(c) * 0.036;
        pelvisRotY = -s * 0.11;
        pelvisRotZ = s * 0.025;
        torsoRotX = 0.06;
        torsoRotY = s * 0.14;
        torsoRotZ = -s * 0.02;
        lHipX = s * 0.54;
        rHipX = -s * 0.54;
        lHipZ = 0.02;
        rHipZ = -0.02;
        lKneeX = Math.max(0.06, -c * 0.54 + 0.12);
        rKneeX = Math.max(0.06, c * 0.54 + 0.12);
        lShX = -s * 0.44;
        rShX = s * 0.44;
        lShZ = -0.09;
        rShZ = 0.09;
        lElbX = -0.28 - Math.max(0, s * 0.26);
        rElbX = -0.28 - Math.max(0, -s * 0.26);
        headY = Math.sin(t * 1.2) * 0.06;
        headZ = 0;
        skirtRotX = -Math.abs(s) * 0.18;
        break;
      }
      case 'typing': {
        pelvisY = 0.56;
        torsoRotX = 0.09 + Math.sin(t * 2.0) * 0.01;
        torsoRotY = Math.sin(t * 0.65) * 0.05;
        lShX = -0.44;
        rShX = -0.44;
        lShZ = 0.06;
        rShZ = -0.06;
        lElbX = -1.14 + Math.sin(t * 12.2) * 0.07;
        rElbX = -1.14 + Math.cos(t * 12.8) * 0.07;
        headY = Math.sin(t * 0.85) * 0.2;
        headX = 0.09 + Math.sin(t * 2.1) * 0.025;
        headZ = Math.sin(t * 0.55) * 0.04;
        break;
      }
      case 'looking': {
        pelvisY = 0.56;
        torsoRotY = Math.sin(t * 0.7) * 0.12;
        lShX = -0.22;
        rShX = -0.22;
        lShZ = -0.06;
        rShZ = 0.06;
        lElbX = -0.7;
        rElbX = -0.7;
        headY = Math.sin(t * 0.8) * 0.42;
        headX = Math.sin(t * 0.5) * 0.07;
        headZ = Math.sin(t * 0.8) * 0.05;
        break;
      }
      case 'sitting': {
        pelvisY = 0.56;
        torsoRotX = 0.03 + Math.sin(t * 1.3) * 0.015;
        torsoRotY = 0.06;
        lShX = -0.22;
        rShX = -0.18;
        lShZ = -0.06;
        rShZ = 0.06;
        lElbX = -0.72;
        rElbX = -0.64;
        headY = Math.sin(t * 0.55) * 0.22;
        headZ = -0.04;
        break;
      }
      case 'talking': {
        pelvisY = 0.895 + Math.sin(t * 2.6) * 0.008;
        pelvisRotY = 0.16;
        torsoRotY = -0.08 + Math.sin(t * 1.6) * 0.06;
        lShX = -0.34 + Math.sin(t * 4.0) * 0.18;
        rShX = -0.4 + Math.cos(t * 4.4) * 0.22;
        lShZ = -0.16;
        rShZ = 0.16;
        lElbX = -0.88 + Math.sin(t * 4.2) * 0.24;
        rElbX = -0.92 + Math.cos(t * 4.5) * 0.26;
        headX = Math.sin(t * 4.8) * 0.06;
        headY = Math.sin(t * 1.4) * 0.16;
        break;
      }
      case 'gesturing': {
        pelvisY = 0.895;
        pelvisRotY = -0.14;
        torsoRotY = 0.12;
        rShX = -0.92 + Math.sin(t * 3.2) * 0.16;
        rShZ = 0.28;
        rElbX = -0.58 + Math.cos(t * 3.2) * 0.18;
        lShX = -0.15;
        lShZ = -0.14;
        lElbX = -0.52;
        headY = Math.sin(t * 1.1) * 0.2;
        break;
      }
      case 'waving': {
        pelvisY = 0.895 + Math.sin(t * 3.8) * 0.01;
        pelvisRotY = -0.14;
        pelvisRotZ = 0.03;
        torsoRotY = 0.12;
        torsoRotZ = -0.04;
        // Raised cheerfully OUT to the right side (+rShZ), 100% clear of the face!
        rShX = -2.28;
        rShZ = 0.48 + Math.sin(t * 9.5) * 0.22;
        rElbX = -0.42 + Math.sin(t * 9.5) * 0.16;
        lShX = 0.06;
        lShZ = -0.14;
        lElbX = -0.38;
        headZ = 0.08;
        headY = -0.05;
        break;
      }
      case 'laughing': {
        pelvisY = 0.895 + Math.abs(Math.sin(t * 8.2)) * 0.025;
        pelvisRotY = -0.14;
        torsoRotX = -0.07;
        torsoRotY = 0.1;
        lShX = -0.34;
        rShX = -0.38;
        lShZ = -0.16;
        rShZ = 0.16;
        lElbX = -0.98 + Math.sin(t * 8.8) * 0.09;
        rElbX = -1.04 + Math.cos(t * 8.8) * 0.09;
        headX = -0.12 + Math.sin(t * 9.6) * 0.06;
        headZ = 0.07;
        break;
      }
      case 'celebrating': {
        pelvisY = 0.895 + Math.abs(Math.sin(t * 7.2)) * 0.11;
        pelvisRotY = Math.sin(t * 3.6) * 0.14;
        lShX = -2.52 + Math.sin(t * 8.0) * 0.14;
        rShX = -2.52 + Math.cos(t * 8.0) * 0.14;
        lShZ = -0.38;
        rShZ = 0.38;
        lElbX = -0.26;
        rElbX = -0.26;
        headX = -0.12;
        headZ = Math.sin(t * 4.0) * 0.08;
        break;
      }
      case 'thinking': {
        pelvisY = 0.895;
        pelvisRotY = 0.18;
        torsoRotY = -0.12;
        rShX = -0.64;
        rShZ = -0.2;
        rElbX = -1.72; // Hand raised naturally toward chin!
        lShX = -0.24;
        lShZ = 0.16;
        lElbX = -1.16;
        headZ = 0.12;
        headX = -0.04;
        headY = Math.sin(t * 0.65) * 0.14;
        break;
      }
      case 'confused': {
        pelvisY = 0.895;
        pelvisRotY = 0.12;
        lShX = -0.34;
        rShX = -0.34;
        lShZ = -0.38;
        rShZ = 0.38;
        lElbX = -0.95;
        rElbX = -0.95;
        headZ = Math.sin(t * 2.0) * 0.18;
        break;
      }
      case 'frustrated': {
        pelvisY = 0.895 + Math.sin(t * 4.8) * 0.01;
        torsoRotX = 0.07;
        lShX = -0.88 + Math.sin(t * 7.0) * 0.14;
        rShX = -0.88 + Math.cos(t * 7.0) * 0.14;
        lShZ = -0.22;
        rShZ = 0.22;
        lElbX = -1.16;
        rElbX = -1.16;
        headY = Math.sin(t * 9.5) * 0.22;
        break;
      }
      case 'tired': {
        pelvisY = 0.865;
        torsoRotX = 0.14;
        lShX = 0.14;
        rShX = 0.14;
        lShZ = -0.08;
        rShZ = 0.08;
        lElbX = -0.15;
        rElbX = -0.15;
        headX = 0.18 + Math.sin(t * 1.1) * 0.05;
        break;
      }
      case 'break': {
        pelvisY = 0.895 + Math.sin(t * 1.5) * 0.006;
        pelvisRotY = 0.2;
        pelvisRotZ = -0.03;
        torsoRotY = -0.14;
        torsoRotZ = 0.035;
        rShX = -0.44;
        rShZ = -0.06;
        rElbX = -1.26 + Math.sin(t * 1.1) * 0.08; // Holding coffee cup comfortably near chest
        lShX = 0.08;
        lShZ = -0.12;
        lElbX = -0.32;
        headY = Math.sin(t * 0.55) * 0.2;
        headZ = -0.05;
        break;
      }
      case 'standing':
      default: {
        pelvisY = 0.895 + Math.sin(t * 1.6) * 0.006;
        torsoRotZ = 0.04 + Math.sin(t * 0.65) * 0.015;
        headY = Math.sin(t * 0.55) * 0.18;
        headZ = -0.045 + Math.sin(t * 0.45) * 0.025;
        break;
      }
    }

    // Smoothly interpolate skeletal transforms
    if (pelvisRef.current) {
      pelvisRef.current.position.y = THREE.MathUtils.lerp(pelvisRef.current.position.y, pelvisY, k);
      pelvisRef.current.rotation.y = THREE.MathUtils.lerp(
        pelvisRef.current.rotation.y,
        pelvisRotY,
        k,
      );
      pelvisRef.current.rotation.z = THREE.MathUtils.lerp(
        pelvisRef.current.rotation.z,
        pelvisRotZ,
        k,
      );
    }
    if (skirtLowerRef.current) {
      skirtLowerRef.current.rotation.x = THREE.MathUtils.lerp(
        skirtLowerRef.current.rotation.x,
        skirtRotX,
        k,
      );
    }
    if (upperBodyRef.current) {
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.x,
        torsoRotX,
        k,
      );
      upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.y,
        torsoRotY,
        k,
      );
      upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.z,
        torsoRotZ,
        k,
      );
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headX, k);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headY, k);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, headZ, k);
    }
    if (lShoulderRef.current) {
      lShoulderRef.current.rotation.x = THREE.MathUtils.lerp(
        lShoulderRef.current.rotation.x,
        lShX,
        k,
      );
      lShoulderRef.current.rotation.z = THREE.MathUtils.lerp(
        lShoulderRef.current.rotation.z,
        lShZ,
        k,
      );
    }
    if (lElbowRef.current) {
      lElbowRef.current.rotation.x = THREE.MathUtils.lerp(
        lElbowRef.current.rotation.x,
        lElbX,
        k,
      );
    }
    if (rShoulderRef.current) {
      rShoulderRef.current.rotation.x = THREE.MathUtils.lerp(
        rShoulderRef.current.rotation.x,
        rShX,
        k,
      );
      rShoulderRef.current.rotation.z = THREE.MathUtils.lerp(
        rShoulderRef.current.rotation.z,
        rShZ,
        k,
      );
    }
    if (rElbowRef.current) {
      rElbowRef.current.rotation.x = THREE.MathUtils.lerp(
        rElbowRef.current.rotation.x,
        rElbX,
        k,
      );
    }
    if (lHipRef.current) {
      lHipRef.current.rotation.x = THREE.MathUtils.lerp(lHipRef.current.rotation.x, lHipX, k);
      lHipRef.current.rotation.z = THREE.MathUtils.lerp(lHipRef.current.rotation.z, lHipZ, k);
    }
    if (lKneeRef.current) {
      lKneeRef.current.rotation.x = THREE.MathUtils.lerp(lKneeRef.current.rotation.x, lKneeX, k);
    }
    if (rHipRef.current) {
      rHipRef.current.rotation.x = THREE.MathUtils.lerp(rHipRef.current.rotation.x, rHipX, k);
      rHipRef.current.rotation.z = THREE.MathUtils.lerp(rHipRef.current.rotation.z, rHipZ, k);
    }
    if (rKneeRef.current) {
      rKneeRef.current.rotation.x = THREE.MathUtils.lerp(rKneeRef.current.rotation.x, rKneeX, k);
    }

    // Animate 3D sculpted eyebrows cleanly for expression readability
    let lBrowY = 0.036;
    let rBrowY = 0.036;
    let lBrowRotZ = isFem ? 0.05 : 0.0;
    let rBrowRotZ = isFem ? -0.05 : 0.0;

    switch (expression) {
      case 'focused':
        lBrowY = 0.032;
        rBrowY = 0.032;
        lBrowRotZ = -0.14;
        rBrowRotZ = 0.14;
        break;
      case 'happy':
      case 'laughing':
      case 'celebrating':
        lBrowY = 0.044;
        rBrowY = 0.044;
        lBrowRotZ = 0.12;
        rBrowRotZ = -0.12;
        break;
      case 'thinking':
        lBrowY = 0.033;
        rBrowY = 0.046;
        lBrowRotZ = -0.06;
        rBrowRotZ = -0.16;
        break;
      case 'confused':
        lBrowY = 0.046;
        rBrowY = 0.032;
        lBrowRotZ = 0.2;
        rBrowRotZ = 0.12;
        break;
      case 'frustrated':
        lBrowY = 0.028;
        rBrowY = 0.028;
        lBrowRotZ = -0.32;
        rBrowRotZ = 0.32;
        break;
      case 'tired':
      case 'offline':
        lBrowY = 0.03;
        rBrowY = 0.03;
        lBrowRotZ = 0.2;
        rBrowRotZ = -0.2;
        break;
      default:
        break;
    }

    if (lBrowRef.current) {
      lBrowRef.current.position.y = THREE.MathUtils.lerp(lBrowRef.current.position.y, lBrowY, k);
      lBrowRef.current.rotation.z = THREE.MathUtils.lerp(
        lBrowRef.current.rotation.z,
        lBrowRotZ,
        k,
      );
    }
    if (rBrowRef.current) {
      rBrowRef.current.position.y = THREE.MathUtils.lerp(rBrowRef.current.position.y, rBrowY, k);
      rBrowRef.current.rotation.z = THREE.MathUtils.lerp(
        rBrowRef.current.rotation.z,
        rBrowRotZ,
        k,
      );
    }

    if (emoteRef.current && emoteTex) {
      emoteRef.current.position.y = (isSeatedAnim ? 1.78 : 2.12) + Math.sin(t * 3.8) * 0.05;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onClick) return;
    e.stopPropagation();
    onClick();
  };

  const renderArmLimb = (side: -1 | 1) => {
    const isLeft = side === -1;
    const armScaleX = isFem ? 0.84 : 1.0;
    const armScaleZ = isFem ? 0.84 : 1.0;

    return (
      <group
        ref={isLeft ? lShoulderRef : rShoulderRef}
        position={[side * shoulderX, isFem ? 0.422 : 0.436, 0]}
      >
        {/* Upper Arm (Full / Rolled / Short Sleeve) */}
        {appearance.sleeveLength === 'short' ? (
          <group scale={[armScaleX, 1, armScaleZ]}>
            <mesh geometry={geos.upperArmShortTop} castShadow>
              <meshStandardMaterial color={sleeveColor} roughness={0.78} flatShading />
            </mesh>
            {/* Subtle contrast cuff ring on short sleeve */}
            <mesh position={[0, -0.135, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.018, 6]} />
              <meshStandardMaterial
                color={appearance.accentColor}
                roughness={0.75}
                flatShading
              />
            </mesh>
            <mesh geometry={geos.upperArmShortSkin} castShadow>
              <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
            </mesh>
          </group>
        ) : (
          <mesh geometry={geos.upperArm} scale={[armScaleX, 1, armScaleZ]} castShadow>
            <meshStandardMaterial color={sleeveColor} roughness={0.78} flatShading />
          </mesh>
        )}

        {/* Elbow Pivot */}
        <group ref={isLeft ? lElbowRef : rElbowRef} position={[0, -0.265, 0]}>
          {/* Forearm (Full / Rolled Cuff + Skin / Short Bare Skin) */}
          {appearance.sleeveLength === 'short' ? (
            <mesh geometry={geos.forearm} scale={[armScaleX, 1, armScaleZ]} castShadow>
              <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
            </mesh>
          ) : appearance.sleeveLength === 'rolled' ? (
            <group scale={[armScaleX, 1, armScaleZ]}>
              <mesh geometry={geos.forearmRolledTop} castShadow>
                <meshStandardMaterial color={sleeveColor} roughness={0.78} flatShading />
              </mesh>
              <mesh geometry={geos.rolledCuff} position={[0, -0.095, 0]} castShadow>
                <meshStandardMaterial color={sleeveColor} roughness={0.72} flatShading />
              </mesh>
              <mesh geometry={geos.forearmRolledSkin} castShadow>
                <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
              </mesh>
            </group>
          ) : (
            <group scale={[armScaleX, 1, armScaleZ]}>
              <mesh geometry={geos.forearm} castShadow>
                <meshStandardMaterial color={sleeveColor} roughness={0.78} flatShading />
              </mesh>
              {/* Crisp Shirt Cuff peeping below blazer sleeve */}
              {appearance.outfitStyle === 'blazer' && (
                <mesh position={[0, -0.23, 0]}>
                  <cylinderGeometry args={[0.036, 0.034, 0.028, 6]} />
                  <meshStandardMaterial
                    color={appearance.shirtColor}
                    roughness={0.68}
                    flatShading
                  />
                </mesh>
              )}
            </group>
          )}

          {/* Sleek Metallic Wristwatch on Left Wrist */}
          {isLeft && (
            <mesh position={[0, -0.222, 0]} scale={[armScaleX, 1, armScaleZ]}>
              <cylinderGeometry args={[0.038, 0.038, 0.022, 6]} />
              <meshStandardMaterial
                color={isFem ? '#D4AF37' : '#334155'}
                metalness={0.65}
                roughness={0.3}
                flatShading
              />
            </mesh>
          )}

          {/* Sculpted Synty Faceted Hand + Distinct Angled Thumb */}
          <group
            position={[0, -0.242, 0]}
            rotation={[0, side * -0.18, 0]}
            scale={[isFem ? 0.88 : 1.0, isFem ? 0.92 : 1.0, isFem ? 0.88 : 1.0]}
          >
            <mesh geometry={geos.handPalm} castShadow>
              <meshStandardMaterial color={appearance.skinColor} roughness={0.74} flatShading />
            </mesh>
            <mesh
              geometry={geos.thumb}
              position={[-side * 0.036, -0.028, 0.016]}
              rotation={[-0.22, 0, -side * 0.52]}
              castShadow
            >
              <meshStandardMaterial color={appearance.skinColor} roughness={0.74} flatShading />
            </mesh>
          </group>

          {/* Faceted Coffee Mug in Right Hand during Coffee Break */}
          {!isLeft && animation === 'break' && (
            <group position={[-0.008, -0.3, 0.048]} rotation={[1.25, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.044, 0.036, 0.105, 7]} />
                <meshStandardMaterial color="#D97706" roughness={0.45} flatShading />
              </mesh>
              <mesh position={[0, 0.056, 0]}>
                <cylinderGeometry args={[0.047, 0.044, 0.014, 7]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} flatShading />
              </mesh>
            </group>
          )}
        </group>
      </group>
    );
  };

  const renderLegLimb = (side: -1 | 1) => {
    const isLeft = side === -1;
    const thighGeo = isFem ? geos.thighFemale : geos.thighMale;
    const shinGeo = isFem ? geos.shinFemale : geos.shinMale;
    const shoeGeo = isFem ? geos.shoeFemale : geos.shoeMale;
    const shinColor = isSkirt ? appearance.skinColor : appearance.pantsColor;

    return (
      <group
        ref={isLeft ? lHipRef : rHipRef}
        position={[side * hipX, -0.02, 0]}
        rotation={[0, isSeatedAnim ? 0 : side * -0.14, 0]}
      >
        <mesh geometry={thighGeo} castShadow>
          <meshStandardMaterial
            color={isSkirt ? appearance.skinColor : appearance.pantsColor}
            roughness={0.82}
            flatShading
          />
        </mesh>

        {/* Knee Pivot */}
        <group ref={isLeft ? lKneeRef : rKneeRef} position={[0, -0.42, 0]}>
          <mesh geometry={shinGeo} castShadow>
            <meshStandardMaterial color={shinColor} roughness={isSkirt ? 0.76 : 0.82} flatShading />
          </mesh>

          {/* Faceted Synty Dress Shoe / Flat */}
          <group position={[0, -0.4, 0]}>
            <mesh geometry={shoeGeo} castShadow>
              <meshStandardMaterial color={appearance.shoeColor} roughness={0.48} flatShading />
            </mesh>
          </group>
        </group>
      </group>
    );
  };

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={
        onClick
          ? (e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        onClick
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      {/* Ground Selection / Hover Ring */}
      {(isSelected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry args={[0.36, 0.48, 24]} />
          <meshStandardMaterial
            color={isSelected ? '#38BDF8' : statusColor}
            emissive={isSelected ? '#38BDF8' : statusColor}
            emissiveIntensity={0.65}
          />
        </mesh>
      )}

      {/* PELVIS / LOWER BODY ROOT */}
      <group ref={pelvisRef} position={[0, isSeatedAnim ? 0.56 : 0.895, 0]}>
        {isSkirt ? (
          <>
            {/* Upper Pencil Skirt Waist/Hips */}
            <mesh
              geometry={geos.skirtHip}
              scale={[buildScaleX, 1, 1]}
              castShadow
            >
              <meshStandardMaterial color={appearance.pantsColor} roughness={0.8} flatShading />
            </mesh>
            {/* Articulated Lower Skirt Panel (tilts smoothly forward over lap when seated!) */}
            <group ref={skirtLowerRef} position={[0, -0.02, 0]}>
              <mesh
                geometry={geos.skirtLower}
                scale={[buildScaleX * (isSeatedAnim ? 1.06 : 1), isSeatedAnim ? 0.94 : 1, isSeatedAnim ? 1.08 : 1]}
                castShadow
              >
                <meshStandardMaterial color={appearance.pantsColor} roughness={0.8} flatShading />
              </mesh>
            </group>
          </>
        ) : (
          <mesh
            geometry={isFem ? geos.pelvisFemale : geos.pelvisMale}
            scale={[buildScaleX, 1, 1]}
            castShadow
          >
            <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} flatShading />
          </mesh>
        )}

        {/* Crisp Faceted Leather Belt & Metallic Rectangular Buckle */}
        <mesh
          position={[0, 0.095, 0]}
          scale={[buildScaleX * (isFem ? 0.84 : 1.0), 1, isFem ? 0.9 : 1.0]}
        >
          <cylinderGeometry args={[0.16, 0.162, 0.042, 8]} />
          <meshStandardMaterial color={appearance.beltColor} roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0, 0.095, isFem ? 0.102 : 0.114]}>
          <boxGeometry args={[0.046, 0.046, 0.022]} />
          <meshStandardMaterial
            color="#D4D8DF"
            metalness={0.78}
            roughness={0.25}
            flatShading
          />
        </mesh>

        {/* ARTICULATED 2-BONE LEGS */}
        {renderLegLimb(-1)}
        {renderLegLimb(1)}

        {/* UPPER BODY ROOT (Torso + Tailored Outfit + Arms + Neck + Head) */}
        <group ref={upperBodyRef} position={[0, 0.098, 0]}>
          {/* Main Sculpted Torso */}
          <mesh
            geometry={isFem ? geos.torsoFemale : geos.torsoMale}
            scale={[buildScaleX, 1, 1]}
            castShadow
          >
            <meshStandardMaterial color={appearance.topColor} roughness={0.76} flatShading />
          </mesh>

          {/* OPEN-FRONT BLAZER / SUIT JACKET */}
          {appearance.outfitStyle === 'blazer' && (
            <>
              {/* Flared Open-Front Coat Tail hanging cleanly below belt */}
              <mesh
                geometry={isFem ? geos.coatTailFemale : geos.coatTailMale}
                scale={[buildScaleX, 1, 1]}
                castShadow
              >
                <meshStandardMaterial color={appearance.topColor} roughness={0.76} flatShading />
              </mesh>

              {/* Inner V-Neck Dress Shirt / Camisole Panel */}
              <mesh position={[0, isFem ? 0.34 : 0.35, isFem ? 0.115 : 0.122]}>
                <boxGeometry args={[isFem ? 0.092 : 0.108, isFem ? 0.24 : 0.28, 0.026]} />
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.68} flatShading />
              </mesh>

              {/* Angled Sculpted Jacket Lapels */}
              <mesh
                position={[isFem ? -0.056 : -0.068, isFem ? 0.34 : 0.35, isFem ? 0.128 : 0.134]}
                rotation={[0, 0.14, 0.24]}
                castShadow
              >
                <boxGeometry args={[0.046, 0.25, 0.02]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.7} flatShading />
              </mesh>
              <mesh
                position={[isFem ? 0.056 : 0.068, isFem ? 0.34 : 0.35, isFem ? 0.128 : 0.134]}
                rotation={[0, -0.14, -0.24]}
                castShadow
              >
                <boxGeometry args={[0.046, 0.25, 0.02]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.7} flatShading />
              </mesh>

              {/* Masculine Blazer: Folded Collar Wings + Tapered Tie + Gold Tie Clip + Pocket Square */}
              {!isFem && (
                <>
                  <mesh
                    geometry={geos.collarWing}
                    position={[-0.042, 0.485, 0.088]}
                    rotation={[0.25, 0.3, 0.45]}
                  >
                    <meshStandardMaterial
                      color={appearance.shirtColor}
                      roughness={0.66}
                      flatShading
                    />
                  </mesh>
                  <mesh
                    geometry={geos.collarWing}
                    position={[0.042, 0.485, 0.088]}
                    rotation={[0.25, -0.3, -0.45]}
                  >
                    <meshStandardMaterial
                      color={appearance.shirtColor}
                      roughness={0.66}
                      flatShading
                    />
                  </mesh>
                  <mesh
                    geometry={geos.tieBlade}
                    position={[0, 0.465, 0.138]}
                    castShadow
                  >
                    <meshStandardMaterial
                      color={appearance.accentColor}
                      roughness={0.55}
                      flatShading
                    />
                  </mesh>
                  {/* Crisp Metallic Tie Bar */}
                  <mesh position={[0, 0.34, 0.149]}>
                    <boxGeometry args={[0.042, 0.009, 0.008]} />
                    <meshStandardMaterial
                      color="#D4AF37"
                      metalness={0.8}
                      roughness={0.25}
                      flatShading
                    />
                  </mesh>
                  {/* Subtle Breast Pocket Square */}
                  <mesh position={[0.105, 0.36, 0.124]} rotation={[0, 0, -0.15]}>
                    <boxGeometry args={[0.042, 0.018, 0.014]} />
                    <meshStandardMaterial
                      color={appearance.shirtColor}
                      roughness={0.65}
                      flatShading
                    />
                  </mesh>
                </>
              )}

              {/* Feminine Blazer: Clean Open Collarbone Triangle */}
              {isFem && (
                <mesh position={[0, 0.455, 0.072]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[0.088, 0.095, 0.045]} />
                  <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
                </mesh>
              )}
            </>
          )}

          {/* TAILORED WAISTCOAT / VEST (like Screenshot_12 right guy!) */}
          {appearance.outfitStyle === 'vest' && (
            <>
              <mesh position={[0, 0.37, 0.118]}>
                <boxGeometry args={[0.096, 0.22, 0.026]} />
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.68} flatShading />
              </mesh>
              <mesh
                geometry={geos.collarWing}
                position={[-0.042, 0.485, 0.088]}
                rotation={[0.25, 0.3, 0.45]}
              >
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.66} flatShading />
              </mesh>
              <mesh
                geometry={geos.collarWing}
                position={[0.042, 0.485, 0.088]}
                rotation={[0.25, -0.3, -0.45]}
              >
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.66} flatShading />
              </mesh>
              <mesh geometry={geos.tieBlade} position={[0, 0.465, 0.136]}>
                <meshStandardMaterial color={appearance.accentColor} roughness={0.55} flatShading />
              </mesh>
              {[0.09, 0.17, 0.25].map((by, idx) => (
                <mesh key={idx} position={[0, by, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.009, 0.009, 0.012, 6]} />
                  <meshStandardMaterial color="#1E242D" flatShading />
                </mesh>
              ))}
              <mesh position={[0.098, 0.35, 0.124]}>
                <boxGeometry args={[0.04, 0.016, 0.012]} />
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.65} flatShading />
              </mesh>
            </>
          )}

          {/* COLLARED DRESS SHIRT + TIE (like Screenshot_12 left coffee-tray guy!) */}
          {appearance.outfitStyle === 'shirt-tie' && (
            <>
              <mesh
                geometry={geos.collarWing}
                position={[-0.044, 0.485, 0.088]}
                rotation={[0.25, 0.32, 0.48]}
              >
                <meshStandardMaterial color={collarShirtColor} roughness={0.68} flatShading />
              </mesh>
              <mesh
                geometry={geos.collarWing}
                position={[0.044, 0.485, 0.088]}
                rotation={[0.25, -0.32, -0.48]}
              >
                <meshStandardMaterial color={collarShirtColor} roughness={0.68} flatShading />
              </mesh>
              <mesh geometry={geos.tieBlade} position={[0, 0.465, 0.136]}>
                <meshStandardMaterial color={appearance.accentColor} roughness={0.55} flatShading />
              </mesh>
              <mesh position={[0, 0.33, 0.146]}>
                <boxGeometry args={[0.04, 0.009, 0.008]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.8} roughness={0.25} flatShading />
              </mesh>
            </>
          )}

          {/* TAILORED BLOUSE (like Receptionist & Blush Blouse woman in Screenshot_13!) */}
          {appearance.outfitStyle === 'blouse' && (
            <>
              {/* Clean Open V-Neck Skin Collarbone Triangle */}
              <mesh position={[0, 0.455, 0.068]} rotation={[0.26, 0, 0]}>
                <boxGeometry args={[0.084, 0.092, 0.052]} />
                <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
              </mesh>
              {/* Sculpted Folded Blouse Collar Points */}
              <mesh
                geometry={geos.collarWing}
                position={[-0.05, 0.47, 0.082]}
                rotation={[0.22, 0.32, 0.42]}
              >
                <meshStandardMaterial color={appearance.topColor} roughness={0.72} flatShading />
              </mesh>
              <mesh
                geometry={geos.collarWing}
                position={[0.05, 0.47, 0.082]}
                rotation={[0.22, -0.32, -0.42]}
              >
                <meshStandardMaterial color={appearance.topColor} roughness={0.72} flatShading />
              </mesh>
              {/* Crisp Center Placket Strip (subtle contrast line on white receptionist blouse!) */}
              <mesh position={[0, 0.24, 0.128]}>
                <boxGeometry args={[0.016, 0.33, 0.014]} />
                <meshStandardMaterial
                  color={appearance.topColor === '#EEF2F6' ? appearance.accentColor : appearance.topColor}
                  roughness={0.75}
                  flatShading
                />
              </mesh>
            </>
          )}

          {/* KNIT CREWNECK SWEATER (with crisp ribbed bottom hem & chest accent stripe) */}
          {appearance.outfitStyle === 'sweater' && (
            <>
              <mesh position={[0, 0.49, 0.01]}>
                <cylinderGeometry args={[0.072, 0.088, 0.048, 8]} />
                <meshStandardMaterial color={appearance.shirtColor} roughness={0.72} flatShading />
              </mesh>
              <mesh position={[0, 0.025, 0]} scale={[buildScaleX, 1, 0.72]}>
                <cylinderGeometry args={[0.162, 0.158, 0.055, 8]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.88} flatShading />
              </mesh>
              <mesh position={[0, 0.27, 0.008]} scale={[buildScaleX, 1, 0.68]}>
                <cylinderGeometry args={[0.194, 0.184, 0.068, 8]} />
                <meshStandardMaterial color={appearance.accentColor} roughness={0.85} flatShading />
              </mesh>
            </>
          )}

          {/* Delicate Metallic Pendant Necklace (like Screenshot_13!) */}
          {appearance.hasNecklace && (
            <group position={[0, 0.456, 0.088]}>
              <mesh position={[-0.022, 0.015, 0]} rotation={[0, 0, -0.58]}>
                <boxGeometry args={[0.006, 0.052, 0.006]} />
                <meshStandardMaterial
                  color="#F1F5F9"
                  emissive="#CBD5E1"
                  emissiveIntensity={0.2}
                  metalness={0.5}
                  roughness={0.26}
                  flatShading
                />
              </mesh>
              <mesh position={[0.022, 0.015, 0]} rotation={[0, 0, 0.58]}>
                <boxGeometry args={[0.006, 0.052, 0.006]} />
                <meshStandardMaterial
                  color="#F1F5F9"
                  emissive="#CBD5E1"
                  emissiveIntensity={0.2}
                  metalness={0.5}
                  roughness={0.26}
                  flatShading
                />
              </mesh>
              <mesh position={[0, -0.012, 0.005]} rotation={[0, 0, Math.PI / 4]}>
                <boxGeometry args={[0.018, 0.018, 0.008]} />
                <meshStandardMaterial
                  color="#F8FAFC"
                  emissive="#E2E8F0"
                  emissiveIntensity={0.24}
                  metalness={0.55}
                  roughness={0.22}
                  flatShading
                />
              </mesh>
            </group>
          )}

          {/* Compact Willow HQ Staff ID Clip Badge (subtle executive clip on chest side) */}
          {appearance.hasLanyard && (
            <group position={[isFem ? 0.082 : 0.1, 0.25, isFem ? 0.122 : 0.132]}>
              <mesh>
                <boxGeometry args={[0.044, 0.056, 0.008]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.6} flatShading />
              </mesh>
              <mesh position={[0, 0.015, 0.005]}>
                <boxGeometry args={[0.038, 0.012, 0.004]} />
                <meshStandardMaterial color="#0EA5E9" flatShading />
              </mesh>
              <mesh position={[0, 0.032, 0.003]}>
                <boxGeometry args={[0.016, 0.01, 0.008]} />
                <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} flatShading />
              </mesh>
            </group>
          )}

          {/* ARTICULATED 2-BONE ARMS */}
          {renderArmLimb(-1)}
          {renderArmLimb(1)}

          {/* Sculpted Faceted Neck */}
          <mesh geometry={geos.neck} position={[0, isFem ? 0.475 : 0.495, 0]} castShadow>
            <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
          </mesh>

          {/* SYNTY POLYGON SCULPTED FACETED HEAD */}
          <group ref={headRef} position={[0, isFem ? 0.675 : 0.695, 0.008]}>
            {/* Faceted Angular Cranium & Jawline */}
            <mesh geometry={isFem ? geos.headFemale : geos.headMale} castShadow>
              <meshStandardMaterial color={appearance.skinColor} roughness={0.74} flatShading />
            </mesh>

            {/* Faceted Angular Ears */}
            <mesh
              geometry={geos.ear}
              position={[isFem ? -0.108 : -0.114, -0.005, -0.006]}
              rotation={[0, -0.2, 0]}
            >
              <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
            </mesh>
            <mesh
              geometry={geos.ear}
              position={[isFem ? 0.108 : 0.114, -0.005, -0.006]}
              rotation={[0, 0.2, 0]}
            >
              <meshStandardMaterial color={appearance.skinColor} roughness={0.76} flatShading />
            </mesh>

            {/* ANIMATED 3D SCULPTED EYEBROWS (Core Synty Expression Engine!) */}
            <mesh ref={lBrowRef} position={[-0.042, 0.036, isFem ? 0.115 : 0.122]}>
              <boxGeometry args={[isFem ? 0.04 : 0.048, isFem ? 0.011 : 0.017, 0.016]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.72} flatShading />
            </mesh>
            <mesh ref={rBrowRef} position={[0.042, 0.036, isFem ? 0.115 : 0.122]}>
              <boxGeometry args={[isFem ? 0.04 : 0.048, isFem ? 0.011 : 0.017, 0.016]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.72} flatShading />
            </mesh>

            {/* Minimalist Synty Eye Accents (tiny crisp dark geometric dashes — zero uncanny eyeballs!) */}
            <mesh position={[-0.04, 0.014, isFem ? 0.111 : 0.116]}>
              <boxGeometry args={[isFem ? 0.02 : 0.018, isFem ? 0.008 : 0.007, 0.008]} />
              <meshStandardMaterial color="#1F1B18" roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0.04, 0.014, isFem ? 0.111 : 0.116]}>
              <boxGeometry args={[isFem ? 0.02 : 0.018, isFem ? 0.008 : 0.007, 0.008]} />
              <meshStandardMaterial color="#1F1B18" roughness={0.6} flatShading />
            </mesh>

            {/* Tasteful Minimalist Lip Dash on Feminine Profiles (exactly like Screenshot_13!) */}
            {appearance.lipColor && (
              <mesh position={[0, -0.066, 0.112]}>
                <boxGeometry args={[0.032, 0.009, 0.008]} />
                <meshStandardMaterial color={appearance.lipColor} roughness={0.58} flatShading />
              </mesh>
            )}

            {/* Sculpted 3D Low-Poly Full Beard & Mustache (like Screenshot_12!) */}
            {appearance.facialHair === 'neat-beard' && (
              <group>
                <mesh geometry={geos.beardFull} castShadow>
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.74} flatShading />
                </mesh>
                <mesh geometry={geos.mustache} position={[0, -0.048, 0.116]} castShadow>
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.72} flatShading />
                </mesh>
              </group>
            )}
            {appearance.facialHair === 'mustache' && (
              <mesh geometry={geos.mustache} position={[0, -0.048, 0.116]} castShadow>
                <meshStandardMaterial color={appearance.hairColor} roughness={0.72} flatShading />
              </mesh>
            )}

            {/* Crisp Rectangular 3D Synty Eyeglasses (like Screenshot_12 left & Screenshot_13 left!) */}
            {appearance.hasGlasses && (
              <group position={[0, 0.016, isFem ? 0.123 : 0.129]}>
                {/* Left & Right Rectangular Frame Rims */}
                {[-0.046, 0.046].map((gx, i) => (
                  <group key={i} position={[gx, 0, 0]}>
                    {/* Top bar */}
                    <mesh position={[0, 0.017, 0]}>
                      <boxGeometry args={[0.068, 0.009, 0.012]} />
                      <meshStandardMaterial
                        color={appearance.glassesColor}
                        roughness={0.35}
                        metalness={0.3}
                        flatShading
                      />
                    </mesh>
                    {/* Bottom bar */}
                    <mesh position={[0, -0.017, 0]}>
                      <boxGeometry args={[0.064, 0.008, 0.012]} />
                      <meshStandardMaterial
                        color={appearance.glassesColor}
                        roughness={0.35}
                        metalness={0.3}
                        flatShading
                      />
                    </mesh>
                    {/* Outer rim */}
                    <mesh position={[gx < 0 ? -0.032 : 0.032, 0, 0]}>
                      <boxGeometry args={[0.008, 0.038, 0.012]} />
                      <meshStandardMaterial
                        color={appearance.glassesColor}
                        roughness={0.35}
                        metalness={0.3}
                        flatShading
                      />
                    </mesh>
                    {/* Inner rim */}
                    <mesh position={[gx < 0 ? 0.03 : -0.03, 0, 0]}>
                      <boxGeometry args={[0.008, 0.036, 0.012]} />
                      <meshStandardMaterial
                        color={appearance.glassesColor}
                        roughness={0.35}
                        metalness={0.3}
                        flatShading
                      />
                    </mesh>
                    {/* Subtle Semi-Transparent Glaze Lens */}
                    <mesh position={[0, 0, -0.002]}>
                      <planeGeometry args={[0.056, 0.028]} />
                      <meshStandardMaterial
                        color="#94A3B8"
                        transparent
                        opacity={0.22}
                        roughness={0.1}
                        metalness={0.5}
                      />
                    </mesh>
                  </group>
                ))}
                {/* Nose Bridge */}
                <mesh position={[0, 0.009, 0]}>
                  <boxGeometry args={[0.032, 0.008, 0.012]} />
                  <meshStandardMaterial
                    color={appearance.glassesColor}
                    roughness={0.35}
                    metalness={0.3}
                    flatShading
                  />
                </mesh>
                {/* Side Temple Arms */}
                <mesh position={[-0.082, 0.012, -0.068]}>
                  <boxGeometry args={[0.007, 0.008, 0.135]} />
                  <meshStandardMaterial color={appearance.glassesColor} roughness={0.35} flatShading />
                </mesh>
                <mesh position={[0.082, 0.012, -0.068]}>
                  <boxGeometry args={[0.007, 0.008, 0.135]} />
                  <meshStandardMaterial color={appearance.glassesColor} roughness={0.35} flatShading />
                </mesh>
              </group>
            )}

            {/* Receptionist Headset & Boom Microphone (like Screenshot_13 far left!) */}
            {appearance.hasHeadset && (
              <group>
                {/* Over-Head Band resting snugly on crown */}
                <mesh position={[0, 0.156, -0.004]}>
                  <boxGeometry args={[0.21, 0.015, 0.022]} />
                  <meshStandardMaterial color="#272D36" roughness={0.45} flatShading />
                </mesh>
                <mesh position={[-0.114, 0.078, -0.004]} rotation={[0, 0, 0.08]}>
                  <boxGeometry args={[0.015, 0.156, 0.02]} />
                  <meshStandardMaterial color="#272D36" roughness={0.45} flatShading />
                </mesh>
                <mesh position={[0.114, 0.078, -0.004]} rotation={[0, 0, -0.08]}>
                  <boxGeometry args={[0.015, 0.156, 0.02]} />
                  <meshStandardMaterial color="#272D36" roughness={0.45} flatShading />
                </mesh>
                {/* Angular Earcups */}
                <mesh position={[-0.122, -0.004, -0.004]}>
                  <boxGeometry args={[0.026, 0.068, 0.054]} />
                  <meshStandardMaterial color="#1E242C" roughness={0.4} flatShading />
                </mesh>
                <mesh position={[0.122, -0.004, -0.004]}>
                  <boxGeometry args={[0.026, 0.068, 0.054]} />
                  <meshStandardMaterial color="#1E242C" roughness={0.4} flatShading />
                </mesh>
                {/* Angled Boom Microphone */}
                <mesh position={[0.102, -0.048, 0.062]} rotation={[0.45, -0.35, 0.18]}>
                  <boxGeometry args={[0.008, 0.008, 0.122]} />
                  <meshStandardMaterial color="#1F2937" roughness={0.4} flatShading />
                </mesh>
                <mesh position={[0.066, -0.072, 0.115]}>
                  <dodecahedronGeometry args={[0.012, 0]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.7} flatShading />
                </mesh>
              </group>
            )}

            {/* SCULPTED FACETED HAIRSTYLES (100% Flat-Shaded Polygon Hair!) */}
            <mesh geometry={geos.hairCap} castShadow>
              <meshStandardMaterial color={appearance.hairColor} roughness={0.68} flatShading />
            </mesh>

            {appearance.hairStyle === 'quiff' && (
              <group>
                <mesh
                  geometry={geos.hairQuiff}
                  position={[0, 0.11, 0.022]}
                  rotation={[0.08, 0.12, -0.08]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Angular sideburn locks */}
                <mesh position={[-0.11, 0.045, 0.025]} rotation={[0, 0, 0.12]}>
                  <boxGeometry args={[0.024, 0.09, 0.055]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} flatShading />
                </mesh>
                <mesh position={[0.11, 0.045, 0.025]} rotation={[0, 0, -0.12]}>
                  <boxGeometry args={[0.024, 0.09, 0.055]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} flatShading />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'sidepart' && (
              <group>
                <mesh
                  geometry={geos.hairQuiff}
                  position={[-0.018, 0.102, 0.015]}
                  rotation={[0.06, -0.22, 0.16]}
                  scale={[1.05, 0.78, 0.96]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                <mesh position={[-0.108, 0.04, 0.018]}>
                  <boxGeometry args={[0.022, 0.085, 0.062]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} flatShading />
                </mesh>
                <mesh position={[0.108, 0.04, 0.018]}>
                  <boxGeometry args={[0.022, 0.085, 0.062]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} flatShading />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'longwave' && (
              <group>
                {/* Diagonal Swept Blonde/Brunette Fringe (like Screenshot_13 left receptionist!) */}
                <mesh
                  geometry={geos.hairQuiff}
                  position={[0.018, 0.1, 0.036]}
                  rotation={[0.28, -0.18, -0.26]}
                  scale={[1.04, 0.72, 0.94]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Cheekbone & Collarbone Framing Tapered Side Locks */}
                <mesh
                  geometry={geos.hairLockLong}
                  position={[-0.104, 0.06, 0.012]}
                  rotation={[0.06, 0.15, 0.08]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                <mesh
                  geometry={geos.hairLockLong}
                  position={[0.104, 0.06, 0.012]}
                  rotation={[0.06, -0.15, -0.08]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Tapered Layered Back Hair Cascade */}
                <mesh
                  geometry={geos.hairBackCascade}
                  position={[0, 0.04, -0.106]}
                  rotation={[0.08, 0, 0]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'bob' && (
              <group>
                {/* Swept Side Fringe */}
                <mesh
                  geometry={geos.hairQuiff}
                  position={[-0.015, 0.102, 0.032]}
                  rotation={[0.22, 0.2, 0.22]}
                  scale={[1.02, 0.74, 0.92]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Jawline-Framing Layered Bob Locks */}
                <mesh
                  geometry={geos.hairLockBob}
                  position={[-0.106, 0.055, 0.015]}
                  rotation={[0.04, 0.14, 0.06]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                <mesh
                  geometry={geos.hairLockBob}
                  position={[0.106, 0.055, 0.015]}
                  rotation={[0.04, -0.14, -0.06]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Angled Bob Back Sheet */}
                <mesh
                  geometry={geos.hairBackCascade}
                  position={[0, 0.04, -0.104]}
                  scale={[1.0, 0.64, 1.0]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'ponytail' && (
              <group>
                {/* Soft Face-Framing Front Bangs */}
                <mesh
                  geometry={geos.hairQuiff}
                  position={[0.01, 0.098, 0.028]}
                  rotation={[0.18, -0.12, -0.16]}
                  scale={[0.96, 0.62, 0.88]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
                {/* Hair Tie Band */}
                <mesh position={[0, 0.095, -0.128]} rotation={[0.45, 0, 0]}>
                  <cylinderGeometry args={[0.036, 0.036, 0.022, 6]} />
                  <meshStandardMaterial color={appearance.accentColor} roughness={0.6} flatShading />
                </mesh>
                {/* High-Arcing Sculpted Faceted Ponytail */}
                <mesh
                  geometry={geos.hairPonytail}
                  position={[0, 0.1, -0.132]}
                  castShadow
                >
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.66} flatShading />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'curly' && (
              <group>
                {[
                  [-0.075, 0.148, 0.035],
                  [0, 0.165, 0.042],
                  [0.075, 0.148, 0.035],
                  [-0.11, 0.105, -0.025],
                  [0.11, 0.105, -0.025],
                  [-0.06, 0.14, -0.075],
                  [0.06, 0.14, -0.075],
                  [0, 0.085, -0.112],
                ].map(([hx, hy, hz], i) => (
                  <mesh
                    key={i}
                    geometry={geos.hairCurlyClump}
                    position={[hx, hy, hz]}
                    rotation={[i * 0.4, i * 0.7, 0]}
                    castShadow
                  >
                    <meshStandardMaterial color={appearance.hairColor} roughness={0.76} flatShading />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        </group>
      </group>

      {/* Floating Emote Speech Bubble */}
      {emoteTex && (
        <sprite
          ref={emoteRef}
          position={[0.34, isSeatedAnim ? 1.78 : 2.12, 0]}
          scale={[0.48, 0.48, 1]}
        >
          <spriteMaterial map={emoteTex} transparent depthTest={false} />
        </sprite>
      )}

      {/* Compact WebGL Nameplate (auto-hides during ultra-close portrait inspection) */}
      {nameLabel && (
        <group ref={labelGroupRef}>
          <LabelSprite
            position={[0, isSeatedAnim ? 1.94 : 2.26, 0]}
            title={nameLabel}
            subtitle={subLabel}
            accentColor={statusColor}
            selected={isSelected}
            variant="agent"
            scale={[1.65, 0.44, 1]}
            visible={showLabel}
            onClick={onClick}
          />
        </group>
      )}
    </group>
  );
}
