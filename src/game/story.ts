import {
  ChapterDefinition,
  DecisionRecord,
  DialogueNode,
  EnemyDefinition,
  NpcDefinition,
  PlayerStats,
  QuestStep,
  RankId,
} from './types';

export const RANK_LABELS: Record<RankId, string> = {
  [RankId.Freeman]: 'Village Freeman',
  [RankId.Squire]: 'Garrison Squire',
  [RankId.Knight]: 'Knight of the March',
  [RankId.Baron]: 'Baron of Redbrook',
  [RankId.Protector]: 'Lord Protector',
  [RankId.King]: 'King of Aldenmere',
};

export const RANK_PERKS: Record<RankId, { title: string; subtitle: string; perks: string }> = {
  [RankId.Freeman]: {
    title: 'Village Freeman',
    subtitle: 'Son of the Redbrook Forge',
    perks: 'Armed with resolve and your father’s name.',
  },
  [RankId.Squire]: {
    title: 'Garrison Squire',
    subtitle: 'Sworn to Stonebridge Watch',
    perks: 'Mail shirt and garrison steel equipped. +25 Max Vitality.',
  },
  [RankId.Knight]: {
    title: 'Knight of the March',
    subtitle: 'Defender of the King’s Road',
    perks: 'Steel plate, helm, and heraldic shield equipped. +35 Max Vitality.',
  },
  [RankId.Baron]: {
    title: 'Baron of Redbrook',
    subtitle: 'Lord of the Lower Valley',
    perks: 'Gilded plate and crimson mantle bestowed. +40 Max Vitality.',
  },
  [RankId.Protector]: {
    title: 'Lord Protector',
    subtitle: 'Warden of the Iron Council',
    perks: 'Regent’s greatsword and mantle of state. +40 Max Vitality.',
  },
  [RankId.King]: {
    title: 'King of Aldenmere',
    subtitle: 'Sovereign of the Three Houses',
    perks: 'The Iron-and-Gold Crown rests upon your brow.',
  },
};

export const CHAPTERS: ChapterDefinition[] = [
  {
    number: 1,
    roman: 'I',
    title: 'The Ash of Redbrook',
    rank: RankId.Freeman,
    rankLabel: 'Village Freeman',
    yearText: 'Autumn, 1418 · Redbrook Valley',
    summary:
      'A harsh blight leaves Redbrook starving while the Crown’s bailiff demands double grain. One stolen ledger at the river bridge sets an ordinary freeman on the road to a throne.',
    mood: 'afternoon',
  },
  {
    number: 2,
    roman: 'II',
    title: 'Oath of the Watch',
    rank: RankId.Squire,
    rankLabel: 'Garrison Squire',
    yearText: 'Late Autumn, 1418 · Stonebridge',
    summary:
      'Border barons test the King’s weakness with smuggled iron and night raids. At Stonebridge Watchtower, you must earn your spurs through steel and discipline.',
    mood: 'morning',
  },
  {
    number: 3,
    roman: 'III',
    title: 'Blood & Barley',
    rank: RankId.Knight,
    rankLabel: 'Knight of the March',
    yearText: 'Early Winter, 1418 · High Estates',
    summary:
      'Rumors of the King’s failing heart embolden Lord Vane to choke flour shipments to the capital. As a newly dubbed knight, you decide whether reason or blade breaks the blockade.',
    mood: 'golden',
  },
  {
    number: 4,
    roman: 'IV',
    title: 'The Dying Stag',
    rank: RankId.Baron,
    rankLabel: 'Baron of Redbrook',
    yearText: 'Midwinter, 1419 · Castle Gatehouse',
    summary:
      'King Edric dies before dawn. As Duke Morrick’s mercenaries march on the ridge, the Great Council elevates you to Baron to rally the valley and hold the eastern gate.',
    mood: 'dawn',
  },
  {
    number: 5,
    roman: 'V',
    title: 'The Iron Council',
    rank: RankId.Protector,
    rankLabel: 'Lord Protector',
    yearText: 'Spring Thaw, 1419 · High Citadel',
    summary:
      'One rival remains between Aldenmere and lasting peace. Forge your doctrine before the council lords and confront Duke Morrick on the terrace above the valley.',
    mood: 'dusk',
  },
  {
    number: 6,
    roman: 'VI',
    title: 'Crown of Aldenmere',
    rank: RankId.King,
    rankLabel: 'King of Aldenmere',
    yearText: 'Midsummer, 1419 · Royal Dais',
    summary:
      'The banners are raised over the valley you swore to protect. Ascend the dais and hear how history remembers the sovereign born from ash.',
    mood: 'golden',
  },
];

export const INITIAL_STATS: PlayerStats = {
  silver: 45,
  honor: 20,
  trust: 25,
  influence: 10,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  draughts: 2,
  weaponTier: 0,
  enemiesDefeated: 0,
  parriesLanded: 0,
};

