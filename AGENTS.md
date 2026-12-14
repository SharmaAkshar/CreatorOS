# AGENTS.md — Portable 15-Step Gated Video Pipeline

You are operating inside a portable, dependency-based video creation pipeline.
Before taking any action, **detect the CreatorOS workspace root** (where `AGENTS.md`, `package.json`, and `./PIPELINE_STATE.json` live—if the user opened the parent publishing-kit folder, operate inside `./CreatorOS/`), complete **Step 0 — Environment Preparation**, **read `./PIPELINE_STATE.json`**, check `currentStep` and `approvals`, and follow the **exact 15-step gated pipeline** below in **strict sequential order**.

---

## Core Operating Rules

1. **Mandatory Step 0 & Strict Sequential Order:** Always complete Step 0 before starting or resuming a run. Never skip a step, never combine gated steps, and **never advance past an approval gate** until the user explicitly approves.
2. **Programmatic State Persistence (`./PIPELINE_STATE.json`):** Use `npm run state -- <command>` (never hand-edit corruptible fields or silently flip approval flags) to validate and atomically update `./PIPELINE_STATE.json` at every step, gate approval, loop-back, pause, or resume (`currentStep`, `status`, `projectSlug`, `styleSlug`, `animationTool`, `totalShots`, `currentShot`, `approvals`, `shots`, `runs`, and `updatedAt`). Never pass `--confirm-user-approval` unless the user explicitly approved that gate in chat.
3. **Relative Paths Inside `runs/<project-slug>/` Only:** Root all paths at the CreatorOS workspace (`./`). Never write project outputs outside the workspace or to legacy root `assets/` or `output/` folders:
   - Project run folder: `./runs/<project-slug>/`
   - Story & script: `./runs/<project-slug>/script.md`
   - Reference downloads & decomposition: `./runs/<project-slug>/references/`
   - Storyboard: `./runs/<project-slug>/storyboard/`
   - Audio & voiceover: `./runs/<project-slug>/audio/vo.mp3` (plus `vo_words.json`, `captions.json`, `bgm.mp3`, `final_mix.wav`)
   - Shot-by-shot breakdown: `./runs/<project-slug>/shot-breakdown.md` and `./runs/<project-slug>/shot-breakdown.json`
   - Shot still images: `./runs/<project-slug>/shots/shot-XX.png`
   - Draft & approved shot clips: `./runs/<project-slug>/clips/shot-XX-draft.mp4`, `./runs/<project-slug>/clips/shot-XX.mp4`
   - Project-isolated Three.js/Vite scene (optional): `./runs/<project-slug>/scene/scene.js`
   - Edit cuts & previews: `./runs/<project-slug>/edit/rough-cut.mp4`, `./runs/<project-slug>/edit/preview.mp4`
   - Final render: `./runs/<project-slug>/output/final.mp4`
   - Style guides: `./styles/<style-slug>.md` and `./styles/<style-slug>.json`
   - Reusable skills: `./skills/<skill-name>/SKILL.md`
4. **Skills Available in `./skills/`:** External skills listed below are installed locally, not bundled in Git. Before using them, run `npm run step0` or `npm run skills:check`. If a skill needed for the current stage is missing, ask the user for approval before running `npm run step0 -- --install-missing` or `npm run skills:install`. Never assume a missing skill is installed, never execute unknown upstream install scripts, and obtain explicit user approval before sending media or script text to external services (`edge-tts`, Gemini, HeyGen, Groq, OpenAI). Do not commit downloaded skills or `.env` files. The included `audio-director` is the CreatorOS fallback, not the original unverified audio pack.
   - `./skills/rea-video/SKILL.md` — Reference video probe & decomposition
   - `./skills/watch/SKILL.md` — Frame inspection, contact sheets, and audio/video verification
   - `./skills/shot-director/SKILL.md` — Camera grammar, shot-by-shot planning, and three-clocks pacing
   - `./skills/audio-director/SKILL.md` — Voiceover (`./skills/audio-director/scripts/build_audio.py`), word timings, BGM, SFX, and broadcast mastering
   - `./skills/style-sampling/SKILL.md` — Channel/series style extraction (requires HyperFrames Pro)
   - `./skills/reverse-any-video/SKILL.md` — Frame-by-frame video reconstruction (requires HyperFrames Pro)
   - `./skills/hyperframes/SKILL.md`, `./skills/hyperframes-cli/SKILL.md`, `./skills/hyperframes-registry/SKILL.md` — HyperFrames HTML-to-video animation
   - `./skills/remotion-to-hyperframes/SKILL.md` — Remotion / code animation workflows
   - `./skills/media-use/SKILL.md` — Music, SFX, images, TTS, and color grading
   - `./skills/threejs-skills/` — Procedural 3D & shaders (aligned with `three@0.186.0`)
   - `./skills/webapp-testing/SKILL.md` — Browser/Playwright verification

