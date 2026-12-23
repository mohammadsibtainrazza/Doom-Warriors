# PROJECT AUDIT — DOOM WARRIORS

> **Date:** 2026-12-23
> **Developer:** Mohammad Sibtain Raza
> **Objective:** Audit every file, system, asset, and architectural constraint before rebranding and visually overhauling the game into **DOOM WARRIORS** (*SURVIVE. ELIMINATE. DOMINATE.*) while preserving 100% of existing gameplay mechanics.

---

## 1. Repository Structure

```
doom-warriors/
├── LICENSE                       # MIT License
├── README.md                     # Original project overview & Sketchfab/Freesound credits
├── index.html                    # Entry HTML, minimal HUD, boss bar, cleared/gameover/loading overlays
├── package.json                  # Vite 7.3.1 + Three.js 0.183.2
├── package-lock.json
├── public/
│   ├── orb.png                   # 19 KB favicon
│   └── assets/
│       ├── basic-aura.ogg        # 393 KB — Basic enemy positional loop
│       ├── basic-die.ogg         # 23 KB  — Basic enemy death SFX
│       ├── basic_enemy.glb       # 1.7 MB — Animated cyan orb ("Cyber Orb")
│       ├── bgm.ogg               # 510 KB — Background music loop
│       ├── boss-aura.ogg         # 94 KB  — Boss positional loop
│       ├── boss-die.ogg          # 49 KB  — Boss death SFX
│       ├── boss.glb              # 869 KB — Animated orange orb ("Flaming Orb")
│       ├── bullet-hit.ogg        # 16 KB  — Bullet impact SFX
│       ├── damaging.ogg          # 29 KB  — Continuous proximity damage loop
│       ├── env.hdr               # 6.5 MB — Equirectangular HDR environment map
│       ├── gun.glb               # 22 MB  — Assault rifle GLB with 1 animation ("Action")
│       ├── hurt1.ogg             # 8.4 KB — Player damage SFX variant 1
│       ├── hurt2.ogg             # 11 KB  — Player damage SFX variant 2
│       ├── mini-boss-shift.ogg   # 17 KB  — Miniboss dash SFX
│       ├── miniboss-aura.ogg     # 564 KB — Miniboss positional loop
│       ├── miniboss-die.ogg      # 44 KB  — Miniboss death SFX
│       ├── miniboss.glb          # 686 KB — Animated purple orb ("Water Orb")
│       ├── shot.ogg              # 26 KB  — Weapon fire SFX
│       └── warehouse.glb         # 3.7 MB — Sci-fi corridor/warehouse environment
└── src/
    ├── main.js                   # 1,093 lines — Entire game engine, rendering, physics, AI, audio, UI bindings
    └── style.css                 # 186 lines — Minimal monospace/Inter styling
```

**Total `public/assets` size:** ~36.8 MB (dominated by `gun.glb` at 21.67 MB and `env.hdr` at 6.5 MB).

---

## 2. Technology Stack & Dependencies

| Package | Version | Role |
|---|---|---|
| `vite` | `^7.3.1` | Dev server & bundler (`dev`, `build`, `preview`) |
| `three` | `^0.183.2` | WebGL2 renderer, loaders, physics helpers, postprocessing, Web Audio wrapper |

**Three.js Addons Imported (`src/main.js`):**
- `GLTFLoader` — loads `warehouse.glb`, `gun.glb`, `basic_enemy.glb`, `miniboss.glb`, `boss.glb`.
- `RGBELoader` — loads `env.hdr` for `scene.environment` and `scene.background`.
- `Octree` — spatial collision mesh generated via `worldOctree.fromGraphNode(level)`.
- `Capsule` — player collider (`start: (0,0.35,0)`, `end: (0,1,0)`, `radius: 0.35`).
- `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass` — post-processing pipeline (`Render -> Bloom -> Sharpen -> Damage`).

---

## 3. Existing Gameplay Mechanics (Non-Negotiable Preservation List)

