# CreatorOS — Beginner Walkthrough & Usage Guide

A portable, agent-driven 15-step video production workspace that takes a brief idea to a finished, verified `final.mp4`—with human approval gates at every creative milestone.

Designed for **Google Antigravity**, **Claude Code**, **Cursor**, **Windsurf**, and **Gemini CLI**.

---

## 1. Quick Start (Recommended: Agent-First)

1. Download or clone the repository and open the `CreatorOS` folder in your AI coding agent / IDE (if you open the outer publishing folder, CreatorOS auto-detects the workspace).
2. Paste this exact onboarding prompt:

```text
Read AGENTS.md and PIPELINE_STATE.json. Initialise CreatorOS, check my environment, install missing dependencies after obtaining my approval, and start or resume the production pipeline.
```

The agent will automatically run **Step 0** (`npm run step0`), check what is installed, ask your permission before installing any missing packages or external skills, and then start at **Step 1** (or resume your last project).

---

## 2. Manual Setup (Fallback)

If you prefer setting up the workspace manually before talking to an agent:

- **Windows:** Double-click [`SETUP.cmd`](SETUP.cmd).
- **macOS / Linux:**
  ```bash
  npm install
  npm run step0 -- --install-missing
  npm run doctor
  ```

### Optional Tools & API Keys
Core CreatorOS, local procedural audio, and local Three.js / HyperFrames rendering work **without any API keys**:
- Copy [`.env.example`](.env.example) to `.env` **only** if you want optional cloud services (`GEMINI_API_KEY` for Gemini video watching, `GROQ_API_KEY`/`OPENAI_API_KEY` for cloud Whisper, etc.).
- Install Python `3.10+`, FFmpeg/ffprobe, `yt-dlp`, and packages from [`requirements-optional.txt`](requirements-optional.txt) when you need Step 4 reference analysis or `edge-tts` narration.
- Paid features such as **HyperFrames Pro** (`style-sampling`, `reverse-any-video`) and external **Google Flow** or **Remotion** workflows require their own accounts or installations.

---

## 3. How the Pipeline Works

### Step 0 — Environment Preparation
Validates the CreatorOS root, checks `PIPELINE_STATE.json`, detects installed tools and skills, and installs only missing local dependencies after your approval.

### Steps 1–15 — Gated Production Workflow
Progress is tracked programmatically in `PIPELINE_STATE.json` (`npm run state`):

1. **Video Idea Intake:** Share a 1–2 sentence concept; initializes `runs/<project-slug>/`.
2. **Short Story / Script *(Gate)*:** AI drafts `runs/<project-slug>/script.md` and waits for your approval.
3. **Visual Reference Selection *(Gate)*:** Pick a preset in `styles/` or share your own references.
4. **Reference Download & Style Guide:** Analyzes permitted references (`scripts/analyze.mjs`) and updates `styles/<style-slug>.md` + `.json`.
5. **Storyboard Generation:** Creates `runs/<project-slug>/storyboard/`.
6. **Storyboard Review *(Gate / Loop to Step 4)*:** Approve panels or loop back to Step 4 to switch visual styles.
7. **Voiceover Generation *(Gate)*:** Generates `runs/<project-slug>/audio/vo.mp3` and waits for your review.
8. **Shot-by-Shot Breakdown *(Gate)*:** Maps exact spoken lines, timecodes, and camera moves (`shot-breakdown.md` / `.json`).
9. **High-Quality Shot Images:** Generates `runs/<project-slug>/shots/shot-XX.png`.
10. **Animation Tool Choice *(Gate)*:** Choose **Google Flow**, **Remotion**, **HyperFrames**, or **Three.js** (`npm run scene:init`).
11. **Draft Shot 01 *(Gate)*:** Animates Shot 01 in draft quality and pauses for your approval or edits.
12. **One-by-One Shot Loop *(Gate)*:** Generates and verifies each remaining shot one at a time.
13. **Edited Video Sequence:** Assembles `runs/<project-slug>/edit/rough-cut.mp4`.
14. **Background Music, Captions & SFX:** Mixes BGM, SFX, and styled captions into `runs/<project-slug>/edit/preview.mp4`.
15. **Final Preview & HQ Render *(Final Gate)*:** Review the preview, approve, and render/verify `runs/<project-slug>/output/final.mp4`.

---

## 4. Folder Structure

```text
├── AGENTS.md                 # Step 0 + 15-step gated workflow instructions
├── PIPELINE_STATE.json       # Programmatically validated pipeline state
├── config/                   # Capability definitions & pinned skill manifest
├── scripts/                  # Step 0, doctor, state CLI, renderer, analyzer, tests
├── src/ & index.html         # Built-in Vite + Three.js studio & scene template
├── styles/                   # Reusable paired visual style guides (.md + .json)
├── skills/                   # Local external skills (Git-ignored) + audio-director
├── references/               # 52 curated creative reference links
└── runs/<project-slug>/      # Isolated per-project outputs (Git-ignored)
```
