# Dependencies, Capabilities & Compatibility Guide

CreatorOS uses a dependency-based distribution model: third-party skills and media assets are **not** redistributed in Git. `config/skill-dependencies.json` pins tested upstream commits for the 6 external skill repositories (12 external packs; `threejs-skills` contains 13 subskills), and `config/capabilities.json` organizes dependencies into 11 capability groups.

---

## 1. Capability Groups (Mandatory vs. Optional)

Run `npm run step0` or `npm run doctor` to inspect what is installed without failing on optional providers you do not plan to use:

1. **Core CreatorOS (`core` — Mandatory):**
   - **Node.js** `20+` (`22.19+` if using HyperFrames) & **npm**
   - **Git**
   - **System FFmpeg & ffprobe** on `PATH` (strongly preferred over `ffmpeg-static`)
   - Bundled `skills/audio-director` fallback
2. **Three.js Local Vite Studio (`threejs` — Optional):**
   - Pinned npm packages in `package.json`: `three@0.186.0`, `vite@6.4.6`, `playwright@1.66.0` (plus Playwright Chromium: `npx playwright install chromium`)
   - Skill packs: `CloudAI-X/threejs-skills` (targets r186) & `anthropics/skills` (`webapp-testing`)
3. **HyperFrames (`hyperframes` — Optional Step 10 engine):**
   - `heygen-com/hyperframes` base skills (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `remotion-to-hyperframes`)
   - Node.js `22.19+`, FFmpeg/ffprobe, and HyperFrames Chrome headless shell (invoked via `skills/hyperframes/scripts/plugin-cli.mjs`)
4. **HyperFrames Pro (`hyperframes-pro` — Optional paid):**
   - `style-sampling` and `reverse-any-video` require an active HyperFrames Pro subscription (`npx hyperframes auth status`)
5. **Google Flow (`google-flow` — Optional Step 10 engine):**
   - Browser-based workflow requiring a compatible Google account and Flow access (no local CLI install)
6. **Remotion (`remotion` — Optional Step 10 engine):**
   - Requires a separate Remotion workspace/CLI (`remotion` is not installed by CreatorOS; `remotion-to-hyperframes` assists with porting)
7. **Video Analysis (`video-analysis` — Optional Step 4):**
   - Python `3.10+`, `yt-dlp` (on PATH), `rea-video[ocr]` (`opencv-python-headless>=4.8,<5` — **never** `opencv-python`), `watch`, `shot-director`, optional `GEMINI_API_KEY`
8. **Local Transcription (`local-transcription` — Optional):**
   - `watch` WhisperX (`uv` + ~1.5 GB model download), `whisper-cpp`, or `rea-video[asr]`
9. **Cloud Transcription (`cloud-transcription` — Optional):**
   - `GROQ_API_KEY` or `OPENAI_API_KEY` in `.env`
10. **Local Audio Generation (`local-audio` — Optional):**
    - Python `3.10+`, FFmpeg/ffprobe, `skills/audio-director/scripts/build_audio.py` (optional `kokoro-onnx`/`transformers` for HyperFrames local TTS/MusicGen)
11. **Cloud Audio Generation (`cloud-audio` — Optional):**
    - `edge-tts==7.4.2` (free, no key, requires user approval before sending narration online) or optional `ELEVENLABS_API_KEY` / `FREESOUND_API_KEY`

See [`requirements-optional.txt`](requirements-optional.txt) for pinned optional Python packages and [`.env.example`](.env.example) for optional environment variables.

---

## 2. Installation & Recovery

### Automated (Agent-First or Windows Launcher)
- **Via Agent:** Run `npm run step0`, review missing items with the user, then run `npm run step0 -- --install-missing`.
- **Windows:** Double-click [`SETUP.cmd`](SETUP.cmd).

### Manual CLI
```bash
npm install
npm run skills:install
npm run skills:check
npm run doctor
npm run styles:check
```

Useful installer flags:
- `npm run skills:install -- --source heygen-com/hyperframes` — install a single repository
- `npm run skills:install -- --capability threejs` — install skills for one capability group
- `npm run skills:install -- --latest` — fetch upstream default branch instead of `testedCommit`
- `npm run skills:install -- --yes` — non-interactive confirmation after reviewing sources

Never run unknown upstream install scripts automatically. The installer refuses to overwrite incomplete directories; if a previous install failed, move the incomplete folder aside and retry.

---

## 3. Tested Upstream Skill Revisions & Compatibility Notes

All 6 upstream repositories were verified on **2026-12-14** and pinned in `config/skill-dependencies.json`:

| Repository | Capability | Tested Commit | Local Destination(s) |
|---|---|---|---|
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | `hyperframes` / `hyperframes-pro` | `e7dd4e6c11a1b2fbc02d2946840625f55c036794` | `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `remotion-to-hyperframes` |
| [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) | `video-analysis` | `d209d14f9bbe7bdced321b2fa5ef58eb7652381c` | `rea-video` |
| [bradautomates/claude-video](https://github.com/bradautomates/claude-video) | `video-analysis` | `03ceb42f7fa2c4439aca01752118044baabffb8f` | `watch` |
| [AustinZ21/cinematic-skills](https://github.com/AustinZ21/cinematic-skills) | `core` | `0e5b3fe575740cd022d9ffdec7b7568684c885a5` | `shot-director` |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | `threejs` | `0e181866f095b5f06d005133876e926515390d95` | `threejs-skills/threejs-*` (13 subskills) |
| [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) | `threejs` | `c82f95bc9d46711013adb11f692bcd915f559ce0` | `webapp-testing` only |

### Compatibility & Install-Script Audit Notes
- **Three.js Version Alignment:** `package.json` pins `three` to `0.186.0` (r186), matching the `CloudAI-X/threejs-skills` r186 API surface (`three/addons/...`, `THREE.Timer`, `ACESFilmicToneMapping`).
- **System FFmpeg vs. `ffmpeg-static`:** CreatorOS checks and prefers your verified system `ffmpeg`/`ffprobe` binaries on `PATH`. `ffmpeg-static@5.3.0` (GPL-3.0-or-later) is listed only under `optionalDependencies` as a fallback when system `ffmpeg` is absent.
- **npm `install-scripts` Warnings (`esbuild` & `ffmpeg-static`):** During `npm install`, npm 11+ may report install scripts for `esbuild@0.25.12` (`postinstall: node install.js`, used by Vite to locate/verify its native binary) and `ffmpeg-static@5.3.0` (`install: node install.js`, used to download a fallback static FFmpeg binary if not skipped). Vite and `scripts/render.mjs` work with system `ffmpeg` even if `ffmpeg-static` is omitted (`npm install --omit=optional`).
- **Cross-Platform Python Detection:** CreatorOS scripts automatically probe `python`, `py -3`, and `python3` (Windows vs. macOS/Linux) and verify Python `3.10+` so Windows systems without a `python3` alias work seamlessly.
