import { useState } from 'react';
import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import type { Workstation } from '../../agents/types';

interface WorkstationMeshProps {
  workstation: Workstation;
  accentColor: string;
  chairColor: string;
  screenColor: string;
  isSelected: boolean;
  onSelect: (workstationId: string) => void;
}

/**
 * Modular stylized low-poly workstation:
 * Crisp white desktop, dark cylindrical legs, dual monitors, articulated desk lamp,
 * tidy stationery props, and a colorful swivel chair.
 */
export function WorkstationMesh({
  workstation,
  accentColor,
  chairColor,
  screenColor,
  isSelected,
  onSelect,
}: WorkstationMeshProps) {
  const [hovered, setHovered] = useState(false);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(workstation.id);
  };

  return (
    <group
      position={workstation.position}
      rotation={[0, workstation.rotationY, 0]}
      onClick={handleClick}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Selection / hover floor ring */}
      {(hovered || isSelected) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.15]}>
          <ringGeometry args={[1.55, 1.72, 32]} />
          <meshStandardMaterial
            color={isSelected ? '#38BDF8' : accentColor}
            emissive={isSelected ? '#38BDF8' : accentColor}
            emissiveIntensity={0.45}
          />
        </mesh>
      )}

      {/* White modular desktop */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.08, 1.25]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.65} />
      </mesh>

      {/* Four dark cylindrical desk legs */}
      {[
        [-1.1, 0.36, -0.5],
        [1.1, 0.36, -0.5],
        [-1.1, 0.36, 0.5],
        [1.1, 0.36, 0.5],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.72, 10]} />
          <meshStandardMaterial color="#2D3138" roughness={0.6} />
        </mesh>
      ))}

      {/* Primary monitor (left-center) */}
      <group position={[-0.38, 0.8, -0.25]} rotation={[0, 0.1, 0]}>
        {/* Stand */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.3, 0.03, 0.22]} />
          <meshStandardMaterial color="#64748B" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.16, -0.02]} castShadow>
          <boxGeometry args={[0.07, 0.26, 0.06]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        {/* Bezel */}
        <mesh position={[0, 0.44, 0.02]} castShadow>
          <boxGeometry args={[0.88, 0.52, 0.05]} />
          <meshStandardMaterial color="#262B33" roughness={0.5} />
        </mesh>
        {/* Screen */}
        <mesh position={[0, 0.44, 0.05]}>
          <planeGeometry args={[0.8, 0.44]} />
          <meshStandardMaterial
            color={screenColor}
            emissive={screenColor}
            emissiveIntensity={0.45}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Secondary monitor (right-center) */}
      <group position={[0.46, 0.8, -0.22]} rotation={[0, -0.18, 0]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.26, 0.03, 0.2]} />
          <meshStandardMaterial color="#64748B" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.15, -0.02]} castShadow>
          <boxGeometry args={[0.06, 0.24, 0.05]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.41, 0.02]} castShadow>
          <boxGeometry args={[0.76, 0.46, 0.05]} />
          <meshStandardMaterial color="#262B33" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.41, 0.05]}>
          <planeGeometry args={[0.68, 0.39]} />
          <meshStandardMaterial
            color="#E0F2FE"
            emissive="#BAE6FD"
            emissiveIntensity={0.35}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Keyboard & desk mat */}
      <mesh position={[0, 0.805, 0.24]} receiveShadow>
        <boxGeometry args={[0.92, 0.01, 0.34]} />
        <meshStandardMaterial color={accentColor} roughness={0.9} />
      </mesh>
      <mesh position={[-0.08, 0.82, 0.24]} castShadow>
        <boxGeometry args={[0.46, 0.022, 0.16]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      <mesh position={[0.28, 0.82, 0.25]} castShadow>
        <boxGeometry args={[0.08, 0.025, 0.12]} />
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </mesh>

      {/* Articulated desk lamp (left corner, inspired by reference) */}
      <group position={[-0.98, 0.8, 0.22]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.04, 12]} />
          <meshStandardMaterial color="#64748B" roughness={0.5} />
        </mesh>
        <mesh position={[0.05, 0.2, -0.04]} rotation={[0.2, 0, -0.3]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.36, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
        <mesh position={[0.18, 0.37, -0.06]} rotation={[0, 0, -0.8]} castShadow>
          <coneGeometry args={[0.09, 0.14, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
        <mesh position={[0.23, 0.34, -0.06]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FDE047"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>

      {/* Tidy paper tray & coffee mug (right side) */}
      <group position={[0.92, 0.8, 0.25]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[0.34, 0.09, 0.42]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.11, 0]} castShadow>
          <boxGeometry args={[0.28, 0.07, 0.36]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[0.72, 0.86, -0.02]} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.11, 10]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.45} />
      </mesh>
      {/* Pen cup */}
      <mesh position={[-0.78, 0.87, -0.2]} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.13, 10]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      <mesh position={[-0.79, 0.96, -0.2]} rotation={[0.1, 0, 0.15]}>
        <cylinderGeometry args={[0.01, 0.01, 0.12, 6]} />
        <meshStandardMaterial color="#3B82F6" />
      </mesh>
      <mesh position={[-0.76, 0.96, -0.19]} rotation={[-0.1, 0, -0.15]}>
        <cylinderGeometry args={[0.01, 0.01, 0.12, 6]} />
        <meshStandardMaterial color="#EF4444" />
      </mesh>

      {/* Colorful swivel office chair positioned behind/in front of desk */}
      <group position={[0, 0, 0.88]}>
        {/* Base */}
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.06, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.34, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
        {/* Seat cushion */}
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.1, 0.54]} />
          <meshStandardMaterial color={chairColor} roughness={0.75} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, 0.78, 0.24]} castShadow>
          <boxGeometry args={[0.54, 0.62, 0.09]} />
          <meshStandardMaterial color={chairColor} roughness={0.75} />
        </mesh>
      </group>

      {/* Hover/Selection label */}
      {(hovered || isSelected) && (
        <Html position={[0, 1.85, -0.2]} center distanceFactor={13}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-sm">
            {workstation.label}
          </div>
        </Html>
      )}
    </group>
  );
}
