# Willow Headquarters — Architectural Specification (Stage 1)

## 1. Building Envelope & Structural Grid

- **Building Footprint:** `44m` wide (`X: -22` to `+22`) × `30m` deep (`Z: -15` to `+15`) = **`1,320 m²` per floor** (`3,960 m²` total across 3 storeys).
- **Storey Heights:** `FLOOR_HEIGHT = 4.5m`
  - **Floor 1 (Ground Floor, `floor = 0`):** `Y = 0.0m`
  - **Floor 2 (Operations Floor, `floor = 1`):** `Y = 4.5m`
  - **Floor 3 (Executive Floor, `floor = 2`):** `Y = 9.0m`
  - **Roofline / Parapet:** `Y = 13.5m`
- **Exterior Grounds & Landscaped Garden:**
  - **East Garden:** `X: +22` to `+34`, `Z: -15` to `+15` (`360 m²`) — directly accessible via double glass doors from the East Corridor, Social Lounge, and Cafeteria.
  - **South Garden Terrace:** `X: +7` to `+34`, `Z: +15` to `+24` (`243 m²`) — outdoor dining terrace, walking paths, benches, flowers, and gazebo seating.
  - **Front Entrance Plaza:** `X: -12` to `+7`, `Z: +15` to `+22` — paved approach to the Main Entrance glass doors and *Willow Headquarters* exterior monument sign.

## 2. Vertically Aligned Service Core (Identical on Floors 1, 2 & 3)

Every vertical shaft sits strictly inside `X: -6.0..+11.0, Z: -15.0..-9.0` so stairs, elevator, and plumbing stacks align cleanly floor-to-floor with zero misalignment:

| Element | Coordinates (`X`, `Z`) | Size | Corridor Connection |
| :--- | :--- | :--- | :--- |
| **Grand Switchback Staircase** | `X: -6.0..-1.0`, `Z: -15.0..-9.0` | `5.0m × 6.0m` | Open South at `Z = -9.0` into Central Core Landing (two `2.2m`-wide flights + `2.0m`-deep mid-landing at `+2.25m`, comfortable `29°` slope) |
| **Glass Elevator Shaft** | `X: -1.0..+2.0`, `Z: -15.0..-11.5` | `3.0m × 3.5m` | Sliding glass doors opening South at `Z = -11.5` into Elevator Vestibule (`Z: -11.5..-9.0`) |
| **Utility / Shared Storage / Pantry** | `X: +2.0..+5.0`, `Z: -15.0..-9.0` | `3.0m × 6.0m` | Door South at `Z = -9.0` (`1.6m` wide) |
| **Restroom West** | `X: +5.0..+8.0`, `Z: -15.0..-9.0` | `3.0m × 6.0m` | Door South at `Z = -9.0` (`1.4m` wide) — accessible without entering private rooms |
| **Restroom East** | `X: +8.0..+11.0`, `Z: -15.0..-9.0` | `3.0m × 6.0m` | Door South at `Z = -9.0` (`1.4m` wide) — accessible without entering private rooms |

- **Main East–West Corridor (All 3 Floors):** `X: -22.0..+22.0`, `Z: -2.0..+2.0` (`4.0m` wide!)
- **Central Core Hub / Atrium Landing:** `X: -6.0..+11.0`, `Z: -9.0..-2.0` (`17.0m × 7.0m`, wide open to the Main Corridor)

---

## 3. Floor Plans (Top-Down Schematic, North = `-Z`, South = `+Z`)

### Floor 1 — Ground Floor (`Y = 0.0m`): Public, Social & Shared Facilities

```text
      X = -22      -14       -6    -1  +2  +5  +8  +11          +22           +34
Z=-15 +------------+--------+------+---+---+---+---+------------+-------------+
      |   Small    | Small  |Stairs|Elv|Utl|WC1|WC2|   Social   |             |
      | Meeting A  |MeetingB+------+---+---+---+---+   Lounge   |             |
Z=-9  |  (8x13m)   |(8x13m) |    Central Lobby     |  (11x13m)  |    East     |
      |            |        |      Core Hub        |            |   Garden    |
Z=-2  +====[d]=====+===[d]==+                      +=====[d]====+  (12x30m)   |
      |    West Corridor    |    Central Lobby     | East Corr. [D]           |
Z=+2  +======[d]======+=====+                      +=====[d]====+             |
      |  Large Main   |      Main Entrance &       |            |             |
      |  Conference   |         Reception          | Cafeteria  [D]           |
      |   (15x13m)    |         (14x13m)           | & Dining   |             |
      |               |                            |  (15x13m)  |             |
Z=+15 +---------------+===========[MAIN]===========+=====[D]====+             |
      X = -22        -7                           +7           +22            |
                      |    Front Entrance Plaza    |   South Garden Terrace   |
Z=+24                 +----------------------------+--------------------------+
```

### Floor 2 — Operations Floor (`Y = 4.5m`): 7 Large Department Rooms + Facilities

All 7 department rooms are initially **empty of assigned AI employees** (ready for future Hermes, Gemini, OpenRouter, and Python workers), while fully constructed, furnished with starter workstations, decorated, clearly labeled, and left spacious for expansion.

