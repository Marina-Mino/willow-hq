import { useMemo } from 'react';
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
  CardboardArchiveBox,
  CoatRack,
  Dartboard,
  FireExtinguisher,
  FoosballTable,
  KitchenSuite,
  PoolTable,
  RollingChartStand,
  WallClock,
  WetFloorSign,
} from '../furniture/PolygonProps';

/**
 * Ground Floor (Floor 1, Y = 0) — Upgraded Synty POLYGON Office Pack interior:
 * - Main Entrance & Reception: slatted oak reception counter, warm woven rug, mid-century sofas, coat rack, palms
 * - Central Lobby: sculptural wood planter island with faceted multi-tier atrium tree, framed art, wall clock
 * - Cafeteria & Office Kitchen (Screenshot_05!): full white cabinet kitchen, red fridge, drink cooler + neon cactus,
 *   snack vending machine, Employee of the Month wall, island with barstools/donuts/fruit/cake, cafe booths & wet floor sign
 * - Main Conference & Private Meetings (Screenshot_01!): lived-in laptops, spider phone, folders, profit charts, clocks
 * - Social & Recreation Lounge (Screenshot_05 & Screenshot_04!): Pool Table, Foosball Table, Retro Arcade Cabinet,
 *   faceted beanbags, mid-century sofa, dartboard, water cooler & coat rack!
 */
