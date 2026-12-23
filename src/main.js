import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { Octree } from 'three/examples/jsm/math/Octree.js';
import { Capsule } from 'three/examples/jsm/math/Capsule.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

import { createIndustrialTextures } from './textures.js';
import { enhanceArenaEnvironment } from './environment.js';
import { upgradeWeaponVisuals, upgradeEnemyInstance, createVfxSystem } from './entities.js';
import { DoomAudioEngine } from './audio.js';

// ==================== PRESERVED CORE GAMEPLAY CONSTANTS ====================
const GRAVITY = 30;
const STEPS_PER_FRAME = 5;
const JUMP_FORCE = 15;
const MOVE_SPEED = 8;
const SPRINT_SPEED = 18;
const BULLET_RADIUS = 0.4;
const BULLET_SPEED = 30;
const FIRE_RATE_MS = 150;
const AMMO_REGEN_RATE = 25;
const GUN_POSITION_X = 0.1;
const GUN_POSITION_Y = -0.08;
const GUN_POSITION_Z = -0.21;
const GUN_ROTATION_X = 3;
const GUN_ROTATION_Y = 100;
const MAX_SPREAD = 30;

// ==================== SETTINGS (PERSISTED) ====================
const SETTINGS_KEY = 'doom_warriors_settings_v1';
const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.45,
  sfx: 0.9,
  sensitivity: 1.0,
  fov: 70,
  bloom: true,
  particles: true,
  muted: false
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore storage errors
  }
}

let settings = loadSettings();

// ==================== GAME STATE ====================
const STATE = {
  LOADING: 'LOADING',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  VICTORY: 'VICTORY',
  GAMEOVER: 'GAMEOVER'
};

let gameState = STATE.LOADING;
let modalReturnState = null;

// ==================== THREE.JS SCENE & RENDERER ====================
const clock = new THREE.Clock();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090a0e);

const camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.05, 1000);
camera.rotation.order = 'YXZ';
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

// Dramatic moody industrial lighting
const hemiLight = new THREE.HemisphereLight(0x4b5568, 0x1a0b0d, 0.45);
scene.add(hemiLight);

const directionalLight = new THREE.DirectionalLight(0xffd2a8, 2.2);
directionalLight.position.set(-5, 25, -1);
directionalLight.castShadow = true;
directionalLight.shadow.camera.near = 0.01;
directionalLight.shadow.camera.far = 120;
directionalLight.shadow.camera.right = 28;
directionalLight.shadow.camera.left = -28;
directionalLight.shadow.camera.top = 28;
directionalLight.shadow.camera.bottom = -28;
directionalLight.shadow.mapSize.width = 1024;
directionalLight.shadow.mapSize.height = 1024;
directionalLight.shadow.bias = -0.0002;
scene.add(directionalLight);

// Subtle crimson rim light from deep corridor
const rimLight = new THREE.DirectionalLight(0xc8102e, 0.85);
rimLight.position.set(6, 8, -28);
scene.add(rimLight);

const textures = createIndustrialTextures();
const vfx = createVfxSystem(scene, textures);
let arenaEnv = null;

// ==================== POST-PROCESSING ====================
// Fixed balanced unsharp mask kernel (5 - 4 = 1.0 net gain)
const SharpenShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    strength: { value: 0.22 }
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float strength;
    varying vec2 vUv;
    void main() {
      vec2 step = 1.0 / resolution;
      vec3 center = texture2D(tDiffuse, vUv).rgb;
      vec3 blur = (
        texture2D(tDiffuse, vUv + vec2(-step.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2( step.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, -step.y)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0,  step.y)).rgb
      ) * 0.25;
      vec3 sharp = center + (center - blur) * strength;
      gl_FragColor = vec4(max(sharp, 0.0), 1.0);
    }
  `
};

// Improved crimson cinematic damage vignette + subtle chromatic aberration
const DamageShader = {
  uniforms: {
    tDiffuse: { value: null },
    damageIntensity: { value: 0.0 }
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float damageIntensity;
    varying vec2 vUv;
    void main() {
      vec2 offset = (vUv - 0.5) * 0.008 * damageIntensity;
      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 color = vec3(r, g, b);
      if (damageIntensity > 0.0) {
        float distToCenter = distance(vUv, vec2(0.5));
        float vignette = smoothstep(0.32, 0.95, distToCenter) * min(damageIntensity, 1.2);
        color = mix(color, vec3(0.78, 0.06, 0.14), clamp(vignette * 0.55, 0.0, 0.68));
      }
      gl_FragColor = vec4(color, 1.0);
    }
  `
};

const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.42,
  0.28,
  0.72
);
bloomPass.enabled = settings.bloom;
const sharpenPass = new ShaderPass(SharpenShader);
const damagePass = new ShaderPass(DamageShader);

const composer = new EffectComposer(renderer);
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(sharpenPass);
composer.addPass(damagePass);

// ==================== DOM REFERENCES ====================
const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingBar = document.getElementById('loading-bar-fill');
const elLoadingPct = document.getElementById('loading-progress');
const elLoadingStatus = document.getElementById('loading-status');
const elLoadingTip = document.getElementById('loading-tip');

const elMainMenu = document.getElementById('main-menu');
const elHud = document.getElementById('hud-layer');
const elPauseScreen = document.getElementById('pause-screen');
const elControlsModal = document.getElementById('controls-modal');
const elSettingsModal = document.getElementById('settings-modal');
const elAboutModal = document.getElementById('about-modal');
const elClearedScreen = document.getElementById('cleared-screen');
const elGameOverScreen = document.getElementById('gameover-screen');

const uiAmmo = document.getElementById('ammo-bar-fill');
const uiAmmoVal = document.getElementById('ammo-value');
const uiAmmoStatus = document.getElementById('ammo-status');
const uiHp = document.getElementById('hp-bar-fill');
const uiHpTrail = document.getElementById('hp-bar-trail');
const uiHpVal = document.getElementById('hp-value');
const uiHpStatus = document.getElementById('hp-status');
const uiHpCard = document.getElementById('hp-card');
const uiDamageVig = document.getElementById('damage-vignette');
const uiLowHpVig = document.getElementById('low-hp-vignette');
const uiBossFlash = document.getElementById('boss-flash-overlay');
const uiMuzzleFlash = document.getElementById('muzzle-screen-flash');

const uiBoss = document.getElementById('boss-ui');
const uiBossHpBar = document.getElementById('boss-hp-bar-fill');
const uiBossHpTrail = document.getElementById('boss-hp-bar-trail');
const uiBossHpPct = document.getElementById('boss-hp-pct');

const uiKills = document.getElementById('hud-kills');
const uiHostiles = document.getElementById('hud-hostiles');
const uiTimer = document.getElementById('hud-timer');
const uiPhase = document.getElementById('hud-phase');
const uiPhaseDot = document.getElementById('phase-dot');
const uiAlert = document.getElementById('tactical-alert');
const uiAlertText = document.getElementById('tactical-alert-text');
const uiCrosshair = document.getElementById('crosshair');
const uiHitmarker = document.getElementById('hitmarker');
const uiKillTag = document.getElementById('kill-tag');
const uiLockHint = document.getElementById('lock-hint');
const uiHudMuteState = document.getElementById('hud-mute-state');

const LOADING_TIPS = [
  'TIP: Continuous movement prevents Phantom Stalker ambush hits.',
  'TIP: Jump or strafe sharply between Obliterator Core radial volleys.',
  'TIP: Release fire briefly to let your DW-X9 Pulse Capacitor recharge.',
  'TIP: Press ESC or P anytime to pause and adjust sensitivity or audio.'
];
elLoadingTip.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];

// ==================== AUDIO SETUP ====================
const listener = new THREE.AudioListener();
camera.add(listener);
const audioEngine = new DoomAudioEngine(listener, settings);
audioEngine.setMuted(settings.muted);

