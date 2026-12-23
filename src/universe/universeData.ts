import type { WorldId } from '../types';

export type GameplayCategory = 'adventure' | 'quiz' | 'decision' | 'puzzle' | 'daily';

export type VibeyAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'sit'
  | 'interact';

export interface WorldCollider {
  id: string;
  type: 'box' | 'cylinder';
  x: number;
  z: number;
  /** Half-width (box) or radius (cylinder) */
  rx: number;
  /** Half-depth (box) or radius (cylinder) */
  rz: number;
  /** Optional walkable top surface height (for platforms/steps) */
  topY?: number;
  height: number;
}

export interface WorldPortal {
  id: string;
  targetWorld: WorldId;
  x: number;
  z: number;
  labelEn: string;
  labelMl: string;
  color: string;
}

export interface MissionOption {
  id: string;
  labelEn: string;
  labelMl: string;
  isCorrect: boolean;
  explanationEn: string;
  explanationMl: string;
}

export interface PuzzleStep {
  id: string;
  labelEn: string;
  labelMl: string;
}

export interface WorldMission {
  id: string;
  worldId: WorldId;
  category: GameplayCategory;
  /** 3D coordinate in the world where the interactive object/NPC stands */
  position: [number, number, number];
  objectType: 'crystal' | 'wallet' | 'npc' | 'terminal' | 'book' | 'scales' | 'lantern';
  titleEn: string;
  titleMl: string;
  npcOrObjectEn: string;
  npcOrObjectMl: string;
  promptEn: string;
  promptMl: string;
  hintEn: string;
  hintMl: string;
  xpReward: number;
  /** Used for quiz, decision, adventure-discovery, or daily challenges */
  options?: MissionOption[];
  /** Used for logic & observation puzzles: player must select steps in correct order */
  puzzleSequence?: {
    instructionEn: string;
    instructionMl: string;
    steps: PuzzleStep[];
    correctOrder: string[];
    successEn: string;
    successMl: string;
  };
}

export interface UniverseWorldDef {
  id: WorldId;
  numberLabel: string;
  titleEn: string;
  titleMl: string;
  subtitleEn: string;
  subtitleMl: string;
  loreEn: string;
  loreMl: string;
  unlockXp: number;
  spawn: [number, number, number];
  boundsRadius: number;
  atmosphere: {
    skyTop: string;
    skyBottom: string;
    fogColor: string;
    fogNear: number;
    fogFar: number;
    groundColor: string;
    accentColor: string;
    ambientColor: string;
    ambientIntensity: number;
    sunColor: string;
    sunIntensity: number;
    isNight: boolean;
  };
  colliders: WorldCollider[];
  portals: WorldPortal[];
}

export interface UniverseBadge {
  id: string;
  titleEn: string;
  titleMl: string;
  descEn: string;
  descMl: string;
  color: string;
}

export const WORLD_ORDER: WorldId[] = [
  'digital',
  'humanity',
  'lifestyle',
  'knowledge',
  'relationship',
];

export const UNIVERSE_WORLDS: Record<WorldId, UniverseWorldDef> = {
  digital: {
    id: 'digital',
    numberLabel: 'WORLD 01',
    titleEn: 'Digital Dimension',
    titleMl: 'ഡിജിറ്റൽ ഡൈമെൻഷൻ',
    subtitleEn: 'Neon Cyber Plaza & Honest Tech',
    subtitleMl: 'നിയോൺ സൈബർ നഗരം',
    loreEn:
      'A glowing cyber-city of holographic towers, data bridges, and digital responsibility puzzles.',
    loreMl:
      'പ്രകാശിക്കുന്ന ഹോളോഗ്രാഫിക് ടവറുകളും ഡിജിറ്റൽ ഉത്തരവാദിത്ത പസിലുകളും നിറഞ്ഞ സൈബർ ലോകം.',
    unlockXp: 0,
    spawn: [0, 0, 14],
    boundsRadius: 34,
    atmosphere: {
      skyTop: '#081229',
      skyBottom: '#162f59',
      fogColor: '#0e1d3b',
      fogNear: 24,
      fogFar: 75,
      groundColor: '#111b33',
      accentColor: '#38bdf8',
      ambientColor: '#93c5fd',
      ambientIntensity: 0.75,
      sunColor: '#e0f2fe',
      sunIntensity: 1.35,
      isNight: true,
    },
    colliders: [
      { id: 'd_tower_nw', type: 'box', x: -14, z: -12, rx: 3.2, rz: 3.2, height: 14 },
      { id: 'd_tower_ne', type: 'box', x: 14, z: -12, rx: 3.2, rz: 3.2, height: 16 },
      { id: 'd_holo_center', type: 'cylinder', x: 0, z: -4, rx: 2.3, rz: 2.3, height: 6 },
      { id: 'd_bench_e', type: 'box', x: 10, z: 4, rx: 1.8, rz: 0.9, height: 1.1 },
      { id: 'd_gate_w', type: 'box', x: -13, z: 5, rx: 2.0, rz: 2.0, height: 4.5 },
      { id: 'd_deck_n', type: 'box', x: 0, z: -18, rx: 6, rz: 3.5, topY: 1.2, height: 1.2 },
    ],
    portals: [
      {
        id: 'portal_to_humanity',
        targetWorld: 'humanity',
        x: 20,
        z: 0,
        labelEn: 'Portal → Humanity World',
        labelMl: 'പോർട്ടൽ → ഹ്യൂമാനിറ്റി വേൾഡ്',
        color: '#fbbf24',
      },
      {
        id: 'portal_to_knowledge',
        targetWorld: 'knowledge',
        x: -20,
        z: 0,
        labelEn: 'Portal → Knowledge Kingdom',
        labelMl: 'പോർട്ടൽ → നോളജ് കിംഗ്ഡം',
        color: '#34d399',
      },
    ],
  },
  humanity: {
    id: 'humanity',
    numberLabel: 'WORLD 02',
    titleEn: 'Humanity World',
    titleMl: 'ഹ്യൂമാനിറ്റി വേൾഡ്',
    subtitleEn: 'Sunlit Gardens, Homes & Kindness',
    subtitleMl: 'സ്നേഹത്തിന്റെയും കരുണയുടെയും പൂന്തോട്ടം',
    loreEn:
      'A warm living village with gardens, cottages, a central fountain, and everyday choices of honesty and empathy.',
    loreMl:
      'പൂന്തോട്ടങ്ങളും വീടുകളും കരുണയുടെയും സത്യസന്ധതയുടെയും പാഠങ്ങളും നിറഞ്ഞ മനോഹര ഗ്രാമം.',
    unlockXp: 40,
    spawn: [0, 0, 15],
    boundsRadius: 34,
    atmosphere: {
      skyTop: '#60a5fa',
      skyBottom: '#fef3c7',
      fogColor: '#fde68a',
      fogNear: 30,
      fogFar: 82,
      groundColor: '#76b96a',
      accentColor: '#f59e0b',
      ambientColor: '#fffbeb',
      ambientIntensity: 0.85,
      sunColor: '#fff7ed',
      sunIntensity: 1.65,
      isNight: false,
    },
    colliders: [
      { id: 'h_fountain', type: 'cylinder', x: 0, z: 0, rx: 2.8, rz: 2.8, height: 2.5 },
      { id: 'h_home_w', type: 'box', x: -15, z: -8, rx: 4.0, rz: 3.5, height: 6 },
      { id: 'h_home_e', type: 'box', x: 15, z: -9, rx: 4.0, rz: 3.5, height: 6 },
      { id: 'h_tree_1', type: 'cylinder', x: -9, z: 9, rx: 1.1, rz: 1.1, height: 6 },
      { id: 'h_tree_2', type: 'cylinder', x: 11, z: 10, rx: 1.1, rz: 1.1, height: 6 },
      { id: 'h_gazebo_n', type: 'cylinder', x: 0, z: -17, rx: 3.2, rz: 3.2, height: 5 },
    ],
    portals: [
      {
        id: 'portal_to_digital',
        targetWorld: 'digital',
        x: -21,
        z: 0,
        labelEn: 'Portal → Digital Dimension',
        labelMl: 'പോർട്ടൽ → ഡിജിറ്റൽ ഡൈമെൻഷൻ',
        color: '#38bdf8',
      },
      {
        id: 'portal_to_lifestyle',
        targetWorld: 'lifestyle',
        x: 21,
        z: 0,
        labelEn: 'Portal → Lifestyle Galaxy',
        labelMl: 'പോർട്ടൽ → ലൈഫ്സ്റ്റൈൽ ഗാലക്സി',
        color: '#e879f9',
      },
    ],
  },
  lifestyle: {
    id: 'lifestyle',
    numberLabel: 'WORLD 03',
    titleEn: 'Lifestyle Galaxy',
    titleMl: 'ലൈഫ്സ്റ്റൈൽ ഗാലക്സി',
    subtitleEn: 'Cosmic Bazaar & Mindful Living',
    subtitleMl: 'ബഹിരാകാശ മാർക്കറ്റും മിതത്വവും',
    loreEn:
      'A starlit orbital promenade of market stalls, fair scales, and mindful everyday decisions.',
    loreMl:
      'നക്ഷത്രങ്ങൾ തിളങ്ങുന്ന മാർക്കറ്റും നീതിപൂർവ്വമായ ഇടപാടുകളും നിറഞ്ഞ ഗാലക്സി.',
    unlockXp: 90,
    spawn: [0, 0, 15],
    boundsRadius: 34,
    atmosphere: {
      skyTop: '#1e1038',
      skyBottom: '#4c1d95',
      fogColor: '#2e1065',
      fogNear: 26,
      fogFar: 78,
      groundColor: '#2b1c4d',
      accentColor: '#f472b6',
      ambientColor: '#f5d0fe',
      ambientIntensity: 0.8,
      sunColor: '#fae8ff',
      sunIntensity: 1.4,
      isNight: true,
    },
    colliders: [
      { id: 'l_stall_nw', type: 'box', x: -12, z: -8, rx: 3.2, rz: 2.2, height: 4 },
      { id: 'l_stall_ne', type: 'box', x: 12, z: -8, rx: 3.2, rz: 2.2, height: 4 },
      { id: 'l_stall_sw', type: 'box', x: -12, z: 6, rx: 3.2, rz: 2.2, height: 4 },
      { id: 'l_arch_center', type: 'cylinder', x: 0, z: -2, rx: 2.2, rz: 2.2, height: 6 },
      { id: 'l_stage_n', type: 'box', x: 0, z: -17, rx: 5.5, rz: 3.5, topY: 1.1, height: 1.1 },
    ],
    portals: [
      {
        id: 'portal_to_humanity_from_l',
        targetWorld: 'humanity',
        x: -21,
        z: 0,
        labelEn: 'Portal → Humanity World',
        labelMl: 'പോർട്ടൽ → ഹ്യൂമാനിറ്റി വേൾഡ്',
        color: '#fbbf24',
      },
      {
        id: 'portal_to_knowledge_from_l',
        targetWorld: 'knowledge',
        x: 21,
        z: 0,
        labelEn: 'Portal → Knowledge Kingdom',
        labelMl: 'പോർട്ടൽ → നോളജ് കിംഗ്ഡം',
        color: '#34d399',
      },
    ],
  },
  knowledge: {
    id: 'knowledge',
    numberLabel: 'WORLD 04',
    titleEn: 'Knowledge Kingdom',
    titleMl: 'നോളജ് കിംഗ്ഡം',
    subtitleEn: 'Grand Libraries & Timeless Wisdom',
    subtitleMl: 'അറിവിന്റെ മഹാ ഗ്രന്ഥശാല',
    loreEn:
      'Peaceful arched sandstone libraries, reflection pools, and scholarly stations dedicated to authentic learning.',
    loreMl:
      'ശാന്തമായ വായനശാലകളും ചിന്താ വേദികളും ആധികാരിക ഇസ്‌ലാമിക അറിവുകളും നിറഞ്ഞ രാജ്യം.',
    unlockXp: 150,
    spawn: [0, 0, 15],
    boundsRadius: 34,
    atmosphere: {
      skyTop: '#064e3b',
      skyBottom: '#fde68a',
      fogColor: '#d1fae5',
      fogNear: 30,
      fogFar: 82,
      groundColor: '#e7d5b5',
      accentColor: '#10b981',
      ambientColor: '#ecfdf5',
      ambientIntensity: 0.9,
      sunColor: '#fffbeb',
      sunIntensity: 1.55,
      isNight: false,
    },
    colliders: [
      { id: 'k_library_n', type: 'box', x: 0, z: -15, rx: 8.5, rz: 4.5, height: 9 },
      { id: 'k_pillar_w', type: 'cylinder', x: -12, z: -4, rx: 1.5, rz: 1.5, height: 7 },
      { id: 'k_pillar_e', type: 'cylinder', x: 12, z: -4, rx: 1.5, rz: 1.5, height: 7 },
      { id: 'k_pool_center', type: 'box', x: 0, z: 2, rx: 3.4, rz: 2.4, height: 0.5 },
      { id: 'k_shelf_w', type: 'box', x: -14, z: 8, rx: 2.8, rz: 1.4, height: 4 },
    ],
    portals: [
      {
        id: 'portal_to_lifestyle_from_k',
        targetWorld: 'lifestyle',
        x: -21,
        z: 0,
        labelEn: 'Portal → Lifestyle Galaxy',
        labelMl: 'പോർട്ടൽ → ലൈഫ്സ്റ്റൈൽ ഗാലക്സി',
        color: '#e879f9',
      },
      {
        id: 'portal_to_relationship_from_k',
        targetWorld: 'relationship',
        x: 21,
        z: 0,
        labelEn: 'Portal → Relationship Realm',
        labelMl: 'പോർട്ടൽ → റിലേഷൻഷിപ്പ് റെം',
        color: '#fb7185',
      },
    ],
  },
  relationship: {
    id: 'relationship',
    numberLabel: 'WORLD 05',
    titleEn: 'Relationship Realm',
    titleMl: 'റിലേഷൻഷിപ്പ് റെം',
    subtitleEn: 'Lantern Courtyards, Family & Harmony',
    subtitleMl: 'കുടുംബബന്ധങ്ങളുടെയും സൗഹൃദത്തിന്റെയും ലോകം',
    loreEn:
      'A serene lantern-lit community garden of family homes, bridges, and missions on respect, friendship, and peace.',
    loreMl:
      'റാന്തൽ വിളക്കുകൾ പ്രകാശിക്കുന്ന ഉദ്യാനവും മാതാപിതാക്കളോടും കൂട്ടുകാരോടുമുള്ള സ്നേഹത്തിന്റെ പാഠങ്ങളും.',
    unlockXp: 210,
    spawn: [0, 0, 15],
    boundsRadius: 34,
    atmosphere: {
      skyTop: '#31102f',
      skyBottom: '#fb923c',
      fogColor: '#7c2d12',
      fogNear: 28,
      fogFar: 80,
      groundColor: '#4e7c59',
      accentColor: '#fb7185',
      ambientColor: '#ffedd5',
      ambientIntensity: 0.85,
      sunColor: '#fed7aa',
      sunIntensity: 1.45,
      isNight: true,
    },
    colliders: [
      { id: 'r_porch_n', type: 'box', x: 0, z: -15, rx: 6.5, rz: 3.8, height: 6 },
      { id: 'r_gazebo_w', type: 'cylinder', x: -13, z: -4, rx: 2.8, rz: 2.8, height: 5 },
      { id: 'r_gazebo_e', type: 'cylinder', x: 13, z: -4, rx: 2.8, rz: 2.8, height: 5 },
      { id: 'r_lantern_sw', type: 'cylinder', x: -9, z: 8, rx: 1.0, rz: 1.0, height: 4 },
      { id: 'r_lantern_se', type: 'cylinder', x: 9, z: 8, rx: 1.0, rz: 1.0, height: 4 },
    ],
    portals: [
      {
        id: 'portal_to_knowledge_from_r',
        targetWorld: 'knowledge',
        x: -21,
        z: 0,
        labelEn: 'Portal → Knowledge Kingdom',
        labelMl: 'പോർട്ടൽ → നോളജ് കിംഗ്ഡം',
        color: '#34d399',
      },
      {
        id: 'portal_to_digital_from_r',
        targetWorld: 'digital',
        x: 21,
        z: 0,
        labelEn: 'Portal → Digital Dimension',
        labelMl: 'പോർട്ടൽ → ഡിജിറ്റൽ ഡൈമെൻഷൻ',
        color: '#38bdf8',
      },
    ],
  },
};