| System | Current Parameters & Behavior | Source Location |
|---|---|---|
| **Physics & Movement** | `GRAVITY=30`, `STEPS_PER_FRAME=5`, `JUMP_FORCE=15`, `MOVE_SPEED=8`, `SPRINT_SPEED=18`, exponential floor/air damping, WASD + Shift + Space | `src/main.js` (`controls`, `updatePlayer`) |
| **Camera / Look** | `PerspectiveCamera(70, aspect, 0.05, 1000)`, `YXZ` order, Pointer Lock on click, `movementX/Y / 500`, pitch clamped `[-π/2, π/2]` | `src/main.js` (`mousemove`) |
| **Weapon / Firing** | Hold Left Click, `FIRE_RATE_MS=150`, ammo pool `0..100`, cost `5` per shot, `AMMO_REGEN_RATE=25/s`, `BULLET_SPEED=30`, `BULLET_RADIUS=0.4`, dynamic crosshair spread (`MAX_SPREAD=30`), bullet damage `10`, weapon sway/bob/recoil | `src/main.js` (`tryShoot`, `updateGunAndBullets`) |
| **Player Health & Damage** | `hp=100`, contact damage `10` every `1.0s` when `distance <= 1`, boss projectile damage `10` when `distance < 2.0`, OOB reset if `y <= -25` | `src/main.js` (`takeDamage`, `updateEnemies`, `updateEnemyBullets`, `teleportPlayerIfOob`) |
| **Collisions** | World octree vs player capsule (`normal.y >= 0.15` = floor), world octree vs bullets, world octree vs enemies, player vs enemy push-out, enemy vs enemy separation | `src/main.js` (`playerCollisions`, `resolveEnemyEnemyCollisions`, `updateEnemies`) |
| **Enemy Type 1 (Basic)** | Pool of 20, `basic_enemy.glb`, `hp=50` on spawn, `speed=3`, `scale=0.5`, swarms with lateral offset angle shrinking at `dist<=3`, spawns every `2.5s` at `x∈[-5.5,5.5], y∈[1,1.2], z∈[-30,3]` | `src/main.js` (`initEnemyPools`, `spawnEnemy`, `updateSpawners`) |
| **Enemy Type 2 (Miniboss)** | Pool of 2, `miniboss.glb`, `hp=300` on spawn, `speed=4`, `scale=1.0`, dashes toward 70% player pos every `3s` with `mini-boss-shift.ogg`, pulsing scale `1.0 + sin(t*2)*0.2`, spawns at `(0,2,20)` when `t>15s` and `t - lastMiniBossDead > 50s` | `src/main.js` |
| **Enemy Type 3 (Boss)** | Pool of 1, `boss.glb`, `hp=3000`, `speed=2`, `scale=2.0`, fires ring of 12 projectiles (`speed=15`) every `3s`, spawns at `(0,2,-15)` when `t>60s`, defeating triggers Victory (`cleared-screen`) | `src/main.js` |
| **Death Animation** | `0.5s` sequence: `0–0.3s` vibrate scale, `0.3–0.5s` shrink to 0, emissive flash `4 + sin(t*20)*4` | `src/main.js` (`updateEnemies`) |
| **Audio** | `THREE.AudioListener` on camera; global BGM/SFX + per-enemy `THREE.PositionalAudio` aura/death loops; continuous `damaging.ogg` proximity warning | `src/main.js` (`sounds`, `updateAudioStates`) |

---

## 4. 3D Asset & Geometry Inspection

| Asset | Size | Nodes / Meshes | Materials | Animations | Embedded Textures | Local Bounds |
|---|---|---|---|---|---|---|
| `warehouse.glb` | 3.67 MB | 3 meshes (`Emissive`, `Metal`, `WetConcrete`) | `Emissive`, `Metal`, `WetConcrete` (all `doubleSided: true`) | None | 4 images | Width `x∈[-8,8]`, length `[-23,23]` (FBX Z-up transformed into Y-up arena corridor) |
| `gun.glb` | 21.67 MB | 3 meshes (`Cube.109`, `Cube.003`, `AnimationRing`) | `UV_2`, `UV_1` | `Action` (1) | 6 images | ~`[-4.5,6.3]` scaled `0.2` |
| `basic_enemy.glb` | 1.67 MB | 2 icosphere meshes | `material`, `material_1` | `Action`, `RootAction` (2) | 0 | ~`r≈1.15` scaled `0.5` |
| `miniboss.glb` | 0.67 MB | 3 sphere meshes | `shell`, `material`, `frame` | `Animation` (1) | 3 images | ~`r≈1.0` scaled `1.0` |
| `boss.glb` | 0.85 MB | 2 icosphere meshes | `Scene_-_Root` | `Animation` (1) | 0 | ~`r≈1.2` scaled `2.0` |