// Coordinates aligned precisely with world.ts landmarks
export const NPCS: NpcDefinition[] = [
  {
    id: 'elder_aldric',
    name: 'Elder Aldric',
    role: 'Village Elder of Redbrook',
    position: [-20, 26],
    facing: 0.4,
    appearance: 'elder',
    tunicColor: 0x5c4a38,
    cloakColor: 0x3b352e,
    hairColor: 0xc8c3ba,
    armorTier: 0,
  },
  {
    id: 'blacksmith_gareth',
    name: 'Gareth the Smith',
    role: 'Master Armorer',
    position: [-30, 23],
    facing: 1.2,
    appearance: 'smith',
    tunicColor: 0x3a2e28,
    hairColor: 0x4b3322,
    armorTier: 0,
  },
  {
    id: 'reeve_corvin',
    name: 'Reeve Corvin',
    role: 'Crown Tax Bailiff',
    position: [-16, 32],
    facing: -0.9,
    appearance: 'bailiff',
    tunicColor: 0x5a2323,
    cloakColor: 0x2b1d1d,
    hairColor: 0x2c2623,
    armorTier: 1,
  },
  {
    id: 'smuggler_fen',
    name: 'Fen of the Mill',
    role: 'River Trader',
    position: [-22, 2],
    facing: 0.9,
    appearance: 'smuggler',
    tunicColor: 0x374238,
    cloakColor: 0x262e26,
    hairColor: 0x5e412c,
    armorTier: 0,
  },
  {
    id: 'captain_halvard',
    name: 'Captain Halvard',
    role: 'Commander of the Watch',
    position: [23, -6],
    facing: -1.1,
    appearance: 'captain',
    tunicColor: 0x263f63,
    cloakColor: 0x1d2d47,
    hairColor: 0x4d3a2c,
    armorTier: 2,
  },
  {
    id: 'lord_vane',
    name: 'Lord Vane',
    role: 'Barony of the West',
    position: [-26, -18],
    facing: 0.7,
    appearance: 'lord',
    tunicColor: 0x4f351f,
    cloakColor: 0x6e4f23,
    hairColor: 0x3d3028,
    armorTier: 3,
  },
  {
    id: 'lady_rowena',
    name: 'Lady Rowena',
    role: 'Steward of Coin',
    position: [-8, -36],
    facing: 0.4,
    appearance: 'lady',
    tunicColor: 0x2d4d44,
    cloakColor: 0x1f3630,
    hairColor: 0x2b1f1a,
    armorTier: 0,
  },
  {
    id: 'chancellor_osgood',
    name: 'Chancellor Osgood',
    role: 'Keeper of the Seal',
    position: [8, -36],
    facing: -0.4,
    appearance: 'chancellor',
    tunicColor: 0x4c2b36,
    cloakColor: 0x361c25,
    hairColor: 0xd0cbc0,
    armorTier: 0,
  },
  {
    id: 'duke_morrick',
    name: 'Duke Morrick',
    role: 'Claimant of the Iron House',
    position: [0, -49],
    facing: 0,
    appearance: 'duke',
    tunicColor: 0x3b1515,
    cloakColor: 0x240b0b,
    hairColor: 0x222020,
    armorTier: 4,
  },
];

export const QUEST_STEPS: QuestStep[] = [
  // Chapter 1: Village Freeman
  {
    id: 'c1_elder',
    chapter: 1,
    title: 'Speak with Elder Aldric',
    objective: 'Meet Elder Aldric in Redbrook village square to learn about the grain levy crisis.',
    targetType: 'npc',
    targetNpcId: 'elder_aldric',
    targetPos: [-20, 26],
    targetLabel: 'Elder Aldric',
    hint: 'Approach Aldric and press E to speak.',
  },
  {
    id: 'c1_smith',
    chapter: 1,
    title: 'Claim Your Father’s Blade',
    objective: 'Visit Gareth the Smith beside the glowing forge to equip an iron sword.',
    targetType: 'npc',
    targetNpcId: 'blacksmith_gareth',
    targetPos: [-30, 23],
    targetLabel: 'Gareth the Smith',
  },
  {
    id: 'c1_ambush',
    chapter: 1,
    title: 'Clear the Stone Bridge',
    objective: 'Cross the river bridge and defeat the highwaymen who raided the grain cart.',
    targetType: 'combat',
    targetPos: [-8, -2],
    targetLabel: 'Highwaymen',
    hint: 'F or Click to strike · Right-Click or Q to block · C to dodge.',
  },
  {
    id: 'c1_ledger',
    chapter: 1,
    title: 'Settle the Grain Ledger',
    objective: 'Bring the recovered ledger back to Reeve Corvin in Redbrook and decide its fate.',
    targetType: 'npc',
    targetNpcId: 'reeve_corvin',
    targetPos: [-16, 32],
    targetLabel: 'Reeve Corvin',
  },

  // Chapter 2: Garrison Squire
  {
    id: 'c2_halvard',
    chapter: 2,
    title: 'Report to Stonebridge Watch',
    objective: 'Follow the King’s Road east across the valley to meet Captain Halvard.',
    targetType: 'npc',
    targetNpcId: 'captain_halvard',
    targetPos: [23, -6],
    targetLabel: 'Captain Halvard',
  },
  {
    id: 'c2_spar',
    chapter: 2,
    title: 'Trial of the Yard',
    objective: 'Prove your sword discipline in a sparring bout against Captain Halvard.',
    targetType: 'combat',
    targetPos: [23, -2],
    targetLabel: 'Sparring Bout',
    hint: 'Raise your shield (Q / Right-Click) right before Halvard strikes to parry.',
  },
  {
    id: 'c2_smuggler',
    chapter: 2,
    title: 'Inspect the Mill Crossroads',
    objective: 'Confront Fen of the Mill beside the western riverbank about smuggled border iron.',
    targetType: 'npc',
    targetNpcId: 'smuggler_fen',
    targetPos: [-22, 2],
    targetLabel: 'Fen of the Mill',
  },
  {
    id: 'c2_raiders',
    chapter: 2,
    title: 'Hold the Watchtower Gate',
    objective: 'Return to Stonebridge and repel the border raiders hitting the garrison.',
    targetType: 'combat',
    targetPos: [30, -2],
    targetLabel: 'Border Raiders',
  },

  // Chapter 3: Knight of the March
  {
    id: 'c3_rowena',
    chapter: 3,
    title: 'Audience with Lady Rowena',
    objective: 'Ascend to the Castle Courtyard and speak with the Steward of Coin.',
    targetType: 'npc',
    targetNpcId: 'lady_rowena',
    targetPos: [-8, -36],
    targetLabel: 'Lady Rowena',
  },
  {
    id: 'c3_vane',
    chapter: 3,
    title: 'Confront Lord Vane',
    objective: 'Travel to the West Estates and settle the grain blockade—by pact, crowd, or steel.',
    targetType: 'npc',
    targetNpcId: 'lord_vane',
    targetPos: [-26, -18],
    targetLabel: 'Lord Vane',
  },
  {
    id: 'c3_return',
    chapter: 3,
    title: 'Receive Your Spurs',
    objective: 'Report the outcome of the blockade to Chancellor Osgood in the courtyard.',
    targetType: 'npc',
    targetNpcId: 'chancellor_osgood',
    targetPos: [8, -36],
    targetLabel: 'Chancellor Osgood',
  },

  // Chapter 4: Baron of Redbrook
  {
    id: 'c4_osgood',
    chapter: 4,
    title: 'The Great Council Summons',
    objective: 'Speak with Chancellor Osgood after King Edric’s passing.',
    targetType: 'npc',
    targetNpcId: 'chancellor_osgood',
    targetPos: [8, -36],
    targetLabel: 'Chancellor Osgood',
  },
  {
    id: 'c4_rally',
    chapter: 4,
    title: 'Rally the People’s Support',
    objective: 'Return briefly to Elder Aldric in Redbrook to secure food and volunteers for the siege.',
    targetType: 'npc',
    targetNpcId: 'elder_aldric',
    targetPos: [-20, 26],
    targetLabel: 'Elder Aldric',
  },
  {
    id: 'c4_defense',
    chapter: 4,
    title: 'Defend the Castle Gatehouse',
    objective: 'Race back to the north ridge and break Duke Morrick’s vanguard at the archway.',
    targetType: 'combat',
    targetPos: [0, -25],
    targetLabel: 'Morrick’s Vanguard',
  },
  {
    id: 'c4_captives',
    chapter: 4,
    title: 'Judgment of the Vanguard',
    objective: 'Speak with Captain Halvard at the courtyard to decide the fate of the captured men.',
    targetType: 'npc',
    targetNpcId: 'captain_halvard',
    targetPos: [23, -6],
    targetLabel: 'Captain Halvard',
  },

  // Chapter 5: Lord Protector
  {
    id: 'c5_doctrine',
    chapter: 5,
    title: 'Declare the Realm Doctrine',
    objective: 'Meet Lady Rowena inside the Castle Courtyard to set your charter before the duel.',
    targetType: 'npc',
    targetNpcId: 'lady_rowena',
    targetPos: [-8, -36],
    targetLabel: 'Lady Rowena',
  },
  {
    id: 'c5_duel',
    chapter: 5,
    title: 'Confront Duke Morrick',
    objective: 'Step onto the High Citadel Terrace and face Duke Morrick for the Crown of Aldenmere.',
    targetType: 'npc',
    targetNpcId: 'duke_morrick',
    targetPos: [0, -49],
    targetLabel: 'Duke Morrick',
  },

  // Chapter 6: King
  {
    id: 'c6_crown',
    chapter: 6,
    title: 'Ascend the Throne Dais',
    objective: 'Approach Chancellor Osgood before the throne to receive the Crown of Aldenmere.',
    targetType: 'npc',
    targetNpcId: 'chancellor_osgood',
    targetPos: [8, -36],
    targetLabel: 'Coronation',
  },
];

