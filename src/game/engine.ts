import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MedievalAudio } from './audio';
import {
  applyRankAppearanceToPlayer,
  buildCharacterRig,
  CharacterRig,
  updateCharacterAnimation,
} from './characters';
import {
  buildDialogueForNpc,
  CHAPTERS,
  ENEMY_GROUPS,
  INITIAL_STATS,
  NPCS,
  QUEST_STEPS,
  RANK_LABELS,
  RANK_PERKS,
} from './story';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  DecisionRecord,
  DialogueChoice,
  DialogueNode,
  EnemyDefinition,
  GamePhase,
  HudSnapshot,
  NearbyPrompt,
  PlayerStats,
  RankId,
  SaveData,
  ToastMessage,
} from './types';
import {
  applyLightingMood,
  buildKingdomWorld,
  getZoneName,
  isOnStoneSurface,
  walkableHeightAt,
  WorldRefs,
} from './world';

const SAVE_KEY = 'crown_of_aldenmere_save_v1';

// Module-scope reusable vectors (zero GC in loop)
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vMove = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vCamDesired = new THREE.Vector3();
const _vLookAt = new THREE.Vector3();

interface ActiveEnemy {
  def: EnemyDefinition;
  rig: CharacterRig;
  x: number;
  z: number;
  health: number;
  maxHealth: number;
  state: 'chase' | 'windup' | 'attack' | 'recover' | 'stagger' | 'dead';
  timer: number;
  hitDealt: boolean;
  fadeTimer: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class AldenmereEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private world!: WorldRefs;
  private audio = new MedievalAudio();
  private isSoftwareGl = false;

  // Player
  private playerRig!: CharacterRig;
  private playerX = -24;
  private playerZ = 31;
  private playerFacing = Math.PI; // facing north toward village/castle
  private dodgeTimer = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = 0;
  private attackCooldown = 0;
  private attackHitPending = false;
  private attackHitTimer = 0;
  private blockHeld = false;
  private blockStartTime = 0;
  private hitstopTimer = 0;
  private screenShake = 0;

  // Camera orbit (framed closer so sculpted armor & valley detail shine)
  private camYaw = Math.PI; // behind player looking north
  private camPitch = 0.3;
  private camDist = 7.4;
  private titleOrbitAngle = 0.35;

  // Input state
  private keys = new Set<string>();
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Actors & FX
  private npcRigs = new Map<string, { def: (typeof NPCS)[number]; rig: CharacterRig }>();
  private activeEnemies: ActiveEnemy[] = [];
  private currentCombatGroupId: string | null = null;
  private questBeaconGroup!: THREE.Group;
  private questRing!: THREE.Mesh;
  private questDiamond!: THREE.Mesh;
  private sparks: SparkParticle[] = [];
  private sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  // Game Story State
  private phase: GamePhase = GamePhase.Title;
  private chapter = 1;
  private stepIndex = 0;
  private rank: RankId = RankId.Freeman;
  private stats: PlayerStats = { ...INITIAL_STATS };
  private flags = new Set<string>();
  private decisions: DecisionRecord[] = [];
  private completedStepIds: string[] = [];
  private freeRoam = false;
  private activeDialogueMap: Record<string, DialogueNode> | null = null;
  private activeDialogueNodeId: string | null = null;
  private activeNpcId: string | null = null;
  private pendingRankUp: HudSnapshot['rankUpInfo'] = null;
  private nextPhaseAfterRank: GamePhase = GamePhase.Playing;
  private toasts: ToastMessage[] = [];
  private toastCounter = 0;

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private lastHudPush = 0;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.initRendererAndScene();
    this.initActorsAndBeacon();
    this.bindEvents();
    this.loadSaveMetadataCheck();
    this.pushHud(true);

