# Third-Party Credits, Dependencies & Licensing

CreatorOS is an independently assembled production workflow created by **Akshar Sharma** (built using Google Antigravity) through research, experimentation, and learning from publicly available GitHub repositories, YouTube tutorials, and X posts. Akshar Sharma claims credit for the workflow organization, human-gated pipeline integration, automation scripts, and curation—not authorship of the underlying third-party technologies.

---

## 1. External Agent Skills (Not Redistributed in Git)

External skills listed in [`config/skill-dependencies.json`](config/skill-dependencies.json) are installed locally by the user into Git-ignored paths. The installer retains upstream checkouts and license notices in `.creatoros/dependencies/` and pins tested revisions.

| Developer / Project | Upstream License | Source |
|---|---|---|
| HeyGen — HyperFrames (7 skills) | Apache-2.0 (subject to separate asset/service terms) | [github.com/heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) |
| JuneYaooo — `rea-video` | Apache-2.0 | [github.com/JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) |
| Bradley Bonanno / `bradautomates` — `claude-video` (`watch`) | MIT | [github.com/bradautomates/claude-video](https://github.com/bradautomates/claude-video) |
| `AustinZ21` — `cinematic-skills` (`shot-director`) | MIT | [github.com/AustinZ21/cinematic-skills](https://github.com/AustinZ21/cinematic-skills) |
| `CloudAI-X` — `threejs-skills` (13 subskills) | MIT | [github.com/CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) |
| Anthropic — `webapp-testing` only | Apache-2.0 (skill-specific `LICENSE.txt`) | [github.com/anthropics/skills/tree/main/skills/webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) |

Users must review and comply with each upstream repository's license and terms before running or redistributing locally installed skills.

---

## 2. Runtime & Package Dependencies (Installed Separately)

| Tool / Package | License | Source / Role |
|---|---|---|
| `three` (`0.186.0`) | MIT | [threejs.org](https://threejs.org/) — 3D WebGL renderer |
| `vite` (`6.4.6`) & `esbuild` (`0.25.12`) | MIT | [vite.dev](https://vite.dev/) — Local dev server and bundler |
| `playwright` (`1.66.0`) | Apache-2.0 | [playwright.dev](https://playwright.dev/) — Headless Chromium automation |
| `ffmpeg-static` (`5.3.0`, optional fallback) | GPL-3.0-or-later | [github.com/eugeneware/ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) — Optional npm FFmpeg binary (system FFmpeg preferred; not bundled in Git) |
| `FFmpeg` & `ffprobe` | LGPL-2.1+ / GPL-2.0+ (build-dependent) | [ffmpeg.org](https://ffmpeg.org/) — Video/audio encoding and verification |
| `yt-dlp` (optional) | The Unlicense | [github.com/yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp) — Permitted reference downloads |
| `edge-tts` (optional) | LGPL-3.0 | [github.com/rany2/edge-tts](https://github.com/rany2/edge-tts) — Optional online TTS |
| `Google Flow`, `Remotion`, `HeyGen` | Proprietary / Upstream terms | External platforms or separate installations |

---

## 3. Excluded Assets & Reference Library Boundaries

- **Withheld & Replaced Audio Pack:** An earlier unverified third-party audio skill, 6 third-party fonts, and 19 Pixabay sound effects were removed and are **not** included in CreatorOS. A newly written local fallback (`skills/audio-director/`) is included under the CreatorOS MIT license.
- **Zero Bundled Media:** No downloaded third-party videos or thumbnails are bundled in Git.
- **Curated Reference Links:** [`references/README.md`](references/README.md) and [`styles/STYLE_CATALOG.md`](styles/STYLE_CATALOG.md) preserve 52 public YouTube links across 13 creators for technique research only. Creators retain all rights to their names, brands, and works; links do not grant reuse or redistribution rights. No affiliation or endorsement is claimed.
