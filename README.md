# Chotu Runner

A browser-based 3D endless runner (Next.js App Router, React, TypeScript, Three.js via @react-three/fiber, Zustand, Tailwind v4, lucide-react). No backend. Progress is saved in `localStorage`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build && npm start
```

## Controls
| | Desktop | Mobile |
|---|---|---|
| Lane left / right | ← → / A D | swipe left / right |
| Jump (press again in the air = double jump) | ↑ / W / Space | swipe up |
| Slide | ↓ / S | swipe down |
| Pause | Esc / P | pause button |

## What is in the game
- Three-lane runner: lane change, jump, double jump, slide, gravity, landing, speed that grows with distance.
- 5 environments that cross-fade every 1000 m: Baby City → Toy World → Candy Land → Baby Park → Karachi Adventure (then loop).
- 14 obstacle kinds in four categories (low = jump, overhead = slide, blockers = change lane, moving = timing) plus road gaps. A row generator always leaves a reachable safe lane, never chains full-width rows back to back, and spacing scales with speed.
- Collectibles: coins (lines, snakes, jump arcs, reward paths, sky trails), milk bottles, toy ducks, stars, gift boxes.
- 6 power-ups with 3D pickups, activation effects, HUD countdowns: Coin Magnet, Super Sneakers, Jetpack, Shield, Double Coins, Speed Boost.
- Menu, HUD, pause (with sound settings), game over (record badge, reward summary), Characters (7 outfits), Shop (hats, hair, backpacks, shoes), Missions (3 active, claimable), Daily gift (7-day streak, one claim per local day), Settings (volumes, quality, FOV, tips, fullscreen, reset).
- Audio is synthesised with Web Audio (no files); nothing plays before the first tap/keypress.
- PWA manifest + service worker (production build), device-aware quality (`auto/low/medium/high`).

## Architecture
```
src/app            layout, page, manifest
src/components     game/ (screens, canvas, HUD) and ui/ (buttons, cards)
src/game/core      GameManager (the simulation), InputManager, Particles, Shared (cached geometry/materials)
src/game/character BabyModel (procedural rig), CharacterAnimations, CharacterData (outfits)
src/game/environment, obstacles, collectibles, powerups, systems
src/store          gameStore (persisted), hudStore (20 Hz HUD snapshot), uiStore
src/data           config, items, missions, environments, powerups
```
Frame-by-frame movement lives in `GameManager`; Zustand only holds UI/progress state, and the HUD store is updated ~15 times a second, not per frame. Roads, props, obstacles and collectibles are pooled; coins are one `InstancedMesh`; geometries and materials are cached and disposed on unmount.

## The baby character (important)
`docs/reference/baby-reference.png` was used as the design reference: swept dark hair, big dark eyes, wide open smile, rosy cheeks, the navy floral peplum top with pearl buttons and ruffled bloomers (the default "Little Navy" outfit).

**This is a procedural cartoon character, not a likeness model.** No image-to-3D service or Blender was available when it was built, so there is no rigged GLB, no UV-textured mesh and no baked animation clips. The rig is built from primitives in `src/game/character/BabyModel.ts` and animated procedurally in `CharacterAnimations.ts` (idle, run, jump, double-jump flip, slide, lane lean, coin pump, power-up, fall, hit, celebrate, game over), with all joint targets smoothed so poses blend instead of snapping.

### Replacing it with a real GLB
1. Model/rig the baby in Blender (or generate with an image-to-3D tool, then retopologise and rig). Humanoid skeleton, facing +Z, feet on y = 0, about 1.1 units tall, under ~15k triangles, one 1024² texture atlas.
2. Export `public/models/characters/baby.glb` with these animation clips named exactly: `Idle, Run, Jump, DoubleJump, Slide, Fall, Hit, Celebrate, GameOver, PowerUp` (they map 1:1 to `AnimMode` in `src/game/core/types.ts`). Outfits can be extra skinned meshes on the same skeleton, named `outfit_<id>` (ids are in `src/data/items.ts`).
3. Load with `GLTFLoader` (`three/examples/jsm/loaders/GLTFLoader.js`) and an `AnimationMixer`; cross-fade clips with `fadeIn/fadeOut(0.15)` inside a new `buildBaby` that returns the same `BabyRig` shape (`root`, `pivot`, `fx`, …). `GameManager.setAppearance` is the only caller, so nothing else changes. Keep `rig.fx` (shield/magnet/jetpack/boost/double visuals) or re-create it.
4. Until the real model is integrated, do not claim the baby's likeness is finished.

## Android / iOS packaging (Capacitor)
`capacitor.config.json` is provided but Capacitor is **not installed** (not needed for the web game). To package: set `output: "export"` in `next.config.ts`, `npm i @capacitor/core @capacitor/cli @capacitor/android`, `npm run build`, `npx cap add android`, `npx cap sync`.

## Not verified
Tested with headless Chromium (software WebGL) and emulated touch. Not tested: real iOS Safari / Android devices, real-GPU frame rate, low-end phone performance, how the music/sfx sound to a human ear, installing the PWA.
