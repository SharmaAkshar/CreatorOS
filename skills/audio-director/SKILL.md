---
name: audio-director
description: CreatorOS fallback for voiceover, caption timing and a procedural audio bed.
---

# CreatorOS audio director — fallback

This newly written fallback replaces the unverified original audio skill in the publication copy. It needs Python, FFmpeg and ffprobe; install `edge-tts` for online narration. It does not use ElevenLabs, Freesound, bundled music or bundled sound effects. Users may supply separately licensed music, effects or a voiceover from their own provider.

- Step 7: use the approved script file and `python skills/audio-director/scripts/build_audio.py --script-file runs/<slug>/script.md --out-dir runs/<slug>/audio --duration 30`. Replace `<slug>` and the duration with the actual values. Narration is sent to the edge-tts service; obtain approval before using the service. Use `--reuse-vo` to use a permitted existing `vo.mp3` instead.
- Confirm timing and listen to the result. The script writes `vo.mp3`, `vo_words.json`, `captions.json`, a quiet procedural bed, `bgm.mp3` and `final_mix.wav`. Timing is based on actual word boundaries when the provider returns them. If timings are absent, ask for aligned captions; do not claim exact timing.
- Step 14: use `--reuse-vo --cuts 2.5,5.3` (substitute the actual approved cut times) and inspect the mix. Use separate licensed media and your editor/FFmpeg when richer audio or ducking is required. This fallback does not implement the original provider-specific mixing or sound-effect library.
- `--offline-vo` explicitly generates silent placeholder narration with a procedural audio bed for testing only; it must never count as an approved voiceover. Do not silently fall back to this option for real production.
- Never advance beyond an approval gate without user review.
