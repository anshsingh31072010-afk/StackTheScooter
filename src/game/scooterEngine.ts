import { ScooterAudio } from './scooterAudio';
import { CARGO_DEFS, createCargoQueue, getRouteGoal, ROUTES, SCOOTER_THEMES } from './scooterData';
import { drawCargoItem, drawCoastalBackground, drawScooterAndRider } from './scooterDraw';
import {
  CargoDef,
  Difficulty,
  FallingItem,
  FloatingText,
  GamePhase,
  GameSnapshot,
  Particle,
  RoadObstacle,
  RouteProgress,
  ScooterTheme,
  StackedItem,
} from './scooterTypes';

const SAVE_KEY = 'stack_the_scooter_progress_v1';
const META_KEY = 'stack_the_scooter_meta_v1';
const PX_PER_METER = 48;

export class ScooterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: GameSnapshot) => void;
  private audio = new ScooterAudio();

  private w = 1280;
  private h = 720;
  private dpr = 1;

  // Game state
  private phase: GamePhase = 'TITLE';
  private routeIndex = 0;
  private difficulty: Difficulty = 'easy';
  private progressByRoute: Record<number, RouteProgress> = {};

  // Stack phase
  private cargoQueue: CargoDef[] = [];
  private stacked: StackedItem[] = [];
  private falling: FallingItem[] = [];
  private activeDrop: {
    def: CargoDef;
    xOffset: number; // relative to rack center
    y: number;
    vy: number;
    swaying: boolean;
  } | null = null;
  private cranePhase = 0;
  private lastQuip: string | null = null;
  private quipTimer = 0;
  private nextItemId = 1;

  // Ride phase
  private distance = 0; // meters
  private speed = 0; // m/s
  private wheelAngle = 0;
  private scooterLean = 0; // player lean input -1..1
  private roadSlope = 0;
  private scooterBounce = 0;
  private scooterBounceVel = 0;
  private towerAngle = 0; // global tower sway (rad)
  private towerAngVel = 0;
  private warningTimer = 0;
  private coins = 0;
  private bonusScore = 0;
  private lostCount = 0;
  private obstacles: RoadObstacle[] = [];
  private toppleReason: string | null = null;
  private hornCooldown = 0;
  private hornWaveTimer = 0;
  private exhaustTimer = 0;
  private cameraShake = 0;
  private starsEarned = 0;

  // Exciting progression & arcade juice
  private coinBank = 0;
  private unlockedScooters: string[] = ['mint'];
  private activeScooterId = 'mint';
  private stackCombo = 0;
  private bestStreak = 0;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private boostTimer = 0;
  private airY = 0;
  private airVy = 0;
  private windStrength = 0;
  private windTarget = 0;
  private windTimer = 6;
  private birdsShooed = 0;
  private boostsHit = 0;
  private goalAwarded = false;
  private newUnlockName: string | null = null;

  // FX
  private particles: Particle[] = [];
  private floats: FloatingText[] = [];

  // Input
  private keys = new Set<string>();
  private touchControls = {
    throttle: false,
    brake: false,
    leanLeft: false,
    leanRight: false,
  };
  private manualCraneX: number | null = null;

  // Loop
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private lastPush = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onSnapshot = onSnapshot;
    this.loadProgress();
    this.resize();
    this.prepareTitleDemo();
    this.bindEvents();
    this.lastTime = performance.now();
    this.pushSnapshot(true);
    this.loop();
  }

  private loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        this.progressByRoute = JSON.parse(raw);
      }
      const metaRaw = localStorage.getItem(META_KEY);
      if (metaRaw) {
        const meta = JSON.parse(metaRaw);
        if (typeof meta.coinBank === 'number') this.coinBank = meta.coinBank;
        if (typeof meta.bestStreak === 'number') this.bestStreak = meta.bestStreak;
        if (Array.isArray(meta.unlockedScooters) && meta.unlockedScooters.length > 0) {
          this.unlockedScooters = meta.unlockedScooters;
        }
        if (typeof meta.activeScooterId === 'string') {
          this.activeScooterId = meta.activeScooterId;
        }
      }
    } catch {
      this.progressByRoute = {};
    }
  }

  private saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.progressByRoute));
      localStorage.setItem(
        META_KEY,
        JSON.stringify({
          coinBank: this.coinBank,
          bestStreak: this.bestStreak,
          unlockedScooters: this.unlockedScooters,
          activeScooterId: this.activeScooterId,
        })
      );
    } catch {
      // ignore
    }
  }

  private getActiveTheme(): ScooterTheme {
    return SCOOTER_THEMES.find((t) => t.id === this.activeScooterId) || SCOOTER_THEMES[0];
  }

  private getTotalStars(): number {
    return Object.values(this.progressByRoute).reduce((sum, p) => sum + (p?.stars || 0), 0);
  }

  public selectOrBuyScooter(themeId: string): boolean {
    this.audio.unlock();
    const theme = SCOOTER_THEMES.find((t) => t.id === themeId);
    if (!theme) return false;
    if (this.unlockedScooters.includes(themeId)) {
      this.activeScooterId = themeId;
      this.saveProgress();
      this.audio.playCoin(2);
      this.pushSnapshot(true);
      return true;
    }
    const starsOk = theme.unlockStars !== undefined && this.getTotalStars() >= theme.unlockStars;
    if (starsOk || this.coinBank >= theme.costCoins) {
      if (!starsOk) this.coinBank -= theme.costCoins;
      this.unlockedScooters = [...this.unlockedScooters, themeId];
      this.activeScooterId = themeId;
      this.saveProgress();
      this.audio.playUnlock();
      this.pushSnapshot(true);
      return true;
    }
    return false;
  }

  private getRoute() {
    return ROUTES[this.routeIndex] || ROUTES[0];
  }

  private getMaxAllowedLoss(): number {
    return this.difficulty === 'easy' ? 2 : 1;
  }

  private resize = () => {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private pointerDownPos: { x: number; y: number; dragged: boolean } | null = null;

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.audio.unlock();
    this.keys.add(e.code);

    if (e.code === 'Space') {
      if (this.phase === 'STACK') {
        e.preventDefault();
        this.dropActiveCargo();
      } else if (this.phase === 'RIDE') {
        e.preventDefault();
        this.honkHorn();
      }
    }
    if (e.code === 'Enter' && this.phase === 'STACK' && this.canStartRide()) {
      this.startRide();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.phase === 'STACK') {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.pointerDownPos = { x: px, y: py, dragged: false };
      if (e.pointerType === 'touch') {
        const s = this.getVisualScale();
        const rackScreenX = this.getScooterScreenX() - 46 * s;
        this.manualCraneX = Math.max(-78, Math.min(78, (px - rackScreenX) / s));
      } else {
        const s = this.getVisualScale();
        const rackScreenX = this.getScooterScreenX() - 46 * s;
        if (Math.abs(px - rackScreenX) < 200) {
          this.manualCraneX = Math.max(-78, Math.min(78, (px - rackScreenX) / s));
        }
        this.dropActiveCargo();
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'STACK') return;
    if (e.pointerType !== 'touch' && e.buttons === 0) return;
    if (!this.pointerDownPos && e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    if (this.pointerDownPos && Math.abs(px - this.pointerDownPos.x) > 8) {
      this.pointerDownPos.dragged = true;
    }
    const s = this.getVisualScale();
    const rackScreenX = this.getScooterScreenX() - 46 * s;
    this.manualCraneX = Math.max(-78, Math.min(78, (px - rackScreenX) / s));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.phase === 'STACK' && e.pointerType === 'touch' && this.pointerDownPos) {
      this.dropActiveCargo();
    }
    this.pointerDownPos = null;
    this.manualCraneX = null;
  };

  // Show a cute live stacked scooter cruising on the title screen!
  private prepareTitleDemo() {
    this.phase = 'TITLE';
    this.stacked = [];
    this.falling = [];
    this.distance = 0;
    this.speed = 3.2;
    const demoKinds = ['suitcase', 'melons', 'marco', 'pug'];
    let y = 0;
    demoKinds.forEach((kind, i) => {
      const def = CARGO_DEFS.find((c) => c.kind === kind)!;
      this.stacked.push({
        id: this.nextItemId++,
        def,
        offsetX: (i % 2 === 0 ? -1 : 1) * 4,
        baseY: y,
        tilt: 0,
        tiltVel: 0,
        squash: 0,
        faceState: 'happy',
        blinkTimer: Math.random() * 3,
        droppedAt: this.elapsed,
      });
      y += def.h - 4;
    });
    this.activeDrop = null;
    this.audio.updateEngine(false, 0);
  }

  // ── Public UI actions ───────────────────────────────────────────────
  public setRoute(index: number) {
    this.routeIndex = Math.max(0, Math.min(ROUTES.length - 1, index));
    this.difficulty = ROUTES[this.routeIndex].difficulty;
    this.pushSnapshot(true);
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
    this.pushSnapshot(true);
  }

  public startStacking(routeIdx?: number) {
    this.audio.unlock();
    if (routeIdx !== undefined) this.routeIndex = routeIdx;
    const route = this.getRoute();
    this.phase = 'STACK';
    this.stacked = [];
    this.falling = [];
    this.particles = [];
    this.floats = [];
    this.distance = 0;
    this.speed = 0;
    this.towerAngle = 0;
    this.towerAngVel = 0;
    this.warningTimer = 0;
    this.coins = 0;
    this.bonusScore = 0;
    this.lostCount = 0;
    this.stackCombo = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.boostTimer = 0;
    this.airY = 0;
    this.airVy = 0;
    this.windStrength = 0;
    this.windTarget = 0;
    this.windTimer = 5 + Math.random() * 3;
    this.birdsShooed = 0;
    this.boostsHit = 0;
    this.goalAwarded = false;
    this.newUnlockName = null;
    this.toppleReason = null;
    this.scooterBounce = 0;
    this.scooterBounceVel = 0;
    this.lastQuip = 'Hit dead-center for a PERFECT streak!';
    this.quipTimer = 3.2;
    this.cargoQueue = createCargoQueue(this.routeIndex, route.targetStack + 5);
    this.spawnNextCargo();
    this.audio.updateEngine(false, 0);
    this.pushSnapshot(true);
  }

  public backToTitle() {
    this.prepareTitleDemo();
    this.pushSnapshot(true);
  }

  public canStartRide(): boolean {
    return this.stacked.length >= this.getRoute().minStack;
  }

  public startRide() {
    this.audio.unlock();
    if (!this.canStartRide()) return;
    this.phase = 'RIDE';
    this.activeDrop = null;
    this.distance = 0;
    this.speed = this.difficulty === 'easy' ? 4.2 : 3.2;
    this.towerAngle = 0;
    this.towerAngVel = 0;
    this.warningTimer = 0;
    this.lostCount = 0;
    this.boostTimer = 0;
    this.airY = 0;
    this.airVy = 0;
    this.windStrength = 0;
    this.windTarget = 0;
    this.windTimer = 5 + Math.random() * 3;
    this.birdsShooed = 0;
    this.boostsHit = 0;
    this.goalAwarded = false;
    this.generateObstacles();
    this.honkHorn();
    this.addFloat(this.getScooterScreenX() + 40, this.getRoadY(0) - 160, 'ANDIAMO!', '#e5483b');
    this.pushSnapshot(true);
  }

  public dropActiveCargo() {
    if (this.phase !== 'STACK' || !this.activeDrop || !this.activeDrop.swaying) return;
    this.activeDrop.swaying = false;
    this.activeDrop.vy = 180;
    this.manualCraneX = null;
  }

  public honkHorn() {
    if (this.hornCooldown > 0) return;
    this.audio.unlock();
    this.audio.playHorn();
    this.hornCooldown = 0.85;
    this.hornWaveTimer = 0.55;
    this.addFloat(this.getScooterScreenX() + 72, this.getRoadY(this.distance) - 110, 'BEEP-BEEP!', '#f2a922');

    // Happy jump for passengers!
    this.stacked.forEach((s) => {
      if (s.def.isPassenger) s.squash = 0.65;
    });

    // Scare nearby birds, wake sleeping cats, and honk cones aside!
    let scaredAny = false;
    for (const obs of this.obstacles) {
      if (obs.triggered || obs.scared) continue;
      if (obs.x <= this.distance - 1 || obs.x >= this.distance + 13) continue;

      if (obs.type === 'bird') {
        obs.scared = true;
        obs.triggered = true;
        obs.scareVy = -320;
        scaredAny = true;
        this.birdsShooed++;
        this.bonusScore += 60;
        this.spawnBurst(
          this.worldToScreenX(obs.x),
          this.getRoadY(obs.x) - 22,
          '#ffffff',
          8,
          'feather'
        );
      } else if (obs.type === 'cat') {
        obs.scared = true;
        obs.triggered = true;
        obs.scareVy = -260;
        this.bonusScore += 70;
        this.audio.playMeow();
        this.spawnBurst(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - 18, '#f5a962', 8);
        this.addFloat(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - 64, 'Meow! +70', '#d98218');
      } else if (obs.type === 'cone') {
        obs.scared = true;
        obs.triggered = true;
        obs.scareVy = -210;
        obs.vx = 5.5;
        this.bonusScore += 45;
        this.audio.playClatter();
        this.addFloat(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - 52, '+45 Clear!', '#26a69a');
      }
    }
    if (scaredAny) {
      this.addFloat(this.getScooterScreenX() + 140, this.getRoadY(this.distance) - 140, '+60 Shooed!', '#26a69a');
    }
  }

  public setTouchControl(name: keyof ScooterEngine['touchControls'], value: boolean) {
    this.audio.unlock();
    this.touchControls[name] = value;
  }

  public toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.pushSnapshot(true);
  }

  public nextRoute() {
    const next = (this.routeIndex + 1) % ROUTES.length;
    this.startStacking(next);
  }

  // ── Geometry & terrain helpers ──────────────────────────────────────
  private getVisualScale(): number {
    // Keep scooter, stacked tower, and crane comfortably framed on narrow phones and short landscape screens
    const wScale = this.w / 620;
    const hScale = this.h / 640;
    return Math.max(0.62, Math.min(1, Math.min(wScale, hScale)));
  }

  private getEffectivePxPerMeter(): number {
    return PX_PER_METER * Math.max(0.68, Math.min(1, this.w / 680));
  }

  private getScooterScreenX(): number {
    if (this.phase === 'STACK') {
      return this.w < 640 ? this.w * 0.54 : this.w * 0.44;
    }
    return this.w < 640 ? Math.max(115, this.w * 0.28) : Math.max(190, Math.min(340, this.w * 0.28));
  }

  private worldToScreenX(worldMeters: number): number {
    return this.getScooterScreenX() + (worldMeters - this.distance) * this.getEffectivePxPerMeter();
  }

  private getRoadY(worldMeters: number): number {
    const route = this.getRoute();
    // Leave generous vertical room for thumb controls on mobile portrait & short landscape screens
    const isNarrow = this.w < 640;
    const isShort = this.h < 500;
    const base = isShort ? this.h * 0.72 : isNarrow ? this.h * 0.70 : this.h * 0.78;
    if (this.phase === 'STACK') return base;
    if (worldMeters < 8) return base;
    const fade = Math.min(1, (worldMeters - 8) / 14);
    const ampScale = this.getVisualScale();
    const wave =
      Math.sin(worldMeters * 0.095) * route.hillAmp * ampScale +
      Math.sin(worldMeters * 0.043 + 1.2) * (route.hillAmp * 0.55 * ampScale);
    return base - wave * fade;
  }

  private getTopOfStackY(): number {
    if (this.stacked.length === 0) return 0;
    const top = this.stacked[this.stacked.length - 1];
    return top.baseY + top.def.h - 4;
  }

  private spawnNextCargo() {
    const next = this.cargoQueue.shift() || CARGO_DEFS[Math.floor(Math.random() * CARGO_DEFS.length)];
    const stackH = this.getTopOfStackY();
    const s = this.getVisualScale();
    const desiredScreenCraneY = this.getRoadY(0) - (68 + stackH + 115) * s;
    const craneY = Math.min(this.h * 0.26, desiredScreenCraneY);
    this.activeDrop = {
      def: next,
      xOffset: 0,
      y: Math.max(this.w < 640 ? 112 : 92, craneY),
      vy: 0,
      swaying: true,
    };
  }

  private generateObstacles() {
    this.obstacles = [];
    const route = this.getRoute();
    let id = 1;
    const usableStart = 22;
    const usableEnd = route.distance - 20;

    // Speed bumps spaced evenly & fairly
    for (let i = 0; i < route.bumpCount; i++) {
      const t = (i + 0.5) / route.bumpCount;
      const x = usableStart + t * (usableEnd - usableStart) + (Math.random() - 0.5) * 8;
      this.obstacles.push({ id: id++, type: 'bump', x, yOffset: 0, width: 1.8, triggered: false });
    }

    // Puddles
    for (let i = 0; i < route.puddleCount; i++) {
      const t = (i + 0.35) / route.puddleCount;
      const x = usableStart + t * (usableEnd - usableStart) + (Math.random() - 0.5) * 10;
      this.obstacles.push({ id: id++, type: 'puddle', x, yOffset: 0, width: 2.3, triggered: false });
    }

    // Crossing pigeons / seagulls (shoo them with horn!)
    for (let i = 0; i < route.birdCount; i++) {
      const t = (i + 0.65) / route.birdCount;
      const x = usableStart + t * (usableEnd - usableStart) + (Math.random() - 0.5) * 9;
      this.obstacles.push({ id: id++, type: 'bird', x, yOffset: 0, width: 1.2, triggered: false, scared: false });
    }

    // Orange traffic cones (honk to clear or bonk!)
    const coneCount = 2 + Math.floor(route.id / 10);
    for (let i = 0; i < coneCount; i++) {
      const t = (i + 0.28) / coneCount;
      const x = usableStart + 10 + t * Math.max(40, usableEnd - usableStart - 20) + (Math.random() - 0.5) * 6;
      this.obstacles.push({ id: id++, type: 'cone', x, yOffset: 0, width: 1.0, triggered: false, scared: false });
    }

    // Classic slapstick banana peels
    const bananaCount = 1 + Math.floor(route.id / 9);
    for (let i = 0; i < bananaCount; i++) {
      const t = (i + 0.54) / bananaCount;
      const x = usableStart + 14 + t * Math.max(40, usableEnd - usableStart - 28) + (Math.random() - 0.5) * 8;
      this.obstacles.push({ id: id++, type: 'banana', x, yOffset: 0, width: 1.0, triggered: false });
    }

    // Snoozing tabby cats (honk to gently wake!)
    const catCount = 1 + Math.floor(route.id / 14);
    for (let i = 0; i < catCount; i++) {
      const t = (i + 0.72) / catCount;
      const x = usableStart + 16 + t * Math.max(40, usableEnd - usableStart - 30) + (Math.random() - 0.5) * 8;
      this.obstacles.push({ id: id++, type: 'cat', x, yOffset: 0, width: 1.2, triggered: false, scared: false });
    }

    // Bouncing beach balls rolling along the lane!
    const ballCount = 1 + Math.floor(route.id / 12);
    for (let i = 0; i < ballCount; i++) {
      const t = (i + 0.48) / ballCount;
      const x = usableStart + 22 + t * Math.max(40, usableEnd - usableStart - 30);
      this.obstacles.push({ id: id++, type: 'ball', x, yOffset: 0, width: 1.1, triggered: false, vx: -0.9 });
    }

    // Low Mediterranean clotheslines (slow down to breeze right under!)
    const lineCount = Math.min(2, route.id >= 2 ? 1 + Math.floor(route.id / 20) : 1);
    for (let i = 0; i < lineCount; i++) {
      const t = (i + 0.6) / lineCount;
      const x = usableStart + 20 + t * Math.max(40, usableEnd - usableStart - 40);
      this.obstacles.push({ id: id++, type: 'laundryline', x, yOffset: 0, width: 2.0, triggered: false });
    }

    // Turbo boost pads (thrilling speed burst!)
    const boostCount = Math.min(3, 1 + Math.floor(route.distance / 150));
    for (let i = 0; i < boostCount; i++) {
      const t = (i + 0.42) / boostCount;
      const x = usableStart + 14 + t * Math.max(40, usableEnd - usableStart - 28);
      this.obstacles.push({ id: id++, type: 'boost', x, yOffset: 0, width: 2.2, triggered: false });
    }

    // Mini coastal stunt ramps
    const rampCount = Math.min(2, 1 + Math.floor(route.id / 12));
    for (let i = 0; i < rampCount; i++) {
      const t = (i + 0.68) / rampCount;
      const x = usableStart + 18 + t * Math.max(40, usableEnd - usableStart - 36);
      this.obstacles.push({ id: id++, type: 'ramp', x, yOffset: 0, width: 2.0, triggered: false });
    }

    // Sparkling golden coins along the lane
    const coinClusters = Math.min(18, 7 + Math.floor(route.distance / 35));
    for (let i = 0; i < coinClusters; i++) {
      const cx = 16 + (i / coinClusters) * (route.distance - 28);
      for (let k = 0; k < 3; k++) {
        this.obstacles.push({
          id: id++,
          type: 'coin',
          x: cx + k * 2.1,
          yOffset: 42 + (k === 1 ? 18 : 0),
          width: 0.9,
          triggered: false,
        });
      }
    }
  }

  private getGoalProgress(): { progress: number; done: boolean } {
    const goal = getRouteGoal(this.getRoute());
    if (goal.kind === 'coins') {
      return { progress: this.coins, done: this.coins >= goal.target };
    }
    if (goal.kind === 'birds') {
      return { progress: this.birdsShooed, done: this.birdsShooed >= goal.target };
    }
    if (goal.kind === 'extra_stack') {
      return { progress: this.stacked.length, done: this.stacked.length >= goal.target };
    }
    if (goal.kind === 'boosts') {
      return { progress: this.boostsHit, done: this.boostsHit >= goal.target };
    }
    return { progress: this.lostCount === 0 ? 1 : 0, done: this.lostCount === 0 };
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle['shape'] = 'circle'
  ) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: shape === 'feather' ? 7 : 4 + Math.random() * 5,
        color,
        life: 0.65 + Math.random() * 0.4,
        maxLife: 1.0,
        gravity: shape === 'feather' ? 140 : 420,
        shape,
      });
    }
  }

  private addFloat(x: number, y: number, text: string, color: string) {
    this.floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  private computeTotalScore(): number {
    const stackPts = this.stacked.reduce((sum, s) => sum + s.def.points, 0);
    const heightBonus = Math.max(0, this.stacked.length - this.getRoute().minStack) * 150;
    return stackPts + heightBonus + this.coins * 35 + this.bonusScore;
  }

  private getToppleLimit(): number {
    // Generous easy-to-medium sway threshold in radians
    return this.difficulty === 'easy' ? 0.56 : 0.42;
  }

  // ── Simulation Tick ─────────────────────────────────────────────────
  private loop = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.render();

    if (now - this.lastPush > 75) {
      this.pushSnapshot(false);
      this.lastPush = now;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    if (this.quipTimer > 0) this.quipTimer -= dt;
    if (this.hornCooldown > 0) this.hornCooldown -= dt;
    if (this.hornWaveTimer > 0) this.hornWaveTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 2.4);

    // Exhaust puffs while engine idling or running
    this.exhaustTimer -= dt;
    if ((this.phase === 'RIDE' || this.phase === 'TITLE') && this.exhaustTimer <= 0) {
      this.exhaustTimer = this.phase === 'RIDE' ? Math.max(0.06, 0.22 - this.speed * 0.012) : 0.26;
      const sx = this.getScooterScreenX();
      const sy = this.getRoadY(this.distance);
      this.particles.push({
        x: sx - 68,
        y: sy - 22,
        vx: -50 - this.speed * 14,
        vy: -24 - Math.random() * 18,
        size: 6 + Math.random() * 4,
        color: 'rgba(255,252,245,0.75)',
        life: 0.45,
        maxLife: 0.45,
        gravity: -40,
        shape: 'circle',
      });
    }

    if (this.phase === 'TITLE') {
      this.distance += dt * 3.0;
      this.wheelAngle += dt * 6.5;
      this.towerAngle = Math.sin(this.elapsed * 2.8) * 0.06;
    } else if (this.phase === 'STACK') {
      this.updateStackPhase(dt);
    } else if (this.phase === 'RIDE') {
      this.updateRidePhase(dt);
    } else if (this.phase === 'VICTORY') {
      this.wheelAngle += dt * 1.5;
      this.audio.updateEngine(false, 0);
    }

    // Update squash, blink, falling items & particles
    for (const s of this.stacked) {
      s.squash = Math.max(0, s.squash - dt * 3.2);
      s.blinkTimer -= dt;
      if (s.blinkTimer < -0.14) s.blinkTimer = 2.4 + Math.random() * 2.5;
    }

    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.vy += 680 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += f.vAngle * dt;
      f.life -= dt;
      const floor = this.h * 0.84;
      if (f.y > floor && f.vy > 0) {
        f.y = floor;
        f.vy *= -0.35;
        f.vx *= 0.72;
        f.vAngle *= 0.6;
      }
      if (f.life <= 0) this.falling.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'feather') p.vx += Math.sin(this.elapsed * 8 + i) * 14 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  private updateStackPhase(dt: number) {
    this.cranePhase += dt * (this.difficulty === 'easy' ? 1.45 : 1.95);
    const s = this.getVisualScale();
    const rackX = this.getScooterScreenX() - 46 * s;
    const rackY = this.getRoadY(0) - 68 * s;

    if (this.activeDrop) {
      if (this.activeDrop.swaying) {
        if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) {
          this.activeDrop.xOffset = Math.max(-72, this.activeDrop.xOffset - 150 * dt);
        } else if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) {
          this.activeDrop.xOffset = Math.min(72, this.activeDrop.xOffset + 150 * dt);
        } else if (this.manualCraneX !== null) {
          this.activeDrop.xOffset = this.manualCraneX;
        } else {
          const swingAmp = Math.min(62, 42 + this.stacked.length * 3);
          this.activeDrop.xOffset = Math.sin(this.cranePhase) * swingAmp;
        }
      } else {
        this.activeDrop.vy += 980 * dt;
        this.activeDrop.y += this.activeDrop.vy * dt;

        const targetBaseY = this.getTopOfStackY();
        const landingScreenY = rackY - targetBaseY * s;

        if (this.activeDrop.y >= landingScreenY) {
          const prev = this.stacked[this.stacked.length - 1];
          const prevCenter = prev ? prev.offsetX : 0;
          let relOffset = this.activeDrop.xOffset - prevCenter;

          // Easy mode gentle magnetic snap helps kids & casual players!
          const maxTolerance = this.difficulty === 'easy' ? (prev ? prev.def.w * 0.64 : 58) : (prev ? prev.def.w * 0.54 : 46);
          if (this.difficulty === 'easy') relOffset *= 0.62;

          if (Math.abs(relOffset) <= maxTolerance) {
            const newItem: StackedItem = {
              id: this.nextItemId++,
              def: this.activeDrop.def,
              offsetX: prevCenter + relOffset,
              baseY: targetBaseY,
              tilt: 0,
              tiltVel: 0,
              squash: 0.72,
              faceState: 'happy',
              blinkTimer: 1.5 + Math.random() * 2,
              droppedAt: this.elapsed,
            };
            this.stacked.push(newItem);
            const isPerfect = Math.abs(relOffset) <= (this.difficulty === 'easy' ? 16 : 12);
            if (isPerfect) {
              this.stackCombo++;
              if (this.stackCombo > this.bestStreak) this.bestStreak = this.stackCombo;
              const perfectBonus = 75 * this.stackCombo;
              this.bonusScore += perfectBonus;
              this.audio.playPerfect(this.stackCombo);
              this.spawnBurst(rackX + newItem.offsetX * s, landingScreenY, '#f5c542', 14, 'rect');
              this.addFloat(
                rackX + newItem.offsetX * s,
                landingScreenY - newItem.def.h * s - 16,
                this.stackCombo > 1 ? `PERFECT x${this.stackCombo}! +${perfectBonus}` : `PERFECT! +${perfectBonus}`,
                '#d98218'
              );
              this.lastQuip = this.stackCombo > 1 ? `Unstoppable x${this.stackCombo} streak!` : 'Dead-center precision!';
              this.quipTimer = 2.4;
              // Perfect drops steady the tower!
              this.towerAngVel *= 0.2;
            } else {
              this.stackCombo = 0;
              this.audio.playDrop(newItem.def.soundType);
              this.lastQuip = newItem.def.quip;
              this.quipTimer = 2.6;
              this.spawnBurst(rackX + newItem.offsetX * s, landingScreenY, '#fff3cf', 7, 'circle');
              this.addFloat(
                rackX + newItem.offsetX * s,
                landingScreenY - newItem.def.h * s - 10,
                `+${newItem.def.points}`,
                '#26a69a'
              );
            }
            this.scooterBounceVel = isPerfect ? 65 : 95;
            this.towerAngVel += isPerfect ? relOffset * 0.01 : relOffset * 0.024;
            this.activeDrop = null;
            this.spawnNextCargo();
            this.pushSnapshot(true);
          } else {
            this.stackCombo = 0;
            // Missed stack! Funny bounce away and spawn replacement
            this.falling.push({
              def: this.activeDrop.def,
              x: rackX + this.activeDrop.xOffset * s,
              y: landingScreenY - 12 * s,
              vx: Math.sign(relOffset) * 140,
              vy: -190,
              angle: 0,
              vAngle: Math.sign(relOffset) * 6.5,
              life: 2.0,
            });
            this.audio.playBump();
            this.addFloat(rackX + this.activeDrop.xOffset * s, landingScreenY - 50 * s, 'Oops! Streak reset', '#e5483b');
            this.activeDrop = null;
            this.spawnNextCargo();
            this.pushSnapshot(true);
          }
        }
      }
    }

    // Gentle spring sway preview during stacking
    this.towerAngVel += -this.towerAngle * 14 * dt;
    this.towerAngVel *= Math.pow(0.08, dt);
    this.towerAngle += this.towerAngVel * dt;
    this.scooterBounceVel += -this.scooterBounce * 180 * dt;
    this.scooterBounceVel *= Math.pow(0.01, dt);
    this.scooterBounce += this.scooterBounceVel * dt;
  }

  private updateRidePhase(dt: number) {
    const route = this.getRoute();

    const throttle = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchControls.throttle;
    const brake = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchControls.brake;
    const leanL = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchControls.leanLeft;
    const leanR = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchControls.leanRight;

    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) this.coinCombo = 0;
    }
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (Math.random() < 0.7) {
        this.particles.push({
          x: this.getScooterScreenX() - 72 * this.getVisualScale(),
          y: this.getRoadY(this.distance) + (this.airY - 22) * this.getVisualScale(),
          vx: -260 - Math.random() * 90,
          vy: (Math.random() - 0.5) * 40,
          size: 7 + Math.random() * 5,
          color: Math.random() > 0.4 ? '#f2a922' : '#e5483b',
          life: 0.25,
          maxLife: 0.25,
          gravity: 0,
          shape: 'circle',
        });
      }
    }

    // Playful coastal crosswind gusts (stronger on later routes)
    if (route.id >= 2) {
      this.windTimer -= dt;
      if (this.windTimer <= 0) {
        if (Math.abs(this.windTarget) > 0.1) {
          this.windTarget = 0;
          this.windTimer = 5.5 + Math.random() * 3.5;
        } else {
          const dir = Math.random() > 0.5 ? 1 : -1;
          const strength = (this.difficulty === 'easy' ? 0.5 : 0.85) * (0.7 + (route.id / 47) * 0.45);
          this.windTarget = dir * strength;
          this.windTimer = 3.2 + Math.random() * 1.4;
          this.addFloat(
            this.getScooterScreenX() + 40,
            this.getRoadY(this.distance) - 180 * this.getVisualScale(),
            dir > 0 ? 'Gust Right!' : 'Gust Left!',
            '#2e86ab'
          );
        }
      }
    }
    this.windStrength += (this.windTarget - this.windStrength) * Math.min(1, dt * 3.5);

    const maxSpeed = (this.difficulty === 'easy' ? 11.2 : 13.0) + (this.boostTimer > 0 ? 5.8 : 0);
    const cruiseSpeed = this.difficulty === 'easy' ? 5.6 : 4.0;

    let accel = 0;
    if (this.boostTimer > 0) accel = 16;
    else if (throttle) accel = 7.4;
    else if (brake) accel = -10.5;
    else if (this.speed < cruiseSpeed) accel = 2.6;
    else accel = -1.6;

    const prevSpeed = this.speed;
    this.speed = Math.max(1.8, Math.min(maxSpeed, this.speed + accel * dt));
    const realAccel = (this.speed - prevSpeed) / Math.max(0.001, dt);

    this.distance += this.speed * dt;
    this.wheelAngle += (this.speed * PX_PER_METER * dt) / 21;
    this.audio.updateEngine(true, this.speed / maxSpeed);

    // Jump ramp airborne physics
    if (this.airY < 0 || this.airVy < 0) {
      this.airVy += 760 * dt;
      this.airY += this.airVy * dt;
      if (this.airY >= 0) {
        this.airY = 0;
        this.airVy = 0;
        this.scooterBounceVel = 140;
        this.bonusScore += 100;
        this.audio.playBump();
        this.spawnBurst(this.getScooterScreenX(), this.getRoadY(this.distance), '#fff3cf', 10);
        this.addFloat(this.getScooterScreenX(), this.getRoadY(this.distance) - 130 * this.getVisualScale(), 'STUNT! +100', '#26a69a');
      }
    }

    // Road slope
    const yHere = this.getRoadY(this.distance);
    const yAhead = this.getRoadY(this.distance + 1.8);
    this.roadSlope = Math.atan2(yAhead - yHere, 1.8 * PX_PER_METER);

    // Player lean countering
    const targetLean = (leanR ? 1 : 0) - (leanL ? 1 : 0);
    this.scooterLean += (targetLean - this.scooterLean) * Math.min(1, dt * 11);

    // Tower height instability multiplier (easy = gentle!)
    const heightFactor = 1 + Math.max(0, this.stacked.length - 3) * (this.difficulty === 'easy' ? 0.08 : 0.14);
    const centerOfMassBias =
      this.stacked.reduce((sum, s) => sum + s.offsetX * s.def.mass, 0) /
      Math.max(1, this.stacked.length * 140);

    // Coupled spring-pendulum physics
    const playerCounter = this.scooterLean * (this.difficulty === 'easy' ? 2.45 : 2.2);
    const accelImpulse = -realAccel * (this.boostTimer > 0 ? 0.04 : 0.095);
    const slopeTorque = this.roadSlope * (this.difficulty === 'easy' ? 1.15 : 1.75);
    const gravityRestore = -this.towerAngle * (this.difficulty === 'easy' ? 5.6 : 4.1);
    const breeze = Math.sin(this.elapsed * 2.2) * (this.difficulty === 'easy' ? 0.12 : 0.28) + this.windStrength * 1.15;

    this.towerAngVel += (gravityRestore + slopeTorque + accelImpulse + centerOfMassBias * 0.75 + breeze + playerCounter) * heightFactor * dt;
    this.towerAngVel *= Math.pow(this.difficulty === 'easy' ? 0.06 : 0.11, dt);
    this.towerAngle += this.towerAngVel * dt;

    // Suspension bounce
    this.scooterBounceVel += -this.scooterBounce * 210 * dt;
    this.scooterBounceVel *= Math.pow(0.012, dt);
    this.scooterBounce += this.scooterBounceVel * dt;

    // Obstacles & pickups interaction
    for (const obs of this.obstacles) {
      if (obs.scared && obs.scareVy !== undefined) {
        obs.yOffset += -obs.scareVy * dt;
        obs.scareVy += 380 * dt;
        if (obs.vx) obs.x += obs.vx * dt;
        continue;
      }
      // Gently rolling beach ball approaching scooter when nearby
      if (obs.type === 'ball' && !obs.triggered && obs.x - this.distance < 22 && obs.x > this.distance - 2) {
        obs.x += (obs.vx ?? -0.9) * dt;
      }
      if (obs.triggered) continue;
      const dx = Math.abs(obs.x - this.distance);

      if (obs.type === 'coin' && dx < 1.65) {
        obs.triggered = true;
        this.coins++;
        this.coinCombo++;
        this.coinComboTimer = 1.6;
        this.audio.playCoin(this.coinCombo - 1);
        this.spawnBurst(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - obs.yOffset * this.getVisualScale(), '#f2c14e', 7);
        if (this.coinCombo >= 3) {
          this.bonusScore += 20;
          this.addFloat(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - obs.yOffset * this.getVisualScale() - 20, `x${this.coinCombo} +55`, '#d98218');
        } else {
          this.addFloat(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - obs.yOffset * this.getVisualScale() - 18, '+35', '#f2a922');
        }
      } else if (obs.type === 'boost' && dx < 1.2 && this.airY > -15) {
        obs.triggered = true;
        this.boostTimer = 1.85;
        this.boostsHit++;
        this.bonusScore += 90;
        this.cameraShake = 0.25;
        this.audio.playBoost();
        this.spawnBurst(this.worldToScreenX(obs.x), yHere - 12, '#f2a922', 14, 'rect');
        this.addFloat(this.getScooterScreenX() + 30, yHere - 150 * this.getVisualScale(), 'TURBO! +90', '#e5483b');
      } else if (obs.type === 'ramp' && dx < 1.0 && this.airY >= -2) {
        obs.triggered = true;
        this.airVy = -335;
        this.airY = -4;
        this.audio.playJump();
        this.stacked.forEach((st) => {
          st.squash = 0.5;
        });
        this.addFloat(this.getScooterScreenX() + 20, yHere - 150 * this.getVisualScale(), 'WHEEE!', '#26a69a');
      } else if (obs.type === 'bump' && dx < 0.85 && this.airY > -18) {
        obs.triggered = true;
        const speedFactor = this.speed / maxSpeed;
        this.scooterBounceVel = -165 * (0.6 + speedFactor);
        this.towerAngVel += (Math.random() > 0.5 ? 1 : -1) * (this.difficulty === 'easy' ? 0.65 : 1.05) * (0.45 + speedFactor);
        this.cameraShake = 0.25 + speedFactor * 0.35;
        this.audio.playBump();
        if (this.speed < 5.2) {
          this.bonusScore += 40;
          this.addFloat(this.getScooterScreenX(), yHere - 140 * this.getVisualScale(), 'Smooth! +40', '#26a69a');
        }
      } else if (obs.type === 'puddle' && dx < 1.1 && this.airY > -12) {
        obs.triggered = true;
        this.spawnBurst(this.getScooterScreenX() + 18, yHere - 8, '#7ad0e6', 12);
        this.towerAngVel += (Math.random() - 0.5) * (this.difficulty === 'easy' ? 0.5 : 0.9);
      } else if (obs.type === 'bird' && !obs.scared && dx < 0.95 && this.airY > -30) {
        obs.triggered = true;
        obs.scared = true;
        obs.scareVy = -260;
        this.towerAngVel += (this.difficulty === 'easy' ? 0.68 : 1.15);
        this.cameraShake = 0.32;
        this.audio.playDrop('cluck');
        this.spawnBurst(this.worldToScreenX(obs.x), this.getRoadY(obs.x) - 24, '#ffffff', 12, 'feather');
        this.addFloat(this.getScooterScreenX(), yHere - 145 * this.getVisualScale(), 'Squawk! Honk!', '#e5483b');
      } else if (obs.type === 'cone' && !obs.scared && dx < 0.9 && this.airY > -22) {
        obs.triggered = true;
        obs.scared = true;
        obs.scareVy = -250;
        obs.vx = 9;
        this.towerAngVel += (Math.random() > 0.5 ? 1 : -1) * (this.difficulty === 'easy' ? 0.62 : 0.98);
        this.cameraShake = 0.28;
        this.audio.playClatter();
        this.spawnBurst(this.worldToScreenX(obs.x), yHere - 16, '#f28c28', 8, 'rect');
        this.addFloat(this.getScooterScreenX(), yHere - 135 * this.getVisualScale(), 'BONK!', '#e57b28');
      } else if (obs.type === 'banana' && dx < 0.9 && this.airY > -14) {
        obs.triggered = true;
        this.towerAngVel += (Math.random() > 0.5 ? 1 : -1) * (this.difficulty === 'easy' ? 0.9 : 1.35);
        this.scooterBounceVel = -110;
        this.cameraShake = 0.34;
        this.audio.playSlip();
        this.spawnBurst(this.worldToScreenX(obs.x), yHere - 10, '#f5d042', 10);
        this.addFloat(this.getScooterScreenX(), yHere - 145 * this.getVisualScale(), 'WHOA! SLIP!', '#d98218');
      } else if (obs.type === 'cat' && !obs.scared && dx < 1.0 && this.airY > -24) {
        obs.triggered = true;
        obs.scared = true;
        obs.scareVy = -310;
        obs.vx = -2;
        this.towerAngVel += (this.difficulty === 'easy' ? -0.7 : -1.12);
        this.cameraShake = 0.32;
        this.audio.playMeow();
        this.spawnBurst(this.worldToScreenX(obs.x), yHere - 18, '#f5a962', 10);
        this.addFloat(this.getScooterScreenX(), yHere - 150 * this.getVisualScale(), 'MRROW! Honk next time!', '#e5483b');
      } else if (obs.type === 'ball' && dx < 1.1 && this.airY > -34) {
        obs.triggered = true;
        obs.scared = true;
        obs.scareVy = -340;
        obs.vx = 13;
        this.bonusScore += 50;
        this.towerAngVel += (this.difficulty === 'easy' ? 0.35 : 0.6);
        this.audio.playDrop('boing');
        this.spawnBurst(this.worldToScreenX(obs.x), yHere - 24, '#38b2a6', 8);
        this.addFloat(this.getScooterScreenX() + 20, yHere - 140 * this.getVisualScale(), 'BOING! +50', '#26a69a');
      } else if (obs.type === 'laundryline' && dx < 0.95) {
        obs.triggered = true;
        if (this.speed <= 5.4) {
          this.bonusScore += 65;
          this.audio.playCoin(1);
          this.addFloat(this.getScooterScreenX(), yHere - 155 * this.getVisualScale(), 'Duck & glide! +65', '#26a69a');
        } else {
          this.towerAngVel += (Math.random() > 0.5 ? 1 : -1) * (this.difficulty === 'easy' ? 0.58 : 0.95);
          this.audio.playClatter();
          ['#e5483b', '#38b2a6', '#f2c14e', '#ffffff'].forEach((c) => {
            this.spawnBurst(this.worldToScreenX(obs.x), yHere - 120 * this.getVisualScale(), c, 4, 'rect');
          });
          this.addFloat(this.getScooterScreenX(), yHere - 155 * this.getVisualScale(), 'Sock attack!', '#e5483b');
        }
      }
    }

    // Celebrate live route goal completion!
    if (!this.goalAwarded && getRouteGoal(route).kind !== 'clean' && this.getGoalProgress().done) {
      this.goalAwarded = true;
      this.bonusScore += 250;
      this.audio.playUnlock();
      this.spawnBurst(this.getScooterScreenX() + 30, yHere - 120 * this.getVisualScale(), '#f5c542', 14, 'rect');
      this.addFloat(this.getScooterScreenX() + 20, yHere - 190 * this.getVisualScale(), 'GOAL! +250', '#d98218');
    }

    // Update passenger expressions
    const limit = this.getToppleLimit();
    const ratio = Math.min(1, Math.abs(this.towerAngle) / limit);
    for (const s of this.stacked) {
      s.faceState = ratio > 0.72 ? 'panic' : ratio > 0.42 ? 'nervous' : 'happy';
    }

    // Check topple threshold with brief fair grace period
    if (Math.abs(this.towerAngle) > limit) {
      this.warningTimer += dt;
      if (this.warningTimer > (this.difficulty === 'easy' ? 0.48 : 0.28)) {
        this.warningTimer = 0;
        this.popTopCargo(Math.sign(this.towerAngle));
      }
    } else {
      this.warningTimer = Math.max(0, this.warningTimer - dt * 1.6);
    }

    // Finish line check!
    if (this.distance >= route.distance) {
      this.completeRoute();
    }
  }

  private popTopCargo(dir: number) {
    if (this.stacked.length === 0) return;
    const lost = this.stacked.pop()!;
    this.lostCount++;
    this.audio.playCrash();
    this.cameraShake = 0.65;
    const sx = this.getScooterScreenX() - 46;
    const sy = this.getRoadY(this.distance) - 68 - lost.baseY;
    this.falling.push({
      def: lost.def,
      x: sx,
      y: sy,
      vx: dir * 190 - 40,
      vy: -260,
      angle: this.towerAngle,
      vAngle: dir * 7.5,
      life: 2.6,
    });
    this.spawnBurst(sx, sy, '#f48fb1', lost.def.kind === 'cake' ? 18 : 10, lost.def.kind === 'chickens' ? 'feather' : 'circle');
    this.addFloat(sx, sy - 40, `${lost.def.name} slipped!`, '#e5483b');

    // Reset residual tilt sharply so player gets a fair recovery chance!
    this.towerAngle *= 0.25;
    this.towerAngVel = 0;

    if (this.lostCount > this.getMaxAllowedLoss() || this.stacked.length === 0) {
      this.phase = 'TOPPLED';
      this.toppleReason =
        this.stacked.length === 0
          ? 'Your whole tower tumbled onto the boardwalk!'
          : `Lost ${lost.def.name} on the road!`;
      this.audio.updateEngine(false, 0);
      this.pushSnapshot(true);
    }
  }

  private completeRoute() {
    this.phase = 'VICTORY';
    const route = this.getRoute();
    const goal = getRouteGoal(route);
    if (!this.goalAwarded && goal.kind === 'clean' && this.lostCount === 0) {
      this.goalAwarded = true;
      this.bonusScore += 250;
    }

    const score = this.computeTotalScore();
    const stars =
      this.lostCount === 0 && this.stacked.length >= route.targetStack
        ? 3
        : this.lostCount === 0
          ? 2
          : 1;
    this.starsEarned = stars;

    // Bank collected coins + completion bonus coins!
    const prevBank = this.coinBank;
    const rewardCoins = this.coins * 5 + stars * 15 + (this.goalAwarded ? 30 : 0);
    this.coinBank += rewardCoins;

    const prev = this.progressByRoute[route.id];
    this.progressByRoute[route.id] = {
      bestScore: Math.max(prev?.bestScore || 0, score),
      stars: Math.max(prev?.stars || 0, stars),
      completed: true,
    };

    // Check if a locked scooter is now newly affordable!
    const totalStars = this.getTotalStars();
    const newlyAvailable = SCOOTER_THEMES.find(
      (t) =>
        !this.unlockedScooters.includes(t.id) &&
        ((prevBank < t.costCoins && this.coinBank >= t.costCoins) ||
          (t.unlockStars !== undefined && totalStars >= t.unlockStars))
    );
    this.newUnlockName = newlyAvailable ? newlyAvailable.name : null;

    this.saveProgress();
    this.audio.playVictory();
    this.audio.updateEngine(false, 0);

    // Big joyous confetti burst!
    const sx = this.getScooterScreenX();
    const sy = this.getRoadY(this.distance) - 120;
    ['#e5483b', '#f2a922', '#26a69a', '#fff7e5'].forEach((c) => {
      this.spawnBurst(sx + 60, sy, c, 16, 'rect');
    });
    this.pushSnapshot(true);
  }

  // ── Render Pipeline ─────────────────────────────────────────────────
  private render() {
    const ctx = this.ctx;
    const route = this.getRoute();
    ctx.save();

    if (this.cameraShake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * this.cameraShake * 10,
        (Math.random() - 0.5) * this.cameraShake * 8
      );
    }

    // 1. Parallax Coastal Background
    const pxm = this.getEffectivePxPerMeter();
    const s = this.getVisualScale();
    drawCoastalBackground(ctx, this.w, this.h, route, this.distance * pxm, this.elapsed);

    // 2. Rolling Asphalt Road & Stone Sea-wall Curb
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    for (let sx = 0; sx <= this.w + 24; sx += 24) {
      const wm = this.distance + (sx - this.getScooterScreenX()) / pxm;
      ctx.lineTo(sx, this.getRoadY(wm));
    }
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    ctx.fillStyle = '#3d4552';
    ctx.fill();

    // Sunlit cobblestone sidewalk border lip
    ctx.beginPath();
    for (let sx = 0; sx <= this.w + 24; sx += 24) {
      const wm = this.distance + (sx - this.getScooterScreenX()) / pxm;
      const ry = this.getRoadY(wm);
      if (sx === 0) ctx.moveTo(sx, ry);
      else ctx.lineTo(sx, ry);
    }
    ctx.strokeStyle = '#efe5cf';
    ctx.lineWidth = Math.max(5, 7 * s);
    ctx.stroke();

    // Dashed yellow center stripes
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = Math.max(3, 4 * s);
    ctx.setLineDash([28 * s, 32 * s]);
    ctx.lineDashOffset = (this.distance * pxm) % (60 * s);
    ctx.beginPath();
    for (let sx = 0; sx <= this.w + 24; sx += 24) {
      const wm = this.distance + (sx - this.getScooterScreenX()) / pxm;
      const ry = this.getRoadY(wm) + 34 * s;
      if (sx === 0) ctx.moveTo(sx, ry);
      else ctx.lineTo(sx, ry);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Road Obstacles, Coins, Birds & Finish Banner
    if (this.phase === 'RIDE' || this.phase === 'VICTORY' || this.phase === 'TOPPLED') {
      for (const obs of this.obstacles) {
        if (obs.triggered && obs.type === 'coin') continue;
        const ox = this.worldToScreenX(obs.x);
        if (ox < -100 || ox > this.w + 100) continue;
        const oy = this.getRoadY(obs.x);

        if (obs.type === 'bump') {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(s, s);
          ctx.fillStyle = '#f2a922';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 4, 34, 13, 0, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1f2933';
          ctx.fillRect(-12, -6, 8, 9);
          ctx.fillRect(6, -6, 8, 9);
          ctx.restore();
        } else if (obs.type === 'puddle') {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(s, s);
          ctx.fillStyle = 'rgba(89, 178, 204, 0.78)';
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 8, 44, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (obs.type === 'coin') {
          const bob = Math.sin(this.elapsed * 5 + obs.x) * 6;
          ctx.save();
          ctx.translate(ox, oy - (obs.yOffset - bob) * s);
          ctx.scale(s, s);
          ctx.fillStyle = '#f5c542';
          ctx.strokeStyle = '#8c6216';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff5c2';
          ctx.beginPath();
          ctx.arc(-3, -3, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (obs.type === 'bird') {
          const by = oy - (14 + obs.yOffset) * s;
          const flap = obs.scared ? Math.sin(this.elapsed * 28) * 14 : Math.sin(this.elapsed * 6) * 2;
          ctx.save();
          ctx.translate(ox, by);
          ctx.scale(s, s);
          ctx.fillStyle = '#f8f9fa';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4, -2);
          ctx.lineTo(10, -14 + flap);
          ctx.lineTo(8, 0);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f2a922';
          ctx.beginPath();
          ctx.moveTo(-13, -1);
          ctx.lineTo(-22, 2);
          ctx.lineTo(-13, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (obs.type === 'boost') {
          ctx.save();
          ctx.translate(ox, oy + 6 * s);
          ctx.scale(s, s);
          ctx.fillStyle = obs.triggered ? '#b57b1b' : '#f2a922';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-36, -8, 72, 16, 6);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fff8ea';
          ctx.lineWidth = 3;
          const pulse = Math.sin(this.elapsed * 12) * 3;
          [-16, 2, 20].forEach((cx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 8 + pulse, -4);
            ctx.lineTo(cx + pulse, 0);
            ctx.lineTo(cx - 8 + pulse, 4);
            ctx.stroke();
          });
          ctx.restore();
        } else if (obs.type === 'ramp') {
          ctx.save();
          ctx.translate(ox, oy + 4 * s);
          ctx.scale(s, s);
          ctx.fillStyle = '#d49a4e';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-40, 2);
          ctx.lineTo(36, -34);
          ctx.lineTo(38, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f2a922';
          ctx.beginPath();
          ctx.moveTo(-14, -2);
          ctx.lineTo(34, -26);
          ctx.lineTo(34, -18);
          ctx.lineTo(-4, -2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (obs.type === 'cone') {
          const cy = oy - obs.yOffset * s;
          ctx.save();
          ctx.translate(ox, cy + 4 * s);
          ctx.scale(s, s);
          if (obs.scared) ctx.rotate(this.elapsed * 12);
          ctx.fillStyle = '#334155';
          ctx.fillRect(-16, -4, 32, 6);
          ctx.fillStyle = '#f27222';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-12, -3);
          ctx.lineTo(-3, -38);
          ctx.lineTo(3, -38);
          ctx.lineTo(12, -3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff8ea';
          ctx.beginPath();
          ctx.moveTo(-8, -14);
          ctx.lineTo(8, -14);
          ctx.lineTo(6, -22);
          ctx.lineTo(-6, -22);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (obs.type === 'banana') {
          ctx.save();
          ctx.translate(ox, oy + 4 * s);
          ctx.scale(s, s);
          ctx.fillStyle = '#f5d042';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2;
          // Three splayed slapstick banana peel flaps
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.quadraticCurveTo(-20, -10, -24, 2);
          ctx.quadraticCurveTo(-10, -2, -2, -6);
          ctx.quadraticCurveTo(0, 6, 4, 2);
          ctx.quadraticCurveTo(4, -4, 6, -6);
          ctx.quadraticCurveTo(16, -2, 24, 2);
          ctx.quadraticCurveTo(18, -12, 0, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#5c3b1e';
          ctx.fillRect(-2, -18, 4, 6);
          ctx.restore();
        } else if (obs.type === 'cat') {
          const cy = oy - obs.yOffset * s;
          ctx.save();
          ctx.translate(ox, cy + 2 * s);
          ctx.scale(s, s);
          ctx.fillStyle = '#eb9349';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2.2;
          // Cozy curled orange tabby body
          ctx.beginPath();
          ctx.ellipse(0, -12, 22, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Tabby stripes
          ctx.strokeStyle = '#a8531b';
          ctx.beginPath();
          ctx.moveTo(-6, -24);
          ctx.lineTo(-4, -14);
          ctx.moveTo(4, -24);
          ctx.lineTo(5, -14);
          ctx.stroke();
          // Head & pointy ears
          ctx.strokeStyle = '#1f2933';
          ctx.fillStyle = '#eb9349';
          ctx.beginPath();
          ctx.arc(-16, -18, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-24, -24);
          ctx.lineTo(-22, -34);
          ctx.lineTo(-15, -26);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-16, -26);
          ctx.lineTo(-10, -34);
          ctx.lineTo(-7, -23);
          ctx.fill();
          ctx.stroke();
          // Cute Zzz while snoozing
          if (!obs.scared) {
            ctx.fillStyle = '#2e86ab';
            ctx.font = '800 12px "Bricolage Grotesque", sans-serif';
            const bob = Math.sin(this.elapsed * 3) * 3;
            ctx.fillText('zZ', -6, -34 + bob);
          } else {
            ctx.fillStyle = '#1f2933';
            ctx.beginPath();
            ctx.arc(-19, -19, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (obs.type === 'ball') {
          const bounce = obs.scared ? obs.yOffset : Math.abs(Math.sin(this.elapsed * 5 + obs.id)) * 18;
          ctx.save();
          ctx.translate(ox, oy - (16 + bounce) * s);
          ctx.scale(s, s);
          ctx.rotate(this.elapsed * (obs.scared ? 10 : -4));
          ctx.fillStyle = '#fff8ea';
          ctx.strokeStyle = '#1f2933';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Colorful beach ball slices
          ctx.fillStyle = '#e5483b';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 16, 0, 1.4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#26a69a';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 16, 2.1, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f2c14e';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 16, 4.2, 5.6);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#fff8ea';
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (obs.type === 'laundryline') {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(s, s);
          // Wooden clothesline pole
          ctx.fillStyle = '#8b5e3c';
          ctx.fillRect(-5, -172, 10, 174);
          // Fluttering rope & laundry items hanging overhead
          ctx.strokeStyle = '#5c4028';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-46, -158);
          ctx.quadraticCurveTo(0, -138, 46, -158);
          ctx.stroke();
          const colors = ['#e5483b', '#ffffff', '#38b2a6', '#f2c14e'];
          const sway = Math.sin(this.elapsed * 5 + obs.id) * 6;
          [-30, -10, 10, 30].forEach((lx, idx) => {
            ctx.save();
            ctx.translate(lx, -148 + (idx === 1 || idx === 2 ? 4 : 0));
            ctx.rotate((sway + (idx % 2 === 0 ? 4 : -4)) * 0.03);
            ctx.fillStyle = colors[idx % colors.length];
            ctx.strokeStyle = '#1f2933';
            ctx.lineWidth = 1.8;
            if (idx % 2 === 0) {
              ctx.fillRect(-7, 0, 14, 24);
              ctx.strokeRect(-7, 0, 14, 24);
            } else {
              // Cute sock shape
              ctx.beginPath();
              ctx.moveTo(-4, 0);
              ctx.lineTo(4, 0);
              ctx.lineTo(4, 18);
              ctx.lineTo(10, 22);
              ctx.lineTo(-4, 22);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          });
          ctx.restore();
        }
      }

      // Checkered Finish Arch Banner
      const finX = this.worldToScreenX(route.distance);
      if (finX > -120 && finX < this.w + 180) {
        const finY = this.getRoadY(route.distance);
        ctx.save();
        ctx.translate(finX, finY);
        ctx.scale(s, s);
        ctx.fillStyle = '#8b452b';
        ctx.fillRect(-8, -210, 16, 210);
        ctx.fillStyle = '#fff9ee';
        ctx.strokeStyle = '#1f2933';
        ctx.lineWidth = 3;
        ctx.fillRect(-64, -228, 128, 42);
        ctx.strokeRect(-64, -228, 128, 42);
        ctx.fillStyle = '#e5483b';
        ctx.font = '800 22px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FINISH!', 0, -199);
        ctx.restore();
      }
    }

    // Sweeping Wind Streaks (during crosswind gusts) or Speed Lines (during turbo boost!)
    if (this.phase === 'RIDE' && Math.abs(this.windStrength) > 0.15) {
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.65, Math.abs(this.windStrength) * 0.6)})`;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      const dir = Math.sign(this.windStrength);
      for (let i = 0; i < 6; i++) {
        const wy = this.h * (0.2 + (i * 0.11));
        const wx = ((this.elapsed * 520 * dir + i * 240) % (this.w + 160) + (this.w + 160)) % (this.w + 160) - 80;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 75 * dir, wy);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (this.phase === 'RIDE' && this.boostTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 170, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const syLine = this.h * (0.14 + i * 0.12);
        const sxLine = this.w - (((this.elapsed * 1200 + i * 190) % (this.w + 200)) - 100);
        ctx.beginPath();
        ctx.moveTo(sxLine, syLine);
        ctx.lineTo(sxLine + 90, syLine);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Scooter + Rider + Stacked Absurd Tower!
    const scooterX = this.getScooterScreenX();
    const scooterY = this.getRoadY(this.distance) + (this.scooterBounce + this.airY) * s;
    const speedRatio = this.phase === 'TITLE' ? 0.35 : this.speed / 12;

    ctx.save();
    ctx.translate(scooterX, scooterY);
    ctx.scale(s, s);
    ctx.rotate(
      this.roadSlope +
        (this.phase === 'RIDE' ? this.scooterLean * 0.045 : 0) +
        (this.airY < 0 ? Math.max(-0.18, this.airVy * 0.00045) : 0)
    );

    drawScooterAndRider(
      ctx,
      this.wheelAngle,
      speedRatio,
      this.elapsed,
      this.phase === 'RIDE' && Math.abs(this.towerAngle) / this.getToppleLimit() > 0.72,
      this.getActiveTheme()
    );

    // Horn sound rings!
    if (this.hornWaveTimer > 0) {
      const p = 1 - this.hornWaveTimer / 0.55;
      ctx.strokeStyle = `rgba(242,169,34,${1 - p})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(54, -84, 14 + p * 42, -0.8, 0.8);
      ctx.stroke();
    }

    // Stacked Cargo Tower pivoting smoothly on the rear rack!
    ctx.save();
    ctx.translate(-46, -68);
    ctx.rotate(this.towerAngle);
    for (const item of this.stacked) {
      ctx.save();
      ctx.translate(item.offsetX, -item.baseY);
      const sqY = 1 - item.squash * 0.16;
      const sqX = 1 + item.squash * 0.1;
      ctx.scale(sqX, sqY);
      drawCargoItem(ctx, item.def, this.elapsed + item.id, item.faceState, item.blinkTimer < 0);
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    // 5. Overhead Crane Hoist & Active Dropping Item (Stack phase)
    if (this.phase === 'STACK' && this.activeDrop) {
      const rackX = scooterX - 46 * s;
      const dx = rackX + this.activeDrop.xOffset * s;
      const dy = this.activeDrop.y;

      // Subtle dashed landing drop-line guide
      const guideY = scooterY - (68 + this.getTopOfStackY()) * s;
      ctx.save();
      ctx.strokeStyle = 'rgba(31,41,51,0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx, guideY);
      ctx.stroke();
      ctx.restore();

      if (this.activeDrop.swaying) {
        ctx.strokeStyle = '#6b4f35';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(dx, 0);
        ctx.lineTo(dx, dy - this.activeDrop.def.h * s);
        ctx.stroke();
        ctx.fillStyle = '#f2a922';
        ctx.beginPath();
        ctx.arc(dx, dy - this.activeDrop.def.h * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(s, s);
      drawCargoItem(ctx, this.activeDrop.def, this.elapsed, 'happy', false);
      ctx.restore();
    }

    // 6. Falling tumbling cargo items
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.scale(s, s);
      drawCargoItem(ctx, f.def, this.elapsed, 'panic', false);
      ctx.restore();
    }

    // 7. Particles (exhaust, feathers, splashes, confetti)
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.65);
      } else if (p.shape === 'feather') {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.4, p.vx * 0.01, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 8. Floating comic popups
    ctx.textAlign = 'center';
    ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
    for (const fl of this.floats) {
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private pushSnapshot(_force: boolean) {
    const route = this.getRoute();
    const limit = this.getToppleLimit();
    const balanceRatio = Math.min(1, Math.abs(this.towerAngle) / limit);
    const balanceLabel: GameSnapshot['balanceLabel'] =
      balanceRatio > 0.7 ? 'Tipping!' : balanceRatio > 0.4 ? 'Wobbly' : 'Steady';

    const routeGoal = getRouteGoal(route);
    const goalState = this.getGoalProgress();

    this.onSnapshot({
      phase: this.phase,
      difficulty: this.difficulty,
      routeIndex: this.routeIndex,
      route,
      stackedCount: this.stacked.length,
      minStack: route.minStack,
      targetStack: route.targetStack,
      nextCargo: this.activeDrop?.def || null,
      lastQuip: this.quipTimer > 0 ? this.lastQuip : null,
      distance: Math.round(this.distance),
      totalDistance: route.distance,
      speedKmh: Math.round(this.speed * 4.5),
      coins: this.coins,
      coinBank: this.coinBank,
      score: this.computeTotalScore(),
      balanceRatio,
      balanceLabel,
      lostCount: this.lostCount,
      maxAllowedLoss: this.getMaxAllowedLoss(),
      starsEarned: this.starsEarned,
      muted: this.audio.isMuted(),
      progressByRoute: { ...this.progressByRoute },
      toppleReason: this.toppleReason,
      hornReady: this.hornCooldown <= 0,
      stackCombo: this.stackCombo,
      bestStreak: this.bestStreak,
      airTimeActive: this.airY < -2,
      boostActive: this.boostTimer > 0,
      windStrength: this.windStrength,
      activeScooterId: this.activeScooterId,
      unlockedScooters: [...this.unlockedScooters],
      routeGoal,
      goalProgress: goalState.progress,
      goalDone: goalState.done,
      newUnlockName: this.newUnlockName,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.audio.dispose();
  }
}
