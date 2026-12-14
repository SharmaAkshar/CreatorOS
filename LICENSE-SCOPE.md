# License Scope

The **MIT License** ([`LICENSE`](LICENSE)) applies strictly to eligible original CreatorOS contributions authored by **Akshar Sharma**, specifically:

- The 15-step gated video production workflow architecture (`AGENTS.md`, `PIPELINE_STATE.json`)
- Original orchestration, workspace detection, state validation, Step 0 preflight, style validation, and rendering wrapper scripts (`scripts/`, `config/`, `SETUP.cmd`)
- The minimal Vite + Three.js studio scaffold, overlays, procedural demo scene, and reusable scene template (`index.html`, `vite.config.js`, `src/`)
- The newly written local fallback audio helper (`skills/audio-director/`)
- Original visual style JSON/Markdown presets and documentation (`README.md`, `HOW TO.md`, `DEPENDENCIES.md`, `CHANGELOG.md`, `styles/`)

The MIT License does **not** grant rights to:
- External Agent Skill packs installed locally via `config/skill-dependencies.json` (which are excluded from Git and governed by their respective upstream licenses)
- Third-party npm or Python packages (`three`, `vite`, `playwright`, `esbuild`, optional `ffmpeg-static`, `rea-video`, `edge-tts`, `yt-dlp`) or system binaries (`FFmpeg`, `ffprobe`)
- External platforms, accounts, or services (`Google Flow`, `HyperFrames`, `Remotion`, `HeyGen`, Gemini, Groq, OpenAI, ElevenLabs, Freesound)
- Third-party creator names, channel brands, trademarks, or external media referenced by links in `references/` and `styles/`

See [`THIRD_PARTY.md`](THIRD_PARTY.md) for upstream attributions, source links, and license terms. Any unverified third-party audio skill, bundled fonts, Pixabay sound effects, thumbnails, and downloaded videos remain excluded from this repository.
