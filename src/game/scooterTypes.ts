export type GamePhase = 'TITLE' | 'STACK' | 'RIDE' | 'VICTORY' | 'TOPPLED';

export type Difficulty = 'easy' | 'medium';

export type CargoKind =
  | 'suitcase'
  | 'marco'
  | 'melons'
  | 'grandma'
  | 'cake'
  | 'pizza'
  | 'guitar'
  | 'laundry'
  | 'monstera'
  | 'pug'
  | 'tuba'
  | 'mattress'
  | 'chickens'
  | 'fridge';

export interface CargoDef {
  kind: CargoKind;
  name: string;
  w: number; // px width
  h: number; // px height
  mass: number;
  grip: number; // higher = easier to balance
  points: number;
  quip: string;
  soundType: 'wood' | 'boing' | 'honk' | 'cluck' | 'bark' | 'squish' | 'metal' | 'voice';
  isPassenger?: boolean;
}

export type RouteRegion =
  | 'Coast'
  | 'Town'
  | 'Grove'
  | 'Cliffs'
  | 'Alpine'
  | 'Sunset';

export interface RouteDef {
  id: number;
  name: string;
  subtitle: string;
  region: RouteRegion;
  difficulty: Difficulty;
  minStack: number;
  targetStack: number;
  distance: number; // meters
  hillAmp: number;
  bumpCount: number;
  puddleCount: number;
  birdCount: number;
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  accent: string;
  isSunset?: boolean;
}

export interface StackedItem {
  id: number;
  def: CargoDef;
  offsetX: number; // horizontal offset from the item directly below
  baseY: number; // height from scooter rack up to bottom of this item
  tilt: number; // current visual tilt angle (rad)
  tiltVel: number;
  squash: number; // 0..1 landing squash animation
  faceState: 'happy' | 'nervous' | 'panic';
  blinkTimer: number;
  droppedAt: number;
}

export interface FallingItem {
  def: CargoDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  life: number;
}

export interface RoadObstacle {
  id: number;
  type: 'bump' | 'puddle' | 'coin' | 'bird' | 'boost' | 'ramp' | 'cone' | 'banana' | 'cat' | 'ball' | 'laundryline';
  x: number; // world meters
  yOffset: number; // for flying birds/coins
  width: number;
  triggered: boolean;
  scared?: boolean;
  scareVy?: number;
  vx?: number;
}

export interface ScooterTheme {
  id: string;
  name: string;
  body: string;
  trim: string;
  helmet: string;
  scarf: string;
  jacket: string;
  costCoins: number;
  unlockStars?: number;
  tag: string;
}

export interface RouteGoal {
  kind: 'coins' | 'birds' | 'extra_stack' | 'clean' | 'boosts';
  target: number;
  label: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'rect' | 'feather' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RouteProgress {
  bestScore: number;
  stars: number; // 0..3
  completed: boolean;
}

export interface GameSnapshot {
  phase: GamePhase;
  difficulty: Difficulty;
  routeIndex: number;
  route: RouteDef;
  stackedCount: number;
  minStack: number;
  targetStack: number;
  nextCargo: CargoDef | null;
  lastQuip: string | null;
  distance: number;
  totalDistance: number;
  speedKmh: number;
  coins: number;
  coinBank: number;
  score: number;
  balanceRatio: number; // 0 = steady, 1 = topple limit
  balanceLabel: 'Steady' | 'Wobbly' | 'Tipping!';
  lostCount: number;
  maxAllowedLoss: number;
  starsEarned: number;
  muted: boolean;
  progressByRoute: Record<number, RouteProgress>;
  toppleReason: string | null;
  hornReady: boolean;
  stackCombo: number;
  bestStreak: number;
  airTimeActive: boolean;
  boostActive: boolean;
  windStrength: number; // -1..1
  activeScooterId: string;
  unlockedScooters: string[];
  routeGoal: RouteGoal;
  goalProgress: number;
  goalDone: boolean;
  newUnlockName: string | null;
}