const loadingManager = new THREE.LoadingManager();
const gltfLoader = new GLTFLoader(loadingManager);
const rgbeLoader = new RGBELoader(loadingManager);
const audioLoader = new THREE.AudioLoader(loadingManager);

const sounds = {
  bgm: new THREE.Audio(listener),
  shot: new THREE.Audio(listener),
  impact: new THREE.Audio(listener),
  hurt1: new THREE.Audio(listener),
  hurt2: new THREE.Audio(listener),
  dash: new THREE.Audio(listener),
  damaging: new THREE.Audio(listener)
};

function updateBufferVolumes() {
  sounds.bgm.setVolume(settings.music * 0.42);
  sounds.shot.setVolume(settings.sfx * 0.65);
  sounds.impact.setVolume(settings.sfx * 0.52);
  sounds.hurt1.setVolume(settings.sfx * 0.8);
  sounds.hurt2.setVolume(settings.sfx * 0.8);
  sounds.dash.setVolume(settings.sfx * 0.75);
  sounds.damaging.setVolume(settings.sfx * 0.55);
}

const playSound = (audio) => {
  if (!audio || !audio.buffer) return;
  if (audio.isPlaying) audio.stop();
  audio.play();
};

audioLoader.load('assets/bgm.ogg', b => { sounds.bgm.setBuffer(b); sounds.bgm.setLoop(true); updateBufferVolumes(); });
audioLoader.load('assets/shot.ogg', b => { sounds.shot.setBuffer(b); updateBufferVolumes(); });
audioLoader.load('assets/bullet-hit.ogg', b => { sounds.impact.setBuffer(b); updateBufferVolumes(); });
audioLoader.load('assets/hurt1.ogg', b => { sounds.hurt1.setBuffer(b); updateBufferVolumes(); });
audioLoader.load('assets/hurt2.ogg', b => { sounds.hurt2.setBuffer(b); updateBufferVolumes(); });
audioLoader.load('assets/mini-boss-shift.ogg', b => { sounds.dash.setBuffer(b); updateBufferVolumes(); });
audioLoader.load('assets/damaging.ogg', b => { sounds.damaging.setBuffer(b); sounds.damaging.setLoop(true); updateBufferVolumes(); });

let auraBuffer1, auraBuffer2, auraBuffer3;
audioLoader.load('assets/basic-aura.ogg', b => auraBuffer1 = b);
audioLoader.load('assets/miniboss-aura.ogg', b => auraBuffer2 = b);
audioLoader.load('assets/boss-aura.ogg', b => auraBuffer3 = b);

let dieBuffer1, dieBuffer2, dieBuffer3;
audioLoader.load('assets/basic-die.ogg', b => dieBuffer1 = b);
audioLoader.load('assets/miniboss-die.ogg', b => dieBuffer2 = b);
audioLoader.load('assets/boss-die.ogg', b => dieBuffer3 = b);

rgbeLoader.load('assets/env.hdr', (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = texture;
  scene.background = new THREE.Color(0x090a0e);
});

loadingManager.onProgress = (url, loaded, total) => {
  const pct = Math.floor((loaded / total) * 100);
  elLoadingPct.textContent = pct + '%';
  elLoadingBar.style.width = pct + '%';
  if (url.includes('gun')) elLoadingStatus.textContent = 'LOADING DW-X9 PULSE CARBINE...';
  else if (url.includes('warehouse')) elLoadingStatus.textContent = 'BUILDING INDUSTRIAL ARENA...';
  else if (url.includes('boss')) elLoadingStatus.textContent = 'CALIBRATING HOSTILE SIGNATURES...';
  else if (url.includes('.ogg')) elLoadingStatus.textContent = 'SYNCING COMBAT AUDIO...';
  else elLoadingStatus.textContent = 'INITIALIZING ARENA ASSETS...';
};

loadingManager.onError = (url) => {
  console.warn('[DOOM WARRIORS] Asset failed to load:', url);
};

loadingManager.onLoad = () => {
  elLoadingBar.style.width = '100%';
  elLoadingPct.textContent = '100%';
  elLoadingStatus.textContent = 'SYSTEMS ONLINE';
  setTimeout(() => {
    elLoadingScreen.classList.add('fade-out');
    setTimeout(() => { elLoadingScreen.style.display = 'none'; }, 450);
    setGameState(STATE.MENU);
  }, 280);
  renderer.setAnimationLoop(animate);
};

// ==================== WORLD & COLLISION ====================
const worldOctree = new Octree();
let playerOnFloor = false;

gltfLoader.load('assets/warehouse.glb', (gltf) => {
  const level = gltf.scene;
  scene.add(level);
  worldOctree.fromGraphNode(level);
  arenaEnv = enhanceArenaEnvironment(scene, level, textures);
  arenaEnv.setParticlesEnabled(settings.particles);
});

// ==================== TEMP OBJECTS (ZERO PER-FRAME GC) ====================
const _tempVec2 = new THREE.Vector2();
const _tempVec3 = new THREE.Vector3();
const _tempVec3B = new THREE.Vector3();
const _tempVec3C = new THREE.Vector3();
const _tempVec3D = new THREE.Vector3();
const _tempSphere = new THREE.Sphere();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);

// ==================== WEAPON ====================
const mixers = [];
let gunMixer = null;
let gun = null;
let weaponFx = null;
let lastFireTime = 0;

gltfLoader.load('assets/gun.glb', (gltf) => {
  gun = gltf.scene;
  gun.scale.set(0.2, 0.2, 0.2);
  gun.position.set(GUN_POSITION_X, GUN_POSITION_Y, GUN_POSITION_Z);
  gun.rotation.y = THREE.MathUtils.degToRad(GUN_ROTATION_Y);
  gun.rotation.x = THREE.MathUtils.degToRad(GUN_ROTATION_X);
  gun.visible = gameState === STATE.PLAYING || gameState === STATE.PAUSED;

  weaponFx = upgradeWeaponVisuals(gun, textures);

  if (gltf.animations && gltf.animations.length > 0) {
    gunMixer = new THREE.AnimationMixer(gun);
    mixers.push(gunMixer);
    gunMixer.clipAction(gltf.animations[0]).play();
  }

  camera.add(gun);
});

// ==================== PROJECTILE POOLS ====================
// High-contrast tracer bolts (Electric Orange / White-Hot) vs Boss Blood-Red orbs
const bulletGroupGeo = new THREE.SphereGeometry(BULLET_RADIUS * 0.72, 12, 12);
const bulletTracerGeo = new THREE.CylinderGeometry(BULLET_RADIUS * 0.16, BULLET_RADIUS * 0.34, 1.5, 8);
bulletTracerGeo.rotateX(Math.PI / 2);
const bossSphereGeo = new THREE.SphereGeometry(BULLET_RADIUS * 1.28, 16, 16);
const bossHaloGeo = new THREE.RingGeometry(BULLET_RADIUS * 1.4, BULLET_RADIUS * 1.85, 16);

const bulletCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
const bulletTracerMat = new THREE.MeshBasicMaterial({
  color: 0xff6a24,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const bossBulletMat = new THREE.MeshStandardMaterial({
  color: 0x3a050b,
  emissive: 0xff1e3c,
  emissiveIntensity: 3.5,
  roughness: 0.2
});
const bossHaloMat = new THREE.MeshBasicMaterial({
  color: 0xff6a24,
  transparent: true,
  opacity: 0.75,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const bulletPool = [];
const bossBulletPool = [];

for (let i = 0; i < 30; i++) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(bulletGroupGeo, bulletCoreMat);
  const tracer = new THREE.Mesh(bulletTracerGeo, bulletTracerMat);
  tracer.position.z = -0.75;
  grp.add(core, tracer);
  grp.visible = false;
  scene.add(grp);
  bulletPool.push({ mesh: grp, active: false, velocity: new THREE.Vector3(), timeAlive: 0, stopped: false, stopTime: 0 });
}

for (let i = 0; i < 24; i++) {
  const grp = new THREE.Group();
  const orb = new THREE.Mesh(bossSphereGeo, bossBulletMat);
  const halo = new THREE.Mesh(bossHaloGeo, bossHaloMat);
  halo.rotation.x = Math.PI / 2;
  grp.add(orb, halo);
  grp.visible = false;
  scene.add(grp);
  bossBulletPool.push({ mesh: grp, active: false, velocity: new THREE.Vector3(), timeAlive: 0 });
}

const getBullet = () => bulletPool.find(b => !b.active);
const getBossBullet = () => bossBulletPool.find(b => !b.active);

// ==================== ENEMY POOLS ====================
class Enemy {
  constructor(mesh, type, hp, speed, mixer, decorParts) {
    this.mesh = mesh;
    this.type = type;
    this.hp = hp;
    this.maxHp = hp;
    this.speed = speed;
    this.timeAlive = 0;
    this.lastAttackTime = 0;
    this.active = false;
    this.mixer = mixer;
    this.action = null;
    this.state = 'alive';
    this.deathTime = 0;
    this.hitFlashTimer = 0;
    this.lastDamageToPlayerTime = 0;
    this.decorParts = decorParts;

    if (this.mixer && mesh.animations && mesh.animations.length > 0) {
      this.action = this.mixer.clipAction(mesh.animations[0]);
    }

    this.meshChildren = [];
    mesh.traverse((child) => {
      if (child.isMesh && child.material && !decorParts.some(d => d.obj === child)) {
        this.meshChildren.push(child);
      }
    });

    this.auraSound = new THREE.PositionalAudio(listener);
    this.auraSound.setRefDistance(2);
    this.auraSound.setMaxDistance(22);
    this.auraSound.setLoop(true);
    mesh.add(this.auraSound);

    this.deathSound = new THREE.PositionalAudio(listener);
    this.deathSound.setRefDistance(2);
    this.deathSound.setMaxDistance(24);
    this.deathSound.setLoop(false);
    mesh.add(this.deathSound);

    this.isDashing = false;
    this.dashTarget = new THREE.Vector3();
    this.dashTimer = 0;
    this.swarmAngle = 0;
  }
}

const enemyPool = [];
const enemyConfigs = [
  { type: 1, count: 20, file: 'assets/basic_enemy.glb', hp: 50, speed: 3, scale: 0.5 },
  { type: 2, count: 2, file: 'assets/miniboss.glb', hp: 300, speed: 4, scale: 1.0 },
  { type: 3, count: 1, file: 'assets/boss.glb', hp: 3000, speed: 2, scale: 2.0 }
];

enemyConfigs.forEach(c => {
  gltfLoader.load(c.file, (gltf) => {
    for (let i = 0; i < c.count; i++) {
      const mesh = gltf.scene.clone();
      const decorParts = upgradeEnemyInstance(mesh, c.type);
      mesh.animations = gltf.animations;
      mesh.scale.setScalar(c.scale);
      mesh.visible = false;
      scene.add(mesh);
      const mixer = new THREE.AnimationMixer(mesh);
      mixers.push(mixer);
      enemyPool.push(new Enemy(mesh, c.type, c.hp, c.speed, mixer, decorParts));
    }
  });
});

const getEnemyFromPool = (type) => enemyPool.find(e => e.type === type && !e.active && e.state !== 'dying');

// ==================== PLAYER & COMBAT STATE ====================
const playerCollider = new Capsule(new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(0, 1, 0), 0.35);
const playerVelocity = new THREE.Vector3();
const playerDirection = new THREE.Vector3();

let ammo = 100;
let hp = 100;
let isMouseDown = false;
let mouseSwayX = 0;
let mouseSwayY = 0;
let strafeTilt = 0;
let crosshairSpread = 0;
let currentDamageIntensity = 0.0;
let screenShake = 0;
let muzzleScreenAlpha = 0;
let totalElapsed = 0;
let menuElapsed = 0;
let bossSpawned = false;
let bossAlerted = false;
let lastParamsSpawnTime = 0;
let lastParamsMiniBossDeadTime = 0;
let isDamagingRange = false;

// Run telemetry
let kills = 0;
let shotsFired = 0;
let shotsHit = 0;
let bossDamageDealt = 0;
let hitmarkerTimer = 0;
let alertTimer = 0;

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

function showAlert(msg, duration = 2.8, isBoss = false) {
  uiAlertText.textContent = msg;
  uiAlert.classList.remove('hidden');
  alertTimer = duration;
  if (isBoss) {
    uiBossFlash.classList.add('active');
    setTimeout(() => uiBossFlash.classList.remove('active'), 950);
  }
}

function triggerHitmarker(isKill = false) {
  uiHitmarker.classList.remove('hit', 'kill');
  void uiHitmarker.offsetWidth;
  uiHitmarker.classList.add('hit');
  if (isKill) {
    uiHitmarker.classList.add('kill');
    uiKillTag.classList.remove('hidden');
    uiKillTag.style.animation = 'none';
    void uiKillTag.offsetWidth;
    uiKillTag.style.animation = '';
  }
  hitmarkerTimer = isKill ? 0.24 : 0.14;
  audioEngine.playHitmarker(isKill);
}

function stopCombatAudio() {
  [sounds.shot, sounds.impact, sounds.hurt1, sounds.hurt2, sounds.dash, sounds.damaging].forEach(s => {
    if (s && s.isPlaying) s.stop();
  });
  for (const e of enemyPool) {
    if (e.auraSound && e.auraSound.isPlaying) e.auraSound.stop();
    if (e.deathSound && e.deathSound.isPlaying) e.deathSound.stop();
  }
  isDamagingRange = false;
}

function resetGame() {
  stopCombatAudio();
  vfx.reset();

  // Reset player
  playerCollider.start.set(0, 0.35, 0);
  playerCollider.end.set(0, 1, 0);
  playerCollider.radius = 0.35;
  playerVelocity.set(0, 0, 0);
  camera.position.copy(playerCollider.end);
  camera.rotation.set(0, 0, 0);

  ammo = 100;
  hp = 100;
  isMouseDown = false;
  mouseSwayX = 0;
  mouseSwayY = 0;
  strafeTilt = 0;
  crosshairSpread = 0;
  currentDamageIntensity = 0;
  screenShake = 0;
  muzzleScreenAlpha = 0;
  totalElapsed = 0;
  bossSpawned = false;
  bossAlerted = false;
  lastParamsSpawnTime = 0;
  lastParamsMiniBossDeadTime = 0;
  lastFireTime = 0;

  kills = 0;
  shotsFired = 0;
  shotsHit = 0;
  bossDamageDealt = 0;

  for (const b of bulletPool) { b.active = false; b.mesh.visible = false; }
  for (const b of bossBulletPool) { b.active = false; b.mesh.visible = false; }
  for (const e of enemyPool) {
    e.active = false;
    e.state = 'dead';
    e.mesh.visible = false;
    if (e.action) e.action.stop();
  }

  // Update HUD immediately
  uiHp.style.width = '100%';
  uiHpTrail.style.width = '100%';
  uiHpVal.textContent = '100';
  uiHpStatus.textContent = 'NOMINAL';
  uiHpCard.classList.remove('low');
  uiLowHpVig.classList.remove('critical');
  uiAmmo.style.width = '100%';
  uiAmmoVal.textContent = '100';
  uiAmmoStatus.textContent = 'CAPACITOR CHARGED';
  uiBoss.classList.add('hidden');
  uiBossHpBar.style.width = '100%';
  uiBossHpTrail.style.width = '100%';
  uiBossHpPct.textContent = '100%';
  uiKills.textContent = '0';
  uiHostiles.textContent = '0';
  uiTimer.textContent = '00:00.0';
  uiPhase.textContent = 'SECTOR 04 // BREACH';
  uiPhaseDot.classList.remove('danger');
  uiAlert.classList.add('hidden');
  uiKillTag.classList.add('hidden');
  uiDamageVig.style.opacity = '0';
  damagePass.uniforms.damageIntensity.value = 0;
}

function setGameState(next) {
  gameState = next;

  elMainMenu.classList.toggle('hidden', next !== STATE.MENU);
  elHud.classList.toggle('hidden', next !== STATE.PLAYING && next !== STATE.PAUSED);
  elPauseScreen.classList.toggle('hidden', next !== STATE.PAUSED);
  elClearedScreen.classList.toggle('hidden', next !== STATE.VICTORY);
  elGameOverScreen.classList.toggle('hidden', next !== STATE.GAMEOVER);

  if (gun) {
    gun.visible = next === STATE.PLAYING || next === STATE.PAUSED;
  }

  if (next === STATE.PLAYING) {
    uiLockHint.classList.toggle('hidden', document.pointerLockElement === document.body);
  } else {
    uiLockHint.classList.add('hidden');
    isMouseDown = false;
  }

  if (next === STATE.MENU || next === STATE.VICTORY || next === STATE.GAMEOVER) {
    if (document.pointerLockElement) document.exitPointerLock();
  }
}

function safeRequestPointerLock() {
  if (!document.body.requestPointerLock) return;
  try {
    const res = document.body.requestPointerLock();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {});
    }
  } catch {
    // Pointer lock may be unavailable in some embedded browsers
  }
}

function startMission() {
  audioEngine.unlock();
  audioEngine.playUiClick();
  if (sounds.bgm.buffer && !sounds.bgm.isPlaying) sounds.bgm.play();
  resetGame();
  setGameState(STATE.PLAYING);
  showAlert('ENGAGE ALL HOSTILES', 2.4);
  safeRequestPointerLock();
}

function togglePause() {
  if (gameState === STATE.PLAYING) {
    setGameState(STATE.PAUSED);
    if (document.pointerLockElement) document.exitPointerLock();
  } else if (gameState === STATE.PAUSED) {
    // Only resume if no modal is open
    if (!elControlsModal.classList.contains('hidden') || !elSettingsModal.classList.contains('hidden')) return;
    audioEngine.playUiClick();
    setGameState(STATE.PLAYING);
    safeRequestPointerLock();
  }
}

function finishMission(win) {
  stopCombatAudio();
  if (document.pointerLockElement) document.exitPointerLock();

  const acc = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;

  if (win) {
    audioEngine.playVictory();
    document.getElementById('time-value').textContent = totalElapsed.toFixed(2) + 's';
    document.getElementById('win-kills').textContent = String(kills);
    document.getElementById('win-accuracy').textContent = acc + '%';
    let rank = 'B';
    if (totalElapsed < 105 && acc >= 55) rank = 'S';
    else if (totalElapsed < 135 && acc >= 40) rank = 'A';
    document.getElementById('win-rank').textContent = rank;
    setGameState(STATE.VICTORY);
  } else {
    audioEngine.playDefeat();
    document.getElementById('go-time').textContent = totalElapsed.toFixed(2) + 's';
    document.getElementById('go-kills').textContent = String(kills);
    document.getElementById('go-accuracy').textContent = acc + '%';
    document.getElementById('go-boss-dmg').textContent = String(bossDamageDealt);
    setGameState(STATE.GAMEOVER);
  }
}

// ==================== UI & MODAL WIRING ====================
function bindHoverAndClick(btn, fn) {
  if (!btn) return;
  btn.addEventListener('mouseenter', () => { audioEngine.unlock(); audioEngine.playUiHover(); });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    audioEngine.unlock();
    audioEngine.playUiClick();
    fn();
  });
}