export const WORLD_MISSIONS: WorldMission[] = [
  // WORLD 01: DIGITAL DIMENSION
  {
    id: 'm_digital_phone',
    worldId: 'digital',
    category: 'decision',
    position: [10, 0, 6.2],
    objectType: 'wallet',
    titleEn: 'Lost Device at Neon Bench',
    titleMl: 'സൈബർ ബെഞ്ചിലെ നഷ്ടപ്പെട്ട ഫോൺ',
    npcOrObjectEn: 'Unlocked Smartphone',
    npcOrObjectMl: 'ലോക്കില്ലാത്ത സ്മാർട്ട്ഫോൺ',
    promptEn:
      'VIBEY found an unlocked smartphone glowing on the neon bench. Nobody is watching. What should VIBEY do?',
    promptMl:
      'നിയോൺ ബെഞ്ചിൽ ആരുടെയോ ഫോൺ മറന്നുവെച്ചിരിക്കുന്നു! ആരും കാണുന്നില്ല. വൈബി എന്താണ് ചെയ്യേണ്ടത്?',
    hintEn: 'True integrity means respecting privacy even when nobody sees you.',
    hintMl: 'ആരും കാണാത്തപ്പോഴും മറ്റുള്ളവരുടെ സ്വകാര്യതയെ മാനിക്കുന്നതാണ് യഥാർത്ഥ സത്യസന്ധത.',
    xpReward: 25,
    options: [
      {
        id: 'return',
        labelEn: 'Do not read private messages; hand it to the Digital Lost & Found desk',
        labelMl: 'സ്വകാര്യ വിവരങ്ങൾ നോക്കാതെ നഷ്ടപ്പെട്ട വസ്തുക്കൾ ഏൽപ്പിക്കുന്ന കേന്ദ്രത്തിൽ നൽകുക',
        isCorrect: true,
        explanationEn:
          'MashaAllah! Guarding someone’s privacy and returning lost property builds trust and honesty.',
        explanationMl:
          'മാഷാ അല്ലാഹ്! മറ്റുള്ളവരുടെ സ്വകാര്യത സംരക്ഷിക്കുകയും വസ്തു തിരികെ നൽകുകയും ചെയ്യുന്നത് ഉത്തമ സ്വഭാവമാണ്.',
      },
      {
        id: 'browse',
        labelEn: 'Open their photos and messages just out of curiosity',
        labelMl: 'കൗതുകം കൊണ്ട് അവരുടെ മെസ്സേജുകളും ഫോട്ടോകളും തുറന്നു നോക്കുക',
        isCorrect: false,
        explanationEn:
          'Snooping into private affairs harms trust. In Islam, respecting privacy (not spying) is an important value.',
        explanationMl:
          'മറ്റുള്ളവരുടെ സ്വകാര്യ വിവരങ്ങൾ ഒളിഞ്ഞുനോക്കുന്നത് ശരിയല്ല. സ്വകാര്യതയെ മാനിക്കുകയാണ് വേണ്ടത്.',
      },
    ],
  },
  {
    id: 'm_digital_puzzle',
    worldId: 'digital',
    category: 'puzzle',
    position: [-8, 0, -4],
    objectType: 'terminal',
    titleEn: 'Cyber Security Sequence',
    titleMl: 'സൈബർ ലോജിക് പസിൽ',
    npcOrObjectEn: 'Holographic Logic Node',
    npcOrObjectMl: 'ഹോളോഗ്രാഫിക് ലോജിക് നോഡ്',
    promptEn: 'Align the cyber shield steps in the safest logical order before sharing a post online!',
    promptMl: 'ഒരു വാർത്ത ഓൺലൈനിൽ പങ്കുവെക്കുന്നതിന് മുമ്പ് ശരിയായ ക്രമത്തിൽ ചിന്തിക്കൂ!',
    hintEn: 'Verify first, pause to think of kindness, then share only if helpful.',
    hintMl: 'ആദ്യം സത്യം പരിശോധിക്കുക, പിന്നീട് ദയയോടെ ചിന്തിക്കുക, ഉപകാരപ്രദമാണെങ്കിൽ മാത്രം പങ്കുവെക്കുക.',
    xpReward: 25,
    puzzleSequence: {
      instructionEn: 'Tap the 3 cyber steps in the right order (1 → 2 → 3):',
      instructionMl: 'ശരിയായ ക്രമത്തിൽ (1 → 2 → 3) തിരഞ്ഞെടുക്കൂ:',
      steps: [
        { id: 'share', labelEn: 'Share only if helpful & true', labelMl: 'ഉപകാരപ്രദവും സത്യവുമാണെങ്കിൽ മാത്രം പങ്കുവെക്കുക' },
        { id: 'verify', labelEn: 'Verify the source & facts', labelMl: 'സ്രോതസ്സും സത്യവും പരിശോധിക്കുക' },
        { id: 'kind', labelEn: 'Check if words are kind & respectful', labelMl: 'വാക്കുകൾ സ്നേഹവും മാന്യവുമാണോ എന്ന് നോക്കുക' },
      ],
      correctOrder: ['verify', 'kind', 'share'],
      successEn: 'Awesome logic! Verifying facts first prevents rumors and protects community peace.',
      successMl: 'മികച്ച ബുദ്ധി! സത്യം ഉറപ്പുവരുത്തി മാത്രം പങ്കുവെക്കുന്നത് വ്യാജവാർത്തകൾ തടയും.',
    },
  },
  {
    id: 'm_digital_shard',
    worldId: 'digital',
    category: 'adventure',
    position: [0, 1.2, -18],
    objectType: 'crystal',
    titleEn: 'Summit Cyber Beacon',
    titleMl: 'സൈബർ ഡെക്ക് ബീക്കൺ',
    npcOrObjectEn: 'Floating Data Crystal',
    npcOrObjectMl: 'ഫ്ലോട്ടിംഗ് ഡാറ്റ ക്രിസ്റ്റൽ',
    promptEn:
      'You jumped onto the elevated North Cyber Deck and discovered the Horizon Crystal! Why should we use technology mindfully?',
    promptMl:
      'നിങ്ങൾ ഉയർന്ന സൈബർ ഡെക്കിൽ എത്തി ഹൊറൈസൺ ക്രിസ്റ്റൽ കണ്ടെത്തി! സാങ്കേതികവിദ്യ നാം എങ്ങനെ ഉപയോഗിക്കണം?',
    hintEn: 'Technology is a tool to learn, help others, and manage time wisely.',
    hintMl: 'പഠിക്കാനും മറ്റുള്ളവരെ സഹായിക്കാനും സമയം നല്ല രീതിയിൽ വിനിയോഗിക്കാനും ഉപയോഗിക്കണം.',
    xpReward: 25,
    options: [
      {
        id: 'balanced',
        labelEn: 'Use screens for learning & goodness, with healthy breaks for family and rest',
        labelMl: 'പഠനത്തിനും നന്മയ്ക്കും ഉപയോഗിക്കുക, ഒപ്പം കുടുംബത്തിനും വിശ്രമത്തിനും സമയം നൽകുക',
        isCorrect: true,
        explanationEn: 'Spot on! Balance turns technology into a blessing instead of a distraction.',
        explanationMl: 'ശരിയാണ്! മിതത്വവും ബാലൻസും ടെക്നോളജിയെ വലിയ അനുഗ്രഹമാക്കുന്നു.',
      },
      {
        id: 'endless',
        labelEn: 'Scroll nonstop late into the night without resting',
        labelMl: 'രാത്രി വൈകും വരെ ഉറങ്ങാതെ സ്ക്രീൻ നോക്കിയിരിക്കുക',
        isCorrect: false,
        explanationEn: 'Endless scrolling tires our body and mind. Healthy boundaries protect our well-being!',
        explanationMl: 'നിയന്ത്രണമില്ലാത്ത സ്ക്രീൻ ഉപയോഗം ആരോഗ്യത്തെയും മനസ്സിനെ ക്ഷീണിപ്പിക്കും.',
      },
    ],
  },
  {
    id: 'm_digital_quiz',
    worldId: 'digital',
    category: 'quiz',
    position: [-6, 0, 8],
    objectType: 'terminal',
    titleEn: 'Truth Check Relay',
    titleMl: 'സത്യാവസ്ഥ പരിശോധന ക്വിസ്',
    npcOrObjectEn: 'Fact-Check Kiosk',
    npcOrObjectMl: 'ഫാക്ട്-ചെക്ക് കിയോസ്ക്',
    promptEn: 'You receive a sensational message in a group chat without any trusted source. What is the wise step?',
    promptMl: 'ഉറപ്പില്ലാത്ത ഒരു വാർത്ത ഗ്രൂപ്പിൽ ലഭിച്ചാൽ എന്താണ് ശരിയായ രീതി?',
    hintEn: 'Never forward unverified news.',
    hintMl: 'സത്യം ഉറപ്പുവരുത്താതെ ഒരു വാർത്തയും ഫോർവേഡ് ചെയ്യരുത്.',
    xpReward: 20,
    options: [
      {
        id: 'check',
        labelEn: 'Verify from reliable sources before believing or forwarding',
        labelMl: 'വിശ്വസനീയമായ സ്രോതസ്സിൽ നിന്ന് ഉറപ്പുവരുത്താതെ പങ്കുവെക്കാതിരിക്കുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! The Qur’an teaches us to verify news carefully so we never harm anyone.',
        explanationMl: 'മാഷാ അല്ലാഹ്! വാർത്തകൾ സൂക്ഷ്മമായി പരിശോധിക്കാൻ ഖുർആൻ നമ്മോട് പഠിപ്പിക്കുന്നു.',
      },
      {
        id: 'forward',
        labelEn: 'Forward it immediately to everyone',
        labelMl: 'ഉടൻ തന്നെ എല്ലാവർക്കും ഫോർവേഡ് ചെയ്യുക',
        isCorrect: false,
        explanationEn: 'Spreading unverified claims can cause confusion and hurt innocent people.',
        explanationMl: 'സത്യമറിയാതെ പങ്കുവെക്കുന്നത് വലിയ തെറ്റിദ്ധാരണകൾക്ക് കാരണമാകും.',
      },
    ],
  },
  {
    id: 'm_digital_kindness',
    worldId: 'digital',
    category: 'decision',
    position: [8, 0, -8],
    objectType: 'npc',
    titleEn: 'Kind Comments Online',
    titleMl: 'ഓൺലൈൻ മര്യാദയും സ്നേഹവും',
    npcOrObjectEn: 'Digital Citizen Bot',
    npcOrObjectMl: 'ഡിജിറ്റൽ കൂട്ടുകാരൻ',
    promptEn: 'Someone is being teased with mean comments under a student’s creative video. What should VIBEY do?',
    promptMl: 'ഒരു വിദ്യാർത്ഥിയുടെ വീഡിയോയ്ക്ക് താഴെ ചിലർ പരിഹസിക്കുന്ന കമന്റുകൾ ഇടുന്നു. വൈബി എന്തു ചെയ്യും?',
    hintEn: 'Speak kindly or stay encouraging instead of joining mockery.',
    hintMl: 'പരിഹാസത്തിൽ പങ്കുചേരാതെ നല്ല വാക്കുകൾ പറഞ്ഞ് പ്രോത്സാഹിപ്പിക്കുക.',
    xpReward: 25,
    options: [
      {
        id: 'encourage',
        labelEn: 'Leave a kind, encouraging comment and refuse to join teasing',
        labelMl: 'പരിഹസിക്കാതെ സ്നേഹത്തോടെ പ്രോത്സാഹിപ്പിക്കുന്ന നല്ല വാക്കുകൾ എഴുതുക',
        isCorrect: true,
        explanationEn: 'Awesome! A single encouraging word protects dignity and spreads positivity online.',
        explanationMl: 'അടിപൊളി! നല്ല വാക്കുകൾ മറ്റുള്ളവരുടെ ആത്മവിശ്വാസം വളർത്തും.',
      },
      {
        id: 'laugh',
        labelEn: 'Add laughing emojis to join the crowd',
        labelMl: 'എല്ലാവരോടുമൊപ്പം ചിരിക്കുന്ന ഇമോജി ഇടുക',
        isCorrect: false,
        explanationEn: 'Mocking others—even online—hurts hearts. Kindness always comes first!',
        explanationMl: 'ഓൺലൈനിലായാലും മറ്റുള്ളവരെ കളിയാക്കുന്നത് ശരിയല്ല.',
      },
    ],
  },
  {
    id: 'm_digital_screen_puzzle',
    worldId: 'digital',
    category: 'puzzle',
    position: [-13, 0, -3],
    objectType: 'crystal',
    titleEn: 'Healthy Focus Routine',
    titleMl: 'ശ്രദ്ധയും സമയക്രമവും പസിൽ',
    npcOrObjectEn: 'Focus Core Node',
    npcOrObjectMl: 'ഫോക്കസ് നോഡ്',
    promptEn: 'Arrange the 3 steps of a balanced study & screen routine:',
    promptMl: 'പഠനവും സ്ക്രീൻ ഉപയോഗവും സന്തുലിതമാക്കാൻ 3 പടികൾ ക്രമീകരിക്കൂ:',
    hintEn: 'Start with Bismillah & study goal → Take an eye/movement break → Rest on time.',
    hintMl: 'ബിസ്മില്ലാഹ് പറഞ്ഞു പഠിക്കുക → ഇടവേള എടുക്കുക → സമയത്തിന് ഉറങ്ങുക.',
    xpReward: 25,
    puzzleSequence: {
      instructionEn: 'Arrange the 3 digital focus steps (1 → 2 → 3):',
      instructionMl: 'ക്രമത്തിൽ തിരഞ്ഞെടുക്കൂ (1 → 2 → 3):',
      steps: [
        { id: 'sleep', labelEn: 'Put screens away & rest on time', labelMl: 'സമയത്തിന് സ്ക്രീൻ മാറ്റിവെച്ച് ഉറങ്ങുക' },
        { id: 'study', labelEn: 'Start study with clear focus', labelMl: 'ലക്ഷ്യബോധത്തോടെ പഠനം തുടങ്ങുക' },
        { id: 'break', labelEn: 'Take a short walk & stretch break', labelMl: 'ചെറിയ ഇടവേള എടുത്ത് വിശ്രമിക്കുക' },
      ],
      correctOrder: ['study', 'break', 'sleep'],
      successEn: 'Focused and balanced! Managing time protects both learning and health.',
      successMl: 'ഗംഭീരം! കൃത്യമായ സമയക്രമം പഠനവും ആരോഗ്യവും മെച്ചപ്പെടുത്തും.',
    },
  },

  // WORLD 02: HUMANITY WORLD
  {
    id: 'm_humanity_wallet',
    worldId: 'humanity',
    category: 'decision',
    position: [4.5, 0, 5],
    objectType: 'wallet',
    titleEn: 'The Lost Wallet in the Park',
    titleMl: 'പാർക്കിലെ നഷ്ടപ്പെട്ട പേഴ്സ്',
    npcOrObjectEn: 'Leather Wallet on Path',
    npcOrObjectMl: 'വഴിയിൽ കിടന്ന പേഴ്സ്',
    promptEn:
      'VIBEY discovered a lost wallet lying beside the garden path with money and an ID card inside. What should VIBEY do?',
    promptMl:
      'പൂന്തോട്ടത്തിലെ വഴിയരികിൽ പണവും തിരിച്ചറിയൽ കാർഡുമുള്ള ഒരു പേഴ്സ് വീണുകിടക്കുന്നത് വൈബി കണ്ടു. എന്തു ചെയ്യണം?',
    hintEn: 'Honesty (Amanah) means returning what belongs to someone else.',
    hintMl: 'അമാനത്ത് (വിശ്വസ്തത) എന്നാൽ ഉടമസ്ഥന് അവരുടെ വസ്തു തിരികെ ഏൽപ്പിക്കുക എന്നതാണ്.',
    xpReward: 30,
    options: [
      {
        id: 'honest',
        labelEn: 'Keep it safe and return it to the rightful owner using the ID card',
        labelMl: 'സുരക്ഷിതമായി സൂക്ഷിച്ച് കാർഡിലെ വിലാസം നോക്കി ഉടമസ്ഥന് തിരികെ നൽകുക',
        isCorrect: true,
        explanationEn:
          'Beautiful honesty! Returning lost items protects people from distress and fills the community with trust.',
        explanationMl:
          'അത്യുത്തമം! നഷ്ടപ്പെട്ട വസ്തു തിരികെ നൽകുന്നത് സമൂഹത്തിൽ വിശ്വാസവും സന്തോഷവും വളർത്തും.',
      },
      {
        id: 'keep',
        labelEn: 'Keep the cash because you found it first',
        labelMl: 'ആദ്യം കണ്ടത് നമ്മളായതുകൊണ്ട് പണം സ്വന്തമാക്കുക',
        isCorrect: false,
        explanationEn:
          'Finding something does not make it ours. True character is returning it safely to its owner!',
        explanationMl: 'വഴിയിൽ നിന്ന് കിട്ടുന്നത് നമ്മുടേതാകില്ല; ഉടമസ്ഥന് തിരികെ നൽകുന്നതാണ് സത്യസന്ധത.',
      },
    ],
  },
  {
    id: 'm_humanity_elder',
    worldId: 'humanity',
    category: 'adventure',
    position: [-9, 0, -5],
    objectType: 'npc',
    titleEn: 'Neighbor Care Mission',
    titleMl: 'അയൽക്കാരനെ സഹായിക്കാം',
    npcOrObjectEn: 'Village Elder Helper',
    npcOrObjectMl: 'ഗ്രാമത്തിലെ മുതിർന്ന അയൽക്കാരൻ',
    promptEn:
      'An elderly neighbor is carrying heavy groceries up to the cottage porch. What reflects the best human values?',
    promptMl:
      'പ്രായമായ ഒരു അയൽക്കാരൻ ഭാരമുള്ള സഞ്ചി എടുത്ത് നടക്കാൻ പ്രയാസപ്പെടുന്നു. എന്താണ് നല്ല സ്വഭാവം?',
    hintEn: 'Small acts of service to neighbors and elders mean a lot.',
    hintMl: 'അയൽക്കാരോടും മുതിർന്നവരോടുമുള്ള ചെറിയ സഹായങ്ങൾ വലിയ നന്മയാണ്.',
    xpReward: 25,
    options: [
      {
        id: 'assist',
        labelEn: 'Greet warmly and carry the groceries politely to their door',
        labelMl: 'സ്നേഹത്തോടെ സലാം പറഞ്ഞ് സഞ്ചി വീട്ടുവാതിൽക്കൽ എത്തിച്ചു കൊടുക്കുക',
        isCorrect: true,
        explanationEn:
          'Wonderful! Caring for neighbors and elders brings warmth and mercy to the whole neighborhood.',
        explanationMl: 'അടിപൊളി! മുതിർന്നവരെയും അയൽക്കാരെയും സഹായിക്കുന്നത് വലിയ പുണ്യമാണ്.',
      },
      {
        id: 'ignore',
        labelEn: 'Pretend to be busy and walk away',
        labelMl: 'തിരക്കിലാണെന്ന് നടിച്ച് നടന്നുപോകുക',
        isCorrect: false,
        explanationEn:
          'Pausing a few seconds to help someone in need makes a huge difference in their day!',
        explanationMl: 'കുറച്ചു നിമിഷം സഹായിക്കാൻ മാറ്റിവെക്കുന്നത് മറ്റൊരാളുടെ ദിവസം മനോഹരമാക്കും.',
      },
    ],
  },
  {
    id: 'm_humanity_puzzle',
    worldId: 'humanity',
    category: 'puzzle',
    position: [11, 0, -4],
    objectType: 'crystal',
    titleEn: 'Garden of Empathy Puzzle',
    titleMl: 'കരുണയുടെ പൂന്തോട്ട പസിൽ',
    npcOrObjectEn: 'Empathy Stone',
    npcOrObjectMl: 'സഹാനുഭൂതി ശില',
    promptEn: 'Order the 3 steps of resolving a misunderstanding gently with a friend:',
    promptMl: 'ഒരു കൂട്ടുകാരനുമായുള്ള ചെറിയ പിണക്കം സ്നേഹത്തോടെ പരിഹരിക്കാനുള്ള 3 പടികൾ ക്രമീകരിക്കൂ:',
    hintEn: 'Listen with calm ears first, speak gently, then forgive and make peace.',
    hintMl: 'ആദ്യം ശാന്തമായി കേൾക്കുക, പിന്നെ സൗമ്യമായി സംസാരിക്കുക, ഒടുവിൽ പൊറുത്ത് സൗഹൃദം പുതുക്കുക.',
    xpReward: 25,
    puzzleSequence: {
      instructionEn: 'Arrange the 3 peacemaking steps (1 → 2 → 3):',
      instructionMl: 'സമാധാനത്തിന്റെ 3 പടികൾ ക്രമത്തിൽ (1 → 2 → 3) തിരഞ്ഞെടുക്കൂ:',
      steps: [
        { id: 'forgive', labelEn: 'Forgive & renew friendship', labelMl: 'പൊറുത്തുകൊടുത്ത് വീണ്ടും കൂട്ടാകുക' },
        { id: 'listen', labelEn: 'Listen calmly without shouting', labelMl: 'ദേഷ്യപ്പെടാതെ ശാന്തമായി കേൾക്കുക' },
        { id: 'gentle', labelEn: 'Speak gently with kindness', labelMl: 'സൗമ്യമായും സ്നേഹത്തോടെയും സംസാരിക്കുക' },
      ],
      correctOrder: ['listen', 'gentle', 'forgive'],
      successEn: 'True peacemaker! Calm listening and gentle words heal hearts.',
      successMl: 'മിടുക്കൻ! ശാന്തമായി കേൾക്കുന്നതും നല്ല വാക്കുകളും ഹൃദയങ്ങളെ അടുപ്പിക്കും.',
    },
  },
  {
    id: 'm_humanity_quiz',
    worldId: 'humanity',
    category: 'quiz',
    position: [-5, 0, 10],
    objectType: 'book',
    titleEn: 'Charity of a Gentle Smile',
    titleMl: 'പുഞ്ചിരിയുടെ സദഖ ക്വിസ്',
    npcOrObjectEn: 'Garden Wisdom Plaque',
    npcOrObjectMl: 'ഉദ്യാന വിജ്ഞാന ഫലകം',
    promptEn: 'Which simple everyday action is taught as an act of charity (Sadaqah) even without spending money?',
    promptMl: 'പണം ചെലവാക്കാതെ തന്നെ സദഖയായി (ദാനധർമ്മമായി) പഠിപ്പിക്കപ്പെട്ടിട്ടുള്ള നിത്യജീവിതത്തിലെ നല്ല പ്രവൃത്തി ഏതാണ്?',
    hintEn: 'Meeting your friend with a warm smile and kind word!',
    hintMl: 'കൂട്ടുകാരനെ സന്തോഷത്തോടെ പുഞ്ചിരിച്ച് കാണുന്നതും നല്ല വാക്ക് പറയുന്നതും!',
    xpReward: 20,
    options: [
      {
        id: 'smile',
        labelEn: 'Smiling kindly, speaking gently, and removing harm from a walkway',
        labelMl: 'സ്നേഹത്തോടെ പുഞ്ചിരിക്കുന്നതും നല്ല വാക്ക് പറയുന്നതും വഴിയിലെ തടസ്സം നീക്കുന്നതും',
        isCorrect: true,
        explanationEn: 'Alhamdulillah! Even a sincere smile or removing a stone from the path is charity.',
        explanationMl: 'അൽഹംദുലില്ലാഹ്! പുഞ്ചിരിയും വഴിയിലെ തടസ്സം നീക്കുന്നതും വലിയ പുണ്യമാണ്.',
      },
      {
        id: 'none',
        labelEn: 'Only billionaires can give charity',
        labelMl: 'ധനികർക്ക് മാത്രമേ ദാനം ചെയ്യാൻ കഴിയൂ',
        isCorrect: false,
        explanationEn: 'Every person can share kindness, smiles, and helpful words every single day!',
        explanationMl: 'എല്ലാവർക്കും നല്ല വാക്കുകളിലൂടെയും സഹായത്തിലൂടെയും നന്മ ചെയ്യാം.',
      },
    ],
  },
  {
    id: 'm_humanity_animal',
    worldId: 'humanity',
    category: 'adventure',
    position: [8, 0, 11],
    objectType: 'crystal',
    titleEn: 'Mercy to Living Creatures',
    titleMl: 'ജീവജാലങ്ങളോടുള്ള കരുണ',
    npcOrObjectEn: 'Garden Water Bowl',
    npcOrObjectMl: 'പക്ഷികൾക്കുള്ള വെള്ളപ്പാത്രം',
    promptEn: 'On a hot afternoon near the meadow tree, you find an empty bird water bowl. What does compassion teach us?',
    promptMl: 'ചൂടുള്ള ഉച്ചസമയത്ത് മരച്ചുവട്ടിലെ പക്ഷികൾക്കുള്ള വെള്ളപ്പാത്രം ഒഴിഞ്ഞു കിടക്കുന്നു. കരുണ എന്താണ് പഠിപ്പിക്കുന്നത്?',
    hintEn: 'Mercy toward animals and birds is deeply rewarded.',
    hintMl: 'മൃഗങ്ങളോടും പക്ഷികളോടും കാണിക്കുന്ന കരുണയ്ക്ക് വലിയ പ്രതിഫലമുണ്ട്.',
    xpReward: 25,
    options: [
      {
        id: 'refill',
        labelEn: 'Fill the bowl with clean cool water for thirsty birds and creatures',
        labelMl: 'ദാഹിച്ച പക്ഷികൾക്കും ജീവികൾക്കുമായി ശുദ്ധജലം നിറച്ചുവെക്കുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! Showing mercy to every living creature reflects a tender, faithful heart.',
        explanationMl: 'മാഷാ അല്ലാഹ്! ഓരോ ജീവിയോടും കാണിക്കുന്ന കരുണ അല്ലാഹു ഇഷ്ടപ്പെടുന്ന നന്മയാണ്.',
      },
      {
        id: 'leave',
        labelEn: 'Kick the bowl aside and walk on',
        labelMl: 'പാത്രം മാറ്റിവെച്ച് നടന്നുപോകുക',
        isCorrect: false,
        explanationEn: 'Even a cup of water for a thirsty creature brings immense mercy!',
        explanationMl: 'ദാഹിച്ച ഒരു ജീവിക്ക് വെള്ളം കൊടുക്കുന്നത് പോലും വലിയ കാരുണ്യമാണ്.',
      },
    ],
  },
  {
    id: 'm_humanity_gazebo',
    worldId: 'humanity',
    category: 'decision',
    position: [0, 0, -12],
    objectType: 'npc',
    titleEn: 'Sharing at the Garden Gazebo',
    titleMl: 'ഗസീബോയിലെ പങ്കുവെക്കൽ',
    npcOrObjectEn: 'Young Neighbor Sami',
    npcOrObjectMl: 'കൂട്ടുകാരൻ സാമി',
    promptEn: 'A new student sits alone near the gazebo without lunch or friends yet. What should VIBEY do?',
    promptMl: 'പുതുതായി വന്ന ഒരു കൂട്ടുകാരൻ ഗസീബോയുടെ അരികിൽ ഒറ്റയ്ക്ക് ഇരിക്കുന്നു. വൈബി എന്തു ചെയ്യും?',
    hintEn: 'Welcome newcomers with warmth and share what you have.',
    hintMl: 'പുതിയ കൂട്ടുകാരനെ സ്നേഹത്തോടെ സ്വാഗതം ചെയ്ത് കൂടെ ഇരുത്തുക.',
    xpReward: 25,
    options: [
      {
        id: 'welcome',
        labelEn: 'Say Salam warmly, invite them to sit together, and share snacks',
        labelMl: 'സലാം പറഞ്ഞ് കൂടെ ഇരുത്തി സ്നേഹത്തോടെ ഭക്ഷണം പങ്കുവെക്കുക',
        isCorrect: true,
        explanationEn: 'Beautiful! Welcoming someone who feels lonely turns strangers into lifelong friends.',
        explanationMl: 'അതിമനോഹരം! ഒറ്റപ്പെട്ടിരിക്കുന്നവരെ ചേർത്തുപിടിക്കുന്നത് വലിയ മനുഷ്യത്വമാണ്.',
      },
      {
        id: 'exclude',
        labelEn: 'Sit only with your old group and ignore them',
        labelMl: 'പഴയ കൂട്ടുകാരോടൊപ്പം മാത്രം ഇരിക്കുക',
        isCorrect: false,
        explanationEn: 'Inclusion and hospitality are hallmarks of a caring heart!',
        explanationMl: 'എല്ലാവരെയും സ്നേഹത്തോടെ സ്വീകരിക്കുന്നതാണ് നല്ല കൂട്ടായ്മ.',
      },
    ],
  },

  // WORLD 03: LIFESTYLE GALAXY
  {
    id: 'm_lifestyle_scales',
    worldId: 'lifestyle',
    category: 'decision',
    position: [-8, 0, -5],
    objectType: 'scales',
    titleEn: 'Fair Scales at Cosmic Bazaar',
    titleMl: 'മാർക്കറ്റിലെ നീതിയുള്ള അളവ്',
    npcOrObjectEn: 'Starlight Market Stall',
    npcOrObjectMl: 'സ്റ്റാർലൈറ്റ് മാർക്കറ്റ് സ്റ്റാൾ',
    promptEn:
      'You notice a weighing scale at the busy market stall is tilted by mistake, giving customers less than they paid for. What is right?',
    promptMl:
      'തിരക്കുള്ള മാർക്കറ്റിൽ അബദ്ധവശാൽ തുലാസ് തെറ്റായി നിൽക്കുന്നത് നിങ്ങൾ കാണുന്നു. എന്താണ് ശരിയായ പ്രവൃത്തി?',
    hintEn: 'Honesty in trade and giving full measure brings barakah.',
    hintMl: 'കച്ചവടത്തിലും ഇടപാടുകളിലും സത്യസന്ധത പുലർത്തുന്നതാണ് ബറക്കത്ത് നൽകുന്നത്.',
    xpReward: 30,
    options: [
      {
        id: 'fair',
        labelEn: 'Politely alert the shopkeeper so every customer receives full fair measure',
        labelMl: 'കടയുടമയെ വിനയത്തോടെ അറിയിച്ച് എല്ലാവർക്കും ശരിയായ അളവ് ഉറപ്പാക്കുക',
        isCorrect: true,
        explanationEn: 'Excellent! Justice and fairness in everyday trade protect everyone’s rights.',
        explanationMl: 'മികച്ച തീരുമാനം! ഇടപാടുകളിലെ സത്യസന്ധതയും നീതിയും വലിയ ഗുണം ചെയ്യും.',
      },
      {
        id: 'silent',
        labelEn: 'Say nothing because it is not your stall',
        labelMl: 'നമ്മുടെ കടയല്ലല്ലോ എന്ന് കരുതി മിണ്ടാതിരിക്കുക',
        isCorrect: false,
        explanationEn: 'Caring for fairness helps both the buyer and the seller do the right thing!',
        explanationMl: 'നീതി ഉറപ്പാക്കാൻ സഹായിക്കുന്നത് എല്ലാവർക്കും നന്മ നൽകും.',
      },
    ],
  },
  {
    id: 'm_lifestyle_quiz',
    worldId: 'lifestyle',
    category: 'quiz',
    position: [8, 0, -5],
    objectType: 'terminal',
    titleEn: 'Mindful Lifestyle Quiz',
    titleMl: 'മിതത്വവും നന്ദിയും ക്വിസ്',
    npcOrObjectEn: 'Lifestyle Hologram',
    npcOrObjectMl: 'ലൈഫ്സ്റ്റൈൽ ഹോളോഗ്രാം',
    promptEn: 'Which habit best reflects gratitude and responsible living in food and resources?',
    promptMl: 'ഭക്ഷണത്തിലും വിഭവങ്ങളിലും നന്ദിയും ഉത്തരവാദിത്തവും കാണിക്കുന്ന ശീലം ഏതാണ്?',
    hintEn: 'Take only what you need and avoid wasting food or water.',
    hintMl: 'ആവശ്യമുള്ളത് മാത്രം എടുക്കുകയും ഭക്ഷണവും വെള്ളവും പാഴാക്കാതിരിക്കുകയും ചെയ്യുക.',
    xpReward: 25,
    options: [
      {
        id: 'moderate',
        labelEn: 'Take only what you will eat, save water, and say Alhamdulillah',
        labelMl: 'കഴിക്കാൻ പറ്റുന്നത് മാത്രം എടുക്കുക, വെള്ളം പാഴാക്കാതിരിക്കുക, നന്ദി പറയുക',
        isCorrect: true,
        explanationEn: 'True wisdom! Avoiding waste (israf) honors the blessings Allah provides.',
        explanationMl: 'ശരിയാണ്! അമിതവ്യയവും പാഴാക്കലും ഒഴിവാക്കുന്നത് അനുഗ്രഹങ്ങളോടുള്ള നന്ദിയാണ്.',
      },
      {
        id: 'waste',
        labelEn: 'Pile up extra food and throw the rest away',
        labelMl: 'കൂടുതൽ ഭക്ഷണം എടുത്ത് ബാക്കി കളയുക',
        isCorrect: false,
        explanationEn: 'Wasting food overlooks how precious each blessing is. Moderation is key!',
        explanationMl: 'ഭക്ഷണം പാഴാക്കുന്നത് ഒഴിവാക്കി മിതത്വം പാലിക്കുന്നതാണ് നല്ല ശീലം.',
      },
    ],
  },
  {
    id: 'm_lifestyle_beacon',
    worldId: 'lifestyle',
    category: 'adventure',
    position: [0, 1.1, -17],
    objectType: 'crystal',
    titleEn: 'Orbital Terrace Discovery',
    titleMl: 'ഓർബിറ്റൽ ടെറസ് പര്യവേക്ഷണം',
    npcOrObjectEn: 'Gratitude Star Beacon',
    npcOrObjectMl: 'നന്ദിയുടെ നക്ഷത്ര ബീക്കൺ',
    promptEn:
      'You hopped up onto the Cosmic Terrace! What transforms ordinary daily routines into meaningful living?',
    promptMl:
      'നിങ്ങൾ കോസ്മിക് ടെറസിൽ എത്തി! സാധാരണ ദൈനംദിന കാര്യങ്ങളെ എങ്ങനെ മൂല്യവത്താക്കാം?',
    hintEn: 'Sincere intention and starting good tasks with Bismillah.',
    hintMl: 'നല്ല ഉദ്ദേശ്യത്തോടെയും ബിസ്മില്ലാഹ് പറഞ്ഞും കാര്യങ്ങൾ ചെയ്യുന്നത്.',
    xpReward: 25,
    options: [
      {
        id: 'intention',
        labelEn: 'Starting with Bismillah, sincere intention, and kindness to others',
        labelMl: 'ബിസ്മില്ലാഹ് പറഞ്ഞും ശുദ്ധമായ ഉദ്ദേശ്യത്തോടെയും നന്മയോടെയും ചെയ്യുന്നത്',
        isCorrect: true,
        explanationEn: 'MashaAllah! Good intention makes even everyday work and study meaningful.',
        explanationMl: 'മാഷാ അല്ലാഹ്! നല്ല ഉദ്ദേശ്യം സാധാരണ പ്രവൃത്തികളെയും മഹത്തരമാക്കും.',
      },
      {
        id: 'showoff',
        labelEn: 'Doing things only to impress people on social media',
        labelMl: 'ആളുകളെ കാണിക്കാൻ വേണ്ടി മാത്രം കാര്യങ്ങൾ ചെയ്യുക',
        isCorrect: false,
        explanationEn: 'Sincerity brings peace to the heart, far deeper than chasing likes!',
        explanationMl: 'മറ്റുള്ളവരെ കാണിക്കാൻ വേണ്ടിയല്ല, ആത്മാർത്ഥതയോടെയാണ് നന്മ ചെയ്യേണ്ടത്.',
      },
    ],
  },
  {
    id: 'm_lifestyle_puzzle',
    worldId: 'lifestyle',
    category: 'puzzle',
    position: [10, 0, 7],
    objectType: 'terminal',
    titleEn: 'Balanced Living Sequence',
    titleMl: 'സന്തുലിത ജീവിത ക്രമം പസിൽ',
    npcOrObjectEn: 'Wellness Compass',
    npcOrObjectMl: 'വെൽനസ് കോമ്പസ്',
    promptEn: 'Arrange the 3 habits of a joyful, healthy daily lifestyle:',
    promptMl: 'ആരോഗ്യകരവും സന്തോഷകരവുമായ ജീവിതശൈലിയുടെ 3 ശീലങ്ങൾ ക്രമീകരിക്കൂ:',
    hintEn: 'Cleanliness & hygiene → Healthy moderation in food → Thankful rest.',
    hintMl: 'ശുചിത്വം പാലിക്കുക → മിതമായ ഭക്ഷണം കഴിക്കുക → നന്ദിയോടെ വിശ്രമിക്കുക.',
    xpReward: 25,
    puzzleSequence: {
      instructionEn: 'Arrange the 3 mindful habits (1 → 2 → 3):',
      instructionMl: 'ക്രമത്തിൽ തിരഞ്ഞെടുക്കൂ (1 → 2 → 3):',
      steps: [
        { id: 'rest', labelEn: 'Rest gratefully & sleep early', labelMl: 'നന്ദിയോടെ സമയത്തിന് വിശ്രമിക്കുക' },
        { id: 'clean', labelEn: 'Keep body & surroundings clean', labelMl: 'ശരീരവും ചുറ്റുപാടും വൃത്തിയായി സൂക്ഷിക്കുക' },
        { id: 'eat', labelEn: 'Eat wholesome food in moderation', labelMl: 'ആരോഗ്യകരമായ ഭക്ഷണം മിതമായി കഴിക്കുക' },
      ],
      correctOrder: ['clean', 'eat', 'rest'],
      successEn: 'Brilliant balance! Cleanliness, moderation, and rest keep energy bright.',
      successMl: 'ഗംഭീരം! ശുചിത്വവും മിതത്വവും വിശ്രമവും ജീവിതത്തിന് ഉന്മേഷം നൽകും.',
    },
  },
  {
    id: 'm_lifestyle_clean',
    worldId: 'lifestyle',
    category: 'decision',
    position: [-7, 0, 11],
    objectType: 'npc',
    titleEn: 'Clean Cosmic Promenade',
    titleMl: 'വൃത്തിയുള്ള പൊതുസ്ഥലം',
    npcOrObjectEn: 'Market Caretaker',
    npcOrObjectMl: 'മാർക്കറ്റ് സൂക്ഷിപ്പുകാരൻ',
    promptEn: 'Someone dropped empty snack wrappers beside the promenade bench. What reflects clean living?',
    promptMl: 'ബെഞ്ചിന് സമീപം ആരോ പ്ലാസ്റ്റിക് കവറുകൾ വലിച്ചെറിഞ്ഞിരിക്കുന്നു. നല്ല ജീവിതശൈലി എന്താണ് പഠിപ്പിക്കുന്നത്?',
    hintEn: 'Cleanliness is half of faith; protect shared spaces.',
    hintMl: 'ശുചിത്വം ഈമാനിന്റെ പകുതിയാണ്; പൊതുസ്ഥലങ്ങൾ വൃത്തിയായി സൂക്ഷിക്കുക.',
    xpReward: 25,
    options: [
      {
        id: 'bin',
        labelEn: 'Pick up the litter cleanly and drop it into the recycling bin',
        labelMl: 'മാലിന്യം എടുത്ത് വേസ്റ്റ് ബിന്നിൽ നിക്ഷേപിക്കുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! Caring for shared spaces honors cleanliness and community health.',
        explanationMl: 'മാഷാ അല്ലാഹ്! പരിസരം വൃത്തിയായി സൂക്ഷിക്കുന്നത് മികച്ച ഉത്തരവാദിത്തമാണ്.',
      },
      {
        id: 'drop',
        labelEn: 'Leave it there because someone else will clean it',
        labelMl: 'മറ്റാരെങ്കിലും വൃത്തിയാക്കട്ടെ എന്ന് കരുതി വിട്ടേക്കുക',
        isCorrect: false,
        explanationEn: 'Keeping our shared world clean starts with each small positive step!',
        explanationMl: 'നമ്മുടെ ചുറ്റുപാട് വൃത്തിയാക്കാൻ നാം തന്നെയാണ് മുന്നിട്ടിറങ്ങേണ്ടത്.',
      },
    ],
  },
  {
    id: 'm_lifestyle_gratitude',
    worldId: 'lifestyle',
    category: 'quiz',
    position: [0, 0, 6],
    objectType: 'scales',
    titleEn: 'Contentment Over Comparison',
    titleMl: 'സംതൃപ്തിയുടെ ശക്തി ക്വിസ്',
    npcOrObjectEn: 'Starlight Mirror',
    npcOrObjectMl: 'സ്റ്റാർലൈറ്റ് മിറർ',
    promptEn: 'When you see someone owning flashier gadgets or clothes, what brings true happiness to the heart?',
    promptMl: 'മറ്റുള്ളവരുടെ കൈയിലുള്ള വിലകൂടിയ സാധനങ്ങൾ കാണുമ്പോൾ മനസ്സിന് യഥാർത്ഥ സമാധാനം നൽകുന്നത് എന്താണ്?',
    hintEn: 'Gratitude (Shukr) for what Allah blessed you with.',
    hintMl: 'നമുക്കുള്ള അനുഗ്രഹങ്ങൾക്ക് അല്ലാഹുവിനോട് നന്ദി (ശുക്ർ) പറയുന്നത്.',
    xpReward: 20,
    options: [
      {
        id: 'shukr',
        labelEn: 'Say MashaAllah for them and thank Allah with Alhamdulillah for your own blessings',
        labelMl: 'അവർക്ക് മാഷാഅല്ലാഹ് പറയുകയും നമുക്കുള്ള അനുഗ്രഹങ്ങൾക്ക് അൽഹംദുലില്ലാഹ് പറയുകയും ചെയ്യുക',
        isCorrect: true,
        explanationEn: 'Pure gold! Gratitude turns what we have into plenty and fills life with joy.',
        explanationMl: 'അത്യുത്തമം! നന്ദിയുള്ള മനസ്സിന് എപ്പോഴും സമാധാനവും സന്തോഷവുമുണ്ടാകും.',
      },
      {
        id: 'envy',
        labelEn: 'Feel jealous and complain about everything you lack',
        labelMl: 'അസൂയപ്പെട്ട് പരാതി പറയുക',
        isCorrect: false,
        explanationEn: 'Envy steals joy, while gratitude multiplies peace in your heart.',
        explanationMl: 'അസൂയ മനസ്സിനെ അസ്വസ്ഥമാക്കും; നന്ദി മനസ്സിനെ പ്രകാശിപ്പിക്കും.',
      },
    ],
  },

  // WORLD 04: KNOWLEDGE KINGDOM
  {
    id: 'm_knowledge_scroll',
    worldId: 'knowledge',
    category: 'adventure',
    position: [0, 0, -9],
    objectType: 'book',
    titleEn: 'The Grand Library Pedestal',
    titleMl: 'മഹാ ഗ്രന്ഥശാലയിലെ അറിവ്',
    npcOrObjectEn: 'Curated Wisdom Volume',
    npcOrObjectMl: 'വിജ്ഞാന ഗ്രന്ഥം',
    promptEn:
      'Inside Knowledge Kingdom’s Grand Library, what was the very first command revealed in the Qur’an?',
    promptMl:
      'നോളജ് കിംഗ്ഡത്തിലെ ഗ്രന്ഥശാലയിൽ നിന്ന് ഒരു ചോദ്യം: വിശുദ്ധ ഖുർആനിൽ ആദ്യമായി അവതരിച്ച കൽപ്പന എന്തായിരുന്നു?',
    hintEn: 'Surah Al-Alaq (96:1) begins with "Iqra!"',
    hintMl: 'സൂറത്തുൽ അലഖ് (96:1) തുടങ്ങുന്നത് "ഇഖ്റഅ്" എന്ന വാക്കിലാണ്!',
    xpReward: 30,
    options: [
      {
        id: 'iqra',
        labelEn: 'Iqra (Read / Seek knowledge in the name of your Lord)',
        labelMl: 'ഇഖ്റഅ് (നിന്റെ നാഥന്റെ നാമത്തിൽ വായിക്കുക / പഠിക്കുക)',
        isCorrect: true,
        explanationEn:
          'Alhamdulillah! Surah Al-Alaq (96:1) begins with "Iqra", celebrating reading, reflection, and lifelong learning.',
        explanationMl:
          'അൽഹംദുലില്ലാഹ്! വായിക്കാനും ചിന്തിക്കാനും പഠിക്കാനുമുള്ള ആഹ്വാനമായ "ഇഖ്റഅ്" ആണ് ആദ്യ സന്ദേശം.',
      },
      {
        id: 'sleep',
        labelEn: 'Stop asking questions and never explore',
        labelMl: 'ചോദ്യങ്ങൾ ചോദിക്കാതിരിക്കുക',
        isCorrect: false,
        explanationEn:
          'Islam encourages curiosity, reading, and seeking beneficial knowledge throughout life!',
        explanationMl: 'അറിവ് തേടാനും വായിക്കാനും ചിന്തിക്കാനുമാണ് ഇസ്‌ലാം പ്രോത്സാഹിപ്പിക്കുന്നത്.',
      },
    ],
  },
  {
    id: 'm_knowledge_puzzle',
    worldId: 'knowledge',
    category: 'puzzle',
    position: [-10, 0, 5],
    objectType: 'terminal',
    titleEn: 'Pillars of Beneficial Knowledge',
    titleMl: 'അറിവിന്റെ 4 പടികൾ പസിൽ',
    npcOrObjectEn: 'Astrolabe Learning Station',
    npcOrObjectMl: 'വിജ്ഞാന സ്റ്റേഷൻ',
    promptEn: 'Arrange the 4 steps of turning knowledge into wisdom:',
    promptMl: 'അറിവിനെ ജീവിതത്തിൽ പ്രാവർത്തികമാക്കാനുള്ള 4 പടികൾ ക്രമീകരിക്കൂ:',
    hintEn: 'Listen & Read → Reflect → Practice → Share kindly.',
    hintMl: 'പഠിക്കുക → ചിന്തിക്കുക → പ്രാവർത്തികമാക്കുക → പങ്കുവെക്കുക.',
    xpReward: 30,
    puzzleSequence: {
      instructionEn: 'Select the 4 learning stages in order (1 → 2 → 3 → 4):',
      instructionMl: 'പഠനത്തിന്റെ 4 ഘട്ടങ്ങൾ ശരിയായ ക്രമത്തിൽ തിരഞ്ഞെടുക്കൂ:',
      steps: [
        { id: 'practice', labelEn: 'Practice it sincerely', labelMl: 'ജീവിതത്തിൽ പ്രാവർത്തികമാക്കുക' },
        { id: 'read', labelEn: 'Read & listen carefully', labelMl: 'ശ്രദ്ധയോടെ വായിക്കുകയും കേൾക്കുകയും ചെയ്യുക' },
        { id: 'share', labelEn: 'Share humbly with others', labelMl: 'വിനയത്തോടെ മറ്റുള്ളവർക്ക് പകരുക' },
        { id: 'reflect', labelEn: 'Reflect & ask teachers', labelMl: 'ചിന്തിക്കുകയും ഗുരുക്കന്മാരോട് ചോദിക്കുകയും ചെയ്യുക' },
      ],
      correctOrder: ['read', 'reflect', 'practice', 'share'],
      successEn: 'Scholar’s mindset unlocked! Reading, reflection, action, and humble sharing build true wisdom.',
      successMl: 'ഗംഭീരം! പഠനം, ചിന്ത, പ്രവൃത്തി, വിനയത്തോടെ പങ്കുവെക്കൽ എന്നിവയാണ് യഥാർത്ഥ ജ്ഞാനം.',
    },
  },
  {
    id: 'm_knowledge_humility',
    worldId: 'knowledge',
    category: 'decision',
    position: [10, 0, 6],
    objectType: 'npc',
    titleEn: 'Scholar’s Humility',
    titleMl: 'പണ്ഡിതോചിതമായ വിനയം',
    npcOrObjectEn: 'Student Companion',
    npcOrObjectMl: 'വിദ്യാർത്ഥി കൂട്ടുകാരൻ',
    promptEn:
      'A friend asks you for a specific religious ruling (fatwa) that you are not sure about. What should you do?',
    promptMl:
      'നിങ്ങൾക്ക് ഉറപ്പില്ലാത്ത ഒരു മതപരമായ വിധി (ഫത്‌വ) കൂട്ടുകാരൻ ചോദിച്ചാൽ എന്താണ് ശരിയായ മറുപടി?',
    hintEn: 'Saying "I do not know, let us ask a qualified scholar" is true honesty.',
    hintMl: '"എനിക്കുറപ്പില്ല, പണ്ഡിതരോട് ചോദിക്കാം" എന്ന് പറയുന്നതാണ് സത്യസന്ധമായ വിനയം.',
    xpReward: 25,
    options: [
      {
        id: 'scholar',
        labelEn: 'Say honestly "I am not sure—let us check with a qualified scholar"',
        labelMl: 'സത്യസന്ധമായി "എനിക്കുറപ്പില്ല, യോഗ്യരായ പണ്ഡിതരോട് ചോദിക്കാം" എന്ന് പറയുക',
        isCorrect: true,
        explanationEn:
          'MashaAllah! Great scholars always valued saying "I do not know" over guessing without proof.',
        explanationMl:
          'മാഷാ അല്ലാഹ്! ഉറപ്പില്ലാത്ത കാര്യങ്ങളിൽ ഊഹിച്ചു പറയാതെ പണ്ഡിതരോട് ചോദിക്കാൻ നിർദ്ദേശിക്കുന്നതാണ് ശരിയായ രീതി.',
      },
      {
        id: 'guess',
        labelEn: 'Make up an answer so you look smart',
        labelMl: 'അറിവുണ്ടെന്ന് കാണിക്കാൻ എന്തെങ്കിലും ഊഹിച്ചു പറയുക',
        isCorrect: false,
        explanationEn:
          'Never invent religious answers. Speaking with accuracy and humility protects everyone!',
        explanationMl: 'അറിവില്ലാതെ മതവിഷയങ്ങളിൽ ഊഹിച്ചു പറയരുത്; സത്യസന്ധതയാണ് പ്രധാനം.',
      },
    ],
  },
  {
    id: 'm_knowledge_quiz',
    worldId: 'knowledge',
    category: 'quiz',
    position: [11, 0, -10],
    objectType: 'book',
    titleEn: 'Dua for Beneficial Knowledge',
    titleMl: 'അറിവ് വർദ്ധിക്കാനുള്ള ദുആ ക്വിസ്',
    npcOrObjectEn: 'Wisdom Scroll Pedestal',
    npcOrObjectMl: 'വിജ്ഞാന ചുരുൾ',
    promptEn: 'Which famous short Qur’anic dua asks Allah to increase us in beneficial knowledge?',
    promptMl: 'അറിവ് വർദ്ധിപ്പിക്കാൻ വേണ്ടി വിശുദ്ധ ഖുർആനിൽ പഠിപ്പിച്ച പ്രശസ്തമായ പ്രാർത്ഥന ഏതാണ്?',
    hintEn: 'Surah Ta-Ha (20:114): Rabbi zidni ilma!',
    hintMl: 'സൂറത്തു ത്വാഹാ (20:114): റബ്ബി സിദ്നീ ഇൽമാ!',
    xpReward: 25,
    options: [
      {
        id: 'zidni',
        labelEn: 'رَبِّ زِدْنِي عِلْمًا — Rabbi zidni ilma (My Lord, increase me in knowledge)',
        labelMl: 'رَبِّ زِدْنِي عِلْمًا — റബ്ബി സിദ്നീ ഇൽമാ (എന്റെ നാഥാ, എനിക്ക് അറിവ് വർദ്ധിപ്പിക്കേണമേ)',
        isCorrect: true,
        explanationEn: 'Alhamdulillah! Reciting Rabbi zidni ilma before studying keeps our learning sincere and blessed.',
        explanationMl: 'അൽഹംദുലില്ലാഹ്! പഠിക്കുന്നതിന് മുമ്പ് ഈ ദുആ ചൊല്ലുന്നത് മനസ്സിന് പ്രകാശം നൽകും.',
      },
      {
        id: 'none',
        labelEn: 'We do not need to pray before learning',
        labelMl: 'പഠനത്തിന് മുമ്പ് പ്രാർത്ഥിക്കേണ്ടതില്ല',
        isCorrect: false,
        explanationEn: 'Asking Allah for helpful knowledge gives barakah to every minute of study!',
        explanationMl: 'അല്ലാഹുവിനോട് അറിവിനായി പ്രാർത്ഥിക്കുന്നത് പഠനത്തിൽ ബറക്കത്ത് നൽകും.',
      },
    ],
  },
  {
    id: 'm_knowledge_observe',
    worldId: 'knowledge',
    category: 'adventure',
    position: [-11, 0, -10],
    objectType: 'crystal',
    titleEn: 'Wonders of Creation',
    titleMl: 'പ്രപഞ്ചത്തിലെ അത്ഭുതങ്ങൾ',
    npcOrObjectEn: 'Courtyard Sky Observatory',
    npcOrObjectMl: 'നക്ഷത്ര നിരീക്ഷണ വേദി',
    promptEn: 'Gazing at the stars, oceans, and trees around Knowledge Kingdom, what does reflection (Tafakkur) lead to?',
    promptMl: 'ആകാശവും നക്ഷത്രങ്ങളും പ്രകൃതിയും നിരീക്ഷിക്കുമ്പോൾ ചിന്ത (തഫക്കുർ) നമ്മെ എന്തിലേക്ക് നയിക്കുന്നു?',
    hintEn: 'Appreciating the Creator’s greatness and saying SubhanAllah!',
    hintMl: 'സ്രഷ്ടാവിന്റെ മഹത്വം തിരിച്ചറിഞ്ഞ് സുബ്ഹാനല്ലാഹ് പറയുന്നതിലേക്ക്!',
    xpReward: 25,
    options: [
      {
        id: 'tafakkur',
        labelEn: 'Awe, gratitude, and caring responsibly for Allah’s creation',
        labelMl: 'അല്ലാഹുവിന്റെ സൃഷ്ടിവൈഭവത്തിൽ അത്ഭുതപ്പെടുകയും പ്രകൃതിയെ സംരക്ഷിക്കുകയും ചെയ്യുക',
        isCorrect: true,
        explanationEn: 'SubhanAllah! Science and reflection deepen our gratitude toward the Creator.',
        explanationMl: 'സുബ്ഹാനല്ലാഹ്! അറിവും ചിന്തയും നമ്മുടെ നന്ദിയും കരുതലും വർദ്ധിപ്പിക്കും.',
      },
      {
        id: 'careless',
        labelEn: 'Ignoring nature completely',
        labelMl: 'പ്രകൃതിയെ ശ്രദ്ധിക്കാതിരിക്കുക',
        isCorrect: false,
        explanationEn: 'Observing creation with curiosity opens doors to both science and gratitude.',
        explanationMl: 'പ്രകൃതിയെ നിരീക്ഷിക്കുന്നത് അറിവും കൃതജ്ഞതയും വളർത്തും.',
      },
    ],
  },
  {
    id: 'm_knowledge_library_ethics',
    worldId: 'knowledge',
    category: 'decision',
    position: [0, 0, 8],
    objectType: 'npc',
    titleEn: 'Adab Toward Teachers & Books',
    titleMl: 'അധ്യാപകരോടും പുസ്തകങ്ങളോടുമുള്ള ആദരവ്',
    npcOrObjectEn: 'Library Keeper',
    npcOrObjectMl: 'ലൈബ്രറി സൂക്ഷിപ്പുകാരൻ',
    promptEn: 'A teacher takes extra time to explain a difficult lesson in class. What shows proper respect (Adab)?',
    promptMl: 'ക്ലാസ്സിൽ പ്രയാസമുള്ള ഒരു പാഠം അധ്യാപകൻ ക്ഷമയോടെ വിശദീകരിച്ചു തരുന്നു. എന്താണ് ശരിയായ മര്യാദ (അദബ്)?',
    hintEn: 'Listen attentively, thank your teacher kindly, and treat books with care.',
    hintMl: 'ശ്രദ്ധയോടെ കേൾക്കുക, അധ്യാപകനോട് നന്ദി പറയുക, പുസ്തകങ്ങൾ ഭംഗിയായി സൂക്ഷിക്കുക.',
    xpReward: 25,
    options: [
      {
        id: 'adab',
        labelEn: 'Listen politely, say JazakAllahu Khairan, and keep books neat',
        labelMl: 'ശ്രദ്ധയോടെ കേട്ട് നന്ദി പറയുകയും പുസ്തകങ്ങൾ വൃത്തിയായി സൂക്ഷിക്കുകയും ചെയ്യുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! Respecting teachers and books brings lasting blessing to your knowledge.',
        explanationMl: 'മാഷാ അല്ലാഹ്! ഗുരുക്കന്മാരോടുള്ള ആദരവ് അറിവിൽ വലിയ ബറക്കത്ത് നൽകും.',
      },
      {
        id: 'interrupt',
        labelEn: 'Talk loudly over the teacher and toss books around',
        labelMl: 'ക്ലാസ്സിൽ ബഹളമുണ്ടാക്കുകയും പുസ്തകങ്ങൾ വലിച്ചെറിയുകയും ചെയ്യുക',
        isCorrect: false,
        explanationEn: 'Good manners (Adab) prepare the heart to receive and remember wisdom!',
        explanationMl: 'നല്ല മര്യാദയും വിനയവുമാണ് അറിവ് നേടാനുള്ള പ്രധാന വഴി.',
      },
    ],
  },

  // WORLD 05: RELATIONSHIP REALM
  {
    id: 'm_rel_parents',
    worldId: 'relationship',
    category: 'decision',
    position: [0, 0, -9],
    objectType: 'npc',
    titleEn: 'Sunset Porch with Parents',
    titleMl: 'മാതാപിതാക്കളോടൊപ്പമുള്ള സായാഹ്നം',
    npcOrObjectEn: 'Family Porch Gathering',
    npcOrObjectMl: 'കുടുംബ വേദി',
    promptEn:
      'Your parents call you to sit and talk with them after a long day while you are playing a game. How does VIBEY respond?',
    promptMl:
      'നിങ്ങൾ കളിച്ചുകൊണ്ടിരിക്കുമ്പോൾ മാതാപിതാക്കൾ സ്നേഹത്തോടെ അടുത്തിരുന്ന് സംസാരിക്കാൻ വിളിക്കുന്നു. വൈബി എന്തു ചെയ്യും?',
    hintEn: 'Warm attention and gentle words toward parents are among the highest values.',
    hintMl: 'മാതാപിതാക്കൾക്ക് സമയവും സ്നേഹവും നൽകുന്നത് ഏറ്റവും വലിയ നന്മയാണ്.',
    xpReward: 30,
    options: [
      {
        id: 'respect',
        labelEn: 'Pause the screen, smile warmly, and give parents your full attention',
        labelMl: 'ഫോൺ മാറ്റിവെച്ച് പുഞ്ചിരിയോടെ മാതാപിതാക്കളുടെ അടുത്തിരുന്ന് സംസാരിക്കുക',
        isCorrect: true,
        explanationEn:
          'Wonderful! Respecting parents with gentle speech and presence brings peace and blessings to the home.',
        explanationMl: 'അതിമനോഹരം! മാതാപിതാക്കളോടുള്ള ആദരവും സ്നേഹവും വീട്ടിൽ സമാധാനവും ബറക്കത്തും നൽകും.',
      },
      {
        id: 'annoyed',
        labelEn: 'Sigh loudly and stay glued to the screen',
        labelMl: 'ദേഷ്യപ്പെട്ട് സ്ക്രീനിൽ തന്നെ നോക്കിയിരിക്കുക',
        isCorrect: false,
        explanationEn:
          'The Qur’an reminds us to speak to parents with gentleness and honor, never harshness.',
        explanationMl: 'മാതാപിതാക്കളോട് ഒരിക്കലും നീരസം കാണിക്കാതെ സ്നേഹത്തോടെ പെരുമാറണം.',
      },
    ],
  },
  {
    id: 'm_rel_lantern',
    worldId: 'relationship',
    category: 'puzzle',
    position: [-8, 0, 5],
    objectType: 'lantern',
    titleEn: 'Lanterns of Harmony Puzzle',
    titleMl: 'സൗഹൃദ റാന്തൽ പസിൽ',
    npcOrObjectEn: 'Courtyard Lantern Altar',
    npcOrObjectMl: 'ഉദ്യാനത്തിലെ റാന്തൽ വിളക്ക്',
    promptEn: 'Light the 3 community lanterns in order to build lasting friendship:',
    promptMl: 'മനോഹരമായ സൗഹൃദം വളർത്താൻ 3 റാന്തലുകൾ ശരിയായ ക്രമത്തിൽ തെളിയിക്കൂ:',
    hintEn: 'Greet with peace → Listen & care → Stand by friends in need.',
    hintMl: 'സലാം പറയുക → ശ്രദ്ധയോടെ കേൾക്കുക → പ്രയാസങ്ങളിൽ കൂടെ നിൽക്കുക.',
    xpReward: 25,
    puzzleSequence: {
      instructionEn: 'Light the 3 lanterns in order (1 → 2 → 3):',
      instructionMl: '3 റാന്തലുകൾ ക്രമത്തിൽ (1 → 2 → 3) തിരഞ്ഞെടുക്കൂ:',
      steps: [
        { id: 'support', labelEn: 'Stand by them in hard times', labelMl: 'പ്രയാസങ്ങളിൽ കൂടെ നിൽക്കുക' },
        { id: 'greet', labelEn: 'Greet warmly with a smile', labelMl: 'പുഞ്ചിരിയോടെ സലാം പറയുക' },
        { id: 'care', labelEn: 'Listen & check on them', labelMl: 'വിശേഷങ്ങൾ സ്നേഹത്തോടെ അന്വേഷിക്കുക' },
      ],
      correctOrder: ['greet', 'care', 'support'],
      successEn: 'All lanterns glowing! Warm greetings, care, and loyalty keep friendships bright.',
      successMl: 'എല്ലാ വിളക്കുകളും തെളിഞ്ഞു! സ്നേഹവും കരുതലും സൗഹൃദങ്ങളെ ശക്തമാക്കും.',
    },
  },
  {
    id: 'm_rel_quiz',
    worldId: 'relationship',
    category: 'quiz',
    position: [8, 0, 5],
    objectType: 'crystal',
    titleEn: 'Ties of Kinship & Community',
    titleMl: 'ബന്ധങ്ങളുടെ വില ക്വിസ്',
    npcOrObjectEn: 'Harmony Crystal',
    npcOrObjectMl: 'ഹാർമണി ക്രിസ്റ്റൽ',
    promptEn: 'When someone speaks harshly or makes a mistake, what is a noble Islamic response?',
    promptMl: 'ആരെങ്കിലും അബദ്ധത്തിൽ പരുഷമായി പെരുമാറിയാൽ ഉത്തമമായ പ്രതികരണം ഏതാണ്?',
    hintEn: 'Respond with patience and gentle goodness rather than anger.',
    hintMl: 'ദേഷ്യത്തിന് പകരം ക്ഷമയും നല്ല വാക്കുകളും ഉപയോഗിക്കുന്നത് ഹൃദയങ്ങളെ ജയിക്കും.',
    xpReward: 25,
    options: [
      {
        id: 'patience',
        labelEn: 'Stay calm, answer gently, and keep the door open for peace',
        labelMl: 'ശാന്തത പാലിച്ച് നല്ല വാക്കുകളിൽ മറുപടി നൽകുകയും സമാധാനം നിലനിർത്തുകയും ചെയ്യുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! Responding to harshness with gentleness turns tension into friendship.',
        explanationMl: 'മാഷാ അല്ലാഹ്! നല്ല വാക്കുകൾ വഴക്കുകളെ സൗഹൃദമാക്കി മാറ്റും.',
      },
      {
        id: 'revenge',
        labelEn: 'Say something even meaner back',
        labelMl: 'അതിനേക്കാൾ കടുപ്പത്തിൽ തിരിച്ചടിക്കുക',
        isCorrect: false,
        explanationEn: 'Returning hurt with hurt only grows anger. Gentleness shows real inner strength!',
        explanationMl: 'തിരിച്ചടിക്കുന്നത് പിണക്കം കൂട്ടുകയേയുള്ളൂ; ക്ഷമയാണ് യഥാർത്ഥ ശക്തി.',
      },
    ],
  },
  {
    id: 'm_rel_neighbor',
    worldId: 'relationship',
    category: 'adventure',
    position: [-10, 0, -10],
    objectType: 'lantern',
    titleEn: 'Checking on an Unwell Friend',
    titleMl: 'സുഖമില്ലാത്ത കൂട്ടുകാരനെ സന്ദർശിക്കാം',
    npcOrObjectEn: 'West Garden Lantern',
    npcOrObjectMl: 'പടിഞ്ഞാറൻ ഉദ്യാന റാന്തൽ',
    promptEn: 'Your classmate has been unwell and missed school for two days. What thoughtful step should VIBEY take?',
    promptMl: 'നിങ്ങളുടെ കൂട്ടുകാരൻ സുഖമില്ലാതെ രണ്ട് ദിവസമായി സ്കൂളിൽ വന്നിട്ടില്ല. വൈബി എന്താണ് ചെയ്യേണ്ടത്?',
    hintEn: 'Check on them warmly, share class notes, and pray for their recovery!',
    hintMl: 'വിശേഷം അന്വേഷിച്ച് നോട്ടുകൾ നൽകുകയും ശിഫയ്ക്കായി പ്രാർത്ഥിക്കുകയും ചെയ്യുക!',
    xpReward: 25,
    options: [
      {
        id: 'visit',
        labelEn: 'Check on them kindly, share notes, and make dua for their health',
        labelMl: 'സ്നേഹത്തോടെ വിവരമന്വേഷിച്ച് നോട്ടുകൾ കൊടുക്കുകയും ആരോഗ്യത്തിനായി ദുആ ചെയ്യുകയും ചെയ്യുക',
        isCorrect: true,
        explanationEn: 'MashaAllah! Comforting someone who is unwell brings immense joy and mercy.',
        explanationMl: 'മാഷാ അല്ലാഹ്! രോഗികളെയും പ്രയാസപ്പെടുന്നവരെയും ആശ്വസിപ്പിക്കുന്നത് വലിയ പുണ്യമാണ്.',
      },
      {
        id: 'forget',
        labelEn: 'Forget about them until they return',
        labelMl: 'അവർ വരുന്നത് വരെ ശ്രദ്ധിക്കാതിരിക്കുക',
        isCorrect: false,
        explanationEn: 'A caring message or visit reminds friends they are never alone!',
        explanationMl: 'ഒരു ചെറിയ അന്വേഷണം പോലും കൂട്ടുകാരന് വലിയ ആശ്വാസം നൽകും.',
      },
    ],
  },
  {
    id: 'm_rel_siblings',
    worldId: 'relationship',
    category: 'decision',
    position: [10, 0, -10],
    objectType: 'npc',
    titleEn: 'Harmony with Siblings',
    titleMl: 'സഹോദരങ്ങളോടുള്ള സ്നേഹം',
    npcOrObjectEn: 'East Gazebo Family',
    npcOrObjectMl: 'സഹോദര കൂട്ടായ്മ',
    promptEn: 'Your younger sibling accidentally spills juice on your desk right before you finish drawing. What is best?',
    promptMl: 'അനുജൻ അബദ്ധത്തിൽ നിങ്ങളുടെ മേശപ്പുറത്ത് ജ്യൂസ് തൂവിപ്പോയി. എങ്ങനെയാണ് പ്രതികരിക്കേണ്ടത്?',
    hintEn: 'Hold back anger, clean up together gently, and comfort them.',
    hintMl: 'ദേഷ്യം നിയന്ത്രിച്ച് സ്നേഹത്തോടെ ഒരുമിച്ച് തുടച്ചു വൃത്തിയാക്കുക.',
    xpReward: 25,
    options: [
      {
        id: 'forgive_sib',
        labelEn: 'Stay calm, forgive the accident, and clean it up together',
        labelMl: 'ദേഷ്യപ്പെടാതെ ക്ഷമിച്ചുകൊടുത്ത് ഒരുമിച്ച് തുടച്ചു വൃത്തിയാക്കുക',
        isCorrect: true,
        explanationEn: 'Wonderful patience! Gentleness at home makes siblings feel safe and loved.',
        explanationMl: 'മികച്ച ക്ഷമ! വീട്ടിലെ ചെറിയ ക്ഷമ കുടുംബബന്ധങ്ങളെ കൂടുതൽ മനോഹരമാക്കും.',
      },
      {
        id: 'yell',
        labelEn: 'Shout angrily and make them cry',
        labelMl: 'ഉറക്കെ വഴക്കു പറഞ്ഞ് കരയിപ്പിക്കുക',
        isCorrect: false,
        explanationEn: 'Mistakes happen to everyone—forgiving gently builds a peaceful home!',
        explanationMl: 'അബദ്ധങ്ങൾ ആർക്കും സംഭവിക്കാം; ക്ഷമയാണ് വീടിന് സമാധാനം നൽകുന്നത്.',
      },
    ],
  },
  {
    id: 'm_rel_promise',
    worldId: 'relationship',
    category: 'quiz',
    position: [0, 0, 9],
    objectType: 'book',
    titleEn: 'Keeping Promises & Trust',
    titleMl: 'വാക്ക് പാലിക്കലും വിശ്വസ്തതയും',
    npcOrObjectEn: 'Covenant Courtyard Tablet',
    npcOrObjectMl: 'വിശ്വസ്തതയുടെ ഫലകം',
    promptEn: 'You promised a friend you would return their borrowed notebook on Friday. What builds lasting trust?',
    promptMl: 'വെള്ളിയാഴ്ച തിരികെ തരാമെന്ന് പറഞ്ഞ് കൂട്ടുകാരനിൽ നിന്ന് വാങ്ങിയ നോട്ടുപുസ്തകം വിശ്വസ്തതയോടെ എന്താണ് ചെയ്യേണ്ടത്?',
    hintEn: 'Keep your promise on time and return borrowed things neatly.',
    hintMl: 'പറഞ്ഞ സമയത്ത് തന്നെ വൃത്തിയോടെ തിരികെ ഏൽപ്പിക്കുക.',
    xpReward: 25,
    options: [
      {
        id: 'keep_word',
        labelEn: 'Return it neatly on Friday as promised (or inform early if delayed)',
        labelMl: 'വാക്ക് പറഞ്ഞ പോലെ വെള്ളിയാഴ്ച തന്നെ വൃത്തിയായി തിരികെ നൽകുക',
        isCorrect: true,
        explanationEn: 'Alhamdulillah! Keeping promises and returning trusts are key signs of faithful character.',
        explanationMl: 'അൽഹംദുലില്ലാഹ്! വാക്ക് പാലിക്കുന്നതും അമാനത്ത് തിരികെ നൽകുന്നതും ഉത്തമ സ്വഭാവമാണ്.',
      },
      {
        id: 'delay',
        labelEn: 'Keep delaying without telling them',
        labelMl: 'അറിയിക്കാതെ വൈകിപ്പിക്കുക',
        isCorrect: false,
        explanationEn: 'Honoring our word shows respect for our friends and builds unshakeable trust.',
        explanationMl: 'വാക്ക് പാലിക്കുന്നത് സൗഹൃദങ്ങളിലെ വിശ്വാസം ശക്തമാക്കും.',
      },
    ],
  },
];

