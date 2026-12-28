# lutong bahay — Agent Instructions

For any game-development task, load the `router` skill first and follow the skill it points to.

## Project Overview
- **Engine / Stack:** Three.js `r188` + React 19 + TypeScript + Vite 8 (`base: './'` for GitHub Pages).
- **Aesthetic:** Clean muted-blue, muted-orange & white UI; glossy sculpted toy-food 3D diorama with `RoomEnvironment` IBL, directional key light, and soft shadows.
- **Audio:** Physically-modelled WebAudio foley in [`src/audio/soundEngine.ts`](src/audio/soundEngine.ts) (modal impacts, Minnaert bubbles, Poisson frying crackles) — never use synthetic melodic beeps.

## Key Modules
- [`src/data/recipes.ts`](src/data/recipes.ts): All 8 Filipino dishes (`adobo`, `sinigang`, `leche-flan`, `halo-halo`, `bulalo`, `kare-kare`, `lumpia`, `sisig`), variants, steps, garnishes, and stamps.
- [`src/three/materials.ts`](src/three/materials.ts): Shared PBR toy-food material helpers (`toy`, `glossy`, `matte`, `ceramic`, `metal`, `castIron`, `glassMat`, `liquidMat`, `cookable`, `gradientY`, `wobble`).
- [`src/three/ingredients.ts`](src/three/ingredients.ts): Procedural 3D ingredients, vessels, pour containers, Sinigang Mix foil sachet, ice shaver, and tools.
- [`src/three/dishes.ts`](src/three/dishes.ts): Finished hero dishes and kitchen hub diorama.
- [`src/three/stageController.ts`](src/three/stageController.ts): Scene loop, r188 lighting, pointer-following physics for all 14 step actions, plating, and bite-by-bite eating.
- [`src/components/ToppingIcon.tsx`](src/components/ToppingIcon.tsx): Illustrated SVG icons matching the 3D dishes and garnishes.

## Verification
- Run `npm run lint` and `npm run build` before committing.
- Pushing to `main` automatically deploys to GitHub Pages via `.github/workflows/deploy.yml`.
