import { memo, useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { getBadgeTexture } from '../materials/labelTextures';

interface LabelSpriteProps {
  position: [number, number, number];
  title: string;
  subtitle?: string;
  accentColor: string;
  selected?: boolean;
  variant?: 'room' | 'sign' | 'agent';
  scale?: [number, number, number];
  visible?: boolean;
  onClick?: () => void;
}

/**
 * Pure-WebGL billboard label rendered via cached CanvasTexture.
 * Stays naturally behind React HUD overlays and unmounts cleanly when hidden.
 */
export const LabelSprite = memo(function LabelSprite({
  position,
  title,
  subtitle,
  accentColor,
  selected = false,
  variant = 'room',
  scale,
  visible = true,
  onClick,
}: LabelSpriteProps) {
  const texture = useMemo(
    () => getBadgeTexture({ title, subtitle, accentColor, selected, variant }),
    [title, subtitle, accentColor, selected, variant],
  );

  if (!visible) return null;

  const spriteScale: [number, number, number] =
    scale ?? (variant === 'sign' ? [8.4, 2.1, 1] : [3.8, 1.04, 1]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onClick) return;
    event.stopPropagation();
    onClick();
  };

  return (
    <sprite
      position={position}
      scale={spriteScale}
      onClick={handleClick}
      onPointerOver={
        onClick
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        onClick
          ? () => {
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
});
