import {
  Armchair,
  Bookshelf,
  CoffeeTable,
  DisplayBoard,
  PottedPlant,
  RestroomInterior,
  RoundMeetingTable,
  Sofa,
  StorageCabinet,
  WaterCooler,
} from '../furniture/FurnitureKit';

/**
 * Second Floor (Floor 2, Y = 4.5) interior design for all 7 large department rooms
 * plus Break Hub, Coffee/Water Station, Shared Storage, and Restrooms A & B.
 *
 * Notice: Every department room intentionally preserves wide open floor space
 * so future Hermes, Gemini, OpenRouter, and Python workers can move right in.
 */
export function SecondFloorInterior() {
  return (
    <group>
      {/* =================================================================== */}
      {/* ROOM 1 — RESEARCH & INTELLIGENCE (X: -22..-14, Z: -15..-2)          */}
      {/* =================================================================== */}
      <group>
        <Bookshelf position={[-21.55, 0, -9.5]} rotationY={Math.PI / 2} width={2.8} />
        <Bookshelf position={[-21.55, 0, -5.5]} rotationY={Math.PI / 2} width={2.6} />
        <DisplayBoard
          position={[-14.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={3.2}
          height={1.7}
          theme="research"
          frameColor="#7C5638"
        />
        <RoundMeetingTable position={[-16.2, 0, -6.2]} radius={0.95} chairColor="#3B82F6" />
        <StorageCabinet position={[-15.2, 0, -14.2]} width={1.8} />
        <PottedPlant position={[-20.9, 0, -3.2]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 2 — DEVELOPMENT DEPARTMENT (X: -14..-6, Z: -15..-2)            */}
      {/* =================================================================== */}
      <group>
        <DisplayBoard
          position={[-6.22, 1.85, -9.8]}
          rotationY={-Math.PI / 2}
          width={3.4}
          height={1.75}
          theme="kanban"
          frameColor="#4F46E5"
        />
        {/* Small dev collaboration nook (South-East corner, leaving middle spacious) */}
        <Sofa position={[-7.6, 0, -5.2]} rotationY={-Math.PI / 2} width={2.4} color="#6366F1" />
        <CoffeeTable position={[-9.0, 0, -5.2]} width={1.1} depth={0.7} />
        <StorageCabinet position={[-13.2, 0, -4.6]} rotationY={Math.PI / 2} width={1.6} />
        <PottedPlant position={[-7.0, 0, -13.8]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 3 — CONTENT CREATION DEPARTMENT (X: +11..+22, Z: -15..-2)      */}
      {/* =================================================================== */}
      <group>
        {/* Creative storyboard & video editing display on West wall */}
        <DisplayBoard
          position={[11.22, 1.85, -9.2]}
          rotationY={Math.PI / 2}
          width={3.4}
          height={1.8}
          theme="video-edit"
          frameColor="#EC4899"
        />
        {/* Short-form filming & green-screen corner (North-East corner, nod to Reference Image 3!) */}
        <group position={[20.2, 0, -12.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#22C55E" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.35, -1.35]}>
            <boxGeometry args={[2.8, 2.7, 0.08]} />
            <meshStandardMaterial color="#22C55E" roughness={0.85} />
          </mesh>
          {/* Ring light tripod */}
          <mesh position={[-0.9, 0.8, 0.9]}>
            <cylinderGeometry args={[0.03, 0.05, 1.6, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[-0.9, 1.78, 0.9]} rotation={[0, 0.4, 0]}>
            <torusGeometry args={[0.24, 0.04, 8, 18]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#F8FAFC" emissiveIntensity={1.0} />
          </mesh>
        </group>
        {/* Small Media Review Space (South-East corner) */}
        <Sofa position={[19.2, 0, -5.8]} rotationY={-Math.PI / 2} width={2.6} color="#EC4899" />
        <CoffeeTable position={[17.6, 0, -5.8]} width={1.2} depth={0.75} />
        <Bookshelf position={[11.42, 0, -5.2]} rotationY={Math.PI / 2} width={2.4} />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.0} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 4 — MARKETING & REAL ESTATE (X: -22..-11, Z: +2..+15)          */}
      {/* =================================================================== */}
      <group>
        {/* Property Listing Showcase Wall Displays */}
        <DisplayBoard
          position={[-21.78, 1.85, 8.2]}
          rotationY={Math.PI / 2}
          width={3.6}
          height={1.85}
          theme="real-estate"
          frameColor="#EA580C"
        />
        <RoundMeetingTable position={[-13.8, 0, 6.2]} radius={1.05} chairColor="#F97316" />
        <Bookshelf position={[-11.42, 0, 10.5]} rotationY={-Math.PI / 2} width={2.4} />
        <PottedPlant position={[-20.8, 0, 3.4]} scale={1.0} />
        <PottedPlant position={[-12.2, 0, 13.8]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 5 — PERSONAL ASSISTANT & ADMIN (X: -11..0, Z: +2..+15)         */}
      {/* =================================================================== */}
      <group>
        <DisplayBoard
          position={[-10.78, 1.85, 8.5]}
          rotationY={Math.PI / 2}
          width={3.2}
          height={1.75}
          theme="calendar"
          frameColor="#10B981"
        />
        <StorageCabinet position={[-1.0, 0, 11.4]} rotationY={-Math.PI / 2} width={2.2} />
        <StorageCabinet position={[-1.0, 0, 8.6]} rotationY={-Math.PI / 2} width={2.2} />
        {/* Small private discussion nook */}
        <RoundMeetingTable position={[-4.2, 0, 6.2]} radius={0.95} chairColor="#10B981" />
        <PottedPlant position={[-9.8, 0, 3.4]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 6 — AGENT OPERATIONS & MONITORING (X: 0..+11, Z: +2..+15)      */}
      {/* =================================================================== */}
      <group>
        {/* Giant 3-Panel SIMULATED DEMO Agent Operations Telemetry Wall (West side facing +X, unobstructed South windows!) */}
        <group position={[0.32, 0, 8.6]} rotation={[0, Math.PI / 2, 0]}>
          {/* Dark architectural command wall backing */}
          <mesh position={[0, 1.6, -0.08]} castShadow>
            <boxGeometry args={[9.4, 3.0, 0.12]} />
            <meshStandardMaterial color="#1E293B" roughness={0.6} />
          </mesh>
          <DisplayBoard
            position={[0, 1.9, 0.04]}
            width={4.4}
            height={2.05}
            theme="ops-dashboard"
            frameColor="#0F172A"
          />
          <DisplayBoard
            position={[-3.35, 1.9, 0.04]}
            width={2.05}
            height={1.55}
            theme="code"
            frameColor="#0F172A"
          />
          <DisplayBoard
            position={[3.35, 1.9, 0.04]}
            width={2.05}
            height={1.55}
            theme="directory"
            frameColor="#0F172A"
          />
        </group>
        {/* Telemetry / server cabinets along East partition */}
        <StorageCabinet position={[10.35, 0, 7.0]} rotationY={-Math.PI / 2} width={2.4} color="#334155" />
        <PottedPlant position={[1.3, 0, 3.3]} scale={0.95} />
        <PottedPlant position={[9.9, 0, 3.3]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* ROOM 7 — FUTURE EXPANSION DEPARTMENT (X: +11..+22, Z: +2..+15)      */}
      {/* =================================================================== */}
      <group>
        {/* Intentionally spacious with floor-marked future workstation bays */}
        {[
          [14.2, 6.5],
          [18.8, 6.5],
          [18.8, 12.0],
        ].map(([bx, bz], idx) => (
          <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.045, bz]}>
            <ringGeometry args={[1.15, 1.28, 4]} />
            <meshStandardMaterial color="#84CC16" transparent opacity={0.55} />
          </mesh>
        ))}
        <StorageCabinet position={[20.8, 0, 3.4]} rotationY={Math.PI} width={1.8} />
        <PottedPlant position={[12.2, 0, 3.4]} scale={1.0} />
        <PottedPlant position={[20.8, 0, 13.8]} scale={1.05} />
      </group>

      {/* =================================================================== */}
      {/* SECOND-FLOOR SHARED FACILITIES (Break Hub, Coffee, Storage, WCs)    */}
      {/* =================================================================== */}
      {/* Operations Break Hub & Coffee/Water Station (X: -6..+11, Z: -9..-2) */}
      <group>
        {/* Coffee & Water Station counter along East wall of hub */}
        <group position={[10.35, 0, -5.2]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[2.6, 0.92, 0.72]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.94, 0]}>
            <boxGeometry args={[2.7, 0.07, 0.78]} />
            <meshStandardMaterial color="#B6895B" />
          </mesh>
          <mesh position={[-0.6, 1.18, 0]}>
            <boxGeometry args={[0.48, 0.4, 0.38]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
        <WaterCooler position={[10.3, 0, -7.2]} />
        {/* Comfortable Break Seating in center of hub (clear of stairs/elevator/doors) */}
        <Sofa position={[2.8, 0, -5.4]} rotationY={0} width={2.4} color="#0EA5E9" />
        <Armchair position={[5.4, 0, -5.4]} rotationY={-Math.PI / 2} color="#F59E0B" />
        <CoffeeTable position={[3.6, 0, -3.9]} width={1.4} depth={0.75} />
        <PottedPlant position={[-5.2, 0, -3.2]} scale={0.95} />
      </group>

      {/* Shared Storage Room (X: 2..5, Z: -15..-9) */}
      <group position={[3.5, 0, -12.6]}>
        <Bookshelf position={[-1.05, 0, -0.6]} rotationY={Math.PI / 2} width={2.8} woodColor="#64748B" />
        <Bookshelf position={[1.05, 0, -0.6]} rotationY={-Math.PI / 2} width={2.8} woodColor="#64748B" />
        {/* Shared office printer/copier */}
        <mesh position={[0, 0.52, -1.7]} castShadow>
          <boxGeometry args={[0.95, 1.04, 0.72]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
        </mesh>
      </group>

      {/* Second-Floor Restrooms */}
      <RestroomInterior centerX={6.5} />
      <RestroomInterior centerX={9.5} />
    </group>
  );
}