export function GroundFloorInterior() {
  const propGeos = useMemo(() => getPolygonPropGeometries(), []);

  return (
    <group>
      {/* =================================================================== */}
      {/* A. MAIN ENTRANCE & RECEPTION (X: -7..+7, Z: +2..+15)                */}
      {/* =================================================================== */}
      <group>
        {/* Warm woven reception rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 9.4]} receiveShadow>
          <planeGeometry args={[8.8, 5.2]} />
          <meshStandardMaterial color="#DCD1BE" roughness={0.95} />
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

        {/* Visitor Waiting Lounge (West side of reception, warm Synty muted teal + camel) */}
        <Sofa
          position={[-4.6, 0, 11.4]}
          rotationY={Math.PI / 2}
          width={2.8}
          color="#3A6B6E"
          pillowColor="#D4A359"
        />
        <Armchair position={[-3.1, 0, 13.6]} rotationY={Math.PI} color="#C78548" />
        <CoffeeTable position={[-2.9, 0, 11.4]} width={1.35} depth={0.85} woodColor="#6D4830" />

        {/* Entrance Faceted Indoor Palms, Snake Plants & Coat Rack */}
        <PottedPlant position={[-5.9, 0, 13.8]} scale={1.1} variant="palm" potColor="#D6D1C7" />
        <PottedPlant position={[5.9, 0, 13.8]} scale={1.1} variant="palm" potColor="#D6D1C7" />
        <PottedPlant position={[-5.7, 0, 4.4]} scale={1.0} variant="snake" potColor="#B8764B" />
        <PottedPlant position={[5.5, 0, 4.4]} scale={1.0} variant="snake" potColor="#B8764B" />
        <CoatRack position={[-6.1, 0, 8.2]} />
      </group>

      {/* =================================================================== */}
      {/* B. CENTRAL LOBBY & ATRIUM (X: -6..+11, Z: -9..+2)                   */}
      {/* =================================================================== */}
      <group>
        {/* Sculptural wooden planter bench island with faceted Synty indoor atrium tree */}
        <group position={[2.2, 0, -2.8]}>
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.42, 1.52, 0.52, 8]} />
            <meshStandardMaterial color="#A87A51" roughness={0.72} flatShading />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.92, 0.96, 0.14, 8]} />
            <meshStandardMaterial color="#4E3829" roughness={0.95} flatShading />
          </mesh>
          {/* Faceted angular atrium tree trunk + crisp flat-shaded polyhedral foliage */}
          <mesh geometry={propGeos.treeTrunk} position={[0, 0.52, 0]} scale={[0.55, 0.78, 0.55]} castShadow>
            <meshStandardMaterial color="#6D4830" roughness={0.86} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[0, 2.38, 0]} scale={[0.88, 0.76, 0.88]} castShadow>
            <meshStandardMaterial color="#588C43" roughness={0.82} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[0.48, 2.72, 0.26]} scale={[0.52, 0.48, 0.52]} castShadow>
            <meshStandardMaterial color="#73A85A" roughness={0.82} flatShading />
          </mesh>
          <mesh geometry={propGeos.foliageCrown} position={[-0.45, 2.6, -0.22]} scale={[0.48, 0.44, 0.48]} castShadow>
            <meshStandardMaterial color="#4D803B" roughness={0.82} flatShading />
          </mesh>
        </group>

        {/* Lobby framed Willow art, wall clock, fire extinguisher & faceted palms */}
        <DisplayBoard
          position={[-5.8, 1.85, -5.4]}
          rotationY={Math.PI / 2}
          width={2.4}
          height={1.45}
          theme="wall-art-2"
          frameColor="#6D4830"
        />
        <WallClock position={[-5.82, 2.45, -2.5]} rotationY={Math.PI / 2} />
        <FireExtinguisher position={[5.2, 0.85, -8.8]} />
        <PottedPlant position={[10.1, 0, -5.4]} scale={1.1} variant="palm" />
        <PottedPlant position={[-5.2, 0, -8.2]} scale={0.95} variant="snake" potColor="#C87D55" />
      </group>

      {/* =================================================================== */}
      {/* C. CAFETERIA & OFFICE KITCHEN (X: +7..+22, Z: +2..+15)              */}
      {/* Directly inspired by Screenshot_05!                                 */}
      {/* =================================================================== */}
      <group>
        {/* Full Synty Office Kitchen Suite + Central Island + Barstools + Vending Machine */}
        <KitchenSuite position={[14.8, 0, 3.1]} />

        {/* Water Cooler & Yellow "CAUTION WET FLOOR" Sign (Screenshot_05!) */}
        <WaterCooler position={[8.2, 0, 3.1]} />
        <WetFloorSign position={[16.8, 0, 6.9]} rotationY={0.45} />
        <FireExtinguisher position={[10.5, 0.85, 2.3]} />

        {/* Dining Tables with Warm Muted Cafe Chairs (keeps Alex's [15.2, 0, 9.6] clear!) */}
        <DiningTableSet position={[11.2, 0, 8.6]} />
        <DiningTableSet position={[18.8, 0, 8.8]} />
        <DiningTableSet position={[11.4, 0, 12.2]} />

        {/* Cozy Cushioned Dining Booths along the sunlit South-East windows */}
        <DiningBooth position={[19.2, 0, 12.8]} rotationY={Math.PI / 2} seatColor="#B35D3E" />
        <DiningBooth position={[14.6, 0, 13.4]} rotationY={0} seatColor="#3B6E75" />

        {/* Cafeteria Faceted Palms */}
        <PottedPlant position={[21.1, 0, 5.2]} scale={1.05} variant="palm" />
        <PottedPlant position={[21.1, 0, 14.0]} scale={1.05} variant="palm" />
        <PottedPlant position={[8.0, 0, 13.8]} scale={0.95} variant="snake" potColor="#B8764B" />
      </group>

      {/* =================================================================== */}
      {/* D. MAIN CONFERENCE & MEETING WING (West Wing — Screenshot_01!)      */}
      {/* =================================================================== */}
      <group>
        <ConferenceTable
          position={[-14.6, 0, 8.6]}
          length={6.6}
          width={2.0}
          seatsPerSide={4}
          woodColor="#9A714C"
          chairColor="#3A545E"
        />
        {/* Iconic Synty Conference Presentation Board ("WILLOW HQ — AGENT OUTPUT & GROWTH") */}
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
        <StorageCabinet
          position={[-8.6, 0, 13.4]}
          rotationY={Math.PI}
          width={2.4}
          color="#CBD2DA"
          topDecor="files"
        />
        <CardboardArchiveBox position={[-10.4, 0, 13.4]} rotationY={0.28} />
        <PottedPlant position={[-20.8, 0, 13.8]} scale={1.15} variant="palm" />
        <PottedPlant position={[-20.8, 0, 3.4]} scale={1.05} variant="palm" />
      </group>

      {/* Private Meeting Room A (X: -22..-14, Z: -15..-2) */}
      <group>
        <RoundMeetingTable position={[-18.0, 0, -8.5]} radius={1.25} chairColor="#3B6E8C" />
        <DisplayBoard
          position={[-14.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.8}
          height={1.55}
          theme="profits-chart"
        />
        <WallClock position={[-14.22, 2.55, -5.2]} rotationY={-Math.PI / 2} />
        <StorageCabinet position={[-18.0, 0, -14.2]} width={2.0} topDecor="globe" />
        <PottedPlant position={[-20.9, 0, -13.8]} scale={1.0} variant="palm" />
      </group>

      {/* Private Meeting Room B (X: -14..-6, Z: -15..-2) */}
      <group>
        <RoundMeetingTable position={[-10.0, 0, -8.5]} radius={1.25} chairColor="#B87A3D" />
        <DisplayBoard
          position={[-6.22, 1.85, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.8}
          height={1.55}
          theme="calendar"
        />
        <Bookshelf position={[-13.5, 0, -8.5]} rotationY={Math.PI / 2} width={2.2} />
        <CardboardArchiveBox position={[-13.2, 0, -11.4]} rotationY={-0.25} />
        <PottedPlant position={[-7.1, 0, -13.8]} scale={1.0} variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* E. SOCIAL & GAME LOUNGE (North-East — Screenshot_05 & Screenshot_04!) */}
      {/* Keeps Maya's [15.4, 0, -8.8] standing zone cleanly open!            */}
      {/* =================================================================== */}
      <group>
        {/* Warm terracotta & slate layered lounge rugs */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15.4, 0.045, -11.6]} receiveShadow>
          <planeGeometry args={[6.2, 4.4]} />
          <meshStandardMaterial color="#B96556" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18.6, 0.045, -6.2]} receiveShadow>
          <planeGeometry args={[4.4, 3.4]} />
          <meshStandardMaterial color="#496A81" roughness={0.95} />
        </mesh>

        {/* Mid-Century Wood-Frame Oatmeal Sofa + Coffee Table stacked with magazines */}
        <Sofa
          position={[15.4, 0, -13.2]}
          rotationY={0}
          width={2.8}
          color="#E5DED0"
          pillowColor="#C85A4A"
        />
        <CoffeeTable position={[15.4, 0, -11.1]} width={1.55} depth={0.85} woodColor="#3B4252" />

        {/* Cozy Faceted Synty Beanbag Chairs (Screenshot_05!) */}
        <BeanbagChair position={[12.8, 0, -11.4]} rotationY={0.8} color="#C85A4A" />
        <BeanbagChair position={[13.2, 0, -9.8]} rotationY={0.4} color="#8BA45B" />
        <BeanbagChair position={[18.4, 0, -12.4]} rotationY={-0.6} color="#4A7EA8" />
        <BeanbagChair position={[20.2, 0, -11.2]} rotationY={-1.2} color="#D4A64A" />

        {/* Retro Glowing Arcade Cabinet (Screenshot_05 left!) */}
        <ArcadeCabinet position={[11.8, 0, -13.6]} rotationY={0.45} />

        {/* Faceted Synty Billiards / Pool Table (Screenshot_05!) */}
        <PoolTable position={[18.6, 0, -6.2]} rotationY={0} />

        {/* Faceted Synty Foosball Table (Screenshot_04!) */}
        <FoosballTable position={[13.6, 0, -5.2]} rotationY={0.18} />

        {/* Wall Dartboard, Clock, Bookshelf, Water Cooler, Coat Rack & Palms */}
        <Dartboard position={[11.22, 1.85, -8.5]} rotationY={Math.PI / 2} />
        <WallClock position={[15.4, 2.48, -14.78]} rotationY={0} />
        <Bookshelf position={[11.44, 0, -6.2]} rotationY={Math.PI / 2} width={2.2} />
        <WaterCooler position={[11.6, 0, -3.2]} />
        <CoatRack position={[20.8, 0, -13.8]} />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.1} variant="palm" />
        <PottedPlant position={[12.0, 0, -14.1]} scale={0.95} variant="palm" />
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
      </group>
    </group>
  );
}