function openModal(modal) {
  modalReturnState = gameState;
  modal.classList.remove('hidden');
}

function closeModal(modal) {
  modal.classList.add('hidden');
  modalReturnState = null;
}

bindHoverAndClick(document.getElementById('btn-play'), startMission);
bindHoverAndClick(document.getElementById('btn-controls'), () => openModal(elControlsModal));
bindHoverAndClick(document.getElementById('btn-settings'), () => openModal(elSettingsModal));
bindHoverAndClick(document.getElementById('btn-about'), () => openModal(elAboutModal));

bindHoverAndClick(document.getElementById('btn-resume'), () => {
  setGameState(STATE.PLAYING);
  safeRequestPointerLock();
});
bindHoverAndClick(document.getElementById('btn-pause-controls'), () => openModal(elControlsModal));
bindHoverAndClick(document.getElementById('btn-pause-settings'), () => openModal(elSettingsModal));
bindHoverAndClick(document.getElementById('btn-pause-restart'), startMission);
bindHoverAndClick(document.getElementById('btn-pause-menu'), () => {
  resetGame();
  setGameState(STATE.MENU);
});

bindHoverAndClick(document.getElementById('btn-controls-close'), () => closeModal(elControlsModal));
bindHoverAndClick(document.getElementById('btn-settings-close'), () => closeModal(elSettingsModal));
bindHoverAndClick(document.getElementById('btn-about-close'), () => closeModal(elAboutModal));

bindHoverAndClick(document.getElementById('btn-restart'), startMission);
bindHoverAndClick(document.getElementById('btn-restart-go'), startMission);
bindHoverAndClick(document.getElementById('btn-win-menu'), () => { resetGame(); setGameState(STATE.MENU); });
bindHoverAndClick(document.getElementById('btn-go-menu'), () => { resetGame(); setGameState(STATE.MENU); });

// Audio Mute Controls
const btnMenuMute = document.getElementById('btn-menu-mute');
const menuMuteLabel = document.getElementById('menu-mute-label');
const iconVolOn = btnMenuMute.querySelector('.icon-vol-on');
const iconVolOff = btnMenuMute.querySelector('.icon-vol-off');

function syncMuteUI() {
  audioEngine.setMuted(settings.muted);
  iconVolOn.classList.toggle('hidden', settings.muted);
  iconVolOff.classList.toggle('hidden', !settings.muted);
  menuMuteLabel.textContent = settings.muted ? 'MUTED' : 'AUDIO ON';
  uiHudMuteState.textContent = settings.muted ? 'MUTED' : 'SFX ON';
}

function toggleMute() {
  settings.muted = !settings.muted;
  saveSettings(settings);
  syncMuteUI();
}
bindHoverAndClick(btnMenuMute, toggleMute);
syncMuteUI();

// Settings controls
const optMaster = document.getElementById('opt-master');
const optMusic = document.getElementById('opt-music');
const optSfx = document.getElementById('opt-sfx');
const optSens = document.getElementById('opt-sens');
const optFov = document.getElementById('opt-fov');
const optBloom = document.getElementById('opt-bloom');
const optParticles = document.getElementById('opt-particles');

function syncSettingsUI() {
  optMaster.value = Math.round(settings.master * 100);
  optMusic.value = Math.round(settings.music * 100);
  optSfx.value = Math.round(settings.sfx * 100);
  optSens.value = Math.round(settings.sensitivity * 100);
  optFov.value = Math.round(settings.fov);

  document.getElementById('val-master').textContent = optMaster.value + '%';
  document.getElementById('val-music').textContent = optMusic.value + '%';
  document.getElementById('val-sfx').textContent = optSfx.value + '%';
  document.getElementById('val-sens').textContent = settings.sensitivity.toFixed(1) + 'x';
  document.getElementById('val-fov').textContent = settings.fov + '°';

  optBloom.classList.toggle('active', settings.bloom);
  optBloom.textContent = settings.bloom ? 'ON' : 'OFF';
  optParticles.classList.toggle('active', settings.particles);
  optParticles.textContent = settings.particles ? 'ON' : 'OFF';

  audioEngine.setVolumes(settings.master, settings.music, settings.sfx);
  updateBufferVolumes();
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
  bloomPass.enabled = settings.bloom;
  if (arenaEnv) arenaEnv.setParticlesEnabled(settings.particles);
}