```text
      X = -22      -14       -6    -1  +2  +5  +8  +11          +22
Z=-15 +------------+--------+------+---+---+---+---+------------+
      |  Room 1:   |Room 2: |Stairs|Elv|Str|WC1|WC2|  Room 3:   |
      | Research & |  Dev   +------+---+---+---+---+  Content   |
Z=-9  |Intelligence|  Dept  |  2nd-Flr Break Hub   |  Creation  |
      |  (104 m2)  |(104 m2)|  Coffee/Water/Sofas  |  (143 m2)  |
Z=-2  +====[d]=====+===[d]==+                      +=====[d]====+
      |               Main Operations Corridor (44x4m)          |
Z=+2  +=====[d]====+=====[d]====+=====[d]====+=====[d]==========+
      |  Room 4:   |  Room 5:   |  Room 6:   |  Room 7:         |
      | Marketing  | PA & Admin | Agent Ops  | Future Expansion |
      |& Real Est. |   Dept     |& Monitoring|   Department     |
      |  (143 m2)  |  (143 m2)  |  (143 m2)  |    (143 m2)      |
Z=+15 +------------+------------+------------+------------------+
      X = -22     -11           0           +11                +22
```

### Floor 3 — Executive Floor (`Y = 9.0m`): Private & Premium

```text
      X = -22                -6    -1  +2  +5  +8  +11          +22
Z=-15 +---------------------+------+---+---+---+---+------------+
      |  Executive Support  |Stairs|Elv|Pnt|WC1|WC2| Executive  |
      |  & Expansion Room   +------+---+---+---+---+  Meeting   |
Z=-9  |     (208 m2)        |  Executive Atrium    |   Room     |
      |                     |   Gallery Landing    |  (143 m2)  |
Z=-2  +=========[d]=========+                      +=====[d]====+
      |               Executive Gallery Corridor (44x4m)        |
Z=+2  +=====[D]====+=============[d]===============+===[d]======+
      |  Outdoor   |                               |PA |  CEO   |
      |    Sky     |       Executive Lounge        |Wk | Master |
      |  Terrace   |           (208 m2)            |St | Office |
      |  (130 m2)  |                               |(CEO Suite: |
      |            |                               |  234 m2)   |
Z=+15 +------------+-------------------------------+------------+
      X = -22     -12                             +4           +22
```

---

## 4. Architectural Integrity Rules (Programmatically Verified)

`frontend/src/office/blueprint/navigation.ts` includes `validateBlueprint()`, which checks:
1. **Zero overlaps** between any two rooms on the same floor.
2. **Envelope compliance:** every indoor room fits inside `[-22..+22, -15..+15]`.
3. **Vertical core alignment:** stairwell, elevator shaft, and restrooms match identically on Floors 0, 1, and 2.
4. **Full accessibility:** every room has at least one doorway or open edge (`>= 1.4m` wide for restrooms/storage, `>= 2.0m` wide for departments, meetings, and corridors).
5. **Workstation clearance:** every workstation sits cleanly inside its parent room bounds with clear margin around doorways.

## 5. Design References Archived

- [ref-modern-wood-mezzanine.webp](assets/ref-modern-wood-mezzanine.webp)
- [ref-cubicle-workstation.jpg](assets/ref-cubicle-workstation.jpg)
- [ref-floorplan-overview.webp](assets/ref-floorplan-overview.webp)
- [ref-department-cubicles.webp](assets/ref-department-cubicles.webp)
- [ref-chars-women-polygon.webp](assets/ref-chars-women-polygon.webp)
- [ref-chars-men-polygon.webp](assets/ref-chars-men-polygon.webp)
- [ref-chars-action-polygon.webp](assets/ref-chars-action-polygon.webp)
- [ref-env-ceo-desk-polygon.webp](assets/ref-env-ceo-desk-polygon.webp)
- [ref-env-cubicles-polygon.webp](assets/ref-env-cubicles-polygon.webp)
- [ref-env-lounge-kitchen-polygon.webp](assets/ref-env-lounge-kitchen-polygon.webp)
- [ref-env-openfloor-polygon.webp](assets/ref-env-openfloor-polygon.webp)
- [ref-env-workstation-polygon.webp](assets/ref-env-workstation-polygon.webp)
- [ref-lighting-golden-sunset.jpg](assets/ref-lighting-golden-sunset.jpg)
- [ref-ui-adoptme.jpeg](assets/ref-ui-adoptme.jpeg)
- [ref-ui-sidemenu-toggle.jpeg](assets/ref-ui-sidemenu-toggle.jpeg)
- [visual-reference.jpeg](assets/visual-reference.jpeg)

## 6. Stage 7 Performance & Quality Optimizations

- **Active-Floor Interior Culling:** When viewing a single cutaway floor (`F1`, `F2`, `F3`) or exploring inside a floor, lower buried storeys keep their structural slab, exterior windows, and architectural facade while unmounting buried interior furniture, workstations, partitions, sunbeams, and seats hidden beneath solid upper floor slabs (`All` view keeps all 3 floors fully furnished so every floor can be admired through the panoramic windows).
- **React Tree Isolation & Memoization:** All heavy static 3D floor subtrees (`GroundFloorInterior`, `SecondFloorInterior`, `ThirdFloorInterior`, `GardenArea`, `WallSystem`, `SwitchbackStaircase`, `BuildingStructure`, `GoldenSunsetAtmosphere`, `DetailedWorkstation`, `InteractiveSeatsLayer`, `OfficeCharactersLayer`, `LabelSprite`) are wrapped in `React.memo`, with seat proximity subscriptions isolated inside `InteractiveSeatsLayer`.
- **GPU Fillrate & Shadow Optimization:** `Canvas` DPR capped at `[1, 1.5]` with high-performance WebGL context, `1536×1536` directional shadow maps, 3 balanced wide-radius interior point lights (replacing 8 per-floor lights), zero-upload static GPU dust-mote buffers, throttled `2.5 Hz` animated screen textures, shared geometries/materials across all interactive seats, and trimmed micro-clutter `castShadow` passes.
- **Vendor Code Splitting & Dead-Code Cleanup:** Removed 5 unused Phase 1 prototype files and split production chunks (`vendor-three`, `vendor-r3f`, `vendor-react`, `vendor-ui`, and app chunk) in `frontend/vite.config.ts`.