---

## Step 0 — Environment Preparation (Mandatory Before Step 1 or Resuming)

Run this preparation check before starting a new video or resuming an existing project:

1. **Validate workspace & state:** Run `npm run step0` (or `npm run step0 -- --json`) and `npm run state -- validate`. Confirm the CreatorOS root (`AGENTS.md`, `package.json`, `PIPELINE_STATE.json`) and check `PIPELINE_STATE.json` integrity.
2. **Distinguish mandatory vs. optional dependencies:**
   - **Mandatory Core (`core`):** `node >= 20`, `npm`, `git`, `ffmpeg` (system PATH preferred), `ffprobe`, `./PIPELINE_STATE.json`, and `./skills/audio-director/SKILL.md`.
   - **Local Skill Packs:** Check `./config/skill-dependencies.json` (`npm run skills:check`).
   - **Optional / Provider-Specific Capabilities (`./config/capabilities.json`):** `google-flow`, `hyperframes`, `hyperframes-pro`, `remotion`, `threejs`, `video-analysis`, `local-transcription`, `cloud-transcription`, `local-audio`, `cloud-audio`. **Never block production** just because unused optional engines, paid subscriptions, or optional API keys (`.env`) are absent.
3. **Install ONLY missing dependencies with user approval:**
   - If `npm run step0` reports missing Node packages or missing local skills, present the exact list to the user and ask for explicit approval before running `npm run step0 -- --install-missing` (or `npm run skills:install`).
   - Reuse all existing dependencies without redundant reinstallation.
   - Re-run `npm run doctor` (or `npm run step0`) to verify the installation before proceeding to Step 1 (or resuming the paused `currentStep`).

---

## The 15-Step Gated Pipeline

### Step 1 — Video Idea Intake
- Ask for or accept a brief idea about what video the user wants to make (topic, mood, target length, aspect ratio such as `9:16` or `16:9`, and audience).
- Derive a clean `<project-slug>` (lowercase, hyphenated) and initialize the isolated run via `npm run state -- new-project <project-slug>` (creates `./runs/<project-slug>/` subfolders and sets `currentStep: 1`).
- Once the idea is clear, advance with `npm run state -- advance 2`.

### Step 2 — Short Story / Script (**APPROVAL GATE**)
- Help the user write a concise, compelling short story / narration script based on the Step 1 idea.
- Save the draft to `./runs/<project-slug>/script.md`.
- **STOP AND WAIT:** Present the story/script to the user and wait for explicit approval or edit requests. Only after explicit user approval, run `npm run state -- approve step2_script --confirm-user-approval` and `npm run state -- advance 3`.

### Step 3 — Visual Reference Selection (**APPROVAL GATE**)
- Help the user choose a visual reference for the video:
  - Either pick an existing style guide in `./styles/` (e.g., `./styles/desi-ghibli-kitchen.md`, `./styles/zelva.md`, `./styles/yayati-25d.md`, `./styles/cyber-obsidian.md`, `./styles/solar-chrome.md`, `./styles/studio-porcelain.md`, or inspect `./styles/STYLE_CATALOG.md`), **or**
  - Accept reference video URLs, local video files, or reference images from the user.
- **STOP AND WAIT:** Confirm the chosen visual reference(s) with the user. Only after explicit approval, run `npm run state -- approve step3_reference --confirm-user-approval` and `npm run state -- advance 4`.

