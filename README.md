# Developer Quest — 3D Open World Portfolio & Classic View

An interactive third-person 3D RPG developer portfolio built with **React**, **Three.js / React Three Fiber (R3F)**, **@react-three/rapier**, and **Tailwind CSS**.

Featuring a Dual-Mode Experience:
1. **3D RPG World**: Third-person character controller, instanced wind grass, stylized water with shoreline foam, 3 tree variants with foliage occlusion fading, interactive chests, NPCs, and portfolio districts.
2. **Classic View**: Fast, responsive, accessible semantic HTML portfolio for recruiters, mobile devices, or screen readers.

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start local development server
npm run dev
# Running on http://localhost:5173

# Run ESLint validation
npm run lint

# Build for production
npm run build
```

---

## 🎮 Controls

| Action | Keyboard / Mouse | Mobile / Tablet Touch |
| :--- | :--- | :--- |
| **Move & Slide** | `W`, `A`, `S`, `D` or Arrow Keys | On-screen D-Pad |
| **Sprint** | `Shift` (Left or Right) | "Run" button |
| **Jump** | `Space` | "Jump" button |
| **Orbit Camera** | Click & Drag (Mouse 0 or 2) | Touch & Drag |
| **Zoom View** | Mouse Wheel | Pinch Zoom |
| **Interact / Talk** | `E` key | "E" button on proximity |
| **I'm Stuck (Respawn)** | `R` key | Hotbar Respawn icon |
| **Pause Menu** | `ESC` key | Hotbar Menu icon |

---

## 🏗️ Architecture & Data-Driven World Convention

World elements are declared in `src/data/worldRegistry.js` & `src/data/worldConfig.js` and auto-registered on mount by `WorldAutoRegistry.jsx` using semantic object name prefixes:

- `phys_fixed_*`: Automatically computes world bounding box and registers a static Rapier `CuboidCollider`.
- `respawn_*`: Automatically registers safe respawn checkpoints throughout the biome districts (Village Square, Developer Workshop, Training Grounds, Project Castle, Signal Spire, Azure Lake, Farmlands).
- `area_*`: Automatically registers thematic portfolio zones with distinct districts and ambient sound profiles.
- `trigger_*`: Automatically registers interactive proximity triggers, chests, and terminals.
- `prop_*`: Repeated visual props (trees, rocks, lanterns, fences, crates) rendered via GPU instancing.

---

## 🎨 Graphics & Performance Features

- **Instanced Single-Triangle Wind Grass (`InstancedGrass.jsx`)**: 7,500 single-triangle blades rendered in 1 draw call with GPU vertex shader wind waves, road/lake/house masking, player foot pushback, and toroidal wrapping around the player.
- **Camera-Facing Tree Foliage & Occlusion Shrinking (`InstancedNature.jsx`)**: 3 tree variants (Pine, Oak, Birch) using procedural SDF/alpha leaf-cluster cards that face the camera, sway in the wind, and dynamically shrink when blocking line-of-sight to the player.
- **Palette-Textured Merged Static Geometry (`geometryMerger.js`)**: Static island terrain layers, cobblestone roads, and multi-part instanced props (rocks, lanterns, fences, crates) are merged and UV-mapped to a shared palette texture — zero vertex colors required.
- **Stylized Water (`StylizedWater.jsx`)**: World-space shoreline foam rings hugging both Azure Lake and the island coast, plus sun specular glints.
- **Soft Shadows & Selective Bloom (`GameCanvas.jsx`)**: `PCFSoftShadowMap` shadows and Three.js `EffectComposer` + `UnrealBloomPass` on the High quality preset (cleanly disabled on Low preset).
- **Rapier Physics (`@react-three/rapier`)**: Capsule rigid-body character controller with Continuous Collision Detection (`ccd={true}`), zero per-frame allocations, and geometric camera collision avoidance.
- **Living World Engine (`LivingWorldController.jsx`, `WeatherEffects.jsx`)**: Deterministic UTC-synchronized day/night cycle (sun/moon orbit, starry night sky, dawn/dusk/overcast gradients, dynamic fog), seasonal shifts (autumn foliage & falling leaves, winter snow accumulation & frozen water), rain with lake splash rings, occasional lightning storms, and a dev-only `lil-gui` override panel.
- **Interactive Portfolio & Quests (`ProjectExhibits.jsx`, `DialogueOverlay.jsx`, `QuickNavDrawer.jsx`)**: 5 distinct portfolio districts (Developer Headquarters, Project Museum with 3D interactive exhibit chests, Skills Forge, Achievement Temple, Communication Tower), typing RPG NPC dialogue with choices, 8 collectible developer tokens with burst animations, persistent quests/XP (`localStorage`), and a Recruiter Quick Nav drawer.

---

## 📜 Credits & Licenses

- **Inspiration & Techniques**: Bruno Simon ([bruno-simon.com](https://bruno-simon.com) / [folio-2025](https://github.com/brunosimon/folio-2025), MIT License).
- **Physics Engine**: [Rapier.rs](https://rapier.rs/) via [@react-three/rapier](https://github.com/pmndrs/react-three-rapier).
- **Renderer**: [Three.js](https://threejs.org/) & [React Three Fiber](https://github.com/pmndrs/react-three-fiber).
