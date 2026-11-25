import { memo, useMemo } from 'react';
import { BUILDING_CONFIG, VERTICAL_CORE } from '../blueprint';
import { getHqMaterials } from '../materials/hqMaterials';

interface SwitchbackStaircaseProps {
  /** Base floor elevation in meters (0 for F1->F2, 4.5 for F2->F3). */
  baseY: number;
  /** Render a safety glass guardrail across the West drop-off at the top landing (only for topmost floor). */
  showUpperGuardrail?: boolean;
}

const STEPS_PER_FLIGHT = 9;
const HALF_H = BUILDING_CONFIG.floorHeight / 2; // 2.25m
const RUN_LEN = 4.0; // Z from -9.0 to -13.0

/**
 * Walkable 18-step modern oak & dark-steel U-shaped switchback staircase with
 * intermediate landing and glass balustrades, fitting strictly inside VERTICAL_CORE.stairs.
 *
 * Geometry matches PlayerAvatar stair elevation math exactly:
 * - Flight 1 (West, X: -5.75..-3.65): ascends South->North (Z: -9 -> -13) from baseY to baseY + 2.25
 * - Mid-landing (X: -5.8..-1.2, Z: -14.8..-13.0): flat at baseY + 2.25
 * - Flight 2 (East, X: -3.35..-1.25): ascends North->South (Z: -13 -> -9) from baseY + 2.25 to baseY + 4.5
 */
export const SwitchbackStaircase = memo(function SwitchbackStaircase({
  baseY,
  showUpperGuardrail = true,
}: SwitchbackStaircaseProps) {
  const mats = getHqMaterials();
  const core = VERTICAL_CORE.stairs;
  const centerX = (core.minX + core.maxX) / 2; // -3.5

  const steps = useMemo(() => {
    const stepRise = HALF_H / STEPS_PER_FLIGHT; // 0.25m
    const stepTread = RUN_LEN / STEPS_PER_FLIGHT; // ~0.444m

    const flight1 = Array.from({ length: STEPS_PER_FLIGHT }, (_, i) => ({
      y: (i + 0.5) * stepRise,
      z: -9.0 - (i + 0.5) * stepTread,
    }));

    const flight2 = Array.from({ length: STEPS_PER_FLIGHT }, (_, i) => ({
      y: HALF_H + (i + 0.5) * stepRise,
      z: -13.0 + (i + 0.5) * stepTread,
    }));

    return { stepRise, stepTread, flight1, flight2 };
  }, []);

  const flightAngle = Math.atan2(HALF_H, RUN_LEN);
  const stringerLen = Math.hypot(HALF_H, RUN_LEN);

  return (
    <group position={[0, baseY, 0]}>
      {/* Flight 1 — West side going UP toward North */}
      {steps.flight1.map((s, idx) => (
        <group key={`f1-${idx}`} position={[-4.7, s.y, s.z]}>
          <mesh material={mats.structure.stairTread} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.09, steps.stepTread + 0.04]} />
          </mesh>
          <mesh position={[0, -0.09, 0.08]} material={mats.structure.stairSteel}>
            <boxGeometry args={[1.95, 0.14, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* Flight 1 Steel Stringer Beams */}
      <mesh
        position={[-5.68, HALF_H / 2 - 0.12, -11.0]}
        rotation={[flightAngle, 0, 0]}
        material={mats.structure.stairSteel}
        castShadow
      >
        <boxGeometry args={[0.1, 0.24, stringerLen]} />
      </mesh>
      <mesh
        position={[-3.72, HALF_H / 2 - 0.12, -11.0]}
        rotation={[flightAngle, 0, 0]}
        material={mats.structure.stairSteel}
        castShadow
      >
        <boxGeometry args={[0.1, 0.24, stringerLen]} />
      </mesh>

      {/* Center Glass Balustrade between Flight 1 and Flight 2 */}
      <mesh
        position={[centerX, HALF_H / 2 + 0.52, -11.0]}
        rotation={[flightAngle, 0, 0]}
        material={mats.walls.glassRailing}
      >
        <boxGeometry args={[0.05, 0.95, stringerLen]} />
      </mesh>
      <mesh
        position={[centerX, HALF_H / 2 + 1.0, -11.0]}
        rotation={[flightAngle, 0, 0]}
        material={mats.walls.woodBaseboard}
      >
        <boxGeometry args={[0.1, 0.07, stringerLen + 0.1]} />
      </mesh>

      {/* Mid-Level Turn Landing at Y = baseY + 2.25m */}
      <mesh
        position={[centerX, HALF_H - 0.08, -13.95]}
        material={mats.structure.stairTread}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[4.7, 0.18, 1.9]} />
      </mesh>
      <mesh
        position={[centerX, HALF_H - 0.2, -13.95]}
        material={mats.structure.stairSteel}
      >
        <boxGeometry args={[4.76, 0.1, 1.96]} />
      </mesh>

      {/* Flight 2 — East side going UP back toward South */}
      {steps.flight2.map((s, idx) => (
        <group key={`f2-${idx}`} position={[-2.3, s.y, s.z]}>
          <mesh material={mats.structure.stairTread} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.09, steps.stepTread + 0.04]} />
          </mesh>
          <mesh position={[0, -0.09, -0.08]} material={mats.structure.stairSteel}>
            <boxGeometry args={[1.95, 0.14, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* Flight 2 Steel Stringer Beams */}
      <mesh
        position={[-3.28, HALF_H * 1.5 - 0.12, -11.0]}
        rotation={[-flightAngle, 0, 0]}
        material={mats.structure.stairSteel}
        castShadow
      >
        <boxGeometry args={[0.1, 0.24, stringerLen]} />
      </mesh>
      <mesh
        position={[-1.32, HALF_H * 1.5 - 0.12, -11.0]}
        rotation={[-flightAngle, 0, 0]}
        material={mats.structure.stairSteel}
        castShadow
      >
        <boxGeometry args={[0.1, 0.24, stringerLen]} />
      </mesh>

      {/* Flight 2 Inner Glass Balustrade & Handrail */}
      <mesh
        position={[centerX + 0.14, HALF_H * 1.5 + 0.52, -11.0]}
        rotation={[-flightAngle, 0, 0]}
        material={mats.walls.glassRailing}
      >
        <boxGeometry args={[0.05, 0.95, stringerLen]} />
      </mesh>
      <mesh
        position={[centerX + 0.14, HALF_H * 1.5 + 1.0, -11.0]}
        rotation={[-flightAngle, 0, 0]}
        material={mats.walls.woodBaseboard}
      >
        <boxGeometry args={[0.1, 0.07, stringerLen + 0.1]} />
      </mesh>

      {/* Upper Floor Landing Safety Glass Railing along the West stair drop-off (topmost Floor 3 only!) */}
      {showUpperGuardrail && (
        <>
          <mesh
            position={[-4.7, BUILDING_CONFIG.floorHeight + 0.52, -9.05]}
            material={mats.walls.glassRailing}
          >
            <boxGeometry args={[2.2, 1.0, 0.05]} />
          </mesh>
          <mesh
            position={[-4.7, BUILDING_CONFIG.floorHeight + 1.04, -9.05]}
            material={mats.walls.woodBaseboard}
          >
            <boxGeometry args={[2.25, 0.07, 0.1]} />
          </mesh>
        </>
      )}
    </group>
  );
});