### Step 4 — Reference Download & Style Guide Creation
- When external references are provided, download only if permitted by the source and rights holder into `./runs/<project-slug>/references/` (for example via `node scripts/analyze.mjs <url-or-file> --project <project-slug> --name <style-slug>`), and inspect key frames using `./skills/rea-video/SKILL.md` and `./skills/watch/SKILL.md`.
- Create (or refine) a paired Style Guide at `./styles/<style-slug>.md` and `./styles/<style-slug>.json` capturing palette, lighting, camera grammar, typography, and pacing matching those references, then validate with `npm run styles:check`.
- Record `styleSlug` via `npm run state -- set-style <style-slug>` and advance via `npm run state -- advance 5`.

### Step 5 — Storyboard Generation
- Generate the storyboard inside `./runs/<project-slug>/storyboard/` (storyboard frame images + visual direction notes) based strictly on the Style Guide (`./styles/<style-slug>.md` and `./styles/<style-slug>.json`) and the approved script (`./runs/<project-slug>/script.md`).
- Advance via `npm run state -- advance 6`.

### Step 6 — Storyboard Review (**APPROVAL / LOOP GATE**)
- Present the storyboard images and visual direction to the user for approval.
- Apply any visual direction edits requested by the user and regenerate affected storyboard panels.
- **Loop Rule:** If the user wants to try a different visual style, **loop back to Step 4** via `npm run state -- loop-style` (sets `currentStep: 4`, resets `approvals.step6_storyboard = false`), create/update the new Style Guide, and regenerate the storyboard in Step 5.
- **STOP AND WAIT:** Do **NOT** advance to Step 7 until both the visual direction and storyboard images are explicitly approved (`npm run state -- approve step6_storyboard --confirm-user-approval` then `npm run state -- advance 7`).

