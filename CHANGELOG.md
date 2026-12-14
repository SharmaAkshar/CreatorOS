# Changelog

All notable changes to CreatorOS are documented in this file.

## [v0.1.0-alpha] — 2026-12-14

### Added
- **Workspace Detection & Path Containment (`scripts/lib/workspace.mjs`):** Automatic CreatorOS root detection from workspace subdirectories or the parent publishing-kit directory, Windows/macOS/Linux Python 3.10+ detection, system FFmpeg preference with lazy optional `ffmpeg-static` fallback, and strict `runs/<project-slug>/` containment checks.
- **Mandatory Step 0 (`scripts/step0.mjs` & `scripts/lib/capabilities.mjs`):** Environment preparation script separating mandatory Core CreatorOS requirements from 10 optional capability groups (`config/capabilities.json`), prompting for user approval before installing only missing dependencies.
- **Programmatic Pipeline State Engine (`scripts/lib/state.mjs` & `scripts/state.mjs`):** Atomic `PIPELINE_STATE.json` reads/writes, schema and gate-consistency validation, sequential transition & per-shot gate enforcement, Step 6 -> Step 4 style-loop reset, pause/resume support, and multi-run tracking.
- **Vite + Three.js (`r186`) Studio Renderer (`index.html`, `vite.config.js`, `src/`):** Implemented `window.__STUDIO__` (`ready`, `seek`, `getInfo`), procedural 3D showcase (`src/scenes/demo.js`), reusable project template (`src/scenes/template.js`), `src/studio/overlays.js`, and `scripts/scaffold-scene.mjs` (`npm run scene:init`) for isolated per-project scenes.
- **Style Guides & Validator (`scripts/validate-styles.mjs` & `scripts/lib/styles.mjs`):** Added missing Markdown style guides (`styles/cyber-obsidian.md`, `styles/solar-chrome.md`, `styles/studio-porcelain.md`) matching their JSON profiles, and `npm run styles:check`.
- **Capability Manifests & Automated Tests:** Added `requirements-optional.txt` and `scripts/test-suite.mjs` (`npm test`).

### Changed
- **Dependency Alignment & Pins (`package.json`, `config/skill-dependencies.json`):** Upgraded `three` from `0.175.0` to `0.186.0` to match `threejs-skills` r186; pinned `vite@6.4.6` and `playwright@1.66.0`; moved `ffmpeg-static@5.3.0` to `optionalDependencies`; pinned tested upstream commits in `config/skill-dependencies.json`.
- **Standardised Project Paths:** Updated `scripts/analyze.mjs`, `scripts/render.mjs`, and `skills/audio-director/scripts/build_audio.py` to remove legacy root `assets/` / `output/` / `runs/default/` defaults in favor of `runs/<project-slug>/`.
- **Updated Documentation & Onboarding:** Updated `AGENTS.md`, `README.md`, `HOW TO.md`, `DEPENDENCIES.md`, `.env.example`, and `SETUP.cmd` with Step 0, capability separation, and the primary agent-first onboarding prompt.
