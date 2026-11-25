import { memo } from 'react';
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
  ArchitecturalModelTable,
  BeanbagChair,
  BriefcaseProp,
  CardboardArchiveBox,
  CoatRack,
  Dartboard,
  FireExtinguisher,
  FloorBookPile,
  FoosballTable,
  IndoorPlanterTrough,
  JanitorUtilityCart,
  MagazineRack,
  NeonCactusLamp,
  OfficePrinterStation,
  RefreshmentCredenza,
  RollingChartStand,
  ServerRackTower,
  SnackVendingMachine,
  StandingFloorLamp,
  TakeawayCoffeeCup,
  WallClock,
  WetFloorSign,
  WhiteboardEasel,
} from '../furniture/PolygonProps';

/**
 * Second Floor (Floor 2, Y = 4.5) — Densely detailed, zero-overlap Synty POLYGON interiors
 * for all 7 large department rooms plus Break Hub, Corridor, Storage, and Restrooms A & B.
 *
 * All 7 department rooms remain EMPTY of assigned AI employees initially (ready for future
 * Hermes, Gemini, OpenRouter, and Python workers) while looking richly outfitted and alive!
 */
export const SecondFloorInterior = memo(function SecondFloorInterior() {
  return (
    <group>
      {/* =================================================================== */}
      {/* ROOM 1 — RESEARCH & INTELLIGENCE (X: -22..-14, Z: -15..-2)          */}
      {/* Starter desks at [-19.4,-12], [-16.4,-12], [-19.4,-7.8]             */}
      {/* =================================================================== */}
      <group>
        {/* Warm study rug anchoring the research collaboration zone */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-16.2, 0.045, -6.2]} receiveShadow>
          <circleGeometry args={[2.1, 14]} />
          <meshStandardMaterial color="#D5CCB9" roughness={0.95} />
        </mesh>
        <Bookshelf position={[-21.55, 0, -9.5]} rotationY={Math.PI / 2} width={2.6} />
        <Bookshelf position={[-21.55, 0, -5.6]} rotationY={Math.PI / 2} width={2.4} showTrophies={false} />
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
        {/* Cozy Research Reading Armchair Nook in South-West corner */}
        <Armchair position={[-20.4, 0, -3.5]} rotationY={Math.PI / 4} color="#4A6B7C" />
        <StandingFloorLamp position={[-21.2, 0, -2.8]} />
        <FloorBookPile position={[-19.2, 0, -3.4]} rotationY={0.4} />
        <OfficePrinterStation position={[-15.2, 0, -14.2]} rotationY={0} />
        <CardboardArchiveBox position={[-21.1, 0, -13.9]} rotationY={0.25} />
        <IndoorPlanterTrough position={[-15.4, 0, -2.55]} length={2.2} />
        <PottedPlant position={[-14.8, 0, -11.4]} scale={0.95} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 2 — DEVELOPMENT DEPARTMENT (X: -14..-6, Z: -15..-2)            */}
      {/* Starter desks at [-11.5,-12], [-8.4,-12], [-11.5,-7.8]              */}
      {/* =================================================================== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8.3, 0.045, -5.4]} receiveShadow>
          <planeGeometry args={[3.8, 4.2]} />
          <meshStandardMaterial color="#838C9B" roughness={0.95} />
        </mesh>
        <DisplayBoard
          position={[-6.22, 1.85, -9.8]}
          rotationY={-Math.PI / 2}
          width={3.4}
          height={1.75}
          theme="kanban"
          frameColor="#374151"
        />
        <Dartboard position={[-6.22, 1.85, -6.6]} rotationY={-Math.PI / 2} />
        <WallClock position={[-10.0, 2.5, -14.76]} rotationY={0} />
        {/* Local Dev Test Server Rack + Whiteboard Easel */}
        <ServerRackTower position={[-13.4, 0, -14.0]} rotationY={Math.PI / 2} ledColor="#38BDF8" />
        <WhiteboardEasel position={[-6.9, 0, -13.6]} rotationY={-2.35} />
        {/* Dev Collaboration Nook (South-East corner) */}
        <Sofa
          position={[-7.2, 0, -5.2]}
          rotationY={-Math.PI / 2}
          width={2.4}
          color="#3E4B5E"
          pillowColor="#D4A359"
        />
        <CoffeeTable position={[-8.8, 0, -5.2]} width={1.15} depth={0.72} woodColor="#464C56" />
        <BeanbagChair position={[-8.6, 0, -7.6]} rotationY={0.5} color="#4A7EA8" />
        <StandingFloorLamp position={[-6.8, 0, -3.2]} poleColor="#374151" />
        <StorageCabinet
          position={[-13.2, 0, -4.6]}
          rotationY={Math.PI / 2}
          width={1.6}
          topDecor="cactus"
        />
        <CardboardArchiveBox position={[-13.1, 0, -3.0]} rotationY={0.22} />
        <FloorBookPile position={[-13.0, 0, -6.2]} rotationY={-0.3} />
        <PottedPlant position={[-6.8, 0, -12.0]} scale={0.95} variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 3 — CONTENT CREATION DEPARTMENT (X: +11..+22, Z: -15..-2)      */}
      {/* Starter desks at [13.8,-12], [17.4,-12]                             */}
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

        {/* Short-Form Filming & Green-Screen Studio Bay (North-East corner) */}
        <group position={[20.2, 0, -12.6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#34A853" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.35, -1.35]}>
            <boxGeometry args={[2.8, 2.7, 0.08]} />
            <meshStandardMaterial color="#34A853" roughness={0.85} />
          </mesh>
          {/* Ring Light */}
          <mesh position={[-0.9, 0.8, 0.9]}>
            <cylinderGeometry args={[0.025, 0.045, 1.6, 6]} />
            <meshStandardMaterial color="#272D36" flatShading />
          </mesh>
          <mesh position={[-0.9, 1.78, 0.9]} rotation={[0, 0.4, 0]}>
            <torusGeometry args={[0.24, 0.036, 6, 12]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FEF3C7" emissiveIntensity={1.1} />
          </mesh>
          {/* Studio Cinema Camera on Tripod */}
          <group position={[0.0, 0, 1.15]}>
            <mesh position={[0, 0.68, 0]}>
              <cylinderGeometry args={[0.028, 0.05, 1.36, 6]} />
              <meshStandardMaterial color="#1E242D" flatShading />
            </mesh>
            <mesh position={[0, 1.4, 0]} castShadow>
              <boxGeometry args={[0.22, 0.2, 0.34]} />
              <meshStandardMaterial color="#1E242D" flatShading />
            </mesh>
            <mesh position={[0, 1.4, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.08, 0.16, 7]} />
              <meshStandardMaterial color="#334155" metalness={0.5} flatShading />
            </mesh>
          </group>
          {/* Softbox Key Light */}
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

        {/* Studio Gear & Media Archive Props along West & East edges */}
        <StorageCabinet
          position={[21.1, 0, -9.2]}
          rotationY={-Math.PI / 2}
          width={1.8}
          color="#374151"
          topDecor="cactus"
        />
        <BriefcaseProp position={[20.3, 0, -9.8]} rotationY={0.4} />
        <OfficePrinterStation position={[11.75, 0, -8.8]} rotationY={Math.PI / 2} />
        <Bookshelf position={[11.42, 0, -5.2]} rotationY={Math.PI / 2} width={2.4} />
        <NeonCactusLamp position={[11.42, 2.15, -4.6]} />
        <IndoorPlanterTrough position={[13.4, 0, -2.55]} length={2.2} />

        {/* Media Review Lounge (South-East corner with plush rug + beanbags) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18.2, 0.045, -5.6]} receiveShadow>
          <planeGeometry args={[4.8, 4.4]} />
          <meshStandardMaterial color="#CEB9BE" roughness={0.95} />
        </mesh>
        <Sofa
          position={[19.4, 0, -5.6]}
          rotationY={-Math.PI / 2}
          width={2.6}
          color="#9A5B6E"
          pillowColor="#E5DED0"
        />
        <CoffeeTable position={[17.7, 0, -5.6]} width={1.25} depth={0.78} woodColor="#464C56" />
        <BeanbagChair position={[16.8, 0, -7.8]} rotationY={0.4} color="#D4A64A" />
        <StandingFloorLamp position={[20.2, 0, -7.2]} poleColor="#2D3440" />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.05} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 4 — MARKETING & REAL ESTATE (X: -22..-11, Z: +2..+15)          */}
      {/* Starter desks at [-19.2, 11.8], [-15.2, 11.8] — ZERO OVERLAPS!      */}
      {/* =================================================================== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-13.6, 0.045, 6.4]} receiveShadow>
          <circleGeometry args={[2.3, 14]} />
          <meshStandardMaterial color="#DFCEBC" roughness={0.95} />
        </mesh>
        <DisplayBoard
          position={[-21.78, 1.85, 8.2]}
          rotationY={Math.PI / 2}
          width={3.6}
          height={1.85}
          theme="real-estate"
          frameColor="#8C4E32"
        />
        <WallClock position={[-21.78, 2.55, 5.2]} rotationY={Math.PI / 2} />
        {/* Rolling Chart Stand moved completely clear to NW corner (6m clear of desk!) */}
        <RollingChartStand position={[-20.2, 0, 4.8]} rotationY={0.85} />
        {/* Real-Estate Architectural Scale-Model Display Table! */}
        <ArchitecturalModelTable position={[-18.2, 0, 6.8]} rotationY={0.12} />
        <RoundMeetingTable position={[-13.6, 0, 6.4]} radius={1.05} chairColor="#B86B43" />
        <RefreshmentCredenza position={[-13.0, 0, 3.0]} rotationY={0} />
        <Bookshelf position={[-11.42, 0, 10.6]} rotationY={-Math.PI / 2} width={2.4} />
        <MagazineRack position={[-12.2, 0, 14.3]} rotationY={Math.PI} />
        <StorageCabinet position={[-17.2, 0, 14.2]} rotationY={Math.PI} width={1.8} topDecor="globe" />
        <CardboardArchiveBox position={[-21.1, 0, 14.0]} rotationY={0.35} />
        <IndoorPlanterTrough position={[-19.6, 0, 2.55]} length={2.2} />
        <PottedPlant position={[-21.0, 0, 3.3]} scale={1.05} variant="palm" />
        <PottedPlant position={[-11.9, 0, 13.6]} scale={0.95} variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 5 — PERSONAL ASSISTANT & ADMIN (X: -11..0, Z: +2..+15)         */}
      {/* Starter desks at [-8.2, 11.8], [-4.2, 11.8]                         */}
      {/* =================================================================== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.2, 0.045, 6.2]} receiveShadow>
          <circleGeometry args={[2.15, 14]} />
          <meshStandardMaterial color="#D1DDD7" roughness={0.95} />
        </mesh>
        <DisplayBoard
          position={[-10.78, 1.85, 8.5]}
          rotationY={Math.PI / 2}
          width={3.2}
          height={1.75}
          theme="calendar"
          frameColor="#2F5D62"
        />
        <WallClock position={[-10.78, 2.55, 5.2]} rotationY={Math.PI / 2} />
        {/* Admin Print & Mail Credenza + Triple Filing Bank */}
        <OfficePrinterStation position={[-9.8, 0, 6.2]} rotationY={Math.PI / 2} />
        <StorageCabinet
          position={[-0.85, 0, 11.4]}
          rotationY={-Math.PI / 2}
          width={2.2}
          topDecor="files"
        />
        <StorageCabinet
          position={[-0.85, 0, 8.6]}
          rotationY={-Math.PI / 2}
          width={2.2}
          topDecor="globe"
        />
        <StorageCabinet
          position={[-0.85, 0, 5.8]}
          rotationY={-Math.PI / 2}
          width={2.0}
          topDecor="files"
        />
        <Bookshelf position={[-6.2, 0, 14.4]} rotationY={Math.PI} width={2.4} />
        <WaterCooler position={[-1.0, 0, 3.2]} />
        <CardboardArchiveBox position={[-1.2, 0, 13.8]} rotationY={0.18} />
        <FloorBookPile position={[-9.6, 0, 14.0]} rotationY={0.35} />
        <CoatRack position={[-10.1, 0, 13.6]} />
        <RoundMeetingTable position={[-4.2, 0, 6.2]} radius={0.95} chairColor="#3B6E68" />
        <IndoorPlanterTrough position={[-8.6, 0, 2.55]} length={2.2} />
        <PottedPlant position={[-10.0, 0, 3.4]} scale={1.0} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 6 — AGENT OPERATIONS & MONITORING (X: 0..+11, Z: +2..+15)      */}
      {/* Starter consoles at [5.4, 8.6], [8.4, 6.4], [8.4, 11.4]             */}
      {/* =================================================================== */}
      <group>
        {/* Dark mission-control acoustic rug under Central Ops Console */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.6, 0.045, 8.6]} receiveShadow>
          <planeGeometry args={[4.4, 7.6]} />
          <meshStandardMaterial color="#343D4B" roughness={0.95} />
        </mesh>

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

        {/* 4 Glowing Mission-Control Server Racks — front LEDs facing the consoles & camera! */}
        <ServerRackTower position={[0.65, 0, 2.95]} rotationY={Math.PI / 2} ledColor="#22C55E" />
        <ServerRackTower position={[0.65, 0, 14.05]} rotationY={Math.PI / 2} ledColor="#38BDF8" />
        <ServerRackTower position={[8.35, 0, 2.95]} rotationY={0} ledColor="#38BDF8" />
        <ServerRackTower position={[9.55, 0, 2.95]} rotationY={0} ledColor="#F59E0B" />

        {/* Ops Print Station, Center-East Neon Cactus Cabinet, Briefing Credenza & Easel */}
        <OfficePrinterStation position={[2.7, 0, 2.85]} rotationY={0} />
        <StorageCabinet
          position={[10.35, 0, 8.6]}
          rotationY={-Math.PI / 2}
          width={2.2}
          color="#374151"
          topDecor="cactus"
        />
        <RefreshmentCredenza position={[4.1, 0, 14.3]} rotationY={Math.PI} woodColor="#374151" />
        <WhiteboardEasel position={[2.0, 0, 13.6]} rotationY={2.45} />
        <BriefcaseProp position={[5.6, 0, 13.8]} rotationY={0.4} />
        <FloorBookPile position={[2.8, 0, 14.1]} rotationY={-0.35} />
        <CardboardArchiveBox position={[6.5, 0, 14.2]} rotationY={-0.25} />
        <IndoorPlanterTrough position={[10.35, 0, 5.4]} rotationY={Math.PI / 2} length={2.2} />
        <IndoorPlanterTrough position={[10.35, 0, 12.1]} rotationY={Math.PI / 2} length={2.2} />
        <FireExtinguisher position={[10.4, 0.85, 3.2]} />
        <PottedPlant position={[1.45, 0, 3.1]} scale={0.92} variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* ROOM 7 — FUTURE EXPANSION DEPARTMENT (X: +11..+22, Z: +2..+15)      */}
      {/* Starter desk at [14.2, 12.0] — OVERLAP 100% FIXED & DENSELY STAGED! */}
      {/* =================================================================== */}
      <group>
        {/* Warm woven rugs anchoring both the staging bay and planning table */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14.8, 0.045, 6.4]} receiveShadow>
          <planeGeometry args={[3.6, 2.8]} />
          <meshStandardMaterial color="#DCD3C2" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18.4, 0.045, 8.6]} receiveShadow>
          <circleGeometry args={[2.25, 16]} />
          <meshStandardMaterial color="#D4DFCA" roughness={0.95} />
        </mesh>

        {/* Future Team Blueprint & Staging Table (clear of door at X=16.5, desk at Z=12.0 & chart stand!) */}
        <group position={[14.8, 0, 6.4]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.08, 1.05]} />
            <meshStandardMaterial color="#B58352" roughness={0.68} flatShading />
          </mesh>
          {[
            [-0.9, -0.44],
            [0.9, -0.44],
            [-0.9, 0.44],
            [0.9, 0.44],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} castShadow>
              <boxGeometry args={[0.07, 0.72, 0.07]} />
              <meshStandardMaterial color="#3A424E" flatShading />
            </mesh>
          ))}
          {/* Unrolled architectural floorplan sheet & blueprint tubes */}
          <mesh position={[-0.22, 0.79, 0.02]} rotation={[0, 0.06, 0]}>
            <boxGeometry args={[1.05, 0.015, 0.68]} />
            <meshStandardMaterial color="#E6F0FA" roughness={0.85} />
          </mesh>
          <mesh position={[0.58, 0.83, -0.18]} rotation={[0, 0.25, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.56, 7]} />
            <meshStandardMaterial color="#3B6E8C" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.62, 0.83, 0.02]} rotation={[0, -0.12, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 0.52, 7]} />
            <meshStandardMaterial color="#D4A359" roughness={0.6} flatShading />
          </mesh>
          <TakeawayCoffeeCup position={[-0.78, 0.78, 0.3]} cupColor="#4E7858" />
          <CardboardArchiveBox position={[-0.65, 0, 0.92]} rotationY={0.22} />
        </group>

        {/* FIXED! RollingChartStand cleanly placed in NW corner (6.4m clear of ws-expansion-01!) */}
        <RollingChartStand position={[12.3, 0, 5.4]} rotationY={0.92} />
        <WhiteboardEasel position={[12.1, 0, 8.4]} rotationY={1.4} />
        <WallClock position={[11.22, 2.52, 7.2]} rotationY={Math.PI / 2} />

        {/* Project Planning Table in East-Center Bay */}
        <RoundMeetingTable position={[18.4, 0, 8.6]} radius={1.05} chairColor="#588C43" />

        {/* Sunlit Innovation Lounge Bay (South-East corner, 5m East of ws-expansion-01!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18.8, 0.045, 12.4]} receiveShadow>
          <planeGeometry args={[4.8, 3.8]} />
          <meshStandardMaterial color="#D8E2CE" roughness={0.95} />
        </mesh>
        <Sofa
          position={[19.0, 0, 13.7]}
          rotationY={Math.PI}
          width={2.6}
          color="#4E7858"
          pillowColor="#D4A359"
        />
        <CoffeeTable position={[19.0, 0, 11.9]} width={1.3} depth={0.78} woodColor="#6D4830" />
        <BeanbagChair position={[16.8, 0, 13.0]} rotationY={0.7} color="#C88A4B" />
        <StandingFloorLamp position={[20.8, 0, 13.8]} />
        <MagazineRack position={[16.6, 0, 14.3]} rotationY={Math.PI} />
        <BriefcaseProp position={[17.5, 0, 11.8]} rotationY={0.5} />

        {/* Staging Supply Shelves, Printer & Neatly Stacked Archive Boxes along East Wall */}
        <Bookshelf position={[21.4, 0, 5.4]} rotationY={-Math.PI / 2} width={2.4} />
        <OfficePrinterStation position={[21.1, 0, 8.8]} rotationY={-Math.PI / 2} />
        <StorageCabinet position={[20.4, 0, 3.2]} rotationY={0} width={1.8} topDecor="globe" />
        <CardboardArchiveBox position={[18.8, 0, 3.4]} rotationY={-0.25} />
        <CardboardArchiveBox position={[19.5, 0, 4.1]} rotationY={0.45} />
        <CoatRack position={[11.9, 0, 14.0]} />
        <FloorBookPile position={[12.6, 0, 13.8]} rotationY={0.3} />
        <IndoorPlanterTrough position={[13.4, 0, 2.55]} length={2.2} />
        <PottedPlant position={[11.9, 0, 3.3]} scale={1.05} variant="palm" />
        <PottedPlant position={[20.9, 0, 11.4]} scale={1.0} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* SECOND-FLOOR SHARED FACILITIES & WIDE CORRIDOR DECOR                */}
      {/* =================================================================== */}
      <group>
        {/* Warm Floor-2 Break Hub Rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.6, 0.045, -5.0]} receiveShadow>
          <planeGeometry args={[6.2, 4.2]} />
          <meshStandardMaterial color="#D9D2C4" roughness={0.95} />
        </mesh>

        {/* Floor-2 Mini-Kitchenette + Snack Vending Machine (facing East toward Hub/Camera!) */}
        <group position={[10.35, 0, -5.6]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[2.8, 0.92, 0.72]} />
            <meshStandardMaterial color="#ECEEF2" roughness={0.55} flatShading />
          </mesh>
          <mesh position={[0, 0.94, 0]}>
            <boxGeometry args={[2.9, 0.07, 0.78]} />
            <meshStandardMaterial color="#5A616C" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[-0.75, 1.18, -0.05]} castShadow>
            <boxGeometry args={[0.52, 0.42, 0.38]} />
            <meshStandardMaterial color="#B8423B" roughness={0.4} flatShading />
          </mesh>
          <TakeawayCoffeeCup position={[0.2, 0.975, 0.05]} cupColor="#2F6B6F" />
          <TakeawayCoffeeCup position={[0.42, 0.975, -0.06]} cupColor="#C78538" />
        </group>
        <SnackVendingMachine position={[-5.25, 0, -7.8]} rotationY={Math.PI / 2} />
        <PottedPlant position={[10.2, 0, -3.2]} scale={1.0} variant="palm" />
        <WaterCooler position={[10.3, 0, -7.8]} />
        <WetFloorSign position={[8.6, 0, -7.6]} rotationY={-0.5} />
        <JanitorUtilityCart position={[4.95, 0, -8.2]} rotationY={0.18} />
        <FireExtinguisher position={[5.2, 0.85, -8.8]} />

        {/* Cozy Break Hub Seating + Beanbags + Foosball Table + Floor Lamp */}
        <Sofa
          position={[3.0, 0, -6.2]}
          rotationY={0}
          width={2.6}
          color="#4A6B7C"
          pillowColor="#D4A359"
        />
        <Armchair position={[5.8, 0, -5.4]} rotationY={-Math.PI / 2} color="#C78548" />
        <BeanbagChair position={[0.8, 0, -5.2]} rotationY={0.7} color="#8BA45B" />
        <BeanbagChair position={[1.4, 0, -3.6]} rotationY={1.1} color="#C85A4A" />
        <CoffeeTable position={[3.6, 0, -4.3]} width={1.4} depth={0.75} woodColor="#6D4830" />
        <FoosballTable position={[-2.6, 0, -5.4]} rotationY={Math.PI / 2} />
        <StandingFloorLamp position={[6.0, 0, -3.6]} />
        <MagazineRack position={[-5.4, 0, -5.4]} rotationY={Math.PI / 2} />
        <FloorBookPile position={[-5.1, 0, -4.2]} rotationY={0.35} />
        <DisplayBoard
          position={[-5.78, 1.85, -3.8]}
          rotationY={Math.PI / 2}
          width={2.2}
          height={1.35}
          theme="wall-art-3"
          frameColor="#374151"
        />
        <WallClock position={[-5.78, 2.52, -7.2]} rotationY={Math.PI / 2} />
        <PottedPlant position={[-5.2, 0, -2.8]} scale={1.0} variant="palm" />

        {/* Wide Corridor Planter Troughs & End-Window Palms (keeps center 2.6m spine clear!) */}
        <PottedPlant position={[-21.2, 0, -1.2]} scale={0.95} variant="palm" />
        <PottedPlant position={[-21.2, 0, 1.2]} scale={0.95} variant="snake" />
        <PottedPlant position={[21.2, 0, -1.2]} scale={0.95} variant="palm" />
        <PottedPlant position={[21.2, 0, 1.2]} scale={0.95} variant="snake" />
      </group>

      {/* Shared Storage & Print Room (X: 2..5, Z: -15..-9) */}
      <group position={[3.5, 0, -12.6]}>
        <Bookshelf position={[-1.05, 0, -0.6]} rotationY={Math.PI / 2} width={2.8} woodColor="#5B6470" showTrophies={false} />
        <Bookshelf position={[1.05, 0, -0.6]} rotationY={-Math.PI / 2} width={2.8} woodColor="#5B6470" showTrophies={false} />
        <CardboardArchiveBox position={[0, 0, 0.4]} rotationY={0.2} />
        <CardboardArchiveBox position={[-0.35, 0, 1.0]} rotationY={-0.35} />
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
});