export interface DailyUniverseChallenge {
  id: string;
  titleEn: string;
  titleMl: string;
  worldId: WorldId;
  missionId: string;
  xpBonus: number;
}

export const DAILY_UNIVERSE_CHALLENGES: DailyUniverseChallenge[] = [
  {
    id: 'daily_humanity',
    titleEn: 'Daily Mission: Practice Honesty at the Lost Wallet in Humanity World',
    titleMl: 'ഇന്നത്തെ ദൗത്യം: ഹ്യൂമാനിറ്റി വേൾഡിലെ നഷ്ടപ്പെട്ട പേഴ്സ് ദൗത്യം പൂർത്തിയാക്കൂ',
    worldId: 'humanity',
    missionId: 'm_humanity_wallet',
    xpBonus: 20,
  },
  {
    id: 'daily_digital',
    titleEn: 'Daily Mission: Solve the Cyber Security Sequence in Digital Dimension',
    titleMl: 'ഇന്നത്തെ ദൗത്യം: ഡിജിറ്റൽ ഡൈമെൻഷനിലെ സൈബർ പസിൽ പരിഹരിക്കൂ',
    worldId: 'digital',
    missionId: 'm_digital_puzzle',
    xpBonus: 20,
  },
  {
    id: 'daily_knowledge',
    titleEn: 'Daily Mission: Visit the Grand Library in Knowledge Kingdom',
    titleMl: 'ഇന്നത്തെ ദൗത്യം: നോളജ് കിംഗ്ഡത്തിലെ മഹാ ഗ്രന്ഥശാല സന്ദർശിക്കൂ',
    worldId: 'knowledge',
    missionId: 'm_knowledge_scroll',
    xpBonus: 20,
  },
  {
    id: 'daily_lifestyle',
    titleEn: 'Daily Mission: Check the Fair Scales in Lifestyle Galaxy',
    titleMl: 'ഇന്നത്തെ ദൗത്യം: ലൈഫ്സ്റ്റൈൽ ഗാലക്സിയിലെ നീതിപൂർവ്വമായ തുലാസ് ദൗത്യം പൂർത്തിയാക്കൂ',
    worldId: 'lifestyle',
    missionId: 'm_lifestyle_scales',
    xpBonus: 20,
  },
  {
    id: 'daily_relationship',
    titleEn: 'Daily Mission: Light the Lanterns of Harmony in Relationship Realm',
    titleMl: 'ഇന്നത്തെ ദൗത്യം: റിലേഷൻഷിപ്പ് റെമ്മിലെ സൗഹൃദ റാന്തലുകൾ തെളിയിക്കൂ',
    worldId: 'relationship',
    missionId: 'm_rel_lantern',
    xpBonus: 20,
  },
];