optMaster.addEventListener('input', () => { settings.master = optMaster.value / 100; saveSettings(settings); syncSettingsUI(); });
optMusic.addEventListener('input', () => { settings.music = optMusic.value / 100; saveSettings(settings); syncSettingsUI(); });
optSfx.addEventListener('input', () => { settings.sfx = optSfx.value / 100; saveSettings(settings); syncSettingsUI(); });
optSens.addEventListener('input', () => { settings.sensitivity = optSens.value / 100; saveSettings(settings); syncSettingsUI(); });
optFov.addEventListener('input', () => { settings.fov = Number(optFov.value); saveSettings(settings); syncSettingsUI(); });
optBloom.addEventListener('click', () => { settings.bloom = !settings.bloom; saveSettings(settings); syncSettingsUI(); });
optParticles.addEventListener('click', () => { settings.particles = !settings.particles; saveSettings(settings); syncSettingsUI(); });
bindHoverAndClick(document.getElementById('btn-settings-reset'), () => {
  settings = { ...DEFAULT_SETTINGS };
  saveSettings(settings);
  syncMuteUI();
  syncSettingsUI();
});
syncSettingsUI();

// ==================== INPUT HANDLING ====================
const keyStates = {};
document.addEventListener('keydown', (event) => {
  keyStates[event.code] = true;
  if (event.code === 'KeyM') {
    toggleMute();
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (!elControlsModal.classList.contains('hidden')) {
      closeModal(elControlsModal);
    } else if (!elSettingsModal.classList.contains('hidden')) {
      closeModal(elSettingsModal);
    } else if (!elAboutModal.classList.contains('hidden')) {
      closeModal(elAboutModal);
    } else if (event.code === 'KeyP' && (gameState === STATE.PLAYING || gameState === STATE.PAUSED)) {
      togglePause();
    }
  } else if (event.code === 'KeyR' && (gameState === STATE.VICTORY || gameState === STATE.GAMEOVER)) {
    startMission();
  }
});
document.addEventListener('keyup', (event) => { keyStates[event.code] = false; });

let wasPointerLocked = false;
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === document.body;
  if (gameState === STATE.PLAYING) {
    uiLockHint.classList.toggle('hidden', locked);
    if (wasPointerLocked && !locked) {
      isMouseDown = false;
      setGameState(STATE.PAUSED);
    }
  }
  wasPointerLocked = locked;
});

document.addEventListener('mousedown', (e) => {
  if (gameState !== STATE.PLAYING) return;
  if (e.button !== 0) return;

  // Ignore clicks on interactive UI elements/buttons
  if (e.target && e.target.closest && e.target.closest('button, input, a, .modal-panel')) return;

  audioEngine.unlock();

  if (document.pointerLockElement !== document.body) {
    safeRequestPointerLock();
  }

  isMouseDown = true;
  // Fire immediately so quick single taps always register
  tryShoot();
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) isMouseDown = false; });
window.addEventListener('blur', () => { isMouseDown = false; });

document.body.addEventListener('mousemove', (event) => {
  if (gameState !== STATE.PLAYING || document.pointerLockElement !== document.body) return;
  const sensMult = settings.sensitivity;
  camera.rotation.y -= (event.movementX / 500) * sensMult;
  camera.rotation.x -= (event.movementY / 500) * sensMult;
  camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));

  mouseSwayX -= event.movementX * 0.0002;
  mouseSwayY += event.movementY * 0.0002;
});

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  sharpenPass.uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onWindowResize);

// ==================== CORE GAMEPLAY FUNCTIONS (PRESERVED) ====================
function getForwardVector() {
  camera.getWorldDirection(playerDirection);
  playerDirection.y = 0;
  playerDirection.normalize();
  return playerDirection;
}

function getSideVector() {
  camera.getWorldDirection(playerDirection);
  playerDirection.y = 0;
  playerDirection.normalize();
  playerDirection.cross(camera.up);
  return playerDirection;
}

function controls(deltaTime) {
  const isSprinting = keyStates['ShiftLeft'] || keyStates['ShiftRight'];
  const speedMult = isSprinting ? SPRINT_SPEED : MOVE_SPEED;
  const speedDelta = deltaTime * (playerOnFloor ? speedMult * 3 : speedMult);

  if (keyStates['KeyW']) playerVelocity.add(getForwardVector().multiplyScalar(speedDelta));
  if (keyStates['KeyS']) playerVelocity.add(getForwardVector().multiplyScalar(-speedDelta));
  if (keyStates['KeyA']) playerVelocity.add(getSideVector().multiplyScalar(-speedDelta));
  if (keyStates['KeyD']) playerVelocity.add(getSideVector().multiplyScalar(speedDelta));

  if (playerOnFloor && keyStates['Space']) playerVelocity.y = JUMP_FORCE;
}

function playerCollisions() {
  const result = worldOctree.capsuleIntersect(playerCollider);
  playerOnFloor = false;

  if (result) {
    playerOnFloor = result.normal.y >= 0.15;
    if (!playerOnFloor) playerVelocity.addScaledVector(result.normal, -result.normal.dot(playerVelocity));
    if (result.depth >= 1e-10) playerCollider.translate(result.normal.multiplyScalar(result.depth));
  }

  for (const enemy of enemyPool) {
    if (!enemy.active || enemy.state === 'dying') continue;

    const radius = enemy.type === 3 ? 2 : (enemy.type === 2 ? 1.0 : 0.5);
    _tempVec2.set(camera.position.x - enemy.mesh.position.x, camera.position.z - enemy.mesh.position.z);
    const distSq = _tempVec2.lengthSq();
    const minDistance = radius + playerCollider.radius;

    if (distSq < minDistance * minDistance && camera.position.y > enemy.mesh.position.y && camera.position.y < enemy.mesh.position.y + radius * 2 + 1) {
      const dist = Math.sqrt(distSq);
      const overlap = minDistance - dist;
      if (dist > 0.001) {
        const dirX = (camera.position.x - enemy.mesh.position.x) / dist;
        const dirZ = (camera.position.z - enemy.mesh.position.z) / dist;
        _tempVec3.set(dirX * overlap, 0, dirZ * overlap);
        playerCollider.translate(_tempVec3);
      }
    }
  }
}

function resolveEnemyEnemyCollisions() {
  for (let i = 0; i < enemyPool.length; i++) {
    const e1 = enemyPool[i];
    if (!e1.active || e1.state === 'dying') continue;

    const r1 = e1.type === 3 ? 2.0 : (e1.type === 2 ? 1.0 : 0.5);

    for (let j = i + 1; j < enemyPool.length; j++) {
      const e2 = enemyPool[j];
      if (!e2.active || e2.state === 'dying') continue;

      const r2 = e2.type === 3 ? 2.0 : (e2.type === 2 ? 1.0 : 0.5);
      const minDist = r1 + r2;

      const dx = e1.mesh.position.x - e2.mesh.position.x;
      const dz = e1.mesh.position.z - e2.mesh.position.z;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const overlap = (minDist - dist) * 0.5;
        if (dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          e1.mesh.position.x += nx * overlap;
          e1.mesh.position.z += nz * overlap;
          e2.mesh.position.x -= nx * overlap;
          e2.mesh.position.z -= nz * overlap;
        }
      }
    }
  }
}

