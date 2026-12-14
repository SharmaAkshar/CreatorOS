# Desi Ghibli Kitchen (`@desighiblikitchen`) — Visual, Lighting, Camera & Pacing Style Guide

Reverse-engineering profile for **Desi Ghibli Kitchen** (`desi-ghibli-kitchen`), synthesized from `rea-video` (`probe` + `decompose`), `watch` frame inspection, and `shot-director` sequence analysis across its top 3 YouTube Shorts.

---

## 1. Source Evidence & Decomposition Summary

| # | Video ID | Title | Views | Aspect / Res | FPS | Duration | Shots | Min / Median / Mean Shot | Decomposed Output |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `rtaI1VanI1s` | [Mom + grandma = Supercooking! Agree?](https://www.youtube.com/shorts/rtaI1VanI1s) | 22,270 | 9:16 (`608×1080`) | `24.0` | `26.00s` | `4` | `5.04s` / `6.48s` / `6.50s` | `references/desi-ghibli-kitchen/rea/` |
| 2 | `kVuYrycmA70` | [Link to full video 👆👆👆](https://www.youtube.com/shorts/kVuYrycmA70) | 14,383 | 9:16 (`608×1080`) | `29.97` | `24.39s` | `5` | `1.53s` / `4.71s` / `4.88s` | `references/desi-ghibli-kitchen/02_kVuYrycmA70/rea/` |
| 3 | `xp-WheGAaNI` | [Cozy village winters...Link to full video👆](https://www.youtube.com/shorts/xp-WheGAaNI) | 9,842 | 9:16 (`608×1080`) | `24.0` | `32.42s` | `5` | `3.71s` / `6.58s` / `6.48s` | `references/desi-ghibli-kitchen/03_xp-WheGAaNI/rea/` |

- **Aggregate across 14 decomposed shots:** `1.53s` min · **`6.37s` median** · **`5.91s` mean** · `8.00s` max.
- **Native cadence:** Predominantly **24 fps** (`24.0` in #1 and #3; `29.97` in #2) with long, meditative `5s–8s` holds instead of rapid TikTok cuts.
- **Production Type:** `rea-video` pixel stats + `watch` frame inspection confirm **AI-generated 2D Ghibli-inspired anime illustration** (`ai_video`) featuring warm hand-painted textures, traditional Indian village architecture, and native-clip ASMR Foley.

---

## 2. Visual & Art Direction Breakdown

### Core Aesthetic Archetype
**Cozy Painterly Anime Slow-Living / Village Cooking ASMR** — soft Studio-Ghibli-style linework paired with tactile rural Indian cookware (clay handis, sil-batta grinding stones, woven bamboo winnowing trays, banana leaves, brass lotas, patchwork quilts, mud-plaster cottages).

- **Linework & Shading:** Warm dark-brown/sepia ink contours (never harsh pure `#000000` comic black), soft multi-tone watercolor/cel shading, subtle rosy cheek blush, and organic hand-drawn surface grain on plaster walls, terracotta pots, and wooden boards.
- **Tactile Motion Subjects:** Food physics and rhythmic repetitive craft actions carry the frame—tossing peanuts in a winnowing basket, slicing red onions & chilies, grinding crimson spice paste, rising tendrils of cooking steam, bubbling boiling water, and pouring steaming water from brass/clay vessels.
- **Depth & Atmosphere:** Soft sunlight shafts slicing across mud walls, glowing woodfire embers beneath clay pots, lush blurred courtyard foliage (`#86906d`), and gentle rising steam wisps.

### Empirically Sampled Palette (18 `watch` Frames Across All 3 Videos)

| Role | Hex | Visual Usage in Reference Frames |
|---|---|---|
| **Hearth Umber / Deep Wood** | `#493121` | Charred firewood, deep cottage beam shadows, dark clay pots |
| **Roasted Earth / Mud Timber** | `#755b41` | Mud-plaster lower walls, wooden chopping boards, woven mats |
| **Terracotta / Spice Rust** | `#874122` | Clay cooking handis, chili spice paste, tiled village roofs |
| **Warm Sandstone / Knit** | `#a58762` | Woven bamboo winnowing trays, cream-oatmeal cardigans, courtyard stone |
| **Caramel / Golden Ochre** | `#c58d59` | Warm golden-hour skin/wood midtones, roasted biryani rice, brass |
| **Soft Sunlit Parchment** | `#c2b389` | Plaster walls in bounce light, cotton saris, warm linen |
| **Sunbeam Cream / Highlight** | `#f7f3d9` | Bright sunlit window glow, steam highlights, white cotton dhotis |
| **Golden Hour Glow** | `#f3cd8e` | Diagonal window sunlight beams, firelit steam, amber rim light |
| **Warm Apricot / Ember** | `#daa269` | Woodfire glow on pots, cozy morning skin highlights |
| **Village Sage / Courtyard Leaf** | `#86906d` | Banana leaves, courtyard trees, grandma's knitted sweater |
| **Soft Mint / Morning Haze** | `#d2d8b4` | Sun-dappled foliage mist, pale turquoise sari accents |

---

## 3. Lighting & Color Grading Recipe

Unlike Zelva's high-contrast midnight chiaroscuro, **Desi Ghibli Kitchen** uses **warm, low-contrast golden-hour wrap**:

1. **Warm Sunbeam Key (`#f3cd8e` / `#ffdfaa`):** Diagonal morning/late-afternoon window shafts and open courtyard sunlight wrapping softly across faces, hands, and food.
2. **Hearth & Bounce Fill (`#a58762` / `#c58d59`):** Warm terracotta/umber shadows—no crushed blacks! Even shadowed rooms keep warm dusty brown-ochre readability (`#493121`).
3. **Organic Counter-Balance (`#86906d`):** Muted sage-olive greens from banana leaves, trees, and clothing keep the amber-terracotta palette feeling fresh and pastoral rather than monochromatic orange.
4. **Creamy Dreamlike Bloom:** Soft, low-threshold highlight bloom (`strength ~0.38`, `radius ~0.72`) so steam clouds, bright windows, and fire embers radiate gentle warmth.

---

## 4. Camera Grammar & `shot-director` Analysis

### Three Clocks (`shot-director` Framework)
- **Story Time:** Unhurried culinary preparation sequence (winnowing → washing → chopping → grinding → plating/sharing) spanning a calm morning or cozy winter afternoon.
- **Screen Time & Rhythm:** Meditative **`6.37s` median shot duration** (`5s–8s` per shot) with minimal camera ego—let the simmering pot, slicing knife, or smiling family hold the frame.
- **Vertical 9:16 Framing Rules:**
  - Alternates cleanly between **intimate macro/three-quarter cooking closeups** (hands, pot, knife, grinding stone filling the central `25%–85%` vertical band) and **warm eye-level medium/wide family beats** (cottage porch, courtyard banana-leaf meal).
  - Camera motion is strictly **gentle static holds** or **imperceptible slow drift/push-in**—never whip-pans, crash-zooms, or shaky handheld.

### Canonical `shot-director` Shot List (Flagship `rtaI1VanI1s` + Studio Translation)

| # | In (tc) | Beat / purpose | Size · angle · lens | Subject action | Move (type, direction, speed) | Start → end frame | Holds | Sound / cut cue | Dur |
|---|---|---|---|---|---|---|---|---|---|
| 01 | `00:00.0` | Cozy hearth opening | Medium · eye level · 50mm soft focus | Grandma tosses peanuts in woven bamboo tray | Static / ultra-gentle breathe | Waist-up smiling grandma → airborne peanuts | Bright barred window behind shoulder | Soft rustle / whoosh on cut | `5.0s` |
| 02 | `00:05.0` | Prep handoff | Medium-close · three-quarter high · 50mm | Mother washes red onions & chilies in steel bowl | Gentle micro-push toward hands | Profile shoulder → bowl & clay pots | Diagonal window beam across wall | Ambient water & soft music | `6.8s` |
| 03 | `00:11.9` | Rhythmic chopping ASMR | Medium-close · oblique table angle · 50mm | Mother slices onions & chilies on wooden board | Steady observational hold | Smiling face + board → crisp knife rhythm | Clay handi background right; chilies foreground | Knife tap + gentle F-major bed | `8.0s` |
| 04 | `00:19.9` | Tactile climax closeup | Tight closeup · high 45° macro · 65mm | Weathered hands grind crimson chili paste on stone | Static macro hold on texture | Knit sleeves top → glistening red paste center | Coarse stone grain filling lower third | Stone grinding crunch to end | `6.1s` |

---

## 5. Pacing, Rhythm & ASMR Sound Design

- **ASMR-First Mix (`-26.1` to `-27.6 dBFS` RMS):** Noticeably softer, gentler loudness than action Shorts; prioritizes **tactile cooking Foley** (water splash, bubbling boil, knife chops, stone grinding, fire crackle).
- **Minimal/Absent Narration:** Videos #2 and #3 have virtually zero speech (`voice ratio 0.03–0.08`); Video #1 has brief conversational warmth (`0.23`).
- **Music Bed:** Gentle acoustic/pastoral underscore at **`79.5–87.6 BPM`** (mostly **F major**, `0.81–0.91` key confidence) sitting softly beneath native Foley.

---

## 6. Typography & Packaging

- **Clean Frame Discipline:** Zero burned-in lower-third subtitles across all 3 videos—maximizes immersion in the Ghibli-inspired cooking art.
- **Occasional CTA:** Only a tiny top pointer/link sticker (`02_kVuYrycmA70`, `03_xp-WheGAaNI`); when titles/captions are rendered in Three.js studio mode, use **warm parchment cream (`#f7f3d9`)** and **golden apricot (`#f3cd8e`)** inside soft translucent espresso-umber pills (`rgba(44, 29, 20, 0.76)`).

---

## 7. Three.js Studio Mapping (`styles/desi-ghibli-kitchen.json`)

To translate Desi Ghibli Kitchen's cozy village-hearth look into Three.js (`npm run render -- --style desi-ghibli-kitchen`):
- **Stage & Fog:** Warm deep hearth-umber backdrop and fog (`#241811`, `fogDensity: 0.048`) with roasted timber floor (`#2e1f15`) and muted warm grid (`#755b41` / `#493121`)—never cold blue-black obsidian.
- **Warm Sunlight + Hearth Lighting:** Soft golden ambient (`#c58d59`, intensity `0.58`) + warm environment (`0.95`) paired with a golden-hour key light (`#ffe1ad`, intensity `3.1`), ember-apricot rim (`#f3cd8e`), and gentle village-sage counter-rim (`#86906d`).
- **Soft Painterly Bloom:** `exposure: 1.14`, `bloom` (`strength: 0.38`, `radius: 0.72`, `threshold: 0.70`) for creamy window-light and fire glow.
- **Timing & Overlays:** `24 fps` gentle clock, `84 BPM` calm rhythm, warm rounded serif/humanist typography (`#f7f3d9` text, `#f3cd8e` accent).

### Render Verification Command
```bash
npm run render -- --project desi-ghibli-test --scene demo --style desi-ghibli-kitchen --duration 3 --no-audio --title "COZY VILLAGE" --subtitle "Desi Ghibli Kitchen style test" --poster --sheet --out runs/desi-ghibli-test/output/desi-ghibli-kitchen-style-test.mp4
```
