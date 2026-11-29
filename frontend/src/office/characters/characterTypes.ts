import type { Agent, AgentStatus, FloorNumber, Workstation } from '../../agents/types';
import { getFloorY, WILLOW_ROOMS } from '../blueprint';

export type CharacterAnimation =
  | 'standing'
  | 'walking'
  | 'sitting'
  | 'typing'
  | 'looking'
  | 'talking'
  | 'gesturing'
  | 'waving'
  | 'laughing'
  | 'celebrating'
  | 'thinking'
  | 'confused'
  | 'frustrated'
  | 'tired'
  | 'break';

export type CharacterExpression =
  | 'neutral'
  | 'focused'
  | 'happy'
  | 'laughing'
  | 'thinking'
  | 'confused'
  | 'frustrated'
  | 'tired'
  | 'celebrating'
  | 'offline';

export type CharacterEmote =
  | 'none'
  | 'wave'
  | 'laugh'
  | 'celebrate'
  | 'think'
  | 'confused'
  | 'error'
  | 'waiting'
  | 'coffee'
  | 'offline';

export type CharacterSilhouette = 'masculine' | 'feminine';
export type HairStyle = 'quiff' | 'bob' | 'ponytail' | 'curly' | 'sidepart' | 'longwave';
export type OutfitStyle = 'blazer' | 'blouse' | 'vest' | 'sweater' | 'shirt-tie';
export type BottomStyle = 'trousers' | 'skirt';
export type SleeveLength = 'long' | 'rolled' | 'short';
export type BodyBuild = 'slim' | 'standard' | 'broad';
export type FacialHair = 'none' | 'mustache' | 'neat-beard';

export interface CharacterAppearanceProfile {
  silhouette: CharacterSilhouette;
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  bottomStyle: BottomStyle;
  sleeveLength: SleeveLength;
  bodyBuild: BodyBuild;
  facialHair: FacialHair;
  topColor: string;
  shirtColor: string; // inner dress shirt / blouse under jacket or vest
  accentColor: string; // tie / trim / hair tie / stripe
  pantsColor: string;
  shoeColor: string;
  beltColor: string;
  lipColor?: string;
  hasGlasses: boolean;
  glassesColor: string;
  hasHeadset: boolean;
  hasNecklace: boolean;
  hasLanyard: boolean;
}

/**
 * Curated Synty POLYGON Office Pack inspired profiles for Willow HQ staff.
 */
