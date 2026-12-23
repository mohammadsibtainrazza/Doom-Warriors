# ASSET REQUIREMENTS — DOOM WARRIORS

> **Date:** 2026-12-23
> **Policy:** Free, commercially usable assets with verified licenses only (CC0 / Public Domain preferred, CC BY 3.0/4.0 with attribution noted). No copyrighted or restricted assets are downloaded or used.
> **Note on Sizes:** File sizes marked `~` are typical package estimates for GLTF/PNG/OGG web builds; exact archive sizes depend on chosen download resolution (1K/2K/4K).

---

## 1. Typography (Google Fonts & Fontshare)

| Asset Name | Source URL | Intended Use | Format | License | Attribution Req. | Approx. Size | Priority | Status |
|---|---|---|---|---|---|---|---|---|
| **Barlow Condensed** | https://fonts.google.com/specimen/Barlow+Condensed | Bold condensed military headings, logo lockup, screen titles | WOFF2 / Google Fonts CSS | SIL OFL 1.1 | No | ~60 KB | **P0** | Active (loaded via Google Fonts with local fallback) |
| **Chakra Petch** | https://fonts.google.com/specimen/Chakra+Petch | Tactical HUD numerals, counters, button labels, weapon telemetry | WOFF2 / Google Fonts CSS | SIL OFL 1.1 | No | ~55 KB | **P0** | Active (loaded via Google Fonts with local fallback) |
| **Rajdhani** | https://fonts.google.com/specimen/Rajdhani | Compact status labels, tactical UI body copy, briefings | WOFF2 / Google Fonts CSS | SIL OFL 1.1 | No | ~50 KB | **P1** | Active (loaded via Google Fonts with local fallback) |
| **Orbitron** (alt) | https://fonts.google.com/specimen/Orbitron | Alternative sci-fi display numerals | WOFF2 | SIL OFL 1.1 | No | ~40 KB | P3 | Optional alt |
| **Clash Display** (alt) | https://www.fontshare.com/fonts | Alternative aggressive display headline face on Fontshare | WOFF2 / OTF | ITF Free Font License | No | ~90 KB | P3 | Optional alt |
| **Space Grotesk** (alt) | https://www.fontshare.com/ | Alternative technical body font on Fontshare | WOFF2 / OTF | SIL OFL 1.1 | No | ~65 KB | P3 | Optional alt |

---

## 2. Icons (Lucide & Game-icons.net)

| Asset Name | Source URL | Intended Use | Format | License | Attribution Req. | Approx. Size | Priority | Status |
|---|---|---|---|---|---|---|---|---|
| **Lucide UI Icons** (`volume`, `settings`, `pause`, `play`, `rotate-ccw`, `crosshair`) | https://lucide.dev/icons/volume · https://lucide.dev/icons/settings · https://lucide.dev/icons/pause · https://lucide.dev/icons/play · https://lucide.dev/icons/rotate-ccw · https://lucide.dev/icons/crosshair | Menu buttons, audio toggles, pause/restart controls, HUD indicators | Inline SVG | ISC License | No | < 1 KB each | **P0** | Implemented as crisp inline SVGs matching Lucide paths |
| **Crosshair Icon** (Delapouite) | https://game-icons.net/1x1/delapouite/crosshair.html | Reticle inspiration / tactical emblem | SVG / PNG | CC BY 3.0 | Yes | ~3 KB | P2 | Documented alternative |
| **Skull Crossed Bones / Death Skull** (Lorc / Sbed) | https://game-icons.net/1x1/lorc/skull-crossed-bones.html · https://game-icons.net/1x1/sbed/death-skull.html | Kill counter / Game Over emblem | SVG / PNG | CC BY 3.0 | Yes | ~4 KB | P1 | Documented reference |
| **Bullets / Ammo Box** (Lorc / Sbed) | https://game-icons.net/1x1/lorc/bullets.html · https://game-icons.net/1x1/sbed/ammo-box.html | Ammunition HUD icon | SVG / PNG | CC BY 3.0 | Yes | ~3 KB | P1 | Documented reference |
| **Healing Shield** (Delapouite) | https://game-icons.net/1x1/delapouite/healing-shield.html | Armor/Health HUD emblem | SVG / PNG | CC BY 3.0 | Yes | ~3 KB | P2 | Documented reference |

---

## 3. 3D Models — Weapons, Enemies & Industrial Environment

