import type { Agent, AgentStatus } from '../../agents/types';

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

export type HairStyle = 'quiff' | 'bob' | 'ponytail' | 'curly' | 'sidepart' | 'longwave';
export type OutfitStyle = 'blazer' | 'hoodie' | 'sweater' | 'vest';
export type BodyBuild = 'slim' | 'standard' | 'broad';
export type FacialHair = 'none' | 'stubble' | 'neat-beard';

export interface CharacterAppearanceProfile {
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  bodyBuild: BodyBuild;
  facialHair: FacialHair;
  topColor: string;
  accentColor: string; // tie / scarf / collar / inner shirt
  pantsColor: string;
  shoeColor: string;
  hasGlasses: boolean;
  hasLanyard: boolean;
}

/**
 * Curated semi-realistic profiles for Willow HQ staff.
 */
const PRESET_APPEARANCES: Record<string, CharacterAppearanceProfile> = {
  'agent-receptionist-01': {
    skinColor: '#F1C5A3',
    hairColor: '#4A2E1B',
    eyeColor: '#5B3A29',
    hairStyle: 'ponytail',
    outfitStyle: 'blazer',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#0F766E',
    accentColor: '#F59E0B',
    pantsColor: '#1E293B',
    shoeColor: '#2B2F36',
    hasGlasses: false,
    hasLanyard: true,
  },
  'agent-pa-01': {
    skinColor: '#F5CEB0',
    hairColor: '#231C18',
    eyeColor: '#3B6E8C',
    hairStyle: 'longwave',
    outfitStyle: 'blazer',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#312E81',
    accentColor: '#38BDF8',
    pantsColor: '#1E293B',
    shoeColor: '#1F242D',
    hasGlasses: true,
    hasLanyard: true,
  },
  'agent-hq-host-01': {
    skinColor: '#C98E67',
    hairColor: '#1D1816',
    eyeColor: '#4B3222',
    hairStyle: 'curly',
    outfitStyle: 'hoodie',
    bodyBuild: 'broad',
    facialHair: 'stubble',
    topColor: '#C2410C',
    accentColor: '#FEF3C7',
    pantsColor: '#334155',
    shoeColor: '#F1F5F9',
    hasGlasses: false,
    hasLanyard: true,
  },
  'agent-hq-host-02': {
    skinColor: '#EBC09E',
    hairColor: '#9A4D22',
    eyeColor: '#2E7D5B',
    hairStyle: 'bob',
    outfitStyle: 'sweater',
    bodyBuild: 'slim',
    facialHair: 'none',
    topColor: '#BE185D',
    accentColor: '#F8FAFC',
    pantsColor: '#334155',
    shoeColor: '#4A3628',
    hasGlasses: true,
    hasLanyard: true,
  },
  'agent-hq-host-03': {
    skinColor: '#E3B38E',
    hairColor: '#B88336',
    eyeColor: '#3B6E8C',
    hairStyle: 'sidepart',
    outfitStyle: 'vest',
    bodyBuild: 'standard',
    facialHair: 'neat-beard',
    topColor: '#166534',
    accentColor: '#F8FAFC',
    pantsColor: '#3F3F46',
    shoeColor: '#6E472B',
    hasGlasses: false,
    hasLanyard: true,
  },
};

const SKIN_PALETTE = ['#F5CEB0', '#EBC09E', '#D8A27A', '#BC815A', '#8F5B3C'];
const HAIR_PALETTE = ['#1F1916', '#4A2E1B', '#7C4826', '#A86E34', '#C99646', '#334155'];
const EYE_PALETTE = ['#4B3222', '#2E7D5B', '#3B6E8C', '#6B4C35', '#475569'];
const HAIR_STYLES: HairStyle[] = ['quiff', 'bob', 'ponytail', 'curly', 'sidepart', 'longwave'];
const OUTFIT_STYLES: OutfitStyle[] = ['blazer', 'hoodie', 'sweater', 'vest'];
const BODY_BUILDS: BodyBuild[] = ['slim', 'standard', 'broad'];
const TOP_PALETTE = ['#1D4ED8', '#5B21B6', '#0F766E', '#C2410C', '#BE185D', '#15803D', '#3730A3'];
const ACCENT_PALETTE = ['#F59E0B', '#38BDF8', '#F472B6', '#34D399', '#F8FAFC'];
const PANTS_PALETTE = ['#1E293B', '#334155', '#3F3F46', '#292524'];
const SHOE_PALETTE = ['#1E293B', '#5C3A21', '#E2E8F0', '#334155'];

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
 * a distinct semi-realistic stylized character profile from its stable agent ID.
 */
export function getAppearanceForAgent(agent: Pick<Agent, 'id' | 'departmentId'>): CharacterAppearanceProfile {
  const preset = PRESET_APPEARANCES[agent.id];
  if (preset) return preset;

  const h = hashString(agent.id);
  const hairStyle = HAIR_STYLES[(h >> 6) % HAIR_STYLES.length];
  const canHaveBeard = hairStyle === 'quiff' || hairStyle === 'sidepart' || hairStyle === 'curly';
  const facialHair: FacialHair =
    canHaveBeard && (h >> 19) % 3 === 0
      ? (h >> 21) % 2 === 0
        ? 'stubble'
        : 'neat-beard'
      : 'none';

  return {
    skinColor: SKIN_PALETTE[h % SKIN_PALETTE.length],
    hairColor: HAIR_PALETTE[(h >> 3) % HAIR_PALETTE.length],
    eyeColor: EYE_PALETTE[(h >> 5) % EYE_PALETTE.length],
    hairStyle,
    outfitStyle: OUTFIT_STYLES[(h >> 9) % OUTFIT_STYLES.length],
    bodyBuild: BODY_BUILDS[(h >> 11) % BODY_BUILDS.length],
    facialHair,
    topColor: TOP_PALETTE[(h >> 12) % TOP_PALETTE.length],
    accentColor: ACCENT_PALETTE[(h >> 15) % ACCENT_PALETTE.length],
    pantsColor: PANTS_PALETTE[(h >> 18) % PANTS_PALETTE.length],
    shoeColor: SHOE_PALETTE[(h >> 20) % SHOE_PALETTE.length],
    hasGlasses: (h >> 22) % 3 === 0,
    hasLanyard: true,
  };
}

export const CEO_PLAYER_APPEARANCE: CharacterAppearanceProfile = {
  skinColor: '#F0C4A2',
  hairColor: '#251F1C',
  eyeColor: '#3B5978',
  hairStyle: 'quiff',
  outfitStyle: 'blazer',
  bodyBuild: 'standard',
  facialHair: 'stubble',
  topColor: '#1E3A5F',
  accentColor: '#D97706',
  pantsColor: '#1E293B',
  shoeColor: '#6B4226',
  hasGlasses: false,
  hasLanyard: false,
};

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
        animation: hasWorkstation ? 'sitting' : 'standing',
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
