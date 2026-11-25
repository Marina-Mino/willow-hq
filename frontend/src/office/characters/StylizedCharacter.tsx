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
import { getEmoteTexture, getFaceTexture } from './faceTextures';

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
 * Semi-realistic stylized low-poly articulated character rig ("Lively Agent Package").
 *
 * Proportions (~1.76m human scale):
 * - Articulated 2-bone legs (Hip -> Thigh -> Knee -> Shin -> Sculpted Shoe) so sitting bends knees cleanly 90°
 * - Sculpted tapered torso & shoulders with tailored blazer lapels / hoodie / sweater / vest, belt & lanyard
 * - Articulated 2-bone arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand + wristwatch)
 * - Sculpted oval jawline head (~6.5-head human ratio), nose bridge, ears, layered hair & 512px semi-realistic eyes/face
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

  const pelvisRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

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

  const faceTex = useMemo(
    () =>
      getFaceTexture({
        expression,
        eyeColor: appearance.eyeColor,
        browColor: appearance.hairColor,
        facialHair: appearance.facialHair,
      }),
    [expression, appearance.eyeColor, appearance.hairColor, appearance.facialHair],
  );
  const emoteTex = useMemo(() => getEmoteTexture(emote), [emote]);

  const buildScaleX =
    appearance.bodyBuild === 'slim' ? 0.91 : appearance.bodyBuild === 'broad' ? 1.09 : 1.0;

  const isSeatedAnim =
    animation === 'sitting' || animation === 'typing' || animation === 'looking';

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() + phaseOffset;
    const k = Math.min(1, delta * 11);

    // Default neutral standing human pose
    let pelvisY = isSeatedAnim ? 0.51 : 0.89;
    let torsoRotX = 0;
    let torsoRotZ = 0;
    let headX = 0;
    let headY = 0;
    let headZ = 0;

    let lShX = 0.05;
    let lShZ = 0.09;
    let lElbX = -0.14;
    let rShX = 0.05;
    let rShZ = -0.09;
    let rElbX = -0.14;

    let lHipX = isSeatedAnim ? -1.5 : 0;
    let lKneeX = isSeatedAnim ? 1.5 : 0;
    let rHipX = isSeatedAnim ? -1.5 : 0;
    let rKneeX = isSeatedAnim ? 1.5 : 0;

    switch (animation) {
      case 'walking': {
        const phase = t * 8.6;
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        pelvisY = 0.89 + Math.abs(c) * 0.038;
        torsoRotX = 0.05;
        torsoRotZ = s * 0.025;
        // Natural human 2-bone stride with trailing knee bend
        lHipX = s * 0.54;
        rHipX = -s * 0.54;
        lKneeX = Math.max(0.06, -c * 0.55 + 0.12);
        rKneeX = Math.max(0.06, c * 0.55 + 0.12);
        // Natural counter-swinging arms with flexed elbows
        lShX = -s * 0.44;
        rShX = s * 0.44;
        lElbX = -0.26 - Math.max(0, s * 0.25);
        rElbX = -0.26 - Math.max(0, -s * 0.25);
        headY = Math.sin(t * 1.2) * 0.07;
        break;
      }
      case 'typing': {
        pelvisY = 0.51;
        torsoRotX = 0.08 + Math.sin(t * 2.0) * 0.01;
        lShX = -0.46;
        rShX = -0.46;
        lShZ = -0.1;
        rShZ = 0.1;
        lElbX = -1.12 + Math.sin(t * 12.5) * 0.07;
        rElbX = -1.12 + Math.cos(t * 13.0) * 0.07;
        headY = Math.sin(t * 0.85) * 0.19;
        headX = 0.08 + Math.sin(t * 2.2) * 0.025;
        break;
      }
      case 'looking': {
        pelvisY = 0.51;
        lShX = -0.22;
        rShX = -0.22;
        lElbX = -0.65;
        rElbX = -0.65;
        headY = Math.sin(t * 0.8) * 0.42;
        headX = Math.sin(t * 0.5) * 0.07;
        break;
      }
      case 'sitting': {
        pelvisY = 0.51;
        torsoRotX = Math.sin(t * 1.3) * 0.015;
        lShX = -0.18;
        rShX = -0.18;
        lElbX = -0.65;
        rElbX = -0.65;
        headY = Math.sin(t * 0.55) * 0.22;
        break;
      }
      case 'talking': {
        pelvisY = 0.89 + Math.sin(t * 2.6) * 0.008;
        lShX = -0.35 + Math.sin(t * 4.0) * 0.18;
        rShX = -0.4 + Math.cos(t * 4.4) * 0.22;
        lShZ = 0.16;
        rShZ = -0.16;
        lElbX = -0.85 + Math.sin(t * 4.2) * 0.24;
        rElbX = -0.9 + Math.cos(t * 4.5) * 0.26;
        headX = Math.sin(t * 4.8) * 0.06;
        headY = Math.sin(t * 1.4) * 0.16;
        break;
      }
      case 'gesturing': {
        pelvisY = 0.89;
        rShX = -0.95 + Math.sin(t * 3.2) * 0.16;
        rShZ = -0.28;
        rElbX = -0.55 + Math.cos(t * 3.2) * 0.18;
        lShX = -0.18;
        lElbX = -0.5;
        headY = Math.sin(t * 1.1) * 0.22;
        break;
      }
      case 'waving': {
        pelvisY = 0.89 + Math.sin(t * 3.8) * 0.01;
        rShX = -2.25;
        rShZ = -0.45 + Math.sin(t * 10.5) * 0.22;
        rElbX = -0.42 + Math.sin(t * 10.5) * 0.2;
        lShX = 0.05;
        lElbX = -0.16;
        headZ = 0.08;
        break;
      }
      case 'laughing': {
        pelvisY = 0.89 + Math.abs(Math.sin(t * 8.5)) * 0.028;
        torsoRotX = -0.07;
        lShX = -0.35;
        rShX = -0.35;
        lElbX = -0.95 + Math.sin(t * 9.0) * 0.08;
        rElbX = -0.95 + Math.sin(t * 9.0) * 0.08;
        headX = -0.14 + Math.sin(t * 10.0) * 0.06;
        break;
      }
      case 'celebrating': {
        pelvisY = 0.89 + Math.abs(Math.sin(t * 7.2)) * 0.12;
        lShX = -2.55 + Math.sin(t * 8.0) * 0.14;
        rShX = -2.55 + Math.cos(t * 8.0) * 0.14;
        lShZ = 0.34;
        rShZ = -0.34;
        lElbX = -0.25;
        rElbX = -0.25;
        headX = -0.12;
        break;
      }
      case 'thinking': {
        pelvisY = 0.89;
        rShX = -0.62;
        rShZ = 0.24;
        rElbX = -1.75; // Hand naturally near chin!
        lShX = -0.25;
        lShZ = -0.18;
        lElbX = -1.15;
        headZ = 0.11;
        headX = -0.04;
        headY = Math.sin(t * 0.65) * 0.14;
        break;
      }
      case 'confused': {
        pelvisY = 0.89;
        lShX = -0.32;
        rShX = -0.32;
        lShZ = 0.42;
        rShZ = -0.42;
        lElbX = -0.95;
        rElbX = -0.95;
        headZ = Math.sin(t * 2.0) * 0.18;
        break;
      }
      case 'frustrated': {
        pelvisY = 0.89 + Math.sin(t * 4.8) * 0.01;
        torsoRotX = 0.06;
        lShX = -0.95 + Math.sin(t * 7.0) * 0.14;
        rShX = -0.95 + Math.cos(t * 7.0) * 0.14;
        lShZ = 0.25;
        rShZ = -0.25;
        lElbX = -1.2;
        rElbX = -1.2;
        headY = Math.sin(t * 9.5) * 0.24;
        break;
      }
      case 'tired': {
        pelvisY = 0.86;
        torsoRotX = 0.13;
        lShX = 0.12;
        rShX = 0.12;
        lElbX = -0.1;
        rElbX = -0.1;
        headX = 0.18 + Math.sin(t * 1.1) * 0.05;
        break;
      }
      case 'break': {
        pelvisY = 0.89 + Math.sin(t * 1.5) * 0.008;
        rShX = -0.38;
        rShZ = 0.08;
        rElbX = -1.28 + Math.sin(t * 1.1) * 0.12; // Holding warm coffee cup naturally
        lShX = 0.05;
        lElbX = -0.22;
        headY = Math.sin(t * 0.55) * 0.2;
        break;
      }
      case 'standing':
      default: {
        pelvisY = 0.89 + Math.sin(t * 1.6) * 0.006;
        torsoRotZ = Math.sin(t * 0.65) * 0.015;
        headY = Math.sin(t * 0.6) * 0.2;
        break;
      }
    }

    if (pelvisRef.current) {
      pelvisRef.current.position.y = THREE.MathUtils.lerp(pelvisRef.current.position.y, pelvisY, k);
    }
    if (upperBodyRef.current) {
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, torsoRotX, k);
      upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, torsoRotZ, k);
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headX, k);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headY, k);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, headZ, k);
    }
    if (lShoulderRef.current) {
      lShoulderRef.current.rotation.x = THREE.MathUtils.lerp(lShoulderRef.current.rotation.x, lShX, k);
      lShoulderRef.current.rotation.z = THREE.MathUtils.lerp(lShoulderRef.current.rotation.z, lShZ, k);
    }
    if (lElbowRef.current) {
      lElbowRef.current.rotation.x = THREE.MathUtils.lerp(lElbowRef.current.rotation.x, lElbX, k);
    }
    if (rShoulderRef.current) {
      rShoulderRef.current.rotation.x = THREE.MathUtils.lerp(rShoulderRef.current.rotation.x, rShX, k);
      rShoulderRef.current.rotation.z = THREE.MathUtils.lerp(rShoulderRef.current.rotation.z, rShZ, k);
    }
    if (rElbowRef.current) {
      rElbowRef.current.rotation.x = THREE.MathUtils.lerp(rElbowRef.current.rotation.x, rElbX, k);
    }
    if (lHipRef.current) {
      lHipRef.current.rotation.x = THREE.MathUtils.lerp(lHipRef.current.rotation.x, lHipX, k);
    }
    if (lKneeRef.current) {
      lKneeRef.current.rotation.x = THREE.MathUtils.lerp(lKneeRef.current.rotation.x, lKneeX, k);
    }
    if (rHipRef.current) {
      rHipRef.current.rotation.x = THREE.MathUtils.lerp(rHipRef.current.rotation.x, rHipX, k);
    }
    if (rKneeRef.current) {
      rKneeRef.current.rotation.x = THREE.MathUtils.lerp(rKneeRef.current.rotation.x, rKneeX, k);
    }
    if (emoteRef.current && emoteTex) {
      emoteRef.current.position.y = (isSeatedAnim ? 1.72 : 2.1) + Math.sin(t * 3.8) * 0.05;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onClick) return;
    e.stopPropagation();
    onClick();
  };

  const sleeveColor =
    appearance.outfitStyle === 'vest' ? appearance.accentColor : appearance.topColor;

  return (
    <group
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
      {/* Selection / Hover Ring */}
      {(isSelected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry args={[0.36, 0.48, 28]} />
          <meshStandardMaterial
            color={isSelected ? '#38BDF8' : statusColor}
            emissive={isSelected ? '#38BDF8' : statusColor}
            emissiveIntensity={0.65}
          />
        </mesh>
      )}

      {/* Pelvis / Root at realistic hip elevation (0.89m standing, 0.51m seated) */}
      <group ref={pelvisRef} position={[0, isSeatedAnim ? 0.51 : 0.89, 0]}>
        {/* Sculpted Pelvis & Belt */}
        <mesh position={[0, 0.02, 0]} scale={[buildScaleX, 1, 0.72]} castShadow>
          <cylinderGeometry args={[0.165, 0.175, 0.16, 12]} />
          <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
        </mesh>
        {/* Leather Belt + Metallic Buckle */}
        <mesh position={[0, 0.09, 0]} scale={[buildScaleX, 1, 0.74]}>
          <cylinderGeometry args={[0.168, 0.168, 0.04, 12]} />
          <meshStandardMaterial color="#3E2A1E" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.09, 0.125]}>
          <boxGeometry args={[0.055, 0.044, 0.02]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* ARTICULATED 2-BONE LEFT LEG (Hip -> Thigh -> Knee -> Shin -> Shoe) */}
        <group ref={lHipRef} position={[-0.095 * buildScaleX, -0.02, 0]}>
          {/* Thigh */}
          <mesh position={[0, -0.21, 0]} castShadow>
            <cylinderGeometry args={[0.076, 0.062, 0.42, 10]} />
            <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
          </mesh>
          {/* Knee Pivot */}
          <group ref={lKneeRef} position={[0, -0.42, 0]}>
            <mesh>
              <sphereGeometry args={[0.062, 10, 10]} />
              <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
            </mesh>
            {/* Calf / Shin */}
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.048, 0.4, 10]} />
              <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
            </mesh>
            {/* Detailed Low-Poly Shoe */}
            <group position={[0, -0.41, 0.045]}>
              <mesh castShadow>
                <boxGeometry args={[0.105, 0.08, 0.22]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.042, 0]}>
                <boxGeometry args={[0.11, 0.024, 0.23]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.025, 0.075]} rotation={[0.3, 0, 0]}>
                <boxGeometry args={[0.095, 0.05, 0.08]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.55} />
              </mesh>
            </group>
          </group>
        </group>

        {/* ARTICULATED 2-BONE RIGHT LEG */}
        <group ref={rHipRef} position={[0.095 * buildScaleX, -0.02, 0]}>
          <mesh position={[0, -0.21, 0]} castShadow>
            <cylinderGeometry args={[0.076, 0.062, 0.42, 10]} />
            <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
          </mesh>
          <group ref={rKneeRef} position={[0, -0.42, 0]}>
            <mesh>
              <sphereGeometry args={[0.062, 10, 10]} />
              <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.048, 0.4, 10]} />
              <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
            </mesh>
            <group position={[0, -0.41, 0.045]}>
              <mesh castShadow>
                <boxGeometry args={[0.105, 0.08, 0.22]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.042, 0]}>
                <boxGeometry args={[0.11, 0.024, 0.23]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.025, 0.075]} rotation={[0.3, 0, 0]}>
                <boxGeometry args={[0.095, 0.05, 0.08]} />
                <meshStandardMaterial color={appearance.shoeColor} roughness={0.55} />
              </mesh>
            </group>
          </group>
        </group>

        {/* UPPER BODY ROOT (Tapered Athletic/Business Torso + Shoulders + Arms + Neck + Head) */}
        <group ref={upperBodyRef} position={[0, 0.1, 0]}>
          {/* Lower tapered waist -> broader upper chest */}
          <mesh position={[0, 0.24, 0]} scale={[buildScaleX, 1, 0.64]} castShadow>
            <cylinderGeometry args={[0.205, 0.158, 0.48, 12]} />
            <meshStandardMaterial color={appearance.topColor} roughness={0.72} />
          </mesh>
          {/* Rounded Shoulder Yoke */}
          <mesh position={[0, 0.46, 0]} scale={[buildScaleX, 0.55, 0.62]} castShadow>
            <sphereGeometry args={[0.21, 14, 10]} />
            <meshStandardMaterial color={appearance.topColor} roughness={0.72} />
          </mesh>

          {/* Tailored Outfit Details */}
          {appearance.outfitStyle === 'blazer' && (
            <>
              {/* Collar wrap around neck */}
              <mesh position={[0, 0.49, 0.01]}>
                <cylinderGeometry args={[0.078, 0.092, 0.05, 12]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.62} />
              </mesh>
              {/* Crisp tapered inner dress shirt */}
              <mesh position={[0, 0.34, 0.114]}>
                <boxGeometry args={[0.105, 0.28, 0.025]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.62} />
              </mesh>
              {/* Angled tailored jacket lapels */}
              <mesh position={[-0.064, 0.35, 0.125]} rotation={[0, 0, 0.24]}>
                <boxGeometry args={[0.048, 0.26, 0.02]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.66} />
              </mesh>
              <mesh position={[0.064, 0.35, 0.125]} rotation={[0, 0, -0.24]}>
                <boxGeometry args={[0.048, 0.26, 0.02]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.66} />
              </mesh>
              {/* Silk necktie + knot */}
              <mesh position={[0, 0.45, 0.132]}>
                <boxGeometry args={[0.036, 0.036, 0.018]} />
                <meshStandardMaterial color={appearance.accentColor} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.31, 0.13]}>
                <boxGeometry args={[0.03, 0.24, 0.014]} />
                <meshStandardMaterial color={appearance.accentColor} roughness={0.48} />
              </mesh>
              {/* Subtle jacket buttons */}
              <mesh position={[0.018, 0.15, 0.128]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.012, 8]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
            </>
          )}

          {appearance.outfitStyle === 'hoodie' && (
            <>
              <mesh position={[0, 0.47, -0.11]} rotation={[0.25, 0, 0]} castShadow>
                <boxGeometry args={[0.24, 0.13, 0.13]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.82} />
              </mesh>
              <mesh position={[-0.04, 0.38, 0.132]}>
                <boxGeometry args={[0.012, 0.14, 0.01]} />
                <meshStandardMaterial color={appearance.accentColor} />
              </mesh>
              <mesh position={[0.04, 0.38, 0.132]}>
                <boxGeometry args={[0.012, 0.14, 0.01]} />
                <meshStandardMaterial color={appearance.accentColor} />
              </mesh>
              <mesh position={[0, 0.12, 0.12]}>
                <boxGeometry args={[0.22, 0.13, 0.03]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.86} />
              </mesh>
            </>
          )}

          {appearance.outfitStyle === 'sweater' && (
            <>
              <mesh position={[0, 0.49, 0.02]}>
                <cylinderGeometry args={[0.08, 0.098, 0.055, 12]} />
                <meshStandardMaterial color={appearance.accentColor} roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.02, 0]} scale={[buildScaleX, 1, 0.66]}>
                <cylinderGeometry args={[0.162, 0.162, 0.05, 12]} />
                <meshStandardMaterial color={appearance.topColor} roughness={0.9} />
              </mesh>
            </>
          )}

          {appearance.outfitStyle === 'vest' && (
            <>
              <mesh position={[0, 0.36, 0.118]}>
                <boxGeometry args={[0.095, 0.24, 0.024]} />
                <meshStandardMaterial color={appearance.accentColor} roughness={0.65} />
              </mesh>
              {[0.12, 0.2, 0.28].map((by, idx) => (
                <mesh key={idx} position={[0, by, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.012, 8]} />
                  <meshStandardMaterial color="#1E293B" />
                </mesh>
              ))}
            </>
          )}

          {/* Willow HQ Staff ID Lanyard & Badge */}
          {appearance.hasLanyard && (
            <group position={[0.062, 0.23, 0.132]}>
              <mesh position={[0, 0.11, -0.005]} rotation={[0, 0, 0.16]}>
                <boxGeometry args={[0.01, 0.22, 0.006]} />
                <meshStandardMaterial color="#0EA5E9" />
              </mesh>
              <mesh>
                <boxGeometry args={[0.05, 0.07, 0.008]} />
                <meshStandardMaterial color="#F8FAFC" />
              </mesh>
              <mesh position={[0, 0.018, 0.005]}>
                <planeGeometry args={[0.04, 0.014]} />
                <meshStandardMaterial color="#F59E0B" />
              </mesh>
            </group>
          )}

          {/* ARTICULATED 2-BONE LEFT ARM (Seamless shoulder tuck) */}
          <group ref={lShoulderRef} position={[-0.195 * buildScaleX, 0.43, 0]}>
            <mesh>
              <sphereGeometry args={[0.058, 10, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.13, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.046, 0.26, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.74} />
            </mesh>
            <group ref={lElbowRef} position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.046, 8, 8]} />
                <meshStandardMaterial color={sleeveColor} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.12, 0]} castShadow>
                <cylinderGeometry args={[0.044, 0.036, 0.24, 10]} />
                <meshStandardMaterial color={sleeveColor} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.225, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.024, 10]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.28, 0.01]} scale={[0.85, 1.15, 0.65]}>
                <sphereGeometry args={[0.044, 10, 10]} />
                <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
              </mesh>
            </group>
          </group>

          {/* ARTICULATED 2-BONE RIGHT ARM */}
          <group ref={rShoulderRef} position={[0.195 * buildScaleX, 0.43, 0]}>
            <mesh>
              <sphereGeometry args={[0.058, 10, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.13, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.046, 0.26, 10]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.74} />
            </mesh>
            <group ref={rElbowRef} position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.046, 8, 8]} />
                <meshStandardMaterial color={sleeveColor} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.12, 0]} castShadow>
                <cylinderGeometry args={[0.044, 0.036, 0.24, 10]} />
                <meshStandardMaterial color={sleeveColor} roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.28, 0.01]} scale={[0.85, 1.15, 0.65]}>
                <sphereGeometry args={[0.044, 10, 10]} />
                <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
              </mesh>
              {animation === 'break' && (
                <group position={[0, -0.31, 0.06]} rotation={[1.25, 0, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.044, 0.038, 0.1, 10]} />
                    <meshStandardMaterial color="#F59E0B" roughness={0.4} />
                  </mesh>
                  <mesh position={[0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <torusGeometry args={[0.024, 0.007, 6, 12]} />
                    <meshStandardMaterial color="#F59E0B" roughness={0.4} />
                  </mesh>
                </group>
              )}
            </group>
          </group>

          {/* Sculpted Neck */}
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.052, 0.064, 0.12, 12]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
          </mesh>

          {/* SEMI-REALISTIC SCULPTED HEAD */}
          <group ref={headRef} position={[0, 0.69, 0.01]}>
            {/* Main Cranium */}
            <mesh scale={[0.92, 1.08, 0.96]} castShadow>
              <sphereGeometry args={[0.142, 22, 18]} />
              <meshStandardMaterial color={appearance.skinColor} roughness={0.7} />
            </mesh>
            {/* Sculpted Tapered Jaw & Chin */}
            <mesh position={[0, -0.075, 0.025]} scale={[0.78, 0.72, 0.85]}>
              <sphereGeometry args={[0.105, 16, 12]} />
              <meshStandardMaterial color={appearance.skinColor} roughness={0.7} />
            </mesh>

            {/* Sculpted Ears */}
            <mesh position={[-0.132, -0.015, -0.005]} scale={[0.55, 1.0, 0.75]}>
              <sphereGeometry args={[0.034, 10, 10]} />
              <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
            </mesh>
            <mesh position={[0.132, -0.015, -0.005]} scale={[0.55, 1.0, 0.75]}>
              <sphereGeometry args={[0.034, 10, 10]} />
              <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
            </mesh>

            {/* Sculpted Nose Bridge & Tip */}
            <mesh position={[0, -0.018, 0.138]} rotation={[-0.2, 0, 0]}>
              <coneGeometry args={[0.016, 0.04, 6]} />
              <meshStandardMaterial color={appearance.skinColor} roughness={0.7} />
            </mesh>

            {/* Contour-hugging Curved Spherical Face Patch */}
            <mesh scale={[0.92, 1.08, 0.96]}>
              <sphereGeometry
                args={[0.145, 24, 18, Math.PI / 2 - 0.58, 1.16, Math.PI / 2 - 0.54, 1.18]}
              />
              <meshBasicMaterial
                map={faceTex}
                transparent
                depthWrite={false}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>

            {/* Sleek Eyeglasses */}
            {appearance.hasGlasses && (
              <group position={[0, 0.006, 0.148]}>
                <mesh position={[-0.042, 0, 0]}>
                  <torusGeometry args={[0.028, 0.0042, 6, 18]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.25} />
                </mesh>
                <mesh position={[0.042, 0, 0]}>
                  <torusGeometry args={[0.028, 0.0042, 6, 18]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.002, 0]}>
                  <boxGeometry args={[0.028, 0.005, 0.005]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.6} />
                </mesh>
              </group>
            )}

            {/* Raised Natural Hairline Crown (clears forehead & shaped eyebrows cleanly!) */}
            <mesh position={[0, 0.056, -0.028]} scale={[0.96, 0.98, 1.0]} castShadow>
              <sphereGeometry args={[0.147, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
            </mesh>
            {/* Back Hair Taper */}
            <mesh position={[0, -0.015, -0.088]} scale={[0.92, 0.96, 0.65]} castShadow>
              <sphereGeometry args={[0.128, 16, 12]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
            </mesh>

            {/* 6 Distinct Layered Hairstyles */}
            {appearance.hairStyle === 'quiff' && (
              <group>
                <mesh position={[0.015, 0.15, 0.052]} rotation={[0.22, 0.1, -0.1]} castShadow>
                  <boxGeometry args={[0.16, 0.06, 0.11]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[-0.04, 0.13, 0.04]} rotation={[0.15, -0.1, 0.2]} castShadow>
                  <boxGeometry args={[0.09, 0.042, 0.09]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'sidepart' && (
              <group>
                <mesh position={[-0.035, 0.135, 0.05]} rotation={[0.18, 0.22, 0.2]} castShadow>
                  <boxGeometry args={[0.17, 0.048, 0.1]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.115, 0.035, -0.01]} castShadow>
                  <boxGeometry args={[0.042, 0.11, 0.11]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'bob' && (
              <group>
                <mesh position={[-0.125, -0.025, -0.01]} rotation={[0, 0, 0.08]} castShadow>
                  <boxGeometry args={[0.052, 0.2, 0.17]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.125, -0.025, -0.01]} rotation={[0, 0, -0.08]} castShadow>
                  <boxGeometry args={[0.052, 0.2, 0.17]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0, -0.045, -0.118]} castShadow>
                  <boxGeometry args={[0.24, 0.21, 0.08]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[-0.04, 0.118, 0.072]} rotation={[0.18, 0, 0.18]}>
                  <boxGeometry args={[0.15, 0.04, 0.055]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'longwave' && (
              <group>
                <mesh position={[-0.128, -0.085, -0.02]} rotation={[0, 0, 0.06]} castShadow>
                  <capsuleGeometry args={[0.04, 0.25, 6, 10]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.128, -0.085, -0.02]} rotation={[0, 0, -0.06]} castShadow>
                  <capsuleGeometry args={[0.04, 0.25, 6, 10]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0, -0.12, -0.118]} castShadow>
                  <boxGeometry args={[0.24, 0.34, 0.08]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
                <mesh position={[0.04, 0.118, 0.072]} rotation={[0.18, -0.15, -0.18]}>
                  <boxGeometry args={[0.14, 0.04, 0.055]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'ponytail' && (
              <group position={[0, 0.04, -0.158]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.032, 0.008, 6, 12]} />
                  <meshStandardMaterial color={appearance.accentColor} />
                </mesh>
                <mesh position={[0, -0.09, -0.045]} rotation={[-0.32, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.044, 0.22, 6, 10]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.68} />
                </mesh>
              </group>
            )}

            {appearance.hairStyle === 'curly' && (
              <group>
                {[
                  [-0.085, 0.145, 0.03],
                  [0, 0.165, 0.042],
                  [0.085, 0.145, 0.03],
                  [-0.115, 0.09, -0.04],
                  [0.115, 0.09, -0.04],
                  [0, 0.13, -0.09],
                  [-0.07, 0.06, -0.11],
                  [0.07, 0.06, -0.11],
                ].map(([hx, hy, hz], i) => (
                  <mesh key={i} position={[hx, hy, hz]} castShadow>
                    <dodecahedronGeometry args={[0.062, 1]} />
                    <meshStandardMaterial color={appearance.hairColor} roughness={0.78} />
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
          position={[0.32, isSeatedAnim ? 1.7 : 2.08, 0]}
          scale={[0.52, 0.52, 1]}
        >
          <spriteMaterial map={emoteTex} transparent depthTest={false} />
        </sprite>
      )}

      {/* Sleek compact WebGL Nameplate */}
      {nameLabel && (
        <LabelSprite
          position={[0, isSeatedAnim ? 1.88 : 2.24, 0]}
          title={nameLabel}
          subtitle={subLabel}
          accentColor={statusColor}
          selected={isSelected}
          variant="agent"
          scale={[1.85, 0.5, 1]}
          visible={showLabel}
          onClick={onClick}
        />
      )}
    </group>
  );
}
