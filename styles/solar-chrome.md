# Solar Chrome (`solar-chrome`) — Visual, Lighting, Camera & Pacing Style Guide

Reusable CreatorOS stage profile defined by [`styles/solar-chrome.json`](solar-chrome.json): **High-contrast midnight slate stage with dramatic amber and cobalt split lighting and bold chrome energy.**

---

## 1. Visual & Color Palette

| Role | Value | Usage |
|---|---|---|
| **Background & Fog** | `#080b14` (`fogDensity: 0.055`) | Midnight slate stage backdrop and depth fog |
| **Stage Floor** | `#0b101d` | High-contrast dark metallic floor |
| **Grid Primary / Secondary** | `#323d59` / `#182034` | Crisp slate perspective grid |
| **Primary Subject** | `#eef2ff` | Bright chrome-silver hero surfaces |
| **Accent A (Solar Amber)** | `#ff8a1f` | Warm high-energy rim light and hero highlights |
| **Accent B (Cobalt Blue)** | `#2e7bff` | Cool split counter-rim and secondary accents |

---

## 2. Lighting & Post-Processing

- **Environment & Ambient:** `environmentIntensity: 0.9`, cool cobalt-tinted ambient `#9ab3ff` (`ambientIntensity: 0.32`).
- **Key Light:** Crisp warm key `#fff0db` (`keyIntensity: 3.0`).
- **Split Rim Rig:** Solar amber rim A (`#ff8a1f`, intensity `30`) opposed by cobalt blue rim B (`#2e7bff`, intensity `28`).
- **Post-Processing:** ACES Filmic `exposure: 1.15` with pronounced `bloom` (`strength: 0.5`, `radius: 0.6`, `threshold: 0.68`) for specular chrome highlights.

---

## 3. Typography, Timing & Camera Grammar

- **Timing Defaults:** `30` fps (`timing.fps: 30`), `5` s default clip (`timing.duration: 5`), `128` BPM tempo (`timing.bpm: 128`).
- **Typography:** `'Inter', 'Segoe UI', system-ui, sans-serif` with `#f8fafc` text, `rgba(226, 232, 240, 0.78)` muted text, `#ff9e3d` accent text, `rgba(255, 138, 31, 0.18)` / `rgba(255, 138, 31, 0.48)` badges, and `rgba(8, 11, 20, 0.74)` caption pills.
- **Camera & Animation Grammar:** Energetic push-ins and rhythmic specular sweeps locked to `128` BPM beats.

### Render Verification Command
```bash
npm run render -- --project solar-test --scene demo --style solar-chrome --duration 3 --no-audio --title "SOLAR CHROME" --subtitle "Amber and cobalt split lighting" --poster --sheet --out runs/solar-test/output/solar-chrome-test.mp4
```
