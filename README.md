<p align="center">
  <img src="assets/branding/creatoros-banner.png" alt="CreatorOS v0.1.0-alpha — Built for creators. Powered by agents. An open-source agentic video production framework created by Akshar Sharma." width="100%" />
</p>

<p align="center">
  <em>Created and assembled by <strong>Akshar Sharma</strong> using Google Antigravity · <code>v0.1.0-alpha</code></em>
</p>

> An agent-driven video production framework with Step 0 environment preparation, 15 sequential gated production stages, programmatic state validation, 12 external skill packs, a local audio fallback, and 52 curated creative references.

CreatorOS turns an AI coding agent into a structured, human-in-the-loop video studio. Every project lives inside `./runs/<project-slug>/`, `./PIPELINE_STATE.json` enforces gate approvals and prevents skipped steps, and optional capabilities are checked only when your chosen workflow needs them.

---

## Why I Built CreatorOS

CreatorOS grew out of independent research, hands-on experimentation, and learning from publicly available GitHub repositories, YouTube creator breakdowns, and X posts about agentic filmmaking and code-driven video pipelines.

Instead of letting an AI agent improvise an entire video in one opaque pass, I wanted a transparent, repeatable production workflow where humans stay in charge of story, visual style, voiceover, shot direction, and every rendered clip. CreatorOS claims credit strictly for that workflow organization, gated orchestration, automation, and curation—not for the underlying open-source skills, rendering engines, or referenced creator styles that inspired it.

---

## The CreatorOS Workflow

<p align="center">
  <img src="assets/branding/production-pipeline.png" alt="CreatorOS production pipeline infographic showing Step 00 automated environment setup and 15 gated video production stages across Ideation, Creative Direction, Pre-Production, Production, and Post-Production leading to a human-approved final.mp4." width="100%" />
</p>

---

## Quick Start (Agent-First Onboarding)

1. Open the `CreatorOS` folder (or the parent kit folder—CreatorOS auto-detects its root) in **Google Antigravity**, **Claude Code**, **Cursor**, **Windsurf**, or **Gemini CLI**.
2. Paste this exact instruction into your agent:

```text
Read AGENTS.md and PIPELINE_STATE.json. Initialise CreatorOS, check my environment, install missing dependencies after obtaining my approval, and start or resume the production pipeline.
```

Your agent will run **Step 0** (`npm run step0`), check local skills and runtimes, ask your approval before installing anything missing, and guide you through Steps 1–15 while pausing at every creative gate.

### Manual Setup (Fallback)

On Windows, double-click [`SETUP.cmd`](SETUP.cmd). On macOS, Linux, or any terminal:

```bash
npm install
npm run step0 -- --install-missing
npm run doctor
npm run styles:check
```

---

## Documentation Index

- [Beginner-friendly setup and walkthrough](HOW%20TO.md)
- [Dependency groups, pins, and troubleshooting](DEPENDENCIES.md)
- [Visual style catalog](styles/STYLE_CATALOG.md) & [Channel cheat sheet](styles/CHANNEL_CHEAT_SHEET.md)
- [Bonus creative reference library (52 curated links)](references/README.md)
- [Third-party credits and licenses](THIRD_PARTY.md)
- [Pre-release changelog](CHANGELOG.md)

---

## Capabilities & Requirements

CreatorOS separates **mandatory core requirements** from **optional, provider-specific capabilities** so you are never blocked by unused tools or unconfigured API keys:

