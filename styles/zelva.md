# Zelva (`@ZelvaStudio`) — Visual, Lighting, Camera & Pacing Style Guide

Deep-dive reverse-engineering profile for **Zelva** (`zelva`), synthesized from `rea-video` (`probe` + `decompose`), `watch` frame inspection, and `shot-director` sequence analysis across the channel's top 3 YouTube Shorts.

---

## 1. Source Evidence & Decomposition Summary

| # | Video ID | Title | Views | Aspect / Res | FPS | Duration | Shots | Min / Median / Mean Shot | Decomposed Output |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `TeyquR714aM` | [Why Millions Cheer A Real Killer 🤔](https://www.youtube.com/shorts/TeyquR714aM) | 3,357,789 | 9:16 (`608×1080`) | `24.0` | `105.54s` | `26` | `0.33s` / `4.00s` / `4.06s` | `references/zelva/rea/` |
| 2 | `4dQZZ1sYVwY` | [How He Won the Impossible Medal Twice 🎖️](https://www.youtube.com/shorts/4dQZZ1sYVwY) | 1,229,082 | 9:16 (`608×1080`) | `23.98` | `85.38s` | `20` | `0.50s` / `3.67s` / `4.27s` | `references/zelva/02_4dQZZ1sYVwY/rea/` |
| 3 | `4pz5ogZprEo` | [How 22 Orphans Saved Millions of Lives 😮](https://www.youtube.com/shorts/4pz5ogZprEo) | 993,308 | 9:16 (`608×1080`) | `24.0` | `87.12s` | `23` | `0.25s` / `3.12s` / `3.79s` | `references/zelva/03_4pz5ogZprEo/rea/` |

- **Aggregate across 69 decomposed shots:** `0.25s` min · **`3.50s` median** · **`4.03s` mean** · `16.42s` max.
- **Native frame rate:** Consistent **24 fps** (`24.0` / `23.98`), giving character motion and camera drifts a theatrical, non-60fps storybook cadence.
- **Note on `rea-video` classification:** Pixel-statistics detectors (`cg_3d` / `ai_video`) split ~52/48 because YouTube re-encoding erased sensor noise; direct visual inspection via `watch` frames and `storyboard.jpg` confirms **2D ink-lined comic/storybook illustration composited in 2.5D depth planes with shallow-DOF blur and subtle AI/motion-tween animation**.

---

## 2. Visual & Art Direction Breakdown

### Core Aesthetic Archetype
**2.5D Chiaroscuro Ink-Illustrated Drama** — bold hand-inked character art with textured cross-hatching, freckles, and coral/rose skin tones staged over multi-plane painted environments separated by strong shallow depth-of-field blur.

- **Linework & Character Rendering:** Clean, medium-weight black ink outlines (`#0a090a`) with expressive short hatch marks on faces, knuckles, fabric folds, and tears. Characters are drawn with stylized, high-character proportions (broad-jawed villains, tearful wide-eyed youths, weathered elders).
- **Depth Separation (Foreground / Midground / Background):**
  - **Foreground:** Occasional soft-blurred framing elements (horse ears and revolver barrel in `#14`/`#21` of `TeyquR714aM`, yellow jacket shoulder in `#10` of `4dQZZ1sYVwY`).
  - **Midground:** Razor-sharp cel-shaded characters in crisp focus.
  - **Background:** Painterly interiors, wooden porches, classrooms, ship decks, and sunsets pushed out of focus with strong lens-style bokeh/Gaussian blur.
- **Atmospheric Overlays:** Subtle drifting dust motes, stylized gun-smoke puffs (`TeyquR714aM` #14), blood/rain splashes, and volumetric window/doorway light shafts.

### Empirically Sampled Palette (42 `watch` Frames Across All 3 Videos)

| Role | Hex | Visual Usage in Reference Frames |
|---|---|---|
| **Ink / Deep Void** | `#0a090a` | Heavy ink contours, cowboy coats, deep doorway silhouettes |
| **Midnight Shadow Floor** | `#222e3f` | Dark interiors, night skies, saloon & hallway shadows |
| **Cool Slate Blue (Ambient)** | `#394c78` | Shadow-side ambient fill, twilight forests, naval/police uniforms |
| **Steel Sky / Mid-Blue** | `#466c97` | Denim shirts, ocean scenes, daylight sky transitions |
| **Muted Sky / Mist** | `#8ba5c3` | Overcast horizons, blurred background highlights |
| **Warm Umber / Timber** | `#4d393b` | Wooden cabins, saloons, leather holsters, classroom desks |
| **Warm Skin / Parchment** | `#987467` | Weathered skin midtones, sunlit sand, parchment props |
| **Coral / Rose Highlight** | `#e9a09d` | Signature flushed Zelva skin tone under warm/rim light |
| **Tungsten Key / Sunset Gold** | `#f5b867` | Doorway backlights, sunset horizons, chandelier glow, subtitle gold |
| **Dramatic Crimson Accent** | `#b84a48` | Blood/anger flushes, ties, urgent tension accents |

---

## 3. Lighting & Color Grading Recipe

Zelva's visual signature is **warm-vs-cool chiaroscuro**—every scene pairs a motivated warm amber/sunset source against cool slate-indigo shadows:

1. **Motivated Single Strong Key (`#ffd294`):** Low-angle sunset sun, open cabin doorway (`TeyquR714aM` #12/#23), classroom window shafts (`4dQZZ1sYVwY` #2/#5), or warm lantern/chandelier glow (`TeyquR714aM` #24).
2. **Cool Slate Ambient Fill (`#394c78`):** Keeps shadows deep and readable rather than muddy brown—creating instant comic-book color separation between lit skin (`#e9a09d`) and shadowed rooms (`#222e3f`).
3. **Rim & Silhouette Drama:** Characters standing in bright doorways (`TeyquR714aM` #23) or underwater toward the sun (`4dQZZ1sYVwY` #17) drop into near-silhouette with crisp warm or cool rim edges.
4. **Restrained Bloom & ACES Filmic Curve:** Soft warm bloom on open flames, sunsets, and glowing medicine vials (`4pz5ogZprEo` #6/#8) without blowing out dark ink lines.

---

## 4. Camera Grammar & `shot-director` Analysis

### Three Clocks (`shot-director` Framework)
- **Story Time:** Multi-year historical/biographical arcs (childhood tragedy → years of practice → climax → legacy), compressed into tight 85–106s vertical narratives.
- **Screen Time & Rhythm:** Steady **3.1s–4.0s median shot hold** during narration setup, punctuated by **0.25s–0.75s rapid montage/action cuts** (`TeyquR714aM` #5–#7 `0.33s/0.46s/1.00s` day-to-night training loop; `4pz5ogZprEo` #6–#9 `0.25s–0.79s` glass vial reveal).
- **Vertical 9:16 Framing Rules:**
  - Subjects sit in the **central 30%–72% vertical band**, leaving the top `15%` clear for bold hook titles (`NO MERCY`, `TAKE ME HOSTAGE.`) and the lower `74%–84%` band clear for centered subtitles.
  - Camera favors **slow axial push-ins**, **subtle lateral drifts**, **vertical tilts/pedestals**, and **0.2s–0.7s whip-pan / zoom / blur transitions** between illustrated planes—avoiding wide lateral tracks that feel cramped in 9:16.

### Canonical `shot-director` Shot List (Flagship `TeyquR714aM` Key Beats + Studio Translation)

| # | In (tc) | Beat / purpose | Size · angle · lens | Subject action | Move (type, direction, speed) | Start → end frame | Holds | Sound / cut cue | Dur |
|---|---|---|---|---|---|---|---|---|---|
| 01 | `00:00.0` | Hook threat arrival | Medium · eye level · 50mm shallow DOF | Three riders halt; scar-faced leader stares down lens | Slow push-in toward leader's brow | Chest-up rider → tight head/shoulders | Black hat silhouette, dusty amber sky | Whoosh + `"Six men ride up"` | `2.9s` |
| 02 | `00:02.9` | Tragedy & curse | Medium-wide → medium · eye level · 35mm | Father shot on porch; neighbor hands boy revolver | Gentle drift right + subtle tighten on boy & gun | Porch wide → two-shot boy & elder | Warm sunset doorway behind porch | Ding on cut + `"a man dead."` | `10.1s` |
| 04 | `00:17.0` | Moral outrage / resolve | Medium · slight low angle · 50mm | Father's flashback & boy lifting fist under straw hat | Slow push-in on raised fist & eyes | Waist-up → chest-up heroic frame | Warm backlit rim against blue sky | Ding + `"against slavery."` | `8.8s` |
| 05–07 | `00:25.8` | Years of training match-cut | Wide behind shooter · eye level · 35mm | Boy shoots bottles; day flashes to night and back | Static locked frame across lighting match-cuts | Identical stance: day → night → side draw | Silhouette on fence & bottle line | Pop/ding rhythmic triplets | `1.7s` |
| 12–13 | `00:42.9` | Cabin ambush tension | High-angle wide → OTS medium · 35mm | Kid rides to cabin; outlaw grabs rifle on porch | Blur transition into slow push-in toward glowing door | Roof/cabin wide → outlaw caught in doorway | Glowing doorway anchor in upper center | Blur/zoom whoosh + `"Too slow."` | `10.1s` |
| 14 | `00:53.0` | Revenge payoff | OTS foreground gun · tight 50mm | Kid aims revolver; smoke puffs past barrel | Slight handheld recoil + quick focus lock on porch | Out-of-focus horse/gun → outlaw hit | Gun barrel frame-left, victim center | Shot/ding + `"drops him too."` | `1.9s` |
| 23–24 | `01:16.7` | Final saloon confrontation | Wide silhouette → interior medium · 50mm | Kid enters glowing saloon doors; faces poker table | Zoom transition through doorway → steady push on trio | Dark back-lit coat → warm chandelier poker table | Chandelier gold above trio; gun barrel left | Zoom whoosh + `"die, kid."` | `14.3s` |
| 26 | `01:35.1` | Modern mascot reveal | Medium-close · eye level · 50mm | Cute cartoon mascot stares forward with bright eyes | Slow settle / static hold on beat | Stadium blur behind mascot → held close-up | Clean centered eye-line; warm rim | Pop/whoosh + `"old gunfighter."` | `10.5s` |

---

## 5. Pacing, Rhythm & Sound Design

- **Hook Cadence (0–6s):** Opens immediately *in media res* on an eye-level threat or dramatic confrontation (`2.88s` in #1, `5.38s` in #2, `5.79s` in #3) with zero channel intro.
- **Mid-Video Compression:** Uses rapid **0.25s–1.0s match-cuts / flash-cuts** (`TeyquR714aM` #5–#7 day/night cycle; `4pz5ogZprEo` #6–#9 glowing vial montage) and **0.2s–0.7s zoom/whip-pan/blur transitions** to accelerate time.
- **Voice & Score:**
  - Deep, calm male-leaning narration (`~128 Hz` fundamental, ~63% active speech density) mixed at `-19.9 dBFS` RMS / `-1.3 dBFS` peak.
  - Continuous moody underscore bed running across cuts (`89.1 BPM`, F major measured in `4dQZZ1sYVwY`) with subtle risers toward reveals.
  - Frequent editor SFX (`whoosh`, `ding`, `pop`, `hit` — 19 to 95 candidates per video) anchored to scene transitions and text pops.

---

## 6. Typography & Packaging

- **Primary Subtitles:** Centered lower-third (`~78%` vertical position), bold sans-serif, **warm yellow/gold fill (`#f5c16c`) with crisp black outline** (`~48–60px` at 1080p) and occasional red/orange/blue keyword emphasis.
- **Hook Display Headlines (Thumbnails & Openers):** Heavy condensed all-caps (`NO MERCY`, `TAKE ME HOSTAGE.`) in cream/gold (`#f7ebd9` → `#f5c16c`) over the upper sky/negative space (`10%–22%` vertical zone).

---

## 7. Three.js Studio Mapping (`styles/zelva.json`)

To translate Zelva's chiaroscuro illustration vibe into Three.js (`npm run render -- --style zelva`):
- **Stage & Fog:** Deep midnight slate backdrop and fog (`#0f131d`, `fogDensity: 0.072`) with muted indigo grid (`#2b3959` / `#172033`) to echo dark interior shadows and separate foreground subjects.
- **Chiaroscuro Lighting:** Subdued cool-slate ambient (`#394c78`, intensity `0.32`) and low environment (`0.52`) contrasted against a strong warm tungsten key light (`#ffd294`, intensity `3.4`) plus a warm amber rim (`#f5b867`) and cool steel counter-rim (`#466c97`).
- **Post-Processing:** ACES Filmic `exposure: 1.06` and restrained warm `bloom` (`strength: 0.36`, `radius: 0.65`, `threshold: 0.76`) so doorway/horizon highlights glow softly while preserving dark contrast.
- **Timing & Overlays:** `24 fps` cinematic clock, `89 BPM` beat grid (matching `4dQZZ1sYVwY`), bold condensed uppercase titles, and gold-on-obsidian caption pills (`#f5c16c` accent).

### Render Verification Command
```bash
npm run render -- --project zelva-test --scene demo --style zelva --duration 3 --title "NO MERCY" --subtitle "Zelva chiaroscuro style test" --poster --sheet --out runs/zelva-test/output/zelva-style-test.mp4
```
