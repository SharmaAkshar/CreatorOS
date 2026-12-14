# Cyber Obsidian (`cyber-obsidian`) — Visual, Lighting, Camera & Pacing Style Guide

Reusable CreatorOS stage profile defined by [`styles/cyber-obsidian.json`](cyber-obsidian.json): **Deep obsidian stage with electric cyan and magenta rim lighting, studio bloom, and crisp kinetic captions.**

---

## 1. Visual & Color Palette

| Role | Value | Usage |
|---|---|---|
| **Background & Fog** | `#05070e` (`fogDensity: 0.06`) | Deep obsidian backdrop and atmospheric depth separation |
| **Stage Floor** | `#070a14` | Matte-metallic dark stage plane |
| **Grid Primary / Secondary** | `#233258` / `#111930` | Technical horizon grid lines |
| **Primary Subject** | `#d8e4ff` | Cool silver-ice hero surfaces |
| **Accent A (Electric Cyan)** | `#00e5ff` | Primary rim light, active badges, kinetic highlights |
| **Accent B (Neon Magenta)** | `#ff2e93` | Counter-rim contrast and rhythmic accents |

---

## 2. Lighting & Post-Processing

- **Environment & Ambient:** `environmentIntensity: 0.85`, cool blue ambient fill `#8aa4ff` (`ambientIntensity: 0.35`).
- **Key Light:** Warm-neutral studio key `#fff2df` (`keyIntensity: 2.8`).
- **Dual Rim Rig:** Electric cyan rim A (`#00e5ff`, intensity `28`) paired against neon magenta rim B (`#ff2e93`, intensity `26`).
- **Post-Processing:** ACES Filmic `exposure: 1.12` with `bloom` enabled (`strength: 0.42`, `radius: 0.55`, `threshold: 0.72`).

---

## 3. Typography, Timing & Camera Grammar

- **Timing Defaults:** `30` fps (`timing.fps: 30`), `5` s default clip (`timing.duration: 5`), `120` BPM beat grid (`timing.bpm: 120`).
- **Typography:** `'Inter', 'Segoe UI', system-ui, sans-serif` with `#f8fafc` primary text, `rgba(226, 232, 240, 0.78)` muted labels, `#00e5ff` accent text, `rgba(0, 229, 255, 0.14)` / `rgba(0, 229, 255, 0.42)` badges, and `rgba(5, 7, 14, 0.72)` caption pills.
- **Camera & Animation Grammar:** Clean orbital push-ins and beat-locked geometric pulses aligned to the `120` BPM grid; keep titles in the upper safe band and captions in the lower third.

### Render Verification Command
```bash
npm run render -- --project demo-showcase --scene demo --style cyber-obsidian --duration 5 --title "CYBER OBSIDIAN" --subtitle "Procedural 3D stage verification" --poster --sheet --out runs/demo-showcase/output/final.mp4
```