| Capability | Status / Cost | Requirements |
|---|---|---|
| **Core CreatorOS** | Free, local | Node.js 20+, npm, Git, system FFmpeg & ffprobe, `audio-director` fallback |
| **Three.js (Local Vite Studio)** | Free, local | `npm install` (`three@0.186.0`, `vite`, `playwright` + Chromium) + `threejs-skills` |
| **HyperFrames (Local Render)** | Free, local | Node.js 22.19+, FFmpeg, `heygen-com/hyperframes` skills, local Chrome headless shell |
| **HyperFrames Pro** | Paid subscription / login | HyperFrames Pro account (`npx hyperframes auth status`) for `style-sampling` & `reverse-any-video` |
| **Google Flow** | External account | Browser access + compatible Google account & Flow access (chosen at Step 10) |
| **Remotion** | External setup | Separate Remotion CLI/workspace (CreatorOS includes `remotion-to-hyperframes` porting helper) |
| **Video Analysis (Step 4)** | Free, local (optional Gemini) | Python 3.10+, `yt-dlp`, `rea-video[ocr]`, `watch`, optional `GEMINI_API_KEY` |
| **Local Transcription** | Free, local | Optional `whisperx` (`uv` + 1.5 GB model) or `whisper-cpp` or `rea-video[asr]` |
| **Cloud Transcription** | Paid API key | Optional `GROQ_API_KEY` or `OPENAI_API_KEY` in `.env` |
| **Local Audio Generation** | Free, local | Python 3.10+, FFmpeg/ffprobe (`skills/audio-director/scripts/build_audio.py` procedural bed + `loudnorm`) |
| **Cloud Audio Generation** | Free (`edge-tts`) / Paid APIs | `edge-tts` (free, no key, requires approval) or optional `ELEVENLABS_API_KEY` / `FREESOUND_API_KEY` |

---

## Directory Layout

- `AGENTS.md` — Master instructions enforcing Step 0 and the 15-step gated workflow.
- `PIPELINE_STATE.json` — Validated live state tracker (`npm run state -- validate|show|new-project|...`).
- `config/` — `capabilities.json` (11 capability groups) and `skill-dependencies.json` (pinned upstream commits).
- `scripts/` — Workspace detection, Step 0, doctor, state CLI, style validator, skill installer, analyzer, scene scaffolder, Vite/Three.js renderer, and test suite.
- `src/` & `index.html` — Built-in Vite + Three.js (`r186`) studio renderer (`window.__STUDIO__`), demo scene, and reusable project scene template.
- `skills/` — Local workspace for external Agent Skill packs (Git-ignored) plus the bundled `audio-director` fallback.
- `styles/` — 6 paired visual style guides (`.md` + `.json`): `cyber-obsidian`, `desi-ghibli-kitchen`, `solar-chrome`, `studio-porcelain`, `yayati-25d`, `zelva`, plus `STYLE_CATALOG.md`.
- `references/` — Curated links to 52 videos across 13 creators.
- `runs/` — Per-project isolated workspaces (`./runs/<project-slug>/...`), Git-ignored except `.gitkeep`.

---

## What Was Locally Verified vs. External Engines

- **Verified locally (`v0.1.0-alpha`):** Workspace auto-detection, Step 0 preflight, programmatic state validation & gate enforcement, all 6 paired style guides, procedural audio synthesis (`audio-director`), Vite + Three.js `0.186.0` headless WebGL rendering + FFmpeg/ffprobe verification, and HyperFrames `0.10.43` local CLI render smoke test.
- **Not independently verified end-to-end here:** External account workflows (**Google Flow**, **HyperFrames Pro** paid templates/reverse), separate **Remotion** CLI builds, and paid cloud API providers (no API keys or paid credits were used).

---

## Licensing and Credits

CreatorOS is independently assembled by **Akshar Sharma** (built using Google Antigravity). The **MIT License** ([LICENSE](LICENSE)) applies strictly to eligible original CreatorOS workflow, automation, studio scaffold, fallback audio helper, and documentation contributions as defined in [LICENSE-SCOPE.md](LICENSE-SCOPE.md). Third-party skills, npm/Python packages, external services, creator names, and linked media remain under their respective upstream licenses and terms documented in [THIRD_PARTY.md](THIRD_PARTY.md). External skill directories and `.env` secrets are excluded from Git.
