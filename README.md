# DOOM WARRIORS

**SURVIVE. ELIMINATE. DOMINATE.**

A fast-paced, industrial sci-fi First-Person Shooter built with **Three.js**, **Web Audio**, and **Vite** — completely rebranded and visually overhauled while preserving the original fast, responsive core gameplay.

## Features

- **Cinematic Industrial Arena** — Upgraded wet-concrete/gunmetal warehouse with bulkhead steel ribs, overhead light gantries, pulsing emergency beacons, holographic sector signage, rotating exhaust fans, exponential fog, and floating embers.
- **Tactical HUD & Full UI Suite** — Animated live-3D main menu, loading screen, armored vitals & weapon telemetry, dynamic crosshair with hitmarker/kill confirmation, boss health bar, pause menu, controls, persistent settings, about dossier, victory & K.I.A. screens.
- **Upgraded Combat & Enemies** — DW-X9 Pulse Carbine with starburst muzzle flash, heat rail, tracer rounds, recoil & strafe tilt. Distinct menacing silhouettes for **Vanguard Drones**, **Phantom Stalkers** (miniboss), and the **Obliterator Core** (boss), complete with exo-armor rings, hit flashes, shockwaves, and explosion bursts.
- **Spatial & Synthesized Audio** — Layered Web Audio synthesis (UI ticks, shot punch, hitmarker/kill chime, explosions, boss siren, dark hangar drone, victory/defeat stings) alongside spatial `.ogg` SFX with independent Master / Music / SFX volume sliders and mute support.

## Controls

- `WASD` — Move / Strafe
- `Shift` — Sprint
- `Space` — Jump
- `Mouse` — Look / Aim
- `Left Click` (Hold) — Fire DW-X9 Pulse Carbine
- `Esc` / `P` — Pause
- `M` — Toggle Mute
- `R` — Quick Restart (on Victory / K.I.A. screens)

## Local Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Documentation

- [Project Audit](docs/PROJECT_AUDIT.md)
- [Asset Requirements & Licensing](docs/ASSET_REQUIREMENTS.md)
- [Final Implementation Report](docs/FINAL_IMPLEMENTATION_REPORT.md)

## Credits & Licensing

**Developer:** **Mohammad Sibtain Raza**

- **License:** MIT License (see [LICENSE](LICENSE))
- **Typography:** Barlow Condensed, Chakra Petch & Rajdhani (Google Fonts, SIL OFL 1.1)
- **Icons:** Inline SVG icons following Lucide icon geometry (ISC License)
- **3D Models & Audio:** See [docs/ASSET_REQUIREMENTS.md](docs/ASSET_REQUIREMENTS.md) for source references and licensing details.
