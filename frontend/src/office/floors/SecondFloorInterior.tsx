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
import {
  BeanbagChair,
  CardboardArchiveBox,
  CoatRack,
  Dartboard,
  FireExtinguisher,
  NeonCactusLamp,
  RollingChartStand,
  TakeawayCoffeeCup,
  WallClock,
  WetFloorSign,
} from '../furniture/PolygonProps';

/**
 * Second Floor (Floor 2, Y = 4.5) — Synty POLYGON upgraded interiors for all 7 department rooms
 * plus Break Hub, Coffee/Water Station, Shared Storage, and Restrooms A & B.
 *
 * Notice: All 7 department rooms remain EMPTY of assigned AI employees initially,
 * preserving spacious floor bays ready for future Hermes, Gemini, OpenRouter, and Python workers.
 */
export function SecondFloorInterior() {
  return (
    <group>
      {/* =================================================================== */}
      {/* ROOM 1 — RESEARCH & INTELLIGENCE (X: -22..-14, Z: -15..-2)          */}
      {/* =================================================================== */}
      <group>
        <Bookshelf position={[-21.55, 0, -9.5]} rotationY={Math.PI / 2} width={2.8} />
        <Bookshelf position={[-21.55, 0, -5.5]} rotationY={Math.PI / 2} width={2.6} showTrophies={false} />
        <DisplayBoard
          position={[-14.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={3.2}
          height={1.7}
          theme="research"
          frameColor="#6D4830"
        />
        <WallClock position={[-14.22, 2.55, -4.6]} rotationY={-Math.PI / 2} />
        <RoundMeetingTable position={[-16.2, 0, -6.2]} radius={0.95} chairColor="#3B6E8C" />
        <StorageCabinet position={[-15.2, 0, -14.2]} width={1.8} topDecor="globe" />
        <CardboardArchiveBox position={[-20.8, 0, -12.8]} rotationY={0.3} />
        <PottedPlant position={[-20.9, 0, -3.2]} scale={1.0} variant="palm" />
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
          frameColor="#374151"
        />
        <Dartboard position={[-6.22, 1.85, -6.8]} rotationY={-Math.PI / 2} />
        <WallClock position={[-10.0, 2.5, -14.76]} rotationY={0} />
        {/* Dev collaboration nook (South-East corner, keeping center spacious) */}
        <Sofa
          position={[-7.6, 0, -5.0]}
          rotationY={-Math.PI / 2}
          width={2.4}
          color="#3E4B5E"
          pillowColor="#D4A359"
        />
        <CoffeeTable position={[-9.1, 0, -5.0]} width={1.15} depth={0.72} woodColor="#464C56" />
        <StorageCabinet
          position={[-13.2, 0, -4.6]}
          rotationY={Math.PI / 2}
          width={1.6}
          topDecor="cactus"
        />
        <CardboardArchiveBox position={[-13.1, 0, -6.2]} rotationY={0.22} />
        <PottedPlant position={[-7.0, 0, -13.8]} scale={1.0} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 3 — CONTENT CREATION DEPARTMENT (X: +11..+22, Z: -15..-2)      */}
      {/* =================================================================== */}
      <group>
        <DisplayBoard
          position={[11.22, 1.85, -9.2]}
          rotationY={Math.PI / 2}
          width={3.4}
          height={1.8}
          theme="video-edit"
          frameColor="#2B313B"
        />
        <WallClock position={[11.22, 2.55, -12.4]} rotationY={Math.PI / 2} />

        {/* Detailed Short-Form Filming & Green-Screen Studio Bay (North-East corner) */}
        <group position={[20.2, 0, -12.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#34A853" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.35, -1.35]}>
            <boxGeometry args={[2.8, 2.7, 0.08]} />
            <meshStandardMaterial color="#34A853" roughness={0.85} />
          </mesh>
          {/* Studio Ring Light & Cinema Camera Tripod */}
          <mesh position={[-0.9, 0.8, 0.9]}>
            <cylinderGeometry args={[0.025, 0.045, 1.6, 6]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[-0.9, 1.78, 0.9]} rotation={[0, 0.4, 0]}>
            <torusGeometry args={[0.24, 0.036, 6, 12]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FEF3C7" emissiveIntensity={1.1} />
          </mesh>
          {/* Softbox Key Light opposite */}
          <mesh position={[0.9, 0.85, 0.95]}>
            <cylinderGeometry args={[0.025, 0.045, 1.7, 6]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[0.9, 1.82, 0.95]} rotation={[0.2, -0.5, 0]}>
            <boxGeometry args={[0.42, 0.42, 0.22]} />
            <meshStandardMaterial color="#1E242D" flatShading />
          </mesh>
          <mesh position={[0.8, 1.82, 0.85]} rotation={[0.2, -0.5, 0]}>
            <planeGeometry args={[0.38, 0.38]} />
            <meshStandardMaterial color="#FFFBEB" emissive="#FEF3C7" emissiveIntensity={0.9} />
          </mesh>
        </group>

        {/* Media Review Lounge (South-East corner) */}
        <Sofa
          position={[19.2, 0, -5.8]}
          rotationY={-Math.PI / 2}
          width={2.6}
          color="#9A5B6E"
          pillowColor="#E5DED0"
        />
        <CoffeeTable position={[17.6, 0, -5.8]} width={1.2} depth={0.75} woodColor="#464C56" />
        <Bookshelf position={[11.42, 0, -5.2]} rotationY={Math.PI / 2} width={2.4} />
        <NeonCactusLamp position={[11.42, 2.15, -4.6]} />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.05} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 4 — MARKETING & REAL ESTATE (X: -22..-11, Z: +2..+15)          */}
      {/* =================================================================== */}
      <group>
        <DisplayBoard
          position={[-21.78, 1.85, 8.2]}
          rotationY={Math.PI / 2}
          width={3.6}
          height={1.85}
          theme="real-estate"
          frameColor="#8C4E32"
        />
        <RollingChartStand position={[-20.0, 0, 12.6]} rotationY={2.35} />
        <RoundMeetingTable position={[-13.8, 0, 6.2]} radius={1.05} chairColor="#B86B43" />
        <Bookshelf position={[-11.42, 0, 10.5]} rotationY={-Math.PI / 2} width={2.4} />
        <StorageCabinet position={[-11.6, 0, 13.6]} rotationY={-Math.PI / 2} width={1.6} topDecor="globe" />
        <PottedPlant position={[-20.8, 0, 3.4]} scale={1.05} variant="palm" />
        <PottedPlant position={[-12.6, 0, 13.8]} scale={0.95} variant="snake" />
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
          frameColor="#2F5D62"
        />
        <WallClock position={[-10.78, 2.55, 5.2]} rotationY={Math.PI / 2} />
        <StorageCabinet
          position={[-1.0, 0, 11.4]}
          rotationY={-Math.PI / 2}
          width={2.2}
          topDecor="files"
        />
        <StorageCabinet
          position={[-1.0, 0, 8.6]}
          rotationY={-Math.PI / 2}
          width={2.2}
          topDecor="globe"
        />
        <CardboardArchiveBox position={[-1.2, 0, 13.5]} rotationY={0.18} />
        <CoatRack position={[-9.8, 0, 13.6]} />
        <RoundMeetingTable position={[-4.2, 0, 6.2]} radius={0.95} chairColor="#3B6E68" />
        <PottedPlant position={[-9.8, 0, 3.4]} scale={1.0} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 6 — AGENT OPERATIONS & MONITORING (X: 0..+11, Z: +2..+15)      */}
      {/* =================================================================== */}
      <group>
        {/* Giant 3-Panel SIMULATED DEMO Agent Operations Telemetry Wall */}
        <group position={[0.32, 0, 8.6]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 1.6, -0.08]} castShadow>
            <boxGeometry args={[9.4, 3.0, 0.12]} />
            <meshStandardMaterial color="#1E242D" roughness={0.55} flatShading />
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
        <StorageCabinet
          position={[10.35, 0, 7.0]}
          rotationY={-Math.PI / 2}
          width={2.4}
          color="#374151"
          topDecor="cactus"
        />
        <FireExtinguisher position={[10.4, 0.85, 4.4]} />
        <PottedPlant position={[1.3, 0, 3.3]} scale={0.95} variant="snake" />
        <PottedPlant position={[9.9, 0, 3.3]} scale={1.0} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 7 — FUTURE EXPANSION DEPARTMENT (X: +11..+22, Z: +2..+15)      */}
      {/* =================================================================== */}
      <group>
        {[
          [14.2, 6.5],
          [18.8, 6.5],
          [18.8, 12.0],
        ].map(([bx, bz], idx) => (
          <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.045, bz]}>
            <ringGeometry args={[1.15, 1.28, 4]} />
            <meshStandardMaterial color="#6DA853" transparent opacity={0.58} />
          </mesh>
        ))}
        <RollingChartStand position={[13.2, 0, 12.6]} rotationY={0.85} />
        <CardboardArchiveBox position={[20.5, 0, 5.2]} rotationY={-0.3} />
        <CardboardArchiveBox position={[19.8, 0, 4.4]} rotationY={0.42} />
        <StorageCabinet position={[20.8, 0, 3.4]} rotationY={Math.PI} width={1.8} topDecor="files" />
        <PottedPlant position={[12.2, 0, 3.4]} scale={1.0} variant="palm" />
        <PottedPlant position={[20.8, 0, 13.8]} scale={1.05} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* SECOND-FLOOR SHARED FACILITIES (Break Hub, Coffee, Storage, WCs)    */}
      {/* =================================================================== */}
      <group>
        {/* Floor-2 Mini-Kitchenette Coffee & Snack Counter */}
        <group position={[10.35, 0, -5.2]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[2.8, 0.92, 0.72]} />
            <meshStandardMaterial color="#ECEEF2" roughness={0.55} flatShading />
          </mesh>
          <mesh position={[0, 0.94, 0]}>
            <boxGeometry args={[2.9, 0.07, 0.78]} />
            <meshStandardMaterial color="#5A616C" roughness={0.5} flatShading />
          </mesh>
          {/* Espresso maker + mugs */}
          <mesh position={[-0.75, 1.18, -0.05]} castShadow>
            <boxGeometry args={[0.52, 0.42, 0.38]} />
            <meshStandardMaterial color="#B8423B" roughness={0.4} flatShading />
          </mesh>
          <TakeawayCoffeeCup position={[0.2, 0.975, 0.05]} cupColor="#2F6B6F" />
          <TakeawayCoffeeCup position={[0.42, 0.975, -0.06]} cupColor="#C78538" />
        </group>
        <WaterCooler position={[10.3, 0, -7.4]} />
        <WetFloorSign position={[8.6, 0, -7.4]} rotationY={-0.5} />
        <FireExtinguisher position={[5.2, 0.85, -8.8]} />

        {/* Cozy Break Hub Seating + Beanbags */}
        <Sofa
          position={[2.8, 0, -5.6]}
          rotationY={0}
          width={2.5}
          color="#4A6B7C"
          pillowColor="#D4A359"
        />
        <Armchair position={[5.5, 0, -5.6]} rotationY={-Math.PI / 2} color="#C78548" />
        <BeanbagChair position={[0.4, 0, -5.0]} rotationY={0.7} color="#8BA45B" />
        <CoffeeTable position={[3.6, 0, -3.9]} width={1.4} depth={0.75} woodColor="#6D4830" />
        <PottedPlant position={[-5.2, 0, -3.2]} scale={1.0} variant="palm" />
      </group>

      {/* Shared Storage & Print Room (X: 2..5, Z: -15..-9) */}
      <group position={[3.5, 0, -12.6]}>
        <Bookshelf position={[-1.05, 0, -0.6]} rotationY={Math.PI / 2} width={2.8} woodColor="#5B6470" showTrophies={false} />
        <Bookshelf position={[1.05, 0, -0.6]} rotationY={-Math.PI / 2} width={2.8} woodColor="#5B6470" showTrophies={false} />
        <CardboardArchiveBox position={[0, 0, 0.4]} rotationY={0.2} />
        {/* Detailed Multi-Function Office Printer / Copier */}
        <group position={[0, 0, -1.7]}>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[0.96, 1.04, 0.72]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 1.08, -0.08]}>
            <boxGeometry args={[0.88, 0.1, 0.56]} />
            <meshStandardMaterial color="#334155" flatShading />
          </mesh>
          <mesh position={[0.3, 1.06, 0.25]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.24, 0.14, 0.04]} />
            <meshStandardMaterial color="#0EA5E9" emissive="#38BDF8" emissiveIntensity={0.35} />
          </mesh>
        </group>
      </group>

      {/* Second-Floor Restrooms */}
      <RestroomInterior centerX={6.5} />
      <RestroomInterior centerX={9.5} />
    </group>
  );
}