const PRESET_APPEARANCES: Record<string, CharacterAppearanceProfile> = {
  // Willow Receptionist — directly inspired by the Synty headset receptionist (blouse + skirt + glasses + headset)
  'agent-receptionist-01': {
    silhouette: 'feminine',
    skinColor: '#EDC3A3',
    hairColor: '#D6AA5B',
    hairStyle: 'longwave',
    outfitStyle: 'blouse',
    bottomStyle: 'skirt',
    sleeveLength: 'short',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#EEF2F6',
    shirtColor: '#EEF2F6',
    accentColor: '#2B3440',
    pantsColor: '#2E343E',
    shoeColor: '#252A32',
    beltColor: '#4E3629',
    lipColor: '#C57B72',
    hasGlasses: true,
    glassesColor: '#0F766E',
    hasHeadset: true,
    hasNecklace: false,
    hasLanyard: true,
  },
  // Personal Assistant 01 — tailored espresso/slate open blazer over ivory top + pencil skirt + necklace + glasses
  'agent-pa-01': {
    silhouette: 'feminine',
    skinColor: '#F0C8AA',
    hairColor: '#3E2B22',
    hairStyle: 'bob',
    outfitStyle: 'blazer',
    bottomStyle: 'skirt',
    sleeveLength: 'rolled',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#3D4452',
    shirtColor: '#F5F3EE',
    accentColor: '#C79B52',
    pantsColor: '#2B303A',
    shoeColor: '#252830',
    beltColor: '#694730',
    lipColor: '#B86B64',
    hasGlasses: true,
    glassesColor: '#1E242D',
    hasHeadset: false,
    hasNecklace: true,
    hasLanyard: true,
  },
  // Daily Buddy (Real Hermes Desktop PA) — warm emerald-teal tailored executive blazer over ivory blouse + gold accents + glasses
  'hermes-daily-buddy': {
    silhouette: 'feminine',
    skinColor: '#F0C8AA',
    hairColor: '#3B2820',
    hairStyle: 'ponytail',
    outfitStyle: 'blazer',
    bottomStyle: 'skirt',
    sleeveLength: 'rolled',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#2B6E68',
    shirtColor: '#FBF7F0',
    accentColor: '#D4A24C',
    pantsColor: '#24343B',
    shoeColor: '#242B30',
    beltColor: '#735036',
    lipColor: '#C2736C',
    hasGlasses: true,
    glassesColor: '#1E293B',
    hasHeadset: true,
    hasNecklace: true,
    hasLanyard: true,
  },
  // Tech Buddy (Future Multi-Profile Hermes Tech Researcher on Floor 2 Research) — indigo-slate blazer + glasses + headset
  'hermes-tech-buddy': {
    silhouette: 'masculine',
    skinColor: '#E7B996',
    hairColor: '#221B18',
    hairStyle: 'sidepart',
    outfitStyle: 'blazer',
    bottomStyle: 'trousers',
    sleeveLength: 'rolled',
    bodyBuild: 'standard',
    facialHair: 'none',
    topColor: '#3B4C7A',
    shirtColor: '#F3F6FA',
    accentColor: '#38BDF8',
    pantsColor: '#262F40',
    shoeColor: '#242830',
    beltColor: '#3F2A1D',
    hasGlasses: true,
    glassesColor: '#0F172A',
    hasHeadset: true,
    hasNecklace: false,
    hasLanyard: true,
  },
  // Alex (Cafeteria Host) — Synty tailored slate waistcoat + crisp white rolled sleeves + sculpted beard
  'agent-hq-host-01': {
    silhouette: 'masculine',
    skinColor: '#A97352',
    hairColor: '#241B17',
    hairStyle: 'sidepart',
    outfitStyle: 'vest',
    bottomStyle: 'trousers',
    sleeveLength: 'rolled',
    bodyBuild: 'broad',
    facialHair: 'neat-beard',
    topColor: '#464F5C',
    shirtColor: '#F1F3F5',
    accentColor: '#232A34',
    pantsColor: '#313742',
    shoeColor: '#5B3B28',
    beltColor: '#3F2A1D',
    hasGlasses: false,
    glassesColor: '#1E242D',
    hasHeadset: false,
    hasNecklace: false,
    hasLanyard: true,
  },
  // Maya (Social Lounge Host) — dusty blush tailored blouse + rolled cuffs + pencil skirt + ponytail + necklace
  'agent-hq-host-02': {
    silhouette: 'feminine',
    skinColor: '#E9BE9D',
    hairColor: '#4F3223',
    hairStyle: 'ponytail',
    outfitStyle: 'blouse',
    bottomStyle: 'skirt',
    sleeveLength: 'rolled',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#D69B95',
    shirtColor: '#D69B95',
    accentColor: '#6E4730',
    pantsColor: '#343B45',
    shoeColor: '#2A2F38',
    beltColor: '#6C452C',
    lipColor: '#BA6B63',
    hasGlasses: false,
    glassesColor: '#1E242D',
    hasHeadset: false,
    hasNecklace: true,
    hasLanyard: true,
  },
  // Sam (East Garden Host) — iconic Synty warm golden-camel blazer + cream shirt + burgundy tie + glasses + beard
  'agent-hq-host-03': {
    silhouette: 'masculine',
    skinColor: '#E2B38E',
    hairColor: '#9C723C',
    hairStyle: 'quiff',
    outfitStyle: 'blazer',
    bottomStyle: 'trousers',
    sleeveLength: 'long',
    bodyBuild: 'standard',
    facialHair: 'neat-beard',
    topColor: '#BC8F4F',
    shirtColor: '#F5F0E6',
    accentColor: '#8B2E32',
    pantsColor: '#2F343D',
    shoeColor: '#623E26',
    beltColor: '#4A2F1D',
    hasGlasses: true,
    glassesColor: '#1F242D',
    hasHeadset: false,
    hasNecklace: false,
    hasLanyard: true,
  },
};