export function getTodaysUniverseChallenge(todayKey: string): DailyUniverseChallenge {
  let hash = 0;
  for (let i = 0; i < todayKey.length; i++) {
    hash = (hash * 31 + todayKey.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % DAILY_UNIVERSE_CHALLENGES.length;
  return DAILY_UNIVERSE_CHALLENGES[idx];
}

export const UNIVERSE_BADGES: UniverseBadge[] = [
  {
    id: 'badge_digital',
    titleEn: 'Digital Explorer',
    titleMl: 'ഡിജിറ്റൽ എക്സ്പ്ലോറർ',
    descEn: 'Completed all Digital Dimension challenges',
    descMl: 'ഡിജിറ്റൽ ഡൈമെൻഷനിലെ എല്ലാ ദൗത്യങ്ങളും പൂർത്തിയാക്കി',
    color: '#38bdf8',
  },
  {
    id: 'badge_humanity',
    titleEn: 'Kind Heart',
    titleMl: 'കരുണയുള്ള ഹൃദയം',
    descEn: 'Completed all Humanity World missions',
    descMl: 'ഹ്യൂമാനിറ്റി വേൾഡിലെ എല്ലാ ദൗത്യങ്ങളും പൂർത്തിയാക്കി',
    color: '#fbbf24',
  },
  {
    id: 'badge_lifestyle',
    titleEn: 'Mindful Voyager',
    titleMl: 'മിതത്വ സഞ്ചാരി',
    descEn: 'Completed all Lifestyle Galaxy missions',
    descMl: 'ലൈഫ്സ്റ്റൈൽ ഗാലക്സിയിലെ എല്ലാ ദൗത്യങ്ങളും പൂർത്തിയാക്കി',
    color: '#e879f9',
  },
  {
    id: 'badge_knowledge',
    titleEn: 'Wise Seeker',
    titleMl: 'വിജ്ഞാന അന്വേഷി',
    descEn: 'Completed all Knowledge Kingdom challenges',
    descMl: 'നോളജ് കിംഗ്ഡത്തിലെ എല്ലാ ദൗത്യങ്ങളും പൂർത്തിയാക്കി',
    color: '#34d399',
  },
  {
    id: 'badge_relationship',
    titleEn: 'Harmony Builder',
    titleMl: 'സൗഹൃദ ശിൽപ്പി',
    descEn: 'Completed all Relationship Realm missions',
    descMl: 'റിലേഷൻഷിപ്പ് റെമ്മിലെ എല്ലാ ദൗത്യങ്ങളും പൂർത്തിയാക്കി',
    color: '#fb7185',
  },
  {
    id: 'badge_puzzle',
    titleEn: 'Logic Solver',
    titleMl: 'ലോജിക് മാസ്റ്റർ',
    descEn: 'Solved 3+ logic & observation puzzles',
    descMl: '3-ൽ അധികം ലോജിക് പസിലുകൾ പരിഹരിച്ചു',
    color: '#818cf8',
  },
  {
    id: 'badge_universe',
    titleEn: 'Universe Champion',
    titleMl: 'യൂണിവേഴ്സ് ചാമ്പ്യൻ',
    descEn: 'Unlocked & explored all 5 worlds',
    descMl: '5 ലോകങ്ങളും തുറന്ന് പര്യവേക്ഷണം ചെയ്തു',
    color: '#f59e0b',
  },
];

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const perLevel = 60;
  const level = Math.floor(safeXp / perLevel) + 1;
  const currentLevelXp = safeXp % perLevel;
  return {
    level,
    currentLevelXp,
    nextLevelXp: perLevel,
    progressPct: Math.round((currentLevelXp / perLevel) * 100),
  };
}
