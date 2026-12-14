# Yayati 2.5D (`yayati-25d`) — Hand-Inked Watercolor & Gouache Style Guide

Reusable 2.5D visual, lighting, character-puppet, and pacing profile created for **The Fire of Yayati** (`1080x1920`, `30fps`, `60s`, `78 BPM`).

---

## 1. Visual & Art Direction

- **Aesthetic Archetype:** Hand-Inked Mythic Watercolor & Gouache 2.5D Stage — layered painted paper/vellum planes with dark sepia ink contours (`#1a120f`), delicate stippled watercolor grain, and soft edge washes staged across distinct Z-depth planes inside Three.js.
- **Material Discipline:** Zero glossy plastic specular glare. Puppet planes and painted backdrops use `MeshStandardMaterial` (`roughness: 0.88`, `metalness: 0.02`, `alphaTest: 0.04`) lit by motivated warm torch/havan gold keys (`#ffd498`) and cool twilight/dawn slate fills (`#5c6882`).

### Core Color Palette

| Role | Hex | Usage |
|---|---|---|
| **Sepia Ink Linework** | `#1a120f` | Hand-drawn character contours, fold hatches, architectural arches |
| **Twilight Shadow Slate** | `#121118` / `#2c354d` | Cold twilight opening, retreating elder sons, courtyard dawn mist |
| **Sandstone & Parchment** | `#c9a87c` / `#e8cfa6` | Palace colonnades, throne steps, conquered-kingdom maps |
| **Molten Gold / Havan Ember** | `#f4b956` / `#ffd498` | Lantern shafts, transformation dust, feast hall, havan fire |
| **Royal Crimson** | `#9e2a2b` | Spilled wine, Young Yayati's royal robes, rubies |
| **Sacred Ascetic Ochre** | `#c97b36` | Old Yayati's simple shawl in Shot 09 |

---

## 2. 2.5D Puppet Architecture (Example Project-Specific Module, Not Bundled)

Each character is assembled from discrete painted 2.5D planes separated along local Z (`-0.025` to `+0.12`) with exact anatomical joint pivots (`bodyPivot`, `torsoPivot`, `neckPivot`, `headGroup`, `frontArmPivot`/`frontElbowPivot`/`frontWristPivot`, `backArmPivot`/`backElbowPivot`) so limbs articulate cleanly without primitive cylinders or mesh clipping:

1. **Old Yayati (`oldYayati`):** Hunched royal silhouette, silver-white locks and flowing beard, lined skin, aged deep-indigo & tarnished-gold robes (Shots 02, 04).
2. **Ascetic Yayati (`oldYayatiAscetic`):** Tall, calm, upright posture in simple ochre shawl and ivory dhoti (Shot 09).
3. **Young Yayati (`youngYayati`):** Broad-shouldered, dark hair & beard, golden mukuta crown, crimson & molten-gold royal attire (Shots 04, 05, 08).
4. **Puru (`puruYoung` → `puruOld`):** Ivory-and-peacock-teal princely attire; youthful and earnest in Shots 02–04, transitioning to silver-haired and frail in Shots 04 & 08.
5. **Four Elder Sons (`elderSon1`–`elderSon4`):** Tall royal brothers in distinct plum, slate, bronze, and olive turbans/robes who avert their eyes and step back into shadow (Shots 02–03).

---

## 3. Locked 10-Shot `shot-director` Timeline (`60.0s`)

| Shot | Timecode | Framing & Move | Action & Lighting | Audio & VO Cue |
|---|---|---|---|---|
| 01 | `0:00–0:06` | ECU · slow push-in | Wrinkled hands gripping golden goblet, wine spilling onto stone in cold twilight | Low tanpura + metal clink · *"King Yayati grew old..."* |
| 02 | `0:06–0:12` | WS · slow crane down | Vast dim sandstone hall; hunched Old Yayati looks up at 5 sons in semicircle | *"Wrinkled and bent, he begged his five sons..."* |
| 03 | `0:12–0:18` | MS · static shallow DOF | Four elder sons step into shadow; Puru steps into warm lantern shaft, bowing | *"...Only Puru, the youngest, agreed."* |
| 04 | `0:18–0:24` | CU · rapid orbital wipe | Swirling golden embers transform Old Yayati → Young Yayati & Puru → silver-haired | Wind/fire whoosh + orchestral swell (No VO) |
| 05 | `0:24–0:31` | MS · fast dolly forward | Young Yayati strides through molten-gold banquet hall past musicians & platters | Tabla rhythm, clinking · *"Armed with his son's borrowed vigor..."* |
| 06 | `0:31–0:37` | CU · whip-pan match-cuts | Hand grasps crown → chest of rubies → map of kingdoms (warming gold → crimson) | *"...for a thousand years. Yet every pleasure..."* |
| 07 | `0:37–0:43` | ECU · slow pull-back | Young Yayati's hollow eyes reflecting roaring sacrificial flames | Abrupt drop to flame crackle & heavy breathing (No VO) |
| 08 | `0:43–0:49` | MWS · slow dolly in | Dawn courtyard; Young Yayati kneels before frail Puru as gold light flows back | *"When the thousandth year ended..."* |
| 09 | `0:49–0:54` | MS · gentle tilt up | Tall, calm Old Yayati in ochre shawl walks toward misty forest edge | *"...stepping willingly into old age..."* |
| 10 | `0:54–1:00` | CU · slow fade to black | Brass havan pit; wooden ladle pours ghee onto embers, towering golden flame | Flame roar + resonant bell · *"...the higher it burns."* |

---

## 4. Three.js Studio Profile (`styles/yayati-25d.json`)

- **Stage & Palette:** Twilight background `#121118`, fog `#16141e` (`fogDensity: 0.036`), dark floor `#221a19`, primary `#e8cfa6`, molten-gold accent A `#f4b956`, royal-crimson accent B `#9e2a2b`.
- **Timing & Post:** `30` fps, `60` s duration, `78` BPM tempo, ACES Filmic `exposure: 1.04`, bloom (`strength: 0.34`, `radius: 0.62`, `threshold: 0.78`).
- **Typography:** `'Cinzel', 'Georgia', 'Oswald', serif`, `#f7ecd9` primary text, `#f4c062` accent text, `rgba(18, 14, 16, 0.82)` caption pill.