export const ENEMY_GROUPS: Record<string, EnemyDefinition[]> = {
  bridge_bandits: [
    {
      id: 'bandit_1',
      name: 'Tom the Cutpurse',
      role: 'Highwayman',
      position: [-10, -2],
      maxHealth: 70,
      damage: 11,
      speed: 3.1,
      attackWindup: 0.72,
      attackCooldown: 1.45,
      scale: 1.0,
      appearance: 'bandit',
      tunicColor: 0x4f3d32,
      armorTier: 0,
    },
    {
      id: 'bandit_2',
      name: 'Ralf of the Ditch',
      role: 'Deserter',
      position: [-5, -5],
      maxHealth: 80,
      damage: 13,
      speed: 2.9,
      attackWindup: 0.78,
      attackCooldown: 1.6,
      scale: 1.05,
      appearance: 'bandit',
      tunicColor: 0x3b332d,
      armorTier: 1,
    },
  ],
  sparring_halvard: [
    {
      id: 'spar_halvard',
      name: 'Captain Halvard',
      role: 'Sparring Partner',
      position: [26, -1],
      maxHealth: 110,
      damage: 10,
      speed: 3.4,
      attackWindup: 0.68,
      attackCooldown: 1.3,
      scale: 1.06,
      appearance: 'knight_boss',
      tunicColor: 0x263f63,
      armorTier: 2,
    },
  ],
  watch_raiders: [
    {
      id: 'raider_1',
      name: 'Border Scout',
      role: 'Raider',
      position: [32, -1],
      maxHealth: 85,
      damage: 13,
      speed: 3.4,
      attackWindup: 0.66,
      attackCooldown: 1.35,
      scale: 1.0,
      appearance: 'raider',
      tunicColor: 0x522a24,
      armorTier: 1,
    },
    {
      id: 'raider_2',
      name: 'Ashford Sellsword',
      role: 'Raider',
      position: [35, -5],
      maxHealth: 95,
      damage: 15,
      speed: 3.1,
      attackWindup: 0.7,
      attackCooldown: 1.45,
      scale: 1.04,
      appearance: 'raider',
      tunicColor: 0x3d2420,
      armorTier: 1,
    },
    {
      id: 'raider_3',
      name: 'Serrated Hugh',
      role: 'Raider Leader',
      position: [29, 3],
      maxHealth: 120,
      damage: 16,
      speed: 3.2,
      attackWindup: 0.65,
      attackCooldown: 1.35,
      scale: 1.1,
      appearance: 'raider',
      tunicColor: 0x611f1a,
      armorTier: 2,
    },
  ],
  ser_malakor: [
    {
      id: 'boss_malakor',
      name: 'Ser Malakor',
      role: 'Lord Vane’s Champion',
      position: [-23, -15],
      maxHealth: 200,
      damage: 20,
      speed: 3.25,
      attackWindup: 0.72,
      attackCooldown: 1.35,
      scale: 1.16,
      appearance: 'knight_boss',
      tunicColor: 0x6e4f23,
      armorTier: 3,
    },
  ],
  gate_vanguard: [
    {
      id: 'van_1',
      name: 'Iron Vanguard Pikeman',
      role: 'Mercenary',
      position: [-4, -22],
      maxHealth: 105,
      damage: 15,
      speed: 3.2,
      attackWindup: 0.66,
      attackCooldown: 1.35,
      scale: 1.02,
      appearance: 'soldier',
      tunicColor: 0x421818,
      armorTier: 2,
    },
    {
      id: 'van_2',
      name: 'Iron Vanguard Axeman',
      role: 'Mercenary',
      position: [4, -22],
      maxHealth: 115,
      damage: 17,
      speed: 3.1,
      attackWindup: 0.72,
      attackCooldown: 1.45,
      scale: 1.06,
      appearance: 'soldier',
      tunicColor: 0x3b1515,
      armorTier: 2,
    },
    {
      id: 'van_3',
      name: 'Ser Derrick',
      role: 'Vanguard Captain',
      position: [0, -19],
      maxHealth: 165,
      damage: 21,
      speed: 3.3,
      attackWindup: 0.65,
      attackCooldown: 1.3,
      scale: 1.12,
      appearance: 'knight_boss',
      tunicColor: 0x5c1a1a,
      armorTier: 3,
    },
  ],
  duke_morrick: [
    {
      id: 'boss_morrick',
      name: 'Duke Morrick',
      role: 'Lord of the Iron House',
      position: [0, -49],
      maxHealth: 260,
      damage: 24,
      speed: 3.45,
      attackWindup: 0.62,
      attackCooldown: 1.2,
      scale: 1.18,
      appearance: 'duke_boss',
      tunicColor: 0x3d1010,
      armorTier: 4,
    },
  ],
};