---

## 5. Identified Weaknesses, Bugs & Risks in Baseline

1. **No Main Menu / Pause / Settings / Controls / About Screens:** Game immediately starts timer and spawns enemies behind the loading screen (`onLoad` starts `animate()` immediately), causing unfair deaths before pointer lock.
2. **Autoplay Restrictions Ignored:** `sounds.bgm.play()` is invoked in `loadingManager.onLoad` without user gesture or `AudioContext.resume()`, triggering browser console warnings/silent audio.
3. **No Pause Support:** Pressing `Esc` exits pointer lock without pausing physics, timers, enemies, or audio.
4. **Hit/Kill Feedback Missing:** `sounds.impact` (`bullet-hit.ogg`) is loaded but **never played** anywhere! No hitmarker, no floating damage flash, no kill counter, no wave/phase indicator.
5. **Memory / GC & Resource Issues:**
   - `impactPool` clones `sparkMat` 30 times, and sets `emissive` on `THREE.PointsMaterial` (which does **not** support `emissive` / `emissiveIntensity` — invalid material properties!). Also `transparent: true` is omitted, so setting `opacity` has zero visual fade effect!
   - `muzzleFlash` uses `setTimeout`, which can misfire or stack when paused/restarted.
   - `updatePlayer` allocates `playerVelocity.clone()` 5 times per frame (`STEPS_PER_FRAME=5`).
   - `location.reload()` is used for restart instead of a clean state reset (though safe, causes full 37 MB asset re-parse).
6. **Shader Issues:**
   - `SharpenShader` uses `6.0 - 4 = 2.0` gain, blowing out bright highlights and making dark areas noisy instead of a balanced `5.0 - 4 = 1.0` unsharp mask kernel!
   - `DamageShader` subtracts `vignette * damageIntensity` directly without clamping, creating harsh clipped artifacts.
7. **Visual Direction Gaps:**
   - Plain warehouse corridor with flat ambient + single sun light, no fog, no volumetric light feel, no dust/ash/ember particles, no industrial floor/wall props or emergency beacons.
   - Enemy orbs look like basic glowing balls (cyan/purple/orange) without tactical silhouettes, rotating armor rings, energy shields, or health feedback.
   - Gun has no custom muzzle flash mesh/cone, tracer streaks, shell/energy sparks, or tactical iron-sight/holo feel.
   - HUD is bare HTML bars with `monospace` font, no tactical framing, no kill/phase/timer readouts, no damage direction/vignette feedback, and legacy creator credits.
8. **Typo / Minor Logic Observations:**
   - `enemy.mesh.position` vs `camera.position` uses `distance` in 3D for contact and bullets, which can make jumping over short enemies awkward; we will preserve exact radii & damage timing so gameplay feel stays faithful.
   - `ui-layer` has `pointer-events: none` and `btn-restart` uses `location.reload()`.
   - Missing `boss.glb` death cleanup guard if `bossSpawned` changes.

---

## 6. Rebranding & Overhaul Scope

- Replace all previous branding with **DOOM WARRIORS** (*SURVIVE. ELIMINATE. DOMINATE.*) developed by **Mohammad Sibtain Raza**.
- Preserve all core gameplay constants, controls, physics, spawning schedule, enemy AI, weapon balance, and win/loss conditions.
- Note: Keep `LICENSE` intact per MIT terms (copyright notice for original baseline software license compliance).
- Upgrade rendering, lighting, fog, atmospheric particles, procedural PBR detail textures, industrial architectural props (positioned along corridor walls outside collision-critical lanes or added cleanly with preserved nav space), tactical enemy armor/ring assemblies around the existing animated cores, energy muzzle flash & tracer FX, richer Web Audio soundscape (with volume sliders, mute, UI sounds, and ambient drone), and a complete AAA-indie UI suite (Main Menu, Loading Screen, Tactical HUD, Pause, Controls, Settings, About, Victory, Game Over).