const SKIN_PALETTE = ['#F0C8AA', '#E7B996', '#D49E76', '#B57B56', '#8D5A3B'];
const HAIR_PALETTE = ['#221B18', '#4A2F20', '#7D4E2B', '#A67A40', '#D4A857', '#4B5563'];
const MASC_HAIR_STYLES: HairStyle[] = ['quiff', 'sidepart', 'curly'];
const FEM_HAIR_STYLES: HairStyle[] = ['longwave', 'bob', 'ponytail'];
const MASC_OUTFITS: OutfitStyle[] = ['blazer', 'vest', 'shirt-tie', 'sweater'];
const FEM_OUTFITS: OutfitStyle[] = ['blazer', 'blouse', 'sweater'];
const BODY_BUILDS: BodyBuild[] = ['slim', 'standard', 'broad'];
// Sophisticated desaturated Synty office palette
const MASC_TOP_PALETTE = ['#3B4657', '#B88B4A', '#4B5563', '#2E4C52', '#6C3D3D', '#3E4C3E'];
const FEM_TOP_PALETTE = ['#D69B95', '#424A59', '#9A6B8C', '#4D7C7B', '#EAE6DE', '#8B5E4B'];
const ACCENT_PALETTE = ['#8B2E32', '#C27D38', '#2C4A5E', '#3A6B5C', '#374151'];
const PANTS_PALETTE = ['#2A2F38', '#363D47', '#3E3A36', '#28313D'];
const SHOE_PALETTE = ['#242830', '#5B3A24', '#3E3631', '#4A3222'];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic appearance generator ("Lively Agent Package").
 * Any future Hermes, Gemini, OpenRouter, or Python agent automatically receives
 * a distinct Synty POLYGON-styled character profile from its stable agent ID.
 */
export function getAppearanceForAgent(
  agent: Pick<Agent, 'id' | 'departmentId'>,
): CharacterAppearanceProfile {
  const preset = PRESET_APPEARANCES[agent.id];
  if (preset) return preset;

  const h = hashString(agent.id);
  const silhouette: CharacterSilhouette = h % 2 === 0 ? 'feminine' : 'masculine';
  const hairStyle =
    silhouette === 'feminine'
      ? FEM_HAIR_STYLES[(h >> 3) % FEM_HAIR_STYLES.length]
      : MASC_HAIR_STYLES[(h >> 3) % MASC_HAIR_STYLES.length];
  const outfitStyle =
    silhouette === 'feminine'
      ? FEM_OUTFITS[(h >> 6) % FEM_OUTFITS.length]
      : MASC_OUTFITS[(h >> 6) % MASC_OUTFITS.length];
  const bottomStyle: BottomStyle =
    silhouette === 'feminine' && (h >> 8) % 2 === 0 ? 'skirt' : 'trousers';
  const sleeveLength: SleeveLength =
    outfitStyle === 'vest'
      ? 'rolled'
      : outfitStyle === 'blouse' && (h >> 10) % 2 === 0
        ? 'short'
        : (h >> 10) % 3 === 0
          ? 'rolled'
          : 'long';
  const facialHair: FacialHair =
    silhouette === 'masculine' && (h >> 12) % 3 === 0
      ? (h >> 14) % 2 === 0
        ? 'mustache'
        : 'neat-beard'
      : 'none';

  const topPalette = silhouette === 'feminine' ? FEM_TOP_PALETTE : MASC_TOP_PALETTE;

  return {
    silhouette,
    skinColor: SKIN_PALETTE[(h >> 1) % SKIN_PALETTE.length],
    hairColor: HAIR_PALETTE[(h >> 4) % HAIR_PALETTE.length],
    hairStyle,
    outfitStyle,
    bottomStyle,
    sleeveLength,
    bodyBuild:
      silhouette === 'feminine'
        ? (h >> 11) % 3 === 0
          ? 'standard'
          : 'slim'
        : BODY_BUILDS[(h >> 11) % BODY_BUILDS.length],
    facialHair,
    topColor: topPalette[(h >> 15) % topPalette.length],
    shirtColor: '#F2F0EB',
    accentColor: ACCENT_PALETTE[(h >> 18) % ACCENT_PALETTE.length],
    pantsColor: PANTS_PALETTE[(h >> 20) % PANTS_PALETTE.length],
    shoeColor: SHOE_PALETTE[(h >> 22) % SHOE_PALETTE.length],
    beltColor: '#4E3424',
    lipColor: silhouette === 'feminine' ? '#BE736B' : undefined,
    hasGlasses: (h >> 24) % 3 === 0,
    glassesColor: '#1E242D',
    hasHeadset: false,
    hasNecklace: silhouette === 'feminine' && (h >> 25) % 2 === 0,
    hasLanyard: true,
  };
}