| Asset Name | Source URL | Intended Use | Format | License | Attribution Req. | Approx. Size | Priority |
|---|---|---|---|---|---|---|---|
| **Existing `gun.glb`** (Assault Rifle) | Original project asset (`public/assets/gun.glb`, credited in README: https://skfb.ly/6RRET) | Primary player plasma-pulse assault rifle | GLB | Check Sketchfab model page before commercial release (bundled in MIT demo repo) | Verify original creator credit | 21.67 MB | **P0 (Preserved + Upgraded)** |
| **Sci-Fi Modular Gun Pack** (Quaternius) | https://quaternius.com/packs/scifimodulargun.html | Future lightweight CC0 weapon replacement / alternate rifles | GLTF / FBX / OBJ | CC0 (Public Domain) | No | ~2–5 MB | P1 |
| **Sci-Fi Gun Pack (7 weapons)** (Quaternius) | https://quaternius.com/packs/scifigunpack.html | Alternate weapon silhouettes (rifle, sniper, plasma, railgun) | GLTF / FBX | CC0 (Public Domain) | No | ~1–3 MB | P2 |
| **Blaster Kit (20+ models)** (Kenney) | https://itch.io (Kenney Blaster Kit collection) | Lightweight prototyping / fallback sci-fi weapons | GLTF / FBX / OBJ | CC0 (Public Domain) | No | ~1–2 MB | P3 |
| **Existing `basic_enemy.glb`, `miniboss.glb`, `boss.glb`** | Original project assets (README credits: https://skfb.ly/o7F7A, https://skfb.ly/oRYHN, https://skfb.ly/oCnFp) | Core animated enemy units (preserved & visually enhanced with tactical armor rings, shields, eyes & shaders) | GLB | Verify Sketchfab model pages before commercial release | Verify original creator credit | 0.67–1.67 MB each | **P0 (Preserved + Upgraded)** |
| **Sci-Fi Essentials Kit (60+ assets)** (Quaternius) | https://quaternius.com/packs/scifiessentials.html | Animated robot enemies, textured guns, screens & props | GLTF / FBX | CC0 (Public Domain) | No | ~8–15 MB | P1 |
| **Animated Mech Pack (4 mechs)** (Quaternius) | https://quaternius.com/packs/animatedmech.html | Potential future heavy boss / miniboss bipedal chassis | FBX / OBJ / Blend | CC0 (Public Domain) | No | ~5–10 MB | P2 |
| **Existing `warehouse.glb`** | Original project asset (`public/assets/warehouse.glb`, README: https://skfb.ly/oVOIy) | Base arena geometry & collision octree | GLB | Verify Sketchfab model page before commercial release | Verify original creator credit | 3.67 MB | **P0 (Preserved + Upgraded)** |
| **Modular Sci-Fi MegaKit (270+ pieces)** (Quaternius) | https://quaternius.com (itch.io Modular Sci-Fi MegaKit) | Future expansion modular industrial walls, doors, columns, props | GLTF / FBX | CC0 (Public Domain) | No | ~20–40 MB | P2 |
| **Space Station Kit / Space Kit** (Kenney) | https://itch.io (Kenney Space Station Kit / Space Kit) | Lightweight modular bulkhead & corridor props | GLTF / OBJ | CC0 (Public Domain) | No | ~3–6 MB | P3 |
| **Scifi Container** (Quaternius via Poly Pizza) | https://poly.pizza/m/ee63ce27-91fb-4d6b-88ed-76cc8002dd7f | Industrial cover crates & cargo props | GLTF / OBJ | CC0 (Public Domain) | No | ~0.2–0.5 MB | P1 |
| **Barrel** (Quaternius via Poly Pizza) | https://poly.pizza/m/1f4a7592-6157-4726-8159-49842c361f11 | Industrial hazard barrels & arena dressing | GLTF / OBJ | CC0 (Public Domain) | No | ~0.1–0.3 MB | P1 |

> **Runtime Upgrade Strategy:** External GLB downloads are unavailable in the offline build sandbox, so all existing animated GLB models (`warehouse.glb`, `gun.glb`, `basic_enemy.glb`, `miniboss.glb`, `boss.glb`) are **preserved intact** and visually elevated to next-gen standards via procedural PBR normal/roughness/emissive Canvas textures, custom industrial architectural assemblies (steel bulkhead ribs, hazard bollards, glowing conduits, overhead light gantries, warning beacons, vent fans, plasma pylons, holographic arena signage), tactical exo-armor rings & energy shields around enemies, and high-detail weapon muzzle/holo attachments.

---

## 4. Textures & PBR Materials (Poly Haven & ambientCG)

| Asset Name | Source URL | Intended Use | Format | License | Attribution Req. | Approx. Size | Priority |
|---|---|---|---|---|---|---|---|
| **Industrial Concrete & Wet Floor PBR** | https://polyhaven.com/textures | Arena floor albedo/normal/roughness maps (1K–2K) | PNG / JPG | CC0 (Public Domain) | No | ~4–12 MB (1K–2K) | **P0** (Procedural equivalent implemented in `src/textures.js`) |
| **Weathered & Corroded Metal PBR** | https://polyhaven.com/textures | Bulkhead walls, girders, pillars, doors | PNG / JPG | CC0 (Public Domain) | No | ~4–12 MB (1K–2K) | **P0** (Procedural equivalent implemented in `src/textures.js`) |
| **Grate 002 (Metal Grate / Concrete)** | https://ambientcg.com | Walkways, floor grates, drainage strips | PNG / JPG | CC0 (Public Domain) | No | ~3–8 MB (1K–2K) | P1 |
| **Metal Walkway / Manhole Cover PBR** | https://ambientcg.com | Heavy industrial floor detailing & maintenance hatches | PNG / JPG | CC0 (Public Domain) | No | ~3–8 MB (1K–2K) | P2 |

---

## 5. Audio — SFX, Ambience & Music (Freesound & Mixkit)

| Asset Name | Source URL | Intended Use | Format | License | Attribution Req. | Approx. Size | Priority |
|---|---|---|---|---|---|---|---|
| **Sci-Fi Weapon Sound Effects Pack** (Qvantor) | https://freesound.org (search: "Sci-Fi Weapon Sound Effects Pack Qvantor") | Laser shots, rapid bursts, railgun/plasma blasts | WAV / OGG | CC0 | No | ~2–8 MB | P1 |
| **Laser Zing Shot** (Qvantor) | https://freesound.org (search: "Laser Zing Shot Qvantor") | High-tech energy rifle fire accent | WAV / OGG | CC0 | No | ~100 KB | P2 |
| **Laser Shots** (Breviceps) | https://freesound.org (search: "Laser Shots Breviceps") | Additional sci-fi weapon variation | WAV / OGG | CC0 | No | ~150 KB | P2 |
| **FX - SHOT - Laser gun** (bolkmar) | https://freesound.org (search: "FX - SHOT - Laser gun bolkmar") | Boss / heavy plasma charge-fire-discharge | WAV / OGG | CC0 | No | ~200 KB | P2 |
| **Industrial Hall Drone** (Qvantor) | https://freesound.org (search: "Industrial Hall Drone Qvantor") | Seamless 30s factory/warehouse ambient loop | WAV / OGG | CC0 | No | ~1–3 MB | **P0** |
| **Crunchy Industrial Drone Soundscape** (SkySpeira) | https://freesound.org (search: "Crunchy Industrial Drone Soundscape") | Main menu & tense combat backdrop | WAV / OGG | CC0 | No | ~2–5 MB | P1 |
| **Deep Bass Drone / Sub-Bass Pressure** (bassimat) | https://freesound.org (search: "bassimat drone") | Boss phase & tension layering | WAV / OGG | CC0 | No | ~2–5 MB | P1 |
| **Explosion SFX Collection** | https://mixkit.co/free-sound-effects/explosion/ | Enemy destruction & boss death | MP3 / WAV | Mixkit License | No | ~0.2–1 MB | **P0** |
| **Metal & Impact SFX** | https://mixkit.co/free-sound-effects/metal/ · https://mixkit.co/free-sound-effects/impact/ | Bullet impacts, metallic ricochets | MP3 / WAV | Mixkit License | No | ~50–300 KB | P1 |
| **Sci-Fi UI & Click SFX** | https://mixkit.co/free-sound-effects/sci-fi/ · https://mixkit.co/free-sound-effects/click/ | Menu hover/click, pause, wave alerts | MP3 / WAV | Mixkit License | No | ~20–100 KB | **P0** |
| **Existing Bundled Audio (`public/assets/*.ogg`)** | Original project assets (Freesound credits in README) | Base BGM, weapon shot, bullet hit, hurts, enemy auras/deaths, dash, proximity loop | OGG | See README / verify original Freesound pages | Verify | ~1.76 MB total | **P0 (Preserved + Enhanced with Web Audio API synth layers)** |

> **Runtime Audio Enhancement:** In addition to all existing `.ogg` assets, we implement a dedicated **Web Audio Synthesizer Module** (`src/audio.js`) that generates crisp zero-latency tactical UI clicks/hovers, industrial hangar ambient drone, weapon punch transient + low-end kick, metallic hitmarker tick, kill confirmation chime, boss siren warning, victory fanfare, and defeat sting — all respecting browser autoplay rules and master/music/SFX volume controls.

---

## 6. VFX & Menu Visuals (Procedural Shaders & Particle Systems)

| Asset Name | Implementation | Intended Use | Approx. Size | Priority |
|---|---|---|---|---|
| **DOOM WARRIORS Brand Icon / Favicon** | Custom inline SVG data URI & `/favicon.svg` (replaces `orb.png`) | Browser tab & logo emblem | ~1 KB | **P0** |
| **Procedural Muzzle Flash Star & Light** | Custom additive shader billboards + dynamic point light | Crisp multi-blade orange/crimson plasma muzzle flash | 0 KB (code) | **P0** |
| **Tracer Beams & Impact Sparks + Scorch Puffs** | Pooled additive spark particles, expanding shockwave rings, smoke/ember puffs | Bullet impacts, enemy hits, explosions | 0 KB (code) | **P0** |
| **Atmospheric Industrial Particles** | Floating ash/embers + drifting mist motes across corridor | Depth, parallax & gritty combat atmosphere | 0 KB (code) | **P0** |
| **Cinematic Post-Processing** | Balanced unsharp mask, selective bloom, ACES Filmic, crimson damage vignette + chromatic edge pulse | High-contrast military sci-fi mood | 0 KB (code) | **P0** |
| **Animated Live-3D Main Menu Backdrop** | Live camera dolly orbit inside the illuminated industrial arena with animated warning beacons, embers & enemy silhouettes | Main Menu cinematic presentation | 0 KB (code) | **P0** |
