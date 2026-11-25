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

/**
 * Ground Floor (Floor 1, Y = 0) complete interior design:
 * - Main Entrance & Reception (directory, sofas, plants, accent feature wall)
 * - Central Lobby (sculptural planter seating, art)
 * - Cafeteria & Dining Area (kitchen, fridges, coffee bar, dining tables, booths, recycling)
 * - Main Conference Room & Private Meeting Rooms A & B
 * - Social & Recreation Lounge (ping-pong, sofas, bookshelves)
 * - Ground Floor Restrooms A & B + Utility Closet
 */
export function GroundFloorInterior() {
  return (
    <group>
      {/* =================================================================== */}
      {/* A. MAIN ENTRANCE & RECEPTION (X: -7..+7, Z: +2..+15)                */}
      {/* =================================================================== */}
      <group>
        {/* Welcome area woven rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 9.4]} receiveShadow>
          <planeGeometry args={[8.8, 5.2]} />
          <meshStandardMaterial color="#E6D5BC" roughness={0.95} />
        </mesh>

        {/* Illuminated Willow Headquarters Directory Board (East side of reception) */}
        <group position={[5.6, 0, 11.4]} rotation={[0, -Math.PI / 4, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.25, 0.9, 0.25]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <DisplayBoard
            position={[0, 1.55, 0]}
            width={2.3}
            height={1.45}
            theme="directory"
            frameColor="#1E293B"
          />
        </group>

        {/* Visitor Waiting Lounge (West side of reception, clear of entrance doors) */}
        <Sofa position={[-4.5, 0, 11.5]} rotationY={Math.PI / 2} width={2.8} color="#0D9488" />
        <Armchair position={[-3.2, 0, 13.6]} rotationY={Math.PI} color="#F59E0B" />
        <CoffeeTable position={[-2.9, 0, 11.5]} width={1.3} depth={0.85} />

        {/* Entrance Decorative Plants */}
        <PottedPlant position={[-5.8, 0, 13.8]} scale={1.15} />
        <PottedPlant position={[5.8, 0, 13.8]} scale={1.15} />
        <PottedPlant position={[-5.6, 0, 4.4]} scale={1.0} />
        <PottedPlant position={[5.4, 0, 4.4]} scale={1.0} />
      </group>

      {/* =================================================================== */}
      {/* B. CENTRAL LOBBY & ATRIUM (X: -6..+11, Z: -9..+2)                   */}
      {/* =================================================================== */}
      <group>
        {/* Sculptural circular center planter & curved seating island */}
        <group position={[2.2, 0, -2.8]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.45, 1.55, 0.56, 20]} />
            <meshStandardMaterial color="#C89B6E" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <cylinderGeometry args={[0.85, 0.9, 0.24, 16]} />
            <meshStandardMaterial color="#5C4033" roughness={0.95} />
          </mesh>
          {/* Tall indoor atrium tree */}
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 1.7, 8]} />
            <meshStandardMaterial color="#7C5638" />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <dodecahedronGeometry args={[0.92, 1]} />
            <meshStandardMaterial color="#4D9B45" roughness={0.84} />
          </mesh>
          <mesh position={[0.45, 2.65, 0.25]} castShadow>
            <dodecahedronGeometry args={[0.56, 1]} />
            <meshStandardMaterial color="#65B857" roughness={0.84} />
          </mesh>
        </group>

        {/* Lobby framed art & plants near core */}
        <DisplayBoard
          position={[-5.8, 1.85, -5.4]}
          rotationY={Math.PI / 2}
          width={2.4}
          height={1.45}
          theme="wall-art-2"
          frameColor="#7C5638"
        />
        <PottedPlant position={[10.1, 0, -5.4]} scale={1.1} />
        <PottedPlant position={[-5.2, 0, -8.2]} scale={0.9} />
      </group>

      {/* =================================================================== */}
      {/* C. CAFETERIA & DINING AREA (X: +7..+22, Z: +2..+15)                 */}
      {/* =================================================================== */}
      <group>
        {/* Kitchen Prep & Food Serving Counter (North-East wall, Z: +2.6..+4.2) */}
        <group position={[17.8, 0, 3.0]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.8, 0.96, 0.9]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <boxGeometry args={[6.9, 0.08, 0.98]} />
            <meshStandardMaterial color="#B6895B" roughness={0.62} />
          </mesh>
          {/* Sneeze guard & warm food trays */}
          <mesh position={[-1.4, 1.24, 0.2]}>
            <boxGeometry args={[2.6, 0.42, 0.04]} />
            <meshStandardMaterial color="#BAE6FD" transparent opacity={0.45} />
          </mesh>
          {[-2.2, -1.3, -0.4].map((tx, i) => (
            <mesh key={i} position={[tx, 1.04, 0]}>
              <boxGeometry args={[0.68, 0.08, 0.48]} />
              <meshStandardMaterial color={i === 1 ? '#FB923C' : '#E2E8F0'} />
            </mesh>
          ))}
        </group>

        {/* Stainless Double Refrigerators & Kitchen Storage (North-West cafe wall) */}
        <group position={[9.4, 0, 2.8]}>
          {[-0.65, 0.65].map((fx, i) => (
            <group key={i} position={[fx, 0, 0]}>
              <mesh position={[0, 1.05, 0]} castShadow>
                <boxGeometry args={[1.05, 2.1, 0.82]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.32} />
              </mesh>
              <mesh position={[0.38, 1.2, 0.43]}>
                <boxGeometry args={[0.05, 0.55, 0.05]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
            </group>
          ))}
        </group>

        {/* Espresso / Coffee & Drinks Station (West side of Cafeteria, Z: +10.2) */}
        <group position={[8.0, 0, 11.4]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.96, 0.78]} />
            <meshStandardMaterial color="#7C5638" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <boxGeometry args={[3.5, 0.08, 0.86]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
          </mesh>
          {/* Espresso Machine */}
          <mesh position={[-0.7, 1.24, -0.05]} castShadow>
            <boxGeometry args={[0.68, 0.46, 0.45]} />
            <meshStandardMaterial color="#DC2626" roughness={0.35} metalness={0.3} />
          </mesh>
          {/* Cup stack & pastry dome */}
          <mesh position={[0.5, 1.12, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.22, 14]} />
            <meshStandardMaterial color="#E0F2FE" transparent opacity={0.55} />
          </mesh>
        </group>

        {/* Trash & Recycling Station */}
        <group position={[11.4, 0, 2.75]}>
          {[
            { x: -0.35, color: '#22C55E' },
            { x: 0.35, color: '#3B82F6' },
            { x: 1.05, color: '#475569' },
          ].map((bin, i) => (
            <mesh key={i} position={[bin.x, 0.42, 0]} castShadow>
              <boxGeometry args={[0.52, 0.84, 0.48]} />
              <meshStandardMaterial color={bin.color} roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* Dining Tables with Colorful Chairs */}
        <DiningTableSet position={[13.2, 0, 7.6]} />
        <DiningTableSet position={[17.6, 0, 7.6]} />
        <DiningTableSet position={[13.2, 0, 11.4]} />

        {/* Cozy Cushioned Dining Booths along the sunlit South-East windows */}
        <DiningBooth position={[19.8, 0, 12.6]} rotationY={Math.PI / 2} seatColor="#EA580C" />
        <DiningBooth position={[10.4, 0, 13.4]} rotationY={0} seatColor="#0EA5E9" />

        {/* Cafeteria Plants */}
        <PottedPlant position={[21.1, 0, 5.2]} scale={1.0} />
        <PottedPlant position={[21.1, 0, 14.0]} scale={1.05} />
        <PottedPlant position={[8.0, 0, 4.4]} scale={0.9} />
      </group>

      {/* =================================================================== */}
      {/* D. MAIN MEETING & CONFERENCE WING (West Wing)                       */}
      {/* =================================================================== */}
      {/* Large Main Conference Room (X: -22..-7, Z: +2..+15) */}
      <group>
        <ConferenceTable
          position={[-14.6, 0, 8.6]}
          length={6.6}
          width={2.0}
          seatsPerSide={4}
          woodColor="#A67951"
          chairColor="#14B8A6"
        />
        {/* Giant Presentation Display + Whiteboards on West wall */}
        <DisplayBoard
          position={[-21.78, 1.85, 8.6]}
          rotationY={Math.PI / 2}
          width={4.2}
          height={2.1}
          theme="presentation"
        />
        <DisplayBoard
          position={[-16.4, 1.8, 14.78]}
          rotationY={Math.PI}
          width={2.8}
          height={1.55}
          theme="kanban"
          frameColor="#64748B"
        />
        <StorageCabinet position={[-8.6, 0, 13.4]} rotationY={Math.PI} width={2.4} color="#E2E8F0" />
        <PottedPlant position={[-20.8, 0, 13.8]} scale={1.1} />
        <PottedPlant position={[-20.8, 0, 3.4]} scale={1.0} />
      </group>

      {/* Private Meeting Room A (X: -22..-14, Z: -15..-2) */}
      <group>
        <RoundMeetingTable position={[-18.0, 0, -8.5]} radius={1.25} chairColor="#38BDF8" />
        <DisplayBoard
          position={[-14.22, 1.8, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.6}
          height={1.5}
          theme="presentation"
        />
        <StorageCabinet position={[-18.0, 0, -14.2]} width={2.0} />
        <PottedPlant position={[-20.9, 0, -13.8]} scale={0.95} />
      </group>

      {/* Private Meeting Room B (X: -14..-6, Z: -15..-2) */}
      <group>
        <RoundMeetingTable position={[-10.0, 0, -8.5]} radius={1.25} chairColor="#F59E0B" />
        <DisplayBoard
          position={[-6.22, 1.8, -8.5]}
          rotationY={-Math.PI / 2}
          width={2.6}
          height={1.5}
          theme="calendar"
        />
        <Bookshelf position={[-13.5, 0, -8.5]} rotationY={Math.PI / 2} width={2.2} />
        <PottedPlant position={[-7.1, 0, -13.8]} scale={0.95} />
      </group>

      {/* =================================================================== */}
      {/* SOCIAL & BREAK LOUNGE (North-East, X: +11..+22, Z: -15..-2)         */}
      {/* =================================================================== */}
      <group>
        {/* Cozy lounge rug */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15.4, 0.045, -10.8]} receiveShadow>
          <planeGeometry args={[6.4, 4.8]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.95} />
        </mesh>
        <Sofa position={[15.4, 0, -13.0]} rotationY={0} width={3.0} color="#EC4899" />
        <Sofa position={[12.4, 0, -10.2]} rotationY={Math.PI / 2} width={2.4} color="#6366F1" />
        <CoffeeTable position={[15.4, 0, -10.4]} width={1.8} depth={1.0} />
        {/* Ping-Pong / Recreation Table (nod to Reference Image 3!) */}
        <group position={[18.2, 0, -6.4]}>
          <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.08, 1.45]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.87, 0]}>
            <boxGeometry args={[0.04, 0.16, 1.48]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          {[-0.95, 0.95].map((x, i) => (
            <mesh key={i} position={[x, 0.38, 0]}>
              <boxGeometry args={[0.1, 0.74, 1.1]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          ))}
        </group>
        <Bookshelf position={[11.42, 0, -5.4]} rotationY={Math.PI / 2} width={2.4} />
        <WaterCooler position={[11.6, 0, -3.2]} />
        <PottedPlant position={[20.8, 0, -13.8]} scale={1.1} />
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
              <meshStandardMaterial color="#1E293B" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.5, 0.41]}>
              <planeGeometry args={[0.7, 0.12]} />
              <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
