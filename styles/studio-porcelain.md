# Studio Porcelain (`studio-porcelain`) — Visual, Lighting, Camera & Pacing Style Guide

Reusable CreatorOS stage profile defined by [`styles/studio-porcelain.json`](studio-porcelain.json): **Warm porcelain architectural stage with champagne gold accents, soft editorial lighting, and dark serif/sans typography.**

---

## 1. Visual & Color Palette

| Role | Value | Usage |
|---|---|---|
| **Background & Fog** | `#ebe7df` (`fogDensity: 0.032`) | Warm daylight porcelain backdrop and subtle mist |
| **Stage Floor** | `#dfd9ce` | Clean matte stone/porcelain floor |
| **Grid Primary / Secondary** | `#c7bfb1` / `#d8d1c5` | Understated architectural reference grid |
| **Primary Subject** | `#1e2430` | Deep charcoal hero silhouettes against bright backdrop |
| **Accent A (Champagne Gold)** | `#d6b36a` | Warm metallic highlights and badge accents |
| **Accent B (Architectural Slate)** | `#4b5568` | Muted structural contrast elements |

---

## 2. Lighting & Post-Processing

- **Environment & Ambient:** `environmentIntensity: 0.95`, bright ivory ambient `#fffaf0` (`ambientIntensity: 0.55`).
- **Key Light:** Soft warm daylight key `#fff8ed` (`keyIntensity: 2.6`).
- **Soft Rim Rig:** Champagne rim A (`#ffe2ad`, intensity `14`) and cool sky fill rim B (`#b8cce8`, intensity `12`).
- **Post-Processing:** ACES Filmic `exposure: 1.02` with restrained editorial `bloom` (`strength: 0.18`, `radius: 0.4`, `threshold: 0.88`).

---

## 3. Typography, Timing & Camera Grammar

- **Timing Defaults:** `30` fps (`timing.fps: 30`), `5` s default clip (`timing.duration: 5`), `108` BPM calm editorial tempo (`timing.bpm: 108`).
- **Typography:** `'Inter', 'Segoe UI', system-ui, sans-serif` with dark ink `#141821` text, `rgba(20, 24, 33, 0.72)` muted text, `#9a6f1f` gold accent text, `rgba(214, 179, 106, 0.22)` / `rgba(154, 111, 31, 0.45)` badges, and `rgba(255, 252, 246, 0.82)` light caption pills.
- **Camera & Animation Grammar:** Measured architectural pans and gentle dollies paced at `108` BPM without harsh camera snaps.

### Render Verification Command
```bash
npm run render -- --project porcelain-test --scene demo --style studio-porcelain --duration 3 --no-audio --title "STUDIO PORCELAIN" --subtitle "Editorial architectural stage" --poster --sheet --out runs/porcelain-test/output/studio-porcelain-test.mp4
```
