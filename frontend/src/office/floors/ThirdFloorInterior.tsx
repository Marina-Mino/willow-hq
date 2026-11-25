import {
  Armchair,
  Bookshelf,
  CoffeeTable,
  ConferenceTable,
  DisplayBoard,
  PottedPlant,
  RestroomInterior,
  RoundMeetingTable,
  Sofa,
  StorageCabinet,
} from '../furniture/FurnitureKit';
import {
  CoatRack,
  PuttingGreenMat,
  RollingChartStand,
  TakeawayCoffeeCup,
  WallClock,
} from '../furniture/PolygonProps';

/**
 * Third Floor (Floor 3, Y = 9.0) — Refined Synty POLYGON Executive Level (Screenshot_09!):
 * - CEO Master Office: walnut L-desk (Newton's Cradle + Mini Shuttle), rolling pie-chart stand,
 *   mini putting green with golf flag, framed charter certificate, trophy bookshelves, warm leather lounge
 * - Dedicated Personal Assistant Zone separated by architectural walnut slats
 * - Executive Meeting Room with lived-in conference props & strategy board
 * - Executive Lounge + Sunlit Open-Air Sky Terrace with faceted palms & warm lantern lighting
 */
export function ThirdFloorInterior() {
  return (
    <group>
      {/* =================================================================== */}
      {/* A & B. CEO MASTER OFFICE + PERSONAL ASSISTANT SUITE (X: 4..22, Z: 2..15) */}
      {/* =================================================================== */}
      <group>
        {/* Warm vertical wood-slat architectural divider between PA entrance zone and CEO Master Office */}
        <group position={[9.8, 0, 5.8]}>
          {[-2.2, -1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65, 2.2].map((sz, i) => (
            <mesh key={i} position={[0, 1.55, sz]} castShadow>
              <boxGeometry args={[0.12, 3.1, 0.16]} />
              <meshStandardMaterial color="#6D4830" roughness={0.65} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 3.12, 0]}>
            <boxGeometry args={[0.16, 0.08, 4.8]} />
            <meshStandardMaterial color="#4E3321" flatShading />
          </mesh>
        </group>

        {/* B. Personal Assistant Zone (X: 4..9.8, Z: 2..9) */}
        <DisplayBoard
          position={[4.22, 1.85, 6.2]}
          rotationY={Math.PI / 2}
          width={2.5}
          height={1.5}
          theme="calendar"
          frameColor="#5C3A23"
        />
        <StorageCabinet
          position={[4.7, 0, 3.4]}
          rotationY={Math.PI / 2}
          width={1.6}
          color="#8B6345"
          topDecor="files"
        />
        <CoatRack position={[8.8, 0, 7.6]} />
        <PottedPlant position={[8.9, 0, 3.1]} scale={1.0} potColor="#5C3A23" variant="palm" />

        {/* A. CEO Master Office (X: 10..22, Z: 2..15 + South Lounge — Screenshot_09!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[16.2, 0.045, 9.8]} receiveShadow>
          <planeGeometry args={[8.4, 7.6]} />
          <meshStandardMaterial color="#DDD3C2" roughness={0.95} />
        </mesh>

        {/* Two Warm Camel Guest Armchairs facing the CEO Master Desk */}
        <Armchair position={[14.2, 0, 8.8]} rotationY={Math.PI * 0.25} color="#B87A42" />
        <Armchair position={[16.0, 0, 7.2]} rotationY={Math.PI * 0.25} color="#B87A42" />

        {/* Iconic Rolling Pie-Chart Presentation Stand & Mini Putting Green (Screenshot_09!) */}
        <RollingChartStand position={[19.8, 0, 8.8]} rotationY={-1.15} />
        <PuttingGreenMat position={[13.2, 0, 12.6]} rotationY={Math.PI / 2} />

        {/* Private Executive Meeting Table (North-East bay of CEO Office) */}
        <RoundMeetingTable
          position={[18.8, 0, 5.2]}
          radius={1.15}
          woodColor="#6D4830"
          chairColor="#6E442A"
        />

        {/* Plush Executive Sofa & Coffee Table Lounge (South-West corner of CEO Suite) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.4, 0.045, 11.8]} receiveShadow>
          <planeGeometry args={[5.4, 4.2]} />
          <meshStandardMaterial color="#E5DDD0" roughness={0.95} />
        </mesh>
        <Sofa
          position={[7.0, 0, 13.4]}
          rotationY={Math.PI}
          width={3.0}
          color="#3A424E"
          pillowColor="#C88B4B"
        />
        <Armchair position={[5.65, 0, 11.4]} rotationY={Math.PI / 2} color="#9C5A34" />
        <CoffeeTable position={[7.4, 0, 11.4]} width={1.5} depth={0.9} woodColor="#6D4830" />

        {/* Walnut Trophy Bookshelves & Framed Executive Charter Certificate (Screenshot_09!) */}
        <Bookshelf
          position={[4.38, 0, 10.6]}
          rotationY={Math.PI / 2}
          width={2.4}
          height={2.3}
          woodColor="#6D4830"
          showTrophies
        />
        <DisplayBoard
          position={[13.6, 1.95, 2.24]}
          rotationY={0}
          width={3.8}
          height={1.95}
          theme="ceo-dashboard"
          frameColor="#5C3A23"
        />
        <DisplayBoard
          position={[10.9, 1.92, 2.24]}
          rotationY={0}
          width={1.15}
          height={1.38}
          theme="certificate"
          frameColor="#4A2F1D"
        />
        <DisplayBoard
          position={[4.22, 1.9, 13.0]}
          rotationY={Math.PI / 2}
          width={2.1}
          height={1.35}
          theme="wall-art-1"
          frameColor="#B47638"
        />
        <WallClock position={[17.0, 2.55, 2.24]} rotationY={0} />

        {/* Warm Executive Floor Lamp */}
        <group position={[8.8, 0, 13.6]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 0.06, 7]} />
            <meshStandardMaterial color="#8A5A2B" metalness={0.55} roughness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.92, 0]}>
            <cylinderGeometry args={[0.028, 0.04, 1.76, 6]} />
            <meshStandardMaterial color="#A8743B" metalness={0.55} roughness={0.3} flatShading />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <cylinderGeometry args={[0.22, 0.34, 0.36, 8]} />
            <meshStandardMaterial
              color="#FEF3C7"
              emissive="#FDE68A"
              emissiveIntensity={0.85}
              flatShading
            />
          </mesh>
        </group>

        {/* Lush Faceted Executive Palms */}
        <PottedPlant position={[20.8, 0, 13.8]} scale={1.25} potColor="#4A3222" variant="palm" />
        <PottedPlant position={[20.8, 0, 3.2]} scale={1.1} potColor="#4A3222" variant="palm" />
        <PottedPlant position={[10.8, 0, 13.8]} scale={1.0} potColor="#4A3222" variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* C. EXECUTIVE MEETING ROOM (X: +11..+22, Z: -15..-2)                 */}
      {/* =================================================================== */}
      <group>
        <ConferenceTable
          position={[16.5, 0, -8.5]}
          length={6.0}
          width={2.0}
          seatsPerSide={4}
          woodColor="#6D4830"
          chairColor="#7C4D2F"
        />
        <DisplayBoard
          position={[11.22, 1.9, -8.5]}
          rotationY={Math.PI / 2}
          width={3.8}
          height={1.95}
          theme="profits-chart"
          frameColor="#5C3A23"
        />
        <DisplayBoard
          position={[16.5, 1.85, -14.76]}
          rotationY={0}
          width={3.0}
          height={1.6}
          theme="ceo-dashboard"
          frameColor="#5C3A23"
        />
        <WallClock position={[11.22, 2.55, -4.6]} rotationY={Math.PI / 2} />
        <PottedPlant position={[20.8, 0, -13.8]} scale={1.1} potColor="#4A3222" variant="palm" />
        <PottedPlant position={[20.8, 0, -3.2]} scale={1.05} potColor="#4A3222" variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* D. EXECUTIVE LOUNGE (X: -12..+4, Z: +2..+15)                        */}
      {/* =================================================================== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.0, 0.045, 9.2]} receiveShadow>
          <planeGeometry args={[10.2, 7.0]} />
          <meshStandardMaterial color="#E5DDD0" roughness={0.95} />
        </mesh>
        <Sofa
          position={[-4.0, 0, 12.2]}
          rotationY={Math.PI}
          width={3.4}
          color="#353E4B"
          pillowColor="#C88B4B"
        />
        <Sofa
          position={[-4.0, 0, 6.4]}
          rotationY={0}
          width={3.4}
          color="#353E4B"
          pillowColor="#4A7A76"
        />
        <Armchair position={[-7.6, 0, 9.2]} rotationY={Math.PI / 2} color="#B87A42" />
        <Armchair position={[-0.4, 0, 9.2]} rotationY={-Math.PI / 2} color="#B87A42" />
        <CoffeeTable position={[-4.0, 0, 9.2]} width={2.4} depth={1.2} woodColor="#6D4830" />

        <Bookshelf position={[3.58, 0, 7.2]} rotationY={-Math.PI / 2} width={2.8} height={2.3} woodColor="#6D4830" />
        <Bookshelf position={[3.58, 0, 11.4]} rotationY={-Math.PI / 2} width={2.8} height={2.3} woodColor="#6D4830" />
        <DisplayBoard
          position={[3.76, 1.9, 4.2]}
          rotationY={-Math.PI / 2}
          width={2.0}
          height={1.3}
          theme="wall-art-3"
          frameColor="#5C3A23"
        />
        <PottedPlant position={[-10.8, 0, 13.6]} scale={1.15} potColor="#4A3222" variant="palm" />
        <PottedPlant position={[2.6, 0, 13.6]} scale={1.1} potColor="#4A3222" variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* EXECUTIVE SKY TERRACE (Outdoor Patio, X: -22..-12, Z: +2..+15)      */}
      {/* =================================================================== */}
      <group>
        <Sofa
          position={[-17.2, 0, 12.2]}
          rotationY={Math.PI}
          width={3.0}
          color="#D4A056"
          pillowColor="#3E6B6F"
        />
        <Armchair position={[-19.6, 0, 9.2]} rotationY={Math.PI / 2} color="#3E6B6F" />
        <CoffeeTable position={[-17.2, 0, 9.4]} width={1.6} depth={0.95} woodColor="#9A714C" />
        <PottedPlant position={[-20.8, 0, 13.6]} scale={1.15} potColor="#7C5134" variant="palm" />
        <PottedPlant position={[-13.4, 0, 13.6]} scale={1.05} potColor="#7C5134" variant="palm" />
        <PottedPlant position={[-20.8, 0, 4.2]} scale={1.0} potColor="#7C5134" variant="snake" />
      </group>

      {/* =================================================================== */}
      {/* E. EXECUTIVE SUPPORT & EXPANSION ROOM (X: -22..-6, Z: -15..-2)      */}
      {/* =================================================================== */}
      <group>
        <RoundMeetingTable
          position={[-18.2, 0, -10.8]}
          radius={1.1}
          woodColor="#7C5638"
          chairColor="#495A75"
        />
        <Bookshelf position={[-6.42, 0, -10.5]} rotationY={-Math.PI / 2} width={3.0} height={2.3} woodColor="#6D4830" />
        <StorageCabinet
          position={[-6.7, 0, -5.8]}
          rotationY={-Math.PI / 2}
          width={2.2}
          color="#8B6345"
          topDecor="globe"
        />
        <DisplayBoard
          position={[-6.22, 1.9, -6.2]}
          rotationY={-Math.PI / 2}
          width={2.6}
          height={1.5}
          theme="wall-art-2"
          frameColor="#5C3A23"
        />
        <PottedPlant position={[-20.8, 0, -3.4]} scale={1.1} potColor="#4A3222" variant="palm" />
      </group>

      {/* =================================================================== */}
      {/* F. THIRD-FLOOR RESTROOMS & EXECUTIVE PANTRY                         */}
      {/* =================================================================== */}
      <RestroomInterior centerX={6.5} />
      <RestroomInterior centerX={9.5} />

      <group position={[3.5, 0, -12.6]}>
        <mesh position={[0, 0.46, -1.6]} castShadow>
          <boxGeometry args={[2.4, 0.92, 0.72]} />
          <meshStandardMaterial color="#6D4830" roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0, 0.94, -1.6]}>
          <boxGeometry args={[2.46, 0.06, 0.78]} />
          <meshStandardMaterial color="#F1EFEA" flatShading />
        </mesh>
        <mesh position={[-0.6, 1.18, -1.6]} castShadow>
          <boxGeometry args={[0.45, 0.42, 0.36]} />
          <meshStandardMaterial color="#1E242D" metalness={0.5} flatShading />
        </mesh>
        <TakeawayCoffeeCup position={[0.45, 0.97, -1.55]} cupColor="#B84A39" />
      </group>

      <DisplayBoard
        position={[-5.8, 1.9, -5.5]}
        rotationY={Math.PI / 2}
        width={2.4}
        height={1.45}
        theme="wall-art-1"
        frameColor="#5C3A23"
      />
      <PottedPlant position={[10.1, 0, -5.5]} scale={1.05} potColor="#4A3222" variant="palm" />
    </group>
  );
}