function updatePlayer(deltaTime) {
  let damping = Math.exp(-4 * deltaTime) - 1;
  if (!playerOnFloor) {
    playerVelocity.y -= GRAVITY * deltaTime;
    damping *= 0.1;
  }

  playerVelocity.addScaledVector(playerVelocity, damping);
  _tempVec3D.copy(playerVelocity).multiplyScalar(deltaTime);
  playerCollider.translate(_tempVec3D);

  playerCollisions();
  camera.position.copy(playerCollider.end);
}

function tryShoot() {
  const now = performance.now();
  if (now - lastFireTime < FIRE_RATE_MS || ammo < 5) return;

  const bullet = getBullet();
  if (!bullet) return;

  lastFireTime = now;
  shotsFired++;
  ammo = Math.max(0, ammo - 5);
  updateAmmoUI();

  playSound(sounds.shot);
  audioEngine.playShotPunch();

  if (weaponFx) weaponFx.triggerFlash();
  muzzleScreenAlpha = 0.7;
  screenShake = Math.min(0.035, screenShake + 0.011);

  if (gun) {
    gun.position.z += 0.15;
    gun.rotation.x += 0.2;
  }

  crosshairSpread = Math.min(crosshairSpread + 6, MAX_SPREAD);

  const spreadAngle = (crosshairSpread / 1000) * (Math.random() - 0.5) * 2.0;
  const spreadAngle2 = (crosshairSpread / 1000) * (Math.random() - 0.5) * 2.0;

  bullet.active = true;
  bullet.timeAlive = 0;
  bullet.stopped = false;
  bullet.stopTime = 0;
  bullet.mesh.visible = true;
  bullet.mesh.position.copy(camera.position);

  _tempVec3.set(0.2, -0.2, -1);
  _tempVec3.applyQuaternion(camera.quaternion);
  bullet.mesh.position.add(_tempVec3);

  bullet.velocity.set(0, 0, -1);
  bullet.velocity.applyAxisAngle(_axisX, spreadAngle);
  bullet.velocity.applyAxisAngle(_axisY, spreadAngle2);
  bullet.velocity.applyQuaternion(camera.quaternion);
  bullet.velocity.multiplyScalar(BULLET_SPEED);

  _tempVec3B.copy(bullet.mesh.position).add(bullet.velocity);
  bullet.mesh.lookAt(_tempVec3B);
}

function updateAmmoUI() {
  const rounded = Math.floor(ammo);
  uiAmmo.style.width = rounded + '%';
  uiAmmoVal.textContent = String(rounded);
  uiAmmoStatus.textContent = rounded < 15 ? 'RECHARGING...' : (rounded < 45 ? 'LOW CHARGE' : 'CAPACITOR CHARGED');
}

function updateCrosshairUI(deltaTime) {
  if (!isMouseDown && crosshairSpread > 0) {
    crosshairSpread -= deltaTime * 50;
    if (crosshairSpread < 0) crosshairSpread = 0;
  }
  const size = 18 + crosshairSpread;
  uiCrosshair.style.width = size + 'px';
  uiCrosshair.style.height = size + 'px';
}

function updateGunAndBullets(deltaTime) {
  if (ammo < 100) {
    ammo = Math.min(100, ammo + AMMO_REGEN_RATE * deltaTime);
    updateAmmoUI();
  }

  if (weaponFx) weaponFx.update(deltaTime);

  if (gun) {
    mouseSwayX = THREE.MathUtils.lerp(mouseSwayX, 0, deltaTime * 5);
    mouseSwayY = THREE.MathUtils.lerp(mouseSwayY, 0, deltaTime * 5);
    mouseSwayX = Math.max(-0.05, Math.min(0.05, mouseSwayX));
    mouseSwayY = Math.max(-0.05, Math.min(0.05, mouseSwayY));

    const targetTilt = (keyStates['KeyA'] ? 0.045 : 0) + (keyStates['KeyD'] ? -0.045 : 0);
    strafeTilt = THREE.MathUtils.lerp(strafeTilt, targetTilt, deltaTime * 8);

    const bobSpeed = playerOnFloor && playerVelocity.length() > 2 ? totalElapsed * 15 : 0;
    const bobSwayX = Math.sin(bobSpeed) * 0.004;
    const bobSwayY = Math.abs(Math.cos(bobSpeed)) * 0.004;

    const targetX = GUN_POSITION_X + mouseSwayX + bobSwayX;
    const targetY = GUN_POSITION_Y + mouseSwayY - bobSwayY;

    _tempVec3B.set(targetX, targetY, GUN_POSITION_Z);
    gun.position.lerp(_tempVec3B, 0.14);
    gun.rotation.x = THREE.MathUtils.lerp(gun.rotation.x, THREE.MathUtils.degToRad(GUN_ROTATION_X), 0.14);
    gun.rotation.z = strafeTilt;
  }

  if (gunMixer) {
    gunMixer.timeScale = THREE.MathUtils.lerp(gunMixer.timeScale, isMouseDown ? 20.0 : 1.0, deltaTime * (isMouseDown ? 10 : 5));
  }

  updateCrosshairUI(deltaTime);

  for (const b of bulletPool) {
    if (!b.active) continue;

    if (b.stopped) {
      b.stopTime += deltaTime;
      if (b.stopTime >= 0.04) {
        b.active = false;
        b.mesh.visible = false;
      }
      continue;
    }

    b.timeAlive += deltaTime;
    if (b.timeAlive > 3.0) {
      b.active = false;
      b.mesh.visible = false;
      continue;
    }

    b.mesh.position.addScaledVector(b.velocity, deltaTime);

    _tempSphere.set(b.mesh.position, BULLET_RADIUS);
    const result = worldOctree.sphereIntersect(_tempSphere);
    if (result) {
      vfx.spawnImpact(b.mesh.position, false);
      b.stopped = true;
      b.stopTime = 0;
      continue;
    }

    for (const enemy of enemyPool) {
      if (!enemy.active || enemy.state === 'dying') continue;
      const dist = b.mesh.position.distanceTo(enemy.mesh.position);
      const radius = enemy.type === 3 ? 3 : (enemy.type === 2 ? 1.5 : 0.8);

      if (dist < radius) {
        shotsHit++;
        enemy.hp -= 10;
        enemy.hitFlashTimer = 0.09;
        vfx.spawnImpact(b.mesh.position, true);
        playSound(sounds.impact);

        if (enemy.type === 3) {
          bossDamageDealt += 10;
          const pct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
          uiBossHpBar.style.width = pct + '%';
          uiBossHpTrail.style.width = pct + '%';
          uiBossHpPct.textContent = Math.ceil(pct) + '%';
        }

        b.stopped = true;
        b.stopTime = 0;

        if (enemy.hp <= 0) {
          kills++;
          uiKills.textContent = String(kills);
          enemy.state = 'dying';
          enemy.deathTime = 0;
          if (enemy.action) enemy.action.stop();
          triggerHitmarker(true);
          audioEngine.playExplosion(enemy.type === 3 ? 2.4 : (enemy.type === 2 ? 1.5 : 0.9));
          screenShake = Math.min(0.09, screenShake + (enemy.type === 3 ? 0.08 : (enemy.type === 2 ? 0.045 : 0.015)));
          vfx.spawnExplosion(
            enemy.mesh.position,
            enemy.type === 3 ? 4.2 : (enemy.type === 2 ? 2.6 : 1.4),
            enemy.type === 3 ? 0xff6a24 : 0xc8102e
          );

          const buf = enemy.type === 1 ? dieBuffer1 : (enemy.type === 2 ? dieBuffer2 : dieBuffer3);
          if (buf && enemy.deathSound) {
            enemy.deathSound.setBuffer(buf);
            if (enemy.deathSound.isPlaying) enemy.deathSound.stop();
            enemy.deathSound.play();
          }
        } else {
          triggerHitmarker(false);
        }
        break;
      }
    }
  }
}

