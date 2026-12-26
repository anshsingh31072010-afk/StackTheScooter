export enum RankId {
  Freeman = 'freeman',
  Squire = 'squire',
  Knight = 'knight',
  Baron = 'baron',
  Protector = 'protector',
  King = 'king',
}

export enum GamePhase {
  Title = 'title',
  Playing = 'playing',
  Dialogue = 'dialogue',
  ChapterCard = 'chapter_card',
  RankUp = 'rank_up',
  Coronation = 'coronation',
  Defeated = 'defeated',
}

export type LightingMood = 'morning' | 'afternoon' | 'dusk' | 'dawn' | 'golden';

export interface PlayerStats {
  silver: number;
  honor: number;
  trust: number;
  influence: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  draughts: number;
  weaponTier: number; // 0 = wooden club/knife, 1 = iron blade, 2 = garrison steel, 3 = knight arming sword, 4 = baron gilded, 5 = royal greatsword
  enemiesDefeated: number;
  parriesLanded: number;
}

export interface StatDelta {
  silver?: number;
  honor?: number;
  trust?: number;
  influence?: number;
  draughts?: number;
  health?: number;
  maxHealth?: number;
  weaponTier?: number;
}

export interface StatRequirement {
  stat: 'silver' | 'honor' | 'trust' | 'influence';
  min: number;
  label: string;
}

export interface DialogueChoice {
  id: string;
  text: string;
  subtext?: string;
  delta?: StatDelta;
  requires?: StatRequirement;
  nextNodeId?: string;
  setFlag?: string;
  recordDecision?: {
    chapter: number;
    title: string;
    choice: string;
    tone: 'just' | 'pragmatic' | 'iron' | 'mercy';
  };
  triggerAction?:
    | 'advance_quest'
    | 'spawn_bridge_bandits'
    | 'start_sparring'
    | 'spawn_raiders'
    | 'spawn_malakor'
    | 'spawn_gate_vanguard'
    | 'spawn_morrick_duel'
    | 'promote_squire'
    | 'promote_knight'
    | 'promote_baron'
    | 'promote_protector'
    | 'coronation'
    | 'buy_draught'
    | 'rest_heal';
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  portraitTone: 'gold' | 'iron' | 'sage' | 'crimson' | 'slate';
  text: string[];
  choices: DialogueChoice[];
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  position: [number, number]; // x, z
  facing: number; // radians
  appearance: 'elder' | 'smith' | 'bailiff' | 'captain' | 'lady' | 'lord' | 'chancellor' | 'duke' | 'smuggler';
  tunicColor: number;
  cloakColor?: number;
  hairColor: number;
  armorTier: number;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  role: string;
  position: [number, number];
  maxHealth: number;
  damage: number;
  speed: number;
  attackWindup: number;
  attackCooldown: number;
  scale: number;
  appearance: 'bandit' | 'raider' | 'knight_boss' | 'soldier' | 'duke_boss';
  tunicColor: number;
  armorTier: number;
}

export interface QuestStep {
  id: string;
  chapter: number;
  title: string;
  objective: string;
  targetType: 'npc' | 'combat' | 'location';
  targetNpcId?: string;
  targetPos: [number, number];
  targetLabel: string;
  hint?: string;
}

export interface ChapterDefinition {
  number: number;
  roman: string;
  title: string;
  rank: RankId;
  rankLabel: string;
  yearText: string;
  summary: string;
  mood: LightingMood;
}

export interface DecisionRecord {
  chapter: number;
  title: string;
  choice: string;
  tone: 'just' | 'pragmatic' | 'iron' | 'mercy';
}

export interface SaveData {
  version: number;
  chapter: number;
  stepIndex: number;
  rank: RankId;
  stats: PlayerStats;
  flags: string[];
  decisions: DecisionRecord[];
  freeRoam: boolean;
  playerPos: [number, number];
}

export interface NearbyPrompt {
  label: string;
  sublabel?: string;
  type: 'npc' | 'shrine' | 'forge';
  npcId?: string;
}

export interface EnemyHudInfo {
  name: string;
  role: string;
  health: number;
  maxHealth: number;
  isBoss: boolean;
  staggered: boolean;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'gold' | 'green' | 'red' | 'slate';
}

export interface MapNpcPin {
  id: string;
  name: string;
  x: number;
  z: number;
  isQuestTarget: boolean;
}

export interface MapEnemyPin {
  x: number;
  z: number;
  isBoss: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  chapter: ChapterDefinition;
  quest: QuestStep;
  rankLabel: string;
  stats: PlayerStats;
  nearbyPrompt: NearbyPrompt | null;
  activeDialogue: DialogueNode | null;
  activeDialogueFlags: string[];
  activeEnemiesCount: number;
  focusedEnemy: EnemyHudInfo | null;
  distanceToObjective: number;
  objectiveScreenAngle: number; // angle relative to player camera forward in radians
  zoneName: string;
  isBlocking: boolean;
  isInCombat: boolean;
  muted: boolean;
  freeRoam: boolean;
  decisions: DecisionRecord[];
  completedStepIds: string[];
  rankUpInfo: { rank: RankId; title: string; subtitle: string; perks: string } | null;
  toasts: ToastMessage[];
  hasSave: boolean;
  playerX: number;
  playerZ: number;
  playerFacing: number;
  mapNpcs: MapNpcPin[];
  mapEnemies: MapEnemyPin[];
}

export interface WorldLandmark {
  name: string;
  x: number;
  z: number;
  radius: number;
}