/**
 * Chic Girl-Boss CEO player avatar for Exploration Mode (formal pastel light-pink tailored power suit).
 */
export const CEO_PLAYER_APPEARANCE: CharacterAppearanceProfile = {
  silhouette: 'feminine',
  skinColor: '#F0C7A8',
  hairColor: '#3B251B',
  hairStyle: 'longwave',
  outfitStyle: 'blazer',
  bottomStyle: 'skirt',
  sleeveLength: 'long',
  bodyBuild: 'slim',
  facialHair: 'none',
  topColor: '#F4B8CC',
  shirtColor: '#FFFDFB',
  accentColor: '#E07A9F',
  pantsColor: '#EAA5BC',
  shoeColor: '#B86A84',
  beltColor: '#C98A9E',
  lipColor: '#D67B88',
  hasGlasses: false,
  glassesColor: '#1E242D',
  hasHeadset: false,
  hasNecklace: true,
  hasLanyard: false,
};

/**
 * Default social spots for ambient simulated HQ staff prior to Stage 5 autonomous roaming.
 */
export const AMBIENT_STAFF_SPOTS: Record<
  string,
  {
    floor: FloorNumber;
    position: [number, number, number];
    rotationY: number;
    anim: CharacterAnimation;
  }
> = {
  'agent-hq-host-01': {
    // Cafeteria coffee break near dining tables
    floor: 0,
    position: [15.2, 0, 9.6],
    rotationY: -0.6,
    anim: 'break',
  },
  'agent-hq-host-02': {
    // Ground-floor Social Lounge chatting/laughing
    floor: 0,
    position: [15.4, 0, -8.8],
    rotationY: 0.4,
    anim: 'laughing',
  },
  'agent-hq-host-03': {
    // Landscaped Willow East Garden waving by the promenade
    floor: 0,
    position: [26.4, 0, 4.5],
    rotationY: -Math.PI / 2,
    anim: 'waving',
  },
};

export interface AgentWorldPose {
  floor: FloorNumber;
  position: [number, number, number];
  rotationY: number;
  baseAnim: CharacterAnimation;
  isSeated: boolean;
}

/**
 * Single source of truth for any agent's world pose & orientation (shared by 3D renderer and Close-Up camera).
 */
export function computeAgentWorldPose(
  agent: Pick<Agent, 'id' | 'status' | 'workstationId'> & { departmentId?: Agent['departmentId'] },
  workstations: Workstation[],
  fallbackIndex = 0,
): AgentWorldPose {
  const ws = agent.workstationId
    ? workstations.find((item) => item.id === agent.workstationId) ?? null
    : null;

  if (ws) {
    const chairOffsetZ =
      ws.kind === 'reception' ? 1.0 : ws.kind === 'executive' ? 1.05 : 0.84;
    const sin = Math.sin(ws.rotationY);
    const cos = Math.cos(ws.rotationY);
    const wx = ws.position[0] + sin * chairOffsetZ;
    const wz = ws.position[2] + cos * chairOffsetZ;
    return {
      floor: ws.floor,
      position: [wx, getFloorY(ws.floor), wz],
      rotationY: ws.rotationY + Math.PI,
      baseAnim: mapAgentStatusToVisuals(agent.status, true).animation,
      isSeated: true,
    };
  }

  const spot = AMBIENT_STAFF_SPOTS[agent.id];
  if (spot) {
    return {
      floor: spot.floor,
      position: [spot.position[0], getFloorY(spot.floor), spot.position[2]],
      rotationY: spot.rotationY,
      baseAnim: spot.anim,
      isSeated: false,
    };
  }

  // If a real agent overflows starter desks, place them neatly inside their own department room!
  if (agent.departmentId) {
    const deptRoom = WILLOW_ROOMS.find((room) => room.departmentId === agent.departmentId);
    if (deptRoom) {
      const centerX = (deptRoom.bounds.minX + deptRoom.bounds.maxX) / 2;
      const centerZ = (deptRoom.bounds.minZ + deptRoom.bounds.maxZ) / 2;
      const offsetX = ((fallbackIndex % 3) - 1) * 1.4;
      const offsetZ = (Math.floor(fallbackIndex / 3) % 2) * 1.3;
      return {
        floor: deptRoom.floor,
        position: [centerX + offsetX, getFloorY(deptRoom.floor), centerZ + offsetZ],
        rotationY: 0,
        baseAnim: mapAgentStatusToVisuals(agent.status, false).animation,
        isSeated: false,
      };
    }
  }

  return {
    floor: 0,
    position: [-2.5 + (fallbackIndex % 4) * 1.6, 0, 1.5],
    rotationY: 0,
    baseAnim: mapAgentStatusToVisuals(agent.status, false).animation,
    isSeated: false,
  };
}