function spawnEnemy(type, position) {
  const enemy = getEnemyFromPool(type);
  if (!enemy) return;

  enemy.active = true;
  enemy.state = 'alive';
  enemy.deathTime = 0;
  enemy.hitFlashTimer = 0;
  enemy.mesh.visible = true;
  enemy.mesh.position.copy(position);

  if (enemy.deathSound && enemy.deathSound.isPlaying) enemy.deathSound.stop();

  if (type === 1) {
    enemy.hp = 50; enemy.speed = 3;
    enemy.mesh.scale.setScalar(0.5);
    enemy.mesh.rotation.y = Math.random() * Math.PI * 2;
    enemy.swarmAngle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 6 + Math.random() * Math.PI / 3);
  } else if (type === 2) {
    enemy.hp = 300; enemy.speed = 4;
    enemy.mesh.scale.setScalar(1.0);
    enemy.isDashing = false;
    enemy.dashTimer = 0;
    showAlert('PHANTOM STALKER DETECTED', 3.0);
  } else if (type === 3) {
    enemy.hp = 3000; enemy.speed = 2;
    enemy.mesh.scale.setScalar(2.0);
  }

  for (const child of enemy.meshChildren) {
    child.material.emissiveIntensity = type === 3 ? 1.5 : 2.0;
  }

  enemy.maxHp = enemy.hp;
  enemy.timeAlive = 0;
  enemy.lastAttackTime = totalElapsed;
  enemy.lastDamageToPlayerTime = totalElapsed;

  if (enemy.action) {
    enemy.action.reset();
    enemy.action.play();
  }

  vfx.spawnShockwave(position, type === 3 ? 0xff6a24 : 0xc8102e, type === 3 ? 6.5 : 2.6);

  if (type === 1 && auraBuffer1) { enemy.auraSound.setBuffer(auraBuffer1); enemy.auraSound.play(); }
  if (type === 2 && auraBuffer2) { enemy.auraSound.setBuffer(auraBuffer2); enemy.auraSound.play(); }
  if (type === 3 && auraBuffer3) { enemy.auraSound.setBuffer(auraBuffer3); enemy.auraSound.play(); }
}

function takeDamage(amount) {
  if (gameState !== STATE.PLAYING) return;
  hp = Math.max(0, hp - amount);
  const rounded = Math.floor(hp);
  uiHp.style.width = rounded + '%';
  // Delayed white damage trail bar
  requestAnimationFrame(() => { uiHpTrail.style.width = rounded + '%'; });
  uiHpVal.textContent = String(rounded);

  const isLow = hp <= 30;
  uiHpCard.classList.toggle('low', isLow);
  uiLowHpVig.classList.toggle('critical', isLow && hp > 0);
  uiHpStatus.textContent = hp === 0 ? 'CRITICAL' : (isLow ? 'DANGER // LOW ARMOR' : 'NOMINAL');

  currentDamageIntensity = 1.65;
  screenShake = Math.min(0.11, screenShake + 0.055);

  if (hp === 0) {
    finishMission(false);
  } else {
    playSound(Math.random() > 0.5 ? sounds.hurt1 : sounds.hurt2);
  }
}

function updateEnemies(deltaTime) {
  resolveEnemyEnemyCollisions();

  let activeCount = 0;

  for (const enemy of enemyPool) {
    if (!enemy.active) continue;

    // Spin tactical exo-armor rings
    for (const part of enemy.decorParts) {
      part.obj.rotation.x += part.rx * deltaTime;
      part.obj.rotation.y += part.ry * deltaTime;
      part.obj.rotation.z += part.rz * deltaTime;
    }

    if (enemy.state === 'dying') {
      enemy.deathTime += deltaTime;
      if (enemy.deathTime < 0.3) {
        const s = enemy.mesh.scale.x + Math.sin(enemy.deathTime * 360) * 0.02;
        enemy.mesh.scale.setScalar(s);
      } else {
        const s = Math.max(0, enemy.mesh.scale.x - (enemy.deathTime * 0.1));
        enemy.mesh.scale.setScalar(s);
      }
      const em = 4 + Math.sin(enemy.deathTime * 20) * 4;
      for (const child of enemy.meshChildren) {
        child.material.emissiveIntensity = em;
      }

      if (enemy.deathTime > 0.5) {
        if (enemy.auraSound && enemy.auraSound.isPlaying) enemy.auraSound.stop();
        if (enemy.deathSound && enemy.deathSound.isPlaying) enemy.deathSound.stop();
        enemy.active = false;
        enemy.state = 'dead';
        enemy.mesh.visible = false;
        if (enemy.type === 3) {
          uiBoss.classList.add('hidden');
          bossSpawned = false;
          finishMission(true);
        }
        if (enemy.type === 2) {
          lastParamsMiniBossDeadTime = totalElapsed;
        }
      }
      continue;
    }

    activeCount++;
    enemy.timeAlive += deltaTime;

    // Hit flash feedback
    if (enemy.hitFlashTimer > 0) {
      enemy.hitFlashTimer -= deltaTime;
      const base = enemy.type === 3 ? 1.5 : 2.0;
      const intensity = enemy.hitFlashTimer > 0 ? 7.5 : base;
      for (const child of enemy.meshChildren) {
        child.material.emissiveIntensity = intensity;
      }
    }

    _tempVec3C.subVectors(camera.position, enemy.mesh.position);
    _tempVec3C.y = 0;

    const distance = _tempVec3C.length();
    if (distance > 1) {
      _tempVec3C.normalize();
      if (enemy.type === 1 && distance > 3) {
        const swarmStrength = Math.min(1.0, (distance - 3) / 10);
        const lateralX = -_tempVec3C.z * Math.sin(enemy.swarmAngle) * swarmStrength;
        const lateralZ = _tempVec3C.x * Math.sin(enemy.swarmAngle) * swarmStrength;
        _tempVec3C.x += lateralX;
        _tempVec3C.z += lateralZ;
        _tempVec3C.normalize();
      }
      enemy.mesh.position.addScaledVector(_tempVec3C, enemy.speed * deltaTime);
      enemy.mesh.lookAt(camera.position.x, enemy.mesh.position.y, camera.position.z);
    } else if (totalElapsed - enemy.lastDamageToPlayerTime >= 1.0) {
      enemy.lastDamageToPlayerTime = totalElapsed;
      takeDamage(10);
    }

    const eRadius = enemy.type === 3 ? 2.0 : (enemy.type === 2 ? 1.0 : 0.5);
    _tempSphere.set(enemy.mesh.position, eRadius);
    const wallHit = worldOctree.sphereIntersect(_tempSphere);
    if (wallHit) {
      enemy.mesh.position.add(wallHit.normal.multiplyScalar(wallHit.depth));
    }

    if (enemy.type === 2) {
      if (totalElapsed - enemy.lastAttackTime >= 3) {
        enemy.lastAttackTime = totalElapsed;
        _tempVec3D.lerpVectors(enemy.mesh.position, camera.position, 0.7);
        _tempVec3D.y = enemy.mesh.position.y;
        enemy.isDashing = true;
        enemy.dashTarget.copy(_tempVec3D);
        enemy.dashTimer = 0;
        playSound(sounds.dash);
        vfx.spawnShockwave(enemy.mesh.position, 0xc8102e, 3.2);
      }
      if (enemy.isDashing) {
        enemy.dashTimer += deltaTime;
        enemy.mesh.position.lerp(enemy.dashTarget, deltaTime * 20);
        if (enemy.dashTimer > 0.3 || enemy.mesh.position.distanceToSquared(enemy.dashTarget) < 0.1) {
          enemy.isDashing = false;
        }
      }
      const scaleAmt = 1.0 + Math.sin(totalElapsed * 2) * 0.2;
      enemy.mesh.scale.setScalar(scaleAmt);
    }

    if (enemy.type === 3) {
      if (totalElapsed - enemy.lastAttackTime >= 3) {
        enemy.lastAttackTime = totalElapsed;
        const numBullets = 12;
        vfx.spawnShockwave(enemy.mesh.position, 0xff6a24, 5.2);
        for (let b = 0; b < numBullets; b++) {
          const bossBullet = getBossBullet();
          if (!bossBullet) break;

          bossBullet.active = true;
          bossBullet.timeAlive = 0;
          bossBullet.mesh.visible = true;

          const angle = (b / numBullets) * Math.PI * 2;
          _tempVec3C.set(Math.cos(angle), 0, Math.sin(angle));

          bossBullet.mesh.position.copy(enemy.mesh.position);
          bossBullet.mesh.position.addScaledVector(_tempVec3C, 3);
          bossBullet.velocity.copy(_tempVec3C).multiplyScalar(15);
        }
      }
    }
  }

  uiHostiles.textContent = String(activeCount);
}

