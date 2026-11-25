import { memo, useMemo } from 'react';
import {
  Armchair,
  Bookshelf,
  CoffeeTable,
  ConferenceTable,
  DiningBooth,
  DiningTableSet,
  DisplayBoard,
  PottedPlant,
  RestroomInterior,
  RoundMeetingTable,
  Sofa,
  StorageCabinet,
  WaterCooler,
} from '../furniture/FurnitureKit';
import { getPolygonPropGeometries } from '../furniture/polygonPropBuilder';
import {
  ArcadeCabinet,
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
  KitchenSuite,
  MagazineRack,
  OfficePrinterStation,
  PoolTable,
  RefreshmentCredenza,
  RollingChartStand,
  StandingFloorLamp,
  WallClock,
  WetFloorSign,
  WhiteboardEasel,
} from '../furniture/PolygonProps';

/**
 * Ground Floor (Floor 1, Y = 0) — Densely furnished, lived-in Synty POLYGON Office Pack interior:
 * - Main Entrance & Reception: twin waiting lounges, slatted oak desk, magazine rack, planter troughs, coat rack
 * - Central Lobby: octagonal atrium tree planter, waiting bench cluster, refreshment credenza, janitor utility cart
 * - Cafeteria & Kitchen: full KitchenSuite, island w/ barstools & donuts, dining tables, booths, recycling, chalkboard
 * - Main Conference & Meetings A/B: lived-in tables, refreshment credenzas, easels, bookshelves, printers, rugs
 * - Social & Game Lounge: Pool Table, Foosball Table, Retro Arcade, Beanbags, Mid-Century Sofa, Dartboard & Lamps
 */