### Step 7 — Voiceover Generation (**APPROVAL GATE**)
- Only after Step 6 is approved, generate the voiceover at `./runs/<project-slug>/audio/vo.mp3` (plus `./runs/<project-slug>/audio/vo_words.json` when supported, e.g., after obtaining approval for online `edge-tts`, running `python skills/audio-director/scripts/build_audio.py --project <project-slug> --script-file runs/<project-slug>/script.md --style <style-slug> --duration <sec>` or the user's preferred TTS provider). Never silently use `--offline-vo` for production approval.
- Present the audio file, duration, and pacing to the user for review.
- **STOP AND WAIT:** Regenerate with adjusted voice/rate/script pauses if requested. Only after explicit user approval, run `npm run state -- approve step7_voiceover --confirm-user-approval` and `npm run state -- advance 8`.

### Step 8 — Shot-by-Shot Breakdown (**APPROVAL GATE**)
- Only after the voiceover is approved, create a shot-by-shot breakdown at `./runs/<project-slug>/shot-breakdown.md` and `./runs/<project-slug>/shot-breakdown.json` (following `./skills/shot-director/SKILL.md`).
- Every shot entry must pair:
  - Shot ID (`shot-01`, `shot-02`, ...), start/end timecodes, and exact duration
  - Exact voiceover line(s) mapped to that shot
  - Visual direction, framing, lens/angle, subject action, camera move, and lighting notes from `./styles/<style-slug>.md`
  - Any scripted SFX cues
- Initialize shot tracking via `npm run state -- set-shots <totalShots>`.
- **STOP AND WAIT:** Confirm the breakdown with the user (`npm run state -- approve step8_breakdown --confirm-user-approval` then `npm run state -- advance 9`) before generating shot images.

### Step 9 — High-Quality Shot Images
- Generate high-quality still images **shot by shot** at `./runs/<project-slug>/shots/shot-01.png`, `./runs/<project-slug>/shots/shot-02.png`, ..., `./runs/<project-slug>/shots/shot-XX.png` matching the approved Style Guide and shot-by-shot breakdown.
- Mark each shot image ready (`npm run state -- shot <num> image_ready`) and review each image for style consistency, framing, and legibility before moving to Step 10 (`npm run state -- advance 10`).

### Step 10 — Animation Tool Selection (**CHOICE GATE**)
- Ask the user which animation tool they want to use for generating shot motion clips (preserving each tool's independent workflow; never force Vite/Three.js on Google Flow, Remotion, or HyperFrames projects):
  1. **Google Flow** (`google-flow`) — external browser workflow
  2. **Remotion** (`remotion`) — requires external Remotion workspace/CLI
  3. **HyperFrames** (`hyperframes`) — HTML-to-video via `skills/hyperframes`
  4. **Three.js / Vite Studio** (`threejs`) — local procedural 3D via `npm run scene:init -- --project <project-slug>` + `npm run render -- --project <project-slug>`
- **STOP AND WAIT:** Do not generate any video clips until the user picks a tool. Record `npm run state -- set-tool <tool>`, `npm run state -- approve step10_animationTool --confirm-user-approval`, and `npm run state -- advance 11`.

### Step 11 — Draft Shot Video Generation: Shot 01 (**PER-SHOT GATE**)
- Using the chosen `animationTool`, generate **Shot 01** in **draft quality** at `./runs/<project-slug>/clips/shot-01-draft.mp4` from `./runs/<project-slug>/shots/shot-01.png` and its Step 8 direction, then mark `npm run state -- shot 1 draft_ready`.
- **STOP IMMEDIATELY:** Present Shot 01 draft to the user and ask them either to:
  - **Approve Shot 01** (`npm run state -- shot 1 approved --confirm-user-approval`), or
  - **Send edit notes** (`npm run state -- shot 1 changes_requested --notes "..."`) to regenerate Shot 01.
- Do **NOT** generate Shot 02 or advance to Step 12 until Shot 01 is explicitly approved.

### Step 12 — One-by-One Shot Approval Loop (**PER-SHOT GATE**)
- Advance to Step 12 (`npm run state -- advance 12`) and for each remaining shot (`shot-02` through `shot-XX`), repeat **strictly one shot at a time**:
  1. Generate `./runs/<project-slug>/clips/shot-XX-draft.mp4` in draft quality.
  2. Record `npm run state -- shot <num> draft_ready`.
  3. **STOP IMMEDIATELY** and ask the user to approve that shot or provide edit notes to regenerate it.
  4. Only after the current shot is explicitly approved (`npm run state -- shot <num> approved --confirm-user-approval`), proceed to the next shot.
- Once the last shot (`shot-XX`) is approved, run `npm run state -- approve step12_allShots --confirm-user-approval` and `npm run state -- advance 13`.

### Step 13 — Edited Video Sequence
- Once all individual shots are approved, assemble/generate the edited video sequence at `./runs/<project-slug>/edit/rough-cut.mp4` (promoting/rendering approved shots at matched frame rate and resolution, trimmed and sequenced to match the approved script, storyboard, and Step 8 voiceover timings, synced with `./runs/<project-slug>/audio/vo.mp3`).
- Advance via `npm run state -- advance 14`.

### Step 14 — Background Music, Captions & SFX
- Using `./skills/audio-director/SKILL.md` (and `./skills/audio-director/scripts/build_audio.py --project <project-slug> --reuse-vo --cuts ...` where applicable), add:
  - BPM-matched background music ducked cleanly under the voiceover
  - Scripted SFX aligned to cut boundaries and story beats
  - Styled, word-synced or phrase-synced captions matching `./styles/<style-slug>.json`
- Produce the full preview cut at `./runs/<project-slug>/edit/preview.mp4` and advance via `npm run state -- advance 15`.

### Step 15 — Final Preview Review & High-Quality Render (**FINAL GATE**)
- Present `./runs/<project-slug>/edit/preview.mp4` to the user for review and edits.
- Apply any requested changes (timing, audio balance, captions, transitions, or shot tweaks) and re-present the preview until the user gives explicit final approval.
- Upon explicit final approval (`npm run state -- approve step15_final --confirm-user-approval`), render the **final high-quality video** to `./runs/<project-slug>/output/final.mp4`.
- **Verify the final render** before finishing:
  - Run `ffprobe` to confirm resolution, frame rate, duration, video codec (`h264`), and verified `aac` audio stream.
  - Inspect extracted frames (e.g., via `./skills/watch/SKILL.md` or `--poster --sheet`) to confirm visual integrity, clean captions, and zero encoding glitches.
- Finalize state via `npm run state -- complete --output runs/<project-slug>/output/final.mp4 --confirm-user-approval`.