function updateEnemyBullets(deltaTime) {
  for (const b of bossBulletPool) {
    if (!b.active) continue;
    b.timeAlive += deltaTime;
    if (b.timeAlive > 5) {
      b.active = false;
      b.mesh.visible = false;
      continue;
    }

    b.mesh.position.addScaledVector(b.velocity, deltaTime);
    b.mesh.rotation.y += deltaTime * 4;

    if (b.mesh.position.distanceTo(camera.position) < 2.0) {
      takeDamage(10);
      vfx.spawnImpact(b.mesh.position, true);
      b.active = false;
      b.mesh.visible = false;
    }
  }
}

function updateSpawners() {
  if (totalElapsed - lastParamsSpawnTime > 2.5) {
    lastParamsSpawnTime = totalElapsed;
    const x = THREE.MathUtils.randFloat(-5.5, 5.5);
    const y = THREE.MathUtils.randFloat(1, 1.2);
    const z = THREE.MathUtils.randFloat(-30, 3);
    spawnEnemy(1, new THREE.Vector3(x, y, z));
  }

  const hasMiniBoss = enemyPool.some(e => e.type === 2 && e.active);
  if (totalElapsed > 15 && !hasMiniBoss && (totalElapsed - lastParamsMiniBossDeadTime) > 50) {
    spawnEnemy(2, new THREE.Vector3(0, 2, 20));
    uiPhase.textContent = 'SECTOR 04 // ELITE BREACH';
  }

  if (totalElapsed > 60 && !bossSpawned) {
    spawnEnemy(3, new THREE.Vector3(0, 2, -15));
    bossSpawned = true;
    uiBoss.classList.remove('hidden');
    uiBossHpBar.style.width = '100%';
    uiBossHpTrail.style.width = '100%';
    uiBossHpPct.textContent = '100%';
    uiPhase.textContent = 'SECTOR 04 // BOSS ENGAGED';
    uiPhaseDot.classList.add('danger');
    if (!bossAlerted) {
      bossAlerted = true;
      showAlert('OBLITERATOR CORE ARRIVING', 3.6, true);
      audioEngine.playBossSiren();
    }
  }
}

function updateAudioStates() {
  let inRange = false;
  for (const enemy of enemyPool) {
    if (!enemy.active || enemy.state === 'dying') continue;
    const distSq = camera.position.distanceToSquared(enemy.mesh.position);
    const radius = enemy.type === 3 ? 3 : (enemy.type === 2 ? 1 : 0.8);
    if (distSq < (radius + 0.2) * (radius + 0.2)) {
      inRange = true;
      break;
    }
  }

  if (inRange && !isDamagingRange) {
    sounds.damaging.setLoop(true);
    if (sounds.damaging.buffer && !sounds.damaging.isPlaying) sounds.damaging.play();
    isDamagingRange = true;
  } else if (!inRange && isDamagingRange) {
    sounds.damaging.setLoop(false);
    isDamagingRange = false;
  }
}

function teleportPlayerIfOob() {
  if (camera.position.y <= -25) {
    playerCollider.start.set(0, 0.35, 0);
    playerCollider.end.set(0, 1, 0);
    playerCollider.radius = 0.35;
    camera.position.copy(playerCollider.end);
    camera.rotation.set(0, 0, 0);
  }
}

// ==================== CINEMATIC MENU CAMERA ====================
function updateMenuCamera(delta) {
  menuElapsed += delta;
  // Smooth dolly strictly inside the actual warehouse bounds (X: [-7.7, 8.3], Y: [0, 5], Z: [-40.2, 6.0])
  const centerX = arenaEnv ? arenaEnv.center.x : 0.3;
  const minZ = arenaEnv ? arenaEnv.bounds.min.z + 10 : -30;
  const maxZ = arenaEnv ? arenaEnv.bounds.max.z - 3 : 3;
  const z = THREE.MathUtils.lerp(minZ + 6, maxZ - 1, 0.5 + 0.5 * Math.sin(menuElapsed * 0.14));
  const x = centerX + Math.sin(menuElapsed * 0.22) * 2.8;
  const y = 2.1 + Math.sin(menuElapsed * 0.35) * 0.25;
  camera.position.set(x, y, z);
  camera.lookAt(centerX + Math.sin(menuElapsed * 0.15) * 1.2, 1.85, Math.max(minZ - 8, z - 16));
}

// ==================== MAIN LOOP ====================
function animate() {
  const delta = Math.min(0.05, clock.getDelta());

  if (arenaEnv) {
    arenaEnv.update(menuElapsed + totalElapsed, delta);
  }

  if (gameState === STATE.MENU || gameState === STATE.LOADING) {
    updateMenuCamera(delta);
    vfx.update(delta);
    composer.render();
    return;
  }

  // Only advance animations/physics while actively playing (or gently settle VFX on end screens)
  if (gameState === STATE.PLAYING) {
    for (const mixer of mixers) mixer.update(delta);

    const physicsDelta = delta / STEPS_PER_FRAME;
    for (let i = 0; i < STEPS_PER_FRAME; i++) {
      controls(physicsDelta);
      updatePlayer(physicsDelta);
      teleportPlayerIfOob();
    }

    totalElapsed += delta;
    uiTimer.textContent = formatTime(totalElapsed);

    if (isMouseDown) tryShoot();

    updateGunAndBullets(delta);
    updateEnemies(delta);
    updateEnemyBullets(delta);
    updateSpawners();
    updateAudioStates();
  }

  // Decay screen effects smoothly
  if (currentDamageIntensity > 0) {
    currentDamageIntensity = Math.max(0, currentDamageIntensity - delta * 1.6);
    damagePass.uniforms.damageIntensity.value = currentDamageIntensity;
    uiDamageVig.style.opacity = String(Math.min(1, currentDamageIntensity * 0.65));
  }
  if (muzzleScreenAlpha > 0) {
    muzzleScreenAlpha = Math.max(0, muzzleScreenAlpha - delta * 8.5);
    uiMuzzleFlash.style.opacity = String(muzzleScreenAlpha);
  }
  if (hitmarkerTimer > 0) {
    hitmarkerTimer -= delta;
    if (hitmarkerTimer <= 0) {
      uiHitmarker.classList.remove('hit', 'kill');
    }
  }
  if (alertTimer > 0) {
    alertTimer -= delta;
    if (alertTimer <= 0) uiAlert.classList.add('hidden');
  }

  // Apply subtle micro screen shake on shot/damage/explosion
  if (screenShake > 0 && gameState === STATE.PLAYING) {
    camera.position.x += (Math.random() - 0.5) * screenShake;
    camera.position.y += (Math.random() - 0.5) * screenShake;
    screenShake = Math.max(0, screenShake - delta * 0.28);
  }

  vfx.update(delta);
  composer.render();
}