export const GroundFloorInterior = memo(function GroundFloorInterior() {
  const propGeos = useMemo(() => getPolygonPropGeometries(), []);

  return (
    <group>
      {/* =================================================================== */}
      {/* A. MAIN ENTRANCE & RECEPTION (X: -7..+7, Z: +2..+15)                */}
      {/* =================================================================== */}
      <group>
        {/* Warm layered woven reception rugs */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 9.4]} receiveShadow>
          <planeGeometry args={[10.4, 6.2]} />
          <meshStandardMaterial color="#DCD1BE" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.048, 9.4]} receiveShadow>
          <planeGeometry args={[9.6, 5.4]} />
          <meshStandardMaterial color="#E6DDD0" roughness={0.95} />
        </mesh>

        {/* Illuminated Willow Headquarters Directory Board (East side of reception) */}
        <group position={[5.6, 0, 11.4]} rotation={[0, -Math.PI / 4, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.24, 0.9, 0.24]} />
            <meshStandardMaterial color="#2D3440" flatShading />
          </mesh>
          <DisplayBoard
            position={[0, 1.55, 0]}
            width={2.3}
            height={1.45}
            theme="directory"
            frameColor="#1E242D"
          />
        </group>

        {/* West Visitor Waiting Lounge (clear of central entrance & doors) */}
        <Sofa
          position={[-5.1, 0, 11.0]}
          rotationY={Math.PI / 2}
          width={2.8}
          color="#3A6B6E"
          pillowColor="#D4A359"
        />
        <Armchair position={[-3.3, 0, 13.6]} rotationY={Math.PI} color="#C78548" />
        <CoffeeTable position={[-3.3, 0, 11.0]} width={1.4} depth={0.85} woodColor="#6D4830" />
        <BriefcaseProp position={[-2.3, 0, 11.4]} rotationY={0.35} />
        <FloorBookPile position={[-4.5, 0, 12.6]} rotationY={-0.3} />
        <StandingFloorLamp position={[-6.0, 0, 9.2]} />
        <MagazineRack position={[-6.2, 0, 6.6]} rotationY={Math.PI / 2} />

        {/* East Visitor Welcome Nook (frames reception cleanly without blocking cafe door at Z=6.5) */}
        <Armchair position={[3.6, 0, 13.5]} rotationY={Math.PI - 0.35} color="#4A6B7C" />
        <BeanbagChair position={[5.2, 0, 9.4]} rotationY={-1.1} color="#C88A4B" />
        <RefreshmentCredenza position={[3.8, 0, 3.2]} rotationY={0} woodColor="#8E6A49" />
        <IndoorPlanterTrough position={[-4.4, 0, 3.0]} length={2.6} />

        {/* Entrance Faceted Indoor Palms, Snake Plants & Coat Rack */}
        <PottedPlant position={[-6.0, 0, 13.8]} scale={1.15} variant="palm" potColor="#D6D1C7" />
        <PottedPlant position={[6.0, 0, 13.8]} scale={1.15} variant="palm" potColor="#D6D1C7" />
        <PottedPlant position={[-6.0, 0, 4.4]} scale={1.0} variant="snake" potColor="#B8764B" />
        <PottedPlant position={[5.8, 0, 4.1]} scale={1.0} variant="snake" potColor="#B8764B" />
        <CoatRack position={[-6.2, 0, 8.0]} />
      </group>

      {/* =================================================================== */}
      {/* B. CENTRAL LOBBY & ATRIUM (X: -6..+11, Z: -9..+2)                   */}
      {/* =================================================================== */}
      <group>
        {/* Warm woven atrium accent carpet under central tree island */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.2, 0.044, -2.8]} receiveShadow>
          <circleGeometry args={[3.1, 16]} />
          <meshStandardMaterial color="#D8CEBC" roughness={0.95} />
        </mesh>

        {/* Sculptural octagonal wood planter island with faceted Synty atrium tree */}
        <group position={[2.2, 0, -2.8]}>
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.45, 1.56, 0.52, 8]} />
            <meshStandardMaterial color="#A87A51" roughness={0.72} flatShading />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.94, 0.98, 0.14, 8]} />
            <meshStandardMaterial color="#4E3829" roughness={0.95} flatShading />
          </mesh>
          <mesh geometry={propGeos.treeTrunk} position={[0, 0.52, 0]} scale={[0.56, 0.8, 0.56]} castShadow>
            <meshStandardMaterial color="#6D4830" roughness={0.86} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[0, 2.38, 0]} scale={[0.92, 0.78, 0.92]} castShadow>
            <meshStandardMaterial color="#588C43" roughness={0.82} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[0.5, 2.75, 0.28]} scale={[0.56, 0.5, 0.56]} castShadow>
            <meshStandardMaterial color="#73A85A" roughness={0.82} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[-0.48, 2.62, -0.24]} scale={[0.52, 0.46, 0.52]} castShadow>
            <meshStandardMaterial color="#4D803B" roughness={0.82} flatShading />
          </mesh>
        </group>

        {/* Cozy Lobby Waiting Sofa Cluster on West Atrium side (clear of stair landing) */}
        <Sofa
          position={[-4.5, 0, -4.4]}
          rotationY={Math.PI / 2}
          width={2.5}
          color="#DDD6C7"
          pillowColor="#B85D4E"
        />
        <CoffeeTable position={[-2.9, 0, -4.4]} width={1.2} depth={0.72} woodColor="#6D4830" />
        <StandingFloorLamp position={[-5.2, 0, -2.8]} />
        <MagazineRack position={[-5.3, 0, -6.8]} rotationY={Math.PI / 2} />

        {/* East Lobby Seating & Janitor Utility Cart tucked near Restroom/Utility wall (Screenshot_05!) */}
        <Sofa
          position={[8.4, 0, -4.4]}
          rotationY={-Math.PI / 2}
          width={2.4}
          color="#4A6B7C"
          pillowColor="#D4A359"
        />
        <CoffeeTable position={[6.9, 0, -4.4]} width={1.15} depth={0.7} woodColor="#464C56" />
        <JanitorUtilityCart position={[4.8, 0, -7.8]} rotationY={0.22} />
        <WetFloorSign position={[3.4, 0, -7.2]} rotationY={-0.35} />
        <IndoorPlanterTrough position={[10.35, 0, -2.5]} rotationY={Math.PI / 2} length={2.2} />
        <IndoorPlanterTrough position={[-15.2, 0, 1.55]} length={2.4} />
        <IndoorPlanterTrough position={[17.8, 0, 1.55]} length={2.4} />

        {/* Lobby framed Willow art, gallery poster, wall clock & fire extinguisher */}
        <DisplayBoard
          position={[-5.8, 1.85, -5.4]}
          rotationY={Math.PI / 2}
          width={2.4}
          height={1.45}
          theme="wall-art-2"
          frameColor="#6D4830"
        />
        <DisplayBoard
          position={[10.78, 1.85, -5.0]}
          rotationY={-Math.PI / 2}
          width={2.2}
          height={1.35}
          theme="wall-art-1"
          frameColor="#6D4830"
        />
        <WallClock position={[-5.82, 2.48, -2.4]} rotationY={Math.PI / 2} />
        <FireExtinguisher position={[5.2, 0.85, -8.8]} />
        <PottedPlant position={[10.1, 0, -7.8]} scale={1.1} variant="palm" />
        <PottedPlant position={[-5.2, 0, -8.2]} scale={0.95} variant="snake" potColor="#C87D55" />
      </group>

      {/* =================================================================== */}
      {/* C. CAFETERIA & OFFICE KITCHEN (X: +7..+22, Z: +2..+15)              */}
      {/* Directly inspired by Screenshot_05!                                 */}
      {/* =================================================================== */}
      <group>
        {/* Full Synty Office Kitchen Suite + Central Island + Barstools + Vending Machine */}
        <KitchenSuite position={[14.8, 0, 3.1]} />

        {/* Water Cooler, Wet Floor Sign, Recycling Bins & Cafe Menu Easel */}
        <WaterCooler position={[8.1, 0, 3.1]} />
        <WetFloorSign position={[16.8, 0, 6.9]} rotationY={0.45} />
        <FireExtinguisher position={[10.5, 0.85, 2.3]} />
        <WhiteboardEasel position={[8.6, 0, 5.2]} rotationY={1.15} />
        <IndoorPlanterTrough position={[8.0, 0, 10.6]} rotationY={Math.PI / 2} length={2.4} />

        {/* 3-Bin Recycling & Compost Station along West cafe glass */}
        <group position={[8.0, 0, 8.2]} rotation={[0, Math.PI / 2, 0]}>
          {[
            { x: -0.58, color: '#4E8A54' },
            { x: 0, color: '#3B6E9C' },
            { x: 0.58, color: '#475569' },
          ].map((bin, i) => (
            <mesh key={i} position={[bin.x, 0.42, 0]} castShadow>
              <boxGeometry args={[0.48, 0.84, 0.44]} />
              <meshStandardMaterial color={bin.color} roughness={0.62} flatShading />
            </mesh>
          ))}
        </group>

        {/* Lively Dining Tables (keeps Alex at [15.2, 0, 9.6] and all 4 cafe doors cleanly open!) */}
        <DiningTableSet position={[11.2, 0, 8.6]} />
        <DiningTableSet position={[18.8, 0, 8.8]} />
        <DiningTableSet position={[11.4, 0, 12.2]} />
        <DiningTableSet position={[15.6, 0, 12.4]} />

        {/* Cozy Cushioned Dining Booths along sunlit South-East windows */}
        <DiningBooth position={[19.4, 0, 12.8]} rotationY={Math.PI / 2} seatColor="#B35D3E" />
        <DiningBooth position={[8.8, 0, 13.4]} rotationY={0} seatColor="#3B6E75" />

        {/* Cafeteria Faceted Palms */}
        <PottedPlant position={[21.1, 0, 5.4]} scale={1.1} variant="palm" />
        <PottedPlant position={[21.1, 0, 14.0]} scale={1.1} variant="palm" />
        <PottedPlant position={[21.1, 0, 10.6]} scale={0.95} variant="snake" potColor="#B8764B" />
      </group>

      {/* =================================================================== */}
      {/* D. MAIN CONFERENCE & MEETING WING (West Wing — Screenshot_01!)      */}
      {/* =================================================================== */}
      <group>
        {/* Warm executive conference rug anchoring the room */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-14.6, 0.045, 8.6]} receiveShadow>
          <planeGeometry args={[9.4, 5.4]} />
          <meshStandardMaterial color="#838C9B" roughness={0.95} />
        </mesh>

        <ConferenceTable
          position={[-14.6, 0, 8.6]}
          length={6.6}
          width={2.0}
          seatsPerSide={4}
          woodColor="#9A714C"
          chairColor="#3A545E"
        />
        <DisplayBoard
          position={[-21.78, 1.88, 8.6]}
          rotationY={Math.PI / 2}
          width={4.4}
          height={2.15}
          theme="profits-chart"
          frameColor="#2B313B"
        />
        <DisplayBoard
          position={[-16.4, 1.82, 14.78]}
          rotationY={Math.PI}
          width={2.8}
          height={1.55}
          theme="kanban"
          frameColor="#475569"
        />
        <WallClock position={[-21.78, 2.58, 4.6]} rotationY={Math.PI / 2} />
        <RollingChartStand position={[-19.8, 0, 12.6]} rotationY={2.4} />
        <WhiteboardEasel position={[-19.8, 0, 4.6]} rotationY={0.75} />
        <RefreshmentCredenza position={[-7.8, 0, 8.6]} rotationY={-Math.PI / 2} />
        <Bookshelf position={[-7.6, 0, 4.8]} rotationY={-Math.PI / 2} width={2.2} />
        <StorageCabinet
          position={[-9.2, 0, 13.8]}
          rotationY={Math.PI}
          width={2.4}
          color="#CBD2DA"
          topDecor="files"
        />
        <CardboardArchiveBox position={[-11.2, 0, 13.8]} rotationY={0.28} />
        <BriefcaseProp position={[-12.4, 0, 10.6]} rotationY={0.3} />
        <FloorBookPile position={[-17.8, 0, 13.5]} rotationY={-0.3} />
        <IndoorPlanterTrough position={[-15.4, 0, 2.55]} length={2.6} />
        <PottedPlant position={[-20.8, 0, 13.8]} scale={1.15} variant="palm" />
        <PottedPlant position={[-20.8, 0, 3.4]} scale={1.05} variant="palm" />
      </group>

      {/* Private Meeting Room A (X: -22..-14, Z: -15..-2) */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-18.0, 0.045, -8.5]} receiveShadow>
          <circleGeometry args={[2.55, 16]} />
          <meshStandardMaterial color="#838C9B" roughness={0.95} />
        </mesh>
        <RoundMeetingTable position={[-18.0, 0, -8.5]} radius={1.25} chairColor="#3B6E8C" />
        <DisplayBoard
          position={[-14.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.8}
          height={1.55}
          theme="profits-chart"
        />
        <WallClock position={[-14.22, 2.55, -5.2]} rotationY={-Math.PI / 2} />
        <RefreshmentCredenza position={[-21.2, 0, -8.5]} rotationY={Math.PI / 2} />
        <WhiteboardEasel position={[-15.4, 0, -13.6]} rotationY={-0.65} />
        <StorageCabinet position={[-18.0, 0, -14.2]} width={2.0} topDecor="globe" />
        <BriefcaseProp position={[-16.4, 0, -10.8]} rotationY={0.5} />
        <FloorBookPile position={[-20.8, 0, -5.2]} />
        <PottedPlant position={[-20.9, 0, -13.8]} scale={1.05} variant="palm" />
        <PottedPlant position={[-15.1, 0, -3.2]} scale={0.95} variant="snake" />
      </group>

      {/* Private Meeting Room B (X: -14..-6, Z: -15..-2) */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.0, 0.045, -8.5]} receiveShadow>
          <circleGeometry args={[2.55, 16]} />
          <meshStandardMaterial color="#838C9B" roughness={0.95} />
        </mesh>
        <RoundMeetingTable position={[-10.0, 0, -8.5]} radius={1.25} chairColor="#B87A3D" />
        <DisplayBoard
          position={[-6.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.8}
          height={1.55}
          theme="calendar"
        />
        <Bookshelf position={[-13.5, 0, -8.5]} rotationY={Math.PI / 2} width={2.4} />
        <OfficePrinterStation position={[-10.0, 0, -14.1]} rotationY={0} />
        <WhiteboardEasel position={[-7.3, 0, -5.2]} rotationY={-2.3} />
        <CardboardArchiveBox position={[-13.1, 0, -11.6]} rotationY={-0.25} />
        <FloorBookPile position={[-13.0, 0, -5.2]} rotationY={0.4} />
        <PottedPlant position={[-7.1, 0, -13.8]} scale={1.0} variant="palm" />
        <PottedPlant position={[-13.0, 0, -3.2]} scale={0.95} variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* E. SOCIAL & GAME LOUNGE (North-East — Screenshot_05 & Screenshot_04!) */}
      {/* Keeps Maya's [15.4, 0, -8.8] standing spot cleanly open!            */}
      {/* =================================================================== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15.4, 0.045, -11.6]} receiveShadow>
          <planeGeometry args={[6.4, 4.6]} />
          <meshStandardMaterial color="#B96556" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18.6, 0.045, -6.2]} receiveShadow>
          <planeGeometry args={[4.4, 3.6]} />
          <meshStandardMaterial color="#496A81" roughness={0.95} />
        </mesh>

        {/* Mid-Century Wood-Frame Oatmeal Sofa + Coffee Table + Floor Lamp */}
        <Sofa
          position={[15.4, 0, -13.2]}
          rotationY={0}
          width={2.8}
          color="#E5DED0"
          pillowColor="#C85A4A"
        />
        <CoffeeTable position={[15.4, 0, -11.1]} width={1.55} depth={0.85} woodColor="#3B4252" />
        <StandingFloorLamp position={[17.2, 0, -13.5]} />

        {/* Cozy Faceted Synty Beanbag Chairs (Screenshot_05!) */}
        <BeanbagChair position={[12.8, 0, -11.4]} rotationY={0.8} color="#C85A4A" />
        <BeanbagChair position={[13.2, 0, -9.8]} rotationY={0.4} color="#8BA45B" />
        <BeanbagChair position={[18.4, 0, -12.4]} rotationY={-0.6} color="#4A7EA8" />
        <BeanbagChair position={[20.2, 0, -11.2]} rotationY={-1.2} color="#D4A64A" />

        {/* Retro Glowing Arcade Cabinet + Pool Table + Foosball Table */}
        <ArcadeCabinet position={[11.8, 0, -13.6]} rotationY={0.45} />
        <PoolTable position={[18.6, 0, -6.2]} rotationY={0} />
        <FoosballTable position={[13.6, 0, -5.2]} rotationY={0.18} />

        {/* Wall Dartboard, Clock, Framed Art, Bookshelf, Cactus Cabinet, Magazine Rack & Water Cooler */}
        <Dartboard position={[11.22, 1.85, -8.5]} rotationY={Math.PI / 2} />
        <WallClock position={[15.4, 2.48, -14.78]} rotationY={0} />
        <Bookshelf position={[11.44, 0, -6.2]} rotationY={Math.PI / 2} width={2.2} />
        <StorageCabinet
          position={[20.8, 0, -13.2]}
          rotationY={-Math.PI / 2}
          width={1.6}
          topDecor="cactus"
        />
        <MagazineRack position={[19.2, 0, -14.3]} rotationY={0} />
        <FloorBookPile position={[12.4, 0, -8.2]} rotationY={0.3} />
        <WaterCooler position={[11.6, 0, -3.2]} />
        <CoatRack position={[20.8, 0, -10.2]} />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.1} variant="palm" />
        <PottedPlant position={[12.8, 0, -14.1]} scale={0.95} variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* F. GROUND RESTROOMS & UTILITY CORE                                  */}
      {/* =================================================================== */}
      <RestroomInterior centerX={6.5} />
      <RestroomInterior centerX={9.5} />

      {/* Ground Utility / Network Closet (X: 2..5, Z: -15..-9) */}
      <group position={[3.5, 0, -12.8]}>
        {[-0.75, 0.75].map((rx, i) => (
          <group key={i} position={[rx, 0, -1.2]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <boxGeometry args={[0.95, 2.1, 0.8]} />
              <meshStandardMaterial color="#1E242D" roughness={0.48} flatShading />
            </mesh>
            {[1.75, 1.5, 1.25].map((ly, li) => (
              <mesh key={li} position={[0, ly, 0.41]}>
                <planeGeometry args={[0.72, 0.08]} />
                <meshStandardMaterial
                  color={li === 0 ? '#22C55E' : '#38BDF8'}
                  emissive={li === 0 ? '#22C55E' : '#38BDF8'}
                  emissiveIntensity={0.85}
                />
              </mesh>
            ))}
          </group>
        ))}
        <CardboardArchiveBox position={[0, 0, 0.6]} rotationY={0.25} />
      </group>
    </group>
  );
});