/**
 * Computes a clean front 3/4 portrait camera position & lookAt target facing any agent.
 */
export function computeAgentPortraitCamera(pose: AgentWorldPose): {
  position: [number, number, number];
  lookAt: [number, number, number];
} {
  const [x, y, z] = pose.position;
  // For seated characters, look cleanly around the side of desktop monitors to show full face & outfit!
  const portraitAngle = pose.rotationY + (pose.isSeated ? 0.94 : 0.34);
  const dist = pose.isSeated ? 2.28 : 2.55;
  const camX = x + Math.sin(portraitAngle) * dist;
  const camZ = z + Math.cos(portraitAngle) * dist;
  const targetY = y + (pose.isSeated ? 0.96 : 1.15);
  const camY = y + (pose.isSeated ? 1.84 : 1.72);

  return {
    position: [camX, camY, camZ],
    lookAt: [x, targetY, z],
  };
}

/**
 * Maps standardized observable agent statuses into default visual animation,
 * facial expression, and UI emote icon.
 * Note: Visual animations/emotes represent UI feedback — never claims about AI internal feelings.
 */
export function mapAgentStatusToVisuals(
  status: AgentStatus,
  hasWorkstation: boolean,
): {
  animation: CharacterAnimation;
  expression: CharacterExpression;
  emote: CharacterEmote;
} {
  switch (status) {
    case 'working':
      return {
        animation: hasWorkstation ? 'typing' : 'gesturing',
        expression: 'focused',
        emote: 'none',
      };
    case 'waiting':
      return {
        animation: 'thinking',
        expression: 'thinking',
        emote: 'waiting',
      };
    case 'blocked':
      return {
        animation: 'confused',
        expression: 'confused',
        emote: 'confused',
      };
    case 'error':
      return {
        animation: 'frustrated',
        expression: 'frustrated',
        emote: 'error',
      };
    case 'paused':
      return {
        animation: 'tired',
        expression: 'tired',
        emote: 'coffee',
      };
    case 'offline':
      return {
        animation: hasWorkstation ? 'sitting' : 'standing',
        expression: 'offline',
        emote: 'offline',
      };
    case 'idle':
    default:
      return {
        animation: hasWorkstation ? 'sitting' : 'standing',
        expression: 'happy',
        emote: 'none',
      };
  }
}

export function getExpressionAndEmoteForAnimation(animation: CharacterAnimation): {
  expression: CharacterExpression;
  emote: CharacterEmote;
} {
  switch (animation) {
    case 'typing':
    case 'looking':
      return { expression: 'focused', emote: 'none' };
    case 'waving':
      return { expression: 'happy', emote: 'wave' };
    case 'laughing':
      return { expression: 'laughing', emote: 'laugh' };
    case 'celebrating':
      return { expression: 'celebrating', emote: 'celebrate' };
    case 'thinking':
      return { expression: 'thinking', emote: 'think' };
    case 'confused':
      return { expression: 'confused', emote: 'confused' };
    case 'frustrated':
      return { expression: 'frustrated', emote: 'error' };
    case 'tired':
      return { expression: 'tired', emote: 'none' };
    case 'break':
      return { expression: 'happy', emote: 'coffee' };
    case 'talking':
    case 'gesturing':
      return { expression: 'happy', emote: 'none' };
    default:
      return { expression: 'neutral', emote: 'none' };
  }
}
