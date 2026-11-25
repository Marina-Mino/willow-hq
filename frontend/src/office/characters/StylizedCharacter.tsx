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
 * Reusable articulated low-poly character rig ("Lively Agent Package").
 *
 * Features:
 * - Game-ready proportions: shoes, articulated legs/hips (smooth sitting & walking),
 *   distinct outfits (blazer/hoodie/sweater/vest), articulated arms & hands, sculpted hair styles,
 *   optional glasses, and procedural expressive faces + floating emote bubbles.
 * - Smooth useFrame limb interpolation (zero React re-renders per frame).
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
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const emoteRef = useRef<THREE.Sprite>(null);

  const faceTex = useMemo(() => getFaceTexture(expression), [expression]);
  const emoteTex = useMemo(() => getEmoteTexture(emote), [emote]);

  const isSeatedAnim =
    animation === 'sitting' || animation === 'typing' || animation === 'looking';

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() + phaseOffset;
    const lerpRate = Math.min(1, delta * 10);

    // Target pose parameters
    let bodyY = isSeatedAnim ? 0.42 : 0.72;
    let bodyRotX = 0;
    let bodyRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let headRotZ = 0;
    let lArmX = 0;
    let lArmZ = 0.08;
    let rArmX = 0;
    let rArmZ = -0.08;
    let lLegX = isSeatedAnim ? -1.42 : 0;
    let rLegX = isSeatedAnim ? -1.42 : 0;

    switch (animation) {
      case 'walking': {
        const stride = Math.sin(t * 9.5);
        bodyY = 0.72 + Math.abs(Math.cos(t * 9.5)) * 0.045;
        bodyRotX = 0.06;
        lLegX = stride * 0.62;
        rLegX = -stride * 0.62;
        lArmX = -stride * 0.52;
        rArmX = stride * 0.52;
        headRotY = Math.sin(t * 1.4) * 0.08;
        break;
      }
      case 'typing': {
        bodyY = 0.42 + Math.sin(t * 2.2) * 0.008;
        bodyRotX = 0.08;
        lArmX = -1.08 + Math.sin(t * 11) * 0.09;
        rArmX = -1.08 + Math.cos(t * 11.4) * 0.09;
        lArmZ = -0.14;
        rArmZ = 0.14;
        headRotY = Math.sin(t * 0.95) * 0.2;
        headRotX = 0.1 + Math.sin(t * 2.4) * 0.03;
        break;
      }
      case 'looking': {
        bodyY = 0.42 + Math.sin(t * 1.4) * 0.008;
        lArmX = -0.6;
        rArmX = -0.6;
        headRotY = Math.sin(t * 0.85) * 0.42;
        headRotX = Math.sin(t * 0.55) * 0.08;
        break;
      }
      case 'sitting': {
        bodyY = 0.42 + Math.sin(t * 1.6) * 0.01;
        lArmX = -0.45;
        rArmX = -0.45;
        headRotY = Math.sin(t * 0.6) * 0.22;
        break;
      }
      case 'talking': {
        bodyY = 0.72 + Math.sin(t * 3.0) * 0.012;
        lArmX = -0.55 + Math.sin(t * 4.5) * 0.28;
        rArmX = -0.62 + Math.cos(t * 4.8) * 0.32;
        lArmZ = 0.22;
        rArmZ = -0.22;
        headRotX = Math.sin(t * 5.2) * 0.08;
        headRotY = Math.sin(t * 1.6) * 0.18;
        break;
      }
      case 'gesturing': {
        bodyY = 0.72 + Math.sin(t * 2.2) * 0.01;
        rArmX = -1.25 + Math.sin(t * 3.5) * 0.22;
        rArmZ = -0.35;
        lArmX = -0.35;
        headRotY = Math.sin(t * 1.2) * 0.25;
        break;
      }
      case 'waving': {
        bodyY = 0.72 + Math.sin(t * 4.0) * 0.015;
        rArmX = -2.55;
        rArmZ = -0.38 + Math.sin(t * 11.0) * 0.32;
        lArmX = -0.15;
        headRotZ = 0.1;
        break;
      }
      case 'laughing': {
        bodyY = 0.72 + Math.abs(Math.sin(t * 9.0)) * 0.04;
        bodyRotX = -0.08;
        lArmX = -0.65;
        rArmX = -0.65;
        headRotX = -0.18 + Math.sin(t * 11.0) * 0.08;
        break;
      }
      case 'celebrating': {
        bodyY = 0.72 + Math.abs(Math.sin(t * 7.5)) * 0.14;
        lArmX = -2.75 + Math.sin(t * 9.0) * 0.18;
        rArmX = -2.75 + Math.cos(t * 9.0) * 0.18;
        lArmZ = 0.32;
        rArmZ = -0.32;
        headRotX = -0.14;
        break;
      }
      case 'thinking': {
        bodyY = 0.72 + Math.sin(t * 1.3) * 0.008;
        rArmX = -1.55;
        rArmZ = 0.36;
        lArmX = -0.35;
        headRotZ = 0.14;
        headRotX = -0.06;
        headRotY = Math.sin(t * 0.7) * 0.14;
        break;
      }
      case 'confused': {
        bodyY = 0.72 + Math.sin(t * 1.8) * 0.01;
        lArmX = -0.75;
        rArmX = -0.75;
        lArmZ = 0.55;
        rArmZ = -0.55;
        headRotZ = Math.sin(t * 2.2) * 0.22;
        break;
      }
      case 'frustrated': {
        bodyY = 0.72 + Math.sin(t * 5.0) * 0.015;
        bodyRotX = 0.08;
        lArmX = -1.6 + Math.sin(t * 8.0) * 0.2;
        rArmX = -1.6 + Math.cos(t * 8.0) * 0.2;
        lArmZ = 0.28;
        rArmZ = -0.28;
        headRotY = Math.sin(t * 10.0) * 0.28;
        break;
      }
      case 'tired': {
        bodyY = 0.69 + Math.sin(t * 1.1) * 0.012;
        bodyRotX = 0.14;
        lArmX = 0.08;
        rArmX = 0.08;
        headRotX = 0.22 + Math.sin(t * 1.1) * 0.06;
        break;
      }
      case 'break': {
        bodyY = 0.72 + Math.sin(t * 1.6) * 0.01;
        rArmX = -1.05 + Math.sin(t * 1.2) * 0.14;
        rArmZ = 0.15;
        lArmX = -0.1;
        headRotY = Math.sin(t * 0.6) * 0.22;
        break;
      }
      case 'standing':
      default: {
        bodyY = 0.72 + Math.sin(t * 1.6) * 0.012;
        bodyRotZ = Math.sin(t * 0.7) * 0.02;
        headRotY = Math.sin(t * 0.65) * 0.22;
        break;
      }
    }

    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, bodyY, lerpRate);
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, bodyRotX, lerpRate);
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, bodyRotZ, lerpRate);
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headRotX, lerpRate);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headRotY, lerpRate);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, headRotZ, lerpRate);
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, lArmX, lerpRate);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, lArmZ, lerpRate);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rArmX, lerpRate);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rArmZ, lerpRate);
    }
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, lLegX, lerpRate);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rLegX, lerpRate);
    }
    if (emoteRef.current && emoteTex) {
      emoteRef.current.position.y = (isSeatedAnim ? 1.85 : 2.15) + Math.sin(t * 3.8) * 0.06;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onClick) return;
    e.stopPropagation();
    onClick();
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
      {/* Selection / Hover Ground Ring */}
      {(isSelected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <ringGeometry args={[0.38, 0.5, 24]} />
          <meshStandardMaterial
            color={isSelected ? '#38BDF8' : statusColor}
            emissive={isSelected ? '#38BDF8' : statusColor}
            emissiveIntensity={0.65}
          />
        </mesh>
      )}

      {/* Articulated Character Body Root */}
      <group ref={bodyRef} position={[0, isSeatedAnim ? 0.42 : 0.72, 0]}>
        {/* Hips / Waist */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.24]} />
          <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
        </mesh>

        {/* Articulated Left Leg + Shoe */}
        <group ref={leftLegRef} position={[-0.1, -0.02, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.44, 6, 10]} />
            <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
          </mesh>
          {/* Styled Sneaker / Office Shoe */}
          <mesh position={[0, -0.62, 0.05]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.24]} />
            <meshStandardMaterial color={appearance.shoeColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.67, 0.05]}>
            <boxGeometry args={[0.145, 0.03, 0.25]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
        </group>

        {/* Articulated Right Leg + Shoe */}
        <group ref={rightLegRef} position={[0.1, -0.02, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.44, 6, 10]} />
            <meshStandardMaterial color={appearance.pantsColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.62, 0.05]} castShadow>
            <boxGeometry args={[0.14, 0.1, 0.24]} />
            <meshStandardMaterial color={appearance.shoeColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.67, 0.05]}>
            <boxGeometry args={[0.145, 0.03, 0.25]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
        </group>

        {/* Torso & Outfit Styling */}
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[0.42, 0.48, 0.25]} />
          <meshStandardMaterial color={appearance.topColor} roughness={0.74} />
        </mesh>

        {/* Outfit Details: Blazer shirt + tie / Hoodie pocket + hood / Sweater collar / Vest */}
        {appearance.outfitStyle === 'blazer' && (
          <>
            <mesh position={[0, 0.34, 0.128]}>
              <boxGeometry args={[0.16, 0.4, 0.015]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.32, 0.138]}>
              <boxGeometry args={[0.05, 0.3, 0.015]} />
              <meshStandardMaterial color={appearance.accentColor} roughness={0.55} />
            </mesh>
          </>
        )}
        {appearance.outfitStyle === 'hoodie' && (
          <>
            <mesh position={[0, 0.52, -0.14]} castShadow>
              <boxGeometry args={[0.3, 0.14, 0.12]} />
              <meshStandardMaterial color={appearance.topColor} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.18, 0.13]}>
              <boxGeometry args={[0.26, 0.14, 0.03]} />
              <meshStandardMaterial color={appearance.accentColor} roughness={0.8} />
            </mesh>
          </>
        )}
        {appearance.outfitStyle === 'sweater' && (
          <mesh position={[0, 0.54, 0.02]}>
            <cylinderGeometry args={[0.13, 0.15, 0.08, 12]} />
            <meshStandardMaterial color={appearance.accentColor} roughness={0.75} />
          </mesh>
        )}
        {appearance.outfitStyle === 'vest' && (
          <mesh position={[0, 0.34, 0.128]}>
            <boxGeometry args={[0.12, 0.44, 0.015]} />
            <meshStandardMaterial color={appearance.accentColor} roughness={0.65} />
          </mesh>
        )}

        {/* Left Arm + Hand */}
        <group ref={leftArmRef} position={[-0.27, 0.49, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.3, 6, 8]} />
            <meshStandardMaterial
              color={appearance.outfitStyle === 'vest' ? appearance.accentColor : appearance.topColor}
              roughness={0.76}
            />
          </mesh>
          <mesh position={[0, -0.39, 0]}>
            <sphereGeometry args={[0.064, 10, 10]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.74} />
          </mesh>
        </group>

        {/* Right Arm + Hand (+ Optional Break Coffee Mug!) */}
        <group ref={rightArmRef} position={[0.27, 0.49, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.3, 6, 8]} />
            <meshStandardMaterial
              color={appearance.outfitStyle === 'vest' ? appearance.accentColor : appearance.topColor}
              roughness={0.76}
            />
          </mesh>
          <mesh position={[0, -0.39, 0]}>
            <sphereGeometry args={[0.064, 10, 10]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.74} />
          </mesh>
          {animation === 'break' && (
            <mesh position={[0, -0.43, 0.07]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.12, 10]} />
              <meshStandardMaterial color="#F59E0B" roughness={0.45} />
            </mesh>
          )}
        </group>

        {/* Neck */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.1, 10]} />
          <meshStandardMaterial color={appearance.skinColor} roughness={0.75} />
        </mesh>

        {/* Articulated Expressive Head */}
        <group ref={headRef} position={[0, 0.84, 0]}>
          {/* Head sphere */}
          <mesh castShadow>
            <sphereGeometry args={[0.24, 20, 18]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
          </mesh>

          {/* Ears */}
          <mesh position={[-0.23, -0.02, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.74} />
          </mesh>
          <mesh position={[0.23, -0.02, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.74} />
          </mesh>

          {/* Small sculpted nose */}
          <mesh position={[0, -0.025, 0.242]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color={appearance.skinColor} roughness={0.72} />
          </mesh>

          {/* Crisp procedural expressive face overlay curved slightly forward */}
          <mesh position={[0, -0.01, 0.238]}>
            <planeGeometry args={[0.31, 0.31]} />
            <meshBasicMaterial map={faceTex} transparent depthWrite={false} />
          </mesh>

          {/* Optional Stylish Glasses */}
          {appearance.hasGlasses && (
            <group position={[0, 0.01, 0.248]}>
              <mesh position={[-0.07, 0, 0]}>
                <torusGeometry args={[0.048, 0.008, 6, 16]} />
                <meshStandardMaterial color="#1E293B" metalness={0.5} />
              </mesh>
              <mesh position={[0.07, 0, 0]}>
                <torusGeometry args={[0.048, 0.008, 6, 16]} />
                <meshStandardMaterial color="#1E293B" metalness={0.5} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.045, 0.01, 0.01]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
            </group>
          )}

          {/* 5 Distinct Sculpted Low-Poly Hair Styles */}
          <mesh position={[0, 0.06, -0.02]} castShadow>
            <sphereGeometry args={[0.256, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
          </mesh>

          {appearance.hairStyle === 'quiff' && (
            <mesh position={[0.02, 0.2, 0.11]} rotation={[0.22, 0, -0.08]} castShadow>
              <boxGeometry args={[0.3, 0.12, 0.18]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
            </mesh>
          )}

          {appearance.hairStyle === 'bob' && (
            <>
              <mesh position={[-0.22, -0.04, -0.04]} castShadow>
                <boxGeometry args={[0.1, 0.26, 0.26]} />
                <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
              </mesh>
              <mesh position={[0.22, -0.04, -0.04]} castShadow>
                <boxGeometry args={[0.1, 0.26, 0.26]} />
                <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.04, -0.21]} castShadow>
                <boxGeometry args={[0.42, 0.26, 0.12]} />
                <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
              </mesh>
            </>
          )}

          {appearance.hairStyle === 'ponytail' && (
            <group position={[0, 0.06, -0.27]} rotation={[-0.45, 0, 0]}>
              <mesh castShadow>
                <capsuleGeometry args={[0.075, 0.24, 6, 8]} />
                <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
              </mesh>
            </group>
          )}

          {appearance.hairStyle === 'curly' && (
            <group>
              {[
                [-0.14, 0.2, 0.08],
                [0, 0.23, 0.1],
                [0.14, 0.2, 0.08],
                [-0.18, 0.14, -0.08],
                [0.18, 0.14, -0.08],
                [0, 0.18, -0.14],
              ].map(([hx, hy, hz], i) => (
                <mesh key={i} position={[hx, hy, hz]} castShadow>
                  <dodecahedronGeometry args={[0.1, 0]} />
                  <meshStandardMaterial color={appearance.hairColor} roughness={0.78} />
                </mesh>
              ))}
            </group>
          )}

          {appearance.hairStyle === 'sidepart' && (
            <mesh position={[-0.06, 0.18, 0.1]} rotation={[0.15, 0.25, 0.18]} castShadow>
              <boxGeometry args={[0.32, 0.09, 0.16]} />
              <meshStandardMaterial color={appearance.hairColor} roughness={0.72} />
            </mesh>
          )}
        </group>
      </group>

      {/* Floating Emote Speech Bubble (wave / laugh / celebrate / think / error / coffee) */}
      {emoteTex && (
        <sprite
          ref={emoteRef}
          position={[0.38, isSeatedAnim ? 1.85 : 2.15, 0]}
          scale={[0.72, 0.72, 1]}
        >
          <spriteMaterial map={emoteTex} transparent depthTest={false} />
        </sprite>
      )}

      {/* Clean WebGL Nameplate (always cleanly behind HUD) */}
      {nameLabel && (
        <LabelSprite
          position={[0, isSeatedAnim ? 2.02 : 2.34, 0]}
          title={nameLabel}
          subtitle={subLabel}
          accentColor={statusColor}
          selected={isSelected}
          variant="agent"
          scale={[3.4, 0.92, 1]}
          visible={showLabel}
          onClick={onClick}
        />
      )}
    </group>
  );
}