export function buildDialogueForNpc(
  npcId: string,
  chapter: number,
  stepId: string,
  flags: string[]
): Record<string, DialogueNode> {
  // Always include friendly service dialogue when talking to blacksmith outside quest
  if (npcId === 'blacksmith_gareth' && stepId !== 'c1_smith') {
    return {
      root: {
        id: 'root',
        speaker: 'Gareth the Smith',
        role: 'Master Armorer of Redbrook',
        portraitTone: 'iron',
        text: [
          'The coals burn hot as ever. Whether you march as freeman or lord, steel remembers who tended it.',
          'Need a fresh herbal draught for the road, or a moment to catch your breath by the hearth?',
        ],
        choices: [
          {
            id: 'buy_draught',
            text: 'Buy a Healing Draught (20 Silver)',
            subtext: '+1 Draught · Press R to drink in battle',
            requires: { stat: 'silver', min: 20, label: '20 Silver' },
            delta: { silver: -20, draughts: 1 },
            triggerAction: 'buy_draught',
          },
          {
            id: 'rest',
            text: 'Rest by the forge hearth',
            subtext: 'Restore full Vitality',
            triggerAction: 'rest_heal',
          },
          { id: 'leave', text: 'Farewell, Gareth.' },
        ],
      },
    };
  }

  // CHAPTER 1
  if (stepId === 'c1_elder' && npcId === 'elder_aldric') {
    return {
      root: {
        id: 'root',
        speaker: 'Elder Aldric',
        role: 'Village Elder of Redbrook',
        portraitTone: 'sage',
        text: [
          'The blight took half our barley this autumn, yet Reeve Corvin rode in at dawn demanding double the Crown levy. Half the cottages will starve before first frost.',
          'Worse still, bandits jumped our supply cart past the Stone Arch Bridge. They stole the signed grain ledger—without it, Corvin will seize every hearth in Redbrook.',
        ],
        choices: [
          {
            id: 'ask_why',
            text: 'Why won’t the Watchtower intervene?',
            nextNodeId: 'watch_answer',
          },
          {
            id: 'accept',
            text: 'I will recover the ledger and defend Redbrook.',
            subtext: 'Speak with Gareth for your father’s blade',
            delta: { trust: 8, honor: 5 },
            triggerAction: 'advance_quest',
          },
        ],
      },
      watch_answer: {
        id: 'watch_answer',
        speaker: 'Elder Aldric',
        role: 'Village Elder of Redbrook',
        portraitTone: 'sage',
        text: [
          'Captain Halvard’s garrison is stretched thin watching the border barons. Word from the ridge says King Edric has barely left his bedchamber since Michaelmas.',
          'When kings grow weak, bailiffs grow bold and roads turn cruel. Go see Gareth by the forge—your father left an honest blade wrapped in oiled cloth.',
        ],
        choices: [
          {
            id: 'accept2',
            text: 'I’ll take the blade and clear the bridge.',
            subtext: '+Trust · +Honor',
            delta: { trust: 8, honor: 5 },
            triggerAction: 'advance_quest',
          },
        ],
      },
    };
  }

  if (stepId === 'c1_smith' && npcId === 'blacksmith_gareth') {
    return {
      root: {
        id: 'root',
        speaker: 'Gareth the Smith',
        role: 'Master Armorer of Redbrook',
        portraitTone: 'iron',
        text: [
          'Aldric sent word. Never thought I’d unroll this cloth again, lad. Your father quenched this iron the winter before he passed—plain, balanced, holds a clean edge.',
          'Highwaymen don’t fight with honor. Wait for their shoulder to drop, catch the blow on your shield, and punish them before they recover.',
        ],
        choices: [
          {
            id: 'take_sword',
            text: 'Accept my father’s iron blade.',
            subtext: 'Equip Iron Sword · +1 Healing Draught · Head to the bridge',
            delta: { weaponTier: 1, draughts: 1 },
            triggerAction: 'spawn_bridge_bandits',
          },
        ],
      },
    };
  }

  if (stepId === 'c1_ledger' && npcId === 'reeve_corvin') {
    return {
      root: {
        id: 'root',
        speaker: 'Reeve Corvin',
        role: 'Crown Tax Bailiff',
        portraitTone: 'crimson',
        text: [
          'So the miller’s boy brings back the ledger in one piece. Look at the margins—you didn’t just read the tallies, did you?',
          'Hand it over cleanly, and I’ll count your family’s debt paid and put your name before Captain Halvard. Keep it, and you make an enemy of the Crown’s collector.',
        ],
        choices: [
          {
            id: 'corvin_hand',
            text: 'Hand over the ledger to Corvin as the law requires.',
            subtext: '+55 Silver · +12 Influence · -10 Trust',
            delta: { silver: 55, influence: 12, trust: -10 },
            setFlag: 'ledger_corvin',
            recordDecision: {
              chapter: 1,
              title: 'The Redbrook Grain Ledger',
              choice: 'Submitted the ledger to the bailiff, preserving lawful order over village relief.',
              tone: 'iron',
            },
            triggerAction: 'promote_squire',
          },
          {
            id: 'corvin_return',
            text: 'Return the extra grain to Redbrook families first.',
            subtext: '+18 Trust · +12 Honor · -10 Silver',
            delta: { trust: 18, honor: 12, silver: -10 },
            setFlag: 'ledger_people',
            recordDecision: {
              chapter: 1,
              title: 'The Redbrook Grain Ledger',
              choice: 'Returned skimmed grain to starving villagers, earning deep devotion in the valley.',
              tone: 'mercy',
            },
            triggerAction: 'promote_squire',
          },
          {
            id: 'corvin_expose',
            text: 'Threaten to send his forged tally marks to the Castle.',
            subtext: '+35 Silver · +15 Influence · +10 Honor',
            delta: { silver: 35, influence: 15, honor: 10 },
            setFlag: 'ledger_exposed',
            recordDecision: {
              chapter: 1,
              title: 'The Redbrook Grain Ledger',
              choice: 'Leveraged Corvin’s forged tallies quietly to force fair levies and win political weight.',
              tone: 'pragmatic',
            },
            triggerAction: 'promote_squire',
          },
        ],
      },
    };
  }

  // CHAPTER 2
  if (stepId === 'c2_halvard' && npcId === 'captain_halvard') {
    return {
      root: {
        id: 'root',
        speaker: 'Captain Halvard',
        role: 'Commander of Stonebridge Watch',
        portraitTone: 'gold',
        text: [
          'The whole valley speaks of what you did at the bridge. Most lads bolt the moment iron clears leather.',
          'Still, a squire’s tabard isn’t handed out on tavern talk alone. Cross blades with me in the yard—show me you can guard your ribs and keep a cool head.',
        ],
        choices: [
          {
            id: 'accept_spar',
            text: 'Draw steel. I’m ready to prove myself.',
            subtext: 'Begin sparring duel against Captain Halvard',
            triggerAction: 'start_sparring',
          },
        ],
      },
    };
  }

  if (stepId === 'c2_smuggler' && npcId === 'smuggler_fen') {
    return {
      root: {
        id: 'root',
        speaker: 'Fen of the Mill',
        role: 'River Trader',
        portraitTone: 'slate',
        text: [
          'Keep your blade down, squire. These crates aren’t for highwaymen—they’re boar-spears bound for the eastern border barons. Everybody knows King Edric’s winter is his last.',
          'Smart men pick the winning side before the trumpets blow. What’s it worth to you to look toward the river for five minutes?',
        ],
        choices: [
          {
            id: 'fen_arrest',
            text: 'Arrest him under the King’s Peace and seize the cart.',
            subtext: '+18 Honor · +10 Trust · Raiders strike Stonebridge',
            delta: { honor: 18, trust: 10 },
            setFlag: 'smuggler_arrested',
            recordDecision: {
              chapter: 2,
              title: 'The Smuggled Iron',
              choice: 'Enforced the King’s Peace and seized contraband spears by law.',
              tone: 'just',
            },
            triggerAction: 'spawn_raiders',
          },
          {
            id: 'fen_informant',
            text: 'Pay him 25 silver to spy on the border barons.',
            subtext: '-25 Silver · +20 Influence · Weakens future rivals',
            requires: { stat: 'silver', min: 25, label: '25 Silver' },
            delta: { silver: -25, influence: 20 },
            setFlag: 'smuggler_informant',
            recordDecision: {
              chapter: 2,
              title: 'The Smuggled Iron',
              choice: 'Turned the river smuggler into an informant inside the border factions.',
              tone: 'pragmatic',
            },
            triggerAction: 'spawn_raiders',
          },
          {
            id: 'fen_confiscate',
            text: 'Claim the spears for Halvard’s watchmen and let Fen vanish.',
            subtext: '+30 Silver · +8 Influence · +15 Max Vitality',
            delta: { silver: 30, influence: 8, maxHealth: 15, health: 15 },
            setFlag: 'smuggler_rearmed',
            recordDecision: {
              chapter: 2,
              title: 'The Smuggled Iron',
              choice: 'Quietly rearmed the Stonebridge garrison with confiscated border steel.',
              tone: 'iron',
            },
            triggerAction: 'spawn_raiders',
          },
        ],
      },
    };
  }

  // CHAPTER 3
  if (stepId === 'c3_rowena' && npcId === 'lady_rowena') {
    return {
      root: {
        id: 'root',
        speaker: 'Lady Rowena',
        role: 'Steward of Coin',
        portraitTone: 'gold',
        text: [
          'Welcome inside the curtain walls, Squire. You smell of woodsmoke and honest steel—rare things in this courtyard.',
          'The King lingers by fever, and Lord Vane has closed his west granaries until the council names him Regent. Go to his estate. Break his blockade—by compromise, by crowd, or by trial of arms—and I’ll see you knighted before sundown.',
        ],
        choices: [
          {
            id: 'rowena_go',
            text: 'I will settle Lord Vane’s blockade before winter sets in.',
            subtext: '+1 Healing Draught · Proceed to West Estates',
            delta: { draughts: 1, influence: 6 },
            triggerAction: 'advance_quest',
          },
        ],
      },
    };
  }

  if (stepId === 'c3_vane' && npcId === 'lord_vane') {
    return {
      root: {
        id: 'root',
        speaker: 'Lord Vane',
        role: 'Baron of the West Estates',
        portraitTone: 'crimson',
        text: [
          'The council sends a smith’s son in borrowed mail? Tell Lady Rowena that my barley stays under lock until the Crown guarantees my seat at the regency table.',
          'You have no army here. Unless you brought gold, the voice of my tenants, or the stomach to face my sworn champion, Ser Malakor.',
        ],
        choices: [
          {
            id: 'vane_tariff',
            text: 'Broker a fair salt-for-grain tariff (requires 35 Influence or 50 Silver).',
            subtext: '+60 Silver · +18 Influence · +10 Honor · Bloodless victory',
            requires: { stat: 'influence', min: 35, label: '35 Influence' },
            delta: { silver: 60, influence: 18, honor: 10 },
            setFlag: 'vane_diplomacy',
            recordDecision: {
              chapter: 3,
              title: 'The Grain Blockade',
              choice: 'Brokered a pragmatic tariff pact with Lord Vane, sparing the valley from winter bloodshed.',
              tone: 'pragmatic',
            },
            triggerAction: 'advance_quest',
          },
          {
            id: 'vane_rally',
            text: 'Appeal directly to his starving tenant farmers (requires 45 Trust).',
            subtext: '+22 Trust · +12 Honor · Vane yields under pressure',
            requires: { stat: 'trust', min: 45, label: '45 Trust' },
            delta: { trust: 22, honor: 12 },
            setFlag: 'vane_tenants',
            recordDecision: {
              chapter: 3,
              title: 'The Grain Blockade',
              choice: 'Turned the commoners against the blockade, forcing Lord Vane to open his granaries.',
              tone: 'mercy',
            },
            triggerAction: 'advance_quest',
          },
          {
            id: 'vane_duel',
            text: 'Demand Trial by Combat against Ser Malakor.',
            subtext: 'Fight Ser Malakor · +15 Honor on victory',
            setFlag: 'vane_combat',
            recordDecision: {
              chapter: 3,
              title: 'The Grain Blockade',
              choice: 'Broke Lord Vane’s defiance in single combat against his champion, Ser Malakor.',
              tone: 'iron',
            },
            triggerAction: 'spawn_malakor',
          },
        ],
      },
    };
  }

  if (stepId === 'c3_return' && npcId === 'chancellor_osgood') {
    return {
      root: {
        id: 'root',
        speaker: 'Chancellor Osgood',
        role: 'Keeper of the Seal',
        portraitTone: 'gold',
        text: [
          'The wagons are rolling through the gatehouse as we speak. Bakers lit their ovens in the lower ward for the first time in a fortnight.',
          'Kneel, son of Redbrook. By the authority of the realm—and the witness of this courtyard—rise as a Knight of the March, bearing the stag crest upon your shield.',
        ],
        choices: [
          {
            id: 'rise_knight',
            text: 'Rise and swear the Knight’s Oath.',
            subtext: 'Promoted to Knight of the March · Steel Plate & Heraldic Shield',
            delta: { honor: 15, influence: 12, weaponTier: 3 },
            triggerAction: 'promote_knight',
          },
        ],
      },
    };
  }

  // CHAPTER 4
  if (stepId === 'c4_osgood' && npcId === 'chancellor_osgood') {
    return {
      root: {
        id: 'root',
        speaker: 'Chancellor Osgood',
        role: 'Keeper of the Seal',
        portraitTone: 'crimson',
        text: [
          'King Edric passed quietly an hour before matins. His seal is wax, his heir is barely ten winters old, and Duke Morrick’s mercenaries are already crossing the southern heath.',
          'The Great Council has named you Baron of Redbrook—not for your bloodline, but because men actually follow you. Ride down to Aldric, gather grain and stout arms, then hold the Gatehouse.',
        ],
        choices: [
          {
            id: 'accept_baron',
            text: 'Accept the Barony and ride to rally Redbrook.',
            subtext: 'Promoted to Baron of Redbrook · Gilded Plate & Mantle',
            delta: { influence: 15, draughts: 2, weaponTier: 4 },
            triggerAction: 'promote_baron',
          },
        ],
      },
    };
  }

  if (stepId === 'c4_rally' && npcId === 'elder_aldric') {
    return {
      root: {
        id: 'root',
        speaker: 'Elder Aldric',
        role: 'Village Elder of Redbrook',
        portraitTone: 'sage',
        text: [
          'A Baron of our own forge—your father would have broken his hammer grinning. The whole village heard the tolling bell from the citadel.',
          'Take every healing draught our apothecary brewed and every young lad who can hold a pike. Go break Morrick at the archway before he burns the valley.',
        ],
        choices: [
          {
            id: 'rally_men',
            text: 'Thank you, Aldric. Hold the women and children inside the mill.',
            subtext: '+2 Draughts · Full Vitality · Defend the Castle Gatehouse',
            delta: { trust: 15, draughts: 2, health: 160 },
            triggerAction: 'spawn_gate_vanguard',
          },
        ],
      },
    };
  }

  if (stepId === 'c4_captives' && npcId === 'captain_halvard') {
    return {
      root: {
        id: 'root',
        speaker: 'Captain Halvard',
        role: 'Commander of the Watch',
        portraitTone: 'iron',
        text: [
          'The archway is clear. Half of Morrick’s vanguard threw down their axes the moment Ser Derrick fell. Twenty-four men kneel in chains beneath the gatehouse.',
          'Your order carries the seal of the Council now, my lord. How do we deal with captive mercenaries?',
        ],
        choices: [
          {
            id: 'cap_spare',
            text: 'Spare them and offer honest pay beneath your banner.',
            subtext: '+20 Trust · +12 Honor · Morrick loses loyal swords',
            delta: { trust: 20, honor: 12 },
            setFlag: 'vanguard_spared',
            recordDecision: {
              chapter: 4,
              title: 'The Gatehouse Captives',
              choice: 'Showed mercy to the defeated vanguard and folded them into the royal watch.',
              tone: 'mercy',
            },
            triggerAction: 'promote_protector',
          },
          {
            id: 'cap_ransom',
            text: 'Ransom the officers back to Morrick’s purse.',
            subtext: '+90 Silver · +15 Influence',
            delta: { silver: 90, influence: 15 },
            setFlag: 'vanguard_ransom',
            recordDecision: {
              chapter: 4,
              title: 'The Gatehouse Captives',
              choice: 'Ransomed captured officers to fill the war treasury and fund the citadel.',
              tone: 'pragmatic',
            },
            triggerAction: 'promote_protector',
          },
          {
            id: 'cap_execute',
            text: 'Hang the captains at dawn as a warning to rebels.',
            subtext: '+22 Influence · -15 Honor · -10 Trust',
            delta: { influence: 22, honor: -15, trust: -10 },
            setFlag: 'vanguard_executed',
            recordDecision: {
              chapter: 4,
              title: 'The Gatehouse Captives',
              choice: 'Executed the rebel captains to project unyielding royal authority.',
              tone: 'iron',
            },
            triggerAction: 'promote_protector',
          },
        ],
      },
    };
  }

  // CHAPTER 5
  if (stepId === 'c5_doctrine' && npcId === 'lady_rowena') {
    return {
      root: {
        id: 'root',
        speaker: 'Lady Rowena',
        role: 'Steward of Coin',
        portraitTone: 'gold',
        text: [
          'The Iron Council has cast its vote: Lord Protector, Warden of Aldenmere. Duke Morrick stands alone on the upper terrace with his household guard.',
          'Before you claim the throne, name the law that will bind the realm after the duel. The lords will carry your words to every shire by nightfall.',
        ],
        choices: [
          {
            id: 'doc_charter',
            text: 'The People’s Charter — fixed levies, honest courts, open granaries.',
            subtext: '+20 Trust · +15 Honor',
            delta: { trust: 20, honor: 15 },
            setFlag: 'doctrine_charter',
            recordDecision: {
              chapter: 5,
              title: 'Doctrine of the Realm',
              choice: 'Swore the People’s Charter, binding noble taxes to common justice.',
              tone: 'mercy',
            },
            triggerAction: 'advance_quest',
          },
          {
            id: 'doc_order',
            text: 'The Iron Order — a single standing army answerable only to the Crown.',
            subtext: '+25 Influence · +20 Max Vitality',
            delta: { influence: 25, maxHealth: 20, health: 20 },
            setFlag: 'doctrine_iron',
            recordDecision: {
              chapter: 5,
              title: 'Doctrine of the Realm',
              choice: 'Proclaimed the Iron Order, uniting the valley under one royal banner.',
              tone: 'iron',
            },
            triggerAction: 'advance_quest',
          },
          {
            id: 'doc_compact',
            text: 'The Merchant Compact — free river trade and lower bridge tolls.',
            subtext: '+120 Silver · +15 Influence',
            delta: { silver: 120, influence: 15 },
            setFlag: 'doctrine_compact',
            recordDecision: {
              chapter: 5,
              title: 'Doctrine of the Realm',
              choice: 'Enacted the Merchant Compact to rebuild Aldenmere’s treasury and roads.',
              tone: 'pragmatic',
            },
            triggerAction: 'advance_quest',
          },
        ],
      },
    };
  }

  if (stepId === 'c5_duel' && npcId === 'duke_morrick') {
    const weakenHint =
      flags.includes('smuggler_informant') || flags.includes('vanguard_spared')
        ? 'Your informants and mercy already thinned Morrick’s ranks.'
        : 'Meet the Duke in steel before the throne dais.';
    return {
      root: {
        id: 'root',
        speaker: 'Duke Morrick',
        role: 'Claimant of the Iron House',
        portraitTone: 'crimson',
        text: [
          'So it ends on cold limestone between a duke’s bloodline and a blacksmith’s orphan. Do you think a crown rests lightly on calloused hands?',
          'No more councils. No more parchment. If Aldenmere wants a king, let it watch us bleed for it.',
        ],
        choices: [
          {
            id: 'morrick_fight',
            text: 'Draw your greatsword and settle the succession.',
            subtext: weakenHint,
            triggerAction: 'spawn_morrick_duel',
          },
        ],
      },
    };
  }

  // CHAPTER 6
  if (stepId === 'c6_crown' && npcId === 'chancellor_osgood') {
    return {
      root: {
        id: 'root',
        speaker: 'Chancellor Osgood',
        role: 'Keeper of the Seal',
        portraitTone: 'gold',
        text: [
          'Duke Morrick yields. The banners of the Three Houses have been lowered beneath the Golden Stag of Redbrook. From the village hearth to the high keep, the valley is quiet at last.',
          'Before you stands the Iron-and-Gold Crown of Aldenmere. How shall your final judgment over Duke Morrick be entered into the chronicle?',
        ],
        choices: [
          {
            id: 'verdict_imprison',
            text: 'Confine Morrick lawfully inside the north tower for life.',
            subtext: '+20 Honor · Claim the Crown',
            delta: { honor: 20 },
            recordDecision: {
              chapter: 6,
              title: 'The Fate of Duke Morrick',
              choice: 'Held Duke Morrick under lawful confinement, honoring the courts of the realm.',
              tone: 'just',
            },
            triggerAction: 'coronation',
          },
          {
            id: 'verdict_exile',
            text: 'Exile him across the narrow sea with stripped lands.',
            subtext: '+20 Trust · +10 Influence · Claim the Crown',
            delta: { trust: 20, influence: 10 },
            recordDecision: {
              chapter: 6,
              title: 'The Fate of Duke Morrick',
              choice: 'Exiled Duke Morrick across the sea to spare the kingdom a martyr.',
              tone: 'mercy',
            },
            triggerAction: 'coronation',
          },
          {
            id: 'verdict_execute',
            text: 'Execute him for high treason before the gathered lords.',
            subtext: '+25 Influence · -10 Honor · Claim the Crown',
            delta: { influence: 25, honor: -10 },
            recordDecision: {
              chapter: 6,
              title: 'The Fate of Duke Morrick',
              choice: 'Executed the rebel duke on the terrace so no rival would ever rise again.',
              tone: 'iron',
            },
            triggerAction: 'coronation',
          },
        ],
      },
    };
  }

  // Fallback ambient conversations for all NPCs
  const ambientLines: Record<string, { role: string; tone: DialogueNode['portraitTone']; line: string }> = {
    elder_aldric: {
      role: 'Village Elder of Redbrook',
      tone: 'sage',
      line:
        chapter >= 6
          ? 'Look down from the ridge, Your Majesty. Smoke rises calmly from every cottage chimney. You remembered where you came from.'
          : 'The barley fields need quiet seasons, lad. Keep your head clear and remember the people who feed the keep.',
    },
    reeve_corvin: {
      role: 'Crown Tax Bailiff',
      tone: 'crimson',
      line:
        chapter >= 4
          ? 'I serve whichever ledger bears the true seal, my lord. The tallies are balanced down to the last copper.'
          : 'Coin keeps the walls standing and the watch paid. Remember that when sentiment clouds your judgment.',
    },
    captain_halvard: {
      role: 'Commander of the Watch',
      tone: 'gold',
      line:
        chapter >= 6
          ? 'The roads are safe from Redbrook to the north ridge, Sire. Never thought I’d salute a king I once bruised in the sparring yard.'
          : 'Keep your shield high and watch the shoulders, never the eyes. A feint wins more duels than brute strength.',
    },
    lady_rowena: {
      role: 'Steward of Coin',
      tone: 'gold',
      line:
        chapter >= 6
          ? 'The royal treasury stands full, the granaries are stocked for two winters, and the council awaits your word.'
          : 'Armies march on silver and barley, not ballads. Guard the realm’s coin as closely as its gatehouse.',
    },
    chancellor_osgood: {
      role: 'Keeper of the Seal',
      tone: 'gold',
      line:
        chapter >= 6
          ? 'Long may you reign, Sovereign of Aldenmere. Walk your valley in peace—every stone knows your name.'
          : 'The laws of Aldenmere outlive every king. Uphold them, and the lords will kneel willingly.',
    },
    lord_vane: {
      role: 'Baron of the West Estates',
      tone: 'slate',
      line: 'The west granaries are open under royal seal. May the coming harvest spare us another hard winter.',
    },
    smuggler_fen: {
      role: 'River Trader',
      tone: 'slate',
      line: 'Nothing slips past the Stone Bridge without my eyes knowing first. Good fortune on the high road.',
    },
    duke_morrick: {
      role: 'Claimant of the Iron House',
      tone: 'crimson',
      line: 'The terrace waits for the brave, not the polite.',
    },
  };

  const info = ambientLines[npcId] || {
    role: 'Citizen of Aldenmere',
    tone: 'slate' as const,
    line: 'A fair wind blows over the valley today.',
  };
  const npcMeta = NPCS.find((n) => n.id === npcId);

  return {
    root: {
      id: 'root',
      speaker: npcMeta?.name || 'Townsperson',
      role: info.role,
      portraitTone: info.tone,
      text: [info.line],
      choices: [{ id: 'close', text: 'Farewell.' }],
    },
  };
}