    this.lastTime = performance.now();
    this.tick();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initRendererAndScene() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio RoomEnvironment reflection for metallic armor, crowns, shields & blades
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.25, 280);
    this.camera.position.set(-14, 16, 48);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildKingdomWorld(this.scene, this.textures, this.isSoftwareGl);
    applyLightingMood(this.world, 'afternoon');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initActorsAndBeacon() {
    // Build player character rig
    this.playerRig = buildCharacterRig({
      tunicColor: 0x6e5c45,
      cloakColor: 0x1f3047,
      hairColor: 0x38281c,
      armorTier: 0,
      hasWeapon: true,
      hasShield: true,
      textures: this.textures,
    });
    this.playerRig.swordGroup.visible = false;
    this.playerRig.shieldGroup.visible = false;
    const py = walkableHeightAt(this.playerX, this.playerZ);
    this.playerRig.root.position.set(this.playerX, py, this.playerZ);
    this.playerRig.root.rotation.y = this.playerFacing;
    this.scene.add(this.playerRig.root);

    // Build NPC rigs with sculpted role-specific silhouettes
    for (const def of NPCS) {
      const rig = buildCharacterRig({
        tunicColor: def.tunicColor,
        cloakColor: def.cloakColor,
        hairColor: def.hairColor,
        armorTier: def.armorTier,
        hasWeapon: def.appearance === 'captain' || def.appearance === 'lord' || def.appearance === 'duke',
        hasShield: def.appearance === 'captain' || def.appearance === 'duke',
        isBearded: def.appearance === 'elder' || def.appearance === 'smith' || def.appearance === 'chancellor',
        isWoman: def.appearance === 'lady',
        roleVariant: def.appearance,
        textures: this.textures,
      });
      const y = walkableHeightAt(def.position[0], def.position[1]);
      rig.root.position.set(def.position[0], y, def.position[1]);
      rig.root.rotation.y = def.facing;
      this.scene.add(rig.root);
      this.npcRigs.set(def.id, { def, rig });
    }

    // Objective beacon (subtle grounded ring + bobbing gold diamond)
    this.questBeaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(1.15, 1.38, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.questRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xc9a24b,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.questRing.position.y = 0.08;
    this.questBeaconGroup.add(this.questRing);

    this.questDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26),
      new THREE.MeshStandardMaterial({
        color: 0xe6c36c,
        emissive: 0xc99636,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.8,
      })
    );
    this.questDiamond.position.y = 2.95;
    this.questBeaconGroup.add(this.questDiamond);
    this.scene.add(this.questBeaconGroup);
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('contextmenu', this.handleContextMenu);
    el.addEventListener('webglcontextlost', this.handleContextLost, false);
    el.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleContextRestored = () => {
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    this.keys.add(code);
    this.audio.unlock();

    if (this.phase === GamePhase.Playing) {
      if (code === 'KeyE') {
        this.tryInteract();
      } else if (code === 'KeyF') {
        this.tryAttack();
      } else if (code === 'KeyQ' || code === 'ShiftRight') {
        if (!this.blockHeld) {
          this.blockHeld = true;
          this.blockStartTime = this.elapsedTime;
        }
      } else if (code === 'KeyC' || code === 'Space') {
        e.preventDefault();
        this.tryDodge();
      } else if (code === 'KeyR') {
        this.tryDrinkDraught();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyQ' || e.code === 'ShiftRight') {
      this.blockHeld = false;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (e.button === 2 && this.phase === GamePhase.Playing) {
      this.blockHeld = true;
      this.blockStartTime = this.elapsedTime;
      return;
    }
    if (e.button === 0) {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.phase !== GamePhase.Playing) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.hypot(dx, dy) > 3) this.dragMoved = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.2, 0.92);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.button === 2) {
      this.blockHeld = false;
      return;
    }
    if (e.button === 0 && this.isDragging) {
      const wasClick = !this.dragMoved;
      this.isDragging = false;
      if (wasClick && this.phase === GamePhase.Playing) {
        if (this.activeEnemies.length > 0 && this.stats.weaponTier > 0) {
          this.tryAttack();
        }
      }
    }
  };

  // ── PUBLIC UI COMMANDS ──────────────────────────────────────────────
  public startNewGame() {
    this.audio.unlock();
    this.clearEnemies();
    this.chapter = 1;
    this.stepIndex = 0;
    this.rank = RankId.Freeman;
    this.stats = { ...INITIAL_STATS };
    this.flags.clear();
    this.decisions = [];
    this.completedStepIds = [];
    this.freeRoam = false;
    this.playerX = -24;
    this.playerZ = 31;
    this.playerFacing = Math.PI;
    this.camYaw = Math.PI;
    this.world.coronationGlowGroup.visible = false;
    applyRankAppearanceToPlayer(this.playerRig, this.rank, this.stats.weaponTier);
    applyLightingMood(this.world, CHAPTERS[0].mood);
    this.syncNpcVisibility();
    this.phase = GamePhase.ChapterCard;
    this.saveGame();
    this.audio.playFanfare(false);
    this.pushHud(true);
  }

  public continueGame() {
    this.audio.unlock();
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      this.startNewGame();
      return;
    }
    try {
      const data = JSON.parse(raw) as SaveData;
      this.chapter = data.chapter || 1;
      this.stepIndex = Math.min(data.stepIndex || 0, QUEST_STEPS.length - 1);
      this.rank = data.rank || RankId.Freeman;
      this.stats = { ...INITIAL_STATS, ...(data.stats || {}) };
      this.stats.health = Math.max(40, this.stats.health);
      this.flags = new Set(data.flags || []);
      this.decisions = data.decisions || [];
      this.freeRoam = Boolean(data.freeRoam);
      this.completedStepIds = QUEST_STEPS.slice(0, this.stepIndex).map((q) => q.id);
      this.playerX = data.playerPos?.[0] ?? -24;
      this.playerZ = data.playerPos?.[1] ?? 31;
      applyRankAppearanceToPlayer(this.playerRig, this.rank, this.stats.weaponTier);
      const ch = CHAPTERS[Math.min(this.chapter - 1, CHAPTERS.length - 1)];
      applyLightingMood(this.world, ch.mood);
      this.world.coronationGlowGroup.visible = this.chapter >= 6 || this.freeRoam;
      this.syncNpcVisibility();
      this.clearEnemies();

      // Re-spawn combat group if saved mid-combat step
      const step = this.getCurrentStep();
      if (!this.freeRoam) {
        if (step.id === 'c1_ambush') this.spawnEnemyGroup('bridge_bandits');
        if (step.id === 'c2_spar') this.spawnEnemyGroup('sparring_halvard');
        if (step.id === 'c2_raiders') this.spawnEnemyGroup('watch_raiders');
        if (step.id === 'c4_defense') this.spawnEnemyGroup('gate_vanguard');
      }

      this.phase = GamePhase.Playing;
      this.pushHud(true);
    } catch {
      this.startNewGame();
    }
  }

  public dismissChapterCard() {
    this.audio.unlock();
    this.phase = GamePhase.Playing;
    this.pushHud(true);
  }

  public dismissRankUp() {
    this.audio.unlock();
    this.pendingRankUp = null;
    this.phase = this.nextPhaseAfterRank;
    this.pushHud(true);
  }

  public enterFreeRoam() {
    this.audio.unlock();
    this.freeRoam = true;
    this.rank = RankId.King;
    this.world.coronationGlowGroup.visible = true;
    applyRankAppearanceToPlayer(this.playerRig, this.rank, 5);
    applyLightingMood(this.world, 'golden');
    this.phase = GamePhase.Playing;
    this.playerX = 0;
    this.playerZ = -48;
    this.playerFacing = 0;
    this.camYaw = 0;
    this.saveGame();
    this.pushHud(true);
  }

  public retryAfterDefeat() {
    this.audio.unlock();
    this.stats.health = this.stats.maxHealth;
    this.stats.stamina = this.stats.maxStamina;
    this.playerRig.isDead = false;
    this.playerRig.deathProgress = 0;
    this.playerRig.bodyGroup.rotation.x = 0;
    this.playerRig.bodyGroup.position.y = 0.88;

    const step = this.getCurrentStep();
    // Place player safely near combat start
    this.playerX = step.targetPos[0];
    this.playerZ = step.targetPos[1] + 9;
    this.phase = GamePhase.Playing;
    if (this.currentCombatGroupId) {
      this.spawnEnemyGroup(this.currentCombatGroupId);
    }
    this.pushHud(true);
  }

  public travelToObjective() {
    this.audio.unlock();
    if (this.phase !== GamePhase.Playing || this.freeRoam) return;
    const step = this.getCurrentStep();
    this.playerX = step.targetPos[0];
    this.playerZ = step.targetPos[1] + (step.targetType === 'npc' ? 3.2 : 8.5);
    this.playerFacing = Math.PI;
    this.camYaw = Math.PI;
    this.addToast(`Arrived near ${step.targetLabel}`, 'slate');
    this.pushHud(true);
  }

  public travelToCoords(x: number, z: number, label: string) {
    this.audio.unlock();
    if (this.phase !== GamePhase.Playing) return;
    this.playerX = x;
    this.playerZ = z + 3.0;
    this.playerFacing = Math.PI;
    this.camYaw = Math.PI;
    this.addToast(`Traveled to ${label}`, 'slate');
    this.pushHud(true);
  }

  public toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.pushHud(true);
  }

  public closeDialogue() {
    this.activeDialogueMap = null;
    this.activeDialogueNodeId = null;
    this.activeNpcId = null;
    if (this.phase === GamePhase.Dialogue) {
      this.phase = GamePhase.Playing;
    }
    this.pushHud(true);
  }

  public selectDialogueChoice(choice: DialogueChoice) {
    this.audio.unlock();
    if (choice.requires && this.stats[choice.requires.stat] < choice.requires.min) {
      this.addToast(`Requires ${choice.requires.label}`, 'red');
      return;
    }

    if (choice.delta) {
      const d = choice.delta;
      if (d.silver) {
        this.stats.silver = Math.max(0, this.stats.silver + d.silver);
        this.audio.playCoin();
        this.addToast(`${d.silver > 0 ? '+' : ''}${d.silver} Silver`, d.silver > 0 ? 'gold' : 'slate');
      }
      if (d.honor) {
        this.stats.honor = Math.max(0, this.stats.honor + d.honor);
        this.addToast(`${d.honor > 0 ? '+' : ''}${d.honor} Honor`, d.honor > 0 ? 'green' : 'red');
      }
      if (d.trust) {
        this.stats.trust = Math.max(0, this.stats.trust + d.trust);
        this.addToast(`${d.trust > 0 ? '+' : ''}${d.trust} Trust`, d.trust > 0 ? 'green' : 'red');
      }
      if (d.influence) {
        this.stats.influence = Math.max(0, this.stats.influence + d.influence);
        this.addToast(`${d.influence > 0 ? '+' : ''}${d.influence} Influence`, d.influence > 0 ? 'gold' : 'red');
      }
      if (d.draughts) {
        this.stats.draughts += d.draughts;
        this.addToast(`+${d.draughts} Healing Draught`, 'green');
      }
      if (d.maxHealth) {
        this.stats.maxHealth += d.maxHealth;
      }
      if (d.health) {
        this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + d.health);
      }
      if (d.weaponTier !== undefined && d.weaponTier > this.stats.weaponTier) {
        this.stats.weaponTier = d.weaponTier;
        applyRankAppearanceToPlayer(this.playerRig, this.rank, this.stats.weaponTier);
      }
    }

    if (choice.setFlag) this.flags.add(choice.setFlag);
    if (choice.recordDecision) this.decisions.push(choice.recordDecision);

    if (choice.nextNodeId && this.activeDialogueMap?.[choice.nextNodeId]) {
      this.activeDialogueNodeId = choice.nextNodeId;
      this.pushHud(true);
      return;
    }

    // Actions
    const act = choice.triggerAction;
    this.activeDialogueMap = null;
    this.activeDialogueNodeId = null;
    this.activeNpcId = null;
    this.phase = GamePhase.Playing;

    if (act === 'buy_draught') {
      this.audio.playCoin();
    } else if (act === 'rest_heal') {
      this.stats.health = this.stats.maxHealth;
      this.audio.playHeal();
      this.addToast('Vitality fully restored', 'green');
    } else if (act === 'advance_quest') {
      this.advanceStep();
    } else if (act === 'spawn_bridge_bandits') {
      applyRankAppearanceToPlayer(this.playerRig, this.rank, this.stats.weaponTier);
      this.addToast('Equipped father’s iron blade', 'gold');
      this.advanceStep();
      this.spawnEnemyGroup('bridge_bandits');
    } else if (act === 'start_sparring') {
      this.advanceStep();
      this.spawnEnemyGroup('sparring_halvard');
      this.addToast('Sparring bout started — Parry with Q / Right-Click', 'gold');
    } else if (act === 'spawn_raiders') {
      this.advanceStep();
      this.spawnEnemyGroup('watch_raiders');
      this.addToast('Border raiders are hitting Stonebridge Watch!', 'red');
    } else if (act === 'spawn_malakor') {
      this.spawnEnemyGroup('ser_malakor');
      this.addToast('Trial by Combat against Ser Malakor!', 'red');
    } else if (act === 'spawn_gate_vanguard') {
      this.advanceStep();
      this.spawnEnemyGroup('gate_vanguard');
      this.addToast('Race to the Castle Gatehouse!', 'red');
    } else if (act === 'spawn_morrick_duel') {
      this.spawnEnemyGroup('duke_morrick');
      this.addToast('Duel for the Crown of Aldenmere!', 'red');
    } else if (act === 'promote_squire') {
      this.promoteToRank(RankId.Squire, 2);
      this.advanceStep(true);
    } else if (act === 'promote_knight') {
      this.promoteToRank(RankId.Knight, 4);
      this.advanceStep(true);
    } else if (act === 'promote_baron') {
      this.promoteToRank(RankId.Baron, this.chapter);
      this.advanceStep(false);
    } else if (act === 'promote_protector') {
      this.promoteToRank(RankId.Protector, 5);
      this.advanceStep(true);
    } else if (act === 'coronation') {
      this.rank = RankId.King;
      this.stats.weaponTier = 5;
      this.world.coronationGlowGroup.visible = true;
      applyRankAppearanceToPlayer(this.playerRig, this.rank, 5);
      applyLightingMood(this.world, 'golden');
      this.playerX = 0;
      this.playerZ = -52;
      this.playerFacing = 0;
      this.audio.playFanfare(true);
      this.phase = GamePhase.Coronation;
      this.saveGame();
    }

    this.saveGame();
    this.pushHud(true);
  }

  private promoteToRank(newRank: RankId, targetChapter: number) {
    this.rank = newRank;
    if (newRank === RankId.Squire) {
      this.stats.maxHealth += 25;
      this.stats.weaponTier = Math.max(this.stats.weaponTier, 2);
    } else if (newRank === RankId.Knight) {
      this.stats.maxHealth += 35;
      this.stats.weaponTier = Math.max(this.stats.weaponTier, 3);
    } else if (newRank === RankId.Baron) {
      this.stats.maxHealth += 40;
      this.stats.weaponTier = Math.max(this.stats.weaponTier, 4);
    } else if (newRank === RankId.Protector) {
      this.stats.maxHealth += 40;
      this.stats.weaponTier = Math.max(this.stats.weaponTier, 5);
    }
    this.stats.health = this.stats.maxHealth;
    applyRankAppearanceToPlayer(this.playerRig, this.rank, this.stats.weaponTier);
    this.audio.playFanfare(true);

    this.pendingRankUp = {
      rank: newRank,
      ...RANK_PERKS[newRank],
    };
    this.nextPhaseAfterRank = targetChapter > this.chapter ? GamePhase.ChapterCard : GamePhase.Playing;
    this.phase = GamePhase.RankUp;
  }

  private advanceStep(showNewChapterCard = false) {
    const prev = this.getCurrentStep();
    if (!this.completedStepIds.includes(prev.id)) {
      this.completedStepIds.push(prev.id);
    }
    if (this.stepIndex < QUEST_STEPS.length - 1) {
      this.stepIndex++;
      const next = QUEST_STEPS[this.stepIndex];
      if (next.chapter !== this.chapter) {
        this.chapter = next.chapter;
        const ch = CHAPTERS[this.chapter - 1];
        applyLightingMood(this.world, ch.mood);
        if (this.chapter >= 6) this.world.coronationGlowGroup.visible = true;
        if (showNewChapterCard && this.phase !== GamePhase.RankUp) {
          this.phase = GamePhase.ChapterCard;
        }
      }
      this.syncNpcVisibility();
    }
    this.saveGame();
  }

  private syncNpcVisibility() {
    // Hide Captain Halvard NPC while sparring enemy copy is active
    const halvardNpc = this.npcRigs.get('captain_halvard');
    if (halvardNpc) {
      halvardNpc.rig.root.visible = this.currentCombatGroupId !== 'sparring_halvard';
    }
    // Hide Duke Morrick NPC once duel starts or after defeat
    const dukeNpc = this.npcRigs.get('duke_morrick');
    if (dukeNpc) {
      dukeNpc.rig.root.visible =
        this.chapter === 5 &&
        this.currentCombatGroupId !== 'duke_morrick' &&
        !this.flags.has('morrick_defeated');
    }
  }

  private spawnEnemyGroup(groupId: string) {
    this.clearEnemies();
    const defs = ENEMY_GROUPS[groupId];
    if (!defs) return;
    this.currentCombatGroupId = groupId;
    this.syncNpcVisibility();

    for (const def of defs) {
      let maxHp = def.maxHealth;
      // Realistic payoff for player's diplomacy & mercy!
      if (groupId === 'duke_morrick') {
        if (this.flags.has('smuggler_informant')) maxHp = Math.round(maxHp * 0.85);
        if (this.flags.has('vanguard_spared')) maxHp = Math.round(maxHp * 0.88);
      }

      const rig = buildCharacterRig({
        tunicColor: def.tunicColor,
        cloakColor: 0x2a1414,
        armorTier: def.armorTier,
        hasWeapon: true,
        hasShield: def.armorTier >= 2,
        scale: def.scale,
        roleVariant: def.appearance === 'duke_boss' ? 'duke' : 'enemy',
        textures: this.textures,
      });
      const y = walkableHeightAt(def.position[0], def.position[1]);
      rig.root.position.set(def.position[0], y, def.position[1]);
      this.scene.add(rig.root);

      this.activeEnemies.push({
        def,
        rig,
        x: def.position[0],
        z: def.position[1],
        health: maxHp,
        maxHealth: maxHp,
        state: 'chase',
        timer: 0.4 + Math.random() * 0.4,
        hitDealt: false,
        fadeTimer: 2.0,
      });
    }
  }

  private clearEnemies() {
    for (const e of this.activeEnemies) {
      this.scene.remove(e.rig.root);
    }
    this.activeEnemies = [];
    this.currentCombatGroupId = null;
  }

  // ── INTERACTION & COMBAT ────────────────────────────────────────────
  public tryInteract() {
    if (this.phase !== GamePhase.Playing) return;
    const prompt = this.getNearbyPrompt();
    if (!prompt?.npcId) return;

    const map = buildDialogueForNpc(
      prompt.npcId,
      this.chapter,
      this.getCurrentStep().id,
      Array.from(this.flags)
    );
    this.activeDialogueMap = map;
    this.activeDialogueNodeId = 'root';
    this.activeNpcId = prompt.npcId;
    this.blockHeld = false;
    this.phase = GamePhase.Dialogue;
    this.pushHud(true);
  }

  public tryAttack() {
    if (this.phase !== GamePhase.Playing) return;
    if (this.attackCooldown > 0 || this.dodgeTimer > 0) return;
    if (this.stats.weaponTier <= 0) {
      this.addToast('Visit Gareth the Smith to equip a sword', 'slate');
      return;
    }
    if (this.stats.stamina < 14) return;

    this.stats.stamina = Math.max(0, this.stats.stamina - 14);
    this.attackCooldown = 0.46;
    this.attackHitPending = true;
    this.attackHitTimer = 0.16;
    this.playerRig.attackProgress = 1.0;
    this.audio.playSwing();

    // Forward step lunge slightly toward nearest enemy
    const target = this.findNearestAliveEnemy(4.2);
    if (target) {
      this.playerFacing = Math.atan2(target.x - this.playerX, target.z - this.playerZ);
    }
    this.playerX += Math.sin(this.playerFacing) * 0.45;
    this.playerZ += Math.cos(this.playerFacing) * 0.45;
  }

  public tryDodge() {
    if (this.phase !== GamePhase.Playing) return;
    if (this.dodgeTimer > 0 || this.stats.stamina < 22) return;
    this.stats.stamina -= 22;
    this.dodgeTimer = 0.28;
    this.dodgeDirX = Math.sin(this.playerFacing);
    this.dodgeDirZ = Math.cos(this.playerFacing);
    this.spawnSparks(this.playerX, walkableHeightAt(this.playerX, this.playerZ) + 0.3, this.playerZ, 0xc8b58a, 5);
  }

  public tryDrinkDraught() {
    if (this.phase !== GamePhase.Playing) return;
    if (this.stats.draughts <= 0) {
      this.addToast('No healing draughts remaining', 'red');
      return;
    }
    if (this.stats.health >= this.stats.maxHealth) return;
    this.stats.draughts--;
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + 55);
    this.audio.playHeal();
    this.spawnSparks(
      this.playerX,
      walkableHeightAt(this.playerX, this.playerZ) + 1.2,
      this.playerZ,
      0x6bc482,
      10
    );
    this.addToast('Restored +55 Vitality', 'green');
    this.pushHud(true);
  }

  private getPlayerDamage(): number {
    return 18 + this.stats.weaponTier * 7;
  }

  private resolvePlayerAttackHit() {
    const reach = 3.15;
    let landed = false;
    for (const enemy of this.activeEnemies) {
      if (enemy.state === 'dead') continue;
      const dx = enemy.x - this.playerX;
      const dz = enemy.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;

      // Angle check (generous forward arc)
      const angleToEnemy = Math.atan2(dx, dz);
      let diff = angleToEnemy - this.playerFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1.3 && dist > 1.5) continue;

      const dmg = enemy.state === 'stagger' ? Math.round(this.getPlayerDamage() * 1.45) : this.getPlayerDamage();
      enemy.health = Math.max(0, enemy.health - dmg);
      enemy.rig.hitFlash = 1;
      // Knockback
      const nx = dist > 0.01 ? dx / dist : 0;
      const nz = dist > 0.01 ? dz / dist : 1;
      enemy.x += nx * 0.55;
      enemy.z += nz * 0.55;
      this.resolveCollisions(enemy);

      this.spawnSparks(
        enemy.x,
        walkableHeightAt(enemy.x, enemy.z) + 1.25,
        enemy.z,
        enemy.state === 'stagger' ? 0xf5d478 : 0xffaa66,
        10
      );
      landed = true;

      if (enemy.health <= 0) {
        enemy.state = 'dead';
        enemy.rig.isDead = true;
        this.stats.enemiesDefeated++;
        this.audio.playHit(true);
      }
    }

    if (landed) {
      this.audio.playHit(false);
      this.hitstopTimer = 0.04;
      this.screenShake = 0.22;
      this.checkCombatVictory();
    }
  }

  private checkCombatVictory() {
    const alive = this.activeEnemies.some((e) => e.state !== 'dead');
    if (alive || !this.currentCombatGroupId) return;

    const groupId = this.currentCombatGroupId;
    this.currentCombatGroupId = null;

    if (groupId === 'bridge_bandits') {
      this.stats.silver += 25;
      this.stats.honor += 8;
      this.audio.playCoin();
      this.addToast('Highwaymen defeated · Grain ledger recovered (+25 Silver)', 'gold');
      this.advanceStep();
    } else if (groupId === 'sparring_halvard') {
      this.stats.health = this.stats.maxHealth;
      this.stats.honor += 10;
      this.stats.trust += 8;
      this.audio.playFanfare(false);
      this.addToast('Captain Halvard yields — Well fought!', 'gold');
      this.advanceStep();
      this.syncNpcVisibility();
    } else if (groupId === 'watch_raiders') {
      this.stats.silver += 45;
      this.stats.honor += 12;
      this.stats.trust += 12;
      this.audio.playFanfare(false);
      this.addToast('Stonebridge Watchtower saved! (+45 Silver)', 'gold');
      this.advanceStep();
    } else if (groupId === 'ser_malakor') {
      this.stats.honor += 18;
      this.stats.influence += 12;
      this.audio.playFanfare(false);
      this.addToast('Ser Malakor defeated · Lord Vane opens his granaries!', 'gold');
      this.advanceStep();
    } else if (groupId === 'gate_vanguard') {
      this.stats.silver += 60;
      this.stats.honor += 15;
      this.audio.playFanfare(false);
      this.addToast('Castle Gatehouse held! (+60 Silver)', 'gold');
      this.advanceStep();
    } else if (groupId === 'duke_morrick') {
      this.flags.add('morrick_defeated');
      this.stats.honor += 20;
      this.stats.influence += 20;
      this.audio.playFanfare(true);
      this.addToast('Duke Morrick yields! Speak with Chancellor Osgood.', 'gold');
      this.advanceStep(true);
      this.syncNpcVisibility();
    }

    this.saveGame();
    this.pushHud(true);
  }

  private spawnSparks(x: number, y: number, z: number, color: number, count: number) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          2.0 + Math.random() * 4.5,
          (Math.random() - 0.5) * 6.5
        ),
        life: 0.42,
        maxLife: 0.42,
      });
    }
  }

  private resolveCollisions(entity: { x: number; z: number }) {
    // World valley border clamp
    const r = Math.hypot(entity.x, entity.z);
    if (r > 66) {
      entity.x = (entity.x / r) * 66;
      entity.z = (entity.z / r) * 66;
    }
    for (const c of this.world.colliders) {
      const dx = entity.x - c.x;
      const dz = entity.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = c.r + 0.52;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        entity.x += (dx / dist) * push;
        entity.z += (dz / dist) * push;
      }
    }
  }

  private findNearestAliveEnemy(maxRange: number): ActiveEnemy | null {
    let best: ActiveEnemy | null = null;
    let bestD = maxRange;
    for (const e of this.activeEnemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private getCurrentStep() {
    return QUEST_STEPS[Math.min(this.stepIndex, QUEST_STEPS.length - 1)];
  }

  private getNearbyPrompt(): NearbyPrompt | null {
    if (this.activeEnemies.some((e) => e.state !== 'dead' && Math.hypot(e.x - this.playerX, e.z - this.playerZ) < 6)) {
      return null;
    }
    let closest: { id: string; name: string; role: string; dist: number } | null = null;
    for (const [id, entry] of this.npcRigs) {
      if (!entry.rig.root.visible) continue;
      const d = Math.hypot(entry.def.position[0] - this.playerX, entry.def.position[1] - this.playerZ);
      if (d < 4.2 && (!closest || d < closest.dist)) {
        closest = { id, name: entry.def.name, role: entry.def.role, dist: d };
      }
    }
    if (!closest) return null;
    const isTarget = !this.freeRoam && this.getCurrentStep().targetNpcId === closest.id;
    return {
      type: 'npc',
      npcId: closest.id,
      label: isTarget ? `Speak with ${closest.name}` : `Talk to ${closest.name}`,
      sublabel: closest.role,
    };
  }

  // ── MAIN LOOP ───────────────────────────────────────────────────────
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsedTime += rawDt;

    const dt = this.hitstopTimer > 0 ? rawDt * 0.15 : rawDt;
    if (this.hitstopTimer > 0) this.hitstopTimer -= rawDt;

    this.updateWorldAtmosphere(rawDt);
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateSparks(rawDt);
    this.updateCamera(rawDt);

    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush > 95) {
      this.pushHud(false);
      this.lastHudPush = now;
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateWorldAtmosphere(dt: number) {
    const t = this.elapsedTime;
    // Flutter banners gently
    for (let i = 0; i < this.world.banners.length; i++) {
      this.world.banners[i].rotation.x = Math.sin(t * 2.1 + i * 0.7) * 0.11;
    }
    // Rotate mill waterwheel & animate river ripples
    this.world.waterWheel.rotation.x += dt * 0.8;
    this.world.waterBump.offset.x += dt * 0.08;
    this.world.waterBump.offset.y += dt * 0.02;

    // Drifting sky clouds
    for (const c of this.world.clouds) {
      c.group.position.x += dt * c.speed;
      if (c.group.position.x > 130) c.group.position.x = -130;
    }
    // Animate chimney smoke
    for (const s of this.world.smokeParticles) {
      const cycle = ((t * s.speed + s.offset) % 5.0) / 5.0;
      s.mesh.position.y = s.origin.y + cycle * 6.5;
      s.mesh.position.x = s.origin.x + Math.sin(t + s.offset) * cycle * 1.4 + cycle * 1.6;
      s.mesh.scale.setScalar(0.8 + cycle * 1.8);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.34;
    }
    // Flicker flames & lights
    for (const fl of this.world.flames) {
      const f = 0.85 + Math.sin(t * 14 + fl.offset) * 0.18 + Math.cos(t * 23 + fl.offset) * 0.08;
      fl.mesh.scale.set(f, 0.9 + Math.sin(t * 11 + fl.offset) * 0.22, f);
    }
    for (const l of this.world.flameLights) {
      l.light.intensity = l.baseIntensity + Math.sin(t * 10 + l.offset) * 1.8;
    }
    // Birds circling above valley
    for (const b of this.world.birds) {
      b.angle += dt * b.speed;
      b.group.position.set(
        Math.cos(b.angle) * b.radius,
        b.height + Math.sin(t * 0.8 + b.angle) * 1.2,
        Math.sin(b.angle) * b.radius - 10
      );
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(t * 6.5 + b.radius) * 0.38;
      b.group.children[0].rotation.z = flap;
      b.group.children[1].rotation.z = -flap;
    }
    // Drifting golden motes
    this.world.motes.rotation.y += dt * 0.015;

    // Quest beacon
    const step = this.getCurrentStep();
    const showBeacon =
      !this.freeRoam &&
      (this.phase === GamePhase.Playing || this.phase === GamePhase.Dialogue);
    this.questBeaconGroup.visible = showBeacon;
    if (showBeacon) {
      const bx = step.targetPos[0];
      const bz = step.targetPos[1];
      const by = walkableHeightAt(bx, bz);
      this.questBeaconGroup.position.set(bx, by, bz);
      this.questDiamond.position.y = 2.85 + Math.sin(t * 3.0) * 0.22;
      this.questDiamond.rotation.y = t * 1.6;
      const pulse = 1 + Math.sin(t * 2.4) * 0.08;
      this.questRing.scale.setScalar(pulse);
    }

    // Idle animation on NPCs
    for (const [, entry] of this.npcRigs) {
      if (entry.rig.root.visible) {
        updateCharacterAnimation(entry.rig, dt, 0, false, false);
      }
    }
  }

  private updatePlayer(dt: number) {
    // Regenerate stamina smoothly
    const staminaRegen = this.blockHeld ? 10 : 28;
    if (this.phase === GamePhase.Playing && this.attackCooldown <= 0) {
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + staminaRegen * dt);
    }
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.attackHitPending) {
      this.attackHitTimer -= dt;
      if (this.attackHitTimer <= 0) {
        this.attackHitPending = false;
        this.resolvePlayerAttackHit();
      }
    }

    let speedRatio = 0;

    if (this.phase === GamePhase.Playing && !this.playerRig.isDead) {
      // Camera keyboard yaw rotation convenience (J / L)
      if (this.keys.has('KeyJ')) this.camYaw += dt * 1.9;
      if (this.keys.has('KeyL')) this.camYaw -= dt * 1.9;

      if (this.dodgeTimer > 0) {
        this.dodgeTimer -= dt;
        const dodgeSpeed = 12.5;
        this.playerX += this.dodgeDirX * dodgeSpeed * dt;
        this.playerZ += this.dodgeDirZ * dodgeSpeed * dt;
        speedRatio = 1.0;
      } else {
        let forwardInput = 0;
        let rightInput = 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rightInput += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rightInput -= 1;

        if (forwardInput !== 0 || rightInput !== 0) {
          _vForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
          _vRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
          _vMove.set(0, 0, 0)
            .addScaledVector(_vForward, forwardInput)
            .addScaledVector(_vRight, rightInput)
            .normalize();

          const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && !this.blockHeld;
          const speed = this.blockHeld ? 3.2 : sprinting ? 8.8 : 5.9;
          this.playerX += _vMove.x * speed * dt;
          this.playerZ += _vMove.z * speed * dt;
          const desiredFacing = Math.atan2(_vMove.x, _vMove.z);
          let diff = desiredFacing - this.playerFacing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerFacing += diff * Math.min(1, dt * 12);
          speedRatio = sprinting ? 1.0 : 0.6;
          this.audio.playFootstep(isOnStoneSurface(this.playerX, this.playerZ));
        }
      }

      // Passive gentle out-of-combat recovery
      if (this.activeEnemies.every((e) => e.state === 'dead')) {
        this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + dt * 2.5);
      }

      const tmp = { x: this.playerX, z: this.playerZ };
      this.resolveCollisions(tmp);
      this.playerX = tmp.x;
      this.playerZ = tmp.z;
    }

    const py = walkableHeightAt(this.playerX, this.playerZ);
    this.playerRig.root.position.set(this.playerX, py, this.playerZ);
    this.playerRig.root.rotation.y = this.playerFacing;
    updateCharacterAnimation(this.playerRig, dt, speedRatio, this.blockHeld, false);
  }

  private updateEnemies(dt: number) {
    if (this.phase !== GamePhase.Playing) return;

    for (let i = this.activeEnemies.length - 1; i >= 0; i--) {
      const e = this.activeEnemies[i];
      if (e.state === 'dead') {
        updateCharacterAnimation(e.rig, dt, 0, false, false);
        e.fadeTimer -= dt;
        if (e.fadeTimer <= 0) {
          this.scene.remove(e.rig.root);
          this.activeEnemies.splice(i, 1);
        }
        continue;
      }

      const dx = this.playerX - e.x;
      const dz = this.playerZ - e.z;
      const dist = Math.hypot(dx, dz);
      const facing = Math.atan2(dx, dz);
      e.rig.root.rotation.y = facing;

      let speedRatio = 0;
      let isWindup = false;

      if (e.state === 'stagger') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'chase';
      } else if (e.state === 'chase') {
        if (dist > 2.2) {
          e.x += (dx / dist) * e.def.speed * dt;
          e.z += (dz / dist) * e.def.speed * dt;
          this.resolveCollisions(e);
          speedRatio = 0.65;
        } else {
          e.state = 'windup';
          e.timer = e.def.attackWindup;
          e.hitDealt = false;
        }
      } else if (e.state === 'windup') {
        isWindup = true;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'attack';
          e.timer = 0.34;
          e.rig.attackProgress = 1.0;
          this.audio.playSwing();
        }
      } else if (e.state === 'attack') {
        e.timer -= dt;
        if (!e.hitDealt && e.timer < 0.22) {
          e.hitDealt = true;
          if (dist < 2.9 && this.dodgeTimer <= 0) {
            const heldDuration = this.elapsedTime - this.blockStartTime;
            if (this.blockHeld && heldDuration < 0.38) {
              // Timed Parry!
              e.state = 'stagger';
              e.timer = 1.65;
              this.stats.parriesLanded++;
              this.audio.playParry();
              this.screenShake = 0.28;
              this.spawnSparks(
                this.playerX + Math.sin(this.playerFacing) * 0.6,
                walkableHeightAt(this.playerX, this.playerZ) + 1.35,
                this.playerZ + Math.cos(this.playerFacing) * 0.6,
                0xfff0a6,
                16
              );
              this.addToast('Parry! Counter-strike now', 'gold');
            } else if (this.blockHeld) {
              const reduced = Math.max(2, Math.round(e.def.damage * 0.22));
              this.stats.health = Math.max(0, this.stats.health - reduced);
              this.stats.stamina = Math.max(0, this.stats.stamina - 16);
              this.audio.playBlock();
              this.screenShake = 0.14;
            } else {
              this.stats.health = Math.max(0, this.stats.health - e.def.damage);
              this.playerRig.hitFlash = 1;
              this.audio.playHit(true);
              this.screenShake = 0.3;
              this.spawnSparks(
                this.playerX,
                walkableHeightAt(this.playerX, this.playerZ) + 1.2,
                this.playerZ,
                0xc23c34,
                8
              );
            }

            if (this.stats.health <= 0) {
              this.playerRig.isDead = true;
              this.phase = GamePhase.Defeated;
              this.pushHud(true);
            }
          }
        }
        if (e.timer <= 0 && e.state !== 'stagger') {
          e.state = 'recover';
          e.timer = e.def.attackCooldown;
        }
      } else if (e.state === 'recover') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'chase';
      }

      const ey = walkableHeightAt(e.x, e.z);
      e.rig.root.position.set(e.x, ey, e.z);
      updateCharacterAnimation(e.rig, dt, speedRatio, false, isWindup);
    }
  }

  private updateSparks(dt: number) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vel.y -= 14 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.scale.setScalar(sp.life / sp.maxLife);
    }
  }

  private updateCamera(dt: number) {
    if (this.phase === GamePhase.Title || this.phase === GamePhase.ChapterCard) {
      this.titleOrbitAngle += dt * 0.1;
      const radius = 58;
      _vCamDesired.set(
        Math.sin(this.titleOrbitAngle) * radius * 0.85,
        24 + Math.sin(this.titleOrbitAngle * 0.5) * 3,
        Math.cos(this.titleOrbitAngle) * radius * 0.72 + 4
      );
      _vLookAt.set(0, 5.5, -12);
      this.camera.position.lerp(_vCamDesired, Math.min(1, dt * 1.4));
      this.camera.lookAt(_vLookAt);
      return;
    }

    if (this.phase === GamePhase.Coronation) {
      this.titleOrbitAngle += dt * 0.22;
      _vCamDesired.set(Math.sin(this.titleOrbitAngle) * 10, 10.5, -42 + Math.cos(this.titleOrbitAngle) * 5);
      _vLookAt.set(0, 8.2, -52);
      this.camera.position.lerp(_vCamDesired, Math.min(1, dt * 1.8));
      this.camera.lookAt(_vLookAt);
      return;
    }

    const py = walkableHeightAt(this.playerX, this.playerZ);
    _vCamTarget.set(this.playerX, py + 1.85, this.playerZ);

    const horizontal = Math.cos(this.camPitch) * this.camDist;
    const vertical = Math.sin(this.camPitch) * this.camDist + 1.5;
    _vCamDesired.set(
      _vCamTarget.x + Math.sin(this.camYaw) * horizontal,
      _vCamTarget.y + vertical,
      _vCamTarget.z + Math.cos(this.camYaw) * horizontal
    );

    // Keep camera above terrain
    const minGround = walkableHeightAt(_vCamDesired.x, _vCamDesired.z) + 1.3;
    if (_vCamDesired.y < minGround) _vCamDesired.y = minGround;

    // Gentle screen shake on impacts
    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0) {
      shakeX = (Math.random() - 0.5) * this.screenShake;
      shakeY = (Math.random() - 0.5) * this.screenShake;
      this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vCamDesired.x, 8, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vCamDesired.y, 8, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vCamDesired.z, 8, dt);
    this.camera.lookAt(_vCamTarget);
  }

  private addToast(text: string, tone: ToastMessage['tone']) {
    const id = ++this.toastCounter;
    this.toasts.push({ id, text, tone });
    if (this.toasts.length > 3) this.toasts.shift();
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.pushHud(true);
    }, 3200);
  }

  private hasSaveData(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  private loadSaveMetadataCheck() {
    // just triggers pushHud with hasSave boolean
  }

  private saveGame() {
    try {
      const data: SaveData = {
        version: 1,
        chapter: this.chapter,
        stepIndex: this.stepIndex,
        rank: this.rank,
        stats: this.stats,
        flags: Array.from(this.flags),
        decisions: this.decisions,
        freeRoam: this.freeRoam,
        playerPos: [this.playerX, this.playerZ],
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }

  private pushHud(_force: boolean) {
    const step = this.getCurrentStep();
    const dx = step.targetPos[0] - this.playerX;
    const dz = step.targetPos[1] - this.playerZ;
    const distance = Math.round(Math.hypot(dx, dz));
    const worldAngle = Math.atan2(dx, dz);
    const camForwardAngle = this.camYaw + Math.PI;
    let relAngle = worldAngle - camForwardAngle;
    while (relAngle > Math.PI) relAngle -= Math.PI * 2;
    while (relAngle < -Math.PI) relAngle += Math.PI * 2;

    const focused = this.findNearestAliveEnemy(16);

    const snapshot: HudSnapshot = {
      phase: this.phase,
      chapter: CHAPTERS[Math.min(this.chapter - 1, CHAPTERS.length - 1)],
      quest: step,
      rankLabel: RANK_LABELS[this.rank],
      stats: { ...this.stats },
      nearbyPrompt: this.getNearbyPrompt(),
      activeDialogue:
        this.activeDialogueMap && this.activeDialogueNodeId
          ? this.activeDialogueMap[this.activeDialogueNodeId] || null
          : null,
      activeDialogueFlags: Array.from(this.flags),
      activeEnemiesCount: this.activeEnemies.filter((e) => e.state !== 'dead').length,
      focusedEnemy: focused
        ? {
            name: focused.def.name,
            role: focused.def.role,
            health: focused.health,
            maxHealth: focused.maxHealth,
            isBoss: focused.def.appearance === 'knight_boss' || focused.def.appearance === 'duke_boss',
            staggered: focused.state === 'stagger',
          }
        : null,
      distanceToObjective: distance,
      objectiveScreenAngle: relAngle,
      zoneName: getZoneName(this.playerX, this.playerZ),
      isBlocking: this.blockHeld,
      isInCombat: this.activeEnemies.some((e) => e.state !== 'dead'),
      muted: this.audio.isMuted(),
      freeRoam: this.freeRoam,
      decisions: [...this.decisions],
      completedStepIds: [...this.completedStepIds],
      rankUpInfo: this.pendingRankUp,
      toasts: [...this.toasts],
      hasSave: this.hasSaveData(),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerFacing: this.playerFacing,
      mapNpcs: Array.from(this.npcRigs.values())
        .filter((entry) => entry.rig.root.visible)
        .map((entry) => ({
          id: entry.def.id,
          name: entry.def.name,
          x: entry.def.position[0],
          z: entry.def.position[1],
          isQuestTarget: !this.freeRoam && step.targetNpcId === entry.def.id,
        })),
      mapEnemies: this.activeEnemies
        .filter((e) => e.state !== 'dead')
        .map((e) => ({
          x: e.x,
          z: e.z,
          isBoss: e.def.appearance === 'knight_boss' || e.def.appearance === 'duke_boss',
        })),
    };
    this.onHudUpdate(snapshot);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.sparkGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
