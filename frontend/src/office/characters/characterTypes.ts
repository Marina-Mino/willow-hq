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

export type HairStyle = 'quiff' | 'bob' | 'ponytail' | 'curly' | 'sidepart';
export type OutfitStyle = 'blazer' | 'hoodie' | 'sweater' | 'vest';

export interface CharacterAppearanceProfile {
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  topColor: string;
  accentColor: string; // tie / scarf / lanyard / inner shirt
  pantsColor: string;
  shoeColor: string;
  hasGlasses: boolean;
}

/**
 * Curated appearance profiles for known HQ staff.
 */
const PRESET_APPEARANCES: Record<string, CharacterAppearanceProfile> = {
  'agent-receptionist-01': {
    skinColor: '#F5C9A6',
    hairColor: '#5C3A21',
    hairStyle: 'ponytail',
    outfitStyle: 'blazer',
    topColor: '#0F766E',
    accentColor: '#FBBF24',
    pantsColor: '#1E293B',
    shoeColor: '#334155',
    hasGlasses: false,
  },
  'agent-pa-01': {
    skinColor: '#FAD7BA',
    hairColor: '#2B2118',
    hairStyle: 'bob',
    outfitStyle: 'blazer',
    topColor: '#3730A3',
    accentColor: '#38BDF8',
    pantsColor: '#1E293B',
    shoeColor: '#1F2937',
    hasGlasses: true,
  },
  'agent-hq-host-01': {
    skinColor: '#D69E76',
    hairColor: '#1F1A17',
    hairStyle: 'curly',
    outfitStyle: 'hoodie',
    topColor: '#EA580C',
    accentColor: '#FEF3C7',
    pantsColor: '#334155',
    shoeColor: '#F8FAFC',
    hasGlasses: false,
  },
  'agent-hq-host-02': {
    skinColor: '#F2C5A2',
    hairColor: '#D97706',
    hairStyle: 'sidepart',
    outfitStyle: 'sweater',
    topColor: '#DB2777',
    accentColor: '#FDE68A',
    pantsColor: '#334155',
    shoeColor: '#475569',
    hasGlasses: true,
  },
  'agent-hq-host-03': {
    skinColor: '#E8B894',
    hairColor: '#F4C430',
    hairStyle: 'quiff',
    outfitStyle: 'vest',
    topColor: '#15803D',
    accentColor: '#F8FAFC',
    pantsColor: '#475569',
    shoeColor: '#7C5134',
    hasGlasses: false,
  },
};

const SKIN_PALETTE = ['#FAD7BA', '#F2C5A2', '#E2AE86', '#C98E66', '#9B6543'];
const HAIR_PALETTE = ['#261C15', '#5C3A21', '#8C522B', '#D97706', '#F4C430', '#334155'];
const HAIR_STYLES: HairStyle[] = ['quiff', 'bob', 'ponytail', 'curly', 'sidepart'];
const OUTFIT_STYLES: OutfitStyle[] = ['blazer', 'hoodie', 'sweater', 'vest'];
const TOP_PALETTE = ['#2563EB', '#7C3AED', '#0D9488', '#EA580C', '#DB2777', '#059669', '#4F46E5'];
const ACCENT_PALETTE = ['#FBBF24', '#38BDF8', '#F472B6', '#34D399', '#F8FAFC'];
const PANTS_PALETTE = ['#1E293B', '#334155', '#3F3F46', '#475569'];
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
 * Reusable appearance generator ("Lively Agent Package").
 * Any future Hermes, Gemini, OpenRouter, or Python agent automatically receives
 * a distinct, deterministic, stylized character appearance based on its stable agent ID.
 */
export function getAppearanceForAgent(agent: Pick<Agent, 'id' | 'departmentId'>): CharacterAppearanceProfile {
  const preset = PRESET_APPEARANCES[agent.id];
  if (preset) return preset;

  const h = hashString(agent.id);
  return {
    skinColor: SKIN_PALETTE[h % SKIN_PALETTE.length],
    hairColor: HAIR_PALETTE[(h >> 3) % HAIR_PALETTE.length],
    hairStyle: HAIR_STYLES[(h >> 6) % HAIR_STYLES.length],
    outfitStyle: OUTFIT_STYLES[(h >> 9) % OUTFIT_STYLES.length],
    topColor: TOP_PALETTE[(h >> 12) % TOP_PALETTE.length],
    accentColor: ACCENT_PALETTE[(h >> 15) % ACCENT_PALETTE.length],
    pantsColor: PANTS_PALETTE[(h >> 18) % PANTS_PALETTE.length],
    shoeColor: SHOE_PALETTE[(h >> 20) % SHOE_PALETTE.length],
    hasGlasses: (h >> 22) % 3 === 0,
  };
}

export const CEO_PLAYER_APPEARANCE: CharacterAppearanceProfile = {
  skinColor: '#F7CEAE',
  hairColor: '#2B2523',
  hairStyle: 'quiff',
  outfitStyle: 'blazer',
  topColor: '#0369A1',
  accentColor: '#F59E0B',
  pantsColor: '#1E293B',
  shoeColor: '#7C5134',
  hasGlasses: false,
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