export interface SovereignChronicle {
  epithet: string;
  subtitle: string;
  opening: string;
  legacy: string;
}

export function computeSovereignChronicle(
  stats: PlayerStats,
  decisions: DecisionRecord[]
): SovereignChronicle {
  const mercyCount = decisions.filter((d) => d.tone === 'mercy' || d.tone === 'just').length;
  const ironCount = decisions.filter((d) => d.tone === 'iron').length;
  const pragCount = decisions.filter((d) => d.tone === 'pragmatic').length;

  if (mercyCount >= ironCount && mercyCount >= pragCount && stats.trust >= 60) {
    return {
      epithet: 'The Beloved Sovereign',
      subtitle: 'Champion of Hearth and Law',
      opening:
        'Born beside the smoking bellows of Redbrook, you rose not by crushing the weak, but by standing between them and the storm.',
      legacy:
        'Under your reign, the granaries remained open, the watchmen served with pride, and mothers taught their children that a crown belongs to those who protect the valley.',
    };
  }
  if (ironCount >= mercyCount && ironCount >= pragCount) {
    return {
      epithet: 'The Iron Sovereign',
      subtitle: 'Warden of Unbroken Steel',
      opening:
        'When hesitation would have torn Aldenmere apart, you answered with steady steel, firm judgment, and an unyielding hand.',
      legacy:
        'No border baron dared raid the King’s Road again. Though the lords whispered in awe behind oak doors, peace held across the valley for thirty uninterrupted winters.',
    };
  }
  if (stats.silver >= 180 || pragCount >= 2) {
    return {
      epithet: 'The Architect King',
      subtitle: 'Master of Coin and Pact',
      opening:
        'While rivals traded blood for pride, you weighed silver, grain, and leverage with the quiet precision of a seasoned statesman.',
      legacy:
        'Stone bridges replaced timber crossings, river trade doubled within three summers, and Aldenmere prospered into the richest valley in the northern marches.',
    };
  }
  return {
    epithet: 'The Unifier of Aldenmere',
    subtitle: 'First of the Redbrook Line',
    opening:
      'From humble freeman to squire, knight, baron, and lord protector, every rank was bought with sweat, honesty, and courage.',
    legacy:
      'By balancing law, mercy, and strength, you ended the succession war before frost returned and forged a dynasty rooted in the valley itself.',
  };
}
